import { describe, expect, it } from "vitest";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { empieza, empiezaCinta } from "../src/lib/entreno.js";
import { planEntreno } from "../src/lib/motor.js";
import { val } from "../src/lib/registros.js";

const T = new Date(2027, 0, 12, 12).getTime(), min = 6e4;
// Una casa de mentira con su reloj: haz pulsa un botón de la tele y ve mira lo que enseña.
function casa(c = {}) {
  let R = {}; const mete = (x, t = T) => { for (const k in x) R = { ...R, [k]: { v: x[k], t } }; }; mete(c);
  return { haz: (h, t = T) => { const x = haceTele(R, h, t); if (x) mete(x, t); return x; }, ve: (t = T) => datosTele(R, new Date(t)), val: (k) => val(R, k) ?? null, mete };
}

describe("cocinar desde la tele", () => {
  it("la receta se abre con el mando y el tiempo aguanta al cambiar de paso", () => {
    const a = casa(); a.haz({ que: "receta", r: "lentejas", n: 4 });
    expect(a.ve().modo).toBe("receta");
    a.haz({ que: "crono", min: 40 }); a.haz({ que: "paso", mas: 1 });
    expect(a.ve(T + 10 * min)).toMatchObject({ paso: 1, quedan: 1800 });
    a.haz({ que: "quita" }); expect(a.ve().quedan).toBe(null);
  });
  it("guardar las raciones se puede deshacer, y vuelve la receta", () => {
    const a = casa({ "tele/cocina": { r: "lentejas", paso: 3, n: 4 } }), c = a.haz({ que: "cocinado" }), tandas = Object.keys(c).filter((k) => k.startsWith("tanda/"));
    expect(tandas).toHaveLength(2); expect(a.ve().ultimo).toMatch(/^Guardado/);
    a.haz({ que: "deshaz" }); expect(tandas.map(a.val)).toEqual([null, null]); expect(a.ve().modo).toBe("receta");
  });
  it("una receta olvidada se quita sola, pero no si aún corre el tiempo", () => {
    const a = casa({ "tele/cocina": { r: "lentejas", paso: 1, n: 4 } });
    expect(a.ve(T + 170 * min).modo).toBe("receta"); expect(a.ve(T + 181 * min).modo).toBe("pases");
    a.haz({ que: "crono", min: 120 }); expect(a.ve(T + 181 * min).modo).toBe("receta");
  });
  it("la comida del día que se hace en el momento trae su receta", () => {
    const a = casa({ "menu/2027-01-12": { Comida: "bacalao" } }), y = a.ve().pases[0].y;
    expect(y.ver).toMatchObject({ que: "receta", r: "bacalao", slot: "Comida" }); a.haz(y.ver); expect(a.ve().ing.length).toBeGreaterThan(2);
  });
});

describe("entrenar desde la tele", () => {
  it("menos de cinco minutos de cinta no cuentan, y se puede deshacer", () => {
    const ini = { corriendo: { ...empiezaCinta({}).corriendo, ini: T } }, a = casa(ini), b = casa(ini);
    expect(Object.keys(a.haz({ que: "acabar" }, T + min)).some((k) => k.startsWith("cinta/"))).toBe(false); expect(a.val("corriendo")).toBe(null);
    a.haz({ que: "deshaz" }, T + min); expect(a.val("corriendo")).not.toBe(null);
    expect(Object.keys(b.haz({ que: "acabar" }, T + 6 * min)).some((k) => k.startsWith("cinta/"))).toBe(true);
  });
  it("descartar no guarda nada, y se puede deshacer", () => {
    const a = casa(empieza({}, Object.keys(planEntreno({}).sesiones)[0]));
    expect(Object.keys(a.haz({ que: "descarta" })).sort()).toEqual(["tele/ultimo", "vivo"]); expect(a.val("vivo")).toBe(null);
    a.haz({ que: "deshaz" }); expect(a.val("vivo")).not.toBe(null);
  });
  it("sin peso puesto no dice 0 kg", () => expect(JSON.stringify(casa().ve().pases.at(-1).l)).not.toMatch(/"0 kg|, 0 kg/));
});
