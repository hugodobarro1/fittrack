// La pausa: con `cfg/pausa` puesta no hay comidas, entrenos, compra ni avisos del plan. La agenda y las tareas siguen.
//   { on, desde, hasta, cero, inicio, hist: [[desde, hasta]] }   `hasta` = primer día activo (o nada, sin fecha).
// Todo se deduce de las fechas: al llegar `hasta` la app sigue sola, sin que nadie tenga que escribir nada.
import { lista, suya, val } from "./registros.js";
import { difDias } from "./fecha.js";

const lee = (R) => val(R, "cfg/pausa", {});
export function enPausa(R, f) {
  const c = lee(R);
  return !!(c.on && f >= c.desde && (!c.hasta || f < c.hasta)) || (c.hist || []).some(([a, b]) => f >= a && f < b);
}
export const vuelta = (R) => { const c = lee(R); return c.on ? c.hasta || null : null; };
// Desde cuándo cuentan las semanas del plan: si se paró antes de empezar de verdad, desde el día que se arranca.
export function inicio(R) { const c = lee(R); return (c.on && c.cero ? c.hasta || c.desde : c.inicio) || ""; }
export const nuevo = (R) => !!lee(R).cero && !!lee(R).on; // aún no había empezado
// Último día en que acabó una pausa, para no contar como fallo lo que hubo dentro.
export function finPausa(R, hoy) { const c = lee(R); return [...(c.hist || []).map((x) => x[1]), c.on && c.hasta && c.hasta <= hoy ? c.hasta : ""].sort().at(-1) || ""; }
export const mayor = (a, b) => ((a || "") > (b || "") ? a : b || "");

const cierra = (c, f) => ({ on: false, inicio: c.cero && f > c.desde ? f : c.inicio || null, hist: [...(c.hist || []), ...(f > c.desde ? [[c.desde, f]] : [])].slice(-20) });
export function pausa(R, hoy, hasta = null) {
  let c = lee(R);
  if (hasta && hasta <= hoy) hasta = null;
  if (c.on && enPausa(R, hoy)) return { "cfg/pausa": { ...c, hasta } };
  if (c.on) c = cierra(c, c.hasta);
  const hechos = [...lista(R, "sesion/"), ...lista(R, "cinta/")].filter((x) => suya(x) && x.fecha >= (c.inicio || "")).length;
  return { "cfg/pausa": { on: true, desde: hoy, hasta, cero: hechos < 3, inicio: c.inicio || null, hist: c.hist || [] } };
}
export function reanuda(R, hoy) { const c = lee(R); return c.on ? { "cfg/pausa": cierra(c, enPausa(R, hoy) ? hoy : c.hasta) } : null; }
// Días que faltan para volver; nada si no está en pausa o no hay fecha.
export const faltaVolver = (R, hoy) => (enPausa(R, hoy) && vuelta(R) ? difDias(hoy, vuelta(R)) : null);
