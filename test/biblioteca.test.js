import { describe, expect, it } from "vitest";
import { existsSync, readdirSync } from "node:fs";
import { CATALOGO } from "../src/data/catalogo.js";
import { HECHAS } from "../src/data/rutinas.js";
import { comoSePesa, enSegundos } from "../src/data/ejercicios.js";
import { EQUIPO, MUSCULOS } from "../src/lib/catalogo.js";
import { busca, parecidos } from "../src/lib/busca.js";
import { borra, deEntreno, duplica, guarda, historial, inventa, limpia, mueve, nuevo, pasa, ultimoLibre, usados } from "../src/lib/rutinas.js";
import { anade, empieza, empiezaLibre, empiezaRutina, serie, termina } from "../src/lib/entreno.js";
import { biblioteca, ejercicio, LIBRE, pauta, planEntreno, rutinas, siguienteSesion } from "../src/lib/motor.js";
import { aplica, revisa } from "../src/lib/plan.js";
import { HERRAMIENTAS, usa } from "../src/lib/claude-casa.js";
import { datosTele } from "../src/lib/tele.js";
import { val } from "../src/lib/registros.js";

const mete = (R, c) => ({ ...R, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: (R[k]?.t || 0) + 1 }])) });
const nombres = (q, o) => busca(CATALOGO, q, o).map((e) => e.name);
const SES = Object.keys(planEntreno({}).sesiones), HOY = "2027-01-04";

describe("La biblioteca", () => {
  it("cada ejercicio está completo y sin repetir", () => {
    expect(CATALOGO.length).toBeGreaterThan(180);
    expect(new Set(CATALOGO.map((e) => e.name.toLowerCase())).size).toBe(CATALOGO.length);
    for (const e of CATALOGO) {
      expect(MUSCULOS, e.name).toContain(e.muscle); expect(e.cues.length, e.name).toBeGreaterThan(2); expect(e.eq.every((k) => k in EQUIPO), e.name).toBe(true); expect(e.y, e.name).toBeTruthy();
      if (!e.bw) expect(comoSePesa(e.name), e.name).not.toBe(""); // todo lo que lleva peso dice cuál se apunta
    }
  });
  it("los dibujos que nombra están, y no sobra ninguno", () => {
    const f = CATALOGO.filter((e) => e.f).map((e) => e.f);
    for (const k of f) for (const n of [0, 1]) expect(existsSync(`src/figuras/mas/${k}-${n}.svg`), k).toBe(true);
    expect(readdirSync("src/figuras/mas").length).toBe(f.length * 2);
  });
  it("las rutinas hechas solo usan ejercicios que existen", () => { for (const h of HECHAS) for (const e of h.l) expect(CATALOGO.some((x) => x.name === e.n), e.n).toBe(true); });
});

describe("Buscar", () => {
  it("sin tildes, en singular o plural y por otros nombres", () => {
    expect(nombres("bulgara")[0]).toBe("Sentadilla búlgara"); expect(nombres("FLEXION")[0]).toBe("Flexiones"); expect(nombres("face pull")[0]).toBe("Tirón a la cara con banda"); expect(nombres("press banca")[0]).toBe("Press banca");
  });
  it("perdona alguna letra", () => { expect(nombres("sentadila")[0]).toBe("Sentadilla"); expect(nombres("domindas")[0]).toBe("Dominadas"); expect(nombres("curl martilo")[0]).toMatch(/^Curl martillo/); expect(nombres("qqqqqq")).toEqual([]); });
  it("por músculo y material", () => {
    expect(busca(CATALOGO, "triceps").slice(0, 8).every((e) => e.muscle === "Tríceps")).toBe(true);
    expect(busca(CATALOGO, "remo gomas").every((e) => e.eq.includes("bandas"))).toBe(true);
    expect(busca(CATALOGO, "", { musculo: "Pecho", tiene: [] }).every((e) => e.muscle === "Pecho" && !e.eq.length)).toBe(true);
    expect(nombres("", { tiene: ["mancuernas"] })).not.toContain("Press mancuernas"); // hace falta también el banco
  });
  it("sin escribir nada, primero los que ya hace", () => { expect(nombres("", { usados: ["Plancha", "Zancadas"] }).slice(0, 2)).toEqual(["Plancha", "Zancadas"]); expect(nombres("", { quita: ["Flexiones"] })).not.toContain("Flexiones"); });
  it("sugiere parecidos", () => { expect(parecidos(CATALOGO, "press militar con pesas rusas").length).toBeGreaterThan(0); });
});

describe("Tus rutinas", () => {
  const base = { n: "Mi viernes", l: [nuevo("Press Arnold con mancuernas"), nuevo("Plancha lateral")] };
  const con = (R = {}, b = base) => { const c = guarda(R, b); return [mete(R, c), Object.keys(c)[0].slice(7)]; };
  it("se guardan aparte del plan y llevan consigo lo que hace falta de la biblioteca", () => {
    const c = guarda({}, base);
    expect(Object.keys(c).some((k) => k.startsWith("cfg/"))).toBe(false); expect(c["ejercicio/Press Arnold con mancuernas"]).toMatchObject({ muscle: "Hombros" });
    const [R, id] = con(); expect(rutinas(R)[0].id).toBe(id); expect(planEntreno(R).sesiones).toBe(planEntreno({}).sesiones);
    expect(pauta(R, "Mi viernes", "Press Arnold con mancuernas")).toMatchObject({ reps: [8, 12], pausa: 90, series: ["normal", "normal", "normal"] });
    expect(pauta(R, "Mi viernes", "Plancha lateral")).toMatchObject({ reps: [20, 45], nota: "Las repeticiones son por cada lado." });
  });
  it("el nombre no choca con el plan ni con otra", () => { const [R] = con({}, { ...base, n: SES[0] }); expect(rutinas(R)[0].n).toBe(SES[0] + " 2"); const [Q] = con(R, { ...base, n: SES[0] }); expect(rutinas(Q).map((r) => r.n).sort()).toEqual([SES[0] + " 2", SES[0] + " 3"]); });
  it("cambiar, duplicar, ordenar y borrar", () => {
    let [R, id] = con(); R = mete(R, guarda(R, { id, n: "Otro nombre", l: mueve(rutinas(R)[0].l, 0, 1) }));
    expect(rutinas(R)).toHaveLength(1); expect(rutinas(R)[0]).toMatchObject({ n: "Otro nombre" }); expect(rutinas(R)[0].l[0].n).toBe("Plancha lateral");
    const Q = mete(R, duplica(R, id)); expect(rutinas(Q).map((r) => r.n).sort()).toEqual(["Otro nombre", "Otro nombre 2"]); expect(rutinas(mete(Q, borra(Q, id)))).toHaveLength(1);
  });
  it("arregla lo imposible y no guarda una vacía", () => { expect(limpia([{ ...nuevo("Plancha"), reps: [12, 8], pausa: 5, junto: true }])[0]).toEqual({ n: "Plancha", series: ["normal", "normal", "normal"], reps: [8, 12], pausa: 15 }); expect(guarda({}, { n: "x", l: [] })).toBe(null); });
  it("hacerla cuenta en el historial, pero no mueve ni el orden ni la fase del plan", () => {
    let [R, id] = con(); const sig = siguienteSesion(R), total = planEntreno(R).total;
    R = mete(R, empiezaRutina(R, id)); expect(val(R, "vivo")).toMatchObject({ nombre: "Mi viernes", rutina: id }); expect(val(R, "vivo").ejercicios.map((e) => e.series.length)).toEqual([3, 3]);
    expect(() => datosTele(R, new Date())).not.toThrow();
    R = mete(R, serie(R, 0, 0, { ok: true, kg: 10, reps: 9 })); R = mete(R, termina(R));
    expect(siguienteSesion(R)).toBe(sig); expect(planEntreno(R).total).toBe(total);
    expect(historial(R, "Press Arnold con mancuernas")).toMatchObject({ dias: 1, ult: { series: [{ kg: 10, reps: 9 }] } }); expect(usados(R)[0]).toBe("Press Arnold con mancuernas");
  });
  it("una sesión del plan sigue moviendo el orden", () => { let R = mete({}, empieza({}, SES[0])); R = mete(R, serie(R, 0, 0, { ok: true, kg: 10, reps: 9 })); R = mete(R, termina(R)); expect(siguienteSesion(R)).toBe(SES[1]); expect(planEntreno(R).total).toBe(1); });
  it("entreno libre: se empieza con uno, se añaden más y luego puede ser rutina", () => {
    let R = mete({}, empiezaLibre({}, "Flexiones")); expect(val(R, "vivo")).toMatchObject({ nombre: LIBRE, rutina: "libre" });
    const n = val(R, "vivo").ejercicios[0].series.length; for (let i = 0; i < n; i++) R = mete(R, serie(R, 0, i, { ok: true, reps: 10 - i }));
    R = mete(R, anade(R, "Curl con barra")); expect(val(R, "vivo")).toMatchObject({ ej: 1, descanso: null }); expect(anade(R, "Flexiones")).toBe(null); expect(val(R, "ejercicio/Curl con barra").muscle).toBe("Bíceps");
    R = mete(R, serie(R, 1, 0, { ok: true, kg: 20, reps: 10 })); R = mete(R, termina(R));
    const l = deEntreno(ultimoLibre(R)); expect(l.map((e) => e.n)).toEqual(["Flexiones", "Curl con barra"]); expect(l[0].series).toHaveLength(n); expect(guarda(R, { n: "", l })).toBeTruthy();
  });
  it("un ejercicio inventado", () => { const x = inventa({}, { n: "  remo con garrafa ", muscle: "Espalda" }), R = mete({}, x.c); expect(x.n).toBe("Remo con garrafa"); expect(ejercicio(R, x.n).muscle).toBe("Espalda"); expect(biblioteca(R).some((e) => e.name === x.n)).toBe(true); expect(inventa({}, { n: " ", muscle: "Espalda" })).toBe(null); });
});

describe("Claude con la biblioteca", () => {
  const E = (n) => ({ fecha: HOY, sesion: LIBRE, min: 30, ejercicios: [{ n, series: [{ kg: 20, reps: 10 }] }] });
  it("apunta ejercicios de la biblioteca, aunque falte una tilde", () => {
    const r = usa("entreno_hecho", E("press frances con barra"), {}, { hoy: HOY }); expect(r.error).toBeFalsy();
    const s = Object.entries(r.cambios).find(([k]) => k.startsWith("sesion/"))[1]; expect(s).toMatchObject({ rutina: "libre" }); expect(s.ejercicios[0]).toMatchObject({ n: "Press francés con barra", m: "Tríceps" }); expect(r.cambios["ejercicio/Press francés con barra"]).toBeTruthy();
  });
  it("si no lo conoce, dice los parecidos y no la lista entera", () => { const r = usa("entreno_hecho", E("curl biceps raro"), {}, { hoy: HOY }); expect(r.error).toBe(true); expect(r.texto.length).toBeLessThan(400); expect(r.texto).toMatch(/Curl/); });
  it("busca sin meter la biblioteca en las instrucciones", () => { expect(usa("mira", { que: "ejercicios", busca: "banda espalda" }, {}, { hoy: HOY }).texto).toMatch(/Remo con banda/); expect(JSON.stringify(HERRAMIENTAS)).not.toMatch(/Zercher|Zottman/); });
  it("un plan puede usarlos sin definirlos", () => {
    const p = { titulo: "Prueba", entreno: { sesiones: { Uno: [{ n: "Press Arnold con mancuernas", reps: [8, 12] }] } } }; expect(revisa(p)).toEqual([]);
    expect(aplica(p, {}, HOY)["ejercicio/Press Arnold con mancuernas"]).toBeTruthy(); expect(revisa({ titulo: "x", entreno: { sesiones: { Uno: ["Press marciano"] } } }).length).toBe(1);
  });
  it("lo que se aguanta se cuenta en segundos", () => { for (const n of ["Plancha", "Plancha lateral", "Sentadilla en la pared"]) expect(enSegundos(n)).toBe(true); expect(enSegundos("Flexiones")).toBe(false); });
});
