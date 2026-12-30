// El entreno en marcha, sin pantalla ni guardado: reciben los registros y devuelven lo que cambia.
// Lo usan la app y el servidor, que es quien hace los cambios que se piden desde la tele.
import { lista, nuevoId, val } from "./registros.js";
import { cinta, ejercicio, pauta, planEntreno, tramoDe } from "./motor.js";
import { iso } from "./fecha.js";
import { sugiere } from "./carga.js";

export const ultimaVez = (R, ej) => {
  const s = lista(R, "sesion/").filter((x) => x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return s?.ejercicios.find((e) => e.n === ej).series || null;
};
// Lo que te suelta el guerrero en la cuenta atrás, por nivel: con marca (la primera frase la hace `reta` con tu dato) y la primera vez.
// El nivel que no está aquí no tiene planos: sigue con la cuenta de siempre.
const RETOS = {
  0: { marca: ["LA ÚLTIMA VEZ, #", "¿ESO ERA TODO?", "ATRÉVETE"], nueva: ["PRIMERA VEZ, ¿EH?", "YA VEREMOS", "ATRÉVETE"] },
  // Preparados, falta el sí de Hugo a los vídeos. Al quitar las barras, salen.
  // 1: { marca: ["LA ÚLTIMA VEZ, #", "YA NO DAS PENA", "SÍGUEME"], nueva: ["PRIMERA VEZ, ¿EH?", "YA NO DAS PENA", "SÍGUEME"] },
  // 2: { marca: ["LA ÚLTIMA VEZ, #", "AHORA SÍ TE VEO", "VEN A POR MÍ"], nueva: ["PRIMERA VEZ, ¿EH?", "AHORA SÍ TE VEO", "VEN A POR MÍ"] },
  // 3: { marca: ["LA ÚLTIMA VEZ, #", "CASI ME HACES SUDAR", "DEMUÉSTRALO"], nueva: ["PRIMERA VEZ, ¿EH?", "CASI ME HACES SUDAR", "DEMUÉSTRALO"] },
  // 4: { marca: ["LA ÚLTIMA VEZ, #", "SOLO QUEDAS TÚ", "SUPÉRAME"], nueva: ["PRIMERA VEZ, ¿EH?", "SOLO QUEDAS TÚ", "SUPÉRAME"] },
};
export const conPlanos = (n) => n in RETOS;
// `#` es tu mejor serie del último día, sin contar las de aproximación
export function reta(R, ej, n = 0) {
  const S = (ultimaVez(R, ej) || []).filter((s) => s.ok !== false && s.t !== "aprox" && s.reps > 0), bw = ejercicio(R, ej).bw, x = Math.max(0, ...S.map((s) => (bw ? s.reps : s.kg) || 0));
  const que = ej === "Plancha" ? "SEGUNDO" : bw ? "REPETICION" : "KILO", una = que === "REPETICION" ? "REPETICIÓN" : que;
  const dato = `${String(x).replace(".", ",")} ${x === 1 ? una : que + (que === "REPETICION" ? "ES" : "S")}`;
  return x ? RETOS[n].marca.map((f) => f.replace("#", dato)) : RETOS[n].nueva;
}
export { sugiere };
export function nuevoEjercicio(R, n, sesion) {
  const P = pauta(R, sesion, n);
  return { n, m: ejercicio(R, n).muscle, pausa: P.pausa, series: P.series.map((t) => ({ t, kg: null, reps: null, ok: false })) };
}
export const empieza = (R, nombre) => ({ vivo: { nombre, ini: Date.now(), ej: 0, ejercicios: planEntreno(R).sesiones[nombre].map((e) => nuevoEjercicio(R, e.n || e, nombre)) } });
export function serie(R, ei, si, dato) {
  const v = structuredClone(val(R, "vivo")), s = v.ejercicios[ei].series[si];
  const sug = sugiere(R, v.ejercicios[ei].n, si);
  Object.assign(s, dato);
  if (dato.ok) {
    v.hecha = [ei, si]; v.cal = true;
    s.kg ??= sug.kg ?? 0; s.reps ??= sug.reps;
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
