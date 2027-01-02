// Cuánto peso y cuántas repeticiones tocan. Las reglas son del entrenador (29 dic 2026): si un caso no encaja, se habla con él antes de tocarlas.
import { comoSePesa, enSegundos } from "../data/ejercicios.js";
import { lista, suya, val } from "./registros.js";
import { ejercicio, pauta } from "./motor.js";
import { difDias } from "./fecha.js";
import { parteDe } from "./discos.js";
import { cuenta, puntua } from "./tipos.js";

// Qué hacer según las repeticiones que sobraban (0, 1, 2, 3 o más de 3). B baja, S sube, el resto son repeticiones.
const TABLA = { vuelta: ["B", "B", -1, 0, "S"], construir: [-1, 0, 0, 1, "S"], dura: [-1, 0, 1, "S", "S"] }, SOBRAN = { vuelta: 3, construir: 1, dura: 1, tope: 0 };
const cuerpo = (n) => n === "Sentadilla búlgara" || n === "Sentadilla copa"; // también se mueve el cuerpo: el porcentaje no cuenta
const n1 = (x) => String(Math.round(x * 100) / 100).replace(".", ","), kilos = (x) => `${n1(x)} kg`;

// El salto más pequeño posible: el disco menor del que tenga dos (cuatro, si van las dos manos), uno a cada lado.
export function salto(R, ej) {
  const d = val(R, "cfg/discos", {}).d || {}, hacen = comoSePesa(ej) === "por mano" ? 4 : 2, l = Object.keys(d).filter((k) => d[k] >= hacen).map(Number).sort((a, b) => a - b);
  return l.length ? l[0] * 2 : 2;
}
const maximo = (R, ej) => { const c = val(R, "cfg/discos", {}); return (comoSePesa(ej) === "contando la barra" ? c.maxBarra : c.maxMano) || Infinity; };
export function topeReps(R, ej, kg, max) {
  if (cuerpo(ej)) return max;
  const p = kg ? salto(R, ej) / kg : 1;
  return p <= 0.1001 ? max : p <= 0.2001 ? max + 2 : max + 4;
}
const col = (fase, t) => (t === "tope" ? "tope" : t === "dura" ? "dura" : fase in TABLA ? fase : "dura");
const que = (C, rir) => (rir === undefined || rir === null ? null : (TABLA[C] || TABLA.dura)[Math.min(4, rir)]);
const sobraban = (r) => (r > 3 ? "Te sobraban más de 3" : r === 0 ? "No te sobraba ninguna" : `Te sobraba${r > 1 ? "n" : ""} ${r}`);

// La serie siguiente, el mismo día, a partir de la que acaba de hacer.
export function siguiente(R, ej, s, P, primera) {
  const [min, max] = P.reps, C = col(P.fase, s.t), st = salto(R, ej), kg = s.kg || 0, dice = sobraban(s.rir);
  let q = que(C, s.rir);
  if (ejercicio(R, ej).bw) {
    if (ej !== "Dominadas" || q === null) return { kg: 0, reps: s.reps };
    const reps = Math.max(1, Math.min(Math.max(12, s.reps), s.reps + (q === "S" ? 1 : q === "B" ? -2 : q)));
    return { kg: 0, reps, por: reps === s.reps ? "Vas bien: repite igual." : `${dice}: ahora ${reps}.` };
  }
  const corta = s.reps < min; if (corta || (typeof q === "number" && s.reps + q < min)) q = "B";
  if (q === null) return { kg, reps: s.reps };
  const tope = Math.max(s.reps, topeReps(R, ej, kg, max)), mas = (n) => { const reps = Math.min(tope, s.reps + n); return { kg, reps, por: reps > s.reps ? `${dice}: ahora ${reps} con el mismo peso.` : "Repite igual. El próximo día sube el peso." }; };
  if (q === "B") {
    const porque = corta ? `No llegaste a ${min}` : dice;
    return kg - st > 0 ? { kg: kg - st, reps: Math.max(min, s.reps), por: `${porque}: baja a ${kilos(kg - st)}.` } : { kg, reps: Math.max(1, s.reps - 2), por: `${porque}: haz ${Math.max(1, s.reps - 2)}.` };
  }
  if (q === "S") {
    if (kg + st > maximo(R, ej)) return mas(1);
    if (ej === "Sentadilla búlgara" && !kg) return s.reps < 12 ? { kg, reps: Math.min(12, s.reps + 2), por: `${dice}: ahora ${Math.min(12, s.reps + 2)}.` } : { kg, reps: s.reps, por: "Repite igual. El próximo día, con mancuernas." };
    if (primera) return { kg: kg + st, reps: min, sube: true, por: `${dice}: sube a ${kilos(kg + st)}.` };
    return cuerpo(ej) || st / kg <= 0.1001 ? { kg: kg + st, reps: s.reps, sube: true, por: `${dice}: sube a ${kilos(kg + st)}.` } : mas(2);
  }
  return q > 0 ? mas(q) : q < 0 ? { kg, reps: s.reps + q, por: `${dice}: ahora ${s.reps + q}, con el mismo peso.` } : { kg, reps: s.reps, por: "Vas perfecto: repite igual." };
}

// Las veces anteriores que ha hecho un ejercicio, la última primero, solo con las series que tocaban. Lo traído de otra app no cuenta: otras repeticiones y a saber de cuándo.
const veces = (R, ej) => lista(R, "sesion/").filter((x) => suya(x) && x.ejercicios.some((e) => e.n === ej)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))
  .map((x) => ({ fecha: x.fecha, u: x.ejercicios.find((e) => e.n === ej).series.filter(cuenta) })).filter((x) => x.u.length);

// El próximo día, para la serie de trabajo número i.
export function otroDia(R, ej, i, P, hoy) {
  const V = veces(R, ej); if (!V.length) return null;
  const { u, fecha } = V[0], s = u[Math.min(i, u.length - 1)], ult = u.at(-1), [min, max] = P.reps, st = salto(R, ej), C = (x) => col(P.fase, x.t), sobra = (x) => x.rir === undefined || x.rir >= SOBRAN[C(x)];
  if (P.fijo) return { kg: ult.kg || 0, reps: min };
  if (enSegundos(ej) && ejercicio(R, ej).bw) return { kg: 0, reps: Math.min(Math.max(60, s.reps), s.reps + 5) };
  if (ejercicio(R, ej).bw) {
    if (ej !== "Dominadas") return { kg: 0, reps: s.reps + 1 };
    const menos = Math.min(...u.map((x) => x.reps)), suma = u.every(sobra) && menos < 12 && u.findIndex((x) => x.reps === menos) === i;
    return { kg: 0, reps: s.reps + (suma ? 1 : 0), ...(suma ? { por: "Hoy, una más en esta serie." } : {}) };
  }
  const kg = ult.kg || 0;
  if (difDias(fecha, hoy) > 14 && kg) { const b = Math.max(st, st * Math.ceil((kg * 0.1) / st - 1e-9)); return { kg: kg - b > 0 ? kg - b : kg, reps: min, por: "Hace más de dos semanas: empieza más suave." }; }
  if (ej === "Sentadilla búlgara" && !kg) return u.every((x) => x.reps >= 12) ? { kg: st, reps: min, sube: true, por: "Hiciste 12 en todas: hoy, con mancuernas." } : { kg, reps: Math.min(12, s.reps + 1) };
  const floja = (l) => { const z = l.at(-1); return l.some((x) => x.reps < min) || que(C(z), z.rir) === "B"; }, tope = topeReps(R, ej, kg, max), cabe = kg + st <= maximo(R, ej);
  if (floja(u)) return V[1] && floja(V[1].u) && kg - st > 0 ? { kg: kg - st, reps: Math.max(min, s.reps), por: `Dos días justos: baja a ${kilos(kg - st)}.` } : { kg, reps: Math.max(min, s.reps), por: "La última vez fuiste justo: repite igual." };
  if (u.every((x) => x.reps >= tope && sobra(x))) return cabe ? { kg: kg + st, reps: min, sube: true, por: `Llegaste a ${tope} en todas: sube a ${kilos(kg + st)}.` } : { kg, reps: tope, por: "Aquí ya necesitas más discos. Baja el peso en 3 segundos." };
  if (cabe && u.every((x) => que(C(x), x.rir) === "S")) return cuerpo(ej) || st / kg <= 0.1001 ? { kg: kg + st, reps: s.reps, sube: true, por: `Te sobró en todas: sube a ${kilos(kg + st)}.` } : { kg, reps: Math.min(Math.max(tope, s.reps), s.reps + 2), por: "Te sobró en todas: dos repeticiones más." };
  return { kg, reps: Math.min(Math.max(tope, s.reps), Math.max(min, s.reps + 1)) };
}

// Lo que propone la app para la serie i de un ejercicio.
export function sugiere(R, ej, i, sesion = val(R, "vivo")?.nombre, hoy = new Date().toLocaleDateString("sv")) {
  const bw = ejercicio(R, ej).bw, P = pauta(R, sesion, ej), min = P.reps[0], v = val(R, "vivo"), hoyS = v?.nombre === sesion ? v.ejercicios.find((e) => e.n === ej)?.series : null;
  const t = hoyS?.[i]?.t || P.series[i] || P.series.at(-1), tipos = hoyS ? hoyS.map((s) => s.t) : P.series, w = tipos.slice(0, i).filter((t) => cuenta({ t })).length;
  const antes = otroDia(R, ej, t === "aprox" ? 0 : w, P, hoy), a = bw ? 0 : val(R, "cfg/entreno", {}).arranque?.[ej] ?? null, base = antes || { kg: a, reps: min, ...(!bw && a !== null ? { primera: true } : {}) };
  if (t === "aprox") return { kg: bw ? 0 : base.kg && parteDe(R, ej, base.kg, 0.6), reps: 6, ...(base.sube ? { sube: true } : {}), ...(base.primera ? { primera: true } : {}) };
  if (t === "baja") { // seguir con menos peso: un quinto menos que en la que acaba de hacer
    const u = hoyS?.slice(0, i).filter((s) => s.ok && s.t !== "aprox").at(-1); if (!u || bw || !u.kg) return base;
    const x = parteDe(R, ej, u.kg, 0.8), kg = x < u.kg ? x : Math.max(0, u.kg - salto(R, ej)); return { kg, reps: u.reps, por: `Baja a ${kilos(kg)} y sigue sin descansar.` };
  }
  const ya = hoyS?.slice(0, i).filter((s) => s.ok && puntua(s)).at(-1);
  if (!ya || P.fijo) return base;
  return { ...siguiente(R, ej, ya, P, !antes && !bw), ...(!antes && !bw ? { primera: true } : {}) };
}
