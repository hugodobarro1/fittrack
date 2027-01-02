import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { connect } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { buildSync } from "esbuild";
import * as E from "../src/lib/entreno.js";
import { fusiona } from "../src/lib/registros.js";

// Aparatos de verdad contra el servidor de verdad: cada uno con su disco, su reloj y sus cortes. Si hay redis-server, también el guion Lua.
const HAY = !process.env.SIN_REDIS && !spawnSync("redis-server", ["--version"]).error, SITIO = mkdtempSync(tmpdir() + "/caza-");
let proc, rest, cable, POST, COPIA, TELE, lib, alm;

// Lo justo de Redis en memoria, para donde no haya redis-server. El guion hace lo mismo que LUA.
function deMentira(MAX = 30000) {
  let m = new Map(); const h = (k) => m.get(k) || m.set(k, new Map()).get(k);
  const T = {
    FLUSHALL: () => { m = new Map(); return "OK"; }, GET: (k) => m.get(k) ?? null, DEL: (k) => +m.delete(k), EXPIRE: () => 1,
    SET: (k, v, ...o) => (o.some((x) => /nx/i.test(x)) && m.has(k) ? null : (m.set(k, String(v)), "OK")), GETDEL: (k) => { const v = m.get(k) ?? null; m.delete(k); return v; },
    SADD: (k, v) => +!!h(k).set(v, 1), SCARD: (k) => h(k).size, SISMEMBER: (k, v) => +h(k).has(v), SMEMBERS: (k) => [...h(k).keys()],
    HSET: (k, ...l) => { for (let i = 0; i < l.length; i += 2) h(k).set(l[i], l[i + 1]); return 1; }, HGET: (k, f) => h(k).get(f) ?? null, HEXISTS: (k, f) => +h(k).has(f), HKEYS: (k) => [...h(k).keys()], HLEN: (k) => h(k).size, HGETALL: (k) => [...h(k)].flat(), HDEL: (k, ...f) => f.filter((x) => h(k).delete(x)).length,
    EVAL: (_g, _n, kh, kr, desde, n, ...a) => {
      const c = h(kh), out = []; let rev = +(m.get(kr) || 0), uso = false;
      for (let i = 0; i < +n; i++) {
        const [k, t, v] = a.slice(i * 3, i * 3 + 3), x = c.get(k)?.match(/^(\d+)\|\d+\|([^]*)$/);
        if (!x && c.size >= MAX) { out.push(k, ""); continue; }
        if (!x || +t > +x[1] || (+t === +x[1] && +t > 1 && v > x[2])) { c.set(k, `${t}|${rev + 1}|${v}`); uso = true; }
      }
      if (uso) m.set(kr, String(++rev));
      if (+desde !== rev) for (const [k, x] of c) { const r = +x.split("|")[1]; if (r > +desde || +desde > rev) out.push(k, x); }
      return [String(rev), ...out];
    },
  };
  return async (...c) => T[String(c[0]).toUpperCase()](...c.slice(1).map(String));
}
// Habla con redis-server en su idioma: sin librerías nuevas.
async function deVerdad() {
  proc = spawn("redis-server", ["--port", "0", "--unixsocket", SITIO + "/r", "--dir", SITIO, "--save", "", "--appendonly", "no"], { stdio: "ignore" });
  for (let i = 0; i < 100 && !cable; i++) await new Promise((ok) => { const s = connect(SITIO + "/r", () => { cable = s; ok(); }).on("error", () => setTimeout(ok, 50)); });
  let b = Buffer.alloc(0); const cola = [];
  const lee = (i) => { // → [valor, siguiente] o null si falta
    const f = b.indexOf("\r\n", i); if (f < 0) return null;
    const c = b.toString("latin1", i, i + 1), x = b.toString("utf8", i + 1, f);
    if (c === "+") return [x, f + 2]; if (c === "-") return [new Error(x), f + 2]; if (c === ":") return [+x, f + 2];
    if (c === "$") { if (+x < 0) return [null, f + 2]; const fin = f + 2 + +x; return b.length < fin + 2 ? null : [b.toString("utf8", f + 2, fin), fin + 2]; }
    const l = []; let p = f + 2; for (let n = 0; n < +x; n++) { const r = lee(p); if (!r) return null; l.push(r[0]); p = r[1]; } return [l, p];
  };
  let trozos = [], falta = 0;
  cable.on("data", (d) => { trozos.push(d); falta = trozos.reduce((a, x) => a + x.length, b.length); b = Buffer.concat([b, ...trozos], falta); trozos = []; for (let r; cola.length && (r = lee(0)); ) { b = b.subarray(r[1]); cola.shift()(r[0]); } });
  return (...c) => new Promise((ok, no) => { cola.push((x) => (x instanceof Error ? no(x) : ok(x))); cable.write(`*${c.length}\r\n` + c.map((x) => `$${Buffer.byteLength(String(x))}\r\n${x}\r\n`).join("")); });
}
beforeAll(async () => {
  alm = HAY ? await deVerdad() : deMentira();
  // La API REST de Upstash: una orden en JSON, { result }.
  rest = createServer((q, s) => { let t = ""; q.setEncoding("utf8").on("data", (d) => { t += d; }).on("end", async () => { const c = JSON.parse(t), uno = async (x) => { try { return { result: await alm(...x) }; } catch (e) { return { error: e.message }; } }; s.setHeader("content-type", "application/json"); s.end(JSON.stringify(Array.isArray(c[0]) ? await Promise.all(c.map(uno)) : await uno(c))); }); });
  await new Promise((ok) => rest.listen(0, "127.0.0.1", ok));
  process.env.KV_REST_API_URL = `http://127.0.0.1:${rest.address().port}`; process.env.KV_REST_API_TOKEN = "x";
  ({ POST } = await import("../api/casa.js")); ({ POST: COPIA } = await import("../api/copia.js")); ({ POST: TELE } = await import("../api/tele.js"));
  lib = buildSync({ stdin: { contents: 'export * from "./store.js"; export * from "./sync.js"; export { val, porRestaurar } from "./registros.js";', resolveDir: new URL("../src/lib", import.meta.url).pathname }, bundle: true, write: false, format: "iife", globalName: "APP", define: { "import.meta.env.VITE_DEMO": '""', "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text;
}, 20000);
afterAll(async () => { cable?.destroy(); proc?.kill(); await new Promise((ok) => rest.close(ok)); rmSync(SITIO, { recursive: true, force: true }); });
beforeEach(async () => { await alm("FLUSHALL"); });

const disco = () => ({ m: new Map(), abiertas: new Set(), cabe: Infinity });
function abre(D = disco(), { adelanto = 0 } = {}) {
  const oye = {}, yo = { D, corte: null, peticiones: 0, dormida: false };
  const avisa = (key, newValue) => D.abiertas.forEach((o) => o !== yo && !o.dormida && o.oye.storage?.forEach((f) => f({ key, newValue })));
  const localStorage = { getItem: (k) => D.m.get(k) ?? null, setItem(k, v) { if (v.length > (D.cabeEn?.[k] ?? D.cabe)) throw new Error("QuotaExceededError"); if (D.m.get(k) === v) return; D.m.set(k, v); avisa(k, v); } };
  class Reloj extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + yo.adelanto); } static now() { return Date.now() + yo.adelanto; } }
  const fetch = async (u, o) => {
    yo.peticiones++; await yo.antes?.();
    if (yo.corte === "ida") throw new TypeError("Failed to fetch");
    const r = await (u === "/api/copia" ? COPIA : POST)(new Request("https://x.app" + u, o));
    if (yo.corte === "vuelta") throw new TypeError("Failed to fetch");
    return r;
  };
  const addEventListener = (e, f) => (oye[e] ||= []).push(f), g = { location: { search: "", hash: "", host: "x.app", origin: "https://x.app" }, navigator: { userAgent: "" }, document: { visibilityState: "visible", addEventListener } };
  const window = { ...g, addEventListener, localStorage };
  const a = new Function("localStorage", "fetch", "Date", "location", "navigator", "document", "addEventListener", "window", "self", lib + ";return APP")(localStorage, fetch, Reloj, g.location, g.navigator, g.document, addEventListener, window, window);
  Object.assign(yo, a, { oye, adelanto, ve: (k) => a.val(a.estado(), k, null), cierra() { oye.pagehide?.forEach((f) => f()); D.abiertas.delete(yo); }, mata() { D.abiertas.delete(yo); } });
  D.abiertas.add(yo); return yo;
}
const casaCon = async (c = {}) => { const a = abre(); await a.creaCasa(); a.escribe(c); await a.sincroniza(); return { a, casa: a.estadoLocal().casa }; };
const entra = async (casa, o, D) => { const b = abre(D, o); await b.entraEnCasa(casa); return b; };
const enCasa = async (casa) => (await (await POST(new Request("https://x.app/api/casa", { method: "POST", body: JSON.stringify({ accion: "sync", casa, desde: 0 }) }))).json()).cambios;
const igual = async (casa, ...l) => { for (const x of l) await x.sincroniza(); for (const x of l) await x.sincroniza(); const s = await enCasa(casa), v = (R) => Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.v])); for (const x of l) expect(v(x.estado())).toEqual(v(s)); return s; };

describe("sincronizar sin perder nada", () => {
  it("sin conexión, cortes a la ida y a la vuelta, y recarga a medio enviar", async () => {
    const { a, casa } = await casaCon({ "nota/1": "uno" }); let b = await entra(casa);
    a.corte = "ida"; a.escribe({ "nota/2": "dos" }); await a.sincroniza(); expect(Object.keys(a.pendientes())).toEqual(["nota/2"]);
    b.escribe({ "nota/3": "tres" }); b.corte = "vuelta"; await b.sincroniza(); b.cierra(); b = abre(b.D); await b.sincroniza();
    a.corte = null; const s = await igual(casa, a, b); expect([s["nota/2"].v, s["nota/3"].v]).toEqual(["dos", "tres"]);
  });
  it("lo que no cabe no atasca lo demás", async () => {
    const { a, casa } = await casaCon();
    a.escribe({ "cfg/grande": "x".repeat(30001) }); a.escribe({ "peso/hoy": { kg: 75 } }); await a.sincroniza();
    expect((await enCasa(casa))["peso/hoy"]?.v).toEqual({ kg: 75 });
    expect(a.ve("cfg/grande").length).toBe(30001); expect(a.sinSitio()).toBe(1);
    const n = a.peticiones; await a.sincroniza(); expect(a.peticiones - n).toBe(1);
    a.escribe({ "cfg/grande": "corto" }); await a.sincroniza(); expect((await enCasa(casa))["cfg/grande"].v).toBe("corto"); expect(a.sinSitio()).toBe(0);
  });
  it("muchas cosas grandes salen en varios viajes", async () => {
    const { a, casa } = await casaCon(); a.escribe(Object.fromEntries(Array.from({ length: 150 }, (_, i) => ["foto/" + i, "x".repeat(25000)]))); await a.sincroniza();
    expect(Object.keys(await enCasa(casa)).filter((k) => k.startsWith("foto/")).length).toBe(150);
  }, 20000);
  it("con la casa llena lo dice, y lo que ya estaba se sigue guardando", async () => {
    const { a, casa } = await casaCon({ "peso/a": { kg: 70 } }), h = (await alm("SMEMBERS", "casas"))[0], l = [];
    for (let i = 0; i < 30000; i++) l.push("x/" + i, "5|1|1"); for (let i = 0; i < l.length; i += 2e4) await alm("HSET", "casa:" + h, ...l.slice(i, i + 2e4));
    a.escribe({ "peso/b": { kg: 71 } }); a.escribe({ "peso/a": { kg: 72 } }); await a.sincroniza(); const s = await enCasa(casa);
    expect([s["peso/a"].v.kg, s["peso/b"], a.sinSitio(), Object.keys(a.pendientes())]).toEqual([72, undefined, 1, ["peso/b"]]);
  }, 30000);
  it("un reloj adelantado no deja ese aparato ciego a lo que cambies después en otro", async () => {
    const { a, casa } = await casaCon(), b = await entra(casa, { adelanto: 864e5 });
    b.escribe({ "peso/hoy": { kg: 70 } }); await b.sincroniza(); await a.sincroniza();
    const real = Date.now, t = real() + 120e3; Date.now = () => t;
    try { a.escribe({ "peso/hoy": { kg: 75 } }); await igual(casa, a, b); } finally { Date.now = real; }
    expect(b.ve("peso/hoy")).toEqual({ kg: 75 });
  });
  it("lo que cambias mientras se envía no se da por enviado", async () => {
    const { a, casa } = await casaCon(); a.escribe({ "nota/1": "a" }); let una = true;
    a.antes = async () => { if (una) { una = false; a.escribe({ "nota/1": "b" }); } }; await a.sincroniza();
    await igual(casa, a); expect((await enCasa(casa))["nota/1"].v).toBe("b");
  });
  it("el mismo milisegundo en dos aparatos acaba igual en los dos", async () => {
    const { a, casa } = await casaCon(), b = await entra(casa), real = Date.now, t = real() + 5; Date.now = () => t;
    try { a.escribe({ "nota/1": "á" }); b.escribe({ "nota/1": "z" }); } finally { Date.now = real; } await igual(casa, a, b);
  });
});

describe("tres aparatos a lo loco", () => {
  it("con cortes, relojes torcidos, recargas y dos pestañas, todos acaban iguales y nada sin enviar se pierde", async () => {
    for (let s = 1; s <= 6; s++) {
      await alm("FLUSHALL"); let x = s * 7919; const azar = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
      const { a, casa } = await casaCon(), l = [a, await entra(casa, { adelanto: 36e5 }), await entra(casa, { adelanto: -36e5 })], unicas = [];
      l.push(abre(l[0].D));
      for (let i = 0; i < 120; i++) {
        const j = azar(4), y = l[j], q = azar(10);
        if (q < 4) { const k = "u/" + s + "/" + i; unicas.push(k); y.escribe({ [k]: i, ["c/" + azar(5)]: i }); } else if (q === 4) y.siembra({ ["menu/" + azar(6)]: { v: "de " + j, t: 1 } });
        else if (q === 5) y.corte = ["ida", "vuelta", null, null][azar(4)]; else if (q === 6) { y.cierra(); const z = abre(y.D, { adelanto: y.adelanto }); l[j] = z; } else await Promise.all([y.sincroniza(), l[azar(4)].sincroniza()]);
      }
      l.forEach((y) => { y.corte = null; }); const h = await igual(casa, ...l, ...l); for (const k of unicas) expect(h[k]?.v).toBe(+k.split("/")[2]);
      for (const y of l) expect(y.pendientes()).toEqual({});
    }
  }, 30000);
});

describe("lo generado solo y unirse a la casa", () => {
  it("un aparato que vuelve tras semanas no cambia el menú que ya había", async () => {
    const { a, casa } = await casaCon(); a.siembra({ "menu/1": { v: { Cena: "a" }, t: 1 } }); await a.sincroniza();
    const b = await entra(casa); b.siembra({ "menu/1": { v: { Cena: "z" }, t: 1 } }); expect(b.ve("menu/1")).toEqual({ Cena: "a" });
    a.siembra({ "menu/2": { v: { Cena: "a" }, t: 1 } }); b.siembra({ "menu/2": { v: { Cena: "z" }, t: 1 } }); await a.sincroniza();
    await igual(casa, b, a); expect(b.ve("menu/2")).toEqual({ Cena: "a" });
  });
  it("al entrar en la casa manda la casa; lo que solo estaba aquí se suma", async () => {
    const { a, casa } = await casaCon({ "cfg/gustos": { no: ["gambas"] } }); a.siembra({ "menu/1": { v: { Cena: "a" }, t: 1 } }); await a.sincroniza();
    const b = abre(); b.siembra({ "menu/1": { v: { Cena: "z" }, t: 1 }, "menu/2": { v: { Cena: "gambas" }, t: 1 } }); b.escribe({ "cfg/gustos": { no: [] }, "nota/nueva": "mía" });
    b.corte = "ida"; await b.entraEnCasa(casa); b.corte = null; b.cierra(); const c = abre(b.D); c.escribe({ "nota/otra": "después" });
    const s = await igual(casa, c, a); expect([s["cfg/gustos"].v.no, s["menu/1"].v.Cena, s["menu/2"], s["nota/nueva"].v, s["nota/otra"].v]).toEqual([["gambas"], "a", undefined, "mía", "después"]);
  });
  it("lo que se quedó aquí sin enviar se recupera al abrir", async () => {
    const { a, casa } = await casaCon(); a.corte = "ida"; a.escribe({ "nota/1": "solo aquí" }); a.cierra();
    a.D.m.set("hoy:casa:este-aparato", JSON.stringify({ casa })); const b = abre(a.D); await b.sincroniza(); expect((await enCasa(casa))["nota/1"]?.v).toBe("solo aquí");
  });
});

describe("dos pestañas y disco lleno", () => {
  it("una pestaña vieja no borra lo apuntado en la otra, ni la saca de la casa", async () => {
    for (const dormida of [false, true]) {
      await alm("FLUSHALL"); const { casa } = await casaCon(), D = disco(), vieja = abre(D); vieja.dormida = dormida;
      const b = await entra(casa, {}, D); b.corte = "ida"; b.escribe({ "nota/1": "sin enviar" }); b.cierra();
      vieja.ponLocal({ teleVista: true }); vieja.cierra();
      const c = abre(D); expect([c.estadoLocal().casa, c.estadoLocal().teleVista, c.ve("nota/1"), Object.keys(c.pendientes())]).toEqual([casa, true, "sin enviar", ["nota/1"]]);
    }
  });
  it("lo ya enviado no vuelve a la lista, y borrar todo borra", async () => {
    const { a } = await casaCon({ "nota/1": "x" }); a.cierra(); const b = abre(a.D); expect(b.pendientes()).toEqual({}); b.vacia(); const c = abre(b.D); expect([c.estado(), c.estadoLocal().casa]).toEqual([{}, undefined]);
  });
  it("si se llena a mitad de guardar, lo guardado no se da por enviado", async () => {
    const { a } = await casaCon(); a.cierra(); const b = abre(a.D); b.corte = "ida"; b.escribe({ "nota/1": "x" }); b.D.cabeEn = { "hoy:casa:este-aparato": 10 }; b.cierra(); expect(b.seGuarda()).toBe(false); b.D.cabeEn = null;
    const c = abre(b.D); if (c.ve("nota/1")) expect(Object.keys(c.pendientes())).toEqual(["nota/1"]);
  });
});

describe("unir un aparato", () => {
  it("si el nuevo deja de esperar, tu móvil deja de preguntar; y solo lo quita quien lo pidió", async () => {
    const { a, casa } = await casaCon(), ip = { "x-vercel-forwarded-for": "81.0.0.1" }, pide = async (b) => (await POST(new Request("https://x.app/api/casa", { method: "POST", headers: ip, body: JSON.stringify(b) }))).json();
    const c = await pide({ accion: "codigo", que: "movil" }), cerca = async () => (await pide({ accion: "cerca", casa })).l.length;
    expect(await cerca()).toBe(1); expect((await pide({ accion: "olvida", codigo: c.codigo, secreto: "0".repeat(32) })).error).toBe("codigo-caducado"); expect(await cerca()).toBe(1);
    expect(await pide({ accion: "olvida", codigo: c.codigo, secreto: c.secreto })).toEqual({ ok: true }); expect(await cerca()).toBe(0); expect((await pide({ accion: "unir", casa, codigo: c.codigo })).error).toBe("codigo-caducado");
  });
});

describe("deshacer y volver a una copia", () => {
  it("deshacer no pisa lo que otro haya cambiado después", async () => {
    const { a, casa } = await casaCon({ "despensa/arroz": { g: 500 } }), b = await entra(casa);
    const antes = a.escribe({ "comido/hoy": { r: "x" }, "despensa/arroz": { g: 400 } }); await a.sincroniza(); await b.sincroniza();
    b.escribe({ "despensa/arroz": { g: 1400 } }); await b.sincroniza(); await a.sincroniza(); a.deshaz(antes);
    expect([a.ve("comido/hoy"), a.ve("despensa/arroz")]).toEqual([null, { g: 1400 }]);
    a.deshaz(a.escribe({ "despensa/arroz": { g: 1 } })); expect(a.ve("despensa/arroz")).toEqual({ g: 1400 });
  });
  it("una copia vieja no repite citas en Google ni corta el entreno de ahora", async () => {
    const { a } = await casaCon({ "evento/a": { n: "Dentista" }, "gcambio/b": { borra: 1 }, "peso/1": 70, vivo: null }), copia = JSON.parse(JSON.stringify(a.estado()));
    a.escribe({ "evento/a": null, "gcambio/b": null, "peso/1": 71, vivo: { nombre: "Pecho" } });
    expect(a.porRestaurar(a.estado(), copia)).toEqual({ "evento/a": { n: "Dentista" }, "peso/1": 70 });
    a.escribe({ "cfg/google": { movil: 1 } }); expect(a.porRestaurar(a.estado(), copia)).toEqual({ "peso/1": 70 });
  });
  it("restaurar mientras otro aparato está sin conexión: vuelve la copia y se queda lo nuevo", async () => {
    const { a, casa } = await casaCon(Object.fromEntries(Array.from({ length: 700 }, (_, i) => ["nota/" + i, i]))), b = await entra(casa);
    const { datos } = await (async () => { const d = (await a.api("copia", { casa })).dias[0]; return a.api("copia", { casa, que: "dia", dia: d }); })();
    b.corte = "ida"; b.escribe({ "nota/1": "de b", "nota/nueva": "b" }); await new Promise((f) => setTimeout(f, 5));
    a.escribe(Object.fromEntries(Object.keys(datos).map((k) => [k, null]))); await a.sincroniza(); a.escribe(a.porRestaurar(a.estado(), datos)); await a.sincroniza();
    b.corte = null; const s = await igual(casa, b, a); expect([s["nota/1"].v, s["nota/699"].v, s["nota/nueva"].v]).toEqual([1, 699, "b"]);
  });
});

// El móvil guarda en su disco y lo manda cuando puede; la tele pide los cambios al servidor. Los dos tocan el mismo entreno.
describe("el mismo entreno desde dos aparatos a la vez", () => {
  const S1 = "Empuje", s = (kg = null, reps = null, ok = false) => ({ t: "normal", kg, reps, ok });
  const nuevo = (n = ["Press mancuernas", "Remo con barra"]) => ({ nombre: S1, rutina: "libre", ini: Date.now() - 6e5, ej: 0, cal: true, ejercicios: n.map((x) => ({ n: x, m: "Pecho", pausa: 90, series: [s(), s(), s()] })) });
  const tele = async (casa, hacer) => { const r = await TELE(new Request("https://x.app/api/tele", { method: "POST", body: JSON.stringify({ casa, hacer }) })); expect(r.status).toBe(200); return r.json(); };
  const hace = (y, f, ...x) => { const c = E[f](y.estado(), ...x); return c && y.escribe(c); };
  const hechas = (v) => v.ejercicios.map((e) => e.series.filter((x) => x.ok !== false).map((x) => `${x.kg}x${x.reps}`).join(" "));
  const sesiones = (c) => Object.entries(c).filter(([k, r]) => k.startsWith("sesion/") && r.v).map(([, r]) => r.v);
  const monta = async () => { const { a, casa } = await casaCon({ vivo: nuevo() }); return { a, casa, b: await entra(casa) }; };

  // Como `igual`, pero la casa leída como la lee el servidor: el entreno y sus series se juntan al leer.
  const junto = async (casa, ...l) => { for (let i = 0; i < 3; i++) for (const x of l) await x.sincroniza(); const c = fusiona({}, await enCasa(casa)), v = (R) => Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.v])); for (const x of l) { expect(v(x.estado())).toEqual(v(c)); expect(x.pendientes()).toEqual({}); } return c; };

  it("la serie de la tele no se pierde si el móvil marca otra sin haberla visto", async () => {
    const { a, casa, b } = await monta();
    await tele(casa, { que: "kg", mas: 1 }); await tele(casa, { que: "hecha" }); const t = hechas(fusiona({}, await enCasa(casa)).vivo.v)[0]; expect(t).not.toBe("");
    hace(a, "serie", 1, 0, { ok: true, kg: 30, reps: 9 }); await junto(casa, a, b); // el móvil seguía viendo el primero sin hacer
    expect(hechas(a.ve("vivo"))).toEqual([t, "30x9"]);
  });
  it("si uno cambia el peso de la que el otro acaba de marcar, sigue hecha; si los dos marcan la misma, es una", async () => {
    const { a, casa, b } = await monta();
    hace(a, "serie", 0, 0, { ok: true, kg: 20, reps: 8 }); await tele(casa, { que: "reps", mas: 1 }); await junto(casa, a, b); expect(hechas(b.ve("vivo"))[0]).toBe("20x8");
    hace(a, "serie", 0, 1, { ok: true, kg: 20, reps: 7 }); hace(b, "serie", 0, 1, { ok: true, kg: 22, reps: 7 }); await junto(casa, a, b); expect(hechas(a.ve("vivo"))[0]).toBe("20x8 22x7");
  });
  it("guardar en uno mientras el otro apunta la última: la sesión la tiene, también en la copia de la casa", async () => {
    const { a, casa, b } = await monta(); hace(a, "serie", 0, 0, { ok: true, kg: 20, reps: 8 }); await junto(casa, a, b);
    b.corte = "ida"; hace(b, "serie", 0, 1, { ok: true, kg: 21, reps: 7 }); await b.sincroniza();
    await tele(casa, { que: "terminar" }); b.corte = null; const c = await junto(casa, a, b); expect(sesiones(c).map(hechas)).toEqual([["20x8 21x7"]]);
  });
  it("corregir y borrar mandan sobre lo de antes, y el otro puede seguir con otra serie", async () => {
    const { a, casa, b } = await monta(); for (const i of [0, 1]) hace(a, "serie", 0, i, { ok: true, kg: 20, reps: 8 - i }); await junto(casa, a, b);
    hace(a, "quitaSerie", 0, 0); hace(b, "serie", 1, 0, { ok: true, kg: 40, reps: 6 }); await junto(casa, a, b); expect(hechas(b.ve("vivo"))).toEqual(["20x7", "40x6"]);
    hace(b, "serie", 0, 0, { kg: 25, reps: 7 }); hace(a, "serie", 1, 1, { ok: true, kg: 41, reps: 6 }); await junto(casa, a, b); expect(hechas(a.ve("vivo"))).toEqual(["25x7", "40x6 41x6"]);
  });
  it("lo añadido en uno (ejercicio, serie de propina, nota, cuántas más salían) aguanta lo que haga el otro", async () => {
    const { a, casa, b } = await monta(); hace(a, "serie", 0, 0, { ok: true, kg: 20, reps: 8 }); await junto(casa, a, b);
    hace(a, "anade", "Flexiones"); hace(a, "serie", 2, 0, { ok: true, reps: 12 }); hace(a, "bajaPeso", 0); hace(a, "anota", 0, "banco en el 2"); const v = structuredClone(a.ve("vivo")); v.ejercicios[0].series[0].rir = 2; a.escribe({ vivo: v });
    hace(b, "serie", 1, 0, { ok: true, kg: 40, reps: 6 }); await junto(casa, a, b); const x = b.ve("vivo");
    expect(hechas(x)).toEqual(["20x8", "40x6", "0x12"]); expect(x.ejercicios[0]).toMatchObject({ nota: "banco en el 2", series: [{ rir: 2 }, {}, {}, {}] }); expect(x.ejercicios[0].series.filter((y) => y.t === "baja")).toHaveLength(1);
  });
  it("quitar una sin hacer no borra la que el otro acaba de hacer; deshacer solo devuelve lo suyo", async () => {
    const { a, casa, b } = await monta(); hace(b, "serie", 0, 0, { ok: true, kg: 20, reps: 8 }); hace(a, "quitaSerie", 0, 0); await junto(casa, a, b); expect(hechas(a.ve("vivo"))[0]).toBe("20x8");
    const antes = hace(a, "quitaSerie", 0, 0); await junto(casa, a, b); hace(b, "serie", 1, 0, { ok: true, kg: 40, reps: 6 }); await junto(casa, a, b); expect(hechas(a.ve("vivo"))).toEqual(["", "40x6"]);
    a.deshaz(antes); await junto(casa, a, b); expect(hechas(b.ve("vivo"))).toEqual(["20x8", "40x6"]);
  });
  it("el entreno siguiente no hereda nada del anterior, ni lo borrado vuelve", async () => {
    const { a, casa, b } = await monta(); hace(a, "serie", 0, 0, { ok: true, kg: 20, reps: 8 }); hace(a, "termina"); await junto(casa, a, b);
    const [k] = Object.entries(a.estado()).find(([q, r]) => q.startsWith("sesion/") && r.v); a.escribe({ [k]: null, vivo: { ...nuevo(), ini: Date.now() } }); await junto(casa, a, b); expect(hechas(b.ve("vivo"))).toEqual(["", ""]);
    hace(b, "serie", 0, 0, { ok: true, kg: 50, reps: 5 }); await junto(casa, a, b); expect(a.ve(k)).toBe(null); expect(hechas(a.ve("vivo"))).toEqual(["50x5", ""]);
  });
  it("a lo loco, dos móviles y la tele, con cortes y recargas: cada serie hecha llega a la sesión", async () => {
    for (let n = 1; n <= 25; n++) {
      await alm("FLUSHALL"); let x = n * 7919; const azar = (m) => (x = (x * 1103515245 + 12345) % 2147483648) % m;
      const { a, casa } = await casaCon({ vivo: nuevo() }), l = [a, await entra(casa)], hice = new Set();
      for (let i = 0; i < 45; i++) {
        const j = azar(2), y = l[j], q = azar(10);
        if (q < 4) { const ei = azar(2), si = y.ve("vivo").ejercicios[ei].series.findIndex((z) => !z.ok); if (si >= 0) { hace(y, "serie", ei, si, { ok: true, kg: 10 + i, reps: 5 }); hice.add(`${ei}/${y.ve("vivo").ejercicios[ei].series[si].i}`); } }
        else if (q < 6) { const v = fusiona({}, await enCasa(casa)).vivo.v, r = await tele(casa, { que: ["hecha", "kg", "ej"][azar(3)], mas: 1, a: azar(2) }); expect(r.ver).toBeTruthy(); const w = fusiona({}, await enCasa(casa)).vivo.v; w.ejercicios.forEach((e, ei) => e.series.forEach((z, si) => z.ok && !v.ejercicios[ei].series.some((u) => u.i === z.i && u.ok) && hice.add(`${ei}/${z.i}`))); }
        else if (q === 6) hace(y, "otraSerie", azar(2)); else if (q === 7) y.corte = ["ida", "vuelta", null, null][azar(4)]; else if (q === 8) { y.cierra(); l[j] = abre(y.D); } else await y.sincroniza();
      }
      const fin = azar(3); if (fin < 2 && hechas(l[fin].ve("vivo")).some(Boolean)) hace(l[fin], "termina"); else await tele(casa, { que: "terminar" });
      l.forEach((y) => { y.corte = null; }); let c = await junto(casa, ...l);
      if (c.vivo.v) { hace(l[0], "termina"); c = await junto(casa, ...l); } // el otro siguió después de guardar: se vuelve a guardar, encima
      const [z, ...mas] = sesiones(c); expect(mas).toEqual([]); const N = ["Press mancuernas", "Remo con barra"];
      const hay = new Set((z?.ejercicios || []).flatMap((e) => e.series.map((u) => `${N.indexOf(e.n)}/${u.i}`))); expect([n, [...hay].sort()]).toEqual([n, [...hice].sort()]);
    }
  }, 60000);
});
