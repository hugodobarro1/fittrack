// El estado de la casa es un mapa plano  clave -> { v, t }.
// Gana siempre la escritura más reciente (t). Así el móvil, la tele y la cocina
// pueden escribir a la vez, incluso sin conexión, y acabar iguales.
// v = null significa borrado. t = 1 marca lo generado solo: cualquier cambio tuyo gana.
import { ponAlimento } from "../data/alimentos.js";

export const gana = (a, b) => !b || a.t > b.t || (a.t === b.t && JSON.stringify(a.v) > JSON.stringify(b.v));

export function fusiona(R, cambios) {
  let out = R;
  for (const [k, r] of Object.entries(cambios)) {
    if (!r || typeof r.t !== "number" || !gana(r, out[k])) continue;
    if (out === R) out = { ...R };
    out[k] = { v: r.v, t: r.t };
    if (k.startsWith("alimento/")) ponAlimento(k.slice(9), r.v);
  }
  return out;
}

export const val = (R, k, def) => { const r = R[k]; return r && r.v !== null && r.v !== undefined ? r.v : def; };
export function lista(R, pre) {
  const out = [];
  for (const k in R) if (k.startsWith(pre) && R[k].v !== null) out.push({ id: k.slice(pre.length), ...R[k].v });
  return out;
}
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Lo que hay que escribir para volver a una copia. Manda la copia aunque el dato se cambiara o borrara después; lo creado más tarde no se toca.
export const porRestaurar = (R, copia) => Object.fromEntries(Object.entries(copia).filter(([k, r]) => JSON.stringify(R[k]?.v ?? null) !== JSON.stringify(r.v ?? null)).map(([k, r]) => [k, r.v]));
