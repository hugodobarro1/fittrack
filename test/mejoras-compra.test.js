import { afterEach, describe, expect, it, vi } from "vitest";
import * as M from "../src/lib/motor.js";
import * as H from "../src/lib/hacer.js";
import { avisos } from "../src/lib/motor.js";
import { alimentoDe, envases, pasilloDe, seAcaba } from "../src/lib/despensa.js";
import { masDias } from "../src/lib/fecha.js";
import { pedidoDe } from "../src/lib/super.js";

const HOY = "2027-03-06"; // sábado
const con = (x = {}) => Object.fromEntries(Object.entries({ "cfg/perfil": { edad: 30, altura: 175, peso: 75, meta: 75, actividad: 1.5 }, ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => ["menu/" + masDias(HOY, i), { Desayuno: "avenaPlatano", Comida: "pomodoro", Merienda: "quesoFruta", Cena: i === 5 ? "salmonArroz" : "tortilla" }])), ...x }).map(([k, v]) => [k, { v, t: 1 }]));
const mas = (R, c) => ({ ...R, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: 2 }])) });
const de = (R, id, hoy = HOY) => M.compra(R, hoy).find((x) => x.id === id);
afterEach(() => vi.useRealTimers());
const reloj = (f, h = 10) => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${f}T${String(h).padStart(2, "0")}:00:00`)); };

describe("la compra", () => {
  it("para es el día en que se acaba, no el primero en que se usa", () => {
    const dia = M.raciones(con(), HOY).Desayuno.dia.platano;
    expect(de(con(), "platano").para).toBe(HOY);
    expect(de(con({ "despensa/platano": { g: dia * 3 } }), "platano").para).toBe(masDias(HOY, 3));
    const R = con(Object.fromEntries(M.compra(con(), HOY).map((x) => ["despensa/" + x.id, { g: x.g * 0.6 }])));
    expect(M.compra(R, HOY).length).toBeGreaterThan(3);
    expect(avisos(R, new Date(HOY + "T18:00:00")).some((a) => a.k === "falta")).toBe(false);
  });
  it("lo fresco que se usa tarde se congela, y la noche antes se saca", () => {
    reloj(HOY);
    const x = de(con(), "salmon");
    expect(x.frio).toBe("lo usas el jueves: congélalo");
    const R = mas(con(), H.comprado(con(), x));
    expect(M.sacarFresco(R, masDias(HOY, 4))).toEqual(["salmón"]);
    expect(M.sacarFresco(R, masDias(HOY, 3))).toEqual([]);
    expect(M.sacarFresco(mas(con(), { "despensa/salmon": { g: 400 } }), masDias(HOY, 4))).toEqual([]); // sin saber cuándo se compró, nada
  });
  it("«se ha acabado» vacía la despensa y vuelve a la lista con su cantidad", () => {
    reloj(HOY);
    const R = con({ "despensa/aceite": { g: 2000 } });
    expect(de(R, "aceite")).toBeUndefined();
    const R2 = mas(R, H.apuntaCompra(R, ["Se ha acabado el aceite"]));
    expect(de(R2, "aceite")).toMatchObject({ pasillo: "Despensa", para: HOY });
    expect(M.compra(R2, HOY).some((x) => x.mano)).toBe(false);
    expect(H.apuntaCompra(R2, ["Aceite"])).toBe(null); // ya está
    expect(seAcaba("no queda leche ni pan")).toEqual(["Leche", "Pan"]);
    expect(seAcaba("llamar a mamá")).toBe(null);
  });
  it("conoce los alimentos y los pasillos", () => {
    expect(["2 kg de tomates", "leche", "Huevos", "aceite de oliva", "nueces", "tomate frito", "ternera", "papel higiénico"].map(alimentoDe)).toEqual(["tomate", "leche", "huevo", "aceite", "nueces", null, null, null]);
    expect(["Café", "papel higiénico", "2 kg de tomates", "pasta de dientes", "mantequilla"].map(pasilloDe)).toEqual(["Despensa", "Otros", "Fruta y verdura", "Otros", "Lácteos y huevos"]);
    expect([envases("calabacin", 2), envases("yogur", 2), envases("pan", 2), envases("triturado", 3), envases("fruta", 2), envases("patata", 1), envases("huevo", 1), envases("ternera", 3)]).toEqual(["4 unidades", "8 unidades", "2 barras", "3 botes de 800 g", "2 kg", "3 kg", "12 unidades", "3 × 400 g"]);
  });
  it("lo marcado se puede devolver, con lo que se cogió de verdad", () => {
    reloj(HOY);
    let R = con({ "compra/z": { n: "Café" }, "despensa/platano": { g: 100 } });
    R = mas(R, H.comprado(R, de(R, "platano"), 400));
    R = mas(R, H.comprado(R, M.compra(R, HOY).find((x) => x.mano)));
    expect(M.despensa(R, "platano")).toBe(500);
    expect(H.cesta(R).map((x) => x.n)).toEqual(["Plátano", "Café"]);
    R = mas(R, H.devuelve(R, 0)); R = mas(R, H.devuelve(R, 0));
    expect(M.despensa(R, "platano")).toBe(100);
    expect(M.compra(R, HOY).some((x) => x.n === "Café")).toBe(true);
    expect(H.cesta(R)).toEqual([]);
    const a = de(R, "avena"), T = mas(R, H.yaTengo(R, a));
    expect(M.despensa(T, "avena") % 1000).toBe(0);
    expect(de(T, "avena", masDias(HOY, 2))).toBeUndefined();
  });
  it("lo pedido sale de la lista hasta que llega, y no suma dos veces", () => {
    reloj(HOY);
    const R = con({ "compra/z": { n: "Café" } }), x = de(R, "platano");
    const P = mas(R, pedidoDe({ t: "mercadona", total: 9, lineas: [{ x, n: x.env, p: { g: 720 } }, { x: M.compra(R, HOY).find((y) => y.mano), n: 1, p: {} }] }, HOY));
    expect(de(P, "platano")).toBeUndefined();
    expect(M.compra(P, HOY).length).toBe(M.compra(R, HOY).length - 2);
    expect(M.despensa(mas(P, H.llega(P)), "platano")).toBe(x.env * 720);
    expect(de(mas(P, { "super/pedido": null }), "platano")).toBeTruthy();
  });
  it("en pausa, la creatina es para el día en que se empieza", () => {
    const R = con({ "cfg/pausa": { on: true, desde: "2027-03-01", hasta: "2027-03-08" }, "cfg/suplementos": { creatina: { on: true, stock: 0 } } });
    expect(M.compra(R, HOY).find((x) => x.id === "creatina")).toMatchObject({ para: "2027-03-08", texto: "se ha acabado" });
  });
});
