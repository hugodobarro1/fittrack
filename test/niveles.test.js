import { describe, it, expect } from "vitest";
import { POR_APROBAR, animo, dominadas, nivel, rato, semana, semanasNuevas } from "../src/lib/niveles.js";
import { SLOTS } from "../src/data/recetas.js";
import { masDias } from "../src/lib/fecha.js";

const LUN = "2027-02-01"; // lunes
const H = { "cfg/horario": { diasEntreno: [0, 2, 4], diasCinta: [1, 3, 5] } }, r = (o) => Object.fromEntries(Object.entries({ ...H, ...o }).map(([k, v]) => [k, { v, t: 5 }]));
const come = (o, f, n = SLOTS.length) => SLOTS.slice(0, n).forEach((s) => { o[`comido/${f}/${s}`] = { m: { kcal: 500, p: 30, c: 50, g: 10 } }; });
const entrena = (o, f, series = [{ kg: 0, reps: 6 }]) => { o["sesion/" + f] = { id: f, fecha: f, nombre: "x", ejercicios: [{ n: "Dominadas", series }] }; };
function buena(o, lun, falta = 0) { for (let i = 0; i < 7; i++) { const f = masDias(lun, i); come(o, f); if (i < 6 - falta) entrena(o, f); } }
const sem = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => ["nivel/semana/" + masDias("2027-01-04", 7 * i), { ok: true }]));

describe("niveles del guerrero", () => {
  it("una semana vale con 5 de 6 entrenos, no con 4", () => {
    const a = {}, b = {}; buena(a, LUN, 1); buena(b, LUN, 2);
    expect(semana(r(a), LUN).ok).toBe(true); expect(semana(r(b), LUN).ok).toBe(false);
  });
  it("sin las comidas, la semana no vale", () => {
    const a = {}; for (let i = 0; i < 6; i++) entrena(a, masDias(LUN, i));
    expect(semana(r(a), LUN).ok).toBe(false);
  });
  it("solo apunta semanas cerradas y una vez", () => {
    const a = {}; buena(a, LUN);
    expect(semanasNuevas(r(a), masDias(LUN, 6))).toEqual({});
    const n = semanasNuevas(r(a), masDias(LUN, 7)); expect(Object.keys(n)).toEqual(["nivel/semana/" + LUN]);
    expect(semanasNuevas(r({ ...a, ...n }), masDias(LUN, 7))).toEqual({});
  });
  it("una pausa no estropea la semana, y si la ocupa casi entera no cuenta", () => {
    const a = { "cfg/pausa": { on: false, hist: [[masDias(LUN, 5), masDias(LUN, 7)]] } }; for (let i = 0; i < 5; i++) { come(a, masDias(LUN, i)); entrena(a, masDias(LUN, i)); }
    expect(semana(r(a), LUN).ok).toBe(true);
    a["cfg/pausa"].hist = [[masDias(LUN, 2), masDias(LUN, 7)]]; expect(semana(r(a), LUN)).toMatchObject({ ok: false, neutra: true });
  });
  it("pide semanas y dominadas a la vez", () => {
    const con = (n, s) => { const o = sem(n); entrena(o, LUN, [s]); return nivel(r(o)).nombre; };
    expect(con(5, { kg: 0, reps: 30 })).toBe("Novato"); expect(con(6, { kg: 0, reps: 3 })).toBe("Aprendiz");
    expect(con(48, { kg: 0, reps: 9 })).toBe("Aprendiz"); expect(con(48, { kg: 0, reps: 19 })).toBe("Maestro"); expect(con(48, { kg: 0, reps: 20 })).toBe("Leyenda");
    expect(con(47, { kg: 0, reps: 25 })).toBe("Maestro");
  });
  it("con lastre también, si son cinco", () => {
    const o = sem(48); entrena(o, LUN, [{ kg: 0, reps: 10 }, { kg: 35, reps: 5 }]); expect(nivel(r(o)).nombre).toBe("Leyenda");
    entrena(o, LUN, [{ kg: 0, reps: 10 }, { kg: 35, reps: 4 }]); expect(dominadas(r(o)).lastre).toBe(0); expect(nivel(r(o)).nombre).toBe("Guerrero");
  });
  it("lo ganado no se pierde", () => { expect(nivel(r({ "nivel/alto": { n: 3 } }))).toMatchObject({ n: 3, sube: false }); });
  it("se cansa si ayer falló y se recupera con lo primero que hace", () => {
    const o = {}; entrena(o, LUN); come(o, LUN); const hoy = masDias(LUN, 2);
    expect(animo(r(o), hoy)).toBe("cansado"); come(o, hoy, 1); expect(animo(r(o), hoy)).toBe("bien");
    expect(animo(r({ ...o, "cfg/pausa": { on: true, desde: hoy } }), masDias(hoy, 3))).toBe("bien"); expect(animo({}, hoy)).toBe("bien");
  });
  it("el día completo carga ki, y en descanso basta con comer", () => {
    const o = {}; come(o, LUN); expect(animo(r(o), LUN)).toBe("bien"); entrena(o, LUN); expect(animo(r(o), LUN)).toBe("lleno");
    const d = masDias(LUN, 6); come(o, d); expect(animo(r(o), d)).toBe("lleno");
  });
  it("de noche duerme: desde una hora antes de acostarte hasta que te levantas, pasada la medianoche también", () => {
    const h = { ...H["cfg/horario"], Comida: "13:30", Cena: "20:30", entreno: "08:00", despertar: "07:00", dormir: "23:30" }, a = (t, o = {}) => rato(r({ "cfg/horario": h, ...o }), LUN, new Date(`${LUN}T${t}:00`), []).join(), p = { "cfg/pausa": { on: true, desde: LUN } };
    expect(a("22:29")).toBe("medita,pie,limpia"); expect(a("22:30")).toBe("siesta"); expect(a("00:10")).toBe("siesta"); expect(a("06:59")).toBe("siesta"); expect(a("07:00")).toBe("curl,press,dominada"); expect(a("12:00")).toBe("medita,pie,limpia");
    expect(a("22:29", p)).toBe("curl"); expect(a("23:00", p)).toBe("siesta"); expect(a("20:30", p)).toBe("boles");
    expect(a("23:59", { "cfg/horario": { ...h, dormir: "00:30" } })).toBe("siesta"); expect(a("23:29", { "cfg/horario": { ...h, dormir: "00:30" } })).toBe("medita,pie,limpia");
  });
  it("lo que espera el sí de Hugo no sale: de noche y a media tarde, nada; en pausa, lo de siempre", () => {
    const h = { ...H["cfg/horario"], Comida: "13:30", Cena: "20:30", entreno: "08:00", despertar: "07:00", dormir: "23:30" }, a = (t, o = {}) => rato(r({ "cfg/horario": h, ...o }), LUN, new Date(`${LUN}T${t}:00`), ["siesta", "medita", "pie", "press", "batido", "dominada", "limpia"]).join(), p = { "cfg/pausa": { on: true, desde: LUN } };
    expect(a("23:45")).toBe(""); expect(a("17:00")).toBe(""); expect(a("13:30")).toBe("boles"); expect(a("23:45", p)).toBe("curl"); expect(a("07:30")).toBe("curl"); expect(Array.isArray(POR_APROBAR)).toBe(true);
  });
  it("en los ratos muertos come cerca de la comida y hace curl antes de entrenar; en pausa también, y sin reproches", () => {
    const h = { ...H["cfg/horario"], Comida: "13:30", entreno: "08:00" }, a = (hh, mm, o = {}, f = LUN) => rato(r({ "cfg/horario": h, ...o }), f, new Date(`${f}T${hh}:${mm}:00`), []).join(), ya = {}; entrena(ya, LUN);
    expect(a("07", "30")).toBe("curl,press,dominada"); expect(a("07", "30", ya)).toBe("medita,pie,limpia"); expect(a("09", "30", ya)).toBe("batido"); expect(a("09", "30")).toBe("medita,pie,limpia"); expect(a("13", "30", ya)).toBe("boles"); expect(a("07", "30", {}, masDias(LUN, 1))).toBe("medita,pie,limpia"); expect(a("06", "50")).toBe("siesta"); // aún no se ha levantado
    expect(a("13", "00")).toBe("boles"); expect(a("14", "10")).toBe("boles"); expect(a("16", "00")).toBe("medita,pie,limpia");
    const p = { "cfg/horario": { ...h, Cena: "20:30" }, "cfg/pausa": { on: true, desde: LUN } };
    expect(a("13", "30", p)).toBe("boles"); expect(a("20", "30", p)).toBe("boles"); expect(a("17", "00", p)).toBe("curl"); expect(a("20", "30")).toBe("medita,pie,limpia"); expect(animo(r(p), LUN)).toBe("bien");
  });
});
