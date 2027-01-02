// Lo que se ve en Progreso y en el informe: cómo va el peso, lo que se come de verdad y la fuerza. Solo lee; no cambia ningún objetivo.
import { SLOTS } from "../data/recetas.js";
import { cintas, ejercicio, opciones, sesiones } from "./motor.js";
import { bascula, dichoQuiere, dichoReal, objetivos, pendiente, perfil, pesos, suma, tendencia } from "./nutricion.js";
import { enSegundos } from "../data/ejercicios.js";
import { puntua } from "./tipos.js";
import { finPausa, mayor } from "./pausa.js";
import { cuando, difDias, lunes, masDias } from "./fecha.js";

const r1 = (x) => Math.round(x * 10) / 10, n1 = (x) => r1(x).toLocaleString("es-ES"), n2 = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 2 });
export const PLAZOS = [[30, "1 mes"], [91, "3 meses"], [365, "1 año"]];

// ── Comida ──────────────────────────────────────────────────────────────────
// Días ya acabados con lo que se marcó. `fuertes`: comida y cena marcadas; `todo`: no falta nada. «Sin marcar» no es «no comió», así que lo demás no promedia.
export function diasComidos(R, hoy, n) {
  const d0 = masDias(hoy, -n), D = {}, pide = SLOTS.filter((s) => opciones(R, s).length);
  for (const k in R) {
    const c = k.startsWith("comido/"); if ((!c && !k.startsWith("extra/")) || !R[k].v) continue;
    const [, f, s] = k.split("/"); if (f < d0 || f >= hoy) continue;
    const x = (D[f] ||= { f, slots: [], l: [] }); if (c) x.slots.push(s); x.l.push(c ? R[k].v.m || {} : R[k].v);
  }
  return Object.values(D).map(({ f, slots, l }) => ({ f, ...suma(l), fuertes: slots.includes("Comida") && slots.includes("Cena"), todo: pide.every((s) => slots.includes(s)) })).sort((a, b) => a.f.localeCompare(b.f));
}
const media = (l) => { const t = suma(l); return { kcal: Math.round(t.kcal / l.length), p: Math.round(t.p / l.length), dias: l.length }; };
export const mediaComida = (l) => (l.length ? media(l) : null);

// Con cuánto te mantienes, según lo que comes y lo que se mueve la báscula en las últimas cuatro semanas. Solo explica.
export function mantenimiento(R, hoy) {
  const d0 = mayor(masDias(hoy, -28), finPausa(R, hoy)), dias = diasComidos(R, hoy, 28).filter((x) => x.todo && x.f >= d0), p = pesos(R).filter((x) => x.fecha >= d0 && x.fecha <= hoy);
  if (dias.length < 10 || p.length < 4 || difDias(p[0].fecha, p.at(-1).fecha) < 10) return null;
  const come = media(dias).kcal, G = objetivos(R).gasto, sale = come - (pendiente(p) / 7) * 7700;
  return { kcal: Math.round(Math.min(Math.max(sale, G * 0.65), G * 1.35) / 10) * 10, come, dias: dias.length, pesajes: p.length };
}

// ── Peso ────────────────────────────────────────────────────────────────────
// Cómo vas, en una frase, o qué falta para poder decirlo.
export function comoVas(R, hoy) {
  const b = bascula(R, hoy), N = objetivos(R);
  if (b.falta === "pausa") return { dice: "En pausa no cuento los pesajes. Al volver, sigo." };
  if (b.falta === "pronto") return { dice: `Las primeras semanas el cuerpo se adapta y el peso engaña. Empiezo a contar ${cuando(b.desde, hoy)}.` };
  if (b.falta === "pesajes") { const q = 4 - b.p.length; return { dice: `Me ${q > 1 ? `faltan ${q} pesajes` : "falta un pesaje"} para decirte cómo vas. Uno por semana basta.` }; }
  if (b.falta === "dias") return { dice: `Tus pesajes están muy juntos. Con uno más${masDias(b.p[0].fecha, 14) > hoy ? ` desde ${cuando(masDias(b.p[0].fecha, 14), hoy)}` : ""}, te digo cómo vas.` };
  const t = tendencia(R, hoy), f = t.frena;
  return { t, dice: `Vas a ${dichoReal(t)} kg por semana y buscas ${t.banda || t.quiere ? dichoQuiere(t) : "mantenerte"}.`,
    pero: t.paso ? `Te propongo ${t.paso > 0 ? "subir" : "bajar"} ${Math.abs(t.paso)} kcal al día. Lo tienes en los avisos de Hoy.`
      : t.pide > 0 && f ? (f.tope ? `No subo las calorías: tu cintura ha llegado a ${n1(f.tope)} cm.` : `No subo las calorías: tu cintura ha crecido ${n1(f.sube)} cm.`)
      : t.pide && t.espera ? "Hace poco que cambiaste las calorías. Espero dos semanas antes de tocarlas otra vez."
      : t.pide ? "Ya estás en el mínimo de calorías. No las bajo más."
      : N.sentido ? "Vas bien. Las calorías se quedan como están." : null };
}
// El último pesaje contra el de la semana de antes.
export function desdeLaOtra(R, hoy) {
  const p = pesos(R).filter((x) => x.fecha <= hoy), u = p.at(-1), a = u && p.findLast((x) => difDias(x.fecha, u.fecha) >= 5);
  if (!a) return null;
  const d = r1(u.kg - a.kg), de = difDias(a.fecha, u.fecha) <= 10 ? "la semana anterior" : cuando(a.fecha, hoy);
  return d ? `${n1(Math.abs(d))} kg ${d > 0 ? "más" : "menos"} que ${de}` : `Igual que ${de}`;
}
// La línea: en cada pesaje, la recta de los que tiene cerca. Con pocos, es la misma recta que decide las calorías.
export function suaviza(p) {
  if (p.length < 3) return [];
  return p.map(({ fecha }) => {
    const c = p.map((x) => ({ x: difDias(fecha, x.fecha), y: x.kg })).filter((q) => Math.abs(q.x) < 35).map((q) => ({ ...q, w: (1 - (Math.abs(q.x) / 35) ** 3) ** 3 }));
    const W = c.reduce((a, q) => a + q.w, 0), mx = c.reduce((a, q) => a + q.w * q.x, 0) / W, my = c.reduce((a, q) => a + q.w * q.y, 0) / W, v = c.reduce((a, q) => a + q.w * (q.x - mx) ** 2, 0);
    return { f: fecha, y: my - (c.length > 2 && v ? c.reduce((a, q) => a + q.w * (q.x - mx) * (q.y - my), 0) / v : 0) * mx };
  });
}

// ── Fuerza ──────────────────────────────────────────────────────────────────
// Lo que podrías levantar una sola vez, según la mejor serie de trabajo (Epley). Con una repetición, lo que levantaste.
export const unaVez = (kg, reps) => (reps <= 1 ? kg : kg * (1 + reps / 30));
const deTrabajo = (e) => e.series.filter((s) => puntua(s) && s.ok !== false && s.reps > 0);
// Por ejercicio: { n, u, puntos: [{ f, y, kg }] }. Con tu cuerpo se cuentan repeticiones; si llevas lastre, a cuántas sin él equivalen.
export function fuerza(R, desde = "") {
  const o = {}, pe = pesos(R), peso = (f) => (pe.findLast((x) => x.fecha <= f) || pe[0])?.kg || perfil(R).peso;
  for (const s of sesiones(R)) if (s.fecha >= desde) for (const e of s.ejercicios || []) {
    const S = deTrabajo(e).filter(puntua), bw = ejercicio(R, e.n).bw; if (!S.length || (!bw && !S.some((x) => x.kg > 0))) continue;
    const mide = (x) => (bw ? (x.kg > 0 ? 30 * (unaVez(peso(s.fecha) + x.kg, x.reps) / peso(s.fecha) - 1) : x.reps) : unaVez(x.kg, x.reps));
    (o[e.n] ||= { n: e.n, u: enSegundos(e.n) ? "segundos" : bw ? "repeticiones" : "kg", puntos: [] }).puntos.push({ f: s.fecha, y: bw ? Math.round(Math.max(...S.map(mide))) : r1(Math.max(...S.map(mide))), kg: bw ? null : Math.max(...S.map((x) => x.kg || 0)) });
  }
  return Object.values(o).sort((a, b) => b.puntos.length - a.puntos.length || a.n.localeCompare(b.n));
}
export const cambio = (x) => { const a = x.puntos[0], b = x.puntos.at(-1); return x.puntos.length > 1 && a.y ? { de: a.y, a: b.y, pct: Math.round((b.y / a.y - 1) * 100) } : null; };

// ── Semana a semana ─────────────────────────────────────────────────────────
// Desde el primer dato que haya dentro del plazo hasta hoy, una entrada por semana aunque esté vacía.
export function porSemanas(R, hoy, n) {
  const d0 = lunes(masDias(hoy, 1 - n)), W = {}, hay = (f) => (W[lunes(f)] ||= { l: lunes(f), entrenos: 0, series: 0, kg: 0, dias: [] });
  for (const s of sesiones(R)) if (s.fecha >= d0 && s.fecha <= hoy) { const w = hay(s.fecha); w.entrenos++; for (const e of s.ejercicios || []) for (const x of deTrabajo(e)) { w.series++; w.kg += (x.kg || 0) * x.reps; } }
  for (const c of cintas(R)) if (c.fecha >= d0 && c.fecha <= hoy) hay(c.fecha);
  for (const x of diasComidos(R, hoy, difDias(d0, hoy))) if (x.todo) hay(x.f).dias.push(x);
  const l0 = Object.keys(W).sort()[0], out = [];
  for (let l = l0; l && l <= hoy; l = masDias(l, 7)) { const w = W[l] || { l, entrenos: 0, series: 0, kg: 0, dias: [] }, m = mediaComida(w.dias); out.push({ l, va: l === lunes(hoy), entrenos: w.entrenos, series: w.series, kg: Math.round(w.kg), dias: w.dias.length, kcal: m?.kcal || 0, p: m?.p || 0 }); }
  return out;
}

// Para el informe de los asesores.
export function lineasInforme(R, hoy, d0) {
  const L = [], v = comoVas(R, hoy), m = mantenimiento(R, hoy), f = fuerza(R, d0).filter((x) => x.puntos.length > 1), D = diasComidos(R, hoy, 27).filter((x) => x.fuertes), c = mediaComida(D), t = D.filter((x) => x.todo).length;
  const comida = c ? `Media de los ${c.dias} días acabados con comida y cena marcadas: ${c.kcal} kcal y ${c.p} g de proteína${t < c.dias ? `. En ${t} de ellos está marcado todo; en el resto falta algo por apuntar y comió más` : ""}.` : "Ningún día acabado con comida y cena marcadas: no hay media de calorías.";
  L.push(`Tendencia del peso: ${v.dice}${v.pero ? ` ${v.pero}` : ""}`);
  if (m) L.push(`Mantenimiento estimado con lo que come y pesa: unas ${m.kcal} kcal (${m.dias} días completos, ${m.pesajes} pesajes).`);
  if (f.length) L.push("Fuerza en estas semanas, sin calentamientos: " + f.map((x) => `${x.n} de ${n2(x.puntos[0].y)} a ${n2(x.puntos.at(-1).y)} ${x.u}${x.u === "kg" ? " estimados a una repetición" : ""}`).join("; ") + ".");
  return { comida, L };
}
