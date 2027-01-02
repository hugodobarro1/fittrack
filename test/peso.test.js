import { describe, expect, it } from "vitest";
import { masDias } from "../src/lib/fecha.js";
import * as N from "../src/lib/nutricion.js";
import * as P from "../src/lib/progreso.js";
import { aplica, apartados, aRegistros, informe, revisa, soloNuevo } from "../src/lib/plan.js";
import { avisos } from "../src/lib/motor.js";
import * as H from "../src/lib/hacer.js";

const r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 1 }]));
const HOY = "2026-12-29", SUBE = { edad: 30, altura: 178, peso: 70, meta: 80, semanas: 30, actividad: 1.5, ajuste: 0 };
const RITMO = { min: 0.3, max: 0.45, paso: 125 };
const sube = (kgSem, { dias = [28, 21, 14, 7, 0], perfil = {}, plan = {}, cintura = () => undefined } = {}) => r({
  "cfg/perfil": { ...SUBE, ...perfil }, "cfg/nutricion": { kcal: 2800, ritmo: RITMO, ...plan },
  ...Object.fromEntries(dias.map((d) => ["peso/" + masDias(HOY, -d), { kg: 75 - (kgSem * d) / 7, cintura: cintura(d) }])) });
const paso = (...a) => N.tendencia(sube(...a), HOY)?.paso;

describe("la horquilla del plan", () => {
  for (const [v, p] of [[0.29, 125], [0.3, 0], [0.37, 0], [0.45, 0], [0.46, -125], [0, 125], [-0.3, 125], [0.9, -125]]) it(`${v} kg por semana: ${p}`, () => expect(paso(v)).toBe(p));
  it("con pocos datos no dice nada", () => {
    expect(N.tendencia(sube(0, { dias: [28, 14, 0] }), HOY)).toBe(null);
    expect(N.tendencia(sube(0, { dias: [13, 9, 4, 0] }), HOY)).toBe(null);
    expect(paso(0, { dias: [14, 9, 4, 0] })).toBe(125);
  });
  it("espera 14 días desde el último cambio", () => {
    expect(paso(0, { perfil: { ajusteFecha: masDias(HOY, -13) } })).toBe(0);
    expect(paso(0, { perfil: { ajusteFecha: masDias(HOY, -14) } })).toBe(125);
  });
  it("respeta pausa y semanas sin ajuste", () => {
    expect(N.tendencia({ ...sube(0), ...r({ "cfg/pausa": { on: true, desde: HOY } }) }, HOY)).toBe(null);
    expect(N.tendencia(sube(0, { plan: { ajusteDesde: masDias(HOY, 5) } }), HOY)).toBe(null);
  });
  it("al llegar al objetivo o sin horquilla, como siempre", () => {
    expect(N.tendencia(sube(0, { perfil: { meta: 75 } }), HOY)).toMatchObject({ banda: null, quiere: 0, paso: 0 });
    const t = N.tendencia(sube(0, { plan: { ritmo: undefined } }), HOY); // busca 0,33 por semana
    expect(t.banda).toBe(null); expect(t.paso).toBe(200);
    expect(N.tendencia(sube(0, { perfil: { peso: 90, meta: 70 } }), HOY).banda).toBe(null);
  });
  it("el aviso enseña la horquilla", () => {
    const a = avisos(sube(0.1), new Date(2026, 11, 29, 10)).find((x) => x.k === "ajuste");
    expect(a).toMatchObject({ n: "Sube 125 kcal al día", sub: "Vas a +0,1 kg por semana y buscas 0,3 a 0,45", accion: { ajustar: 125 } });
  });
});

describe("la cintura", () => {
  const plan = { cinturaSube: { cm: 2, dias: 60 } }, c = (o) => (d) => o[d];
  it("si crece deprisa, no se sube", () => {
    expect(paso(0, { plan, cintura: c({ 28: 84, 0: 86 }) })).toBe(0);
    expect(paso(0, { plan, cintura: c({ 28: 84, 0: 85.9 }) })).toBe(125);
    expect(paso(0, { plan, cintura: c({ 7: 84, 0: 87 }) })).toBe(125); // muy juntas
    expect(paso(0, { plan, cintura: c({ 14: 84, 0: 86 }) })).toBe(0);
    expect(paso(0, { plan: { cinturaSube: { cm: 2, dias: 20 } }, cintura: c({ 28: 84, 0: 87 }) })).toBe(125); // la primera queda fuera
    expect(paso(0.5, { plan, cintura: c({ 28: 84, 0: 87 }) })).toBe(-125); // bajar sí
  });
  it("el tope sigue valiendo", () => expect(paso(0, { plan: { cinturaMax: 90 }, cintura: c({ 0: 90 }) })).toBe(0));
});

describe("el suelo", () => {
  it("no baja de 1500 ni ofrece una bajada que no hace nada", () => {
    expect(N.objetivos(sube(0, { plan: { kcal: 1600 }, perfil: { ajuste: -300 } })).kcal).toBe(1500);
    expect(paso(0.9, { plan: { kcal: 1500 } })).toBe(0);
    expect(paso(0.9, { plan: { kcal: 1550 } })).toBe(-50);
  });
  it("si se había pasado, subir se nota desde el primer día", () => {
    const R = sube(0, { plan: { kcal: 1600 }, perfil: { ajuste: -300 } }), c = H.ajustar(R, 125);
    expect(N.objetivos({ ...R, ...r(c) }).kcal).toBe(1625);
  });
});

describe("en el plan", () => {
  const p = { titulo: "x", nutricion: { ritmo: RITMO, cinturaSube: { cm: 2, dias: 60 } } };
  it("se valida", () => {
    expect(revisa(p)).toEqual([]);
    for (const ritmo of [null, 3, {}, { min: 0.3, max: 0.45 }, { min: 0.4, max: 0.3, paso: 100 }, { min: -1, max: 0.3, paso: 100 }, { min: 0.3, max: 0.3, paso: 0 }, { min: "0,2", max: 0.3, paso: 100 }, { ...RITMO, otro: 1 }]) expect(revisa({ titulo: "x", nutricion: { ritmo } })).toHaveLength(1);
    for (const cinturaSube of [null, {}, { cm: 2 }, { cm: 0, dias: 30 }, { cm: 2, dias: 7 }]) expect(revisa({ titulo: "x", nutricion: { cinturaSube } })).toHaveLength(1);
  });
  it("se cuenta y se guarda", () => {
    const t = apartados(p).flatMap((x) => x[1]).join("\n");
    expect(t).toContain("entre 0,3 y 0,45 kg por semana"); expect(t).toContain("crece 2 cm en 60 días");
    expect(aRegistros(p, r({ "cfg/nutricion": { kcal: 2800 } }), HOY)["cfg/nutricion"]).toEqual({ kcal: 2800, ...p.nutricion });
    expect(aplica(p, {}, HOY)["cfg/nutricion"].ritmo).toEqual(RITMO);
    expect(soloNuevo(p, r({ "cfg/nutricion": { ritmo: { paso: 125, max: 0.45, min: 0.3 }, cinturaSube: { cm: 3, dias: 60 } } })).nutricion).toEqual({ cinturaSube: { cm: 2, dias: 60 } });
  });
});

const come = (n, kcal = 700, slots = ["Desayuno", "Comida", "Merienda", "Cena"], de = 1) => r(Object.fromEntries(Array.from({ length: n }, (_, i) => slots.map((s) => [`comido/${masDias(HOY, -i - de)}/${s}`, { r: "x", m: { kcal, p: 40, c: 0, g: 0, fib: 0 } }])).flat()));
describe("con cuánto te mantienes", () => {
  it("lo que comes menos lo que ganas", () => expect(P.mantenimiento({ ...sube(0.28), ...come(10) }, HOY)).toMatchObject({ kcal: 2490, come: 2800, dias: 10 })); // 2800 - 0,04 × 7700 = 2492
  it("sin datos bastantes, nada", () => {
    expect(P.mantenimiento({ ...sube(0.35), ...come(9) }, HOY)).toBe(null);
    expect(P.mantenimiento({ ...sube(0.35), ...come(20, 700, ["Comida", "Cena"]) }, HOY)).toBe(null);
    expect(P.mantenimiento({ ...sube(0.35, { dias: [14, 7, 0] }), ...come(12) }, HOY)).toBe(null);
    expect(P.mantenimiento({ ...sube(0.35, { dias: [9, 6, 3, 0] }), ...come(12) }, HOY)).toBe(null);
    expect(P.mantenimiento({ ...sube(0.35), ...come(10, 700, undefined, 0) }, HOY)).toBe(null); // hoy no ha acabado
  });
  it("no se aleja de la fórmula ni toca el objetivo", () => {
    const R = { ...sube(0), ...come(12, 2000) }, o = N.objetivos(R);
    expect(P.mantenimiento(R, HOY).kcal).toBe(Math.round((o.gasto * 1.35) / 10) * 10); expect(o.kcal).toBe(2800);
  });
});

describe("lo que se cuenta en Progreso", () => {
  const ses = (d, n, series) => ({ ["sesion/" + d]: { nombre: "A", fecha: masDias(HOY, -d), min: 30, ejercicios: [{ n, series }] } });
  it("la frase, o lo que falta", () => {
    expect(P.comoVas(sube(0.24), HOY).dice).toBe("Vas a +0,24 kg por semana y buscas 0,3 a 0,45.");
    expect(P.comoVas(sube(0, { dias: [7, 0] }), HOY).dice).toContain("faltan 2 pesajes");
    expect(P.comoVas(sube(0, { dias: [6, 4, 2, 0] }), HOY).dice).toContain("muy juntos");
    expect(P.comoVas(sube(0, { plan: { ajusteDesde: masDias(HOY, 5) } }), HOY).dice).toContain("se adapta");
    expect(P.comoVas(sube(0, { perfil: { ajusteFecha: masDias(HOY, -3) } }), HOY).pero).toContain("dos semanas");
    expect(P.comoVas(sube(0.9, { plan: { kcal: 1500 } }), HOY).pero).toContain("mínimo");
    expect(P.desdeLaOtra(sube(0.42), HOY)).toBe("0,4 kg más que la semana anterior");
  });
  it("la fuerza, sin calentamientos", () => {
    const R = r({ ...ses(9, "Press banca", [{ t: "aprox", kg: 90, reps: 5 }, { t: "normal", kg: 60, reps: 10 }]), ...ses(2, "Press banca", [{ t: "normal", kg: 66, reps: 10 }, { t: "normal", kg: 70, reps: 1 }]) });
    expect(P.fuerza(R)[0]).toMatchObject({ u: "kg", puntos: [{ y: 80, kg: 60 }, { y: 88, kg: 70 }] });
    expect(P.cambio(P.fuerza(R)[0]).pct).toBe(10);
    expect(P.porSemanas(R, HOY, 30).map((w) => [w.series, w.kg])).toEqual([[1, 600], [2, 730], [0, 0]]);
  });
  it("con tu cuerpo, repeticiones; el lastre suma", () => {
    const R = r({ "peso/2026-11-01": { kg: 75 }, ...ses(5, "Dominadas", [{ t: "normal", kg: 0, reps: 8 }]), ...ses(1, "Dominadas", [{ t: "normal", kg: 7.5, reps: 8 }]) });
    expect(P.fuerza(R)[0].puntos.map((x) => x.y)).toEqual([8, 12]);
  });
  it("el informe solo promedia días acabados con comida y cena", () => {
    const t = informe({ ...sube(0.24), ...come(5), ...r({ [`comido/${masDias(HOY, -8)}/Desayuno`]: { r: "x", m: { kcal: 100, p: 1, c: 0, g: 0, fib: 0 } }, [`comido/${HOY}/Comida`]: { r: "x", m: { kcal: 9000, p: 1, c: 0, g: 0, fib: 0 } } }), ...r(ses(9, "Press banca", [{ t: "normal", kg: 60, reps: 10 }])), ...r(ses(2, "Press banca", [{ t: "normal", kg: 66, reps: 10 }])) }, HOY);
    expect(t).toContain("Media de los 5 días acabados con comida y cena marcadas: 2800 kcal"); expect(t).toContain("Vas a +0,24 kg por semana"); expect(t).toContain("Press banca de 80 a 88 kg");
  });
});

it("pesarse otro día, corregir y mover", () => {
  const R = r({ "peso/2026-12-20": { kg: 75, cintura: 84 } });
  expect(H.pesar(R, 76, undefined, "2026-12-20")).toEqual({ "peso/2026-12-20": { kg: 76, cintura: 84 } });
  expect(H.pesar(R, 76, null, "2026-12-20")).toEqual({ "peso/2026-12-20": { kg: 76 } });
  expect(H.pesar(R, 76, 84, "2026-12-21", "2026-12-20")).toEqual({ "peso/2026-12-20": null, "peso/2026-12-21": { kg: 76, cintura: 84 } });
});
