// Caza de fallos: calendario, permiso de Claude y Spotify.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { atiende, escribeCasa, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { dejaMovil, eventosDe, pendientesGoogle, pideMovil } from "../src/lib/servidor-google.js";
import { guion } from "../src/lib/guion-google.js";
import * as P from "../src/lib/servidor-permiso.js";
import { musica, olvida, vuelta } from "../src/lib/servidor-spotify.js";
import { val } from "../src/lib/registros.js";
import { iso, masDias } from "../src/lib/fecha.js";

function almacen() {
  const m = new Map(), h = (k) => (m.has(k) ? m : m.set(k, new Map())).get(k);
  return { m, get: async (k) => m.get(k) ?? null, mget: async (...k) => k.map((x) => m.get(x) ?? null), set: async (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: async (k) => +m.delete(k), expire: async () => 1,
    sadd: async (k, v) => (m.has(k) ? m.get(k).add(v) : m.set(k, new Set([v])), 1), sismember: async (k, v) => +!!m.get(k)?.has(v), scard: async (k) => m.get(k)?.size || 0,
    eval: async (_l, [kc, kr], a) => { const c = h(kc); let rev = +m.get(kr) || 0, cambia = false; for (let i = 2; i < a.length; i += 3) { const [t] = (c.get(a[i]) || "-1|").split("|"); if (+a[i + 1] > +t) { if (!cambia) { cambia = true; rev++; } c.set(a[i], `${a[i + 1]}|${rev}|${a[i + 2]}`); } } m.set(kr, String(rev)); return [rev, ...[...c].filter(([, v]) => +v.split("|")[1] > +a[0]).flat()]; } };
}
let r, casa, id;
const hoy = iso(new Date()), lee = () => leeCasa(r, casa), pon = async (c, t) => escribeCasa(r, casa, c, await lee(), t), hace = (s) => Date.now() - s * 1000;
beforeEach(async () => { r = almacen(); casa = (await atiende(r, { accion: "crear" })).body.casa; id = huellaDe(casa); });
afterEach(() => { vi.unstubAllGlobals(); olvida(id); });

describe("calendario por el móvil", () => {
  const ev = (x) => ({ id: "5|1", g: "5", cal: "1", ini: 1, n: "Cena", fecha: hoy, finFecha: hoy, hora: "21:00", fin: "23:00", ...x });
  const pide = async (quien = "uno", espera = 7000) => pideMovil(await lee(), { redis: r, casa, quien, espera }), deja = async (hechos, eventos, quien = "uno") => dejaMovil(r, casa, await lee(), { hechos, eventos }, quien);
  const cambios = async () => { const R = await lee(); return pendientesGoogle(R).filter((k) => k.startsWith("gcambio/")).map((k) => R[k].v); };
  beforeEach(() => pon({ "cfg/google": { movil: 1 } }, hace(900)));

  it("nada sale hacia Google mientras se puede pulsar Deshacer", async () => {
    await pon({ "evento/a": { n: "Cena", fecha: hoy } });
    expect((await pide()).cosas).toEqual([]);
    await pon({ "evento/b": { n: "Dentista", fecha: hoy } }, hace(8));
    expect((await pide()).cosas.map((x) => x.k)).toEqual(["evento/b"]);
  });
  it("si borras un evento entre que el móvil lo recoge y lo deja, también se borra en Google", async () => {
    await pon({ "evento/a": { n: "Cena", fecha: hoy } }, hace(60));
    const p = await pide(); await pon({ "evento/a": null });
    await deja(p.cosas, [ev({ de: "a" })]);
    expect(await cambios()).toMatchObject([{ g: "5", ini: 1, borrar: true }]);
  });
  it("y si lo deshaces cuando ya estaba en Google, también; uno normal se queda", async () => {
    await pon({ "evento/a": { n: "Cena", fecha: hoy }, "evento/b": { n: "Cine", fecha: hoy } }, hace(60));
    const p = await pide(); await deja(p.cosas, [ev({ de: "a" }), ev({ id: "6|2", g: "6", ini: 2, de: "b" })]);
    await pide(); expect(await cambios()).toEqual([]);
    await pon({ "evento/a": null }); await pide();
    expect(await cambios()).toMatchObject([{ g: "5", borrar: true }]);
  });
  it("de dos cambios seguidos al mismo evento vale el último, y los dos dejan de estar pendientes", async () => {
    await deja([], [ev()]);
    await pon({ "gcambio/a": { g: "5", ini: 1, n: "Cena", fecha: hoy, hora: "18:00" } }, hace(60)); await pon({ "gcambio/b": { g: "5", ini: 1, n: "Cena", fecha: hoy, hora: "19:00" } }, hace(50));
    const p = await pide(); expect(p.cosas).toMatchObject([{ k: "gcambio/b", hora: "19:00" }]);
    await deja(p.cosas, [ev({ id: "5|3", ini: 3, hora: "19:00" })]); expect(await cambios()).toEqual([]);
    // Otra pantalla aún enseña la hora de antes
    await pon({ "gcambio/c": { g: "5", ini: 1, n: "Cena", fecha: hoy, hora: "20:00" } }, hace(40));
    expect((await pide()).cosas).toMatchObject([{ k: "gcambio/c", ini: 3, hora: "20:00" }]);
  });
  it("con dos móviles solo uno hace de puente, y el que lo coge no usa los números del otro", async () => {
    await deja([], [ev()], "uno"); await pide("uno");
    await pon({ "evento/a": { n: "Cena", fecha: hoy } }, hace(60));
    const nada = await pide("dos"); expect(nada.cosas).toEqual([]); expect(nada.hasta).toBe(nada.desde);
    await deja([], [], "dos"); expect(await eventosDe(r, casa, await lee())).toHaveLength(1);
    await pon({ "gcambio/a": { g: "5", ini: 1, todos: true, borrar: true } }, hace(50));
    await pon({ "cfg/google": { movil: 2 } }); // lo conectas en el otro
    expect((await pide("dos")).cosas.map((x) => x.k)).toEqual(["evento/a"]);
    expect(await eventosDe(r, casa, await lee())).toHaveLength(1); // mientras llega su lista, se sigue viendo la otra
    await pon({ "gcambio/z": { g: "5", ini: 1, todos: true, borrar: true } }, hace(20)); expect((await pide("dos")).cosas.map((x) => x.k)).toEqual(["evento/a"]);
    await deja([], [ev({ id: "5|9", ini: 9, n: "Cumple" })], "dos");
    await pon({ "gcambio/b": { g: "5", ini: 1, todos: true, borrar: true } }, hace(10)); // de una pantalla con la lista vieja
    expect((await pide("dos")).cosas.map((x) => x.k)).toEqual(["evento/a"]);
    expect((await pide("uno")).cosas).toEqual([]);
    await pon({ "gcambio/c": { g: "5", ini: 9, n: "Cumple de Ana", todos: true } }, hace(9)); expect((await pide("dos")).cosas.map((x) => x.k)).toContain("gcambio/c");
    const p = JSON.parse(r.m.get("goog-movil:" + id)); r.m.set("goog-movil:" + id, JSON.stringify({ ...p, t: Date.now() - 25 * 36e5 })); // un día sin aparecer
    expect((await pide("uno")).cosas.map((x) => x.k)).toEqual(["evento/a"]);
  });
  it("lo apuntado para dentro de meses no desaparece de Hoy al llegar a Google", async () => {
    const f = masDias(hoy, 200), g = masDias(hoy, 207); await pon({ "evento/a": { n: "Boda", fecha: f } }, hace(60));
    const p = await pide(); expect(p.hasta > f).toBe(true);
    await deja(p.cosas, [ev({ g: "7", serie: true }), ev({ de: "a", fecha: f, finFecha: f }), ev({ g: "7", serie: true, fecha: g, finFecha: g })]);
    expect((await eventosDe(r, casa, await lee())).map((e) => e.g)).toEqual(["7", "5"]); // de los que se repiten, solo lo cercano
  });
});

describe("calendario por el guion", () => {
  const cfg = { url: "https://script.google.com/macros/s/x/exec", clave: "c" };
  beforeEach(() => pon({ "cfg/google": cfg }, hace(900)));
  it("si Google falla con algo pendiente, no se insiste en cada pregunta", async () => {
    let n = 0; vi.stubGlobal("fetch", async () => { n++; throw new Error("x"); });
    await pon({ "evento/a": { n: "Cena", fecha: hoy } }, hace(60));
    for (let i = 0; i < 4; i++) await eventosDe(r, casa, await lee());
    expect(n).toBe(1); expect(val(await lee(), "evento/a")).toBeTruthy();
    await expect(eventosDe(r, casa, await lee(), { forzar: true })).rejects.toMatchObject({ codigo: "google-no-responde" }); expect(n).toBe(2);
  });
  it("lo que Google no admite se queda pendiente sin preguntar sin parar", async () => {
    let n = 0; vi.stubGlobal("fetch", async (_u, o) => { n++; return Response.json(JSON.parse(o.body).que === "lee" ? { eventos: [] } : { hechos: [] }); });
    await pon({ "evento/a": { n: "Cena", fecha: hoy } }, hace(60));
    for (let i = 0; i < 4; i++) await eventosDe(r, casa, await lee());
    expect(n).toBe(2);
  });
  it("lo que cambia Claude desde su cuenta sale ya; lo tuyo espera al Deshacer", async () => {
    const van = []; vi.stubGlobal("fetch", async (_u, o) => { const b = JSON.parse(o.body); if (b.que === "lee") return Response.json({ eventos: [] }); van.push(...b.cosas.map((x) => x.k)); return Response.json({ hechos: [] }); });
    await pon({ "evento/a": { n: "Mía", fecha: hoy } }); await pon({ "evento/b": { n: "De Claude", fecha: hoy }, "hecho/b": { dicho: "x" } }, Date.now() + 50);
    await eventosDe(r, casa, await lee()); expect(van).toEqual(["evento/b"]);
  });
  it("si cambias un evento que ya estaba en Google, el guion lo cambia en vez de dejarlo igual o repetirlo", () => {
    const l = [], DIA = 864e5, hazEv = (n, a, z) => { const e = { n, a, z, tag: {}, getTag: (k) => e.tag[k], setTag: (k, v) => { e.tag[k] = v; }, isRecurringEvent: () => false, deleteEvent: () => l.splice(l.indexOf(e), 1) }; l.push(e); return e; };
    const cal = { getEvents: (a, z) => l.filter((e) => e.z > a && e.a < z), createEvent: hazEv, createAllDayEvent: (n, a) => hazEv(n, a, new Date(+a + DIA)) };
    const doPost = new Function("CalendarApp", "Utilities", "Session", "LockService", "ContentService", "console", guion("c") + "; return doPost;")({ getDefaultCalendar: () => cal }, { parseDate: (s) => new Date(s.replace(" ", "T") + ":00") }, { getScriptTimeZone: () => "x" }, { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, { createTextOutput: (t) => ({ setMimeType: () => t }), MimeType: {} }, console);
    const manda = (x) => JSON.parse(doPost({ postData: { contents: JSON.stringify({ clave: "c", que: "guarda", zona: "x", cosas: [{ k: "evento/a", crea: true, n: "Cena", fecha: "2027-03-10", hora: "20:00", ...x }] }) } }));
    manda(); manda(); expect(l.length).toBe(1);
    expect(manda({ n: "Cena fría", hora: "21:00" }).hechos).toEqual(["evento/a"]); expect(l.map((e) => [e.n, e.a.getHours()])).toEqual([["Cena fría", 21]]);
    manda({ fecha: "2027-03-20", otra: true }); expect(l.map((e) => e.a.getDate())).toEqual([20]);
  });
});

describe("la página del permiso de Claude", () => {
  const O = "https://x.app";
  it("dos preguntas a la vez al volver a la página no la dan por caducada", async () => {
    const t = await (await P.entra(r, new URLSearchParams({ client_id: "claude", redirect_uri: "https://claude.ai/api/mcp/auth_callback", response_type: "code", code_challenge: "a".repeat(43), code_challenge_method: "S256", state: "s" }), O, new Request(O))).text();
    const js = t.match(/<script nonce="[^"]+">([\s\S]*)<\/script>/)[1], el = {}, oye = {}, pet = [], fue = []; let cada;
    const doc = { hidden: true, getElementById: (i) => (el[i] ||= {}), addEventListener: (e, f) => { oye[e] = f; } };
    new Function("document", "localStorage", "fetch", "navigator", "location", "matchMedia", "setInterval", js)(doc, { getItem: () => null }, (u) => new Promise((ok) => pet.push({ u, da: (x) => ok({ json: async () => x }) })), { userAgent: "" }, { replace: (u) => fue.push(u) }, () => ({ matches: false }), (f) => { cada = f; });
    doc.hidden = false; oye.visibilitychange(); cada(); // Android lanza las dos al mirar la página
    pet[1]?.da({ error: "codigo-caducado" }); await new Promise((f) => setTimeout(f)); // la primera ya ha gastado el código y la segunda contesta antes
    pet[0].da({ ir: "https://claude.ai/vuelta" }); await new Promise((f) => setTimeout(f));
    expect(fue).toEqual(["https://claude.ai/vuelta"]);
  });
});

describe("Spotify", () => {
  const O = "https://x.app", CL = "a".repeat(32), T1 = "spotify:track:" + "1".repeat(22), LI = "spotify:playlist:" + "L".repeat(22), M = (que, x) => musica(r, { casa, que, ...x }, O), ficha = () => JSON.parse(r.m.get("spot:" + id));
  const res = (s, b) => new Response(b === undefined ? null : JSON.stringify(b), { status: s }), da = (n) => res(200, { access_token: "A" + n, refresh_token: "R" + n, expires_in: 3600 });
  let web;
  const entra = async () => vuelta(r, new URLSearchParams({ code: "c", state: new URL((await M("entra", { cliente: CL })).ir).searchParams.get("state") }));
  // Deja la ficha caducada y su renovación a medias, hasta que se llame a lo que devuelve.
  const aMedias = async () => { olvida(id); r.m.set("spot:" + id, JSON.stringify({ ...ficha(), hasta: 0 })); let sigue, pedida; const ya = new Promise((f) => { pedida = f; }); web["POST /api/token"] = () => { pedida(); return new Promise((f) => { sigue = f; }); }; const p = M("suena").catch((e) => e.codigo); await ya; return { p, sigue: (x) => sigue(x) }; };
  beforeEach(async () => {
    web = { "POST /api/token": () => da(1), "GET /v1/me/player": () => res(200, { is_playing: true, item: { uri: T1, name: "Una", duration_ms: 1000 }, device: { id: "d" } }) };
    vi.stubGlobal("fetch", async (u, o = {}) => { u = new URL(u); return web[(o.method || "GET") + " " + u.pathname]?.(u, o) ?? res(204); });
    await entra();
  });
  it("desconectar mientras se renueva la ficha desconecta de verdad", async () => {
    const x = await aMedias(); await M("quita"); x.sigue(da(2)); await x.p;
    expect(ficha()).toEqual({ c: CL }); expect((await M("conexion")).si).toBe(false);
  });
  it("volver a entrar mientras falla la renovación vieja no borra la entrada nueva", async () => {
    const x = await aMedias(); web["POST /api/token"] = () => da(7); await entra(); x.sigue(res(400, { error: "invalid_grant" })); await x.p;
    expect(ficha().r).toBe("R7");
  });
  it("elegir la lista del entreno mientras se renueva no pierde ni la lista ni la ficha nueva", async () => {
    const x = await aMedias(), a = M("auto", { uri: LI, n: "Fuerza" }); await new Promise((f) => setTimeout(f, 20)); x.sigue(da(2)); await Promise.all([x.p, a]);
    expect(ficha()).toMatchObject({ r: "R2", auto: { uri: LI } });
  });
  it("si falla el corazón, se sigue viendo qué suena", async () => {
    web["GET /v1/me/library/contains"] = () => res(403, {});
    expect(await M("suena", { gusta: true })).toMatchObject({ n: "Una", play: true, gusta: null });
  });
  it("si Spotify ya no conoce el Client ID, deja poner otro", async () => {
    const x = await aMedias(); x.sigue(res(400, { error: "invalid_client" })); expect(await x.p).toBe("spotify-id");
    expect(await M("conexion")).toMatchObject({ cliente: false, si: false });
  });
});
