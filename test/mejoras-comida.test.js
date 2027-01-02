import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as H from "../src/lib/hacer.js";
import * as M from "../src/lib/motor.js";
import { iso, lunes, masDias } from "../src/lib/fecha.js";
import { fusiona, val } from "../src/lib/registros.js";

const HOY = "2026-12-29", AYER = "2026-12-28"; // martes y lunes
let n;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c || {}).map(([k, v]) => [k, { v, t: ++n }])));
const dia = (Comida) => ({ Desayuno: "tostadas", Comida, Merienda: "quesoFruta", Cena: "merluza" });
const t = (x) => ({ r: "lentejas", quedan: 2, de: 2, sitio: "nevera", fecha: HOY, ...x });
const MEDIA = { "cfg/pausa": { on: false, inicio: AYER }, "cfg/nutricion": { arranqueDesde: AYER, arranque: [{ dicho: "", media: ["lentejas"] }] } };
const tapers = (R) => M.tandas(R).map((x) => [x.r, x.sitio, x.quedan, !!x.medio]).sort();
beforeEach(() => { n = 10; vi.useFakeTimers(); vi.setSystemTime(new Date(HOY + "T12:00:00")); });
afterEach(() => vi.useRealTimers());

describe("táperes", () => {
  it("lo pasado de la nevera no cuenta: tira del congelador y avisa la noche antes", () => {
    const R = pon({}, { ["menu/" + HOY]: dia("pomodoro"), ["menu/" + masDias(HOY, 1)]: dia("lentejas"), "tanda/a": t({ fecha: masDias(HOY, -4) }), "tanda/b": t({ sitio: "congelador", fecha: masDias(HOY, -4) }) });
    expect(M.prever(R, HOY).plan[masDias(HOY, 1)].Comida).toEqual({ de: "congelador", tanda: "b" });
    expect(M.agenda(R, HOY, HOY).some((i) => i.tipo === "descongelar" && i.tanda === "b")).toBe(true);
    expect(M.quedan(R, "lentejas", masDias(HOY, 1))).toBe(2);
    expect([4, 5].map((d) => M.pasado(t({}), masDias(HOY, d)))).toEqual([false, true]);
    expect([3, 4].map((d) => M.pasado(t({ desc: true }), masDias(HOY, d)))).toEqual([false, true]);
  });
  it("media ración de la nevera: la otra mitad, al congelador; desmarcar lo deja igual", () => {
    const R = pon({}, { ...MEDIA, ["menu/" + HOY]: dia("lentejas"), "tanda/a": t() });
    expect(M.raciones(R, HOY).Comida.media).toBe(true); expect(H.dichoComer(R, HOY, "Comida")).toContain("La otra mitad");
    const Q = pon(R, H.comer(R, HOY, "Comida"));
    expect(tapers(Q)).toEqual([["lentejas", "congelador", 1, true], ["lentejas", "nevera", 1, false]]);
    expect(tapers(pon(Q, H.descomer(Q, HOY, "Comida")))).toEqual(tapers(R));
    // La siguiente media sale de esa mitad, no de abrir otro táper, y al sacarla sigue siendo media.
    const S = pon(Q, { "tanda/a": null, "tanda/c": t({ sitio: "congelador", quedan: 3, fecha: AYER }), ["comido/" + HOY + "/Comida"]: null }), id = M.prever(S, HOY).plan[HOY].Comida.tanda;
    expect(M.mitad(val(S, "tanda/" + id))).toBe(true);
    const F = pon(S, H.descongela(S, id, 1)); expect(M.tandas(F).find((x) => x.desc)).toMatchObject({ quedan: 1, medio: true });
  });
  it("marcar ayer gasta el táper de ayer, y desmarcar lo devuelve al mismo", () => {
    const R = pon({}, { ["menu/" + AYER]: dia("lentejas"), "tanda/a": t({ sitio: "congelador", fecha: "2026-12-01" }), "tanda/b": t({ fecha: "2026-12-27" }), "tanda/c": t({}) });
    const Q = pon(R, H.comer(R, AYER, "Comida"));
    expect([1, 2, 2]).toEqual(["b", "a", "c"].map((x) => val(Q, "tanda/" + x).quedan));
    const D = pon(Q, H.descomer(Q, AYER, "Comida")); expect(["a", "b", "c"].map((x) => val(D, "tanda/" + x).quedan)).toEqual([2, 2, 2]);
  });
  it("juntar, separar y mover pilas no se inventa ni pierde media ración", () => {
    const c = { sitio: "congelador", nivel: 0 }, R = pon({}, { "tanda/a": t({ ...c, pos: 1, quedan: 3, medio: true }), "tanda/b": t({ ...c, pos: 2, quedan: 1, medio: true }) }), hay = (c) => M.tandas(pon(R, c)).reduce((a, x) => a + x.quedan - (x.medio ? 0.5 : 0), 0);
    for (const x of [{}, H.juntaTaper(R, "a"), H.separaTaper(R, "a"), H.mueveTaper(R, "b", 1, { junta: "a", nivel: 0 }), H.mueveTaper(R, "a", 1, { junta: "b", nivel: 0 }), H.mueveTaper(R, "a", 1, { nivel: 1 })]) expect(hay(x)).toBe(3);
  });
  it("si no salió de ningún táper, desmarcar no se inventa uno", () => {
    const R = pon({}, { ["menu/" + HOY]: dia("lentejas") }), Q = pon(R, H.comer(R, HOY, "Comida")), S = pon(Q, { "tanda/a": t() });
    expect(val(pon(S, H.descomer(S, HOY, "Comida")), "tanda/a").quedan).toBe(2);
  });
});

describe("menú", () => {
  it("«No la quiero más» la quita de los días que quedan, pero no de lo comido", () => {
    let R = fusiona({}, M.menuQueFalta({}, HOY, 2)); const l = lunes(HOY), dias = Array.from({ length: 14 }, (_, i) => masDias(l, i));
    R = pon(R, { "tanda/a": t({ r: "curry" }), ["menu/" + HOY]: dia("lentejas") }); R = pon(R, Object.fromEntries(dias.filter((f) => f !== HOY).map((f, i) => ["menu/" + f, { ...M.menu(R, f), ...(i % 3 ? {} : { Comida: "lentejas" }) }])));
    const Q = pon(R, H.gusta(R, "lentejas", "vetadas"));
    expect(M.menu(Q, l).Comida).toBe("lentejas"); // ayer
    expect(M.menu(Q, HOY).Comida).toBe("curry"); // ya está hecho
    for (const f of dias.slice(1)) { expect(M.menu(Q, f).Comida).not.toBe("lentejas"); if (M.menu(R, f).Comida !== "lentejas") expect(M.menu(Q, f)).toEqual(M.menu(R, f)); }
  });
  it("intercambiar dos días solo cambia esa comida", () => {
    const g = masDias(HOY, 1), R = pon({}, { ["menu/" + HOY]: dia("lentejas"), ["menu/" + g]: { ...dia("bacalao"), Cena: "tortilla" } }), Q = pon(R, H.intercambia(R, HOY, g, "Comida"));
    expect([M.menu(Q, HOY), M.menu(Q, g)]).toEqual([dia("bacalao"), { ...dia("lentejas"), Cena: "tortilla" }]);
  });
  it("un plato tuyo tapa en las listas al de serie que se llama igual, salvo que quede hecho", () => {
    const R = pon({}, { "receta/mia": { n: "Pasta boloñesa", slot: "Comida", min: 40, tanda: 4, ing: { ternera: 130 }, pasos: [] } }), l = ["bolo", "curry", "mia"];
    expect(M.sinRepetir(R, l)).toEqual(["curry", "mia"]); expect(M.sinRepetir(pon(R, { "tanda/a": t({ r: "bolo" }) }), l)).toEqual(l);
  });
  it("con las calorías a mano sigue habiendo ingredientes, y lo que no se sabe no es cero", () => {
    const R = pon({}, { ["menu/" + HOY]: dia("bolo"), "receta/bolo": { ...M.recetas({}).bolo, m: { kcal: 600 } } }), x = M.raciones(R, HOY).Comida;
    expect(x.m).toEqual({ kcal: 600 }); expect(x.dia.pasta).toBe(100); expect(M.necesidades(R, HOY).ternera.g).toBeGreaterThan(0);
  });
});

describe("Un plato borrado", () => {
  it("desaparece y los días que lo tenían pasan a otro", () => {
    const hoy = iso(new Date()), R0 = { "receta/abc1": { v: { n: "Arroz de prueba", slot: "Comida", min: 20, tipo: [], ing: {}, pasos: [], m: { kcal: 500 } }, t: 1 }, ["menu/" + hoy]: { v: { Comida: "abc1" }, t: 1 } };
    const c = H.borraPlato(R0, "abc1"), R1 = fusiona(R0, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: 2 }])));
    expect(M.recetas(R1).abc1).toBeUndefined();
    expect(c["menu/" + hoy].Comida).toBeTruthy(); expect(c["menu/" + hoy].Comida).not.toBe("abc1");
    expect(H.esMio("n-lentejas")).toBe(false); expect(H.esMio("lentejas")).toBe(false);
  });
});
