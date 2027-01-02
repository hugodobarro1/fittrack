// Tus rutinas: funciones puras que devuelven lo que hay que guardar. Nunca tocan cfg/entreno, que es lo que manda el entrenador.
import { lista, nuevoId, suya, val } from "./registros.js";
import { ejercicio, LIBRE, planEntreno, rutinas } from "./motor.js";
import { guardable, MUSCULOS } from "./catalogo.js";
import { enSegundos } from "../data/ejercicios.js";

export const TOPE = 30; // ejercicios por rutina, y rutinas
const entre = (x, a, b) => Math.min(b, Math.max(a, Math.round(x) || a));
// El mismo formato que un ejercicio de una sesión del plan.
export const pasa = ({ n, s, r, p, junto }) => ({ n, series: Array(s).fill("normal"), reps: r, pausa: p, ...(junto ? { junto: true } : {}) });
export const nuevo = (n) => pasa({ n, s: 3, r: enSegundos(n) ? [20, 45] : [8, 12], p: 90 });
export const limpia = (l) => l.slice(0, TOPE).map((e, i) => { const a = entre(e.reps[0], 1, 300), b = entre(e.reps[1], 1, 300); return { ...e, series: e.series.slice(0, 10), reps: [Math.min(a, b), Math.max(a, b)], pausa: entre(e.pausa, 15, 600), ...(e.junto && i < l.length - 1 ? { junto: true } : { junto: undefined }) }; }).map((e) => JSON.parse(JSON.stringify(e)));
// Un nombre que no choque con otra rutina ni con una sesión del plan: el nombre es lo que las distingue en el historial.
export function nombreLibre(R, n, id) {
  const base = (n || "").trim().replace(/\s+/g, " ").slice(0, 40) || "Mi rutina", ya = new Set([LIBRE, "Cinta", ...Object.keys(planEntreno(R).sesiones), ...rutinas(R).filter((r) => r.id !== id).map((r) => r.n)].map((x) => x.toLowerCase()));
  for (let i = 1; ; i++) { const x = i > 1 ? `${base} ${i}` : base; if (!ya.has(x.toLowerCase())) return x; }
}
export function guarda(R, { id = nuevoId(), n, l }) {
  if (!l.length || (!val(R, "rutina/" + id) && rutinas(R).length >= TOPE)) return null;
  const c = { ["rutina/" + id]: { n: nombreLibre(R, n, id), l: limpia(l) } };
  for (const e of l) if (!val(R, "ejercicio/" + e.n)) Object.assign(c, guardable(e.n));
  return c;
}
export const duplica = (R, id) => { const r = val(R, "rutina/" + id); return r && guarda(R, { n: r.n.replace(/ \d+$/, ""), l: r.l }); };
export const borra = (R, id) => (val(R, "rutina/" + id) ? { ["rutina/" + id]: null } : null);
// De un entreno ya hecho sale una rutina: sus ejercicios, las series de trabajo que hizo y un margen de repeticiones alrededor.
export const deEntreno = (s) => s.ejercicios.map((e) => {
  const S = e.series.filter((x) => !["aprox", "baja", "extra"].includes(x.t)), m = S.length ? Math.min(...S.map((x) => x.reps)) : 8, a = enSegundos(e.n) ? Math.max(10, m - (m % 5)) : m < 8 ? Math.max(1, m) : Math.min(15, m);
  return pasa({ n: e.n, s: Math.max(1, S.length), r: [a, a + (enSegundos(e.n) ? 15 : 4)], p: 90 });
});
export const ultimoLibre = (R) => lista(R, "sesion/").filter((s) => suya(s) && s.rutina === "libre" && s.ejercicios.length).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))[0];
// Minutos: 5 de calentar, unos 40 segundos por serie y el descanso. En los unidos se descansa una vez por vuelta.
export const minutos = (l) => 5 + Math.round(l.reduce((t, e) => t + e.series.length * (40 + (e.junto ? 0 : e.pausa)), 0) / 60);
export const mueve = (l, i, d) => { const j = i + d; if (j < 0 || j >= l.length) return l; const o = [...l]; [o[i], o[j]] = [o[j], o[i]]; return o; };

// Un ejercicio tuyo que no está en ninguna lista.
export function inventa(R, { n, muscle, bw }) {
  const x = (n || "").trim().replace(/\s+/g, " ").replace(/^./, (c) => c.toUpperCase()).slice(0, 50);
  return x && MUSCULOS.includes(muscle) ? { n: x, c: { ["ejercicio/" + x]: { muscle, cues: [], eq: [], ...(bw ? { bw: true } : {}), propio: true } } } : null;
}
export const enUso = (R, n) => lista(R, "sesion/").some((s) => s.ejercicios.some((e) => e.n === n)) || rutinas(R).some((r) => r.l.some((e) => e.n === n)) || !!val(R, "vivo")?.ejercicios.some((e) => e.n === n);

// Los que ya ha hecho, el más reciente primero. Detrás, los del plan que aún no ha tocado.
export function usados(R) {
  const S = lista(R, "sesion/").sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 40).flatMap((s) => s.ejercicios.map((e) => e.n));
  return [...new Set([...S, ...Object.values(planEntreno(R).sesiones).flat().map((x) => x.n || x)])];
}
// Lo que enseña la ficha: la última vez, la mejor marca y cuántos días lo ha hecho.
export function historial(R, n) {
  const bw = ejercicio(R, n).bw, D = lista(R, "sesion/").filter((s) => s.ejercicios.some((e) => e.n === n)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  const ult = D[0] && { fecha: D[0].fecha, series: D[0].ejercicios.find((e) => e.n === n).series.filter((x) => x.t !== "aprox") };
  return { bw, dias: D.length, ult: ult?.series.length ? ult : null };
}
