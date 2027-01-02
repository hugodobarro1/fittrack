import { describe, expect, it } from "vitest";
import * as E from "../src/lib/entreno.js";
import { cadaLado, otroPeso, parteDe, rampa, reparte } from "../src/lib/discos.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { haceTele, datosTele } from "../src/lib/tele.js";
import { planEntreno } from "../src/lib/motor.js";
import { revisa } from "../src/lib/plan.js";

let t = 1e13;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c || {}).map(([k, v]) => [k, { v, t: ++t }])));
const DISCOS = { "cfg/discos": { d: { 5: 4, 2: 12, 1: 4 }, barra: 10, mancuerna: 2 } }, BARRA = "Remo con barra", MANO = "Press mancuernas", UNA = "Sentadilla copa";
const con = (d) => pon({}, { "cfg/discos": d });
const ses = (n, series, x = {}, fecha = "2027-01-01", id = "a") => ({ ["sesion/" + id]: { nombre: "P", fecha, min: 30, marcas: [], ejercicios: [{ n, series: series.map((s) => ({ t: "normal", ...s })), ...x }] } });
const plan = (l) => ({ "cfg/entreno": { sesiones: { P: l }, fase: "vuelta", arranque: { [BARRA]: 20, [MANO]: 10 } } });
const marcha = (l, x = {}) => { const R = pon(pon({}, plan(l)), x); return pon(R, E.empieza(R, "P")); };
const V = (R) => val(R, "vivo"), hace = (R, ei, si, d = {}) => pon(R, E.serie(R, ei, si, { ok: true, kg: 20, reps: 8, ...d }));

describe("discos por lado", () => {
  it("encuentra el montaje exacto con los menos discos, aunque el mayor no sirva", () => {
    const R = con({ d: { 5: 2, 2: 6 }, barra: 10 });
    expect(reparte(R, BARRA, 22)).toMatchObject({ lado: [2, 2, 2], exacto: true }); expect(cadaLado(R, BARRA, 24)).toBe("En cada lado: 5 + 2");
  });
  it("dos mancuernas gastan de cuatro en cuatro; una, de dos en dos", () => {
    const R = con({ d: { 5: 2, 2: 4 }, mancuerna: 2 });
    expect(reparte(R, UNA, 12).lado).toEqual([5]); expect(reparte(R, MANO, 12)).toMatchObject({ kg: 6, lado: [2], exacto: false });
    expect(cadaLado(R, MANO, 12)).toBe("Con tus discos, 6 kg. En cada lado: 2");
  });
  it("si falta un dato, calla; si pesa menos que vacía, lo dice", () => {
    expect(cadaLado({}, BARRA, 20)).toBe(""); expect(cadaLado(con({ d: { 5: 4 } }), BARRA, 20)).toBe(""); expect(cadaLado(con({ barra: 10 }), BARRA, 20)).toBe(""); expect(cadaLado(pon({}, DISCOS), "Dominadas", 0)).toBe("");
    expect(cadaLado(pon({}, DISCOS), BARRA, 8)).toBe("La barra sola ya pesa 10 kg"); expect(cadaLado(pon({}, DISCOS), BARRA, 10)).toBe("Con la barra sola");
    expect(cadaLado(con({ d: { 5: 4 }, mancuerna: 0 }), UNA, 10)).toBe("En cada lado: 5"); // no cuenta el peso de la mancuerna
  });
  it("coincide con probar todas las combinaciones", () => {
    const d = { 0.5: 4, 1.25: 6, 2: 6, 5: 4 }, R = con({ d, barra: 0 }), P = Object.keys(d).map(Number), todo = [];
    const va = (i, s, n) => { if (i === P.length) { todo.push([s, n]); return; } for (let k = 0; k <= d[P[i]] / 2; k++) va(i + 1, s + k * P[i], n + k); }; va(0, 0, 0);
    for (let kg = 1; kg <= 44; kg += 0.5) { const x = reparte(R, BARRA, kg), s = Math.max(...todo.map((y) => y[0]).filter((y) => 2 * y <= kg)); expect(x.kg).toBe(2 * s); expect(x.lado.length).toBe(Math.min(...todo.filter((y) => y[0] === s).map((y) => y[1]))); }
  });
  it("más y menos saltan a lo que se puede montar; sin datos, de 1 en 1", () => {
    const R = pon({}, DISCOS); expect([otroPeso(R, BARRA, 20, true), otroPeso(R, BARRA, 20, false), otroPeso({}, BARRA, 20, true), otroPeso({}, BARRA, 0, false)]).toEqual([22, 18, 21, 0]);
    expect(otroPeso(R, BARRA, 900, true)).toBe(901); expect(otroPeso(R, BARRA, 10, false)).toBe(9);
  });
  it("calentar: 60 % sin pasarse, y la rampa sin pasos que no suben", () => {
    const R = pon({}, DISCOS); expect(parteDe(R, BARRA, 30, 0.6)).toBe(18); expect(parteDe(R, BARRA, 12, 0.6)).toBe(10); expect(parteDe({}, BARRA, 30, 0.6)).toBe(18);
    expect(rampa(R, BARRA, 40)).toEqual([{ kg: 10, reps: 10 }, { kg: 16, reps: 5 }, { kg: 24, reps: 3 }, { kg: 32, reps: 1 }]); expect(rampa(R, BARRA, 12)).toEqual([{ kg: 10, reps: 10 }]); expect(rampa({}, BARRA, 20)).toEqual([{ kg: 8, reps: 5 }, { kg: 12, reps: 3 }, { kg: 16, reps: 1 }]);
  });
});

describe("récord en el momento", () => {
  const R0 = (series, l = [BARRA]) => marcha(l, ses(l[0].n || l[0], series)), q = (R, a = 0, b = 0) => E.bate(R, V(R), a, b);
  it("solo si supera lo de antes, una vez, y se va al corregir", () => {
    let R = hace(R0([{ kg: 18, reps: 8 }]), 0, 0); expect(q(R)).toBe("marca"); expect(q(pon(R, E.corrige(R)))).toBe(null);
    R = hace(R, 0, 1, { kg: 22 }); expect(q(R, 0, 1)).toBe(null);
    expect(q(hace(R0([{ kg: 20, reps: 8 }]), 0, 0))).toBe(null); expect(q(hace(marcha([BARRA]), 0, 0))).toBe(null);
  });
  it("ni calentando, ni bajando peso, ni en lo que es solo práctica", () => {
    expect(q(hace(R0([{ kg: 10, reps: 8 }], [{ n: BARRA, series: ["aprox", "normal"] }]), 0, 0))).toBe(null);
    expect(q(hace(R0([{ kg: 10, reps: 8 }], [{ n: BARRA, series: ["normal", "baja"] }]), 0, 1))).toBe(null);
    expect(q(hace(R0([{ kg: 0, reps: 3 }], [{ n: "Dominadas fáciles", fijo: true }]), 0, 0, { kg: 0, reps: 9 }))).toBe(null);
  });
  it("la fuerza calculada, con margen y hasta 12 repeticiones", () => {
    const de = (reps) => q(hace(R0([{ kg: 22, reps: 5 }]), 0, 0, { reps })); expect([de(9), de(10), de(12), de(15)]).toEqual([null, "fuerza", "fuerza", null]);
  });
});

describe("ejercicios seguidos", () => {
  const L = [{ n: BARRA, junto: true }, MANO, "Plancha"];
  it("alterna y descansa al acabar la vuelta", () => {
    let R = marcha(L); expect(V(R).ejercicios.map((e) => !!e.junto)).toEqual([true, false, false]);
    R = hace(R, 0, 0); expect(V(R)).toMatchObject({ ej: 1, descanso: null }); R = hace(R, 1, 0); expect(V(R).ej).toBe(0); expect(V(R).descanso).toBeGreaterThan(Date.now()); expect(V(R).ronda).toEqual([[0, 0], [1, 0]]);
    R = hace(R, 0, 1); expect(V(R).ronda).toEqual([[0, 1]]); R = hace(R, 1, 1); expect(V(R).ej).toBe(2); expect(V(R).descanso).toBeGreaterThan(Date.now());
  });
  it("si a uno le quedan más series, sigue solo y con descanso", () => {
    let R = marcha([{ n: BARRA, junto: true, series: ["normal", "normal", "normal"] }, { n: MANO, series: ["normal"] }]); R = hace(hace(R, 0, 0), 1, 0); R = hace(R, 0, 1); expect(V(R).ej).toBe(0); expect(V(R).descanso).toBeTruthy();
  });
  it("el calentamiento no alterna", () => { const R = hace(marcha([{ n: BARRA, junto: true, series: ["aprox", "normal"] }, MANO]), 0, 0); expect(V(R).ej).toBe(0); expect(V(R).descanso).toBeTruthy(); });
  it("se une y se separa desde la lista, y un plan con `junto` raro no entra", () => {
    let R = marcha([BARRA, MANO]); R = pon(R, E.junta(R, 0)); expect(E.grupo(V(R), 1)).toEqual([0, 1]); R = pon(R, E.junta(R, 0)); expect(E.grupo(V(R), 1)).toEqual([1, 1]);
    const p = (junto) => revisa({ titulo: "x", entreno: { sesiones: { A: [{ n: BARRA, junto }] } } }); expect(p(true)).toEqual([]); expect(p("a").length).toBe(1);
  });
});

describe("bajar peso, extras y corregir", () => {
  it("baja un quinto, sin descanso, y la siguiente vuelve a su peso", () => {
    let R = hace(marcha([BARRA], DISCOS), 0, 0); R = pon(R, E.bajaPeso(R, 0)); expect(V(R).ejercicios[0].series.map((s) => s.t)).toEqual(["normal", "baja", "normal"]); expect(V(R).descanso).toBe(null);
    expect(E.sugiere(R, BARRA, 1)).toMatchObject({ kg: 16, reps: 8 }); R = hace(R, 0, 1, { kg: 16 }); expect(V(R).ronda).toEqual([[0, 0], [0, 1]]); expect(E.sugiere(R, BARRA, 2).kg).toBe(20);
  });
  it("ni la bajada ni la extra cambian lo del próximo día, ni el calentamiento largo", () => {
    const S = { kg: 20, reps: 12, rir: 3 }, de = (l) => { const R = pon(pon({}, plan([BARRA])), ses(BARRA, l)); return [0, 1].map((i) => E.sugiere(R, BARRA, i, "P", "2027-01-03")); };
    expect(de([{ kg: 8, reps: 5, t: "aprox" }, { kg: 12, reps: 3, t: "aprox" }, S, { kg: 16, reps: 5, t: "baja" }, S, { kg: 20, reps: 4, t: "extra" }])).toEqual(de([S, S])); expect(de([S, S])[0]).toMatchObject({ kg: 22, sube: true });
  });
  it("quitar una serie mueve lo que apuntaba detrás", () => {
    let R = hace(hace(marcha([BARRA]), 0, 0), 0, 1); R = pon(R, E.quitaSerie(R, 0, 0)); expect(V(R).hecha).toEqual([0, 0]); R = pon(R, E.quitaSerie(R, 0, 0)); expect(V(R).hecha).toBe(null); expect(V(R).ejercicios[0].series).toMatchObject([{ t: "normal", kg: null, reps: null, ok: false }]);
  });
  it("calentar poco a poco entra delante y solo si no ha empezado", () => {
    let R = marcha([{ n: BARRA, series: ["aprox", "normal"] }], DISCOS); R = pon(R, E.ponCalentar(R, 0)); expect(V(R).ejercicios[0].series.map((s) => [s.t, s.kg])).toEqual([["aprox", 10], ["aprox", 12], ["aprox", 16], ["normal", null]]); expect(E.ponCalentar(hace(R, 0, 0), 0)).toBe(null);
  });
  it("la nota se guarda y sale la próxima vez; el descanso se alarga y se acorta", () => {
    let R = hace(marcha([BARRA]), 0, 0); R = pon(R, E.anota(R, 0, "  agarre ancho ")); const d = V(R).descanso; R = pon(R, E.alarga(R, -15)); expect(V(R).descanso).toBe(d - 15000); expect(V(pon(R, E.alarga(R, -600))).descanso).toBe(null);
    R = pon(R, E.termina(R)); expect(E.notaAnterior(R, BARRA)).toBe("agarre ancho"); expect(lista(R, "sesion/")[0].ejercicios[0].series).toMatchObject([{ kg: 20, reps: 8, t: "normal" }]);
  });
});

it("un entreno a medias de la versión anterior y las sesiones viejas siguen valiendo", () => {
  let R = pon(pon({}, ses(BARRA, [{ kg: 18, reps: 8, t: undefined }])), { vivo: { nombre: Object.keys(planEntreno({}).sesiones)[1], ini: Date.now() - 6e5, ej: 0, cal: true, hecha: [0, 0], descanso: Date.now() + 5e4, total: 9e4, ejercicios: [{ n: BARRA, m: "Espalda", pausa: 90, series: [{ t: "normal", kg: 20, reps: 8, ok: true }, { t: "normal", kg: null, reps: null, ok: false }] }] } });
  expect(E.bate(R, V(R), 0, 0)).toBe("marca"); expect(E.laAnterior(R, V(R).ejercicios[0], 1).kg).toBe(18); expect(datosTele(R, new Date()).curso.paso).toBe("descansa");
  R = pon(R, haceTele(R, { que: "sigue" })); R = pon(R, haceTele(R, { que: "kg", mas: 1 })); expect(V(R).ejercicios[0].series[1].kg).toBe(21); R = pon(R, haceTele(R, { que: "hecha" })); expect(datosTele(R, new Date()).curso.paso).toBe("fin"); R = pon(R, E.termina(R)); expect(lista(R, "sesion/").length).toBe(2);
});
it("lo que sale como récord al acabar es lo mismo que se guarda", () => {
  const R = hace(hace(marcha([BARRA], ses(BARRA, [{ kg: 18, reps: 8 }])), 0, 0), 0, 1); expect(E.marcas(R, V(R).ejercicios)).toEqual([BARRA]); expect(lista(pon(R, E.termina(R)), "sesion/").find((s) => s.id !== "a").marcas).toEqual([BARRA]);
});
