import { readFileSync } from "node:fs";
import { transformWithEsbuild } from "vite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { atiende, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { musica, musicaTele, olvida, resume, vuelta } from "../src/lib/servidor-spotify.js";
import { val } from "../src/lib/registros.js";

function almacen() {
  const m = new Map(), h = (k) => (m.has(k) ? m : m.set(k, new Map())).get(k);
  return { m, get: async (k) => m.get(k) ?? null, mget: async (...k) => k.map((x) => m.get(x) ?? null), set: async (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: async (k) => +m.delete(k),
    sadd: async (k, v) => (m.has(k) ? m.get(k).add(v) : m.set(k, new Set([v])), 1), sismember: async (k, v) => +!!m.get(k)?.has(v), scard: async (k) => m.get(k)?.size || 0,
    eval: async (_l, [kc, kr], a) => { const c = h(kc); let rev = +m.get(kr) || 0; if (+a[1]) rev++; for (let i = 2; i < a.length; i += 3) c.set(a[i], `${a[i + 1]}|${rev}|${a[i + 2]}`); m.set(kr, rev); return [String(rev), ...[...c].flat()]; } };
}
const O = "https://x.app", CL = "a".repeat(32), T = (n) => "spotify:track:" + String(n).padStart(22, "0"), LI = "spotify:playlist:" + "L".repeat(22);
const pista = (n) => ({ uri: T(n), name: "Canción " + n, artists: [{ name: "Uno" }, { name: "Dos" }], duration_ms: 200000, album: { images: [{ url: "g", width: 640 }, { url: "m", width: 300 }, { url: "p", width: 64 }] } });
let r, casa, id, pet, web;
const res = (s, b, hd) => new Response(b === undefined ? null : typeof b === "string" ? b : JSON.stringify(b), { status: s, headers: hd });
const ficha = (n) => res(200, { access_token: "A" + n, refresh_token: "R" + n, expires_in: 3600 });
const M = (que, x) => musica(r, { casa, que, ...x }, O);
const guardado = () => JSON.parse(r.m.get("spot:" + id));

beforeEach(async () => {
  r = almacen(); casa = (await atiende(r, { accion: "crear" })).body.casa; id = huellaDe(casa); pet = [];
  web = { "POST /api/token": () => ficha(1), "GET /v1/me/player": () => res(200, { is_playing: true, progress_ms: 5000, item: pista(1), device: { id: "d1", name: "Móvil", type: "Smartphone", is_active: true }, context: { uri: LI } }) };
  vi.stubGlobal("fetch", async (u, o = {}) => { u = new URL(u); const k = (o.method || "GET") + " " + u.pathname; pet.push({ k, u, o }); if (!web[k]) return res(204); return web[k](u, o); });
});
afterEach(() => { vi.unstubAllGlobals(); olvida(id); });
async function conecta() { const u = new URL((await M("entra", { cliente: CL })).ir); const p = await vuelta(r, new URLSearchParams({ code: "c", state: u.searchParams.get("state") })); pet = []; return { u, p }; }

describe("Spotify", () => {
  it("se conecta una vez, con PKCE, y la ficha no sale del servidor", async () => {
    const { u, p } = await conecta();
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("redirect_uri")).toBe(O + "/api/spotify");
    expect([p.status, p.headers.get("location")]).toEqual([302, "/#hoy"]);
    expect((await vuelta(r, new URLSearchParams({ code: "c", state: u.searchParams.get("state") }))).status).toBe(400);
    const R = await leeCasa(r, casa);
    expect(val(R, "cfg/spotify")).toEqual({ si: true });
    expect(JSON.stringify(R)).not.toContain("A1");
    expect(await M("conexion")).toMatchObject({ si: true, cliente: true });
  });
  it("sin la llave de la casa o con un ID raro no hace nada", async () => {
    await expect(musica(r, { casa: "0".repeat(32), que: "suena" }, O)).rejects.toMatchObject({ codigo: "casa-no-existe" });
    await expect(M("entra", { cliente: "x" })).rejects.toMatchObject({ codigo: "spotify-id" });
    await expect(M("suena")).rejects.toMatchObject({ codigo: "spotify-id" });
    await conecta();
    for (const x of [["pon", { uris: ["https://malo"] }], ["lista", { uri: "x" }], ["constructor"], ["cola", {}]]) await expect(M(...x)).rejects.toMatchObject({ codigo: "json" });
    expect(pet.length).toBe(0);
  });
  it("resume lo que suena", async () => {
    await conecta();
    expect(await M("suena")).toMatchObject({ n: "Canción 1", a: "Uno, Dos", img: "m", mini: "p", play: true, ap: { n: "Móvil", si: true }, ctx: LI });
    expect(resume(null)).toEqual({ dormido: true, play: false });
  });
  it("renueva la ficha una sola vez aunque pregunten varios a la vez, y guarda la nueva", async () => {
    await conecta(); olvida(id);
    r.m.set("spot:" + id, JSON.stringify({ ...guardado(), hasta: 0 }));
    web["POST /api/token"] = () => ficha(2);
    await Promise.all([M("suena"), M("busca", { q: "x" }), M("suena")]);
    expect(pet.filter((p) => p.k === "POST /api/token").length).toBe(1);
    expect(guardado()).toMatchObject({ a: "A2", r: "R2", c: CL });
  });
  it("si el permiso caduca pide entrar otra vez, pero un corte de red no lo borra", async () => {
    await conecta(); olvida(id);
    r.m.set("spot:" + id, JSON.stringify({ ...guardado(), hasta: 0 }));
    web["POST /api/token"] = () => res(503, "x");
    await expect(M("suena")).rejects.toMatchObject({ codigo: "spotify-no-responde" });
    expect(guardado().r).toBe("R1");
    web["POST /api/token"] = () => res(400, { error: "invalid_grant" });
    await expect(M("suena")).rejects.toMatchObject({ codigo: "spotify-entra" });
    expect(guardado().r).toBeUndefined();
    expect((await M("entra")).ir).toContain(CL); // no hay que volver a escribir el ID
  });
  it("con Spotify abierto pero parado, suena en el móvil; cerrado, lo dice", async () => {
    await conecta();
    web["PUT /v1/me/player/play"] = (u) => (u.searchParams.get("device_id") ? res(204) : res(404, { error: { reason: "NO_ACTIVE_DEVICE" } }));
    web["GET /v1/me/player/devices"] = () => res(200, { devices: [{ id: "tv", name: "Tele", type: "TV" }, { id: "mo", name: "Móvil", type: "Smartphone" }] });
    await M("lista", { uri: LI });
    expect(pet.filter((p) => p.k === "PUT /v1/me/player/play").at(-1).u.searchParams.get("device_id")).toBe("mo");
    web["GET /v1/me/player/devices"] = () => res(200, { devices: [] });
    await expect(M("sigue")).rejects.toMatchObject({ codigo: "spotify-dormido" });
  });
  it("una canción que ya no está en la lista suena igual", async () => {
    await conecta();
    web["PUT /v1/me/player/play"] = (u, o) => (JSON.parse(o.body).context_uri ? res(400, { error: { message: "no" } }) : res(204));
    await M("pon", { ctx: LI, uris: [T(3), T(4)] });
    expect(JSON.parse(pet.filter((p) => p.k === "PUT /v1/me/player/play").at(-1).o.body)).toEqual({ uris: [T(3), T(4)] });
  });
  it("si Spotify pide calma, deja de llamar", async () => {
    await conecta();
    web["GET /v1/me/player"] = () => res(429, { error: {} }, { "retry-after": "30" });
    await expect(M("suena")).rejects.toMatchObject({ codigo: "spotify-espera", espera: 30 });
    const n = pet.length;
    await expect(M("sigue")).rejects.toMatchObject({ codigo: "spotify-espera" });
    expect(pet.length).toBe(n);
  });
  it("al empezar el entreno pone tu lista una vez, y no corta si ya sonaba", async () => {
    await conecta();
    expect(await M("entreno")).toEqual({});
    await M("auto", { uri: LI, n: "Fuerza" });
    await M("entreno");
    expect(pet.some((p) => p.k === "PUT /v1/me/player/play")).toBe(false);
    r.m.delete("spot-t:" + id);
    web["GET /v1/me/player"] = () => res(204);
    await M("entreno"); await M("entreno");
    expect(pet.filter((p) => p.k === "PUT /v1/me/player/play").length).toBe(1);
  });
  it("la tele nunca se rompe por Spotify", async () => {
    expect(await musicaTele(r, casa, {})).toBeNull();
    await conecta();
    const R = await leeCasa(r, casa);
    expect(await musicaTele(r, casa, R)).toMatchObject({ n: "Canción 1", play: true });
    olvida(id); web["GET /v1/me/player"] = () => res(500, "x");
    expect(await musicaTele(r, casa, R)).toBeNull();
    olvida(id); web["GET /v1/me/player"] = () => res(204);
    expect(await musicaTele(r, casa, R)).toEqual({ play: false }); // sin nada sonando, la pestaña sigue ahí para poner algo
  });
  it("lo que corre en la tele lo entiende un navegador de 2015", async () => {
    for (const f of ["musica", "pinta", "tele"]) await transformWithEsbuild(readFileSync(`src/tele/${f}.js`, "utf8"), f + ".js", { target: "es5" });
  });
  it("«Para ti»: pide el permiso a quien entró antes, y luego enseña lo más oído y lo último sin repetir", async () => {
    await conecta();
    expect(await M("parati")).toEqual({ falta: true });
    expect(pet.length).toBe(0);
    web["POST /api/token"] = () => res(200, { access_token: "A1", refresh_token: "R1", expires_in: 3600, scope: "user-top-read user-read-recently-played" });
    web["GET /v1/me/top/tracks"] = () => res(200, { items: [pista(1), pista(2)] });
    web["GET /v1/me/top/artists"] = () => res(200, { items: [{ uri: "spotify:artist:" + "G".repeat(22), name: "Grupo", images: [] }] });
    web["GET /v1/me/player/recently-played"] = () => res(200, { items: [{ track: pista(3) }, { track: pista(3) }, { track: { uri: "spotify:local:x" } }, { track: pista(1) }] });
    const { u } = await conecta();
    expect(u.searchParams.get("scope")).toContain("user-top-read");
    expect((await M("conexion")).ti).toBe(true);
    const t = await M("parati");
    expect([t.mas.length, t.grupos[0].n, t.ultimo.map((x) => x.n)]).toEqual([2, "Grupo", ["Canción 3", "Canción 1"]]);
    await M("lista", { uri: t.grupos[0].uri });
  });
  it("desde la app de Android vuelve a la app, salga bien o mal", async () => {
    const va = async (q) => { const { ir, antes } = await M("entra", { cliente: CL, app: true }); return { antes, p: await vuelta(r, new URLSearchParams({ state: new URL(ir).searchParams.get("state"), ...q })) }; };
    const mal = await va({ error: "access_denied" }); expect(mal.p.status).toBe(400); expect(await mal.p.text()).toContain('href="hoy://entra"');
    const bien = await va({ code: "c" }), t = await bien.p.text(); expect(t).toContain("url=hoy://entra"); expect(t).toContain('href="hoy://entra"');
    expect((await M("conexion")).desde).not.toBe(bien.antes);
  });
  it("quitarlo borra el permiso", async () => {
    await conecta(); await M("quita");
    expect(guardado()).toEqual({ c: CL }); // ni permiso ni datos, pero no hay que volver a darla de alta
    expect(val(await leeCasa(r, casa), "cfg/spotify")).toBeFalsy();
  });
});
