import { describe, expect, it } from "vitest";
import * as H from "../src/lib/hacer.js";
import * as M from "../src/lib/motor.js";
import { quitaDelPlan, responde } from "../src/lib/responde.js";
import { contesta } from "../src/lib/atajos.js";
import { interpreta } from "../src/lib/captura.js";
import { fusiona, lista, val } from "../src/lib/registros.js";
import { iso, masDias } from "../src/lib/fecha.js";

let n = 0;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: ++n }])));
const hoy = iso(new Date()), ayer = masDias(hoy, -1), raciones = (R) => lista(R, "tanda/").reduce((a, t) => a + t.quedan, 0);
const casa = (f) => pon({}, { ["menu/" + f]: { Desayuno: "tostadas", Comida: "lentejas", Merienda: "quesoFruta", Cena: "merluza" }, ...Object.fromEntries(Object.entries(M.recetas({}).lentejas.ing).map(([i, g]) => ["despensa/" + i, { g: g * 10 }])) });

describe("cosas de dos partes a la vez", () => {
  for (const [cuando, f] of [["hoy", hoy], ["ayer", ayer]]) it(`«Todo según el plan» de ${cuando} cocina la tanda y resta la ración; quitar el plato lo deja todo como estaba`, () => {
    const R = casa(f), x = responde(R, "noche", "hecho", f), R1 = pon(R, x.cambios), t = M.recetas(R).lentejas.tanda;
    expect(raciones(R1)).toBe(t - 1);
    const R2 = pon(R1, quitaDelPlan(R1, f, "Comida", x.hizo.Comida));
    expect(raciones(R2)).toBe(0); expect(val(R2, `comido/${f}/Comida`)).toBeUndefined();
    for (const i in M.recetas(R).lentejas.ing) expect(M.despensa(R2, i)).toBeCloseTo(M.despensa(R, i) - lista(R2, `comido/${f}/`).reduce((a, c) => a + (c.gasto?.[i] || 0), 0), 3); // menos lo que gastan los otros platos
  });
  it("lo que no se compra no acaba en la compra, y lo que se acaba vacía la despensa", () => {
    const d = new Date(); for (const t of ["no me quedan ganas", "necesito un descanso", "me falta motivación"]) expect(contesta(t, {}, d, [])).toBeNull();
    expect(contesta("se ha acabado el aceite", {}, d, []).usa[1].anade).toEqual(["se ha acabado el aceite"]);
    expect(interpreta("comprar 1,5 kg de patatas y pan").cosas).toEqual(["1,5 kg de patatas", "Pan"]);
  });
});
