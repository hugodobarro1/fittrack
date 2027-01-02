// Caza de fallos, segunda tanda: lo que encontraron los equipos de aspecto y de mejoras.
import { describe, expect, it } from "vitest";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { queBusca } from "../src/lib/entreno.js";

const reg = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 1 }]));
describe("tele", () => {
  it("pasar de paso no apaga el reloj de lo que está al fuego, y el que ya sonó no se arrastra", () => {
    const ahora = 1e12, R = (fin) => reg({ "tele/cocina": { r: "x", paso: 0, fin } });
    expect(haceTele(R(ahora + 6e4), { que: "paso", mas: 1 }, ahora)["tele/cocina"]).toMatchObject({ paso: 1, fin: ahora + 6e4 });
    expect(haceTele(R(ahora - 1), { que: "paso", mas: 1 }, ahora)["tele/cocina"].fin).toBeNull();
  });
  it("en pausa no dice que falta media compra", () => {
    const d = new Date(2027, 0, 2, 12), R = reg({ "cfg/pausa": { on: true, desde: "2026-12-29", cero: true } });
    expect(datosTele(R, d, []).pases[0].aviso).toBeNull();
  });
});
it("lo que se aguanta un tiempo se pide en segundos", () => {
  expect(queBusca("normal", { reps: [20, 40] }, "Plancha")).toMatch(/segundos/); expect(queBusca("normal", { reps: [8, 12] }, "Dominadas")).toMatch(/repeticiones/);
});
