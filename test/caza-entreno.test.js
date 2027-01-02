// Regresiones de la caza de fallos del 2 de enero de 2027: entreno, cinta e importar.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as E from "../src/lib/entreno.js";
import { lee, prepara } from "../src/lib/importa.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { haceTele } from "../src/lib/tele.js";

const B = "Remo con barra", T0 = new Date(2027, 0, 2, 19).getTime(), MIN = 6e4;
const pon = (R, c, t = Date.now()) => fusiona(R, Object.fromEntries(Object.entries(c || {}).map(([k, v]) => [k, { v, t: Math.max(t, (R[k]?.t || 0) + 1) }])));
const a = (min) => vi.setSystemTime(T0 + min * MIN), V = (R) => val(R, "vivo"), ses = (R) => lista(R, "sesion/");
const empieza = () => { vi.useFakeTimers(); a(0); const R = pon({}, { "cfg/entreno": { sesiones: { P: [B] }, fase: "vuelta" } }); return pon(R, E.empieza(R, "P")); };
const hace = (R, si) => pon(R, E.serie(R, 0, si, { ok: true, kg: 20, reps: 8 }));
afterEach(() => vi.useRealTimers());

describe("guardar desde dos aparatos", () => {
  it("el mismo entreno guardado en el móvil y en la tele es uno, no dos", () => {
    let R = empieza(); a(5); R = hace(hace(R, 0), 1); a(10);
    const movil = pon(R, E.termina(R)); a(10.05); const tele = pon(R, haceTele(R, { que: "terminar" }));
    expect(ses(fusiona(movil, tele))).toHaveLength(1);
  });
  it("uno atrasado no pisa al que tiene más series, y el completo sí arregla al corto", () => {
    let R = empieza(); a(5); const corto = hace(R, 0), largo = hace(corto, 1), x = pon(largo, E.termina(largo));
    expect(ses(pon(x, E.termina({ ...x, vivo: corto.vivo })))[0].ejercicios[0].series).toHaveLength(2);
    const y = pon(corto, E.termina(corto)); expect(ses(pon(y, E.termina({ ...y, vivo: largo.vivo })))[0].ejercicios[0].series).toHaveLength(2);
  });
  it("la cinta también, aunque se pausara por medio", () => {
    vi.useFakeTimers(); a(0); let R = pon({}, E.empiezaCinta({})); a(2); R = pon(R, E.pausaCinta(R)); a(4); R = pon(R, E.pausaCinta(R)); a(12);
    const x = pon(R, E.acabaCinta(R)); a(12.05); expect(lista(fusiona(x, pon(R, E.acabaCinta(R))), "cinta/")).toHaveLength(1);
  });
});
describe("lo que dura", () => {
  it("si se olvida de guardar, cuenta hasta la última serie; y el día es el que empezó", () => {
    let R = empieza(); a(20); R = hace(R, 0); a(40); R = hace(R, 1); a(45); expect(E.minutosDe(V(R))).toBe(45);
    a(14 * 60); expect(E.minutosDe(V(R))).toBe(40); R = pon(R, E.termina(R)); expect(ses(R)[0]).toMatchObject({ min: 40, fecha: "2027-01-02" });
  });
  it("seguir luego no suma el rato de fuera", () => { let R = empieza(); a(10); R = hace(R, 0); a(190); R = hace(R, 1); a(195); expect(E.minutosDe(V(R))).toBe(15); });
  it("uno que ya estaba en marcha con la versión anterior sigue contando desde que empezó", () => { const R = empieza(); a(25); expect(E.minutosDe(V(R))).toBe(25); });
});
it("la última vez es la última, aunque ese día hiciera dos entrenos", () => {
  const s = (kg) => ({ nombre: "P", fecha: "2027-01-01", min: 1, marcas: [], ejercicios: [{ n: B, series: [{ kg, reps: 8, t: "normal" }] }] });
  expect(E.ultimaVez(pon({}, { "sesion/a": s(20), "sesion/b": s(22) }), B)[0].kg).toBe(22);
});
it("los kilos de los ejercicios de otra app no entran como si fueran su peso", () => {
  const op = { hoy: "2027-01-02" };
  expect(() => lee("Date,Exercise,Category,Weight (kgs),Reps,Distance,Distance Unit,Time\n2026-12-30,Flat Barbell Bench Press,Chest,60.0,8,,,", op)).toThrow("no-conozco");
  expect(() => lee("Fecha;Ejercicio;Series;Peso\n30/12/2026;Press banca;3;60,5", op)).toThrow("no-conozco");
  expect(prepara({}, lee("Fecha;Peso (kg)\n30/12/2026;80,5", op), op.hoy).pesos).toBe(1);
});
