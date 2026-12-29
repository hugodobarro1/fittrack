import { describe, expect, it } from "vitest";
import { comprueba, contexto, HERRAMIENTAS, preguntaNoche, usa } from "../src/lib/claude-casa.js";
import { delDia, tocan } from "../src/lib/recordatorios.js";
import { cuesta, revisaCharla } from "../src/lib/servidor-claude.js";
import { subValida } from "../src/lib/servidor-avisos.js";
import { congelador, cajones, eventos } from "../src/lib/motor.js";
import { fusiona, val } from "../src/lib/registros.js";
import * as H from "../src/lib/hacer.js";
import * as E from "../src/lib/entreno.js";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { iso } from "../src/lib/fecha.js";

let t = 1000;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: ++t }])));
const hoy = iso(new Date()), ctx = { hoy, google: [] };

describe("Claude", () => {
  it("no acepta entradas que no cumplen el esquema", () => {
    const e = HERRAMIENTAS.find((x) => x.name === "peso").input_schema;
    expect(comprueba(e, { kg: 74 })).toEqual([]);
    for (const x of [{}, { kg: "74" }, { kg: 7400 }, { kg: 74, otra: 1 }, null]) expect(comprueba(e, x).length).toBeGreaterThan(0);
    expect(usa("borra_todo", {}, {}, ctx).error).toBe(true);
  });
  it("lo comido fuera del menú sustituye a la comida y no se apunta dos veces", () => {
    const x = { fecha: hoy, nombre: "Tortilla", kcal: 300, p: 20, c: 2, g: 22, en_lugar_de: "Cena" }, r = usa("apunta_comida", x, {}, ctx);
    const R = pon({}, r.cambios);
    expect(val(R, `comido/${hoy}/Cena`).m.kcal).toBe(300);
    expect(usa("apunta_comida", x, R, ctx).error).toBe(true);
  });
  it("un plan imposible no se guarda", () => {
    expect(usa("plan", { plan: { titulo: "x", nutricion: { kcal: 600 } } }, {}, ctx).cambios).toBeUndefined();
    expect(usa("plan", { plan: { titulo: "x", nutricion: { kcal: 2900 } } }, {}, ctx).cambios["cfg/nutricion"].kcal).toBe(2900);
  });
  it("una etiqueta corrige un alimento y se puede volver atrás", () => {
    const antes = ALIMENTOS.leche.kcal, r = usa("etiqueta", { id: "leche", n: "Leche X", kcal: 47, p: 3.3, c: 4.8, g: 1.6 }, {}, ctx), R = pon({}, r.cambios);
    expect(ALIMENTOS.leche.kcal).toBe(47);
    pon(R, { "alimento/leche": null });
    expect(ALIMENTOS.leche.kcal).toBe(antes);
    expect(usa("etiqueta", { n: "Mal leída", kcal: 47, p: 33, c: 48, g: 16 }, {}, ctx).error).toBe(true);
  });
  it("el contexto lleva lo de hoy y no la conexión con Google", () => {
    const R = pon({}, { "cfg/google": { url: "u", clave: "secreta" }, "memoria/a": { t: "No le sienta bien el pan", fecha: hoy } }), c = contexto(R, new Date());
    expect(c).toContain(hoy); expect(c).toContain("No le sienta bien el pan"); expect(c).not.toContain("secreta");
    expect(preguntaNoche(R, new Date())).toMatch(/\?$/);
  });
  it("mover un evento de Google le deja la misma duración", () => {
    const g = [{ id: "e1", g: "g1", cal: "c", ini: 5, n: "Dentista", fecha: hoy, finFecha: hoy, hora: "17:00", fin: "17:45" }];
    const R = pon({}, usa("agenda", { accion: "cambia", id: "ge1", hora: "18:00" }, {}, { hoy, google: g }).cambios), e = eventos(R, hoy, g)[0];
    expect([e.hora, e.fin]).toEqual(["18:00", "18:45"]);
    expect(usa("agenda", { accion: "borra", id: "ge1" }, {}, { hoy, google: [{ ...g[0], solo: true }] }).error).toBe(true);
  });
  it("cuenta el gasto y revisa lo que llega", () => {
    expect(cuesta({ input_tokens: 1e6, output_tokens: 1e6 })).toBe(24);
    expect(revisaCharla({ mensajes: [{ de: "yo", t: "hola" }] })).toBe(true);
    expect(revisaCharla({ mensajes: [{ de: "claude", t: "hola" }] })).toBe(false);
    expect(revisaCharla({ mensajes: [{ de: "yo", t: "x" }], fotos: ["https://x"] })).toBe(false);
  });
});

describe("Avisos", () => {
  const f = "2026-12-30", R = pon({}, { "evento/a": { n: "Dentista", fecha: f, hora: "17:00" } }), a = (h, m) => new Date(2026, 11, 30, h, m);
  it("cada aviso cae dentro de alguna pasada, aunque el reloj se retrase", () => {
    for (const x of delDia(R, a(6, 0))) {
      let n = 0;
      for (let m = 360; m < 1440; m += 15) if (tocan(R, a(0, m + 14)).some((y) => y.k === x.k)) n++;
      expect(n, x.k).toBeGreaterThan(0);
    }
  });
  it("respeta lo que has apagado y no pregunta dos veces", () => {
    expect(delDia(R, a(6, 0)).some((x) => x.k === "noche")).toBe(true);
    expect(delDia(pon(R, { "cfg/avisos": { agenda: false } }), a(6, 0)).some((x) => x.tipo === "agenda")).toBe(false);
    expect(delDia(pon(R, { ["diario/" + f]: { animo: 4 } }), a(6, 0)).some((x) => x.k === "noche")).toBe(false);
  });
  it("solo llama a servicios de avisos conocidos", () => {
    const keys = { p256dh: "a", auth: "b" };
    expect(subValida({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys })).toBe(true);
    expect(subValida({ endpoint: "https://fcm.googleapis.com.malo.com/x", keys })).toBe(false);
  });
});

describe("Congelador y entreno", () => {
  it("mover, juntar y separar no pierde ni inventa raciones", () => {
    let R = pon({}, H.meteTaper({}, "lentejas", 4, 0));
    const suma = () => congelador(R).reduce((s, x) => s + x.quedan, 0), id = congelador(R)[0].id;
    R = pon(R, H.mueveTaper(R, id, 2, { nivel: 2 })); expect(suma()).toBe(4); expect(new Set(congelador(R).map((x) => x.nivel))).toEqual(new Set([0, 2]));
    R = pon(R, H.juntaTaper(R, id)); expect(congelador(R).length).toBe(1); expect(suma()).toBe(4);
    R = pon(R, H.separaTaper(R, id)); expect(congelador(R).length).toBe(4); expect(suma()).toBe(4);
    expect(cajones(pon(R, { "cfg/congelador": { niveles: 2 } }))).toBe(2);
  });
  it("una sesión entera acaba guardada con sus series", () => {
    let R = pon({}, E.empieza({}, "Pecho, dominadas y pierna"));
    val(R, "vivo").ejercicios.forEach((e, i) => e.series.forEach((_, j) => { R = pon(R, E.serie(R, i, j, { ok: true, kg: 10, reps: 8 })); }));
    R = pon(R, E.termina(R));
    const s = Object.entries(R).find(([k]) => k.startsWith("sesion/"))[1].v;
    expect(val(R, "vivo")).toBeUndefined(); expect(s.ejercicios.length).toBeGreaterThan(4);
  });
});
