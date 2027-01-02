// Contestar un aviso sin abrir la app. Qué botones lleva cada uno y qué cambia al tocarlos. Función pura; la usa el servidor.
import { agenda, compra, prever, tocaCinta } from "./motor.js";
import * as H from "./hacer.js";
import { fusiona, val } from "./registros.js";
import { cuando, masDias } from "./fecha.js";

const LUEGO = ["luego", "Más tarde"];
export function botones(k) {
  if (k === "noche") return [["hecho", "Todo según el plan"], LUEGO];
  if (k === "entreno") return [["paso", "Hoy no puedo"], LUEGO];
  if (k === "compra") return [["hecho", "Ya lo tengo"], LUEGO];
  if (/^(comida-|vispera$|descongelar-|prep|tarea)/.test(k)) return [["hecho", "Hecho"], LUEGO];
  return k.startsWith("cocinar-") ? [LUEGO] : [];
}
// Pasa un entreno al primer día libre y dice si ese día había cinta, que se queda sin hacer.
export function pasaEntreno(R, f, hoy = f) {
  const { d, c } = H.mueveEntreno(R, f), q = cuando(d, hoy);
  return { cambios: c, dicho: `Pasa ${q === "mañana" ? "a mañana" : `al ${q.replace(/^el /, "")}`}${tocaCinta(R, d) ? ". Ese día te quedas sin cinta" : ""}` };
}
// Comerse lo que aún no consta como cocinado es haberlo cocinado: las raciones previstas, una a la nevera y el resto al congelador.
function come(R, f, slot) {
  const p = prever(R, f, 1), c = p.plan[f]?.[slot]?.de === "cocinar" && p.cocinar.find((x) => x.slot === slot), a = c ? H.cocinar(R, c.r, 1, c.raciones - 1) : {};
  return { ...a, ...H.comer(con(R, a), f, slot) };
}
const con = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([q, v]) => [q, { v, t: (R[q]?.t || 0) + 1 }])));
// → { cambios, dicho }. Sin cambios si ya estaba hecho o ha dejado de tocar.
export function responde(R, k, que, f, google = []) {
  const it = agenda(R, f, f, google), i = it.find((x) => x.k === k), nada = { dicho: "Ya estaba hecho" };
  if (que === "paso") {
    const e = it.find((x) => x.k === "entreno");
    return ["entreno", "manana"].includes(k) && e && !e.hecho ? pasaEntreno(R, f) : nada;
  }
  if (que !== "hecho") return nada;
  // Varias cosas de una vez: cada una cuenta con lo que ha dejado la anterior.
  const todas = (l, haz) => { let S = R; const cambios = {}; for (const x of l) { const c = haz(S, x); Object.assign(cambios, c); S = con(S, c); } return l.length ? cambios : null; };
  if (k === "noche") {
    const c = todas(it.filter((x) => ["comida", "suplemento"].includes(x.tipo) && !x.hecho), (S, x) => (x.tipo === "comida" ? come(S, f, x.slot) : H.supl(S, f, x.sid)));
    // Con eso ya está contestado: queda en el diario y no se vuelve a preguntar.
    const D = val(R, "diario/" + f, {});
    return c || !D.comida ? { cambios: { ...c, ...(D.comida ? {} : { ["diario/" + f]: { ...D, comida: "Según el plan" } }) }, dicho: c ? "Comidas apuntadas" : "Día apuntado" } : nada;
  }
  if (k === "compra") {
    const l = compra(R, f).filter((x) => !x.mano && x.para === masDias(f, 1)), c = todas(l, H.comprado);
    return c ? { cambios: c, dicho: l.length === 1 ? `${l[0].n}, en casa` : `${l.length} cosas, en casa` } : nada;
  }
  if (k === "vispera") {
    const c = todas(it.filter((x) => ["descongelar", "preparar"].includes(x.tipo) && !x.hecho), (S, x) => (x.tipo === "preparar" ? H.preparado(S, f, x.rid) : H.descongela(S, x.tanda, 1, x.media)));
    return c ? { cambios: c, dicho: "Listo para mañana" } : nada;
  }
  if (!i || i.hecho) return nada;
  if (i.tipo === "comida") return { cambios: come(R, f, i.slot), dicho: `${i.n}, ${i.de === "cocinar" ? "cocinado y apuntado" : "apuntado"}` };
  if (i.tipo === "descongelar") return { cambios: H.descongela(R, i.tanda, 1, i.media), dicho: "En la nevera para mañana" };
  if (i.tipo === "preparar") return val(R, `prep/${f}/${i.rid}`) ? nada : { cambios: H.preparado(R, f, i.rid), dicho: "Listo para mañana" };
  if (i.tipo === "tarea") return { cambios: H.tarea(R, i.id, f), dicho: `${i.n}, hecho` };
  return nada;
}
