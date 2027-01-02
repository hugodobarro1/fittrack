import { describe, expect, it } from "vitest";
import { agenda, ahora, atras, avisos, prever, quedaAyer, tandas } from "../src/lib/motor.js";
import { botones, responde } from "../src/lib/responde.js";
import { delDia } from "../src/lib/recordatorios.js";
import { notaDia } from "../src/lib/nota-dia.js";
import { RECETAS } from "../src/data/recetas.js";
import { fusiona, val } from "../src/lib/registros.js";
import { iso, masDias } from "../src/lib/fecha.js";

const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v], i) => [k, { v, t: (R[k]?.t || 0) + 1 + i }])));
const PERFIL = { peso: 70, meta: 75, altura: 180, edad: 30, semanas: 26, actividad: 1.45 }, LUN = "2027-03-01", MAR = "2027-03-02", MIE = "2027-03-03";
const HORA = { despertar: "07:00", dormir: "23:30", Desayuno: "09:00", Comida: "14:00", Merienda: "18:00", Cena: "21:00", entreno: "08:00", diasEntreno: [0, 2, 4], diasCinta: [1, 3, 5] };
const de = (slot, tanda) => Object.keys(RECETAS).find((k) => RECETAS[k].slot === slot && !!RECETAS[k].tanda === tanda && !RECETAS[k].base), TAPER = de("Comida", true);
const dia = (c = TAPER) => ({ Desayuno: de("Desayuno", false), Comida: c, Merienda: de("Merienda", false), Cena: de("Cena", false) });
const casa = (x = {}) => pon({}, { "cfg/perfil": PERFIL, "cfg/horario": HORA, ["menu/" + LUN]: dia(), ["menu/" + MAR]: dia(), ["menu/" + MIE]: dia(), ...x }), en = (f, h) => new Date(`${f}T${h}:00`);

describe("lo que toca ahora", () => {
  it("un entreno saltado deja paso al desayuno y sigue a mano todo el día", () => {
    const it1 = agenda(casa(), LUN, LUN), a = ahora(it1, en(LUN, "09:20")); expect(a.slot).toBe("Desayuno");
    expect(atras(it1, en(LUN, "09:20"), a).map((i) => i.k)).toEqual(["entreno"]);
    const t = ahora(it1, en(LUN, "17:05")); expect(t.slot).toBe("Merienda"); expect(atras(it1, en(LUN, "17:05"), t).map((i) => i.k)).toEqual(["entreno"]);
  });
  it("un evento que ha empezado no tapa la comida", () => { const R = casa({ "evento/a": { n: "Reunión", fecha: LUN, hora: "14:10" } }); expect(ahora(agenda(R, LUN, LUN), en(LUN, "14:20")).slot).toBe("Comida"); });
});

describe("¿cómo fue ayer?", () => {
  const R = casa({ "comido/2027-02-20/Cena": { n: "x", m: { kcal: 1 } } }), k = (R, h) => avisos(R, en(MAR, h)).map((a) => a.k);
  it("hasta mediodía, si quedó sin contestar", () => {
    expect(k(R, "00:20")).toContain("ayer"); expect(k(R, "11:59")).toContain("ayer"); expect(k(R, "12:00")).not.toContain("ayer");
    const x = pon(R, responde(R, "noche", "hecho", LUN).cambios); expect(k(x, "00:20")).not.toContain("ayer"); expect(val(x, "diario/" + LUN).comida).toBe("Según el plan");
  });
  it("ni en pausa, ni sin plan, ni recién estrenada", () => {
    expect(quedaAyer(pon(R, { "cfg/pausa": { on: true, desde: LUN } }), MAR)).toBe(null); expect(quedaAyer(pon(R, { ["menu/" + LUN]: null }), MAR)).toBeFalsy(); expect(quedaAyer(casa(), MAR)).toBe(null);
  });
  it("contestar de madrugada por ayer no cuenta como la noche siguiente", () => {
    const x = pon(R, { "charla/a": { modo: "noche", de: "yo", fecha: MAR, dia: LUN, m: 1, t: "x" } });
    expect(quedaAyer(x, MAR)).toBe(null); expect(k(x, "22:30")).toContain("noche");
  });
});

describe("avisos", () => {
  const R = casa(), t = (x, f = LUN) => delDia(x, en(f, "06:00"));
  it("la cena al momento avisa con tiempo para hacerla", () => { const c = t(R).find((x) => x.k === "comida-Cena"); expect(c.min).toBe(21 * 60 - RECETAS[de("Cena", false)].min); });
  it("cocinar sale en un solo aviso, y lo de la víspera en otro con un «Hecho» para todo", () => {
    const H = { ...R, ...casa({ "tanda/a": { r: TAPER, quedan: 3, de: 3, sitio: "congelador", fecha: "2027-02-25" }, "receta/vispera": { n: "Prueba", slot: "Desayuno", min: 5, ing: { leche: 200 }, vispera: "Déjalo en la nevera" }, ["menu/" + MAR]: { ...dia(), Desayuno: "vispera" } }) };
    const l = t(H).filter((x) => x.k === "vispera"); expect(l.length).toBe(1); expect(botones("vispera")[0][0]).toBe("hecho");
    const c = responde(H, "vispera", "hecho", LUN).cambios; expect(c[`prep/${LUN}/vispera`]).toBeTruthy(); expect(Object.values(c).some((v) => v?.sitio === "nevera")).toBe(true);
    const O = Object.keys(RECETAS).filter((k) => RECETAS[k].tanda && RECETAS[k].slot === "Comida"), M = casa({ "cfg/horario": { ...HORA, diasCocina: [0] }, ["menu/" + LUN]: dia(O[0]), ["menu/" + MAR]: dia(O[1]) });
    const co = t(M).filter((x) => x.tipo === "cocina" && x.k.startsWith("cocinar")); expect(co.length).toBe(1); expect(co[0].titulo).toMatch(/^Hoy cocinas \d+ cosas$/); expect(co[0].ir).toBe("comida-cocinar");
  });
  it("por la mañana se puede decir que hoy no, y avisa si se queda sin cinta", () => {
    expect(t(R).find((x) => x.k === "manana").botones).toEqual([["paso", "Hoy no puedo"]]); expect(t(R, MAR).find((x) => x.k === "manana").botones).toBeUndefined();
    const x = responde(R, "manana", "paso", LUN); expect(x.dicho).toBe("Pasa a mañana. Ese día te quedas sin cinta"); expect(x.cambios["toca/" + MAR]).toEqual({ on: true });
  });
  it("las tareas sin hora van en el de la mañana, también en pausa", () => {
    const T = casa({ "tarea/a": { n: "Renovar el carné", fecha: LUN }, "cfg/pausa": { on: true, desde: LUN } }); expect(t(T).map((x) => x.texto)).toEqual(["Pendiente: Renovar el carné."]); expect(t(pon(T, { "tarea/a": null }))).toEqual([]);
  });
  it("pesarse, solo hasta el desayuno", () => { const k = (h) => avisos(R, en(LUN, h)).some((a) => a.k === "peso"); expect([k("07:30"), k("22:30")]).toEqual([true, false]); expect(t(R)[0].texto).toContain("Pésate"); });
});

describe("dar por hecho", () => {
  it("un plato por cocinar queda cocinado y comido", () => {
    const hoy = iso(new Date()), R = casa({ ["menu/" + hoy]: dia(), ["menu/" + masDias(hoy, 1)]: dia() }); expect(prever(R, hoy, 1).plan[hoy].Comida.de).toBe("cocinar");
    const x = responde(R, "comida-Comida", "hecho", hoy), D = pon(R, x.cambios); expect(x.dicho).toContain("cocinado"); expect(tandas(D).reduce((s, q) => s + q.quedan, 0)).toBe(RECETAS[TAPER].tanda - 1);
  });
  it("«cómelo hoy» no congela nada", () => { const R = casa({ "tanda/a": { r: TAPER, quedan: 1, de: 1, sitio: "nevera", fecha: "2027-02-25" } }); expect(avisos(R, en(LUN, "10:00")).find((a) => a.k === "nevera-a").accion).toEqual({ ir: "comida-casa" }); });
});

describe("choques con el entreno", () => {
  const E = { "evento/a": { n: "Dentista", fecha: LUN, hora: "08:15" } };
  it("lo dice ese día, también en el arranque, y la víspera con un toque para pasarlo", () => {
    const R = casa({ ...E, "cfg/nutricion": { arranque: [{ dicho: "x" }], arranqueDesde: LUN } }); expect(notaDia(R, en(LUN, "07:00"), agenda(R, LUN, LUN), [])).toBe("Dentista coincide con tu entreno.");
    const a = avisos(R, en(masDias(LUN, -1), "20:00")).find((x) => x.k === "man-a"); expect(a.sub).toContain("Coincide con tu entreno"); expect(a.pasa).toBe(LUN);
  });
});
