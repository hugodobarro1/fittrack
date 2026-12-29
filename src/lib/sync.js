import { DEMO, alEscribir, estadoLocal, marcaEnviados, pendientes, ponLocal, recibe, todoPendiente } from "./store.js";
import { val } from "./registros.js";
import { estado } from "./store.js";
import { iso, masDias } from "./fecha.js";

export async function api(ruta, cuerpo) {
  const r = await fetch("/api/" + ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw Object.assign(new Error(j?.error || "sin servidor"), { codigo: j?.error || "sin-servidor" });
  return j;
}

let enCurso = false, otra = false, rev = 0, novedad = 0;
export async function sincroniza() {
  const { casa } = estadoLocal();
  if (!casa || DEMO) return;
  if (enCurso) { otra = true; return; }
  enCurso = true;
  try {
    let mas = true;
    while (mas) {
      const todos = Object.entries(pendientes()), lote = Object.fromEntries(todos.slice(0, 300));
      const j = await api("casa", { accion: "sync", casa, desde: rev, cambios: lote });
      marcaEnviados(lote);
      recibe(j.cambios);
      if (rev && j.rev !== rev) novedad = Date.now();
      rev = j.rev;
      mas = todos.length > 300;
    }
    if (estadoLocal().sync !== "ok") ponLocal({ sync: "ok" });
  } catch (e) { if (estadoLocal().sync !== e.codigo) ponLocal({ sync: e.codigo || "sin-red" }); }
  enCurso = false;
  if (otra) { otra = false; sincroniza(); }
}

export async function creaCasa() {
  const j = await api("casa", { accion: "crear" });
  todoPendiente();
  rev = 0;
  ponLocal({ casa: j.casa });
  await sincroniza();
}
export async function entraEnCasa(casa) { rev = 0; ponLocal({ casa }); await sincroniza(); }

let google = 0;
export async function leeGoogle(forzar) {
  const url = val(estado(), "cfg/google", {}).url;
  if (!url || DEMO || (!forzar && Date.now() - google < 10 * 60e3)) return;
  google = Date.now();
  const hoy = iso(new Date());
  try {
    const j = await api("calendario", { url, desde: masDias(hoy, -35), hasta: masDias(hoy, 120), zona: Intl.DateTimeFormat().resolvedOptions().timeZone });
    ponLocal({ google: j.eventos, googleError: null });
  } catch (e) { ponLocal({ googleError: e.codigo }); if (forzar) throw e; }
}

export function arranca() {
  if (DEMO) return;
  let t;
  alEscribir(() => { clearTimeout(t); t = setTimeout(sincroniza, 400); });
  const vuelta = () => { if (document.visibilityState === "visible") { sincroniza(); leeGoogle(); } };
  // Rápido mientras alguien usa la casa y tranquilo si no: una tele encendida todo el día no gasta el plan gratis.
  let toque = Date.now(), ultima = 0;
  ["pointerdown", "keydown"].forEach((e) => addEventListener(e, () => { toque = Date.now(); }, { passive: true }));
  setInterval(() => { const cada = Date.now() - Math.max(toque, novedad) < 3 * 60e3 ? 3500 : 20e3; if (Date.now() - ultima >= cada) { ultima = Date.now(); vuelta(); } }, 1000);
  addEventListener("visibilitychange", vuelta);
  addEventListener("online", vuelta);
  vuelta();
}
