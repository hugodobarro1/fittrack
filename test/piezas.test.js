import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pieza } from "../src/piezas.js";

describe("el trozo de cada ruta", () => {
  it("Hoy no espera a nada; las demás piden la suya, igual que las reparte App.jsx", () => {
    for (const r of ["hoy", "apuntar", "", "compra-x", "claude-12", "mercadona-9", "comidas"]) expect(pieza(r)).toBe(null);
    for (const [r, k] of [["comida", "comida"], ["comida-hechas", "comida"], ["entreno", "entreno"], ["charla-noche", "charla"], ["ajustes-comida-no", "ajustes"], ["plan-ab", "ajustes"], ["propuesta-1", "ajustes"], ["tele-calma", "tele"], ["unir-123456", "unir"], ["acceso-a", "unir"], ["entra-", "unir"], ["claude-123456", "claude"], ["mercadona", "mercadona"], ["mercadona-2", "mercadona"], ["repaso", "repaso"]]) expect(pieza(r)).toBe(k);
  });
});

// El trabajador con dos publicaciones de mentira: la copia es entera o no es, y lo viejo se va a la segunda.
describe("la copia sin conexión", () => {
  const X = "https://x", sw = (trozos, c, red) => { const h = {}, guion = readFileSync("public/sw.js", "utf8").replace("const PIEZAS = [], TODOS = [];", `const PIEZAS = ${JSON.stringify(trozos)}, TODOS = PIEZAS;`);
    new Function("self", "caches", "fetch", "location", guion)({ addEventListener: (n, f) => { h[n] = f; }, skipWaiting() {}, clients: { claim() {} } }, { open: async () => c, keys: async () => ["hoy-2"], match: c.match }, red, { origin: X });
    return (n) => { let p; h[n]({ waitUntil: (q) => { p = q; } }); return p; }; };
  const caja = () => { const m = new Map(), k = (u) => u.url?.replace(X, "") || u; return { m, match: async (u) => m.get(k(u))?.clone(), put: async (u, r) => { m.set(k(u), r); }, delete: async (u) => m.delete(k(u)), keys: async () => [...m.keys()].map((u) => ({ url: X + u })) }; };
  const de = (v, falta) => async (u) => (u === falta ? new Response("", { status: 404 }) : new Response(u === "/" ? `<script src="/assets/index-${v}.js">` : u)), l = (v) => [`/assets/index-${v}.js`, `/assets/Comida-${v}.js`, "/assets/react.js"];
  it("no cambia la página hasta tener todos sus trozos y borra lo de hace dos versiones", async () => {
    const c = caja(), pagina = async () => (await c.match("/")).text();
    let va = sw(l("a"), c, de("a")); await va("install"); await va("activate"); expect(await pagina()).toContain("index-a");
    await expect(sw(l("b"), c, de("b", "/assets/Comida-b.js"))("install")).rejects.toThrow(); expect(await pagina()).toContain("index-a");
    await expect(sw(l("b"), c, de("c"))("install")).rejects.toThrow(); // se ha publicado otra mientras tanto
    va = sw(l("b"), c, de("b")); await va("install"); await va("activate"); expect(await pagina()).toContain("index-b"); expect(c.m.has("/assets/Comida-a.js")).toBe(true);
    va = sw(l("c"), c, de("c")); await va("install"); await va("activate"); expect([...c.m.keys()].filter((u) => u.startsWith("/assets/")).sort()).toEqual([...l("b"), ...l("c")].sort().filter((u, i, a) => a.indexOf(u) === i));
  });
});
