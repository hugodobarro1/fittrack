// Qué suena en Spotify, visto desde este aparato. No se guarda con tus datos: se pregunta y se olvida.
import { useSyncExternalStore } from "react";
import { DEMO, estado, estadoLocal } from "./store.js";
import { val } from "./registros.js";
import { EN_APP } from "./nativa.js";

let s = { x: null, e: null, t: 0 }, prox = 0, enCurso = false, abierta = false, orden = 0;
const oy = new Set(), pon = (y) => { s = { ...s, ...y }; oy.forEach((f) => f()); };
export const useMusica = () => useSyncExternalStore((f) => (oy.add(f), () => oy.delete(f)), () => s);
export const hayMusica = (R) => DEMO || !!val(R, "cfg/spotify")?.si;

// Conectar es un toque: Spotify se abre, aceptas la primera vez y vuelves solo. Aquí se apunta que has salido, para decírtelo a la vuelta.
const VOY = "hoy:spotify-voy";
export async function conecta(cliente) {
  const r = await pide("entra", { app: EN_APP, ...(cliente ? { cliente } : {}) });
  localStorage.setItem(VOY, JSON.stringify({ t: Date.now(), antes: r.antes }));
  location.assign(r.ir);
}
export async function vuelto() {
  let v = null; try { v = JSON.parse(localStorage.getItem(VOY)); } catch { /* nada apuntado */ }
  if (!v) return false;
  if (Date.now() - v.t > 15 * 60e3) { localStorage.removeItem(VOY); return false; }
  const x = await pide("conexion");
  if (!x.si || x.desde === v.antes || !localStorage.getItem(VOY)) return false;
  localStorage.removeItem(VOY); s = { ...s, e: null }; prox = 0;
  return true;
}

let demo;
export async function pide(que, mas) {
  if (DEMO) { demo ||= (await import("../data/demo-musica.js")).demo; return demo({ que, ...mas }); }
  const r = await fetch("/api/spotify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ casa: estadoLocal().casa, que, ...mas }) }).catch(() => null), j = await r?.json().catch(() => null);
  if (!r?.ok || !j) throw Object.assign(new Error(j?.error || "sin-red"), { codigo: j?.error || "sin-red", espera: j?.espera });
  return j;
}
export const van = (y = s) => (y.x?.ms ? Math.min(y.x.ms, y.x.van + (y.x.play ? Date.now() - y.t : 0)) : 0);

// Cada cuánto preguntar: seguido con la pestaña abierta, justo al acabar la canción, y casi nada si no suena.
export function cuando(x, e, abierta, falta) {
  if (e) return e.espera ? e.espera * 1000 : e.codigo === "spotify-entra" || e.codigo === "spotify-id" || e.codigo === "spotify-premium" ? 300e3 : abierta ? 6000 : 60e3;
  const cada = abierta ? 5000 : x?.play ? 30e3 : 60e3;
  return x?.play && falta > 0 ? Math.min(cada, falta + 1200) : cada;
}
const luego = () => { prox = Date.now() + cuando(s.x, s.e, abierta, (s.x?.ms || 0) - van()); };
const recibe = (x) => { pon({ x: { ...(s.x?.uri === x.uri ? { gusta: s.x?.gusta } : {}), ...x }, e: null, t: Date.now() }); };

export async function mira() {
  if (enCurso) return;
  enCurso = true;
  const n = orden;
  try { const x = await pide("suena", { gusta: abierta }); if (n === orden) recibe(x); } catch (e) { if (n === orden) pon({ e }); }
  enCurso = false; luego();
}
// Una orden se ve al momento en la pantalla; lo que diga Spotify después manda.
export async function manda(que, mas, ya) {
  const n = ++orden, antes = s.x;
  if (ya) pon({ x: { ...s.x, ...ya, van: ya.van ?? van() }, t: Date.now() });
  try { const x = await pide(que, mas); if (n === orden && "play" in x) recibe(x); luego(); return x; } catch (e) {
    if (n === orden) pon({ x: antes, ...(e.codigo === "spotify-no-deja" ? {} : { e }) });
    luego(); throw e;
  }
}
export function abre(si) { abierta = si; if (si) mira(); }

export function escucha() {
  const f = () => { if (document.visibilityState === "visible" && hayMusica(estado()) && Date.now() >= prox) mira(); };
  const v = () => { if (document.visibilityState === "visible") { if (!s.e?.espera) prox = 0; f(); } };
  const t = setInterval(f, 1000);
  document.addEventListener("visibilitychange", v); f();
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
}
