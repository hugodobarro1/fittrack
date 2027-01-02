// Lo que haces en la app: guarda lo que dicen hacer.js y entreno.js y devuelve cómo deshacerlo.
import { escribe, estado } from "./store.js";
import { alDia } from "./sync.js";
import { val } from "./registros.js";
import * as H from "./hacer.js";
import * as E from "./entreno.js";
import * as P from "./pausa.js";
import * as O from "./olvidos.js";

const con = (f) => (...a) => { const c = f(estado(), ...a); return c && escribe(c); };
export const pausa = con(P.pausa);
export const reanuda = con(P.reanuda);
export const comer = con(H.comer);
export const descomer = con(H.descomer);
export const fuera = con(H.fuera);
export const otraCosa = con(H.otraCosa); // undefined si esa comida ya está marcada
export const cambiaSuelto = con(H.cambiaSuelto);
export const cocinar = con(H.cocinar);
export const descongela = con(H.descongela);
export const congela = con(H.congela);
export const meteTaper = con(H.meteTaper);
export const cuentaTaper = con(H.cuentaTaper);
export const mueveTaper = con(H.mueveTaper);
export const separaTaper = con(H.separaTaper);
export const juntaTaper = con(H.juntaTaper);
export const ajustaTanda = con(H.ajustaTanda);
export const comprado = con(H.comprado);
export const yaTengo = con(H.yaTengo);
export const devuelve = con(H.devuelve);
export const llega = con(H.llega);
export const apuntaCompra = con(H.apuntaCompra);
export const supl = con(H.supl);
export const preparado = con(H.preparado);
export const tarea = con(H.tarea);
export const cambiaPlato = con(H.cambiaPlato);
export const intercambia = con(H.intercambia);
export const gusta = con(H.gusta);
export const borraPlato = con(H.borraPlato);
export const pesar = con(H.pesar);
export const ajustar = con(H.ajustar);
export const subeFase = con(H.subeFase);
export const fasePronto = con(H.fasePronto);
// Hoy no puedo: pasa al primer día libre, sin tocar los días fijos.
export const mueveEntreno = (f) => { const { d, c, cinta } = H.mueveEntreno(estado(), f); return { d, cinta, antes: escribe(c) }; };

// ── Entreno en vivo: un solo registro que comparten el móvil y la tele ──────
export { bate, calentar, conPlanos, corrido, grupo, laAnterior, luegoDe, marcas, mejor, minutosDe, notaAnterior, queBusca, records, reta, sugiere, ultimaVez } from "./entreno.js";
export const nuevoEjercicio = (n, sesion) => E.nuevoEjercicio(estado(), n, sesion);
export const empiezaRutina = con(E.empiezaRutina);
export const empiezaLibre = con(E.empiezaLibre);
export const anade = con(E.anade);
export const empieza = (nombre) => escribe(E.empieza(estado(), nombre));
export const vivo = (fn) => escribe({ vivo: fn(structuredClone(val(estado(), "vivo"))) });
export const corrige = con(E.corrige);
export const quitaSerie = con(E.quitaSerie);
export const bajaPeso = con(E.bajaPeso);
export const quitaEjercicio = con(E.quitaEjercicio);
export const cambiaEjercicio = con(E.cambiaEjercicio);
export const sigueHoy = con(O.sigueHoy);
// Guarda lo terminado que se quedó abierto y devuelve qué decir, si hay algo que decir.
export const cierra = (sale) => { if (!sale && !alDia()) return; const x = O.cierra(estado(), sale); if (x) escribe(x.cambios); return x?.dicho; };
export const otraSerie = con(E.otraSerie);
export const ponCalentar = con(E.ponCalentar);
export const junta = con(E.junta);
export const anota = con(E.anota);
export const ponPausa = con(E.ponPausa);
export const alarga = con(E.alarga);
export const serie = (ei, si, dato) => escribe(E.serie(estado(), ei, si, dato));
export const empiezaCinta = () => escribe(E.empiezaCinta(estado()));
export const pausaCinta = () => escribe(E.pausaCinta(estado()));
export const saltaTramo = () => escribe(E.saltaTramo(estado()));
export const dejaCinta = () => escribe({ corriendo: null });
export const acabaCinta = () => escribe(E.acabaCinta(estado()));
export function termina() {
  const c = E.termina(estado());
  escribe(c);
  const s = Object.entries(c).find(([k]) => k.startsWith("sesion/"));
  return s ? { marcas: s[1].marcas } : null;
}
