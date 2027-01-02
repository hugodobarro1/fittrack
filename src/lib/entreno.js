// El entreno en marcha, sin pantalla ni guardado: reciben los registros y devuelven lo que cambia.
// Lo usan la app y el servidor, que es quien hace los cambios que se piden desde la tele.
import { lista, nuevoId, val } from "./registros.js";
import { cinta, ejercicio, LIBRE, pauta, planEntreno, SIN_FALLO, tramoDe } from "./motor.js";
import { guardable } from "./catalogo.js";
import { enSegundos } from "../data/ejercicios.js";
import { iso } from "./fecha.js";
import { sugiere } from "./carga.js";
import { cuenta, puntua } from "./tipos.js";
import { rampa } from "./discos.js";

export const ultimaVez = (R, ej) => {
  const s = lista(R, "sesion/").filter((x) => x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))[0];
  return s?.ejercicios.find((e) => e.n === ej).series || null;
};
// La serie del último día con la que se compara esta: la primera de trabajo con la primera de trabajo, aunque uno de los dos días llevara más calentamiento.
export function laAnterior(R, e, si) {
  const t = e.series[si].t, igual = (s) => (cuenta({ t }) ? cuenta(s) : s.t === t), l = (ultimaVez(R, e.n) || []).filter(igual), i = e.series.slice(0, si).filter(igual).length;
  return cuenta({ t }) ? l[Math.min(i, l.length - 1)] : l[i];
}
export const queBusca = (t, P, n) => (t === "aprox" ? "Para entrar en calor" : t === "baja" ? "Hasta donde llegues" : `Busca entre ${P.reps[0]} y ${P.reps[1]} ${enSegundos(n) ? "segundos" : "repeticiones"}`);
export const notaAnterior = (R, ej) => lista(R, "sesion/").filter((x) => x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))[0]?.ejercicios.find((e) => e.n === ej).nota || "";
// Lo que te suelta el guerrero en la cuenta atrás, por nivel: con marca (la primera frase la hace `reta` con tu dato) y la primera vez.
// El nivel que no está aquí no tiene planos: sigue con la cuenta de siempre.
const RETOS = {
  0: { marca: ["LA ÚLTIMA VEZ, #", "¿ESO ERA TODO?", "ATRÉVETE"], nueva: ["PRIMERA VEZ, ¿EH?", "YA VEREMOS", "ATRÉVETE"] },
  1: { marca: ["LA ÚLTIMA VEZ, #", "YA NO DAS PENA", "SÍGUEME"], nueva: ["PRIMERA VEZ, ¿EH?", "YA NO DAS PENA", "SÍGUEME"] },
  2: { marca: ["LA ÚLTIMA VEZ, #", "AHORA SÍ TE VEO", "VEN A POR MÍ"], nueva: ["PRIMERA VEZ, ¿EH?", "AHORA SÍ TE VEO", "VEN A POR MÍ"] },
  3: { marca: ["LA ÚLTIMA VEZ, #", "CASI ME HACES SUDAR", "DEMUÉSTRALO"], nueva: ["PRIMERA VEZ, ¿EH?", "CASI ME HACES SUDAR", "DEMUÉSTRALO"] },
  4: { marca: ["LA ÚLTIMA VEZ, #", "SOLO QUEDAS TÚ", "SUPÉRAME"], nueva: ["PRIMERA VEZ, ¿EH?", "SOLO QUEDAS TÚ", "SUPÉRAME"] },
};
export const conPlanos = (n) => n in RETOS;
// `#` es tu mejor serie del último día, sin contar las de aproximación
export function reta(R, ej, n = 0) {
  const S = (ultimaVez(R, ej) || []).filter((s) => s.ok !== false && s.t !== "aprox" && s.reps > 0), bw = ejercicio(R, ej).bw, x = Math.max(0, ...S.map((s) => (bw ? s.reps : s.kg) || 0));
  const que = enSegundos(ej) ? "SEGUNDO" : bw ? "REPETICION" : "KILO", una = que === "REPETICION" ? "REPETICIÓN" : que;
  const dato = `${String(x).replace(".", ",")} ${x === 1 ? una : que + (que === "REPETICION" ? "ES" : "S")}`;
  return x ? RETOS[n].marca.map((f) => f.replace("#", dato)) : RETOS[n].nueva;
}
export { sugiere };
export function nuevoEjercicio(R, n, sesion) {
  const P = pauta(R, sesion, n);
  return { n, m: ejercicio(R, n).muscle, pausa: P.pausa, ...(P.junto ? { junto: true } : {}), series: P.series.map((t) => ({ t, kg: null, reps: null, ok: false })) };
}
export const empieza = (R, nombre) => ({ vivo: { nombre, ini: Date.now(), ej: 0, ejercicios: planEntreno(R).sesiones[nombre].map((e) => nuevoEjercicio(R, e.n || e, nombre)) } });
// Una rutina tuya, o libre: se empieza con un ejercicio y se van añadiendo. `rutina` es lo que la separa del plan.
export function empiezaRutina(R, id) {
  const r = val(R, "rutina/" + id); if (!r?.l.length) return null;
  const v = { nombre: r.n, rutina: id, ini: Date.now(), ej: 0, ejercicios: [] }, Q = { ...R, vivo: { v, t: 1 } };
  return { vivo: { ...v, ejercicios: r.l.map((e) => nuevoEjercicio(Q, e.n, r.n)) } };
}
export const empiezaLibre = (R, n) => ({ ...guardable(n), vivo: { nombre: LIBRE, rutina: "libre", ini: Date.now(), ej: 0, ejercicios: [nuevoEjercicio(R, n, LIBRE)] } });
// Uno más a mitad de entreno. Si ya estaba todo hecho, se pasa a él.
export function anade(R, n) {
  const v = structuredClone(val(R, "vivo")); if (!v || v.ejercicios.some((e) => e.n === n)) return null;
  const fin = v.ejercicios.every((e) => !falta(e)); delete v.ejercicios.at(-1).junto; v.ejercicios.push(nuevoEjercicio(R, n, v.nombre)); if (fin) Object.assign(v, { ej: v.ejercicios.length - 1, descanso: null });
  return { ...guardable(n), vivo: v };
}
// Ejercicios seguidos: `junto` en uno lo une con el de abajo. Devuelve el primero y el último de su tanda.
export function grupo(v, i) {
  let a = i, b = i; while (v.ejercicios[a - 1]?.junto) a--; while (v.ejercicios[b].junto && v.ejercicios[b + 1]) b++;
  return [a, b];
}
const falta = (e) => e.series.some((x) => !x.ok);
// Qué viene después de una serie y si antes toca descansar. En una tanda se descansa al acabar la vuelta.
export function luegoDe(v, ei, si) {
  const e = v.ejercicios[ei], baja = e.series[si + 1], [a, b] = grupo(v, ei), n = b - a + 1;
  if (baja?.t === "baja" && !baja.ok) return { ej: ei, para: false };
  if (n > 1 && e.series[si].t !== "aprox") for (let k = 1; k <= n; k++) { const j = a + ((ei - a + k) % n); if (falta(v.ejercicios[j])) return { ej: j, para: ei - a + k >= n }; }
  if (falta(e)) return { ej: ei, para: true };
  const luego = v.ejercicios.findIndex((x, i) => i > ei && falta(x)), sig = luego >= 0 ? luego : v.ejercicios.findIndex(falta);
  return sig >= 0 ? { ej: sig, para: true } : { ej: v.ej, para: false };
}
// Lo que dura de verdad: más de media hora sin hacer nada es que se quedó abierto (se fue, o se olvidó de guardar) y no cuenta.
const rato = (v, ahora) => { const x = ahora - (v.ult || v.ini); return x > 18e5 ? 0 : Math.max(0, x); };
export const minutosDe = (v, ahora = Date.now()) => Math.max(1, Math.round((v.ult ? (v.lleva || 0) + rato(v, ahora) : ahora - v.ini) / 6e4));
export function serie(R, ei, si, dato) {
  const v = structuredClone(val(R, "vivo")), e = v.ejercicios[ei], s = e.series[si];
  const sug = sugiere(R, e.n, si);
  Object.assign(s, dato);
  if (dato.ok) {
    v.hecha = [ei, si]; v.cal = true; const ya = Date.now(); v.lleva = (v.lleva || 0) + rato(v, ya); v.ult = ya;
    s.kg ??= sug.kg ?? 0; s.reps ??= sug.reps;
    const { ej, para } = luegoDe(v, ei, si), [a, b] = grupo(v, ei);
    v.total = (s.t === "aprox" ? 60 : Math.max(...v.ejercicios.slice(a, b + 1).map((x) => x.pausa || 90))) * 1000;
    v.descanso = para ? Date.now() + v.total : null; v.ej = ej;
    v.ronda = [...(v.sigue ? v.ronda || [] : []), [ei, si]]; v.sigue = !para; // lo hecho desde el último descanso
  } else if (dato.ok === false) v.descanso = null;
  return { vivo: v };
}
// ── Cambios a mitad de entreno ──────────────────────────────────────────────
const vacia = (t) => ({ t, kg: null, reps: null, ok: false });
const cambia = (f) => (R, ...a) => { const v = structuredClone(val(R, "vivo")); return v && f(v, ...a, R) !== false ? { vivo: v } : null; };
// Al meter o quitar una serie, lo que apuntaba a las de detrás se mueve con ellas.
function mueve(v, ei, f) {
  const m = (p) => { if (!p || p[0] !== ei) return p; const i = f(p[1]); return i === null ? null : [ei, i]; };
  v.hecha = m(v.hecha) || null; v.ronda = (v.ronda || []).map(m).filter(Boolean);
}
export const corrige = cambia((v) => {
  if (!v.hecha) return false;
  const [a, b] = v.hecha, ronda = (v.ronda || []).filter((x) => x[0] !== a || x[1] !== b);
  v.ejercicios[a].series[b].ok = false; Object.assign(v, { ej: a, descanso: null, hecha: null, ronda, sigue: ronda.length > 0 });
});
export const quitaSerie = cambia((v, ei, si) => {
  const l = v.ejercicios[ei].series; if (l.length > 1) l.splice(si, 1); else l[0] = vacia(l[0].t);
  mueve(v, ei, (i) => (i === si ? null : i > si ? i - 1 : i));
});
export const bajaPeso = cambia((v, ei) => {
  const l = v.ejercicios[ei].series, i = (v.hecha?.[0] === ei ? v.hecha[1] : l.findLastIndex((s) => s.ok)) + 1; if (!i) return false;
  l.splice(i, 0, vacia("baja")); mueve(v, ei, (k) => (k >= i ? k + 1 : k)); Object.assign(v, { ej: ei, descanso: null, sigue: true });
});
export const otraSerie = cambia((v, ei) => { v.ejercicios[ei].series.push(vacia("extra")); Object.assign(v, { ej: ei, descanso: null }); });
// Las series de ir calentando que se ofrecen en un ejercicio sin empezar. Con menos de dos no compensa.
export function calentar(R, v, ei) {
  const e = v.ejercicios[ei], i = e.series.findIndex(cuenta); if (i < 0 || e.series.some((s) => s.ok) || ejercicio(R, e.n).bw) return [];
  const l = rampa(R, e.n, e.series[i].kg ?? sugiere(R, e.n, i).kg); return l.length > 1 ? l : [];
}
export const ponCalentar = cambia((v, ei, R) => {
  const l = calentar(R, v, ei), e = v.ejercicios[ei]; if (!l.length) return false;
  e.series = [...l.map((x) => ({ ...vacia("aprox"), ...x })), ...e.series.filter((s) => s.t !== "aprox")];
});
// Lo que falta de un ejercicio se quita, o se hace con otro. Lo hecho se queda; lo que no se hizo no se guarda, así que no baja ningún peso.
function aparta(v, ei, otro) {
  const e = v.ejercicios[ei], ok = e.series.filter((s) => s.ok), pon = [...(ok.length ? [{ ...e, series: ok }] : []), ...(otro ? [otro] : [])];
  if (ok.length === e.series.length || pon.length + v.ejercicios.length < 2) return false;
  const m = (p) => (!p || p[0] < ei ? p : p[0] > ei ? [p[0] + pon.length - 1, p[1]] : ok.length ? [ei, e.series.slice(0, p[1]).filter((s) => s.ok).length] : null);
  v.hecha = m(v.hecha) || null; v.ronda = (v.ronda || []).map(m).filter(Boolean);
  if (otro && e.junto) { otro.junto = true; delete pon[0].junto; pon.at(-1).junto = true; } else if (!pon.length && !e.junto && ei) delete v.ejercicios[ei - 1].junto;
  v.ejercicios.splice(ei, 1, ...pon);
  const i = v.ejercicios.findIndex((x, k) => k >= ei && falta(x)); v.ej = i >= 0 ? i : Math.max(0, v.ejercicios.findIndex(falta));
}
export const quitaEjercicio = cambia((v, ei) => aparta(v, ei));
export function cambiaEjercicio(R, ei, n) {
  const v = structuredClone(val(R, "vivo")), e = v?.ejercicios[ei]; if (!e || v.ejercicios.some((x) => x.n === n)) return null;
  const otro = { n, m: ejercicio(R, n).muscle, pausa: e.pausa, series: e.series.filter((s) => !s.ok).map((s) => vacia(s.t === "tope" && SIN_FALLO.includes(n) ? "dura" : s.t)) };
  return aparta(v, ei, otro) === false ? null : { ...guardable(n), vivo: v };
}
export const junta = cambia((v, i) => { const e = v.ejercicios[i]; if (e.junto) delete e.junto; else e.junto = true; });
export const anota = cambia((v, ei, t) => { const e = v.ejercicios[ei], n = t.trim().slice(0, 200); if (n === (e.nota || "")) return false; if (n) e.nota = n; else delete e.nota; });
export const ponPausa = cambia((v, ei, s) => { v.ejercicios[ei].pausa = Math.max(15, Math.min(600, s)); });
export const alarga = cambia((v, s) => { const d = (v.descanso || Date.now()) + s * 1000; v.descanso = d > Date.now() ? d : null; v.total = Math.max(15000, (v.total || 90000) + s * 1000); });
export const mejor = (a, b) => !b || a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
export function records(R, menos) {
  const o = {};
  for (const s of lista(R, "sesion/")) if (s.id !== menos) for (const e of s.ejercicios) for (const x of e.series) if (puntua(x) && mejor(x, o[e.n])) o[e.n] = { ...x, fecha: s.fecha };
  return o;
}
// Récord en el momento: lo que supera una serie recién hecha, `marca` (más peso o más repeticiones) o `fuerza` (la que se calcula con las dos cosas). La primera vez no es récord, y solo uno por ejercicio y día.
const fuerza = (s) => (s.kg > 0 && s.reps > 0 && s.reps <= 12 ? s.kg * (s.reps > 1 ? 1 + s.reps / 30 : 1) : 0);
export function bate(R, v, ei, si) {
  const e = v.ejercicios[ei]; if (!e?.series[si]?.ok || pauta(R, v.nombre, e.n).fijo) return null;
  const viejas = lista(R, "sesion/").flatMap((s) => s.ejercicios.filter((x) => x.n === e.n).flatMap((x) => x.series.filter(puntua))); if (!viejas.length) return null;
  const top = viejas.reduce((a, s) => (mejor(s, a) ? s : a), null), f = ["Sentadilla búlgara", "Sentadilla copa"].includes(e.n) ? 0 : Math.max(...viejas.map(fuerza)); // en esas dos también se mueve el cuerpo
  const de = (s) => (!s.ok || !puntua(s) || !s.reps ? null : mejor(s, top) ? "marca" : f && fuerza(s) > f * 1.02 ? "fuerza" : null), q = de(e.series[si]);
  return q && !e.series.some((s, i) => i !== si && de(s)) ? q : null;
}
export const marcas = (R, ejercicios, rec = records(R)) => ejercicios.filter((e) => rec[e.n] && e.series.some((s) => s.ok !== false && puntua(s) && mejor(s, rec[e.n]))).map((e) => e.n);
// Hasta la última serie, sin los ratos en que estuvo abierto sin hacer nada.
export const diaDe = (v) => v.fecha || iso(new Date(v.ini));
export function termina(R) {
  const v = val(R, "vivo");
  const ejercicios = v.ejercicios.map((e) => ({ n: e.n, m: e.m, series: e.series.filter((s) => s.ok).map(({ kg, reps, t, rir, i }) => ({ kg: kg || 0, reps, t, ...(rir === undefined ? {} : { rir }), ...(i === undefined ? {} : { i }) })), ...(e.nota ? { nota: e.nota } : {}) })).filter((e) => e.series.length);
  // La clave sale de cuándo empezó: si el móvil y la tele lo guardan los dos, es el mismo entreno y no dos. Y uno atrasado no pisa al que ya tiene más series.
  const id = v.ini.toString(36) + "v", series = (l) => l.reduce((a, e) => a + e.series.length, 0), ya = val(R, "sesion/" + id);
  return { vivo: null, ...(ejercicios.length && !(ya && series(ya.ejercicios) > series(ejercicios)) ? { ["sesion/" + id]: { nombre: v.nombre, ...(v.rutina ? { rutina: v.rutina } : {}), fecha: diaDe(v), min: minutosDe(v), ejercicios, marcas: marcas(R, ejercicios, records(R, id)) } } : {}) };
}
export const empiezaCinta = (R) => { const { tramos, rondas, extra } = cinta(R); return { corriendo: { id: nuevoId(), ini: Date.now(), tramos, rondas, extra } }; };
export const pausaCinta = (R) => { const v = val(R, "corriendo"); return { corriendo: v.parado ? { ...v, ini: v.ini + Date.now() - v.parado, parado: null } : { ...v, parado: Date.now() } }; };
// Lo saltado se resta: ni suma minutos ni deja la cinta por entera si era de trote.
export const saltaTramo = (R) => { const v = val(R, "corriendo"), { i, quedan } = tramoDe(v, Date.now()); return { corriendo: { ...v, ini: v.ini - quedan * 1000, saltado: (v.saltado || 0) + quedan, ...(v.tramos[i].t === "corre" && quedan > 5 ? { corta: true } : {}) } }; };
export const corrido = (v, ahora = Date.now()) => tramoDe(v, ahora).van - (v.saltado || 0);
export function acabaCinta(R) {
  const v = val(R, "corriendo"), x = tramoDe(v, Date.now());
  return { corriendo: null, ["cinta/" + (v.id || nuevoId())]: { fecha: iso(new Date(v.ini)), min: Math.round(corrido(v) / 60), entera: x.fin && !v.corta, plan: `${v.rondas}×${v.tramos.find((t) => t.t === "corre").s / 60}` } };
}
