// El estado de la casa es un mapa plano  clave -> { v, t }.
// Gana siempre la escritura más reciente (t). Así el móvil, la tele y la cocina
// pueden escribir a la vez, incluso sin conexión, y acabar iguales.
// v = null significa borrado. t = 1 marca lo generado solo: cualquier cambio tuyo gana.
import { ponAlimento } from "../data/alimentos.js";

export const gana = (a, b) => !b || a.t > b.t || (a.t === b.t && JSON.stringify(a.v) > JSON.stringify(b.v));

export function fusiona(R, cambios) {
  let out = R; const nuevas = [];
  for (const [k, r] of Object.entries(cambios)) {
    if (!r || typeof r.t !== "number" || !gana(r, out[k])) continue;
    if (out === R) out = { ...R };
    if (!(k in out)) nuevas.push(k);
    out[k] = { v: r.v, t: r.t };
    if (k.startsWith("alimento/")) { ponAlimento(k.slice(9), r.v); tabla++; }
  }
  if (out !== R) { hechos.add(out); hereda(R, out, nuevas); }
  return out;
}
// Lo que sale de fusiona ya no cambia: sus claves se agrupan una vez por tipo. Con años de historial, recorrerlo todo en cada lista tardaba segundos.
const hechos = new WeakSet(), indice = new WeakMap(), grupo = (k) => k.slice(0, k.indexOf("/") + 1);
// Un toque cambia un par de claves de miles: los grupos del mapa nuevo son los del viejo y las claves nuevas, al final, que es donde están en el mapa.
function hereda(R, out, nuevas) {
  let m = indice.get(R); if (!m || nuevas.length > 50) return;
  if (nuevas.length) { m = new Map(m); for (const k of nuevas) m.set(grupo(k), [...(m.get(grupo(k)) || []), k]); }
  indice.set(out, m);
}
export const quieto = (R) => (hechos.add(R), R); // para un mapa hecho a mano que ya no se va a tocar
function claves(R, pre) {
  const i = pre.indexOf("/") + 1;
  if (!i || !hechos.has(R)) return Object.keys(R);
  let m = indice.get(R);
  if (!m) { m = new Map(); for (const k in R) { const q = grupo(k), l = m.get(q); l ? l.push(k) : m.set(q, [k]); } indice.set(R, m); }
  return m.get(pre.slice(0, i)) || [];
}
// Lo que sale de un mapa que ya no cambia se calcula una vez por mapa y argumentos (fechas o números): en cuanto se toca algo hay otro mapa, y se empieza de cero.
// `tabla` sube cuando cambia un alimento, que va en una tabla aparte. Solo para cuentas que no miren la hora ni nada de fuera de R, y lo que devuelven no se toca.
const notas = new WeakMap();
let tabla = 0;
export const recuerda = (f) => (R, ...a) => {
  if (!hechos.has(R)) return f(R, ...a);
  let n = notas.get(R), m;
  if (n?.tabla !== tabla) notas.set(R, (n = { tabla, de: new Map() }));
  if (!(m = n.de.get(f))) n.de.set(f, (m = new Map()));
  const k = a.join();
  if (!m.has(k)) m.set(k, f(R, ...a));
  return m.get(k);
};

export const val = (R, k, def) => { const r = R[k]; return r && r.v !== null && r.v !== undefined ? r.v : def; };
const filas = recuerda((R, pre) => {
  const out = [];
  for (const k of claves(R, pre)) if (k.startsWith(pre) && R[k].v !== null) out.push({ id: k.slice(pre.length), ...R[k].v });
  return out;
});
export const lista = (R, pre) => filas(R, pre).slice(); // quien la pide la puede ordenar
// Lo traído de otra app (importa.js) es historial: se ve, pero no mueve el plan, los avisos ni los niveles.
export const suya = (x) => !x.id.startsWith("imp-");
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Lo que hay que escribir para volver a una copia. Manda la copia aunque el dato se cambiara o borrara después; lo creado más tarde no se toca.
export const porRestaurar = (R, copia) => Object.fromEntries(Object.entries(copia).filter(([k, r]) => JSON.stringify(R[k]?.v ?? null) !== JSON.stringify(r.v ?? null)).map(([k, r]) => [k, r.v]));
