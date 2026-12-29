// node scripts/plan-enlace.mjs plan.json [https://tu-app]
// Comprueba un plan (formato en docs/plan.md) y escribe el enlace que lo abre en la app.
import { readFileSync } from "node:fs";
import { cierra, resumen, revisa } from "../src/lib/plan.js";
const [fichero, base = "https://fittrack-puce-two.vercel.app"] = process.argv.slice(2);
const p = JSON.parse(readFileSync(fichero, "utf8")), mal = revisa(p);
if (mal.length) { console.error(mal.join("\n")); process.exit(1); }
console.error(resumen(p).join("\n") + "\n");
console.log(`${base}/#plan-${cierra(p)}`);
