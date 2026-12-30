import { describe, it, expect } from "vitest";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { RECETAS, SLOTS } from "../src/data/recetas.js";
import * as M from "../src/lib/motor.js";
import { objetivos, tendencia, suma } from "../src/lib/nutricion.js";
import { fusiona } from "../src/lib/registros.js";
import { interpreta } from "../src/lib/captura.js";
import { abre, aRegistros, cierra, resumen, revisa } from "../src/lib/plan.js";
import { masDias } from "../src/lib/fecha.js";
import { conPlanos, reta } from "../src/lib/entreno.js";

const HOY = "2026-12-29"; // martes
const r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, t: 5 }]));
const con = (o = {}) => { const R = r(o); return fusiona(R, M.menuQueFalta(R, HOY, 3)); };

const SUBE = { edad: 30, altura: 180, peso: 74, meta: 78, semanas: 20 }; // inventado: alguien que quiere subir

describe("datos", () => {
  it("las kcal de cada alimento cuadran con sus macros", () => {
    for (const [id, a] of Object.entries(ALIMENTOS)) {
      const k = 4 * a.p + 4 * a.c + 9 * a.g, tol = Math.max(8, a.kcal * 0.09) + a.fib * 2.2;
      expect(Math.abs(k - a.kcal), id).toBeLessThanOrEqual(tol);
    }
  });
  it("las recetas usan alimentos que existen", () => {
    for (const x of Object.values(RECETAS)) for (const i of [...Object.keys(x.ing), ...Object.keys(x.dia || {})]) expect(ALIMENTOS[i], i).toBeTruthy();
  });
});

describe("menú", () => {
  it("cumple las metas de legumbre, pescado, ensalada y carne durante 26 semanas seguidas", () => {
    for (let w = 0; w < 26; w++) {
      const l = masDias("2026-12-28", w * 7), R = fusiona({}, M.menuQueFalta({}, l, 1));
      expect(M.repaso(R, l).filter((x) => !x.ok).map((x) => `${l} ${x.n} ${x.van}`)).toEqual([]);
    }
  });
  it("cada día queda cerca de las calorías y llega a la proteína", () => {
    const R = con({ "cfg/perfil": SUBE }), o = objetivos(R);
    for (let d = 0; d < 14; d++) {
      const t = suma(Object.values(M.raciones(R, masDias(HOY, d))).map((x) => x.m));
      expect(Math.abs(t.kcal - o.kcal), `día ${d}: ${t.kcal} de ${o.kcal}`).toBeLessThan(130);
      expect(t.p).toBeGreaterThan(o.prot * 0.93);
    }
  });
  it("respeta alergias y comidas vetadas", () => {
    const R = con({ "cfg/gustos": { alergias: ["pescado", "gluten"], no: ["garbanzos"] } });
    for (let d = 0; d < 14; d++) for (const x of Object.values(M.raciones(R, masDias(HOY, d)))) if (x) for (const i of Object.keys(x.todo)) {
      expect(ALIMENTOS[i].al || []).not.toContain("pescado");
      expect(ALIMENTOS[i].al || []).not.toContain("gluten");
      expect(i).not.toBe("garbanzos");
    }
  });
  it("lo generado nunca pisa un cambio hecho a mano", () => {
    const mio = { "menu/2026-12-29": { v: { Cena: "pizza" }, t: 1e12 } };
    expect(fusiona(mio, { "menu/2026-12-29": { v: { Cena: "sardinas" }, t: 1 } })["menu/2026-12-29"].v.Cena).toBe("pizza");
  });
});

describe("circuito", () => {
  const soloLentejas = Object.fromEntries(Array.from({ length: 14 }, (_, i) => ["menu/" + masDias(HOY, i), { Comida: "lentejas" }]));
  it("gasta los táperes y pide cocinar cuando se acaban", () => {
    const R = r({ ...soloLentejas, "tanda/a": { r: "lentejas", quedan: 2, sitio: "congelador", fecha: "2026-12-20" } });
    const p = M.prever(R, HOY, 10);
    expect(p.plan[HOY].Comida).toEqual({ de: "congelador", tanda: "a" });
    const c = p.cocinar.filter((x) => x.r === "lentejas");
    expect(c.map((x) => x.para)).toEqual([masDias(HOY, 2), masDias(HOY, 6)]);
    expect(c[0].dia).toBe("2026-12-30"); // miércoles, día de cocina
  });
  it("lo que hay en la despensa sale de la compra", () => {
    const R = con(), antes = M.compra(R, HOY), x = antes.find((i) => i.id === "avena");
    const R2 = fusiona(R, r({ "despensa/avena": { g: x.g + 10 } }));
    expect(M.compra(R2, HOY).find((i) => i.id === "avena")).toBeUndefined();
  });
  it("avisa de descongelar la víspera", () => {
    const R = r({ ...soloLentejas, "tanda/a": { r: "lentejas", quedan: 3, sitio: "congelador", fecha: "2026-12-20" } });
    expect(M.agenda(R, HOY, HOY).some((i) => i.tipo === "descongelar" && i.tanda === "a")).toBe(true);
  });
});

describe("una semana de casa", () => {
  it("cada semana hay lentejas, alubias, bacalao, boloñesa y pizza en fin de semana", () => {
    let prev = [];
    for (let w = 0; w < 20; w++) {
      const l = masDias("2026-12-28", 7 * w), s = M.generaSemana({}, l, prev), pl = Object.values(s).flatMap((d) => [d.Comida, d.Cena]);
      for (const x of ["lentejas", "alubias", "bacalao", "bolo", "pizza"]) expect(pl.filter((y) => y === x).length, `${l} ${x}`).toBe(1);
      expect(s[masDias(l, 5)].Cena).toBe("pizza");
      expect(new Set(pl).size).toBeGreaterThanOrEqual(12);
      prev = pl;
    }
  });
  it("el tomate frito se hace, no se compra", () => {
    const R = con(), l = M.compra(R, HOY);
    expect(l.find((x) => x.id === "tomateFrito")).toBeUndefined();
    expect(l.find((x) => x.id === "triturado")).toBeTruthy();
    expect(M.porCocinar(R, HOY).some((c) => c.r === "tomateFrito")).toBe(true);
    expect(M.porCocinar(fusiona(R, r({ "despensa/tomateFrito": { g: 9000 } })), HOY).some((c) => c.base)).toBe(false);
  });
  it("una base que solo se usa en las cenas también se cocina y se compra", () => {
    const rec = { n: "Crema y pollo", slot: "Cena", min: 20, tipo: [], pasos: ["Calienta"], ing: { cremaVerduras: 400, pollo: 170 } };
    const R = con({ "receta/x": rec, "cfg/nutricion": { semana: { 2: { Cena: "x" } } } });
    expect(M.porCocinar(R, HOY).filter((c) => c.r === "cremaVerduras")).toHaveLength(1);
    expect(M.compra(R, HOY).some((x) => x.id === "calabacin")).toBe(true);
    expect(M.compra(R, HOY).some((x) => x.id === "cremaVerduras")).toBe(false);
  });
  it("avisa la víspera de la avena y del remojo", () => {
    const R = con({ "cfg/nutricion": { semana: { 1: { Comida: "lentejas" }, 3: { Comida: "alubias" } } } }), n = Array.from({ length: 14 }, (_, i) => M.agenda(R, masDias(HOY, i), HOY).filter((x) => x.tipo === "preparar").map((x) => x.n)).flat();
    expect(n).toContain("Deja la avena en la nevera");
    expect(n).toContain("Pon las alubias en remojo");
  });
  it("empieza suave y pasa a construir cuando toca", () => {
    expect(M.planEntreno({}).fase).toBe("vuelta");
    expect(M.planEntreno(r(Object.fromEntries(Array.from({ length: 26 }, (_, i) => ["sesion/" + i, { nombre: "Pecho, dominadas y pierna", fecha: masDias("2026-11-01", i * 2), ejercicios: [] }])))).fase).toBe("construir");
  });
});

it("al fallo solo donde es seguro, y el último ejercicio va más corto", () => {
  const h = r({ "cfg/entreno": { fase: "heavy" } }), c = r({ "cfg/entreno": { fase: "construir" } });
  expect(M.pauta(h, "Pecho, dominadas y pierna", "Dominadas").series).toEqual(["aprox", "tope", "tope"]);
  expect(M.pauta(h, "Pecho, dominadas y pierna", "Sentadilla búlgara").series).toEqual(["aprox", "dura", "dura"]);
  expect(M.pauta(c, "Pecho, dominadas y pierna", "Elevaciones laterales")).toMatchObject({ pausa: 90, reps: [12, 20], series: ["normal", "normal"] });
  expect(M.tocaEntreno(r({ "toca/2026-12-30": { on: false } }), "2026-12-30")).toBe(false);
  expect(M.tocaEntreno({}, "2026-12-30")).toBe(true);
});
it("aprende de la báscula", () => {
  const R = r({ "cfg/perfil": SUBE, ...Object.fromEntries([0, 7, 14, 21, 28].map((d) => ["peso/" + masDias("2026-12-01", d), { kg: 75 }])) });
  expect(tendencia(R, HOY).paso).toBeGreaterThan(0);
});

describe("apuntar en lenguaje normal", () => {
  const d = new Date(2026, 11, 29, 10);
  const c = (t) => interpreta(t, d);
  it.each([
    ["dentista el jueves a las 5", { destino: "evento", n: "Dentista", fecha: "2026-12-31", hora: "17:00" }],
    ["reunión mañana a las 10 de la mañana", { destino: "evento", n: "Reunión", fecha: "2026-12-30", hora: "10:00" }],
    ["cena con Marta el 14 de febrero a las 21:30", { destino: "evento", n: "Cena con Marta", fecha: "2027-02-14", hora: "21:30" }],
    ["sacar la basura cada lunes", { destino: "tarea", n: "Sacar la basura", rep: "semana", fecha: "2027-01-04" }],
    ["fisio cada miércoles a las 19:00", { destino: "evento", rep: "semana", fecha: "2026-12-30", hora: "19:00" }],
    ["llamar a mamá", { destino: "tarea", n: "Llamar a mamá", fecha: "2026-12-29" }],
    ["pagar el alquiler el 3", { destino: "tarea", n: "Pagar el alquiler", fecha: "2027-01-03" }],
    ["leche, huevos y papel higiénico", { destino: "compra", cosas: ["Leche", "Huevos", "Papel higiénico"] }],
    ["comprar pilas", { destino: "compra", cosas: ["Pilas"] }],
    ["médico pasado mañana a las 9 y media de la mañana", { destino: "evento", n: "Médico", fecha: "2026-12-31", hora: "09:30" }],
  ])("%s", (t, e) => expect(c(t)).toMatchObject(e));
});

describe("cambios que mandan los asesores", () => {
  const p = { de: "entrenador", titulo: "Bloque nuevo", porque: "Más tirón", entreno: { sesiones: { Tirón: [{ n: "Remo mancuerna", series: ["aprox", "tope"], reps: [6, 9], pausa: 180, nota: "Lento" }, "Remo invertido"] }, ejercicios: { "Remo invertido": { muscle: "Espalda", bw: true, cues: ["Cuerpo recto"] } }, dias: { "2027-01-02": true } }, nutricion: { kcal: 2600, semana: { 0: { Cena: ["crema", "merluza"] } } }, recetas: { crema: { n: "Crema", slot: "Cena", min: 20, ing: { calabacin: 300, aceite: 10 }, pasos: ["Tritura"] } } };
  it("viajan en un enlace y se aplican", () => {
    const x = abre(cierra(p)), R = r(aRegistros(x, {}, HOY));
    expect(x).toEqual(p);
    expect(M.siguienteSesion(R)).toBe("Tirón");
    expect(M.pauta(R, "Tirón", "Remo mancuerna")).toMatchObject({ reps: [6, 9], pausa: 180, nota: "Lento" });
    expect(M.pauta(R, "Tirón", "Remo invertido").series).toEqual(["normal", "normal"]);
    expect(M.tocaEntreno(R, "2027-01-02")).toBe(true);
    expect(objetivos(R).kcal).toBe(2600);
    expect([0, 1].map((w) => M.generaSemana(R, masDias("2026-12-28", 7 * w))[masDias("2026-12-28", 7 * w)].Cena).sort()).toEqual(["crema", "merluza"]);
    expect(M.opciones(R, "Cena")).toContain("crema");
    expect(resumen(x).length).toBeGreaterThan(2);
  });
  it("rechaza lo que rompería la app", () => {
    for (const mal of [{}, { titulo: "x", recetas: { a: { n: "A", slot: "Cena", ing: { unicornio: 5 }, pasos: [] } } }, { titulo: "x", nutricion: { kcal: 400 } }, { titulo: "x", entreno: { sesiones: { A: [{ n: "B", series: ["raro"] }] } } }, { titulo: "x", entreno: { sesiones: { A: ["No existe"] } } }]) expect(revisa(mal).length, JSON.stringify(mal)).toBeGreaterThan(0);
    expect(revisa(p)).toEqual([]);
  });
});

describe("cinta", () => {
  const con3 = (n) => r({ "cfg/horario": { diasCinta: [1, 3, 5] }, ...Object.fromEntries(Array.from({ length: n }, (_, i) => ["cinta/" + i, { fecha: masDias("2026-11-01", i) }])) });
  it("sube de escalón por sesiones hechas, no por fechas", () => {
    expect(M.cinta(con3(0)).sub).toBe("6 veces 1 min de trote y 2 andando");
    expect(M.cinta(con3(6)).rondas).toBe(6);
    expect(M.cinta(con3(6)).tramos[1].s).toBe(120);
    expect(M.cinta(con3(99)).sub).toBe("20 min de trote seguidos");
  });
  it("sabe en qué tramo va, también en pausa", () => {
    const v = { ini: 0, tramos: M.cinta({}).tramos };
    expect(M.tramoDe(v, 299e3)).toMatchObject({ i: 0, quedan: 1 });
    expect(M.tramoDe(v, 300e3)).toMatchObject({ i: 1, quedan: 60 });
    expect(M.tramoDe({ ...v, parado: 10e3 }, 9e9)).toMatchObject({ i: 0, quedan: 290 });
    expect(M.tramoDe(v, 9e9).fin).toBe(true);
  });
  it("no coincide con la fuerza y respeta los días movidos", () => {
    const R = con3(0);
    expect(M.tocaCinta(R, "2026-12-29")).toBe(true);
    expect(M.tocaCinta(R, "2026-12-30")).toBe(false);
    expect(M.tocaCinta(fusiona(R, r({ "toca/2026-12-31": { on: false } })), "2026-12-31")).toBe(false);
    expect(M.siguienteSesion(con3(5))).toBe("Pecho, dominadas y pierna");
  });
});

describe("fase que pide confirmación", () => {
  const n = (k, cfg) => r({ ...Object.fromEntries(Array.from({ length: k }, (_, i) => ["sesion/" + String(i).padStart(2, "0"), { nombre: "Pecho, dominadas y pierna", fecha: masDias("2026-11-01", i), ejercicios: [{ n: "Dominadas", series: [{ t: "normal", kg: 0, reps: 5 + i }] }] }])), ...(cfg ? { "cfg/entreno": cfg } : {}) });
  it("espera el sí y luego cuenta desde ahí", () => {
    expect(M.planEntreno(n(17))).toMatchObject({ fase: "construir", pide: null });
    expect(M.planEntreno(n(18))).toMatchObject({ fase: "construir", pide: "construir2" });
    expect(M.planEntreno(n(40))).toMatchObject({ fase: "construir", pide: "construir2" });
    expect(M.planEntreno(n(18, { luego: 20 }))).toMatchObject({ fase: "construir", pide: null });
    expect(M.planEntreno(n(20, { oks: { construir2: 20 } }))).toMatchObject({ fase: "construir2", pide: null });
    expect(M.planEntreno(n(28, { oks: { construir2: 20 } })).fase).toBe("construir2");
    expect(M.planEntreno(n(29, { oks: { construir2: 20 } })).fase).toBe("heavy");
    expect(M.subidas(n(18))).toEqual({ de: 1, suben: 1 });
  });
  it("reparte las series por orden", () => {
    const c = r({ "cfg/entreno": { fase: "construir2" } });
    expect(M.planEntreno(c).sesiones["Remo, hombro y pierna"].map((e) => M.pauta(c, "Remo, hombro y pierna", e.n).series.length)).toEqual([4, 4, 3, 3, 2, 2, 2]);
  });
  it("mide las metas", () => {
    const m = M.metasEntreno(n(3, { metas: [{ n: "10", ejercicio: "Dominadas", reps: 10 }, { n: "p", peso: 80 }] }), HOY);
    expect(m[0]).toMatchObject({ va: 7, fin: 10, parte: 0.7 });
    expect(m[1].parte).toBe(0);
  });
});

it("no toca las calorías al empezar un plan ni si la cintura llega al tope", () => {
  const p = (x = {}, n = {}) => r({ "cfg/perfil": SUBE, "cfg/nutricion": n, ...Object.fromEntries([0, 7, 14, 21, 28].map((d) => ["peso/" + masDias("2026-12-01", d), { kg: 75, ...x }])) });
  expect(tendencia(p({ cintura: 90 }), HOY).paso).toBeGreaterThan(0);
  expect(tendencia(p({ cintura: 90 }, { cinturaMax: 90 }), HOY).paso).toBe(0);
  expect(tendencia(p({ cintura: 89 }, { cinturaMax: 90 }), HOY).paso).toBeGreaterThan(0);
  expect(tendencia(p({}, { ajusteDesde: "2026-12-20" }), HOY)).toBe(null);
  expect(aRegistros({ titulo: "x", nutricion: { semanasSinAjuste: 3 } }, {}, HOY)["cfg/nutricion"]).toEqual({ ajusteDesde: "2027-01-19" });
});

describe("lo que te dice en la cuenta atrás", () => {
  const dia = (n, series, fecha = "2026-12-28") => r({ ["sesion/" + fecha]: { id: fecha, fecha, ejercicios: [{ n, series }] } }), de = (n, series) => reta(dia(n, series), n)[0];
  it("sin marca, no se la inventa", () => { expect(reta(r({}), "Dominadas")).toEqual(["PRIMERA VEZ, ¿EH?", "YA VEREMOS", "ATRÉVETE"]); });
  it("coge la serie más alta y no cuenta las de aproximación ni las que no se hicieron", () => { expect(de("Press inclinado", [{ t: "aprox", kg: 30, reps: 6 }, { t: "tope", kg: 20, reps: 8 }, { t: "tope", kg: 25, reps: 8, ok: false }])).toBe("LA ÚLTIMA VEZ, 20 KILOS"); });
  it("cada nivel tiene sus tres frases, con marca y sin ella", () => { const R = dia("Dominadas", [{ t: "tope", kg: 0, reps: 6 }]); for (let n = 0; n < 5; n++) { expect(conPlanos(n)).toBe(true); expect(reta(R, "Dominadas", n)[0]).toBe("LA ÚLTIMA VEZ, 6 REPETICIONES"); for (const x of [R, r({})]) { const f = reta(x, "Dominadas", n); expect(f.length).toBe(3); expect(f.join()).not.toContain("#"); } } });
  it("decimales con coma y singulares", () => { expect(de("Press inclinado", [{ t: "tope", kg: 12.5, reps: 8 }])).toBe("LA ÚLTIMA VEZ, 12,5 KILOS"); expect(de("Press inclinado", [{ t: "tope", kg: 1, reps: 8 }])).toBe("LA ÚLTIMA VEZ, 1 KILO"); expect(de("Dominadas", [{ t: "tope", kg: 0, reps: 1 }])).toBe("LA ÚLTIMA VEZ, 1 REPETICIÓN"); });
  it("con el cuerpo, repeticiones; la plancha, segundos", () => { expect(de("Dominadas", [{ t: "tope", kg: 0, reps: 6 }, { t: "tope", kg: 0, reps: 5 }])).toBe("LA ÚLTIMA VEZ, 6 REPETICIONES"); expect(de("Plancha", [{ t: "tope", kg: 0, reps: 40 }])).toBe("LA ÚLTIMA VEZ, 40 SEGUNDOS"); });
});
