import { beforeAll, expect, it, vi } from "vitest";

// Un historial de mentira que avisa como el del navegador: atrás llega más tarde, cambiar la dirección también avisa.
const pasos = [{ hash: "#hoy", state: null }]; let i = 0;
const oyen = [], avisa = () => oyen.forEach((f) => f()), espera = (ms = 15) => new Promise((f) => setTimeout(f, ms));
const va = (x) => { pasos.splice(i + 1); pasos.push(x); i++; };
const atras = async () => { if (i) { i--; avisa(); } await espera(); };
const historial = { get state() { return pasos[i].state; }, pushState: (state) => va({ hash: pasos[i].hash, state }), replaceState: (state) => { pasos[i].state = state; }, back: () => setTimeout(atras, 2) };
const sitio = { search: "", get hash() { return pasos[i].hash; }, set hash(r) { const h = "#" + r.replace(/^#/, ""); if (h !== pasos[i].hash) { va({ hash: h, state: null }); setTimeout(avisa); } }, replace: (h) => { pasos[i] = { hash: h, state: null }; setTimeout(avisa); } };

let C;
beforeAll(async () => {
  vi.stubGlobal("window", globalThis); vi.stubGlobal("history", historial); vi.stubGlobal("location", sitio);
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} }); vi.stubGlobal("addEventListener", (e, f) => { if (e === "popstate") oyen.push(f); });
  C = await import("../src/ui/comun.jsx");
});
// Una hoja que al cerrarse se da de baja, como hace React al quitarla.
const hoja = () => { const h = { abierta: true }, sal = { current: () => { h.abierta = false; baja(); } }, baja = C.apila(sal); h.cierra = () => sal.current(); h.sal = sal; h.baja = baja; return h; };
const ruta = () => pasos.slice(0, i + 1).map((p) => p.hash + (p.state ? "*" : "")).join(" ");

it("atrás cierra la hoja y no cambia la pantalla de debajo", async () => {
  sitio.hash = "comida"; await espera();
  const h = hoja(); await espera(); expect(ruta()).toBe("#hoy #comida #comida*");
  await atras(); expect(h.abierta).toBe(false); expect(ruta()).toBe("#hoy #comida");
});
it("cerrarla con la X no deja un paso de más", async () => {
  const h = hoja(); await espera(); h.cierra(); await espera(30); expect(ruta()).toBe("#hoy #comida");
});
it("pasar de una hoja a otra no cierra la segunda", async () => {
  const a = hoja(); await espera(); a.cierra(); const b = hoja(); await espera(30);
  expect(b.abierta).toBe(true); expect(ruta()).toBe("#hoy #comida #comida*"); await atras(); expect(b.abierta).toBe(false);
});
it("si al salir pregunta, atrás la deja abierta y el siguiente atrás la cierra", async () => {
  const h = hoja(), cierra = h.sal.current; let duda = 0; h.sal.current = () => (duda++ ? cierra() : undefined); await espera();
  await atras(); expect(h.abierta).toBe(true); expect(ruta()).toBe("#hoy #comida #comida*");
  await atras(); expect(h.abierta).toBe(false); expect(ruta()).toBe("#hoy #comida");
});
it("ir a otra pantalla desde una hoja: atrás vuelve a la de antes", async () => {
  const h = hoja(); await espera(); h.cierra(); C.ir("charla"); await espera(30); expect(ruta()).toBe("#hoy #comida #charla");
  await atras(); expect(ruta()).toBe("#hoy #comida");
});
it("una hoja con dirección propia no añade pasos", async () => {
  C.ir("plan-abc"); const h = hoja(); await espera(); expect(ruta()).toBe("#hoy #comida #plan-abc"); h.baja(); await espera(); await atras();
});
it("una altura en metros no se guarda como centímetros", () => {
  expect([C.leeNumero("1,80", 100, 230), C.leeNumero("180", 100, 230), C.leeNumero(" 74,5 ", 35, 250), C.leeNumero("", 0.1, 500), C.leeNumero("abc", 0.1, 500)]).toEqual([undefined, 180, 74.5, null, undefined]);
});
