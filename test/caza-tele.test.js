// Lo que puede salir mal con una tele de por medio: doble toque, el móvil a la vez, medianoche, sin red.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { fusiona, val } from "../src/lib/registros.js";
import { iso, masDias } from "../src/lib/fecha.js";
import { recetas } from "../src/lib/motor.js";

const AHORA = new Date(2027, 0, 5, 14, 30), hoy = iso(AHORA);
let R, k; const mete = (c, t) => { if (c) { k = t || k + 1; R = fusiona(R, Object.fromEntries(Object.entries(c).map(([q, v]) => [q, { v, t: k }]))); } return !!c; };
const comida = (s = "Comida") => datosTele(R, AHORA).pases[1].l.find((i) => i.hacer?.slot === s);
const haz = (h) => mete(haceTele(R, h, +AHORA));
beforeEach(() => { vi.useFakeTimers({ now: AHORA }); R = {}; k = 1; return () => vi.useRealTimers(); });

describe("marcar desde la tele", () => {
  it("un segundo toque, o el móvil que se adelanta, no quita lo marcado", () => {
    const y = comida(); expect(y.hacer).toMatchObject({ que: "comer", ya: false, f: hoy });
    expect(haz(y.hacer)).toBe(true); expect(haz(y.hacer)).toBe(false); expect(val(R, `comido/${hoy}/${y.hacer.slot}`)).toBeTruthy();
    const x = comida(); expect(x.hacer.ya).toBe(true);
    expect(haz(x.hacer)).toBe(true); expect(val(R, `comido/${hoy}/${y.hacer.slot}`)).toBeUndefined(); // a propósito, sí
  });
  it("lo mismo con una tarea", () => {
    mete({ "tarea/a": { n: "Basura", fecha: hoy, hora: "15:00" } });
    const h = { que: "tarea", id: "a", f: hoy, ya: false }; expect([haz(h), haz(h)]).toEqual([true, false]); expect(val(R, "tarea/a").hechas).toEqual({ [hoy]: 1 });
  });
  it("una pantalla de ayer no marca las comidas de hoy", () => {
    expect(haz({ ...comida().hacer, f: masDias(hoy, -1) })).toBe(false); expect(haz(comida().hacer)).toBe(true);
  });
  it("Deshacer no se lleva lo que otro aparato ha cambiado después", () => {
    const h = comida("Desayuno").hacer; haz(h);
    const d = Object.keys(val(R, "tele/ultimo").antes).find((x) => x.startsWith("despensa/")); expect(d).toBeTruthy();
    mete({ [d]: { g: 5000 } }); haz({ que: "deshaz" });
    expect(val(R, d)).toEqual({ g: 5000 }); expect(val(R, `comido/${hoy}/${h.slot}`)).toBeUndefined();
  });
  it("poner el reloj de cocina o pausar la cinta dos veces no lo deja como estaba", () => {
    mete({ "tele/cocina": { r: Object.keys(recetas(R))[0], paso: 0 } });
    expect([haz({ que: "crono", min: 5, ya: false }), haz({ que: "crono", min: 5, ya: false })]).toEqual([true, false]); expect(val(R, "tele/cocina").fin).toBeTruthy();
    mete({ "tele/cocina": null }); haz({ que: "cinta" });
    expect([haz({ que: "pausa", ya: false }), haz({ que: "pausa", ya: false })]).toEqual([true, false]); expect(val(R, "corriendo").parado).toBeTruthy();
  });
  it("corregir desde la tele también la quita de la ronda", () => {
    const s = (ok) => ({ t: "normal", kg: 20, reps: 8, ok });
    mete({ vivo: { nombre: "Entreno libre", rutina: "libre", ini: +AHORA - 6e5, ej: 0, cal: true, hecha: [0, 0], ronda: [[0, 0]], descanso: +AHORA + 6e4, ejercicios: [{ n: "Press mancuernas", series: [s(true), s(false)] }] } });
    haz({ que: "corrige" }); expect(val(R, "vivo")).toMatchObject({ ronda: [], hecha: null, descanso: null });
  });
});

// src/tele/tele.js tal cual, con una página y un servidor de mentira
function tele({ casa = "c", sesion = {} } = {}) {
  const red = [], dicho = [], guardado = { casa }, el = () => ({ style: {}, addEventListener() {}, innerHTML: "", className: "" }), raiz = el(), nota = el(); let vivo = false;
  const vista = { roto: (x) => dicho.push(x), falla: (x) => dicho.push("falla: " + x), recibe: (j) => dicho.push(j.n), viva: () => vivo, para: () => dicho.push("para"), abre: () => dicho.push("abre"), tecla: () => false }; let manda;
  class XHR { open(_, u) { this.u = u; } setRequestHeader() {} send(b) { this.b = JSON.parse(b); red.push(this); } abort() { this.corta = true; } da(status, j) { Object.assign(this, { readyState: 4, status, responseText: j ? JSON.stringify(j) : "" }); this.onreadystatechange(); } }
  const almacen = (o) => ({ getItem: (x) => o[x] || null, setItem: (x, v) => { o[x] = v; }, removeItem: (x) => { delete o[x]; } }), location = { protocol: "http:", reload: vi.fn() };
  const document = { cookie: "", body: { style: {} }, documentElement: {}, getElementById: (x) => (x === "tv" ? raiz : nota), addEventListener() {} }, PintaTele = { ahora: () => Date.now(), monta: (_, m) => { manda = m; return vista; } }, window = { innerWidth: 960, innerHeight: 540 };
  new Function("window", "document", "location", "localStorage", "sessionStorage", "XMLHttpRequest", "PintaTele", "screen", readFileSync("src/tele/tele.js", "utf8"))(window, document, location, almacen(guardado), almacen(sesion), XHR, PintaTele, { height: 540 });
  return { red, dicho, guardado, sesion, location, window, raiz, pulsa: (...a) => manda(...a), abre: (x) => { vivo = x; }, hacer: () => red.filter((x) => x.b.hacer).map((x) => x.b.hacer.que) };
}
const D = (x) => ({ ver: "1", modo: "pases", ...x });
describe("la página de la tele", () => {
  it("lo pulsado va de uno en uno y repetirlo sin respuesta no cuenta, salvo subir y bajar", () => {
    const t = tele(); t.red[0].da(200, D());
    for (const h of ["terminar", "terminar"]) t.pulsa({ que: h }); for (let i = 0; i < 3; i++) t.pulsa({ que: "reps", mas: 1 });
    expect(t.hacer()).toEqual(["terminar"]); for (let i = 1; i < 5; i++) t.red[i].da(200, D()); expect(t.hacer()).toEqual(["terminar", "reps", "reps", "reps"]); expect(t.red.length).toBe(5);
  });
  it("lo pulsado no espera a una pregunta colgada, y su respuesta vieja no pinta encima", () => {
    const t = tele(); t.red[0].da(200, D()); vi.advanceTimersByTime(21e3); expect(t.red.length).toBe(2);
    t.pulsa({ que: "comer" }); expect(t.red[1].corta).toBe(true); t.red[2].da(200, D({ n: "nuevo" })); t.red[1].da(200, D({ n: "viejo" })); expect(t.dicho).not.toContain("viejo");
  });
  it("si no llega, se dice y se pregunta cómo ha quedado", () => {
    const t = tele(); t.red[0].da(200, D()); t.pulsa({ que: "comer" }); t.red[1].da(0); expect(t.dicho.at(-1)).toMatch(/^falla: No hay conexión/); vi.advanceTimersByTime(1100); expect(t.red.length).toBe(3);
    t.red[2].da(200, D()); const n = t.dicho.length; t.pulsa({ que: "asaltos" }, true); t.red[3].da(0); expect(t.dicho.slice(n).join()).not.toContain("falla"); // lo que manda ella sola, no
  });
  it("si se borra la casa pide un código, uno solo, y suelta la pantalla", () => {
    const t = tele(); t.red[0].da(200, D()); t.pulsa({ que: "comer" }); t.pulsa({ que: "supl" }); t.red[1].da(404, { error: "casa-no-existe" });
    expect(t.red.slice(2).map((x) => x.b.accion)).toEqual(["codigo"]); expect([t.guardado.casa, t.raiz.className]).toEqual(["", "tv osc"]); expect(t.dicho).toContain("para");
    t.pulsa({ que: "supl" }); vi.advanceTimersByTime(10e3); expect(t.red.length).toBe(3);
  });
  it("con una versión nueva se recarga y vuelve al entreno que había abierto", () => {
    const t = tele(); t.red[0].da(200, D()); t.abre(true); vi.advanceTimersByTime(21e3); t.red[1].da(200, D({ ver: "2" })); expect(t.location.reload).toHaveBeenCalledTimes(1);
    const u = tele({ sesion: t.sesion }); u.red[0].da(200, D({ ver: "2" })); expect(u.dicho).toContain("abre"); expect(u.sesion).toEqual({}); expect(u.window.telelista).toBe(true);
  });
});
