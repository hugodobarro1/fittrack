import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as E from "../src/lib/entreno.js";
import { aMedias, cierra, sigueHoy } from "../src/lib/olvidos.js";
import { loQueViene } from "../src/lib/viene.js";
import { mueveEntreno } from "../src/lib/hacer.js";
import { cinta, pauta, planEntreno, siguienteSesion } from "../src/lib/motor.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { datosTele } from "../src/lib/tele.js";
import { masDias } from "../src/lib/fecha.js";

let t = 1e13;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c || {}).map(([k, v]) => [k, { v, t: ++t }])));
const V = (R) => val(R, "vivo"), ses = (R) => lista(R, "sesion/"), PRESS = "Press mancuernas", MIN = 6e4;
const base = pon({}, { "cfg/horario": { diasEntreno: [0, 2, 4], diasCinta: [1, 3, 5] }, "cfg/entreno": { arranque: { [PRESS]: 12 } } });
const O = Object.keys(planEntreno(base).sesiones), A = O.find((s) => planEntreno(base).sesiones[s].some((x) => (x.n || x) === PRESS));
const hace = (R, ei, si, d = {}) => pon(R, E.serie(R, ei, si, { ok: true, kg: 12, reps: 8, rir: 3, ...d }));
const todo = (R) => { for (let v; (v = V(R)) && v.ejercicios.some((e) => e.series.some((s) => !s.ok));) { const ei = v.ejercicios.findIndex((e) => e.series.some((s) => !s.ok)); vi.advanceTimersByTime(2 * MIN); R = hace(R, ei, v.ejercicios[ei].series.findIndex((s) => !s.ok)); } return R; };
const pasa = (min) => vi.advanceTimersByTime(min * MIN);
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 11, 8)); }); // lunes
afterEach(() => vi.useRealTimers());

describe("entrenos que se quedan abiertos", () => {
  it("el terminado se guarda solo al salir o pasado un rato, con los minutos de verdad", () => {
    const R = todo(pon(base, E.empieza(base, A))), n = V(R).ejercicios.flatMap((e) => e.series).length;
    expect(cierra(R, false)).toBe(null); expect(cierra(R, true).dicho).toBe("Entreno guardado");
    pasa(2880); const S = pon(R, cierra(R, false).cambios);
    expect(ses(S)[0]).toMatchObject({ fecha: "2027-01-11", min: 2 * n }); expect(V(S)).toBeFalsy();
  });
  it("el que va a medias no se toca ese día; al siguiente se pregunta, y seguirlo lo pasa a hoy", () => {
    let R = pon(base, E.empieza(base, A)); pasa(3); R = hace(R, 0, 0); expect(aMedias(R)).toBe(null); expect(cierra(R, true)).toBe(null);
    pasa(600); expect(aMedias(R)).toBe(null); pasa(1440 * 2); expect(aMedias(R)).toBe("2027-01-11");
    expect(E.minutosDe(V(R))).toBe(3);
    R = pon(R, sigueHoy(R)); expect(aMedias(R)).toBe(null); R = hace(R, 0, 1); pasa(2); R = hace(R, 1, 0);
    expect(ses(pon(R, E.termina(R)))[0]).toMatchObject({ fecha: "2027-01-13", min: 5 });
  });
  it("una cinta acabada se guarda; lo saltado ni suma minutos ni la da por entera", () => {
    let R = pon(base, E.empiezaCinta(base)); pasa(cinta(base).min + 20); R = pon(R, cierra(R, false).cambios);
    expect(lista(R, "cinta/")[0]).toMatchObject({ entera: true, min: cinta(base).min });
    R = pon(base, E.empiezaCinta(base)); pasa(6); R = pon(R, E.saltaTramo(R)); pasa(60);
    expect(E.corrido(V(R) || val(R, "corriendo"))).toBe(cinta(base).min * 60 - 120); R = pon(base, E.empiezaCinta(base)); pasa(5); R = pon(R, E.saltaTramo(R)); pasa(60);
    expect(lista(pon(R, E.acabaCinta(R)), "cinta/")[0]).toMatchObject({ entera: false, min: cinta(base).min - 1 });
    R = pon(base, E.empiezaCinta(base)); for (let i = 0; i < 13; i++) R = pon(R, E.saltaTramo(R));
    expect(cierra(R, true)).toEqual({ cambios: { corriendo: null } });
  });
});

describe("saltar o cambiar un ejercicio, solo hoy", () => {
  it("lo que no se hace no se guarda ni baja el peso, y la sesión cuenta igual", () => {
    let R = pon(base, E.empieza(base, A)); const n = V(R).ejercicios.length, antes = E.sugiere(R, PRESS, 0), plan = val(R, "cfg/entreno");
    R = pon(R, E.quitaEjercicio(R, 0)); expect(V(R).ejercicios.length).toBe(n - 1); R = todo(R); R = pon(R, E.termina(R));
    expect(ses(R)[0].ejercicios.some((e) => e.n === PRESS)).toBe(false); expect(E.sugiere(R, PRESS, 0, A)).toEqual(antes);
    expect(planEntreno(R).total).toBe(1); expect(siguienteSesion(R)).not.toBe(A); expect(val(R, "cfg/entreno")).toEqual(plan);
  });
  it("si ya había series hechas se quedan; el último no se puede quitar si no hay nada", () => {
    let R = hace(pon(base, E.empieza(base, A)), 0, 0); R = pon(R, E.quitaEjercicio(R, 0));
    expect(V(R).ejercicios[0].series).toHaveLength(1); expect(V(R)).toMatchObject({ ej: 1, hecha: [0, 0] }); expect(E.quitaEjercicio(R, 0)).toBe(null);
    const L = pon(base, E.empiezaLibre(base, PRESS)); expect(E.quitaEjercicio(L, 0)).toBe(null);
  });
  it("el sustituto entra en su sitio con las series que faltaban y sus propias repeticiones", () => {
    let R = hace(pon(base, E.empieza(base, A)), 0, 0); const faltan = V(R).ejercicios[0].series.filter((s) => !s.ok).length;
    const otra = O.find((s) => s !== A), x = planEntreno(base).sesiones[otra].find((y) => y.reps && y.reps[1] !== 12 && !y.fijo);
    expect(E.cambiaEjercicio(R, 0, V(R).ejercicios[1].n)).toBe(null); R = pon(R, E.cambiaEjercicio(R, 0, x.n));
    expect(V(R).ejercicios.slice(0, 2).map((e) => [e.n, e.series.length])).toEqual([[PRESS, 1], [x.n, faltan]]); expect(V(R).ej).toBe(1);
    expect(pauta(R, A, x.n).reps).toEqual(x.reps); expect(datosTele(R, new Date()).curso.n).toBe(x.n);
    R = pon(todo(R), {}); R = pon(R, E.termina(R)); expect(E.empieza(R, A).vivo.ejercicios[0].n).toBe(PRESS);
  });
  it("en una tanda de seguidos no deja uniones sueltas ni apunta a la serie de otro", () => {
    let R = pon(base, E.empieza(base, A)); R = pon(R, E.junta(R, 0)); R = hace(R, 0, 0); R = hace(R, 1, 0);
    const c = pon(R, E.cambiaEjercicio(R, 0, "Aperturas mancuerna")); expect(V(c).ejercicios.map((e) => !!e.junto).slice(0, 3)).toEqual([false, true, false]); expect(V(c).hecha).toEqual([2, 0]);
    let Q = pon(base, E.empieza(base, A)); Q = pon(Q, E.junta(Q, 0)); Q = pon(Q, E.quitaEjercicio(Q, 1)); expect(V(Q).ejercicios[0].junto).toBe(undefined);
  });
});

describe("lo que viene y el día movido", () => {
  const H = (n, kg, reps) => Object.fromEntries(Array.from({ length: n }, (_, i) => ["sesion/s" + String(i).padStart(2, "0"), { nombre: O[i % 2], fecha: masDias("2027-01-11", Math.floor(i / 3) * 7 + (i % 3) * 2), min: 30, marcas: [], ejercicios: [{ n: PRESS, series: [{ kg, reps, t: "normal", rir: 3 }, { kg, reps, t: "normal", rir: 3 }] }] }]));
  it("avisa de la fase nueva y de los pesos que suben, solo cuando ya no queda entreno esa semana", () => {
    const R = pon(base, H(9, 12, 14)), F = Object.values(planEntreno(R).fases)[1];
    expect(loQueViene(R, "2027-01-28")).toBe(null);
    const l = loQueViene(R, "2027-01-31"); expect(l[0]).toBe(`Mañana pasas a «${F.n}». ${F.lema}`); expect(l[1]).toMatch(/^Subes press mancuernas a 14 kg/);
    expect(loQueViene(pon(base, H(3, 12, 8)), "2027-01-17")).toBe(null);
  });
  it("dice si al mover el entreno se pierde la cinta", () => { expect(mueveEntreno(base, "2027-01-11").cinta).toBe(true); expect(mueveEntreno(pon(base, { "cfg/horario": { diasEntreno: [0], diasCinta: [] } }), "2027-01-11").cinta).toBeFalsy(); });
});
