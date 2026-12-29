// Lo que haces en la app. Cada acción toca todo lo que arrastra y devuelve cómo deshacerlo.
import { escribe, estado } from "./store.js";
import { lista, nuevoId, val } from "./registros.js";
import { cajonLibre, congelador, cinta, tramoDe, despensa, ejercicio, pauta, planEntreno, prever, tocaEntreno, raciones, recetas, suplementosActivos, tandas, menu } from "./motor.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { iso, masDias } from "./fecha.js";
import { perfil } from "./nutricion.js";

const hoy = () => iso(new Date());
const gasta = (R, ing, por = 1) => Object.fromEntries(Object.entries(ing).map(([i, g]) => ["despensa/" + i, { g: Math.max(0, despensa(R, i) - g * por) }]));

export function comer(f, slot) {
  const R = estado(), x = raciones(R, f)[slot], de = prever(R, hoy()).plan[f]?.[slot];
  const c = { [`comido/${f}/${slot}`]: { r: x.id, m: x.m }, ...gasta(R, x.dia) };
  if (de?.tanda) { const t = val(R, "tanda/" + de.tanda); c["tanda/" + de.tanda] = { ...t, quedan: t.quedan - 1 }; }
  return escribe(c);
}
export function descomer(f, slot) {
  const R = estado(), c = val(R, `comido/${f}/${slot}`), r = recetas(R)[c.r];
  const out = { [`comido/${f}/${slot}`]: null };
  const x = raciones(R, f)[slot];
  if (x?.id === c.r) for (const [i, g] of Object.entries(x.dia)) out["despensa/" + i] = { g: despensa(R, i) + g };
  if (r?.tanda) { const t = lista(R, "tanda/").find((t) => t.r === c.r); if (t) { const { id, ...v } = t; out["tanda/" + id] = { ...v, quedan: v.quedan + 1 }; } }
  return escribe(out);
}
export function cocinar(rid, nevera, congela2) {
  const R = estado(), r = recetas(R)[rid], c = gasta(R, r.ing, nevera + congela2);
  if (r.base) return escribe({ ...c, ["despensa/" + r.base]: { g: despensa(R, r.base) + r.rinde * (nevera + congela2) } });
  if (!r.tanda) return escribe({});
  if (nevera) c["tanda/" + nuevoId()] = { r: rid, quedan: nevera, de: nevera, sitio: "nevera", fecha: hoy() };
  if (congela2) c["tanda/" + nuevoId()] = { r: rid, quedan: congela2, de: congela2, fecha: hoy(), ...alHielo(R) };
  return escribe(c);
}
export function descongela(id, n = 1) {
  const t = val(estado(), "tanda/" + id);
  return escribe({ ["tanda/" + id]: { ...t, quedan: t.quedan - n }, ["tanda/" + nuevoId()]: { r: t.r, quedan: n, de: n, sitio: "nevera", fecha: hoy(), desc: true } });
}
const alFinal = (R, nivel) => 1 + Math.max(0, ...congelador(R).filter((t) => t.nivel === nivel).map((t) => t.pos));
const alHielo = (R, nivel = cajonLibre(R)) => ({ sitio: "congelador", nivel, pos: alFinal(R, nivel) });
export const congela = (id) => escribe({ ["tanda/" + id]: { ...val(estado(), "tanda/" + id), ...alHielo(estado()) } });
export const meteTaper = (r, n, nivel) => escribe({ ["tanda/" + nuevoId()]: { r, quedan: n, de: n, fecha: hoy(), ...alHielo(estado(), nivel) } });
export const cuentaTaper = (id, n) => escribe({ ["tanda/" + id]: { ...val(estado(), "tanda/" + id), quedan: n } });
// Lleva n táperes de una pila a otro cajón, detrás de otra pila (tras) o encima de una igual (junta).
export function mueveTaper(id, n, { nivel, tras, junta }) {
  const R = estado(), t = val(R, "tanda/" + id), c = {}, entera = n >= t.quedan;
  if (junta) {
    const o = val(R, "tanda/" + junta);
    c["tanda/" + junta] = { ...o, quedan: o.quedan + n, fecha: o.fecha < t.fecha ? o.fecha : t.fecha }; // manda la más vieja
    c["tanda/" + id] = entera ? null : { ...t, quedan: t.quedan - n };
    return escribe(c);
  }
  const l = congelador(R).filter((x) => x.nivel === nivel && !(entera && x.id === id)), i = tras === undefined ? l.length - 1 : l.findIndex((x) => x.id === tras);
  const a = l[i]?.pos, b = l[i + 1]?.pos;
  if (a !== undefined && a === b || i < 0 && b === 0) l.forEach((x, k) => { c["tanda/" + x.id] = { ...val(R, "tanda/" + x.id), pos: k + 1 + (k > i ? 1 : 0) }; });
  const pos = Object.keys(c).length ? i + 2 : a === undefined ? (b === undefined ? 1 : b / 2) : b === undefined ? a + 1 : (a + b) / 2;
  if (entera) c["tanda/" + id] = { ...t, nivel, pos };
  else { c["tanda/" + id] = { ...t, ...c["tanda/" + id], quedan: t.quedan - n }; c["tanda/" + nuevoId()] = { ...t, quedan: n, de: n, nivel, pos }; }
  return escribe(c);
}
export function separaTaper(id) {
  const t = congelador(estado()).find((x) => x.id === id), { id: _, ...v } = t, c = { ["tanda/" + id]: { ...v, quedan: 1 } };
  for (let i = 1; i < t.quedan; i++) c["tanda/" + nuevoId()] = { ...v, quedan: 1, de: 1, pos: t.pos + i / 1000 };
  return escribe(c);
}
export function juntaTaper(id) {
  const R = estado(), t = val(R, "tanda/" + id), l = congelador(R).filter((x) => x.r === t.r), c = {};
  l.forEach((x) => { c["tanda/" + x.id] = null; });
  c["tanda/" + id] = { ...t, quedan: l.reduce((a, x) => a + x.quedan, 0), fecha: l.map((x) => x.fecha).sort()[0] };
  return escribe(c);
}
export function ajustaTanda(rid, sitio, n) {
  const R = estado();
  if (n > 0) {
    const t = tandas(R).find((t) => t.r === rid && t.sitio === sitio);
    if (t) { const { id, ...v } = t; return escribe({ ["tanda/" + id]: { ...v, quedan: v.quedan + n } }); }
    return escribe({ ["tanda/" + nuevoId()]: { r: rid, quedan: n, de: n, sitio, fecha: hoy(), ...(sitio === "congelador" ? alHielo(R) : {}) } });
  }
  const t = tandas(R).find((t) => t.r === rid && t.sitio === sitio);
  if (t) { const { id, ...v } = t; return escribe({ ["tanda/" + id]: { ...v, quedan: v.quedan + n } }); }
}
export function comprado(x) {
  const R = estado();
  if (x.mano) { const { id, ...v } = lista(R, "compra/").find((c) => c.id === x.id); return escribe({ ["compra/" + id]: { ...v, ok: hoy() } }); }
  if (x.clave.startsWith("s:")) { const s = suplementosActivos(R).find((s) => s.id === x.id); return escribe({ "cfg/suplementos": { ...val(R, "cfg/suplementos", {}), [x.id]: { on: true, stock: (s.stock || 0) + s.env } } }); }
  return escribe({ ["despensa/" + x.id]: { g: despensa(R, x.id) + x.env * ALIMENTOS[x.id].env.g } });
}
export const apuntaCompra = (cosas) => escribe(Object.fromEntries(cosas.map((n) => ["compra/" + nuevoId(), { n }])));
export function supl(f, id) {
  const R = estado(), k = `supl/${f}/${id}`, ya = val(R, k), s = suplementosActivos(R).find((s) => s.id === id), c = { [k]: ya ? null : { ok: 1 } };
  if (s?.stock !== null && s) c["cfg/suplementos"] = { ...val(R, "cfg/suplementos", {}), [id]: { on: true, stock: Math.max(0, s.stock + (ya ? 1 : -1)) } };
  return escribe(c);
}
export const preparado = (f, rid) => escribe({ [`prep/${f}/${rid}`]: val(estado(), `prep/${f}/${rid}`) ? null : { ok: 1 } });
export function tarea(id, f) {
  const { ...t } = val(estado(), "tarea/" + id), h = { ...(t.hechas || {}) };
  h[f] ? delete h[f] : (h[f] = 1);
  return escribe({ ["tarea/" + id]: { ...t, hechas: h } });
}
export const cambiaPlato = (f, slot, id) => escribe({ ["menu/" + f]: { ...menu(estado(), f), [slot]: id } });
export function gusta(id, que) { // que: fav | vetadas
  const g = { fav: [], vetadas: [], ...val(estado(), "cfg/gustos", {}) }, otro = que === "fav" ? "vetadas" : "fav";
  return escribe({ "cfg/gustos": { ...g, [que]: g[que].includes(id) ? g[que].filter((x) => x !== id) : [...g[que], id], [otro]: g[otro].filter((x) => x !== id) } });
}
export const pesar = (kg, cintura) => escribe({ ["peso/" + hoy()]: { kg, ...(cintura ? { cintura } : {}) } });
export const ajustar = (paso) => { const p = perfil(estado()); return escribe({ "cfg/perfil": { ...p, ajuste: p.ajuste + paso, ajusteFecha: hoy() } }); };

// ── Entreno en vivo: un solo registro que comparten el móvil y la tele ──────
export const ultimaVez = (R, ej) => {
  const s = lista(R, "sesion/").filter((x) => x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return s?.ejercicios.find((e) => e.n === ej).series || null;
};
// Doble progresión: suma repeticiones hasta el tope de la fase y entonces sube 2 kg.
export function sugiere(R, ej, i, sesion = val(R, "vivo")?.nombre) {
  const bw = ejercicio(R, ej).bw, P = pauta(R, sesion, ej), [min, max] = P.reps, t = P.series[i] || P.series.at(-1);
  const u = ultimaVez(R, ej)?.filter((x) => x.t !== "aprox");
  if (!u?.length) return { kg: bw ? 0 : null, reps: t === "aprox" ? 6 : min };
  const s = u[Math.min(i, u.length - 1)], sube = !bw && u.every((x) => x.reps >= max), kg = sube ? s.kg + (P.sube || 2) : s.kg;
  if (P.fijo) return { kg: s.kg, reps: min };
  if (t === "aprox") return { kg: bw ? 0 : Math.round(kg * 0.6), reps: 6, sube };
  return { kg, reps: bw ? s.reps + 1 : sube ? min : Math.max(min, Math.min(max, s.reps + 1)), sube };
}
export function nuevoEjercicio(n, sesion) {
  const R = estado(), P = pauta(R, sesion, n);
  return { n, m: ejercicio(R, n).muscle, pausa: P.pausa, series: P.series.map((t) => ({ t, kg: null, reps: null, ok: false })) };
}
export const empieza = (nombre) => escribe({ vivo: { nombre, ini: Date.now(), ej: 0, ejercicios: planEntreno(estado()).sesiones[nombre].map((e) => nuevoEjercicio(e.n || e, nombre)) } });
export const vivo = (fn) => escribe({ vivo: fn(structuredClone(val(estado(), "vivo"))) });
export function serie(ei, si, dato) {
  return vivo((v) => {
    const s = v.ejercicios[ei].series[si];
    const sug = sugiere(estado(), v.ejercicios[ei].n, si), prev = v.ejercicios[ei].series[si - 1];
    Object.assign(s, dato);
    if (dato.ok) {
      v.hecha = [ei, si];
      s.kg ??= (prev && prev.t === s.t ? prev.kg : null) ?? sug.kg ?? 0; s.reps ??= sug.reps;
      const fin = v.ejercicios[ei].series.every((x) => x.ok);
      v.descanso = Date.now() + (s.t === "aprox" ? 60 : v.ejercicios[ei].pausa || 90) * 1000;
      v.total = v.descanso - Date.now();
      if (fin) { const falta = (e) => e.series.some((x) => !x.ok), luego = v.ejercicios.findIndex((e, i) => i > ei && falta(e)), sig = luego >= 0 ? luego : v.ejercicios.findIndex(falta); if (sig >= 0) v.ej = sig; else v.descanso = null; }
    } else if (dato.ok === false) v.descanso = null;
    return v;
  });
}
export const mejor = (a, b) => !b || a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
export function records(R, menos) {
  const o = {};
  for (const s of lista(R, "sesion/")) if (s.id !== menos) for (const e of s.ejercicios) for (const x of e.series) if (x.t !== "aprox" && mejor(x, o[e.n])) o[e.n] = { ...x, fecha: s.fecha };
  return o;
}
export const empiezaCinta = () => { const { tramos, rondas, extra } = cinta(estado()); return escribe({ corriendo: { ini: Date.now(), tramos, rondas, extra } }); };
export const pausaCinta = () => { const v = val(estado(), "corriendo"); return escribe({ corriendo: v.parado ? { ...v, ini: v.ini + Date.now() - v.parado, parado: null } : { ...v, parado: Date.now() } }); };
export const saltaTramo = () => { const v = val(estado(), "corriendo"); return escribe({ corriendo: { ...v, ini: v.ini - tramoDe(v, Date.now()).quedan * 1000 } }); };
export const dejaCinta = () => escribe({ corriendo: null });
export function acabaCinta() {
  const v = val(estado(), "corriendo"), x = tramoDe(v, Date.now());
  return escribe({ corriendo: null, ["cinta/" + nuevoId()]: { fecha: iso(new Date(v.ini)), min: Math.round(x.van / 60), entera: x.fin, plan: `${v.rondas}×${v.tramos.find((t) => t.t === "corre").s / 60}` } });
}
const plan = (x) => escribe({ "cfg/entreno": { ...val(estado(), "cfg/entreno", {}), ...x } });
export const subeFase = (id) => { const R = estado(); return plan({ oks: { ...val(R, "cfg/entreno", {}).oks, [id]: planEntreno(R).total } }); };
export const fasePronto = () => plan({ luego: planEntreno(estado()).total + 3 }); // vuelve a preguntar en 3 sesiones
// Hoy no puedo: pasa al primer día libre, sin tocar los días fijos.
export function mueveEntreno(f) {
  const R = estado();
  let d = masDias(f, 1);
  while (tocaEntreno(R, d)) d = masDias(d, 1);
  return { d, antes: escribe({ ["toca/" + f]: { on: false }, ["toca/" + d]: { on: true } }) };
}
export function termina() {
  const R = estado(), v = val(R, "vivo"), rec = records(R);
  const ejercicios = v.ejercicios.map((e) => ({ n: e.n, m: e.m, series: e.series.filter((s) => s.ok).map(({ kg, reps, t, rir }) => ({ kg: kg || 0, reps, t, ...(rir === undefined ? {} : { rir }) })) })).filter((e) => e.series.length);
  const marcas = ejercicios.filter((e) => rec[e.n] && e.series.some((s) => s.t !== "aprox" && mejor(s, rec[e.n]))).map((e) => e.n);
  const id = nuevoId();
  escribe({ vivo: null, ...(ejercicios.length ? { ["sesion/" + id]: { nombre: v.nombre, fecha: iso(new Date(v.ini)), min: Math.max(1, Math.round((Date.now() - v.ini) / 6e4)), ejercicios, marcas } } : {}) });
  return ejercicios.length ? { marcas } : null;
}
