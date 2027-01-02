import { useSyncExternalStore } from "react";
import { fusiona, quieto, val } from "./registros.js";
import { reparte, revierte } from "./series.js";

export const DEMO = import.meta.env.VITE_DEMO === "1" || new URLSearchParams(location.search).has("demo");
const CLAVE = DEMO ? "hoy:demo" : "hoy:casa", LOCAL = CLAVE + ":este-aparato";
const lee = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };

const crudo = () => { try { return localStorage.getItem(LOCAL); } catch { return null; } };

let visto = crudo(); // cómo quedó lo de este aparato la última vez: si ahora es otra cosa, ha guardado otra pestaña
let R = fusiona({}, lee(CLAVE, {}));
// Solo de este aparato: llave de la casa, eventos de Google ya leídos y nombre de la pantalla.
let local = lee(LOCAL, {});
let pend = new Set(local.pend || []), reloj = 0, guardado = true;
let tocado = {}; // lo que ha cambiado esta pestaña desde que guardó
const llego = new Map(); // con qué hora tiene cada cosa el servidor: otra pestaña puede creer aún que falta
const oyentes = new Set();
const avisa = () => oyentes.forEach((f) => f());

let temp, sucio = false; // `sucio`: hay algo que aún no está escrito en el aparato
function guarda() {
  sucio = true;
  clearTimeout(temp);
  if (globalThis.document?.visibilityState === "hidden") return guardaYa(); // ya se ha ido: el cambio de un toque llega un pelo después que él
  temp = setTimeout(guardaYa, 120);
}
// Otra pestaña ha guardado: se suma a lo de esta. Antes la última en guardar borraba lo que la otra tenía sin enviar, y hasta la llave de la casa.
function junta() {
  const o = lee(LOCAL, null);
  if (!o) return false;
  local = { ...o, ...tocado };
  (o.pend || []).forEach((k) => R[k] && llego.get(k) !== R[k].t && pend.add(k));
  return true;
}
function guardaYa() {
  clearTimeout(temp);
  if (!sucio) return;
  const l = crudo(), otra = l && l !== visto;
  if (otra) { R = fusiona(R, lee(CLAVE, {})); junta(); }
  try {
    // Primero la lista de lo que falta por enviar: si no cabe todo, mejor enviar algo de más que dejarlo sin enviar. `sello` distingue una vez de otra.
    const x = JSON.stringify({ ...local, pend: [...pend], sello: Math.random() });
    localStorage.setItem(LOCAL, x); visto = x; tocado = {};
    localStorage.setItem(CLAVE, JSON.stringify(R));
    guardado = true; sucio = false;
  } catch { guardado = false; }
  if (otra) avisa();
}
// Al salir o pasar a otra app se guarda en el acto: en el móvil puede que no haya otro aviso antes de que la cierren.
addEventListener("pagehide", guardaYa);
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") guardaYa(); });
// Dos pestañas del mismo aparato: se escuchan entre sí.
addEventListener("storage", (e) => { if (e.key === LOCAL && e.newValue && junta()) avisa(); if (e.key === CLAVE && e.newValue) { const n = fusiona(R, JSON.parse(e.newValue)); if (n !== R) { R = n; sucio = true; junta(); avisa(); } } });

export const estado = () => R;
export const estadoLocal = () => local;
export const seGuarda = () => guardado;
export function ponLocal(x) { local = { ...local, ...x }; Object.assign(tocado, x); guarda(); avisa(); }
export function pendientes() { return Object.fromEntries([...pend].filter((k) => R[k]).map((k) => [k, R[k]])); }
export function marcaEnviados(env) { let va = false; for (const k in env) if (R[k]?.t === env[k].t) { va = pend.delete(k) || va; llego.set(k, env[k].t); } if (va) guarda(); } // cada pregunta a la casa pasa por aquí: sin nada enviado, no hay nada que guardar
export function todoPendiente() { pend = new Set(Object.keys(R)); llego.clear(); }

// Lo que dice el servidor es lo que hay, menos lo que aquí esté sin enviar. Con un reloj adelantado quedaba una hora futura, y lo que se cambiaba después en otro aparato no llegaba nunca.
// hora: la del servidor, que no guarda nada más de un minuto por delante: lo que aquí la pase es de un reloj adelantado.
// enviado: lo que se acaba de mandar. todo: si viene la casa entera. entra: cuándo se unió un aparato que no tenía casa; en lo de antes manda la casa, y lo generado sin ella no vale.
export function recibe(cambios, { enviado = {}, todo, entra, hora = Infinity } = {}) { // → si hay algo más que enviar
  if (!todo && !entra && !Object.keys(cambios).length) return false;
  const base = { ...R }, soltar = (k) => { delete base[k]; pend.delete(k); };
  let faltan = false;
  if (entra) for (const k in R) if (R[k].t < 1e12 || (k in cambios && R[k].t <= entra)) soltar(k);
  for (const [k, r] of Object.entries(cambios)) {
    const a = base[k];
    if (!a || pend.has(k) || a.t < r.t) continue;
    const igual = JSON.stringify(a.v) === JSON.stringify(r.v);
    if (igual ? a.t !== r.t : a.t === r.t || enviado[k]?.t === a.t || a.t > hora + 6e4) delete base[k];
    else if (!igual) { pend.add(k); faltan = true; } // lo de aquí es posterior y no estaba en la lista: se vuelve a enviar
  }
  if (todo) for (const k in base) if (!(k in cambios) && !pend.has(k)) { pend.add(k); faltan = true; } // el servidor no lo tiene
  const n = fusiona(base, cambios), nuevo = Object.keys(n).length !== Object.keys(R).length || Object.keys(cambios).some((k) => n[k] !== R[k]);
  // Una sesión guardada sin las series que apuntó otro aparato: aquí ya está completa, y así se queda en la casa.
  for (const k in n) if (k.startsWith("sesion/") && n[k] !== base[k] && n[k].v && JSON.stringify(n[k].v) !== JSON.stringify((cambios[k]?.t === n[k].t ? cambios : base)[k]?.v)) { n[k] = { v: n[k].v, t: n[k].t + 1 }; pend.add(k); faltan = true; }
  if (nuevo) R = quieto(n);
  for (const k in cambios) if (!pend.has(k)) llego.set(k, R[k].t);
  if (nuevo || faltan) guarda();
  if (nuevo) avisa();
  return faltan;
}
export function siembra(cambios) { // generado solo: t bajo, no pisa nada
  const c = Object.fromEntries(Object.entries(cambios).filter(([k, r]) => !(R[k]?.t >= r.t)));
  if (!Object.keys(c).length) return;
  Object.keys(c).forEach((k) => pend.add(k));
  R = fusiona(R, c); guarda(); avisa();
}

let ultimo = null;
const puesto = new WeakMap(); // qué se escribió en cada paso, para saber al deshacer si alguien lo ha cambiado después
// escribe({ "clave": valor | null }) en un solo paso, con deshacer.
export function escribe(cambios) {
  reloj = Math.max(Date.now(), reloj + 1);
  const antes = {}, con = {};
  for (const [k, v] of Object.entries(reparte(R, cambios))) { if (k in cambios) antes[k] = val(R, k, null); con[k] = { v: v ?? null, t: Math.max(reloj, (R[k]?.t || 0) + 1) }; pend.add(k); }
  R = fusiona(R, con);
  if (con.vivo) con.vivo = R.vivo;
  ultimo = antes; puesto.set(antes, con);
  guarda(); avisa();
  empuja?.();
  return antes;
}
export function deshaz(antes = ultimo) { // lo que otro haya cambiado después se queda como está
  const con = antes && puesto.get(antes);
  if (!con) return antes && escribe(antes);
  const c = Object.fromEntries(Object.entries(antes).filter(([k]) => JSON.stringify(R[k]?.v) === JSON.stringify(con[k].v))), v = "vivo" in antes && !("vivo" in c) && revierte(val(R, "vivo"), antes.vivo, con.vivo.v);
  return escribe(v ? { ...c, vivo: v } : c);
}
let empuja = null;
export const alEscribir = (f) => { empuja = f; };

const sus = (f) => (oyentes.add(f), () => oyentes.delete(f));
export const useR = () => useSyncExternalStore(sus, estado);
export const useLocal = () => useSyncExternalStore(sus, estadoLocal);
export function vacia() { R = {}; pend = new Set(); local = {}; visto = crudo(); llego.clear(); sucio = true; guardaYa(); avisa(); }
