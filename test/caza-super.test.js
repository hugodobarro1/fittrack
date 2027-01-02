import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { cesta, claveEleccion, deMercadona, pase, pedidoDe } from "../src/lib/super.js";
import { precios } from "../src/lib/servidor-super.js";
import { llega } from "../src/lib/hacer.js";

const R = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 1 }]));
const cosa = (id, falta, env = 1) => ({ clave: "a:" + id, id, n: ALIMENTOS[id].n, falta, env });
const p = (id, n, precio, x = {}) => ({ id, n, precio, url: "", ...x });
const hit = (x = {}, i = {}) => ({ id: "62228", display_name: "Filetes de merluza ultracongelados", published: true, status: null, ...x, price_instructions: { unit_price: "5.15", unit_size: 0.6, size_format: "kg", selling_method: 0, ...i } });

describe("lo que se pide es lo que llega", () => {
  it("dos cosas de la lista con el mismo producto suman sus cantidades", () => {
    const n = [p("10379", "Naranja de mesa", 0.6, { g: 310 })], c = cesta({}, "mercadona", [cosa("naranja", 1800), cosa("fruta", 1500)], { "a:naranja": n, "a:fruta": n });
    expect(c.lineas.map((y) => y.n)).toEqual([6, 5]); expect(pase(c)).toBe("10379*11");
    const k = [p("7", "Naranjas", 2, { g: 1000, paso: 0.1, min: 0.1 })]; expect(pase(cesta({}, "mercadona", [cosa("naranja", 100), cosa("fruta", 200)], { "a:naranja": k, "a:fruta": k }))).toBe("7*0.3"); // y no 0,30000000000000004
  });
  it("el congelado que solo trae el peso escurrido también se mide", () => {
    const m = deMercadona(hit({}, { unit_size: null, drained_weight: 0.6 })); expect(m.g).toBe(600);
    expect(cesta({}, "mercadona", [cosa("merluza", 600, 2)], { "a:merluza": [m] }).lineas[0].n).toBe(1);
  });
  it("lo agotado no entra en la cesta ni en el total", () => { expect(deMercadona(hit())).toBeTruthy(); expect(deMercadona(hit({ published: false }))).toBe(null); expect(deMercadona(hit({ status: "temporarily_unavailable" }))).toBe(null); });
  it("si lo que elegiste ya no sale, se dice cuál era; y sin precio no va a 0 €", () => {
    const x = cosa("arroz", 1000), Q = R({ [claveEleccion("mercadona", x)]: { id: "9", n: "Arroz redondo de siempre" } }), va = p("1", "Arroz redondo", 1.2, { g: 1000 });
    expect(cesta(Q, "mercadona", [x], { "a:arroz": [va] }).lineas[0]).toMatchObject({ p: { id: "1" }, sin: "Arroz redondo de siempre" });
    expect(cesta(Q, "mercadona", [x], { "a:arroz": [va, p("9", "Arroz redondo de siempre", 0, { g: 1000 })] }).productos).toBe(1.2);
    expect(cesta(Q, "mercadona", [x], { "a:arroz": [va, p("9", "Arroz redondo de siempre", 2, { g: 1000 })] }).lineas[0]).toMatchObject({ p: { id: "9" }, sin: undefined });
  });
  it("si la tienda no dice el tamaño, a la despensa van todos los envases, no uno", () => {
    const c = cesta({}, "mercadona", [cosa("arroz", 3000, 3)], { "a:arroz": [p("1", "Arroz redondo", 1)] }); expect(c.lineas[0].n).toBe(3);
    expect(llega(R(pedidoDe(c, "2027-01-02")))["despensa/arroz"].g).toBe(3 * ALIMENTOS.arroz.env.g);
  });
});

describe("la tienda contesta raro", () => {
  afterEach(() => vi.unstubAllGlobals());
  const alm = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, set: async (k, v) => m.set(k, v) }; };
  const pide = async (tienda, r, x) => { vi.stubGlobal("fetch", async (u) => (String(u).includes("postal") ? new Response("", { headers: { "x-customer-wh": "mad1" } }) : typeof x === "string" ? new Response(x) : Response.json(x))); return precios(r, { tienda, cp: "28001", busca: [{ k: "a", q: "leche" }] }); };
  it("si cambia de forma dice que no contesta, y no lo recuerda tres horas", async () => {
    for (const [t, l] of [["mercadona", [{}, { results: [{}] }, "<html>"]], ["carrefour", [{}, { catalog: {} }, "<html>"]]]) for (const x of l) { const r = alm(); await expect(pide(t, r, x)).rejects.toMatchObject({ codigo: "tienda-no-responde" }); expect([...r.m.keys()].some((k) => k.includes("precios"))).toBe(false); }
  });
  it("no encontrar nada vale, pero no se guarda: a la siguiente se vuelve a mirar", async () => {
    const r = alm(); expect((await pide("mercadona", r, { results: [{ hits: [] }] })).res.a).toEqual([]); expect((await pide("mercadona", r, { results: [{ hits: [hit()] }] })).res.a).toHaveLength(1);
  });
});

// Los ayudantes, con una página de mentira: lo justo para ver qué acaba en el carrito.
function pagina(url, guardado = {}) {
  const nodo = () => { const n = { style: {}, hijos: [], setAttribute() {}, append(...l) { n.hijos.push(...l); l.forEach((x) => { x.isConnected = true; }); }, remove() { n.quitado = true; n.isConnected = false; }, getClientRects: () => [1] }; let t = ""; Object.defineProperty(n, "textContent", { get: () => t + n.hijos.map((h) => h.textContent).join(" "), set: (x) => { t = x; n.hijos = []; } }); return n; };
  const m = new Map(Object.entries(guardado).map(([k, v]) => [k, JSON.stringify(v)])), u = new URL(url), body = nodo(), W = { visualViewport: null };
  W.window = W.top = W;
  const loc = { href: u.href, pathname: u.pathname, ido: [], replace: (x) => loc.ido.push(x), assign: (x) => loc.ido.push(x), reload() {} };
  return { m, loc, body, lee: (k) => JSON.parse(m.get(k) ?? "null"), botones: {},
    corre(f, fetch) {
      const document = { readyState: "complete", body, createElement: nodo, querySelector: () => null, querySelectorAll: (s) => (s.startsWith("button.add-to-cart") && this.boton ? [this.boton] : []), addEventListener() {} };
      const g = { window: W, document, location: loc, history: { replaceState() {} }, localStorage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }, screen: { width: 400 }, innerWidth: 400, fetch, setTimeout: (x, _ms, ...a) => setTimeout(x, 0, ...a) };
      new Function(...Object.keys(g), readFileSync(new URL("../public/" + f, import.meta.url), "utf8"))(...Object.values(g));
    } };
}
const espera = (ms = 60) => new Promise((f) => setTimeout(f, ms));
describe("los ayudantes del carrito", () => {
  const sesion = { "MO-user": { uuid: "u", token: `a.${btoa(JSON.stringify({ exp: 4e9 }))}.c` } };
  const tienda = (falla) => { const c = { id: "c", version: 1, lines: [] }; return [c, async (_u, o) => { if (o.method !== "PUT") return Response.json(c); if (falla) return new Response("{}", { status: 500 }); c.lines = JSON.parse(o.body).lines.map((l) => ({ quantity: l.quantity, product: { id: l.product_id } })); return Response.json(c); }]; };
  it("el aviso de un carrito anterior no tapa la lista nueva", async () => {
    const [c, f] = tienda(), P = pagina("https://tienda.mercadona.es/?hoy=7*2", { ...sesion, "hoy:hecho": { ok: 3, no: 0 } }); P.corre("hoy-carrito.user.js", f); await espera();
    expect(c.lines).toEqual([{ quantity: 2, product: { id: "7" } }]); expect(P.lee("hoy:hecho")).toMatchObject({ ok: 1, no: 0 });
  });
  it("si falla y lo cierras, no se mete después por su cuenta", async () => {
    const [, f] = tienda(true), P = pagina("https://tienda.mercadona.es/?hoy=7*2", sesion); P.corre("hoy-carrito.user.js", f); await espera();
    const caja = P.body.hijos.at(-1); expect(caja.textContent).toMatch("No he podido"); expect(P.lee("hoy:lista")).toBeTruthy();
    caja.hijos.find((x) => x.textContent === "Cerrar").onclick(); expect(P.lee("hoy:lista")).toBe(null);
  });
  it("Carrefour: si caduca la sesión a medias, al volver a entrar repite el producto en vez de saltárselo", async () => {
    const e = { l: [["uno/R-1", 1]], i: 0, no: [], t: Date.now(), voy: 0 }, usa = (user) => async (u) => Response.json(u.includes("header") ? { user } : { food: {} });
    const P = pagina("https://www.carrefour.es/supermercado/uno/R-1/p", { "hoy:lista": e }); P.corre("hoy-carrefour.js", usa({})); await espera(20); expect(P.lee("hoy:lista").voy).toBe(undefined);
    const Q = pagina("https://www.carrefour.es/supermercado", { "hoy:lista": P.lee("hoy:lista") }); Q.corre("hoy-carrefour.js", usa({ email: "x" })); await espera(20); expect(Q.loc.ido).toEqual(["/supermercado/uno/R-1/p"]); expect(Q.lee("hoy:lista").no).toEqual([]);
  });
  it("Carrefour: si la tienda tarda en apuntarlo, no se pulsa otra vez", async () => {
    const e = { l: [["uno/R-1", 1]], i: 0, no: [], t: Date.now() }, P = pagina("https://www.carrefour.es/supermercado/uno/R-1/p", { "hoy:lista": e }); let pulsado = 0, mira = 0;
    P.boton = { click: () => { pulsado++; }, getClientRects: () => [1] };
    P.corre("hoy-carrefour.js", async (u) => Response.json(u.includes("header") ? { user: { email: "x" } } : { food: { items: [{ products: pulsado && ++mira > 8 ? [{ product_id: "1", units: pulsado }] : [] }] } })); await espera(150);
    expect(pulsado).toBe(1); expect(P.body.hijos.at(-1).textContent).toMatch("Tu carrito está listo");
  });
  it("siguen acabando con su marca", () => { for (const f of ["hoy-carrito.user.js", "hoy-carrefour.js", "hoy-ordenador.js"]) expect(readFileSync(new URL("../public/" + f, import.meta.url), "utf8").trim().endsWith("// hoy:ayudante")).toBe(true); });
});
