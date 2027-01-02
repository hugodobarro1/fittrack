import { ALIMENTOS } from "../data/alimentos.js";
import { lista, val } from "./registros.js";
import { difDias, masDias } from "./fecha.js";
import { enPausa, finPausa, inicio, mayor } from "./pausa.js";

// Valores neutros: los reales viven solo en los registros de la casa, nunca en el código.
export const PERFIL = { edad: 30, altura: 175, peso: 75, meta: 75, semanas: 20, actividad: 1.45, ajuste: 0 };
export const perfil = (R) => ({ ...PERFIL, ...val(R, "cfg/perfil", {}) });
export const pesos = (R) => lista(R, "peso/").map((x) => ({ fecha: x.id, kg: x.kg, cintura: x.cintura, ...(x.antes ? { antes: true } : {}) })).sort((a, b) => a.fecha.localeCompare(b.fecha));
// Lo traído de otra app de antes de usar Hoy (`antes`) es historial: solo vale como tu peso si no hay otra cosa.
export const pesoActual = (R) => { const p = pesos(R); return (p.findLast((x) => !x.antes) || (!val(R, "cfg/perfil") && p.at(-1)))?.kg || perfil(R).peso; };

// Por debajo de aquí no baja nadie solo: es el mínimo que admite un plan (plan.js) y, sin plan, el de la fórmula.
export const KCAL_MIN = 1500;
export const sueloKcal = (R) => (val(R, "cfg/nutricion", {}).kcal ? KCAL_MIN : 1600);

// Mifflin-St Jeor (hombre) x actividad + ritmo (7700 kcal por kg) + lo aprendido de tu báscula.
export function objetivos(R) {
  const p = perfil(R), kg = pesoActual(R);
  const basal = 10 * kg + 6.25 * p.altura - 5 * p.edad + 5;
  const gasto = basal * p.actividad;
  const ritmo = (p.meta - p.peso) / Math.max(1, p.semanas); // kg/semana que quieres
  const quedan = p.meta - kg;
  const sentido = Math.abs(quedan) < 0.3 ? 0 : Math.sign(quedan);
  const diario = Math.max(-600, Math.min(450, (sentido * Math.abs(ritmo) * 7700) / 7));
  const plan = val(R, "cfg/nutricion", {}); // lo que fije la nutricionista manda sobre la fórmula
  const kcal = plan.kcal ? Math.max(KCAL_MIN, plan.kcal + p.ajuste) : Math.max(1600, Math.round((gasto + diario + p.ajuste) / 10) * 10);
  const prot = plan.prot || Math.round(kg * (sentido < 0 ? 2.2 : 2));
  const grasa = Math.round((kcal * 0.28) / 9);
  return { kcal, prot, grasa, carb: Math.round((kcal - prot * 4 - grasa * 9) / 4), gasto: Math.round(gasto), basal: Math.round(basal), ritmo: sentido * Math.abs(ritmo), sentido };
}

// Recta de mínimos cuadrados: kg por semana, con fechas de verdad.
export function pendiente(p) {
  const xs = p.map((x) => difDias(p[0].fecha, x.fecha)), ys = p.map((x) => x.kg);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length, d = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return d ? (7 * xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0)) / d : 0;
}
// Qué puede decir la báscula hoy. `falta`: pausa (parado), pronto (aún no cuenta), pesajes o dias (faltan datos); nada si ya se puede leer.
export function bascula(R, hoy) {
  // Tras empezar un plan, las primeras semanas suben sobre todo agua: `ajusteDesde` las deja fuera.
  // Una pausa cuenta igual: se mira solo desde que se vuelve, y si el plan empieza de cero, pasadas tres semanas.
  const ini = inicio(R), desde = mayor(mayor(val(R, "cfg/nutricion", {}).ajusteDesde, finPausa(R, hoy)), ini && masDias(ini, 21));
  const p = pesos(R).filter((x) => !x.antes && x.fecha <= hoy && difDias(x.fecha, hoy) <= 35 && x.fecha >= desde);
  const dias = p.length ? difDias(p[0].fecha, p.at(-1).fecha) : 0;
  return { p, desde, dias, falta: enPausa(R, hoy) ? "pausa" : desde > hoy ? "pronto" : p.length < 4 ? "pesajes" : dias < 14 ? "dias" : null };
}
// Por qué no se suben las calorías aunque el peso vaya corto: la cintura ha llegado al tope o crece demasiado deprisa.
export function frenaCintura(R, hoy) {
  const N = val(R, "cfg/nutricion", {}), c = pesos(R).filter((x) => x.cintura && x.fecha <= hoy), u = c.at(-1);
  if (!u) return null;
  if (N.cinturaMax && u.cintura >= N.cinturaMax) return { tope: N.cinturaMax };
  const S = N.cinturaSube, antes = S ? c.filter((x) => difDias(x.fecha, hoy) <= S.dias && difDias(x.fecha, u.fecha) >= 14).map((x) => x.cintura) : [];
  const sube = antes.length ? Math.round((u.cintura - Math.min(...antes)) * 10) / 10 : 0;
  return antes.length && sube >= S.cm ? { sube } : null;
}
// ¿La báscula va como debería? Con 4 pesajes en 2-5 semanas.
// Si el plan trae `ritmo: { min, max, paso }` y toca subir, manda esa horquilla; si no, el ritmo que sale del objetivo.
export function tendencia(R, hoy) {
  const b = bascula(R, hoy);
  if (b.falta) return null;
  const o = objetivos(R), N = val(R, "cfg/nutricion", {}), banda = o.sentido > 0 && N.ritmo ? N.ritmo : null, m = pendiente(b.p);
  const real = banda ? Math.round(m * 100) / 100 || 0 : m, quiere = o.ritmo, dif = quiere - real;
  const ultimo = perfil(R).ajusteFecha, espera = !!ultimo && difDias(ultimo, hoy) < 14;
  let paso = banda ? (real < banda.min ? banda.paso : real > banda.max ? -banda.paso : 0)
    : Math.abs(dif) > 0.12 ? Math.max(-200, Math.min(200, Math.round((dif * 7700) / 7 / 50) * 50)) : 0;
  const frena = paso > 0 ? frenaCintura(R, hoy) : null, pide = Math.sign(paso);
  if (paso < 0) paso = Math.max(paso, Math.min(0, sueloKcal(R) - o.kcal)); // por debajo del suelo no se baja, ni se ofrece
  return { real, quiere, banda, pide, frena, espera, paso: espera || frena ? 0 : paso || 0 };
}
const kilos = (n, signo) => (signo && n > 0 ? "+" : "") + n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
export const dichoReal = (t) => kilos(Math.round(t.real * 100) / 100 || 0, true);
export const dichoQuiere = (t) => (t.banda ? (t.banda.min === t.banda.max ? kilos(t.banda.min) : `${kilos(t.banda.min)} a ${kilos(t.banda.max)}`) : kilos(t.quiere, true));

export function macros(ings) {
  const m = { kcal: 0, p: 0, c: 0, g: 0, fib: 0 };
  for (const [id, gr] of Object.entries(ings)) {
    const a = ALIMENTOS[id];
    if (a) for (const k in m) m[k] += (a[k] * gr) / 100;
  }
  return m;
}
export const suma = (l) => l.reduce((a, m) => { for (const k in a) a[k] += m[k] || 0; return a; }, { kcal: 0, p: 0, c: 0, g: 0, fib: 0 });

export function cantidad(id, g) {
  const a = ALIMENTOS[id];
  if (a.u) {
    const n = Math.round((g / a.u[2]) * 2) / 2;
    return `${n % 1 ? (n > 1 ? Math.floor(n) : "") + "½" : n} ${n > 1 ? a.u[1] : a.u[0]}`;
  }
  if (g >= 1000) return `${(g / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} ${a.ml ? "L" : "kg"}`;
  return `${Math.round(g)} ${a.ml ? "ml" : "g"}`;
}
