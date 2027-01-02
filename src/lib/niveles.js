// Los niveles del guerrero. Se suben con semanas cumplidas y con dominadas de verdad; una semana mala no quita nada
// y lo ganado no se pierde nunca. No cuentan ni el peso ni comer menos. Funciones puras sobre los registros R.
import { SLOTS } from "../data/recetas.js";
import { comidos, sesiones, cintas, horario, tocaCinta, tocaEntreno } from "./motor.js";
import { enPausa, inicio } from "./pausa.js";
import { lista, recuerda, suya, val } from "./registros.js";
import { aMin, lunes, masDias, minDe } from "./fecha.js";

// Marcas del entrenador (29 dic 2026): seguidas y completas, o 5 con lastre.
export const NIVELES = [
  { n: "Novato", semanas: 0 },
  { n: "Aprendiz", semanas: 6 },
  { n: "Guerrero", semanas: 16, dom: 10 },
  { n: "Maestro", semanas: 32, dom: 15, lastre: 20 },
  { n: "Leyenda", semanas: 48, dom: 20, lastre: 35 },
];
const hechosDe = (R) => new Set([...sesiones(R).filter(suya), ...cintas(R)].map((x) => x.fecha));
const comidas = (R, f) => Object.keys(comidos(R, f)).length;

// Una semana cuenta con casi todo el entreno (5 de 6) y 8 de cada 10 comidas. Con pausa por medio, solo se miran los días activos;
// si quedan menos de cuatro, la semana ni suma ni resta.
export function semana(R, lun, hechos = hechosDe(R)) {
  const ini = inicio(R), dias = Array.from({ length: 7 }, (_, i) => masDias(lun, i)).filter((f) => !enPausa(R, f) && f >= ini);
  const toca = dias.filter((f) => tocaEntreno(R, f) || tocaCinta(R, f)).length, e = dias.filter((f) => hechos.has(f)).length, c = dias.reduce((a, f) => a + comidas(R, f), 0);
  const pideE = Math.ceil((toca * 5) / 6), pideC = Math.ceil(dias.length * SLOTS.length * 0.8);
  return { e, c, pideE, pideC, neutra: dias.length < 4, ok: dias.length > 3 && e >= pideE && c >= pideC };
}
const CLAVE = "nivel/semana/";
// Las semanas ya cerradas y cumplidas se apuntan una vez: así cambiar el horario después no las borra.
export const semanasNuevas = recuerda((R, hoy) => {
  const hechos = hechosDe(R), f0 = [...hechos].sort()[0], out = {};
  if (!f0) return out;
  for (let l = lunes(hoy), i = 0; i < 8; i++) { l = masDias(l, -7); if (l < lunes(f0)) break; if (!val(R, CLAVE + l) && semana(R, l, hechos).ok) out[CLAVE + l] = { ok: true }; }
  return out;
});
export const semanas = (R) => lista(R, CLAVE).length;

export function dominadas(R) { // la mejor serie, sin lastre y con él
  let sin = 0; const con = [];
  for (const s of sesiones(R)) if (suya(s)) for (const e of s.ejercicios || []) if (e.n === "Dominadas") for (const x of e.series) { if (x.kg > 0) { if (x.reps >= 5) con.push(x.kg); } else sin = Math.max(sin, x.reps || 0); }
  return { sin, lastre: Math.max(0, ...con) };
}
const cumple = (N, w, d) => w >= N.semanas && (!N.dom || d.sin >= N.dom || (N.lastre && d.lastre >= N.lastre));

// Dónde está y qué le falta. `alto` es lo ya ganado: nunca baja de ahí.
export const nivel = recuerda((R) => {
  const w = semanas(R), d = dominadas(R), alto = val(R, "nivel/alto")?.n || 0;
  let n = 0; while (n < 4 && cumple(NIVELES[n + 1], w, d)) n++;
  n = Math.max(n, alto);
  return { n, sube: n > alto, nombre: NIVELES[n].n, w, d, sig: NIVELES[n + 1] || null };
});

// Cómo está hoy: «lleno» si ha cumplido el día (carga ki), «cansado» si ayer se quedó corto y hoy aún no ha hecho nada, o «bien».
// En pausa, antes de empezar o en descanso no hay nada que reprochar.
export const animo = recuerda((R, hoy) => {
  if (enPausa(R, hoy)) return "bien";
  const hechos = hechosDe(R), toca = (f) => tocaEntreno(R, f) || tocaCinta(R, f), c = comidas(R, hoy);
  if (c >= SLOTS.length && (!toca(hoy) || hechos.has(hoy))) return "lleno";
  const ayer = masDias(hoy, -1), prim = [...hechos].sort()[0];
  if (c || hechos.has(hoy) || !prim || ayer < prim || ayer < inicio(R) || enPausa(R, ayer)) return "bien";
  return (toca(ayer) && !hechos.has(ayer)) || comidas(R, ayer) < SLOTS.length / 2 ? "cansado" : "bien";
});

// Lo que puede hacer en un rato muerto según tu día; si hay varias cosas, van saliendo por turnos. «curl», «press» o «dominada» en la hora de antes de entrenar, si aún no has entrenado, «batido» hasta tres horas después si ya has entrenado,
// «boles» alrededor de la comida, «siesta» desde una hora antes de acostarte hasta que te levantas y, el resto del día, medita, espera con el pie o limpia la espada (Novato no lleva).
// En pausa también, que son gestos suyos y no avisos: boles cerca de la comida y de la cena, siesta de noche y curl el resto del día.
// Aquí van los que estén hechos pero sin el sí de Hugo: no salen hasta que se quitan.
export const POR_APROBAR = [];
export function rato(R, hoy, d, fuera = POR_APROBAR) {
  const h = horario(R), m = minDe(d), e = m - aMin(h.entreno), c = m - aMin(h.Comida), n = m - aMin(h.Cena), va = (...L) => L.filter((k) => !fuera.includes(k));
  const noche = (m - aMin(h.dormir) + 60 + 1440) % 1440 < (aMin(h.despertar) - aMin(h.dormir) + 60 + 1440) % 1440 ? va("siesta") : [];
  if (enPausa(R, hoy) || hoy < inicio(R)) return (c >= -45 && c < 45) || (n >= -45 && n < 45) ? va("boles") : noche.length ? noche : va("curl");
  const ya = hechosDe(R).has(hoy); if (e >= -60 && e < 15 && tocaEntreno(R, hoy) && !ya) return va("curl", "press", "dominada");
  return c >= -45 && c < 45 ? va("boles") : ya && e >= 0 && e < 180 && !fuera.includes("batido") ? ["batido"] : noche.length ? noche : va("medita", "pie", "limpia");
}
