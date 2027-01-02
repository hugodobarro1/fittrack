import { afterEach, describe, expect, it, vi } from "vitest";
import { avisosSalud, dosPeores, esPeor, repasoSemana, sintoma } from "../src/lib/semana.js";
import { ideas, notaDia } from "../src/lib/nota-dia.js";
import { agenda, avisos, repasada } from "../src/lib/motor.js";
import { contexto, quedaRepaso } from "../src/lib/claude-casa.js";
import { delDia } from "../src/lib/recordatorios.js";
import { responde } from "../src/lib/responde.js";
import { masDias } from "../src/lib/fecha.js";

// Todo inventado. 2027-03-01 es lunes.
const LUN = "2027-03-01", DOM = masDias(LUN, 6), dia = (n) => masDias(LUN, n), en = (f, h = "12:00") => new Date(`${f}T${h}:00`);
const r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 2 }]));
const PERFIL = { edad: 30, altura: 178, peso: 74, meta: 78, semanas: 20, actividad: 1.45, ajuste: 0 };
const come = (n, kcal = 700, p = 40, l = ["Desayuno", "Comida", "Merienda", "Cena"]) => Object.fromEntries(l.map((s) => [`comido/${dia(n)}/${s}`, { n: s, m: { kcal, p, c: 0, g: 0, fib: 0 } }]));
const ses = (id, f, kg, reps, n = ["A", "B", "C"]) => ({ ["sesion/" + id]: { nombre: "X", fecha: f, min: 40, marcas: [], ejercicios: n.map((e) => ({ n: e, m: "Pecho", series: [{ t: "aprox", kg: 99, reps: 9 }, { t: "normal", kg, reps }] })) } });
const pesa = (...l) => Object.fromEntries(l.map(([n, kg]) => ["peso/" + dia(n), { kg }]));

describe("el repaso de la semana", () => {
  it("la media es solo de días acabados con comida y cena marcadas", () => {
    const x = repasoSemana(r({ "cfg/perfil": PERFIL, ...come(0), ...come(1, 800), ...come(2, 100, 1, ["Desayuno"]), ...come(6, 50, 1) }), DOM);
    expect(x.media).toMatchObject({ dias: 2, kcal: 3000, prot: 160 });
    expect(x.comidas).toEqual({ ok: 13, de: 28 }); // seis días acabados y lo marcado hoy
  });
  it("los días en pausa no cuentan como fallados", () => {
    const x = repasoSemana(r({ ...come(0), "cfg/pausa": { on: false, hist: [[dia(1), dia(5)]] } }), DOM);
    expect(x.activos).toBe(3); expect(x.pausa).toBe(true); expect(x.comidas.de).toBe(8);
  });
  it("sin datos o en pausa lo dice con calma y no pide nada", () => {
    expect(repasoSemana({}, DOM)).toMatchObject({ vacia: true, salud: [] });
    const p = repasoSemana(r({ ...come(0, 100), "cfg/pausa": { on: true, desde: LUN } }), DOM);
    expect(p.frase).toMatch(/pausa/); expect(p.haz).toEqual([]); expect(p.salud).toEqual([]);
  });
  it("nunca más de dos cosas, y la salud primero", () => {
    const o = { "cfg/perfil": PERFIL, ...Object.assign({}, ...[0, 1, 2, 3].map((n) => come(n, 200, 10))) };
    const x = repasoSemana(r(o), DOM);
    expect(x.haz.length).toBe(2); expect(x.haz[0]).toMatchObject({ k: "poco", salud: true }); expect(x.haz[1].k).toBe("pesate");
  });
  it("con un aviso de salud no propone comer menos", () => {
    const base = { "cfg/perfil": { ...PERFIL, peso: 90, meta: 85 }, ...pesa([-22, 90], [-15, 90.4], [-8, 90.8], [6, 91.5]) };
    expect(repasoSemana(r({ ...base, ...come(0) }), DOM).haz.map((a) => a.k)).toContain("apunta");
    const llena = (kcal, p) => Object.assign({}, ...[0, 1, 2, 3, 4, 5].map((n) => come(n, kcal, p)));
    expect(repasoSemana(r({ ...base, ...llena(600, 50) }), DOM).haz.find((a) => a.k === "ajuste")?.accion.ajustar).toBeLessThan(0);
    expect(repasoSemana(r({ ...base, ...llena(200, 50) }), DOM).haz.map((a) => a.k)).not.toContain("ajuste");
  });
  it("una semana pasada se mira con lo de entonces y sin pedir nada", () => {
    const x = repasoSemana(r({ "cfg/perfil": PERFIL, ...come(0), ...pesa([1, 74], [9, 75]), ...ses("a", dia(0), 30, 8), ...ses("b", dia(8), 35, 8) }), dia(10), LUN);
    expect(x.cerrada).toBe(true); expect(x.peso.kg).toBe(74); expect(x.fuerza.ok).toBe(1); expect(x.haz).toEqual([]);
  });
  it("lo de antes de empezar a usar la app no cuenta", () => expect(repasoSemana(r(come(4)), DOM).activos).toBe(3));
});

describe("dos entrenos a menos", () => {
  const S = (...l) => r(Object.assign({}, ...l.map(([kg, reps], i) => ses("s" + i, dia(i), kg, reps))));
  it("peor es menos peso, o el mismo con menos repeticiones, en más de la mitad", () => {
    const s = (v) => ({ ejercicios: v.map(([n, kg, reps]) => ({ n, series: [{ t: "normal", kg, reps }] })) }), antes = [s([["A", 30, 8], ["B", 30, 8]])];
    expect(esPeor(s([["A", 30, 7], ["B", 27, 12]]), antes)).toBe(true);
    expect(esPeor(s([["A", 30, 7], ["B", 30, 8]]), antes)).toBe(false); // la mitad justa no basta
    expect(esPeor(s([["A", 32, 5]]), antes)).toBe(false); // más peso con menos repeticiones no es peor
    expect(esPeor(s([["Z", 1, 1]]), antes)).toBe(false);
  });
  it("hacen falta dos seguidos", () => {
    expect(dosPeores(S([30, 8], [30, 7], [30, 6]), dia(3))).toBe(true);
    expect(dosPeores(S([30, 8], [30, 9], [30, 6]), dia(3))).toBe(false);
    expect(dosPeores(S([30, 8], [30, 7]), dia(3))).toBe(false);
  });
  it("tras una pausa se empieza de nuevo", () => expect(dosPeores({ ...S([30, 8], [30, 7], [30, 6]), ...r({ "cfg/pausa": { on: false, hist: [[dia(-9), dia(1)]] } }) }, dia(3))).toBe(false));
});

describe("avisos de salud", () => {
  it("solo con tres días completos, y justo en el límite no salta", () => {
    expect(avisosSalud({ dias: 2, kcal: 900, protKg: 0.5 })).toEqual([]);
    expect(avisosSalud({ dias: 3, kcal: 1200, protKg: 1.2, pct: -1 })).toEqual([]);
    expect(avisosSalud({ dias: 3, kcal: 1100, protKg: 1.5 })[0].sub).toMatch(/nutricionista/);
    expect(avisosSalud({ dias: 3, kcal: 2000, protKg: 1.1 })[0].k).toBe("prot");
    expect(avisosSalud({ pct: -1.4 })[0].sub).toMatch(/médico/);
  });
  it("perder más del 1 % en una semana", () => expect(repasoSemana(r({ "cfg/perfil": PERFIL, ...come(0), ...pesa([-3, 76], [5, 74]) }), DOM).salud.map((a) => a.k)).toEqual(["baja"]));
  it("en el arranque se come menos a propósito", () => {
    const o = { "cfg/perfil": PERFIL, ...Object.assign({}, ...[0, 1, 2].map((n) => come(n, 200, 10))), ...pesa([-3, 76], [5, 74]) };
    expect(repasoSemana(r(o), DOM).salud.length).toBe(2);
    expect(repasoSemana(r({ ...o, "cfg/nutricion": { arranque: [{ dicho: "Poco a poco." }, { dicho: "Más." }], arranqueDesde: LUN } }), DOM).salud).toEqual([]);
  });
  it("un síntoma apuntado, pero no si dice que no lo hay", () => {
    expect(sintoma("Me he mareado al final")).toBe("mareado"); expect(sintoma("dolor en el pecho")).toBeTruthy();
    expect(sintoma("Sin mareos")).toBe(null); expect(sintoma("No he tenido palpitaciones")).toBe(null); expect(sintoma("todo bien")).toBe(null);
  });
  it("el equipo los ve; si no hay, no ocupan nada", () => {
    const o = { "cfg/perfil": PERFIL, ...come(0), ...pesa([-3, 76], [5, 74]) };
    expect(contexto(r(o), en(DOM))).toContain("Aviso de salud"); expect(contexto(r({ ...o, ["peso/" + dia(5)]: { kg: 76 } }), en(DOM))).not.toContain("Aviso de salud");
  });
});

describe("el aviso del domingo y el de la noche", () => {
  const sale = (R) => [avisos(R, en(DOM)).some((a) => a.k === "semana"), delDia(R, en(DOM)).some((a) => a.k === "semana"), quedaRepaso(R, DOM)];
  it("lleva al repaso, no a la conversación", () => { expect(avisos({}, en(DOM)).find((a) => a.k === "semana").accion.ir).toBe("repaso"); expect(delDia({}, en(DOM)).find((a) => a.k === "semana").ir).toBe("repaso"); });
  it("calla al verlo o al hablarlo, y vuelve la semana siguiente", () => {
    expect(sale({})).toEqual([true, true, true]);
    const V = r({ ["repaso/" + LUN]: { fecha: DOM } });
    expect(sale(V)).toEqual([false, false, false]); expect(sale(r({ "charla/a": { modo: "semana", de: "yo", fecha: DOM, m: 1 } }))).toEqual([false, false, false]);
    expect(repasada(V, masDias(DOM, 7))).toBe(false);
  });
  it("«Todo según el plan» marca las comidas y contesta la noche", () => {
    const R = r({ "cfg/perfil": PERFIL }), x = responde(R, "noche", "hecho", DOM), D = { ...R, ...r(x.cambios) };
    expect(Object.keys(x.cambios).filter((k) => k.startsWith("comido/")).length).toBe(4);
    expect(avisos(D, en(DOM, "22:30")).some((a) => a.k === "noche")).toBe(false); expect(responde(D, "noche", "hecho", DOM).cambios).toBe(undefined);
  });
  it("no pisa lo que ya había en el diario", () => expect(responde(r({ ["diario/" + DOM]: { animo: 4 } }), "noche", "hecho", DOM).cambios["diario/" + DOM]).toEqual({ animo: 4, comida: "Según el plan" }));
});

describe("la frase del día", () => {
  const di = (o, f, h, g = []) => { const R = r({ "cfg/perfil": PERFIL, ...o }); return notaDia(R, en(f, h), agenda(R, f, f, g), []); };
  it("dice solo lo especial", () => {
    expect(di({}, dia(1))).toMatch(/^Hoy descansas\. Mañana, /);
    expect(di({}, LUN)).toBe(null);
    expect(di({ "evento/e": { n: "Dentista", fecha: LUN, hora: "19:15" } }, LUN)).toBe("Dentista coincide con tu entreno.");
    expect(di({ ["sesion/a"]: { ...Object.values(ses("a", LUN, 30, 8))[0], marcas: ["Remo con barra"] } }, dia(1))).toBe("Ayer, marca nueva en remo con barra.");
    expect(di({ "cfg/pausa": { on: true, desde: dia(-7), hasta: dia(1) } }, dia(1))).toMatch(/vuelves/);
    expect(di({ "cfg/pausa": { on: true, desde: LUN } }, dia(1))).toBe(null);
  });
  it("las ideas son tres y cambian con el día", () => { expect(ideas({}, en(LUN))).toHaveLength(3); expect(ideas({}, en(LUN))).not.toEqual(ideas({}, en(dia(1)))); });
});

describe("lo que no sale", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("cuenta toques, no claves, y solo si lleva un rato fallando", async () => {
    vi.stubGlobal("location", { search: "" }); vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} }); vi.stubGlobal("addEventListener", () => {});
    const { sinEnviar } = await import("../src/lib/sync.js"), p = { a: { t: 50 }, b: { t: 50 }, c: { t: 60 }, menu: { t: 1 } };
    expect(sinEnviar({ falla: 1000 }, p, 1000 + 121e3)).toBe(2); expect(sinEnviar({ falla: 1000 }, p, 1000 + 60e3)).toBe(0); expect(sinEnviar({ falla: null }, p, 9e9)).toBe(0);
  });
  it("el trabajador: a los 2,5 s la copia, y la red si llega antes o si no hay copia", async () => {
    vi.useFakeTimers();
    const { readFileSync } = await import("node:fs"), h = {}, put = vi.fn(async () => {}); let hay = "copia";
    const red = { va: null }, self = { addEventListener: (n, f) => { h[n] = f; }, skipWaiting() {} };
    new Function("self", "caches", "fetch", "location", readFileSync("public/sw.js", "utf8"))(self, { open: async () => ({ put }), match: async () => hay }, () => red.va, { origin: "https://x" });
    const pide = () => { let p; h.fetch({ request: { url: "https://x/", method: "GET", mode: "navigate" }, waitUntil() {}, respondWith: (q) => { p = q; } }); return p; };
    const buena = { ok: true, status: 200, clone: () => ({ clone: () => ({ text: async () => "<html>" }) }) };
    red.va = new Promise(() => {}); let p = pide(); await vi.advanceTimersByTimeAsync(2600); expect(await p).toBe("copia");
    red.va = Promise.resolve(buena); expect(await pide()).toBe(buena); expect(put).not.toHaveBeenCalled(); // la copia solo cambia al instalarse, con todos sus trozos
    red.va = Promise.reject(new Error("sin red")); expect(await pide()).toBe("copia");
    hay = undefined; red.va = new Promise((s) => setTimeout(() => s(buena), 5000)); p = pide(); await vi.advanceTimersByTimeAsync(6000); expect(await p).toBe(buena);
    vi.useRealTimers();
  });
});
