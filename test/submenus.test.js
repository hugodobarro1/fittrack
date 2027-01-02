import { readFileSync, readdirSync, statSync } from "node:fs";
import { expect, it } from "vitest";

// Un enlace a un apartado que ya no existe abre el índice sin avisar: aquí se ve antes.
const lee = (d) => readdirSync(d).flatMap((f) => (statSync(d + "/" + f).isDirectory() ? lee(d + "/" + f) : /\.jsx?$/.test(f) ? [readFileSync(d + "/" + f, "utf8")] : []));
it("los enlaces a Ajustes llevan a un apartado que existe", () => {
  const A = readFileSync("src/pantallas/Ajustes.jsx", "utf8"), P = A.slice(A.indexOf("const PAGINAS"), A.indexOf("const pg ="));
  const enlaces = [...new Set(lee("src").join("\n").match(/ajustes-[a-z]+(-[a-z]+)?(?=["`])/g))];
  expect(enlaces.length).toBeGreaterThan(5);
  for (const e of enlaces) { const [, pag, sub] = e.split("-"); expect(P, e).toContain(`    ${pag}: `); if (sub) expect(P, e).toContain(`["${sub}", `); }
});
