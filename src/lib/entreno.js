// El entreno en marcha, sin pantalla ni guardado: reciben los registros y devuelven lo que cambia.
// Lo usan la app y el servidor, que es quien hace los cambios que se piden desde la tele.
import { lista, nuevoId, val } from "./registros.js";
import { cinta, ejercicio, pauta, planEntreno, tramoDe } from "./motor.js";
import { iso } from "./fecha.js";

export const ultimaVez = (R, ej) => {
  const s = lista(R, "sesion/").filter((x) => x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return s?.ejercicios.find((e) => e.n === ej).series || null;
};
// Doble progresión: suma repeticiones hasta el tope de la fase y entonces sube 2 kg.
export function sugiere(R, ej, i, sesion = val(R, "vivo")?.nombre) {
  const bw = ejercicio(R, ej).bw, P = pauta(R, sesion, ej), [min, max] = P.reps, t = P.series[i] || P.series.at(-1);
  const u = ultimaVez(R, ej)?.filter((x) => x.t !== "aprox");
  if (!u?.length) { // la primera vez, el peso de salida que haya puesto el entrenador (cfg/entreno.arranque)
    const a = bw ? 0 : val(R, "cfg/entreno", {}).arranque?.[ej] ?? null;
    return { kg: a && t === "aprox" ? Math.round(a * 0.6) : a, reps: t === "aprox" ? 6 : min, ...(!bw && a !== null ? { primera: true } : {}) };
  }
  const s = u[Math.min(i, u.length - 1)], sube = !bw && u.every((x) => x.reps >= max), kg = sube ? s.kg + (P.sube || 2) : s.kg;
  if (P.fijo) return { kg: s.kg, reps: min };
  if (t === "aprox") return { kg: bw ? 0 : Math.round(kg * 0.6), reps: 6, sube };
  return { kg, reps: bw ? s.reps + 1 : sube ? min : Math.max(min, Math.min(max, s.reps + 1)), sube };
}
export function nuevoEjercicio(R, n, sesion) {
  const P = pauta(R, sesion, n);
  return { n, m: ejercicio(R, n).muscle, pausa: P.pausa, series: P.series.map((t) => ({ t, kg: null, reps: null, ok: false })) };
}
export const empieza = (R, nombre) => ({ vivo: { nombre, ini: Date.now(), ej: 0, ejercicios: planEntreno(R).sesiones[nombre].map((e) => nuevoEjercicio(R, e.n || e, nombre)) } });
export function serie(R, ei, si, dato) {
  const v = structuredClone(val(R, "vivo")), s = v.ejercicios[ei].series[si];
  const sug = sugiere(R, v.ejercicios[ei].n, si), prev = v.ejercicios[ei].series[si - 1];
  Object.assign(s, dato);
  if (dato.ok) {
    v.hecha = [ei, si]; v.cal = true;
    s.kg ??= (prev && prev.t === s.t ? prev.kg : null) ?? sug.kg ?? 0; s.reps ??= sug.reps;
    v.descanso = Date.now() + (s.t === "aprox" ? 60 : v.ejercicios[ei].pausa || 90) * 1000;
    v.total = v.descanso - Date.now();
    if (v.ejercicios[ei].series.every((x) => x.ok)) { const falta = (e) => e.series.some((x) => !x.ok), luego = v.ejercicios.findIndex((e, i) => i > ei && falta(e)), sig = luego >= 0 ? luego : v.ejercicios.findIndex(falta); if (sig >= 0) v.ej = sig; else v.descanso = null; }
  } else if (dato.ok === false) v.descanso = null;
  return { vivo: v };
}
export const mejor = (a, b) => !b || a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
export function records(R, menos) {
  const o = {};
  for (const s of lista(R, "sesion/")) if (s.id !== menos) for (const e of s.ejercicios) for (const x of e.series) if (x.t !== "aprox" && mejor(x, o[e.n])) o[e.n] = { ...x, fecha: s.fecha };
  return o;
}
export function termina(R) {
  const v = val(R, "vivo"), rec = records(R);
  const ejercicios = v.ejercicios.map((e) => ({ n: e.n, m: e.m, series: e.series.filter((s) => s.ok).map(({ kg, reps, t, rir }) => ({ kg: kg || 0, reps, t, ...(rir === undefined ? {} : { rir }) })) })).filter((e) => e.series.length);
  const marcas = ejercicios.filter((e) => rec[e.n] && e.series.some((s) => s.t !== "aprox" && mejor(s, rec[e.n]))).map((e) => e.n);
  return { vivo: null, ...(ejercicios.length ? { ["sesion/" + nuevoId()]: { nombre: v.nombre, fecha: iso(new Date(v.ini)), min: Math.max(1, Math.round((Date.now() - v.ini) / 6e4)), ejercicios, marcas } } : {}) };
}
export const empiezaCinta = (R) => { const { tramos, rondas, extra } = cinta(R); return { corriendo: { ini: Date.now(), tramos, rondas, extra } }; };
export const pausaCinta = (R) => { const v = val(R, "corriendo"); return { corriendo: v.parado ? { ...v, ini: v.ini + Date.now() - v.parado, parado: null } : { ...v, parado: Date.now() } }; };
export const saltaTramo = (R) => { const v = val(R, "corriendo"); return { corriendo: { ...v, ini: v.ini - tramoDe(v, Date.now()).quedan * 1000 } }; };
export function acabaCinta(R) {
  const v = val(R, "corriendo"), x = tramoDe(v, Date.now());
  return { corriendo: null, ["cinta/" + nuevoId()]: { fecha: iso(new Date(v.ini)), min: Math.round(x.van / 60), entera: x.fin, plan: `${v.rondas}×${v.tramos.find((t) => t.t === "corre").s / 60}` } };
}
