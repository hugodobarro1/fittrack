import { afterEach, describe, expect, it, vi } from "vitest";
import { codigo, cuadra, deCantidad, deOFF, nombreProducto, numero } from "../src/lib/producto.js";
import { producto } from "../src/lib/servidor-super.js";
import { cambiaSuelto, deSiempre, descomer, otraCosa, suelto } from "../src/lib/hacer.js";
import { extras, llevas } from "../src/lib/motor.js";
import { usa } from "../src/lib/claude-casa.js";
import { informe } from "../src/lib/plan.js";

const R = (o) => Object.fromEntries(Object.entries(o).map(([k, v], i) => [k, { v, t: i + 1 }])), EAN = "8400000000017", F = "2026-03-10";
// Producto inventado, con la forma de la API v2.
const off = (p = {}, n = {}) => ({ code: EAN, status: 1, product: { code: EAN, product_name: "Oat biscuits", product_name_es: "Galletas de avena", brands: "Marca Inventada,Otra", serving_size: "30 g", serving_quantity: "30", serving_quantity_unit: "g", nutriments: { "energy-kcal_100g": 450, energy_100g: 1883, proteins_100g: 8, carbohydrates_100g: "62", fat_100g: 18, fiber_100g: 7, ...n }, ...p } });
const almacen = () => { const m = new Map(), ex = {}; return { m, ex, get: async (k) => m.get(k) ?? null, set: async (k, v, o) => { m.set(k, v); ex[k] = o.ex; } }; };
afterEach(() => vi.unstubAllGlobals());

describe("códigos de barras", () => {
  it("acepta los tres formatos y comprueba el dígito de control", () => {
    expect(codigo("4006381333931")).toBe("4006381333931"); expect(codigo("96385074")).toBe("96385074");
    expect(codigo("036000291452")).toBe("0036000291452"); expect(codigo("4 006381-333931")).toBe("4006381333931");
    for (const x of ["4006381333932", "96385075", "036000291453", "123", "", null, "../../etc", "40063813339310"]) expect(codigo(x)).toBe(null);
  });
  it("lee el producto: nombre en español, marca, ración y valores", () => { expect(deOFF(off(), EAN)).toEqual({ n: "Galletas de avena", marca: "Marca Inventada", kcal: 450, p: 8, c: 62, g: 18, fib: 7, racion: 30 }); });
  it("sin kcal las saca de los kJ, y lo que falta no es cero", () => {
    expect(deOFF(off({}, { "energy-kcal_100g": undefined }), EAN).kcal).toBeCloseTo(450, 0);
    const x = deOFF(off({}, { "energy-kcal_100g": undefined, energy_100g: undefined, fat_100g: "" }), EAN); expect("kcal" in x).toBe(false); expect("g" in x).toBe(false);
  });
  it("distingue ml y g, y no se fía de lo que llega", () => {
    expect(deOFF(off({ serving_quantity_unit: undefined, serving_size: "1 vaso (250 ml)", serving_quantity: undefined }), EAN)).toMatchObject({ ml: true, racion: 250 });
    const x = deOFF(off({ product_name_es: "<b>Zu\u202emo\u0000</b> " + "a".repeat(400), brands: { a: 1 }, serving_quantity: -3, serving_size: 7 }, { proteins_100g: -2, carbohydrates_100g: 4000, fat_100g: { x: 1 } }), EAN);
    expect(x.n.length).toBeLessThanOrEqual(80); expect(x.n).not.toMatch(/[<>\u0000\u202e]/); for (const k of ["p", "c", "g", "marca", "racion"]) expect(k in x, k).toBe(false);
    expect(deOFF(off({ code: "4006381333931" }), EAN)).toBe(null); expect(deOFF({ status: 0 }, EAN)).toBe(null); expect(deOFF(null, EAN)).toBe(null);
  });
  it("ve cuándo las calorías no cuadran", () => { expect(cuadra({ kcal: 450, p: 8, c: 62, g: 18, fib: 7 })).toBe(true); expect(cuadra({ kcal: 45, p: 8, c: 62, g: 18 })).toBe(false); expect(cuadra({ kcal: 0, p: 0, c: 0, g: 0 })).toBe(true); });
  it("calcula la cantidad y entiende los números", () => {
    expect(deCantidad({ kcal: 450, p: 8, g: 18 }, 30)).toEqual({ kcal: 135, p: 2.4, g: 5.4 });
    expect([numero("12,5"), numero("1.200"), numero("0"), numero(""), numero("unas 20"), numero("-4")]).toEqual([12.5, 1200, 0, null, null, null]);
    expect(nombreProducto({ n: "Galletas", marca: "Uno" })).toBe("Galletas (Uno)");
  });
  it("pregunta una vez, guarda 30 días y distingue no está de no responde", async () => {
    const f = vi.fn(async () => Response.json(off())), r = almacen(); vi.stubGlobal("fetch", f);
    const a = await producto(r, { codigo: EAN }); expect(a.producto.n).toBe("Galletas de avena"); expect(await producto(r, { codigo: EAN })).toEqual(a); expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toMatch(`/api/v2/product/${EAN}.json?fields=code,`); expect(Object.values(r.ex)).toEqual([30 * 86400]);
    const falla = async (x) => { vi.stubGlobal("fetch", async () => { if (x instanceof Error) throw x; return x; }); return producto(almacen(), { codigo: EAN }).catch((e) => e.codigo); };
    expect(await falla(Response.json({ status: 0 }, { status: 404 }))).toBe("producto-no-esta"); expect(await falla(Response.json({ status: 0 }))).toBe("producto-no-esta");
    expect(await falla(new Response("<html>"))).toBe("productos-no-responde"); expect(await falla(new Response("", { status: 503 }))).toBe("productos-no-responde"); expect(await falla(new Error("timeout"))).toBe("productos-no-responde");
    expect(await producto(r, { codigo: "123" }).catch((e) => e.estado)).toBe(400); expect(await producto(r, { codigo: { a: 1 } }).catch((e) => e.estado)).toBe(400);
  });
});

describe("fuera del menú", () => {
  it("lo de siempre: lo último, sin repetir, sin platos del menú ni comidas a ojo", () => {
    const Q = R({ "extra/2026-03-01/a": { n: "Café con leche", kcal: 90, p: 4, c: 7, g: 5, fib: 0 }, "extra/2026-03-05/b": { n: "CAFE con  leche ", kcal: 110, p: 5, c: 8, g: 6, fib: 0 }, "comido/2026-03-04/Cena": { n: "Tortilla", m: { kcal: 300, p: 20, c: 2, g: 22, fib: 0 } },
      "comido/2026-03-06/Cena": { r: "x", m: { kcal: 1 } }, "comido/2026-03-07/Cena": { n: "Cena fuera", fuera: "normal", m: { kcal: 850 } }, "extra/2026-03-08/c": { n: "Algo", kcal: 0, p: 0, c: 0, g: 0, fib: 0 }, "extra/2026-03-09/d": null });
    expect(deSiempre(Q)).toEqual([{ n: "CAFE con  leche ", kcal: 110, p: 5, c: 8, g: 6, fib: 0 }, { n: "Tortilla", kcal: 300, p: 20, c: 2, g: 22, fib: 0 }]);
    expect(deSiempre(R(Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`extra/${F}/${i}`, { n: "x" + i, kcal: 5 }]))))).toHaveLength(6);
  });
  it("en lugar de una comida, solo si no está marcada", () => {
    const x = { n: "Pizza", kcal: 900, p: 30 }, c = otraCosa({}, F, x, "Cena"); expect(c).toEqual({ [`comido/${F}/Cena`]: { n: "Pizza", m: { kcal: 900, p: 30 } } });
    const Q = R(c); expect(otraCosa(Q, F, x, "Cena")).toBe(null); expect(llevas(Q, F)).toMatchObject({ kcal: 900, p: 30, c: 0 }); expect(descomer(Q, F, "Cena")).toEqual({ [`comido/${F}/Cena`]: null });
    const k = `comido/${F}/Cena`, s = suelto(Q, k); expect(s).toMatchObject({ n: "Pizza", kcal: 900, slot: "Cena", f: F }); expect(cambiaSuelto(Q, k, { n: "Pizza", kcal: 450 })).toEqual({ [k]: { n: "Pizza", m: { kcal: 450 } } });
  });
  it("lo que no se sabe no rompe el informe ni lo que lee Claude", () => {
    const Q = R(otraCosa({}, F, { n: "Tapa", kcal: 200 })); expect(extras(Q, F)).toHaveLength(1);
    expect(informe(Q, F)).not.toMatch(/NaN|undefined/); expect(usa("mira", { que: "dia", fecha: F }, Q, { hoy: F }).texto).toMatch(/Tapa, 200 kcal, proteína sin saber/);
  });
  it("Claude apunta los gramos que calcula, para poder ajustar la ración", () => {
    const r = usa("apunta_comida", { fecha: F, nombre: "Paella", kcal: 600, p: 25, c: 80, g: 18, gramos: 350 }, {}, { hoy: F }); expect(Object.values(r.cambios)[0]).toEqual({ n: "Paella", kcal: 600, p: 25, c: 80, g: 18, fib: 0, gr: 350 });
  });
});
