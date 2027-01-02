import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as M from "../src/lib/motor.js";
import * as H from "../src/lib/hacer.js";
import { aplica, revisa } from "../src/lib/plan.js";
import { enPausa, inicio, pausa, reanuda } from "../src/lib/pausa.js";
import { delDia, tocan } from "../src/lib/recordatorios.js";
import { notaDia } from "../src/lib/nota-dia.js";
import { responde } from "../src/lib/responde.js";
import { atiende, escribeCasa, leeCasa } from "../src/lib/servidor-casa.js";
import { apunta, pasada } from "../src/lib/servidor-avisos.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { difDias, dow, iso, lunes, masDias } from "../src/lib/fecha.js";

const ZONA = process.env.TZ;
beforeEach(() => { process.env.TZ = "Europe/Madrid"; vi.useFakeTimers({ toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); if (ZONA === undefined) delete process.env.TZ; else process.env.TZ = ZONA; });
const HOY = "2027-03-03", el = (f, h = "12:00") => new Date(`${f}T${h}:00`), son = (f, h) => vi.setSystemTime(el(f, h)); // miércoles
let t = 10;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v: v === null ? null : JSON.parse(JSON.stringify(v)), t: ++t + 1e6 }])));
const PERFIL = { edad: 30, altura: 178, peso: 74, meta: 78, semanas: 26, actividad: 1.45, ajuste: 0 };
const dia = (f, x) => ({ ["menu/" + f]: { Desayuno: "tostadas", Comida: "pomodoro", Merienda: "bocataPavo", Cena: "merluza", ...x } });
const taper = (r, quedan, sitio = "nevera", fecha = "2027-03-01", x = {}) => ({ r, quedan, de: quedan, sitio, fecha, ...x });
const base = pon({}, { "cfg/perfil": PERFIL, ...dia(HOY, { Comida: "bolo" }) });

describe("comer y deshacer", () => {
  it("marcar dos veces la misma comida no gasta dos táperes", () => {
    son(HOY); const R = pon(base, { "tanda/a": taper("bolo", 3) }), R1 = pon(R, H.comer(R, HOY, "Comida"));
    expect(val(R1, "tanda/a").quedan).toBe(2); expect(H.comer(R1, HOY, "Comida")).toBe(null);
  });
  it("desmarcar devuelve el táper a su pila, no a la primera que encuentre", () => {
    son(HOY); const R = pon(base, { "tanda/0vieja": taper("bolo", 0, "nevera", "2026-12-01"), "tanda/b": taper("bolo", 2) }), R1 = pon(R, H.comer(R, HOY, "Comida")), R2 = pon(R1, H.descomer(R1, HOY, "Comida"));
    expect(val(R2, "tanda/b").quedan).toBe(2); expect(val(R2, "tanda/0vieja").quedan).toBe(0);
  });
  it("si no salió de ningún táper, desmarcar no inventa uno", () => {
    son(HOY); const R = pon(base, { "tanda/z": taper("bolo", 0) }), R1 = pon(R, H.comer(R, HOY, "Comida")), R2 = pon(R1, H.descomer(R1, HOY, "Comida"));
    expect(M.quedan(R2, "bolo")).toBe(0);
  });
  it("la despensa vuelve a lo que había, ni un gramo más", () => {
    son(HOY); const R = pon(base, { "despensa/pasta": { g: 30 } }), R1 = pon(R, H.comer(R, HOY, "Comida")); expect(M.despensa(R1, "pasta")).toBe(0);
    const R2 = pon(pon(R1, { ["peso/" + HOY]: { kg: 90 } }), H.descomer(R1, HOY, "Comida")); expect(M.despensa(R2, "pasta")).toBe(30); expect(M.despensa(R2, "queso")).toBe(0);
  });
  it("la cena marcada después de medianoche también sale de su táper, y de vuelta", () => {
    son(masDias(HOY, 1), "00:10"); const R = pon(base, { "tanda/c": taper("bolo", 2, "congelador"), "tanda/n": taper("bolo", 1) }), R1 = pon(R, responde(R, "comida-Comida", "hecho", HOY).cambios);
    expect([val(R1, "tanda/n").quedan, val(R1, "tanda/c").quedan]).toEqual([0, 2]);
    const R2 = pon(R1, H.descomer(R1, HOY, "Comida")); expect(M.quedan(R2, "bolo")).toBe(3);
    const N = pon(base, { "tanda/n": taper("bolo", 4, "nevera", masDias(HOY, 1)) }); expect(H.comer(N, HOY, "Comida")["tanda/n"]).toBeUndefined(); // aún no estaba cocinado
  });
  it("lo marcado con la versión anterior se sigue pudiendo desmarcar", () => {
    son(HOY); const R = pon(base, { "tanda/a": taper("bolo", 1), [`comido/${HOY}/Comida`]: { r: "bolo", m: { kcal: 1 } } }); expect(val(pon(R, H.descomer(R, HOY, "Comida")), "tanda/a").quedan).toBe(2);
  });
  it("lo comido sale con lo que fue, aunque el plato del día cambie después", () => {
    son(HOY); const R = pon(base, { [`comido/${HOY}/Comida`]: { r: "lentejas", m: { kcal: 777, p: 1, c: 1, g: 1, fib: 1 } } }), i = M.agenda(R, HOY, HOY).find((x) => x.slot === "Comida");
    expect(i.rac.m.kcal).toBe(777); expect(i.rac.r.n).toBe(M.recetas(R).lentejas.n);
  });
  it("una toma con el bote a cero no lo rellena al quitarla", () => {
    son(HOY); const R = pon(base, { "cfg/suplementos": { creatina: { on: true, stock: 0 } } }), R1 = pon(R, H.supl(R, HOY, "creatina")), R2 = pon(R1, H.supl(R1, HOY, "creatina"));
    expect(val(R2, "cfg/suplementos").creatina.stock).toBe(0);
    expect(M.compra(R, HOY).find((x) => x.id === "creatina").texto).toBe("se ha acabado"); expect(M.avisos(pon(R, { "cfg/suplementos": { creatina: { on: true, stock: 1 } } }), el(HOY)).find((a) => a.k === "sup-creatina").n).toMatch(/^Te queda 1 día de/);
  });
});

describe("táperes", () => {
  it("sacar dos veces el último no crea otro ni deja negativos", () => {
    son(HOY); const R = pon({}, { "tanda/a": taper("bolo", 1, "congelador") }), R1 = pon(R, H.descongela(R, "a"));
    expect(H.descongela(R1, "a")).toBe(null); expect(H.descongela(R1, "nada")).toBe(null); expect(M.quedan(pon(R, H.descongela(R, "a", 5)), "bolo")).toBe(1);
  });
  it("las medias raciones no se pierden ni se completan al mover, separar o juntar", () => {
    son(HOY); const suma = (R) => lista(R, "tanda/").reduce((a, x) => a + x.quedan * 2 - (x.medio ? 1 : 0), 0), R = pon({}, { "tanda/a": taper("bolo", 3, "congelador", "2027-03-01", { medio: true, nivel: 0, pos: 1 }), "tanda/b": taper("bolo", 2, "congelador", "2027-03-01", { medio: true, nivel: 1, pos: 1 }) });
    expect(suma(R)).toBe(8);
    for (const f of [() => H.separaTaper(R, "a"), () => H.juntaTaper(R, "a"), () => H.mueveTaper(R, "a", 1, { nivel: 2 }), () => H.mueveTaper(R, "a", 3, { junta: "b" }), () => H.mueveTaper(R, "a", 9, { junta: "b" }), () => H.mueveTaper(R, "a", 1, { junta: "b" }), () => H.descongela(R, "a", 3), () => H.descongela(R, "a", 1), () => H.descongela(R, "a", 1, true)]) expect(suma(pon(R, f())), f.toString()).toBe(8);
  });
});

describe("menú", () => {
  it("lo que «no volverá a salir» tampoco sale en los días ya puestos, y se puede deshacer", () => {
    son(HOY); const R = fusiona(base, M.menuQueFalta(base, HOY, 3)), f = Object.keys(R).find((k) => k.startsWith("menu/") && k.slice(5) > HOY && val(R, k).Cena === "pizza").slice(5), c = H.gusta(R, "pizza", "vetadas"), R1 = pon(R, c);
    for (let d = HOY; d < masDias(HOY, 18); d = masDias(d, 1)) expect(M.menu(R1, d).Cena).not.toBe("pizza");
    expect({ ...val(R1, "menu/" + f), Cena: 0 }).toEqual({ ...val(R, "menu/" + f), Cena: 0 });
    const Y = pon(R, { [`comido/${f}/Cena`]: { r: "pizza", m: {} } }); expect(H.gusta(Y, "pizza", "vetadas")["menu/" + f]).toBeUndefined();
  });
  it("cambiar una cena de un día aún sin menú no le pone el primer plato de la lista en el resto", () => {
    son(HOY); const f = "2027-05-12", R = pon({}, { "cfg/nutricion": { semana: { 2: { Comida: "curry", Desayuno: "tostadas" } } } });
    expect(H.cambiaPlato(R, f, "Cena", "pizza")["menu/" + f]).toMatchObject({ Cena: "pizza", Comida: "curry", Desayuno: "tostadas" });
    expect(aplica({ titulo: "x", menu: { [f]: { Cena: "pizza" } } }, R, HOY)["menu/" + f]).toMatchObject({ Cena: "pizza", Comida: "curry", Desayuno: "tostadas" });
  });
  it("un día que se quedó vacío al deshacer se vuelve a rellenar", () => {
    const f = masDias(HOY, 2), R = pon({}, { ["menu/" + f]: null }), R1 = fusiona(R, M.menuQueFalta(R, HOY, 2)); expect(val(R1, "menu/" + f)?.Cena).toBeTruthy(); expect(M.menuQueFalta(R1, HOY, 2)).toEqual({});
  });
  it("el menú fijo del plan vale aunque el plato sea de otra comida", () => {
    const R = pon({}, { "cfg/nutricion": { semana: { 0: { Cena: "lentejas" }, 1: { Comida: ["pizza", "curry"] } } } }), l = lunes(HOY), v = [0, 1].map((w) => M.generaSemana(R, masDias(l, 7 * w)));
    expect(v[0][l].Cena).toBe("lentejas"); expect([v[0][masDias(l, 1)].Comida, v[1][masDias(l, 8)].Comida].sort()).toEqual(["curry", "pizza"]);
    expect(M.generaSemana(pon(R, { "cfg/gustos": { vetadas: ["lentejas"] } }), l)[l].Cena).not.toBe("lentejas");
  });
});

describe("plan nuevo a mitad de semana", () => {
  const p = { titulo: "x", nutricion: { kcal: 2700, semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { Comida: "curry", Cena: "tortilla" }])) }, menu: { [masDias(HOY, 1)]: { Cena: "pizza" } } };
  it("lo ya comido no se toca, el resto del día y de los días con menú propio sigue el plan", () => {
    son(HOY, "16:00"); let R = fusiona(base, M.menuQueFalta(base, HOY, 3)); R = pon(R, H.comer(R, HOY, "Comida")); const ayer = val(R, "menu/" + masDias(HOY, -1)), R1 = pon(R, aplica(p, R, HOY));
    expect(M.menu(R1, HOY)).toMatchObject({ Comida: "bolo", Cena: "tortilla" }); expect(M.menu(R1, masDias(HOY, 1))).toMatchObject({ Comida: "curry", Cena: "pizza" }); expect(val(R1, "menu/" + masDias(HOY, -1))).toEqual(ayer);
  });
  it("lo que dejaría la app rota se rechaza con su motivo", () => {
    const r = { n: "A", slot: "Cena", min: 20, ing: { arroz: 80 }, pasos: ["Cuece"] }, con = (x) => revisa({ titulo: "x", recetas: { a: { ...r, ...x } } });
    expect(con({})).toEqual([]); expect(con({ min: undefined })).toHaveLength(1); expect(con({ tipo: "carne" })).toHaveLength(1); expect(con({ dia: [] }).length).toBeGreaterThan(0); expect(con({ slot: undefined, base: "tomateFrito" })).toHaveLength(1);
    expect(revisa({ titulo: "x", menu: { [HOY]: { Cena: "nada" } } })).toHaveLength(1); expect(revisa({ titulo: "x", gustos: { no: "arroz" } })).toHaveLength(1); expect(revisa({ titulo: "x", entreno: { cinta: { pasos: [null] } } })).toHaveLength(1);
  });
  it("un plato guardado sin minutos no deja horas imposibles", () => {
    son(HOY, "08:00"); const R = pon(base, { "receta/a": { n: "A", slot: "Comida", tanda: 2, ing: { arroz: 80 }, pasos: [], tipo: "carne" }, ...dia(HOY, { Comida: "a" }) });
    expect(JSON.stringify([M.agenda(R, HOY, HOY), delDia(R, el(HOY)), M.repaso(R, lunes(HOY))])).not.toMatch(/NaN|undefined/);
  });
});

describe("entreno, pausa y agenda", () => {
  it("«Hoy no puedo» no se cuelga si entrena todos los días y respeta los descansos puestos", () => {
    const R = pon({}, { "cfg/horario": { diasEntreno: [0, 1, 2, 3, 4, 5, 6] } }); expect(H.mueveEntreno(R, HOY)).toEqual({ d: masDias(HOY, 1), c: { ["toca/" + HOY]: { on: false } } });
    expect(H.mueveEntreno(pon({}, { ["toca/" + masDias(HOY, 1)]: { on: false } }), HOY).d).toBe(masDias(HOY, 3)); expect(H.mueveEntreno({}, HOY).d).toBe(masDias(HOY, 1));
  });
  it("pausar y seguir el mismo día no reinicia las semanas del arranque", () => {
    const R = pon({}, { "cfg/pausa": { on: false, inicio: "2027-03-01", hist: [] } }), P = pon(R, pausa(R, HOY)), S = pon(P, reanuda(P, HOY));
    expect(inicio(S)).toBe("2027-03-01"); expect(enPausa(S, HOY)).toBe(false); expect(inicio(pon(P, reanuda(P, masDias(HOY, 2))))).toBe(masDias(HOY, 2));
  });
  it("una fecha de vuelta: el día anterior aún parado, ese día en marcha, también al cruzar el año", () => {
    const P = pon(base, pausa(base, "2026-12-30", "2027-01-02")); expect(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"].map((f) => enPausa(P, f))).toEqual([false, true, true, true, false]);
  });
  it("cada mes el día 31 cae en el último de los meses cortos", () => {
    const x = { fecha: "2027-01-31", rep: "mes" }, n = Array.from({ length: 365 }, (_, i) => masDias("2027-01-01", i)).filter((f) => M.cae(x, f));
    expect(n).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31", "2027-06-30", "2027-07-31", "2027-08-31", "2027-09-30", "2027-10-31", "2027-11-30", "2027-12-31"]);
    expect(["2029-02-28", "2029-03-01", "2032-02-28", "2032-02-29"].map((f) => M.cae({ fecha: "2028-02-29", rep: "año" }, f))).toEqual([true, false, false, true]);
  });
  it("un evento que acaba pasada la medianoche es lo que toca ahora, y choca con el entreno", () => {
    const i = { tipo: "evento", n: "Concierto", hora: "19:30", fin: "00:30" }; expect(M.ahora([i], el(HOY, "22:00"))?.n).toBe("Concierto"); expect(M.ahora([{ ...i, fin: "20:30" }], el(HOY, "22:00"))).toBe(null);
    const R = pon({}, { "evento/c": { n: "Concierto", fecha: HOY, hora: "18:30", fin: "00:30" } }); expect(notaDia(R, el(HOY), M.agenda(R, HOY, HOY))).toMatch(/^Concierto coincide/);
  });
});

describe("avisos", () => {
  const pasadas = (f) => Array.from({ length: 72 }, (_, i) => new Date(+el(f, "06:00") + i * 15 * 60e3)); // de 6:00 a 23:45, como vercel.json
  it("quien se acuesta pasada la medianoche también recibe el de la noche, y no le sale desde por la mañana", { timeout: 30e3 }, () => {
    for (const dormir of ["23:30", "00:30", "01:45"]) { const R = pon(base, { "cfg/horario": { dormir } }); expect(pasadas(HOY).some((d) => tocan(R, d).some((x) => x.k === "noche")), dormir).toBe(true); expect(M.avisos(R, el(HOY, "09:00")).some((a) => a.k === "noche")).toBe(false); expect(M.avisos(R, el(HOY, "23:50")).some((a) => a.k === "noche")).toBe(true); }
  });
  it("quien madruga antes que el reloj recibe los buenos días en la primera pasada", () => { const R = pon(base, { "cfg/horario": { despertar: "05:00" } }); expect(pasadas(HOY).some((d) => tocan(R, d).some((x) => x.k === "manana"))).toBe(true); });

  function almacen() {
    const m = new Map(), h = (k) => (m.has(k) ? m : m.set(k, new Map())).get(k);
    return { m, get: async (k) => m.get(k) ?? null, mget: async (...k) => k.map((x) => m.get(x) ?? null), set: async (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: async (k) => +m.delete(k), expire: async () => 1, hlen: async (k) => h(k).size, hexists: async (k, f) => +h(k).has(f), hkeys: async (k) => [...h(k).keys()],
      sadd: async (k, v) => (m.has(k) ? m.get(k).add(v) : m.set(k, new Set([v])), 1), sismember: async (k, v) => +!!m.get(k)?.has(v), scard: async (k) => m.get(k)?.size || 0, hgetall: async (k) => Object.fromEntries(h(k)), hdel: async (k, ...f) => f.filter((x) => h(k).delete(x)).length, hsetnx: async (k, f, v) => (h(k).has(f) ? 0 : (h(k).set(f, v), 1)), hset: async (k, o) => { for (const [f, v] of Object.entries(o)) h(k).set(f, v); return 1; },
      eval: async (_l, [kc, kr], a) => { const c = h(kc); let rev = +m.get(kr) || 0, cambia = false; for (let i = 2; i < a.length; i += 3) { const [q] = (c.get(a[i]) || "-1|").split("|"); if (+a[i + 1] > +q) { if (!cambia) { cambia = true; rev++; } c.set(a[i], `${a[i + 1]}|${rev}|${a[i + 2]}`); } } m.set(kr, String(rev)); return [rev, ...[...c].filter(([, v]) => +v.split("|")[1] > +a[0]).flat()]; } };
  }
  async function reloj(R0) {
    const r = almacen(), { casa } = (await atiende(r, { accion: "crear" })).body, salen = [];
    await apunta(r, casa, { app: "a".repeat(32) }); await escribeCasa(r, casa, { "cfg/perfil": PERFIL, ...R0 }, {}, 1000);
    return { salen, pone: async (c) => escribeCasa(r, casa, c, await leeCasa(r, casa), Date.now()), goog: (l) => r.m.set([...r.m.keys()].find((k) => k.startsWith("casa:")).replace("casa", "goog"), JSON.stringify({ t: Date.now(), eventos: l })),
      pasa: async (d) => { vi.setSystemTime(d); for (const k of await pasada(r, casa, () => new Date(d))) salen.push([iso(d), d.getHours(), k]); } };
  }
  it("en un año con cambios de hora y Nochevieja: ninguno repetido, ninguno de madrugada, los fijos todos los días y nada del plan en pausa", { timeout: 60e3 }, async () => {
    for (const desde of ["2027-03-26", "2027-10-29", "2026-12-30"]) {
      const X = await reloj({ "cfg/pausa": { on: true, desde: masDias(desde, 3), hasta: masDias(desde, 5), cero: false, inicio: null, hist: [] } });
      for (let n = 0; n < 6; n++) for (const d of pasadas(masDias(desde, n))) if (n || iso(d) === desde) await X.pasa(d);
      const k = X.salen.map(([f, , q]) => f + q); expect(new Set(k).size).toBe(k.length); expect(X.salen.every(([, h]) => h >= 6)).toBe(true);
      for (let n = 0; n < 6; n++) { const f = masDias(desde, n), hay = X.salen.filter((x) => x[0] === f).map((x) => x[2]), P = n === 3 || n === 4; for (const q of ["manana", "comida-Comida", "comida-Cena", "noche"]) expect(hay.includes(q), `${f} ${q}`).toBe(!P); expect(hay.includes("semana"), f).toBe(!P && dow(f) === 6); }
    }
  });
  it("un evento avisado y movido de hora se vuelve a avisar; al pasar a Google, no", async () => {
    const X = await reloj({ "cfg/google": { movil: 1 }, "evento/e": { n: "Dentista", fecha: HOY, hora: "10:00" } }), n = () => X.salen.filter((x) => /evento|google/.test(x[2])).length;
    await X.pasa(el(HOY, "09:30")); expect(n()).toBe(1);
    X.goog([{ id: "g1|1", g: "g1", ini: 1, n: "Dentista", fecha: HOY, finFecha: HOY, hora: "10:00", fin: "11:00", de: "e" }]); await X.pone({ "evento/e": null });
    await X.pasa(el(HOY, "09:45")); expect(n()).toBe(1);
    X.goog([{ id: "g1|2", g: "g1", ini: 2, n: "Dentista", fecha: HOY, finFecha: HOY, hora: "18:00", fin: "19:00", de: "e" }]);
    for (const d of pasadas(HOY).filter((x) => x.getHours() >= 10)) await X.pasa(d); expect(n()).toBe(2);
  });
  it("uno mío movido de hora también", async () => {
    const X = await reloj({ "evento/e": { n: "Dentista", fecha: HOY, hora: "10:00" } }); await X.pasa(el(HOY, "09:30")); await X.pone({ "evento/e": { n: "Dentista", fecha: HOY, hora: "18:00" } });
    for (const d of pasadas(HOY).filter((x) => x.getHours() >= 10)) await X.pasa(d); expect(X.salen.filter((x) => x[2] === "eventoe").map((x) => x[1])).toEqual([9, 17]);
  });
});

it("los días no se saltan ni se repiten en tres años, con sus cambios de hora", () => {
  for (let f = "2026-12-01", n = 0; n < 1100; n++) { const g = masDias(f, 1); expect(difDias(f, g)).toBe(1); expect(dow(g)).toBe((dow(f) + 1) % 7); expect(masDias(g, -1)).toBe(f); expect(iso(el(f, "00:00"))).toBe(f); f = g; }
});

it("sesenta días al azar cruzando el año: los táperes cuadran y nada sale con NaN", { timeout: 30e3 }, () => {
  let s = 7, R = pon({}, { "cfg/perfil": PERFIL }), debe = 0; const az = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, hay = () => lista(R, "tanda/").reduce((a, x) => a + x.quedan, 0);
  for (let n = 0, f = "2026-12-10"; n < 60; n++, f = masDias(f, 1)) {
    son(f, "20:00"); R = fusiona(R, M.menuQueFalta(R, f, 3));
    for (const c of M.porCocinar(R, f).filter((x) => x.dia === f)) { R = pon(R, H.cocinar(R, c.r, c.base ? 0 : 1, c.base ? c.raciones : c.raciones - 1)); if (!c.base) debe += c.raciones; }
    for (const x of M.compra(R, f)) if (az() < 0.7) R = pon(R, H.comprado(R, x));
    for (const slot of ["Desayuno", "Comida", "Merienda", "Cena"]) if (az() < 0.85) {
      const antes = hay(), c = H.comer(R, f, slot); R = pon(R, c); debe -= antes - hay();
      if (az() < 0.3) { R = pon(R, H.descomer(R, f, slot)); debe += antes - debe; expect(hay()).toBe(antes); }
    }
    for (const i of M.agenda(R, f, f)) if (i.tipo === "descongelar") R = pon(R, H.descongela(R, i.tanda, 1, i.media));
    expect(hay()).toBe(debe); expect(lista(R, "tanda/").every((x) => x.quedan >= 0)).toBe(true);
    if (n % 5 === 0) expect(JSON.stringify([M.agenda(R, f, f), M.avisos(R, new Date()), delDia(R, new Date())]).match(/NaN|undefined/)).toBe(null);
  }
});
