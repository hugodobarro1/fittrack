// El estado de la casa es un mapa plano  clave -> { v, t }.
// Gana siempre la escritura más reciente (t). Así el móvil, la tele y la cocina
// pueden escribir a la vez, incluso sin conexión, y acabar iguales.
// v = null significa borrado. t = 1 marca lo generado solo: cualquier cambio tuyo gana.
import { ponAlimento } from "../data/alimentos.js";
import { compone } from "./series.js";

export const gana = (a, b) => !b || a.t > b.t || (a.t === b.t && JSON.stringify(a.v) > JSON.stringify(b.v));

export function fusiona(R, cambios) {
  let out = R; const tocadas = [];
  for (const [k, r] of Object.entries(cambios)) {
    if (!r || typeof r.t !== "number" || !gana(r, out[k])) continue;
    if (out === R) out = { ...R };
    out[k] = { v: r.v, t: r.t }; tocadas.push(k);
    if (k.startsWith("alimento/")) ponAlimento(k.slice(9), r.v);
  }
  if (out !== R) { for (const [k, v] of Object.entries(compone(out, tocadas))) out[k] = { v, t: out[k].t }; hechos.add(out); }
  return out;
}
// Lo que sale de fusiona ya no cambia: sus claves se agrupan una vez por tipo. Con años de historial, recorrerlo todo en cada lista tardaba segundos.
const hechos = new WeakSet(), indice = new WeakMap();
export const quieto = (R) => (hechos.add(R), R); // para un mapa hecho a mano que ya no se va a tocar
function claves(R, pre) {
  const i = pre.indexOf("/") + 1;
  if (!i || !hechos.has(R)) return Object.keys(R);
  let m = indice.get(R);
  if (!m) { m = new Map(); for (const k in R) { const q = k.slice(0, k.indexOf("/") + 1), l = m.get(q); l ? l.push(k) : m.set(q, [k]); } indice.set(R, m); }
  return m.get(pre.slice(0, i)) || [];
}

export const val = (R, k, def) => { const r = R[k]; return r && r.v !== null && r.v !== undefined ? r.v : def; };
export function lista(R, pre) {
  const out = [];
  for (const k of claves(R, pre)) if (k.startsWith(pre) && R[k].v !== null) out.push({ id: k.slice(pre.length), ...R[k].v });
  return out;
}
// Lo traído de otra app (importa.js) es historial: se ve, pero no mueve el plan, los avisos ni los niveles.
export const suya = (x) => !x.id.startsWith("imp-");
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Lo que admite el servidor en un solo dato. Lo demás ni se manda: un cambio que no vale echaría atrás a los que van con él.
export const MAX_VALOR = 30000;
export const cabe = (k, r) => k.length <= 200 && JSON.stringify(r?.v ?? null).length <= MAX_VALOR && Number.isSafeInteger(r?.t) && r.t >= 0;

// Ni la conexión con Google ni sus cambios sueltos, que moverían citas de hoy, ni el entreno que esté en marcha. Una cita que ya pasó a Google vive allí: devolverla la repetiría.
const aparte = (R, k) => /^(cfg\/google$|gcambio\/|vivo$|corriendo$|serie\/)/.test(k) || (k.startsWith("evento/") && R[k]?.v === null && !!val(R, "cfg/google"));
// Lo que hay que escribir para volver a una copia. Manda la copia aunque el dato se cambiara o borrara después; lo creado más tarde no se toca.
export const porRestaurar = (R, copia) => Object.fromEntries(Object.entries(copia).filter(([k, r]) => !aparte(R, k) && JSON.stringify(R[k]?.v ?? null) !== JSON.stringify(r.v ?? null)).map(([k, r]) => [k, r.v]));
