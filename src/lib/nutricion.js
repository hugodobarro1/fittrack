import { ALIMENTOS } from "../data/alimentos.js";
import { lista, val } from "./registros.js";
import { difDias, masDias } from "./fecha.js";
import { enPausa, finPausa, inicio, mayor } from "./pausa.js";

// Valores neutros: los reales viven solo en los registros de la casa, nunca en el código.
export const PERFIL = { edad: 30, altura: 175, peso: 75, meta: 75, semanas: 20, actividad: 1.45, ajuste: 0 };
export const perfil = (R) => ({ ...PERFIL, ...val(R, "cfg/perfil", {}) });
export const pesos = (R) => lista(R, "peso/").map((x) => ({ fecha: x.id, kg: x.kg, cintura: x.cintura })).sort((a, b) => a.fecha.localeCompare(b.fecha));
export const pesoActual = (R) => { const p = pesos(R); return p.length ? p[p.length - 1].kg : perfil(R).peso; };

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
  const kcal = plan.kcal ? plan.kcal + p.ajuste : Math.max(1600, Math.round((gasto + diario + p.ajuste) / 10) * 10);
  const prot = plan.prot || Math.round(kg * (sentido < 0 ? 2.2 : 2));
  const grasa = Math.round((kcal * 0.28) / 9);
  return { kcal, prot, grasa, carb: Math.round((kcal - prot * 4 - grasa * 9) / 4), gasto: Math.round(gasto), basal: Math.round(basal), ritmo: sentido * Math.abs(ritmo), sentido };
}

// ¿La báscula va como debería? Con 4 pesajes en 2-5 semanas, recta de mínimos cuadrados.
export function tendencia(R, hoy) {
  // Tras empezar un plan, las primeras semanas suben sobre todo agua: `ajusteDesde` las deja fuera.
  // Una pausa cuenta igual: se mira solo desde que se vuelve, y si el plan empieza de cero, pasadas tres semanas.
  if (enPausa(R, hoy)) return null;
  const N = val(R, "cfg/nutricion", {}), ini = inicio(R), desde = mayor(mayor(N.ajusteDesde, finPausa(R, hoy)), ini && masDias(ini, 21));
  const p = pesos(R).filter((x) => difDias(x.fecha, hoy) <= 35 && x.fecha >= desde);
  if (p.length < 4 || difDias(p[0].fecha, p[p.length - 1].fecha) < 14) return null;
  const xs = p.map((x) => difDias(p[0].fecha, x.fecha)), ys = p.map((x) => x.kg);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  const real = (7 * xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0)) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const quiere = objetivos(R).ritmo, dif = quiere - real;
  const ultimo = perfil(R).ajusteFecha;
  const toca = Math.abs(dif) > 0.12 && (!ultimo || difDias(ultimo, hoy) >= 14);
  const paso = Math.max(-200, Math.min(200, Math.round((dif * 7700) / 7 / 50) * 50));
  const cintura = pesos(R).findLast((x) => x.cintura)?.cintura, tope = N.cinturaMax && cintura >= N.cinturaMax;
  return { real, quiere, paso: toca && !(tope && paso > 0) ? paso : 0 };
}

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
