// Lo que hace tu cuenta de Claude queda apuntado (hecho/ID) con lo que había antes, para poder deshacerlo.
import { lista, val } from "./registros.js";

export const hechos = (R) => lista(R, "hecho/").sort((a, b) => b.t - a.t);
// Deshace solo lo que nadie ha vuelto a tocar después.
export function deshace(R, id) {
  const x = val(R, "hecho/" + id);
  if (!x?.antes) return null;
  const c = Object.fromEntries(Object.entries(x.antes).filter(([k]) => R[k]?.t === x.t));
  return Object.keys(c).length ? { ...c, ["hecho/" + id]: null } : null;
}
