import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import * as P from "../src/lib/servidor-permiso.js";
import { haz, manejador } from "../src/lib/servidor-mcp.js";
import { atiende, casaDe, escribeCasa, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { deshace, hechos } from "../src/lib/hecho.js";
import { pausa } from "../src/lib/pausa.js";
import { val } from "../src/lib/registros.js";
import { recibePlan } from "../src/lib/servidor-plan.js";
import { iso } from "../src/lib/fecha.js";
import { apunta, contesta, manda as avisa, pasada, recoge, subValida } from "../src/lib/servidor-avisos.js";
import { botones } from "../src/lib/responde.js";
import { delDia } from "../src/lib/recordatorios.js";
import { dejaMovil, eventosDe, pideMovil } from "../src/lib/servidor-google.js";
import { copia } from "../api/copia.js";
import { createSign, generateKeyPairSync } from "node:crypto";
import { abreFoto, esSuCopia, estadoCopias, foto, sobran, vigila } from "../src/lib/servidor-copias.js";
import { porRestaurar } from "../src/lib/registros.js";
import { masDias } from "../src/lib/fecha.js";

// Un Redis de mentira con lo justo, incluido el guion que guarda los cambios.
function almacen() {
  const m = new Map(), h = (k) => (m.has(k) ? m : m.set(k, new Map())).get(k);
  return { m, get: async (k) => m.get(k) ?? null, mget: async (...k) => k.map((x) => m.get(x) ?? null), set: async (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: async (k) => +m.delete(k), expire: async () => 1,
    sadd: async (k, v) => (m.has(k) ? m.get(k).add(v) : m.set(k, new Set([v])), 1), sismember: async (k, v) => +!!m.get(k)?.has(v), scard: async (k) => m.get(k)?.size || 0, smembers: async (k) => [...(m.get(k) || [])], hgetall: async (k) => (m.has(k) ? Object.fromEntries(h(k)) : null), hdel: async (k, ...f) => f.filter((x) => h(k).delete(x)).length, hsetnx: async (k, f, v) => (h(k).has(f) ? 0 : (h(k).set(f, v), 1)), hset: async (k, o) => { for (const [f, v] of Object.entries(o)) h(k).set(f, v); return 1; }, hexists: async (k, f) => +h(k).has(f), hget: async (k, f) => h(k).get(f) ?? null, hkeys: async (k) => [...h(k).keys()], hlen: async (k) => (m.has(k) ? h(k).size : 0),
    eval: async (_l, [kc, kr], a) => { const c = h(kc); let rev = +m.get(kr) || 0, cambia = false; for (let i = 2; i < a.length; i += 3) { const [t] = (c.get(a[i]) || "-1|").split("|"); if (+a[i + 1] > +t) { if (!cambia) { cambia = true; rev++; } c.set(a[i], `${a[i + 1]}|${rev}|${a[i + 2]}`); } } m.set(kr, String(rev)); return [rev, ...[...c].filter(([, v]) => +v.split("|")[1] > +a[0]).flat()]; } };
}
const O = "https://x.app", V = "https://claude.ai/api/mcp/auth_callback", ver = "v".repeat(50), reto = createHash("sha256").update(ver).digest("base64url");
let r, casa, id;
beforeAll(() => { r = almacen(); });
beforeEach(async () => { if (!casa) { casa = (await atiende(r, { accion: "crear" })).body.casa; id = huellaDe(casa); } });

const pide = async (x = {}) => { const p = await P.entra(r, new URLSearchParams({ client_id: "claude", redirect_uri: V, response_type: "code", code_challenge: reto, code_challenge_method: "S256", state: "e&1", resource: O + "/api/mcp", ...x }), O), t = await p.text(); return { p, codigo: t.match(/\)\("(\d{6})","(\w+)"\)/)?.[1], secreto: t.match(/\)\("(\d{6})","(\w+)"\)/)?.[2] }; };
const cambia = (x) => P.ficha(r, new URLSearchParams({ client_id: "claude", resource: O + "/api/mcp", ...x }), O).then(async (y) => ({ s: y.status, ...(await y.json()) }));
const con = (t) => new Request(O + "/api/mcp", { headers: t ? { authorization: "Bearer " + t } : {} });

describe("permiso para la cuenta de Claude", () => {
  it("solo vuelve a Claude", async () => {
    expect(P.alta({ redirect_uris: [V] }).status).toBe(201);
    expect(P.alta({ redirect_uris: ["https://malo.com/x"] }).status).toBe(400);
    expect((await pide({ redirect_uri: "https://malo.com/x" })).p.status).toBe(400);
    expect((await pide({ code_challenge_method: "plain" })).p.headers.get("location")).toContain("error=invalid_request");
  });
  it("nada pasa sin tu sí, y el código vale una vez", async () => {
    const { codigo, secreto } = await pide(), mira = (s = secreto) => P.mira(r, { codigo, secreto: s }, O).then((x) => x.json());
    expect(await mira()).toEqual({});
    expect((await P.acepta(r, { casa: "f".repeat(32), codigo })).status).toBe(404);
    expect(await pide()).toMatchObject({ codigo, secreto }); // recargar la página no cambia el código
    expect((await P.acepta(r, { casa, codigo })).status).toBe(200);
    expect(await (await P.conexion(r, { casa })).json()).toMatchObject({ lista: false });
    expect((await pide()).codigo).toBe(codigo); // ni después de aceptarlo
    expect((await P.acepta(r, { casa, codigo })).status).toBe(404);
    expect(await mira("0".repeat(64))).toEqual({ error: "codigo-caducado" });
    const ir = new URL((await mira()).ir), code = ir.searchParams.get("code");
    expect([ir.origin + ir.pathname, ir.searchParams.get("state")]).toEqual([V, "e&1"]);
    expect((await cambia({ grant_type: "authorization_code", code, redirect_uri: V, code_verifier: "otro" })).error).toBe("invalid_grant");
    expect((await cambia({ grant_type: "authorization_code", code, redirect_uri: V, code_verifier: ver })).error).toBe("invalid_grant"); // ya gastado
  });
  it("con el botón Conectar basta un sí, y solo en el navegador que lo pidió", async () => {
    const q = (x) => new URLSearchParams(x), req = (h) => new Request(O, { headers: h }), busca = { client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata", redirect_uri: V, response_type: "code", code_challenge: reto, code_challenge_method: "S256", resource: O + "/api/mcp" };
    const abre = async (x = {}) => { const { t } = await (await P.empieza(r, { casa })).json(), v = await P.va(r, q({ t, ...x }), O); return { t, v, cookie: v.headers.get("set-cookie").split(";")[0] }; };
    expect((await P.empieza(r, { casa: "f".repeat(32) })).status).toBe(404);
    const a = await abre(), ir = new URL(a.v.headers.get("location"));
    expect([ir.origin + ir.pathname, ir.searchParams.get("connectorUrl")]).toEqual(["https://claude.ai/customize/connectors", O + "/api/mcp"]);
    expect(a.v.headers.get("set-cookie")).toMatch(/^__Host-.*HttpOnly; Secure; SameSite=Lax$/); expect(a.v.headers.get("location")).not.toContain(a.t);
    expect((await P.va(r, q({ t: a.t }), O)).status).toBe(404); // el enlace vale una vez
    // Desde cualquier página que no sea Claude, el pase solo enseña el botón
    for (const referer of ["https://malo.com/", "https://claude.ai.malo.com/", ""]) { const p = await P.entra(r, q({ ...busca, state: "s1" }), O, req({ cookie: a.cookie, ...(referer && { referer }) })); expect(p.status).toBe(200); expect(await p.text()).toMatch(/,1\)<\/script>/); }
    const t = await (await P.entra(r, q({ ...busca, state: "s1" }), O, req({ cookie: a.cookie }))).text(), [, codigo, secreto] = t.match(/\("(\d{6})","(\w+)",1\)/);
    expect((await P.acepta(r, { codigo }, req({}))).status).toBe(404); expect((await P.acepta(r, { codigo }, req({ cookie: a.cookie.slice(0, -1) + "x" }))).status).toBe(404);
    expect((await P.acepta(r, { codigo }, req({ cookie: a.cookie }))).status).toBe(200);
    expect((await (await P.mira(r, { codigo, secreto }, O)).json()).ir).toContain(V);
    expect(await (await P.entra(r, q({ ...busca, state: "s2" }), O, req({ cookie: a.cookie }))).text()).not.toMatch(/,1\)<\/script>/); // el pase se gasta
    // Viniendo de Claude, vuelve sola y sirve de verdad
    const b = await abre({ ya: 1 }); expect(b.v.headers.get("location")).toBe("https://claude.ai/customize/connectors");
    const s = await P.entra(r, q({ ...busca, state: "s3" }), O, req({ cookie: b.cookie, referer: "https://claude.ai/" })), u = new URL(s.headers.get("location"));
    expect([s.status, u.origin + u.pathname, u.searchParams.get("state")]).toEqual([302, V, "s3"]);
    const f = await cambia({ client_id: busca.client_id, grant_type: "authorization_code", code: u.searchParams.get("code"), redirect_uri: V, code_verifier: ver });
    expect(await P.deQuien(r, con(f.access_token))).toBe(id);
    // Conectar otra vez no corta lo que ya funcionaba; desconectar recuerda que Hoy sigue en la lista de Claude
    const c = await abre(); await P.entra(r, q({ ...busca, state: "s4" }), O, req({ cookie: c.cookie, referer: "https://claude.ai/" }));
    expect(await P.deQuien(r, con(f.access_token))).toBe(id);
    expect(await (await P.conexion(r, { casa, corta: true })).json()).toMatchObject({ lista: false, ya: true });
  });
  it("las fichas se renuevan y desconectar las mata todas", async () => {
    const { codigo, secreto } = await pide(); await P.acepta(r, { casa, codigo });
    const code = new URL((await (await P.mira(r, { codigo, secreto }, O)).json()).ir).searchParams.get("code"), a = await cambia({ grant_type: "authorization_code", code, redirect_uri: V, code_verifier: ver });
    expect(await P.deQuien(r, con(a.access_token))).toBe(id); expect(await (await P.conexion(r, { casa })).json()).toMatchObject({ lista: true });
    for (const t of [null, a.refresh_token, "0".repeat(64)]) expect(await P.deQuien(r, con(t))).toBe(null);
    const b = await cambia({ grant_type: "refresh_token", refresh_token: a.refresh_token });
    expect(await P.deQuien(r, con(b.access_token))).toBe(id);
    expect((await cambia({ grant_type: "refresh_token", refresh_token: a.access_token })).error).toBe("invalid_grant");
    expect([...r.m.keys(), ...[...r.m.values()].filter((x) => typeof x === "string")].join()).not.toContain(b.access_token);
    await P.conexion(r, { casa, corta: true });
    expect(await P.deQuien(r, con(b.access_token))).toBe(null);
    expect((await cambia({ grant_type: "refresh_token", refresh_token: b.refresh_token })).error).toBe("invalid_grant");
  });
});

describe("planes firmados", () => {
  it("el nuevo sustituye al pendiente del mismo equipo, y solo a ese", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519"), publica = publicKey.export({ format: "der", type: "spki" }).toString("base64"), t0 = Date.now();
    const manda = (x, t) => { const plan = JSON.stringify(x); return recibePlan(r, { plan, t, firma: sign(null, Buffer.from(`${t}.${plan}`), privateKey).toString("base64") }, { publica, ahora: t, envia: async () => {} }); };
    const quedan = async () => Object.entries(await leeCasa(r, casaDe(id))).filter(([k, x]) => /^propuesta\//.test(k) && x.v).map(([, x]) => x.v.plan.titulo).sort(), menu = (titulo, kcal, de = "nutricionista") => ({ titulo, de, nutricion: { kcal } });
    for (const [i, x] of [menu("uno", 2700), menu("otro", 2700, "entrenador"), menu("dos", 2800)].entries()) expect((await manda(x, t0 + i)).status).toBe(200);
    expect(await quedan()).toEqual(["dos", "otro"]);
    const R = await leeCasa(r, casaDe(id)); await escribeCasa(r, casaDe(id), Object.fromEntries(Object.keys(R).filter((k) => /^propuesta/.test(k)).map((k) => [k, null])), R, t0 + 9);
  });
});

describe("conector", () => {
  const hoy = iso(new Date()), lee = () => leeCasa(r, casaDe(id));
  const rpc = async (method, params, h = {}) => { const x = await manejador(r, id).fetch(new Request(O + "/api/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...h }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })), t = await x.text(); return JSON.parse(t.match(/^data: (.*)$/m)?.[1] || t); };
  it("habla el protocolo y cada herramienta dice si cambia algo", async () => {
    const i = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "x", version: "1" } });
    expect(i.result.serverInfo.name).toBe("hoy"); expect(i.result.instructions).toContain("situacion");
    const { tools } = (await rpc("tools/list", {}, { "mcp-protocol-version": "2025-11-25" })).result;
    expect(tools.map((t) => t.name)).toEqual(expect.arrayContaining(["situacion", "plan", "apunta_comida", "deshaz"])); expect(tools.map((t) => t.name)).not.toContain("pasa");
    expect(tools.every((t) => typeof t.annotations.readOnlyHint === "boolean" && typeof t.annotations.destructiveHint === "boolean")).toBe(true);
    const c = await rpc("tools/call", { name: "peso", arguments: { kg: 74 } }, { "mcp-protocol-version": "2025-11-25" });
    expect(c.result.isError).toBeUndefined(); expect(val(await lee(), "peso/" + hoy).kg).toBe(74);
    expect((await rpc("tools/call", { name: "peso", arguments: { kg: 9999 } }, { "mcp-protocol-version": "2025-11-25" })).result.isError).toBe(true);
  });
  it("lo que apunta se puede deshacer, salvo que se haya tocado después", async () => {
    await haz(r, id, "peso", { kg: 80 }); let R = await lee();
    const x = hechos(R)[0]; await haz(r, id, "deshaz", { id: x.id });
    expect(val(await lee(), "peso/" + hoy).kg).toBe(74);
    await haz(r, id, "peso", { kg: 81 }, Date.now() + 5); const y = hechos(await lee())[0]; await escribeCasa(r, casaDe(id), { ["peso/" + hoy]: { kg: 75 } }, await lee(), Date.now() + 20);
    R = await lee(); expect(deshace(R, y.id)).toBe(null); expect((await haz(r, id, "deshaz", { id: y.id })).error).toBe(true); expect(val(R, "peso/" + hoy).kg).toBe(75);
  });
  it("un plan solo se propone, y la llave de Google no sale", async () => {
    await escribeCasa(r, casaDe(id), { "cfg/google": { url: "u", clave: "secreta" } }, await lee());
    expect((await haz(r, id, "plan", { plan: { titulo: "x", nutricion: { kcal: 600 } } })).error).toBe(true);
    await haz(r, id, "plan", { plan: { titulo: "Más arroz", de: "nutricionista", nutricion: { kcal: 2900 } } });
    const R = await lee(); expect(val(R, "cfg/nutricion")).toBeUndefined(); expect(Object.keys(R).filter((k) => /^propuesta\//.test(k) && R[k].v).length).toBe(1);
    for (const papel of ["dia", "nutricion", "entreno", "app"]) expect((await haz(r, id, "situacion", { papel })).texto).not.toContain("secreta");
    expect((await haz(r, id, "formato_plan", {})).texto).toContain("nutricion");
  });
  it("sabe si está en pausa y lo hablado llega al equipo de la app", async () => {
    await escribeCasa(r, casaDe(id), pausa(await lee(), hoy), await lee());
    await haz(r, id, "hablado", { papel: "nutricion", texto: "Empieza el lunes 11." });
    const { texto } = await haz(r, id, "situacion", { papel: "entreno" }); expect(texto).toContain("Ha parado el plan"); expect(texto).toContain("Empieza el lunes 11.");
  });
});

describe("contestar un aviso sin abrir la app", () => {
  process.env.TZ = "Europe/Madrid";
  const d = new Date(2027, 1, 3, 13, 30), f = iso(d), salen = [], envia = async (_s, c) => { salen.push(JSON.parse(c)); };
  const da = async (min) => { salen.length = 0; await pasada(r, casa, () => new Date(+d + min * 60e3), envia); return salen; };
  it("hecho, deshacer y más tarde", async () => {
    let R = await leeCasa(r, casa);
    await escribeCasa(r, casa, { "tarea/z": { n: "Llamar", fecha: f, hora: "13:30" }, "cfg/pausa": null }, R, +d);
    await r.hset("subs:" + id, { a: JSON.stringify({ endpoint: "x" }) });
    const a = (await da(0)).find((x) => x.k === "tareaz");
    expect(a.botones.map((b) => b[0])).toEqual(["hecho", "luego"]); expect(a.vale).toMatch(/^[a-f0-9]{32}$/); expect(JSON.stringify(a)).not.toContain(casa);
    expect((await contesta(r, a.vale, "hecho", casaDe)).deshacer).toBe(true);
    R = await leeCasa(r, casa); expect(val(R, "tarea/z").hechas[f]).toBe(1);
    await contesta(r, a.vale, "hecho", casaDe); R = await leeCasa(r, casa); expect(val(R, "tarea/z").hechas[f]).toBe(1); // dos toques no lo desmarcan
    expect((await contesta(r, a.vale, "deshaz", casaDe)).dicho).toBe("Deshecho");
    R = await leeCasa(r, casa); expect(val(R, "tarea/z").hechas?.[f]).toBeUndefined();
    await contesta(r, a.vale, "luego", casaDe, +d);
    expect((await da(30)).some((x) => x.k === "tareaz")).toBe(false);
    expect((await da(60)).some((x) => x.k === "tareaz")).toBe(true);
    expect((await da(75)).some((x) => x.k === "tareaz")).toBe(false);
  });
  it("la comida gasta el táper una sola vez y un vale inventado no sirve", async () => {
    const R = await leeCasa(r, casa), c = delDia(R, d).find((x) => x.k === "comida-Comida"), v = (await da(-10)).find((x) => x.k === "comida-Comida") || null;
    if (c && v) { await contesta(r, v.vale, "hecho", casaDe); expect(val(await leeCasa(r, casa), `comido/${f}/Comida`)).toBeTruthy(); }
    expect(await contesta(r, "f".repeat(32), "hecho", casaDe)).toBeNull(); expect(await contesta(r, "x", "hecho", casaDe)).toBeNull();
    expect(botones("semana")).toEqual([]);
  });
});

describe("copia diaria", () => {
  it("copiar la llave dos veces no rompe la primera, y usar la nueva jubila la vieja", async () => {
    const pide = (b) => copia(r, b).then(async (x) => ({ s: x.status, ...(await x.json()) })), a = (await pide({ casa, que: "llave" })).llave, b = (await pide({ casa, que: "llave" })).llave;
    expect((await pide({ casa })).ultima).toBe(null);
    expect((await pide({ llave: a })).s).toBe(200); expect((await pide({ casa })).ultima).toBeGreaterThan(0);
    expect((await pide({ llave: b })).s).toBe(200); expect((await pide({ llave: a })).s).toBe(404); expect((await pide({ llave: b })).s).toBe(200);
  });
});

describe("copias que se hacen solas", () => {
  const T = Date.parse("2027-03-10T08:00:00Z");
  it("una al día, sin la conexión de Google, y se puede volver atrás del todo", async () => {
    const r = almacen(), casa = (await atiende(r, { accion: "crear" })).body.casa, pon = (c, t) => atiende(r, { accion: "sync", casa, cambios: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t }])) });
    const bien = { "peso/2027-03-09": { kg: 74.2 }, "cfg/gustos": { no: ["atún"] }, "nota/ñ": "«Lentejas» y 100 %" };
    await pon({ ...bien, "cfg/google": { clave: "secreta" }, "gcambio/a": { n: "x" } }, 1000);
    expect(await foto(r, casa, T)).toBe(true); expect(await foto(r, casa, T + 36e5)).toBe(false);
    await pon({ "peso/2027-03-09": null, "cfg/gustos": { no: [] }, "nota/ñ": null, "peso/2027-03-10": { kg: 75 } }, 2000);
    const x = await abreFoto(r, casa, "2027-03-10"), R = await leeCasa(r, casa);
    expect(JSON.stringify(x)).not.toContain("secreta"); expect(Object.keys(x)).not.toContain("gcambio/a");
    expect(porRestaurar(R, x)).toEqual(bien); // todo lo perdido vuelve, y lo nuevo no se toca
    expect(await abreFoto(r, casa, "2020-01-01")).toBe(null);
    expect((await estadoCopias(r, casa)).dias).toEqual(["2027-03-10"]);
  });
  it("guarda 30 días y uno por mes durante dos años", () => {
    const hoy = "2030-06-15"; let l = [];
    for (let i = 1200; i >= 0; i--) { const d = masDias(hoy, -i); l.push(d); const f = sobran(l, d); l = l.filter((x) => !f.includes(x)); }
    expect(l.slice(-30)).toEqual(Array.from({ length: 30 }, (_, i) => masDias(hoy, i - 29)));
    expect(new Set(l.map((d) => d.slice(0, 7))).size).toBe(24); expect(l.length).toBeLessThan(56);
  });
  it("fuera, solo el repositorio privado del dueño, y cuenta cuando ya está guardada", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 }), otra = generateKeyPairSync("rsa", { modulusLength: 2048 }), b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url"), s = Date.now() / 1000;
    const bueno = { iss: "https://token.actions.githubusercontent.com", aud: "hoy-copia", exp: s + 300, nbf: s - 10, repository: "hugodobarro1/hoy-copia", repository_owner_id: "225819173", repository_visibility: "private", ref: "refs/heads/main" };
    const firma = (x, k = privateKey, alg = "RS256") => { const a = b64({ alg, kid: "1" }) + "." + b64({ ...bueno, ...x }); return a + "." + createSign("RSA-SHA256").update(a).sign(k).toString("base64url"); };
    const vale = (f) => esSuCopia(f, Date.now(), async (k) => (k === "1" ? publicKey.export({ format: "jwk" }) : null));
    expect(await vale(firma())).toBe(true);
    for (const x of [{ repository_visibility: "public" }, { repository_owner_id: "1" }, { repository: "otro/hoy-copia" }, { repository: "hugodobarro1/fittrack" }, { aud: "x" }, { iss: "https://malo" }, { exp: s - 999 }, { exp: undefined }, { ref: "refs/pull/1/merge" }]) expect(await vale(firma(x))).toBe(false);
    expect(await vale(firma({}, otra.privateKey))).toBe(false); expect(await vale(firma({}, privateKey, "none"))).toBe(false); expect(await vale("x")).toBe(false); expect(await vale({})).toBe(false);
    const r = almacen(), casa = (await atiende(r, { accion: "crear" })).body.casa;
    await atiende(r, { accion: "sync", casa, cambios: { "cfg/gustos": { v: { no: [] }, t: 5 }, "cfg/google": { v: { clave: "secreta" }, t: 5 } } });
    expect((await copia(r, { ficha: "x", que: "datos" }, null, vale)).status).toBe(403);
    expect(await (await copia(r, { ficha: firma(), que: "datos" }, null, vale)).json()).toEqual({ "cfg/gustos": { v: { no: [] }, t: 5 } });
    expect((await (await copia(r, { casa })).json()).ultima).toBe(null);
    await copia(r, { ficha: firma(), que: "guardada" }, null, vale);
    expect((await (await copia(r, { casa })).json()).ultima).toBeGreaterThan(0);
  });
  it("si la de fuera se para, avisa una vez por semana", async () => {
    const r = almacen(), casa = "b".repeat(32), app = "a".repeat(32);
    await apunta(r, casa, { app });
    expect(await vigila(r, casa, T)).toBe(false);
    await r.set("copia-ult:" + huellaDe(casa), String(T - 2 * 864e5)); expect(await vigila(r, casa, T)).toBe(false);
    expect(await vigila(r, casa, T + 3 * 864e5)).toBe(true); expect(await vigila(r, casa, T + 3 * 864e5)).toBe(false);
  });
});

describe("el buzón de la app de Android", () => {
  it("guarda el aviso, se recoge una vez y los viejos no salen", async () => {
    const r = almacen(), app = "a".repeat(32), casa = "b".repeat(32);
    expect(subValida({ app })).toBe(true); expect(subValida({ app: "x" })).toBe(false);
    await apunta(r, casa, { app });
    expect(await avisa(r, casa, { titulo: "Hola", k: "prueba" }, async () => { throw new Error("no es web"); })).toBe(1);
    expect(await recoge(r, "c".repeat(32))).toEqual([]); expect(await recoge(r, { x: 1 })).toEqual([]);
    expect(await recoge(r, app)).toEqual([{ titulo: "Hola", k: "prueba" }]); expect(await recoge(r, app)).toEqual([]);
    await avisa(r, casa, { titulo: "Viejo", k: "v" }); expect(await recoge(r, app, Date.now() + 2 * 3600e3)).toEqual([]);
  });
});

describe("Google Calendar por el móvil", () => {
  const ev = (x) => ({ id: "5|1", g: "5", cal: "1", ini: 1, n: "Cena", fecha: "2027-01-10", finFecha: "2027-01-10", hora: "21:00", fin: "23:00", ...x });
  it("el móvil recoge lo pendiente, lo apunta y todos leen lo que deja", async () => {
    const r = almacen(), casa = (await atiende(r, { accion: "crear" })).body.casa;
    await escribeCasa(r, casa, { "evento/a": { n: "Cena", fecha: "2027-01-10", hora: "21:00" } }, {});
    expect(await pideMovil(await leeCasa(r, casa))).toEqual({ conectado: false });
    await escribeCasa(r, casa, { "cfg/google": { movil: 1 } }, {});
    const p = await pideMovil(await leeCasa(r, casa));
    expect(p.cosas).toMatchObject([{ k: "evento/a", crea: true, n: "Cena" }]);
    await dejaMovil(r, casa, await leeCasa(r, casa), { hechos: p.cosas, eventos: [ev({ de: "a" }), ev({ fecha: "mal" }), null] });
    const R = await leeCasa(r, casa);
    expect(val(R, "evento/a")).toBeUndefined();
    expect(await eventosDe(r, casa, R)).toEqual([ev({ de: "a" })]);
  });
  it("lo que cambias mientras tanto no se pierde, y el móvil no puede borrar otra cosa", async () => {
    const r = almacen(), casa = (await atiende(r, { accion: "crear" })).body.casa;
    await escribeCasa(r, casa, { "cfg/google": { movil: 1 }, "evento/a": { n: "Cena", fecha: "2027-01-10" }, "peso/x": 70 }, {});
    const p = await pideMovil(await leeCasa(r, casa));
    await escribeCasa(r, casa, { "evento/a": { n: "Comida", fecha: "2027-01-10" } }, await leeCasa(r, casa), Date.now() + 5);
    const R = await leeCasa(r, casa);
    await dejaMovil(r, casa, R, { hechos: [...p.cosas, { k: "peso/x", t: R["peso/x"].t }], eventos: [] });
    expect(val(await leeCasa(r, casa), "evento/a").n).toBe("Comida"); expect(val(await leeCasa(r, casa), "peso/x")).toBe(70);
  });
});
