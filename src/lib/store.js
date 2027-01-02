import { useSyncExternalStore } from "react";
import { fusiona, val } from "./registros.js";

export const DEMO = import.meta.env.VITE_DEMO === "1" || new URLSearchParams(location.search).has("demo");
const CLAVE = DEMO ? "hoy:demo" : "hoy:casa", LOCAL = CLAVE + ":este-aparato";
const lee = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };

let R = fusiona({}, lee(CLAVE, {}));
// Solo de este aparato: llave de la casa, eventos de Google ya leídos y nombre de la pantalla.
let local = lee(LOCAL, {});
let pend = new Set(local.pend || []), reloj = 0, guardado = true;
const oyentes = new Set();
const avisa = () => oyentes.forEach((f) => f());

let temp, sucio = false; // `sucio`: hay algo que aún no está escrito en el aparato
function guarda() {
  sucio = true;
  clearTimeout(temp);
  if (globalThis.document?.visibilityState === "hidden") return guardaYa(); // ya se ha ido: el cambio de un toque llega un pelo después que él
  temp = setTimeout(guardaYa, 120);
}
function guardaYa() {
  clearTimeout(temp);
  if (!sucio) return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(R));
    localStorage.setItem(LOCAL, JSON.stringify({ ...local, pend: [...pend] }));
    guardado = true; sucio = false;
  } catch { guardado = false; }
}
// Al salir o pasar a otra app se guarda en el acto: en el móvil puede que no haya otro aviso antes de que la cierren.
addEventListener("pagehide", guardaYa);
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") guardaYa(); });
// Dos pestañas del mismo aparato: se escuchan entre sí.
addEventListener("storage", (e) => { if (e.key === CLAVE && e.newValue) { const n = fusiona(R, JSON.parse(e.newValue)); if (n !== R) { R = n; sucio = true; avisa(); } } });

export const estado = () => R;
export const estadoLocal = () => local;
export const seGuarda = () => guardado;
export function ponLocal(x) { local = { ...local, ...x }; guarda(); avisa(); }
export function pendientes() { return Object.fromEntries([...pend].filter((k) => R[k]).map((k) => [k, R[k]])); }
export function marcaEnviados(env) { let va = false; for (const k in env) if (R[k]?.t === env[k].t && pend.delete(k)) va = true; if (va) guarda(); } // cada pregunta a la casa pasa por aquí: sin nada enviado, no hay nada que guardar
export function todoPendiente() { pend = new Set(Object.keys(R)); }

export function recibe(cambios) {
  const n = fusiona(R, cambios);
  if (n !== R) { R = n; guarda(); avisa(); }
}
export function siembra(cambios) { // generado solo: t bajo, no pisa nada
  const n = fusiona(R, cambios);
  if (n === R) return;
  for (const k in cambios) pend.add(k);
  R = n; guarda(); avisa();
}

let ultimo = null;
// escribe({ "clave": valor | null }) en un solo paso, con deshacer.
export function escribe(cambios) {
  reloj = Math.max(Date.now(), reloj + 1);
  const antes = {}, con = {};
  for (const [k, v] of Object.entries(cambios)) { antes[k] = val(R, k, null); con[k] = { v, t: Math.max(reloj, (R[k]?.t || 0) + 1) }; pend.add(k); }
  R = fusiona(R, con);
  ultimo = antes;
  guarda(); avisa();
  empuja?.();
  return antes;
}
export const deshaz = (antes = ultimo) => antes && escribe(antes);
let empuja = null;
export const alEscribir = (f) => { empuja = f; };

const sus = (f) => (oyentes.add(f), () => oyentes.delete(f));
export const useR = () => useSyncExternalStore(sus, estado);
export const useLocal = () => useSyncExternalStore(sus, estadoLocal);
export function vacia() { R = {}; pend = new Set(); local = {}; sucio = true; guardaYa(); avisa(); }
