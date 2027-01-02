// Caza de fallos: el puente con la app de Android, la sesión de Mercadona y la copia sin conexión.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { enlaceCuenta, mensajeCuenta } from "../src/lib/cuenta.js";

const lee = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8"), luego = (ms = 0) => new Promise((f) => setTimeout(f, ms));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe("el puente con el móvil", () => {
  it("si dos pantallas preguntan la versión a la vez, las dos la saben", async () => {
    const P = { postMessage: (m) => setTimeout(() => { const { que } = JSON.parse(m); if (que === "hola") P.onmessage({ data: '{"ev":"hola","version":7}' }); if (que === "cuenta") P.onmessage({ data: '{"ev":"cuenta","si":true}' }); }) };
    vi.stubGlobal("window", { hoyApp: P }); vi.stubGlobal("navigator", {}); vi.stubGlobal("document", { querySelector: () => null });
    const n = await import("../src/lib/nativa.js"), a = n.pideVersion(), b = n.pideVersion();
    expect(await Promise.race([Promise.all([a, b]), luego(100)])).toEqual([7, 7]);
    const c = n.cuando1("cuenta"), d = n.cuando1("cuenta"); n.manda("cuenta");
    expect((await Promise.race([Promise.all([c, d]), luego(100)]))?.map((x) => x.si)).toEqual([true, true]);
  });
  it("una pregunta cortada por un emoji se puede mandar a Claude", () => {
    expect(enlaceCuenta(mensajeCuenta("Bien", { modo: "noche", pregunta: "a".repeat(299) + "😀 ¿y tú?" })).entero).toBe(true);
  });
});

describe("la sesión de Mercadona se renueva sola", () => {
  const J = lee("android/app/src/main/java/app/hoy/movil/Renueva.java"), a = J.slice(J.indexOf('PIDE = "') + 7, J.indexOf('})();1"') + 7);
  const codigo = [...a.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join("");
  async function renueva(mientras, status = 200) {
    const m = new Map([["MO-user", JSON.stringify({ uuid: "u", token: "viejo", refreshToken: "r" })]]), w = {};
    const c = { window: w, JSON, localStorage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, fetch: async () => { mientras?.(m); return { ok: status === 200, status, json: async () => ({ access_token: "nuevo", refresh_token: "r2" }) }; } };
    vm.runInNewContext(codigo, c); await luego(5);
    return [w.hoyR, m.has("MO-user") ? JSON.parse(m.get("MO-user")).token : null];
  }
  it("la cambia, o dice que ha caducado", async () => { expect(await renueva()).toEqual(["1", "nuevo"]); expect(await renueva(null, 401)).toEqual(["0", "viejo"]); });
  it("si mientras tanto la borras o pones otra, no la pisa", async () => {
    expect(await renueva((m) => m.delete("MO-user"))).toEqual(["2", null]);
    expect(await renueva((m) => m.set("MO-user", '{"token":"otra"}'))).toEqual(["2", "otra"]);
  });
});

describe("la copia sin conexión", () => {
  const html = (n) => `<script type="module" crossorigin src="/assets/index-${n}.js"></script><link rel="stylesheet" href="/assets/index-${n}.css">`;
  function monta() {
    let oye = {}, puesto = 0; const guardado = new Map(), web = {}, pedidos = [];
    const ruta = (x) => new URL(x.url || x, "https://hoy.test").pathname, una = { match: async (k) => { const g = guardado.get(ruta(k)); return g && new Response(g.t, { status: g.s }); }, put: async (k, r) => { guardado.set(ruta(k), { s: r.status, t: await r.text() }); }, addAll: async (l) => { for (const u of l) await una.put(u, await red(u)); } };
    const red = async (x) => { const u = ruta(x); pedidos.push(u); const r = web[u]; if (r === undefined) throw new TypeError("sin red"); const [s, t, ms] = [r].flat().length > 1 ? r : [200, r]; if (ms) await luego(ms); return new Response(t, { status: s }); };
    // Como el navegador: al abrir la página mira si hay otro sw.js (cada publicación lleva su lista de ficheros) y, si se instala bien, es el que manda.
    const pon = async (n) => { const antes = oye; oye = {}; const l = `/assets/index-${n}.js /assets/index-${n}.css`; corre(lee("public/sw.js").replace("PIEZAS = [], TODOS = []", `PIEZAS = "${l}".split(" "), TODOS = PIEZAS`)); try { await da("install"); puesto = n; } catch { oye = antes; } };
    const corre = (guion) => vm.runInNewContext(guion, { self: { addEventListener: (k, f) => { oye[k] = f; }, skipWaiting() {}, clients: { claim() {} }, registration: {} }, location: { origin: "https://hoy.test" }, URL, Response, Set, Promise, Error, setTimeout: (f, ms) => setTimeout(f, ms / 50), fetch: red,
      caches: { open: async () => una, keys: async () => ["hoy-2"], match: async (k) => { const g = guardado.get(ruta(k)); return g && new Response(g.t, { status: g.s }); } } });
    const da = async (k, x = {}) => { const esp = []; let r; oye[k]({ ...x, waitUntil: (p) => esp.push(p), respondWith: (p) => { r = p; } }); const s = r && (await r), t = s && (await s.text()); await Promise.all(esp); return t; };
    let hay = 0; const publica = (n) => { hay = n; for (const k in web) delete web[k]; Object.assign(web, { "/": html(n), [`/assets/index-${n}.js`]: "js" + n, [`/assets/index-${n}.css`]: "css" + n, "/manifest.webmanifest": "{}", "/icono-192.png": "x" }); };
    return { web, pedidos, publica, instala: () => pon(hay), abre: async () => { const h = await da("fetch", { request: { url: "https://hoy.test/", method: "GET", mode: "navigate" } }); if (hay !== puesto && web["/"]) await pon(hay); return h; }, pide: (u) => da("fetch", { request: { url: "https://hoy.test" + u, method: "GET", mode: "cors" } }).catch(() => null), corta: () => { for (const k in web) delete web[k]; } };
  }
  const entera = async (s) => { const h = await s.abre(); for (const [u] of h.matchAll(/\/assets\/[\w.-]+/g)) if (!(await s.pide(u))) return null; return h; };

  it("abre sin conexión ya desde la segunda vez, aunque la primera no pasara por la copia", async () => { const s = monta(); s.publica(1); await s.instala(); s.corta(); expect(await entera(s)).toBe(html(1)); });
  it("tras publicar, con la red lenta, la próxima vez sin conexión no sale en blanco", async () => {
    const s = monta(); s.publica(1); await s.instala();
    s.publica(2); s.web["/"] = [200, html(2), 100]; // tarda más de lo que se espera
    expect(await s.abre()).toBe(html(1)); // se ve la de antes, y la nueva queda para luego
    s.corta(); expect(await entera(s)).toBe(html(2));
  });
  it("si lo nuevo no llega entero, se queda lo de antes", async () => { const s = monta(); s.publica(1); await s.instala(); s.publica(2); delete s.web["/assets/index-2.js"]; await s.abre(); s.corta(); expect(await entera(s)).toBe(html(1)); });
  it("si el servidor falla, sale la copia", async () => { const s = monta(); s.publica(1); await s.instala(); s.web["/"] = [503, "Error"]; expect(await s.abre()).toBe(html(1)); });
  it("lo que pide la página mientras se guarda la copia se baja una vez", async () => {
    const s = monta(); s.publica(1); await s.instala(); s.publica(2); s.web["/assets/index-2.js"] = [200, "js2", 20]; s.pedidos.length = 0;
    await Promise.all([s.abre(), luego(5).then(() => s.pide("/assets/index-2.js"))]);
    expect(s.pedidos.filter((u) => u === "/assets/index-2.js").length).toBe(1);
  });
});

describe("buzón de avisos", () => {
  it("no borra un aviso hasta que el móvil dice que lo tiene; a la app de antes se le da una vez", async () => {
    const { recoge } = await import("../src/lib/servidor-avisos.js");
    const h = new Map([["k1", JSON.stringify({ t: 1000, a: { titulo: "A" } })]]), app = "a".repeat(32);
    const redis = { hgetall: async () => Object.fromEntries(h), hdel: async (_, ...k) => k.forEach((x) => h.delete(x)) };
    const [x] = await recoge(redis, app, 2000, []); expect(x).toMatchObject({ titulo: "A", visto: "1000.k1" }); expect(h.size).toBe(1);
    expect(await recoge(redis, app, 2000, [])).toHaveLength(1); expect(await recoge(redis, app, 2000, [x.visto])).toEqual([]); expect(h.size).toBe(0);
    h.set("k2", JSON.stringify({ t: 1000, a: { titulo: "B" } })); expect(await recoge(redis, app, 2000)).toEqual([{ titulo: "B" }]); expect(h.size).toBe(0);
  });
});
