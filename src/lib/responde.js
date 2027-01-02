// Contestar un aviso sin abrir la app. Qué botones lleva cada uno y qué cambia al tocarlos. Función pura; la usa el servidor.
import { agenda, compra } from "./motor.js";
import * as H from "./hacer.js";
import { fusiona, val } from "./registros.js";
import { cuando, masDias } from "./fecha.js";

const LUEGO = ["luego", "Más tarde"];
export function botones(k) {
  if (k === "noche") return [["hecho", "Todo según el plan"], LUEGO];
  if (k === "entreno") return [["paso", "Hoy no puedo"], LUEGO];
  if (k === "compra") return [["hecho", "Ya lo tengo"], LUEGO];
  if (/^(comida-|descongelar-|prep|tarea)/.test(k)) return [["hecho", "Hecho"], LUEGO];
  return k.startsWith("cocinar-") ? [LUEGO] : [];
}
// → { cambios, dicho }. Sin cambios si ya estaba hecho o ha dejado de tocar.
export function responde(R, k, que, f, google = []) {
  const it = agenda(R, f, f, google), i = it.find((x) => x.k === k), nada = { dicho: "Ya estaba hecho" };
  if (que === "paso") {
    if (k !== "entreno" || !i || i.hecho) return nada;
    const { d, c } = H.mueveEntreno(R, f);
    return { cambios: c, dicho: `Pasa ${/^(hoy|mañana)$/.test(cuando(d, f)) ? "a " : "al "}${cuando(d, f).replace(/^el /, "")}` };
  }
  if (que !== "hecho") return nada;
  // Varias cosas de una vez: cada una cuenta con lo que ha dejado la anterior.
  const todas = (l, haz) => { let S = R; const cambios = {}; for (const x of l) { const c = haz(S, x); Object.assign(cambios, c); S = fusiona(S, Object.fromEntries(Object.entries(c).map(([q, v]) => [q, { v, t: (S[q]?.t || 0) + 1 }]))); } return l.length ? cambios : null; };
  if (k === "noche") {
    const c = todas(it.filter((x) => ["comida", "suplemento"].includes(x.tipo) && !x.hecho), (S, x) => (x.tipo === "comida" ? H.comer(S, f, x.slot) : H.supl(S, f, x.sid)));
    // Con eso ya está contestado: queda en el diario y no se vuelve a preguntar.
    const D = val(R, "diario/" + f, {});
    return c || !D.comida ? { cambios: { ...c, ...(D.comida ? {} : { ["diario/" + f]: { ...D, comida: "Según el plan" } }) }, dicho: c ? "Comidas de hoy apuntadas" : "Día apuntado" } : nada;
  }
  if (k === "compra") {
    const l = compra(R, f).filter((x) => !x.mano && x.para === masDias(f, 1)), c = todas(l, H.comprado);
    return c ? { cambios: c, dicho: l.length === 1 ? `${l[0].n}, en casa` : `${l.length} cosas, en casa` } : nada;
  }
  if (!i || i.hecho) return nada;
  if (i.tipo === "comida") return { cambios: H.comer(R, f, i.slot), dicho: `${i.n}, apuntado` };
  if (i.tipo === "descongelar") return { cambios: H.descongela(R, i.tanda, 1, i.media), dicho: "En la nevera para mañana" };
  if (i.tipo === "preparar") return val(R, `prep/${f}/${i.rid}`) ? nada : { cambios: H.preparado(R, f, i.rid), dicho: "Listo para mañana" };
  if (i.tipo === "tarea") return { cambios: H.tarea(R, i.id, f), dicho: `${i.n}, hecho` };
  return nada;
}
