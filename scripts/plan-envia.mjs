// node scripts/plan-envia.mjs plan.json llave.pem [https://tu-app]
// Firma un plan y lo deja en la app, en Hoy, a la espera de un sí. La llave privada nunca va en el repositorio.
import { readFileSync } from "node:fs";
import { createPrivateKey, sign } from "node:crypto";
import { resumen } from "../src/lib/plan.js";
const [fichero, llave, base = "https://fittrack-puce-two.vercel.app"] = process.argv.slice(2);
const p = JSON.parse(readFileSync(fichero, "utf8")), plan = JSON.stringify(p), t = Date.now();
const firma = sign(null, Buffer.from(`${t}.${plan}`), createPrivateKey(readFileSync(llave))).toString("base64");
const r = await fetch(base + "/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan, t, firma }) });
console.log(resumen(p).join("\n") + "\n\n" + r.status + " " + (await r.text()));
if (!r.ok) process.exit(1);
