// Los asistentes: herramientas con argumentos raros, conector, topes de gasto, conversación cortada y memoria.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { aplicaOrden, atajo, usa } from "../src/lib/claude-casa.js";
import { conversa, gasto, ordena } from "../src/lib/servidor-claude.js";
import { haz } from "../src/lib/servidor-mcp.js";
import { atiende, casaDe, escribeCasa, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { hechos } from "../src/lib/hecho.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { eventos } from "../src/lib/motor.js";
import { iso, masDias } from "../src/lib/fecha.js";
import { ALIMENTOS } from "../src/data/alimentos.js";

process.env.TZ = "Europe/Madrid";
const HOY = "2027-01-02", ctx = { hoy: HOY, google: [] };
let t = 1000;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: ++t }])));
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
// Un Redis de mentira que tarda un poco: así se ve lo que se pisa.
function almacen(ms = 0) {
  const m = new Map(), h = (k) => (m.has(k) ? m : m.set(k, new Map())).get(k), num = (k, n) => { const v = (+m.get(k) || 0) + n; m.set(k, String(v)); return String(v); };
  const r = { get: (k) => m.get(k) ?? null, mget: (...k) => k.map((x) => m.get(x) ?? null), set: (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: (k) => +m.delete(k), expire: () => 1, incrbyfloat: num, hincrbyfloat: (k, f, n) => h(k).set(f, n) && n, hincrby: () => 1,
    sadd: (k, v) => (m.has(k) ? m.get(k).add(v) : m.set(k, new Set([v])), 1), sismember: (k, v) => +!!m.get(k)?.has(v), scard: (k) => m.get(k)?.size || 0, smembers: (k) => [...(m.get(k) || [])], hgetall: (k) => (m.has(k) ? Object.fromEntries(h(k)) : null), hset: (k, o) => { for (const [f, v] of Object.entries(o)) h(k).set(f, v); return 1; }, hkeys: (k) => [...h(k).keys()], hlen: (k) => (m.has(k) ? h(k).size : 0), hexists: () => 0, hdel: () => 0,
    eval: (_l, [kc, kr], a) => { const c = h(kc); let rev = +m.get(kr) || 0, cambia = false; for (let i = 2; i < a.length; i += 3) { const [x] = (c.get(a[i]) || "-1|").split("|"); if (+a[i + 1] > +x) { if (!cambia) { cambia = true; rev++; } c.set(a[i], `${a[i + 1]}|${rev}|${a[i + 2]}`); } } m.set(kr, String(rev)); return [rev, ...[...c].filter(([, v]) => +v.split("|")[1] > +a[0]).flat()]; } };
  return Object.assign(Object.fromEntries(Object.entries(r).map(([k, f]) => [k, async (...a) => { if (ms) await espera(ms); return f(...a); }])), { m });
}

describe("herramientas con argumentos raros", () => {
  it("un día que no existe no guarda nada", () => {
    for (const f of ["2027-02-30", "2027-13-01", "2026-02-29", "2027-00-10"]) for (const [n, x] of [["diario", { texto: "a" }], ["mueve_entreno", {}], ["agenda", { accion: "crea", tipo: "tarea", n: "x" }], ["cinta_hecha", { min: 20, entera: true }]]) { const r = usa(n, { fecha: f, ...x }, {}, ctx); expect(r.error, f + n).toBe(true); expect(r.texto).toMatch(/no existe/); }
    expect(usa("diario", { fecha: "2024-02-29", texto: "a" }, {}, ctx).cambios).toBeTruthy();
  });
  it("números como texto, negativos, nombres desconocidos y huecos no cambian nada", () => {
    for (const [n, x] of [["apunta_comida", { fecha: HOY, nombre: "A", kcal: "300", p: 1, c: 1, g: 1 }], ["apunta_comida", { fecha: HOY, nombre: "A", kcal: -3, p: 1, c: 1, g: 1 }], ["apunta_comida", { fecha: HOY, nombre: " ", kcal: 3, p: 1, c: 1, g: 1 }], ["compra", {}], ["compra", { anade: [] }], ["compra", { anade: ["", " "] }], ["compra", { quita: ["a:arroz"] }], ["tapers", { accion: "mete", plato: "constructor", raciones: 1, sitio: "nevera" }], ["agenda", { accion: "cambia", id: "x", n: "y" }], ["recuerda", { texto: " " }], ["peticion", { n: "", detalle: "", tipo: "idea" }], ["diario", { fecha: HOY, texto: "" }], ["diario", null], ["entreno_hecho", { fecha: HOY, sesion: "Entreno libre", min: 20, ejercicios: [] }]]) { const r = usa(n, x, {}, ctx); expect(r.error, n + JSON.stringify(x)).toBe(true); expect(r.cambios).toBeUndefined(); }
  });
  it("un campo en blanco no borra lo que ya contó del día", () => {
    const R = pon({}, { ["diario/" + HOY]: { comida: "Bien", sueno: 7 } });
    expect(usa("diario", { fecha: HOY, comida: "", molestias: "Codo" }, R, ctx).cambios["diario/" + HOY]).toEqual({ comida: "Bien", sueno: 7, molestias: "Codo" });
  });
  it("comprar dos veces la misma clave cuenta un envase", () => {
    const k = usa("mira", { que: "compra" }, {}, ctx).texto.match(/\[(a:\w+)\]/)[1], g = (c) => Object.values(usa("compra", { comprado: c }, {}, ctx).cambios)[0].g;
    expect(g([k, k])).toBe(g([k]));
  });
  it("mover una cita a mano le deja su duración, también pasada la medianoche", () => {
    const R = pon({}, { "evento/a": { n: "Dentista", fecha: HOY, hora: "10:00", fin: "11:30" }, "evento/b": { n: "Cena", fecha: HOY, hora: "22:30", fin: "00:30" } }), m = (x) => Object.values(usa("agenda", { accion: "cambia", ...x }, R, ctx).cambios)[0];
    expect(m({ id: "a", hora: "18:00" }).fin).toBe("19:30"); expect(m({ id: "b", hora: "21:00" }).fin).toBe("23:00"); expect(m({ id: "a", hora: "18:00", fin: "18:10" }).fin).toBe("18:10");
  });
  it("dos cambios seguidos en la misma cita de Google se suman", () => {
    const google = [{ id: "e1", g: "g1", cal: "c", ini: 5, n: "Cita", fecha: HOY, finFecha: HOY, hora: "17:00", fin: "17:45" }], c = { hoy: HOY, google };
    let R = pon({}, usa("agenda", { accion: "cambia", id: "ge1", n: "Dentista" }, {}, c).cambios); R = pon(R, usa("agenda", { accion: "cambia", id: "ge1", hora: "18:00" }, R, c).cambios);
    expect(eventos(R, HOY, google)[0]).toMatchObject({ n: "Dentista", hora: "18:00", fin: "18:45" });
    expect(Object.values(R).at(-1).v.ini).toBe(5);
    expect(usa("agenda", { accion: "cambia", id: "ge1", rep: "semana" }, {}, c).error).toBe(true);
  });
  it("marca lo de ayer y las tareas que tocan", () => {
    const R = pon({}, { "cfg/suplementos": { creatina: { on: true, stock: 10 } }, "tarea/a": { n: "Banco", fecha: "2026-12-30", hechas: { "2026-12-31": 1 } }, "tarea/b": { n: "Basura", fecha: "2026-12-28", rep: "semana" } });
    expect(usa("marca", { que: "suplemento", fecha: "2027-01-01", id: "creatina", hecho: true }, R, ctx).cambios["cfg/suplementos"].creatina.stock).toBe(9);
    expect(usa("marca", { que: "suplemento", fecha: "2027-01-03", id: "creatina", hecho: true }, R, ctx).error).toBe(true);
    expect(usa("marca", { que: "tarea", fecha: HOY, id: "a", hecho: false }, R, ctx).cambios["tarea/a"].hechas).toEqual({});
    expect(usa("marca", { que: "tarea", fecha: HOY, id: "b", hecho: true }, R, ctx).error).toBe(true);
  });
  it("entrenar todos los días no cuelga el servidor, y lo ya hecho no se mueve", () => {
    expect(usa("mueve_entreno", { fecha: HOY }, pon({}, { "cfg/horario": { diasEntreno: [0, 1, 2, 3, 4, 5, 6] } }), ctx).error).toBe(true);
    expect(usa("mueve_entreno", { fecha: HOY }, pon({}, { "toca/2027-01-02": { on: true }, "sesion/a": { nombre: "x", fecha: HOY, ejercicios: [] } }), ctx).error).toBe(true);
  });
  it("dos marcas que empiezan igual no se pisan, y sin fibra leída se queda la de antes", () => {
    const e = (n, kcal) => ({ n, kcal, p: 8, c: 4, g: 0 }), A = usa("etiqueta", e("Queso fresco batido desnatado Uno", 48), {}, ctx).cambios, R = pon({}, A), B = usa("etiqueta", e("Queso fresco batido desnatado Dos", 50), R, ctx).cambios;
    expect(Object.keys(B)[0]).not.toBe(Object.keys(A)[0]); expect(Object.keys(usa("etiqueta", e("Queso fresco batido desnatado Uno", 50), pon(R, B), ctx).cambios)).toEqual(Object.keys(A));
    expect(usa("etiqueta", { id: "pan", n: "Pan X", kcal: 250, p: 12, c: 42, g: 3 }, {}, ctx).cambios["alimento/pan"].fib).toBe(ALIMENTOS.pan.fib);
  });
  it("de madrugada «ya he cenado» no marca la cena del día nuevo", () => {
    expect(atajo("ya he cenado", {}, new Date(2027, 0, 2, 0, 20))).toBeNull(); expect(atajo("ya he cenado", {}, new Date(2027, 0, 2, 21, 20)).cambios).toBeTruthy();
  });
  it("un plan que no vale se rechaza con el motivo", () => {
    const p = (x) => usa("plan", { plan: { titulo: "x", ...x } }, {}, ctx);
    for (const x of [{ gustos: { no: "pan" } }, { gustos: { fav: "pizza" } }, { gustos: { vetadas: 3 } }, { nutricion: { metas: [null] } }, { entreno: { cinta: { pasos: [null] } } }, { suplementos: { creatina: null } }, { menu: { "2027-02-30": { Comida: "lentejas" } } }, { menu: { "2027-01-05": { Comida: "noexiste" } } }, { horario: { diasEntreno: [0, 0.5] } }, { entreno: { fase: "nada" } }, { recetas: { x: { n: "X", slot: "Comida", min: 20, ing: { arroz: 100 }, pasos: [], tipo: "carne" } } }]) { const r = p(x); expect(r.error, JSON.stringify(x)).toBe(true); expect(r.texto, JSON.stringify(x)).toMatch(/^No se ha guardado\. Corrige: .{15}/); }
    expect(p({ recetas: { x: { n: "X", slot: "Comida", min: 20, ing: { arroz: 100 }, pasos: [] } }, menu: { "2027-01-05": { Comida: "x" } }, gustos: { fav: ["x"] }, suplementos: { creatina: { on: true } } }).cambios["receta/x"]).toBeTruthy();
  });
});

describe("memoria", () => {
  const n = (x) => ({ fecha: HOY, de: "todos", ...x });
  it("al ordenarla no se vacían ni se borran de golpe los recuerdos", () => {
    const R = pon({}, Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["memoria/m" + i, n({ t: "nota " + i })]))), o = (x) => aplicaOrden(R, { resumen: "r", anade: [], cambia: [], borra: [], ...x }, { hoy: HOY, hasta: 1 });
    expect(Object.keys(o({ borra: Array.from({ length: 12 }, (_, i) => "m" + i) }))).toEqual(["hilo/resumen"]);
    expect(o({ cambia: [{ id: "m1", t: "  " }] })).not.toHaveProperty(["memoria/m1"]);
    expect(o({ borra: ["m1"] })["memoria/m1"]).toBeNull();
  });
  it("corregir lo tuyo lo deja tuyo, y lo de un asesor no ocupa su sitio", () => {
    const R = pon({}, { "memoria/a": n({ t: "a", mio: true }), "memoria/asesor-todos-0": n({ t: "b", fijo: true }) });
    expect(usa("recuerda", { texto: "nuevo", olvida: "a" }, R, ctx).cambios["memoria/a"].mio).toBe(true);
    const c = usa("recuerda", { texto: "nuevo", olvida: "asesor-todos-0" }, R, ctx).cambios; expect(c["memoria/asesor-todos-0"]).toBeNull(); expect(Object.keys(c).length).toBe(2);
    expect(usa("recuerda", { texto: "x".repeat(400) }, R, ctx).error).toBe(true);
  });
  it("dos aparatos a la vez la ordenan una vez", async () => {
    let n = 0; const redis = almacen(1), cliente = { messages: { create: async () => { n++; await espera(10); return { usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: "tool_use", content: [{ type: "tool_use", input: { resumen: "r", anade: [{ t: "vive solo", de: "todos" }], cambia: [], borra: [] } }] }; } } };
    const b = { hasta: 50, mensajes: [{ de: "yo", t: "vivo solo" }] }, l = await Promise.all([1, 2].map(() => ordena({ redis, R: {}, b, cliente })));
    expect(n).toBe(1); expect(l.filter((x) => x.c).length).toBe(1); expect((await ordena({ redis: almacen(), R: pon({}, { "hilo/resumen": { t: "r", hasta: 50 } }), b, cliente })).c).toBeNull();
  });
});

describe("topes de gasto", () => {
  const d = new Date(2027, 0, 2, 12), b = { con: "dia", mensajes: [{ de: "yo", t: "hola" }] };
  const cliente = (f, cont = { n: 0 }) => ({ cont, beta: { messages: { stream(q, { signal } = {}) { cont.n++; return { on() {}, currentMessage: { usage: { input_tokens: 1e4, output_tokens: 1 }, content: [] }, finalMessage: () => f(q, signal) }; } } } });
  const bien = async (q) => { await espera(15); return { model: q.model, usage: { output_tokens: 1000 }, stop_reason: "end_turn", content: [] }; };
  const va = async (redis, c, x = {}) => { const m = []; await conversa({ redis, R: {}, b, manda: (y) => m.push(y), cliente: c, ahora: () => d, ...x }).catch((e) => m.push({ rota: e })); return m.at(-1); };
  it("muchas a la vez no pasan juntas el tope", async () => {
    const redis = almacen(1), c = cliente(bien); await redis.set("gasto:2027-01-02", "1.95");
    const l = await Promise.all(Array.from({ length: 8 }, () => va(redis, c)));
    expect(c.cont.n).toBeLessThanOrEqual(1); expect(l.filter((x) => x.e === "claude-ocupado").length).toBeGreaterThanOrEqual(7);
    expect(await va(redis, c)).toMatchObject({ fin: 1 }); // y al acabar no se queda bloqueado
    await redis.set("gasto:2027-01-02", "2"); expect(await va(redis, c)).toEqual({ e: "tope-dia" });
    await redis.set("gasto:2027-01", "12"); expect(await va(redis, c)).toEqual({ e: "tope-mes" });
  });
  it("lo cortado también cuenta, y un fallo devuelve lo apartado", async () => {
    const redis = almacen(), ab = new AbortController(), c = cliente(async () => { ab.abort(); throw new Anthropic.APIUserAbortError(); });
    expect((await va(redis, c, { senal: ab.signal })).rota).toBeTruthy(); expect((await gasto(redis, d)).dia).toBeCloseTo(0.02, 3); expect(Math.abs(+redis.m.get("gasto:va"))).toBeLessThan(1e-9);
    await va(redis, c, { senal: ab.signal }); expect(c.cont.n).toBe(1); // ya no hay nadie: ni se llama
  });
});

describe("conector", () => {
  let r, id, casa; const lee = () => leeCasa(r, casa);
  beforeAll(async () => { r = almacen(2); id = huellaDe((await atiende(r, { accion: "crear" })).body.casa); casa = casaDe(id); });
  const hoy = iso(new Date());
  it("varias cosas pedidas a la vez se guardan todas", async () => {
    await Promise.all([["animo", 4], ["sueno", 7], ["texto", "Bien"], ["molestias", "Codo"]].map(([k, v]) => haz(r, id, "diario", { fecha: hoy, [k]: v })));
    expect(val(await lee(), "diario/" + hoy)).toEqual({ animo: 4, sueno: 7, texto: "Bien", molestias: "Codo" }); expect([...r.m.keys()].some((k) => k.startsWith("mcp-turno"))).toBe(false);
  });
  it("lo que la app apunta mientras Google contesta no se pisa", async () => {
    await escribeCasa(r, casa, { "cfg/google": { url: "https://script.google.com/macros/s/x/exec", clave: "k" } }, await lee());
    vi.stubGlobal("fetch", async () => { await escribeCasa(r, casa, { ["diario/" + hoy]: { animo: 1, comida: "Desde la app" } }, await lee(), Date.now() + 50); return Response.json({ eventos: [] }); });
    await haz(r, id, "diario", { fecha: hoy, sueno: 8 }); vi.unstubAllGlobals();
    expect(val(await lee(), "diario/" + hoy)).toEqual({ animo: 1, comida: "Desde la app", sueno: 8 });
    await escribeCasa(r, casa, { "cfg/google": null }, await lee());
  });
  it("deshacer a medias lo dice", async () => {
    await escribeCasa(r, casa, { "cfg/suplementos": { creatina: { on: true, stock: 10 } } }, await lee());
    await haz(r, id, "marca", { que: "suplemento", fecha: hoy, id: "creatina", hecho: true }); const h = hechos(await lee()).find((x) => `supl/${hoy}/creatina` in (x.antes || {}));
    await escribeCasa(r, casa, { "cfg/suplementos": { creatina: { on: true, stock: 60 } } }, await lee(), Date.now() + 5);
    expect((await haz(r, id, "deshaz", { id: h.id })).texto).toMatch(/menos una parte/); const R = await lee(); expect(val(R, `supl/${hoy}/creatina`)).toBeUndefined(); expect(val(R, "cfg/suplementos").creatina.stock).toBe(60);
  });
  it("un plan roto se explica, y repetirlo no deja dos", async () => {
    const x = await haz(r, id, "plan", { plan: { titulo: "x", gustos: { no: "pan" } } }); expect(x.error).toBe(true); expect(x.texto).toMatch(/Corrige/);
    for (const kcal of [2800, 2900]) await haz(r, id, "plan", { plan: { titulo: "k" + kcal, nutricion: { kcal } } });
    await haz(r, id, "plan", { plan: { titulo: "otro", de: "entrenador", horario: { entreno: "18:00" } } });
    expect(lista(await lee(), "propuesta/").map((y) => y.plan.titulo).sort()).toEqual(["k2900", "otro"]);
  });
});

describe("la conversación en el móvil", () => {
  let C, S, pide, envia;
  const linea = (...l) => new Response(l.map((x) => JSON.stringify(x) + "\n").join(""));
  beforeEach(async () => {
    vi.resetModules(); const g = {};
    vi.stubGlobal("location", { search: "" }); vi.stubGlobal("localStorage", { getItem: (k) => g[k] ?? null, setItem: (k, v) => { g[k] = v; } }); vi.stubGlobal("addEventListener", () => {}); vi.stubGlobal("document", { visibilityState: "visible" });
    pide = []; envia = async () => linea({ t: "Vale." }, { fin: 1 }); const nube = {}; let rev = 0;
    vi.stubGlobal("fetch", async (u, o) => { const b = JSON.parse(o.body); if (u === "/api/casa") { Object.assign(nube, b.cambios); return Response.json({ rev: ++rev, cambios: {} }); } pide.push({ ...b, nube: { ...nube } }); return envia(b, o); });
    S = await import("../src/lib/store.js"); C = await import("../src/lib/charla.js"); S.ponLocal({ casa: "f".repeat(32) });
  });
  // El guardado del módulo viejo tarda 120 ms: si llega en la prueba siguiente, le mete sus mensajes como si fuera otra pestaña.
  afterEach(async () => { vi.useRealTimers(); await new Promise((f) => setTimeout(f, 150)); vi.unstubAllGlobals(); });
  const ult = () => C.mensajes(S.estado()).at(-1);
  it("una respuesta vacía no dice «Hecho», y dos toques mandan una", async () => {
    envia = async () => linea({ con: "dia" }, { fin: 1 });
    const [, b] = await Promise.all([C.habla("qué opinas de esto"), C.habla("qué opinas de esto")]);
    expect(b).toBeNull(); expect(pide.length).toBe(1); expect(C.mensajes(S.estado()).length).toBe(1); expect(ult().de).toBe("yo");
  });
  it("probar otra vez repite aquella pregunta aunque haya algo detrás", async () => {
    envia = async () => { throw new TypeError("sin red"); }; await C.habla("qué opinas de esto");
    await C.habla("peso 74"); expect(ult().de).toBe("claude");
    envia = async () => linea({ t: "Bien." }, { fin: 1 }); await C.reintenta();
    expect(pide.at(-1).mensajes.at(-1)).toMatchObject({ de: "yo", t: "qué opinas de esto" }); expect(ult().t).toBe("Bien.");
  });
  it("un texto enorme no deja la casa sin guardar", async () => {
    await C.habla("a".repeat(40000)); expect(Object.values(S.estado()).every((x) => JSON.stringify(x.v).length < 30000)).toBe(true);
  });
  it("deshacer una respuesta no se lleva lo cambiado después", async () => {
    S.escribe({ "menu/x": { Comida: "a", Cena: "a" }, "peso/x": null });
    envia = async () => linea({ c: { "menu/x": { Comida: "b", Cena: "a" }, "extra/2027-01-02/e": { n: "Tapa", kcal: 200 }, "peso/x": { kg: 70 } }, dicho: "x" }, { fin: 1 });
    await C.habla("cambia la comida de hoy"); const id = ult().id;
    S.escribe({ "menu/x": { Comida: "b", Cena: "c" } }); S.escribe({ "extra/2027-01-02/e": { n: "Tapa", kcal: 300 } });
    expect(C.deshazRespuesta(id)).toBe(true); const R = S.estado();
    expect(val(R, "menu/x")).toEqual({ Comida: "b", Cena: "c" }); expect(val(R, "extra/2027-01-02/e")).toBeUndefined(); expect(val(R, "peso/x")).toBeUndefined();
  });
  it("si el servidor se calla a medias, lo hecho se queda y se avisa", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    envia = async (_b, { signal }) => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(JSON.stringify({ c: { "tarea/a": { n: "Pan" } }, dicho: "Pan" }) + "\n")); signal.addEventListener("abort", () => c.error(new DOMException("x", "AbortError"))); } }));
    const p = C.habla("mira si me cuadra el pan de mañana"); await vi.advanceTimersByTimeAsync(60e3); await p;
    expect(ult().hecho).toEqual(["Pan"]); expect(ult().t).toMatch(/cortado/);
  });
  it("al ordenar la memoria gana lo que tocas mientras tanto, y no se salta mensajes", async () => {
    const m0 = Date.now() - 40 * 60e3; S.escribe({ "memoria/a": { t: "viejo", fecha: HOY }, ...Object.fromEntries(Array.from({ length: 50 }, (_, i) => ["charla/c" + i, { de: i % 2 ? "claude" : "yo", t: "m" + i, m: m0 + i, fecha: HOY }])) });
    envia = async (b) => { S.escribe({ "memoria/a": { t: "mío", fecha: HOY, mio: true } }); return Response.json({ c: { "hilo/resumen": { t: "r", hasta: b.hasta }, "memoria/a": null } }); };
    await C.ordenaMemoria(); expect(val(S.estado(), "memoria/a").t).toBe("mío"); expect(pide[0].mensajes[0].t).toBe("m0"); expect(pide[0].hasta).toBe(m0 + 39);
    await C.ordenaMemoria(); expect(pide[1].mensajes.length).toBe(10); expect(pide[1].hasta).toBe(m0 + 49);
  });
});
