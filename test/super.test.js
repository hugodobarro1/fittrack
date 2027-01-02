import { afterEach, describe, expect, it, vi } from "vitest";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { BUSCA, busquedas, nombres, parecidos, pase, cesta, claveEleccion, conApp, contesta, cpBueno, cuantos, deCarrefour, deMercadona, enlace, pedidoDe, TIENDAS, vale } from "../src/lib/super.js";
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
    expect(conApp(c, "https://x.es/hoy.apk")).toBe("intent://carrito?t=mercadona&l=bueno*1#Intent;scheme=hoy;package=app.hoy.movil;S.browser_fallback_url=https%3A%2F%2Fx.es%2Fhoy.apk;end");
  });
  it("a Carrefour le pasa la dirección de cada producto, y nada raro", () => {
    const x = cosa("arroz", 1000), c = (url) => cesta({}, "carrefour", [x], { "a:arroz": [p("1", "Arroz redondo", 1, { g: 1000, url })] });
    expect(pase(c("https://www.carrefour.es/supermercado/arroz-redondo-1-kg/R-VC4A-1/p"))).toBe("arroz-redondo-1-kg/R-VC4A-1*1");
    expect(pase(c("https://www.carrefour.es/supermercado"))).toBe("");
  });
  it("propone la oferta, no la cuela, y dura lo que dura el precio", () => {
    const x = cosa("arroz", 1000), ps = [p("a", "Arroz redondo", 1.5, { g: 1000 }), p("b", "Arroz redondo bueno", 1.2, { g: 1000, antes: 2 }), p("c", "Arroz redondo mini", 1, { g: 500, antes: 2 })];
    const ve = (o, l = ps) => cesta(R(o), "mercadona", [x], { "a:arroz": l }), c = ve({});
    expect(c.lineas[0].p.id).toBe("a"); expect(c.ofertas).toHaveLength(1); expect(c.ofertas[0]).toMatchObject({ p: { id: "b" }, ahorro: 0.3 });
    const si = contesta("mercadona", c.ofertas[0], true), d = ve(si);
    expect(d.lineas[0].p.id).toBe("b"); expect(d.ofertas).toHaveLength(0); expect(d.productos).toBe(1.2);
    expect(ve(si, [ps[0], { ...ps[1], precio: 2, antes: undefined }]).lineas[0].p.id).toBe("a");
    const no = ve(contesta("mercadona", c.ofertas[0], false)); expect(no.lineas[0].p.id).toBe("a"); expect(no.ofertas).toHaveLength(0);
  });
  it("lee el precio de antes solo si era más alto", () => {
    const m = (previous_unit_price) => deMercadona({ id: 1, display_name: "x", price_instructions: { unit_price: "4.30", previous_unit_price, unit_size: 3, size_format: "kg" } }).antes;
    expect(m("        5.30")).toBe(5.3); expect(m("4.00")).toBe(undefined); expect(m(null)).toBe(undefined);
    expect(deCarrefour({ product_id: "1", display_name: "x 1 kg", active_price: 1.79, list_price: 2.48 }).antes).toBe(2.48);
  });
  it("enseña también otros tipos, sin ponerlos solos", () => {
    const x = cosa("alubias", 500), ps = [p("1", "Alubia blanca", 2.45, { g: 1000 }), p("2", "Alubia pinta", 2.3, { g: 1000 }), p("3", "Alubia cocida roja", 1.2, { g: 570 }), p("4", "Lenteja pardina", 1)];
    expect(parecidos(x, ps).map((y) => y.id)).toEqual(["2", "3"]); expect(cesta({}, "mercadona", [x], { "a:alubias": ps }).lineas[0].p.id).toBe("1");
    const R1 = R({ [claveEleccion("mercadona", x)]: { id: "9", q: "fabes" } });
    expect(busquedas([x], R1, "mercadona").map((y) => y.q)).toContain("fabes"); expect(busquedas([x], R1, "carrefour").map((y) => y.q)).not.toContain("fabes");
  });
  it("sabe que plátano y banana son lo mismo", () => {
    const mano = (n) => ({ clave: "m:1", n, mano: true }), b = p("1", "Banana a granel 1 Kg aprox", 1.3);
    expect(vale(cosa("platano"), b)).toBe(true); expect(vale(mano("Plátanos"), b)).toBe(true); expect(vale(mano("bananas"), p("2", "Plátano de Canarias IGP", 2))).toBe(true);
    expect(busquedas([mano("Bananas")]).map((x) => x.q)).toEqual(["platano", "banana"]);
    expect(vale(mano("papel de baño"), p("3", "Papel higiénico 12 rollos", 4))).toBe(true); expect(nombres("Café")).toEqual(["cafe"]);
    expect(vale(mano("Café"), p("4", "Papel higiénico", 4))).toBe(false);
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
  it("junta lo encontrado con varios nombres, sin repetir", async () => {
    const h = (id) => ({ id, display_name: "P" + id, price_instructions: { unit_price: "1" } });
    vi.stubGlobal("fetch", async (u) => (String(u).includes("postal") ? new Response("", { headers: { "x-customer-wh": "mad1" } }) : Response.json({ results: [{ hits: [h(1), h(2)] }, { hits: [h(3), h(1)] }] })));
    expect((await precios(alm(), { tienda: "mercadona", cp: "28013", busca: [{ k: "a", q: "banana" }, { k: "a", q: "platano" }] })).res.a.map((x) => x.id)).toEqual(["1", "3", "2"]);
  });
  it("si la tienda no deja, lo dice; y no acepta cualquier cosa", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 403 }));
    const b = { tienda: "carrefour", cp: "28013", busca: [{ k: "a", q: "b" }] };
    await expect(precios(alm(), b)).rejects.toMatchObject({ codigo: "tienda-no-deja" });
    for (const x of [{ tienda: "constructor" }, { cp: "1/../" }, { busca: [] }]) await expect(precios(alm(), { ...b, ...x })).rejects.toMatchObject({ estado: 400 });
  });
});
