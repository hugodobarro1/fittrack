import { DEMO, alEscribir, escribe, estadoLocal, marcaEnviados, pendientes, ponLocal, recibe, todoPendiente } from "./store.js";
import { lista, val } from "./registros.js";
import { estado } from "./store.js";
import { CALENDARIO, calendario, EN_APP, manda, pideVersion } from "./nativa.js";

export async function api(ruta, cuerpo, signal) {
  const r = await fetch("/api/" + ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo), signal });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw Object.assign(new Error(j?.error || "sin servidor"), { codigo: j?.error || "sin-servidor" });
  return j;
}

// Por dónde iba este aparato, para no bajarse la casa entera cada vez que se abre la app. Va con la huella de lo que tenía en ese momento:
// si al abrir lo guardado no es exactamente eso (otra pestaña, no dio tiempo a guardar, otra casa), no vale y se lee todo. Una vez al día se lee todo igual.
const POR = "hoy:por-donde-iba";
const huella = () => { const s = JSON.stringify(estado()); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return s.length + "." + (a >>> 0) + "." + (b >>> 0); };
let apuntado = null;
function apunta() {
  const { casa } = estadoLocal(), R = estado();
  if (!casa || !rev || (apuntado?.R === R && apuntado.rev === rev)) return;
  try { localStorage.setItem(POR, JSON.stringify({ casa, rev, leido, h: huella() })); apuntado = { R, rev }; } catch { /* sin sitio: se leerá todo */ }
}
function retoma() {
  try { const x = JSON.parse(localStorage.getItem(POR)); if (x && x.casa === estadoLocal().casa && x.rev > 0 && Math.abs(Date.now() - x.leido) < 864e5 && x.h === huella()) { rev = x.rev; leido = x.leido; } } catch { /* se lee todo */ }
}
// Con mala cobertura una petición puede quedarse colgada: a los 8 s se deja y se vuelve a probar, con más margen cada vez.
let enCurso = false, otra = false, rev = 0, leido = 0, novedad = 0, espera = 8e3;
export async function sincroniza() {
  const { casa } = estadoLocal();
  if (!casa || DEMO) return;
  if (enCurso) { otra = true; return; }
  enCurso = true;
  let corte;
  try {
    let mas = true;
    while (mas) {
      const todos = Object.entries(pendientes()), lote = Object.fromEntries(todos.slice(0, 300));
      corte = AbortSignal.timeout?.(espera);
      const j = await api("casa", { accion: "sync", casa, desde: rev, cambios: lote }, corte);
      if (estadoLocal().casa !== casa) { otra = true; break; } // ha cambiado de casa a mitad: esta respuesta ya no es de aquí
      marcaEnviados(lote);
      if (!rev) leido = Date.now();
      recibe(j.cambios);
      if (rev && j.rev !== rev) novedad = Date.now();
      rev = j.rev;
      mas = todos.length > 300;
    }
    espera = 8e3;
    if (estadoLocal().sync !== "ok" || estadoLocal().falla) ponLocal({ sync: "ok", falla: null });
  } catch (e) {
    if (corte?.aborted) espera = Math.min(32e3, espera * 2);
    const sync = e.codigo || "sin-red", L = estadoLocal();
    if (L.sync !== sync || !L.falla) ponLocal({ sync, falla: L.falla || Date.now() });
  }
  enCurso = false;
  // Lo de la agenda que aún no está en Google sale en cuanto el servidor lo tiene.
  // Si el puente es el móvil, desde otra pantalla no se puede meter prisa.
  if (estadoLocal().sync === "ok" && (EN_APP || !val(estado(), "cfg/google", {})?.movil) && ["evento/", "gcambio/"].some((p) => lista(estado(), p).length)) leeGoogle(false, 8e3);
  if (otra) { otra = false; sincroniza(); }
}

// Cuántas cosas esperan, solo si lleva dos minutos sin poder enviar. Todo lo que cambia un toque lleva la misma hora: cuenta como una.
export const sinEnviar = (L, pend, ahora = Date.now()) => (L.falla && ahora - L.falla > 2 * 60e3 ? new Set(Object.values(pend).map((r) => r.t).filter((t) => t > 1)).size : 0);

export async function creaCasa() {
  const j = await api("casa", { accion: "crear" });
  todoPendiente();
  rev = 0;
  escribe({ "cfg/zona": Intl.DateTimeFormat().resolvedOptions().timeZone });
  ponLocal({ casa: j.casa });
  await sincroniza();
}
export async function entraEnCasa(casa) { rev = 0; ponLocal({ casa }); await sincroniza(); }

// Con la app de Android, quien habla con Google es el móvil: se le pide una vuelta y luego se lee lo que ha dejado en el servidor.
let google = 0;
const puente = async () => EN_APP && (await pideVersion()) >= CALENDARIO;
const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });
const ponSi = (x) => { const L = estadoLocal(); if (Object.keys(x).some((k) => JSON.stringify(L[k] ?? null) !== JSON.stringify(x[k] ?? null))) ponLocal(x); }; // lo mismo de antes ni se guarda ni repinta
async function vueltaMovil(que, x) {
  const r = await calendario(que, x);
  if (r.error) throw fallo(r.error);
  ponSi({ calendarios: r.cuentas });
}
export async function leeGoogle(forzar, cada = 10 * 60e3, [que, x] = ["calendariolee"]) {
  const { casa } = estadoLocal(), cfg = val(estado(), "cfg/google");
  if (!cfg || !casa || DEMO) return;
  const mio = cfg.movil && (await puente()); // leer el propio móvil no cuesta nada: se mira más a menudo
  if (!forzar && Date.now() - google < (mio ? Math.min(cada, 60e3) : cada)) return;
  google = Date.now();
  try {
    if (mio) await vueltaMovil(forzar && !x ? "calendario" : que, x || { casa });
    const j = await api("google", { casa, forzar: !!forzar });
    ponSi({ google: j.eventos, googleError: null });
  } catch (e) { ponLocal({ googleError: e.codigo === "sin-red" ? null : e.codigo }); if (forzar) throw e; }
  if (mio) sincroniza(); // lo que ya está en Google deja de estar pendiente aquí
}
// Un toque: Android pregunta, y si dices que sí queda conectado. Si algo falla, todo se queda como estaba.
export async function conectaMovil() {
  const { casa } = estadoLocal(), p = await calendario("calendariopermiso");
  if (p.error) throw fallo(p.error);
  const antes = escribe({ "cfg/google": { movil: Date.now() } });
  try {
    for (let i = 0; i < 40 && pendientes()["cfg/google"]; i++) { await sincroniza(); await new Promise((f) => setTimeout(f, 250)); }
    if (pendientes()["cfg/google"]) throw fallo("sin-red");
    ponLocal({ googleError: null });
    await leeGoogle(true);
  } catch (e) { manda("calendarioquita"); escribe(antes); ponLocal({ googleError: null }); throw e; }
}
export function quitaGoogle() {
  puente().then((si) => si && manda("calendarioquita"));
  escribe({ "cfg/google": null }); ponLocal({ google: null, googleError: null, calendarios: null });
}

export function arranca() {
  if (DEMO) return;
  if (estadoLocal().falla) ponLocal({ falla: null }); // lo de la otra vez no cuenta
  let t;
  alEscribir(() => { clearTimeout(t); t = setTimeout(sincroniza, 400); });
  retoma();
  const vuelta = () => { if (document.visibilityState === "visible") { ultima = Date.now(); sincroniza(); leeGoogle(); } else apunta(); };
  // Rápido mientras alguien usa la casa y tranquilo si no: una tele encendida todo el día no gasta el plan gratis.
  let toque = Date.now(), ultima = 0;
  ["pointerdown", "keydown"].forEach((e) => addEventListener(e, () => { toque = Date.now(); }, { passive: true }));
  setInterval(() => { const cada = Date.now() - Math.max(toque, novedad) < 3 * 60e3 ? 3500 : 20e3; if (Date.now() - ultima >= cada && document.visibilityState === "visible") vuelta(); }, 1000);
  addEventListener("visibilitychange", vuelta);
  addEventListener("online", vuelta);
  addEventListener("pagehide", apunta);
  vuelta();
}
