import { afterEach, describe, expect, it, vi } from "vitest";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { BUSCA, cesta, claveEleccion, conApp, cpBueno, cuantos, deCarrefour, deMercadona, enlace, pedidoDe, TIENDAS, vale } from "../src/lib/super.js";
import { precios } from "../src/lib/servidor-super.js";
import { llega } from "../src/lib/hacer.js";

const R = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 1 }]));
const cosa = (id, falta) => ({ clave: "a:" + id, id, n: ALIMENTOS[id].n, falta, env: 1 });
const p = (id, n, precio, x = {}) => ({ id, n, precio, url: "", ...x });
// Formas leídas en el código de otros clientes de las tiendas.
const gamba = { id: "24147", display_name: "Gamba", price_instructions: { bulk_price: "12.95", unit_price: "1282.05", size_format: "kg", selling_method: 1, min_bunch_amount: 0.15, increment_bunch_amount: 0.15 } };

describe("súper online", () => {
  it("sabe buscar todo lo que puede salir en la lista", () => { for (const [id, a] of Object.entries(ALIMENTOS)) if (!a.casero) expect(BUSCA[id], id).toBeTruthy(); });
  it("a granel usa el precio por kilo, no el inventado por unidad", () => { const g = deMercadona(gamba); expect(g).toMatchObject({ precio: 12.95, g: 1000, paso: 0.15, peso: true }); expect(cuantos({ clave: "a:x", falta: 400 }, g)).toBe(0.45); });
  it("lee las dos tiendas", () => {
    expect(deMercadona({ id: 1, display_name: "Leche entera", price_instructions: { unit_price: "5.76", unit_size: 6, size_format: "l" } })).toMatchObject({ id: "1", precio: 5.76, g: 6000 });
    expect(deCarrefour({ product_id: "9", display_name: "Huevos", active_price: 5.25, measure_unit: "docena", unit_conversion_factor: 2, urls: { food: "/supermercado/x/R-9/p" } })).toMatchObject({ ud: 24, url: "https://www.carrefour.es/supermercado/x/R-9/p" });
  });
  it("no cuela lo que solo se parece", () => { expect(vale(cosa("leche"), p("1", "Leche entera en polvo", 2))).toBe(false); expect(vale(cosa("pollo"), p("1", "Pechuga de pavo", 2))).toBe(false); expect(vale({ clave: "m:1", n: "Papel higiénico", mano: true }, p("1", "Papel higiénico 12 rollos", 4))).toBe(true); });
  it("compra lo justo, respeta lo elegido y suma el envío", () => {
    const x = cosa("arroz", 1000), ps = [p("caro", "Arroz redondo", 3, { g: 1000 }), p("bueno", "Arroz redondo", 1.2, { g: 1000 })];
    const c = cesta({}, "mercadona", [x, cosa("miel", 10)], { "a:arroz": ps });
    expect(c.lineas[0].p.id).toBe("bueno"); expect(c.faltan).toHaveLength(1); expect(c.total).toBeCloseTo(1.2 + TIENDAS.mercadona.envio, 5); expect(c.corto).toBe(58.8);
    expect(cesta(R({ [claveEleccion("mercadona", x)]: { id: "caro" } }), "mercadona", [x], { "a:arroz": ps }).productos).toBe(3);
    expect(cesta({}, "mercadona", [x], { "a:arroz": ps }, { "a:arroz": 0 }).productos).toBe(0);
    expect(decodeURIComponent(enlace(c))).toContain("?hoy=bueno*1");
    expect(conApp(c, "https://x.es/hoy.apk")).toBe("intent://carrito?l=bueno*1#Intent;scheme=hoy;package=app.hoy.movil;S.browser_fallback_url=https%3A%2F%2Fx.es%2Fhoy.apk;end");
  });
  it("al llegar, todo a la despensa y fuera de la lista", () => {
    const c = cesta({}, "mercadona", [cosa("arroz", 1500), { clave: "m:z", id: "z", n: "Café", mano: true }], { "a:arroz": [p("1", "Arroz", 1, { g: 1000 })], "m:z": [p("2", "Café molido", 3)] });
    const r = llega(R({ ...pedidoDe(c, "2027-01-02"), "compra/z": { n: "Café" }, "despensa/arroz": { g: 100 } }));
    expect(r["despensa/arroz"].g).toBe(2100); expect(r["compra/z"].ok).toBeTruthy(); expect(r["super/pedido"]).toBe(null);
  });
  it("solo acepta códigos postales de España", () => { expect(cpBueno("28013")).toBe(true); for (const x of ["", "99999", "2801", "28013a", null]) expect(cpBueno(x)).toBe(false); });
});
describe("el servidor del súper", () => {
  afterEach(() => vi.unstubAllGlobals());
  const alm = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, set: async (k, v) => m.set(k, v) }; };
  it("pregunta una vez y recuerda", async () => {
    const f = vi.fn(async (u) => (String(u).includes("postal") ? new Response("", { headers: { "x-customer-wh": "mad1" } }) : Response.json({ results: [{ hits: [gamba] }] })));
    vi.stubGlobal("fetch", f);
    const r = alm(), b = { tienda: "mercadona", cp: "28013", busca: [{ k: "a:x", q: "gamba" }] };
    expect((await precios(r, b)).res["a:x"][0].id).toBe("24147"); await precios(r, b); expect(f).toHaveBeenCalledTimes(2);
  });
  it("si la tienda no deja, lo dice; y no acepta cualquier cosa", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 403 }));
    const b = { tienda: "carrefour", cp: "28013", busca: [{ k: "a", q: "b" }] };
    await expect(precios(alm(), b)).rejects.toMatchObject({ codigo: "tienda-no-deja" });
    for (const x of [{ tienda: "constructor" }, { cp: "1/../" }, { busca: [] }]) await expect(precios(alm(), { ...b, ...x })).rejects.toMatchObject({ estado: 400 });
  });
});
