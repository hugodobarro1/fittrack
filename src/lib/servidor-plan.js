// Los planes de los asesores llegan solos a la app: vienen firmados, se comprueban y quedan a la espera de un sí.
// Aquí solo está la mitad pública de la llave: sirve para reconocer la firma, no para firmar.
import { createPublicKey, verify } from "node:crypto";
import { casaDe, escribeCasa, leeCasa } from "./servidor-casa.js";
import { manda } from "./servidor-avisos.js";
import { recetas } from "./motor.js";
import { revisa } from "./plan.js";
import { iso } from "./fecha.js";

const PUBLICA = "MCowBQYDK2VwAyEAKhQCFQvtdxE+oLdi58KQwi8NYw2xKYKwz1SJVBDxgQA=";
const firmado = (b, publica) => { try { return verify(null, Buffer.from(`${b.t}.${b.plan}`), createPublicKey({ key: Buffer.from(publica, "base64"), format: "der", type: "spki" }), Buffer.from(b.firma, "base64")); } catch { return false; } };

export async function recibePlan(redis, b, { publica = PUBLICA, ahora = Date.now(), envia } = {}) {
  const r = (status, body) => ({ status, body });
  if (typeof b.plan !== "string" || typeof b.firma !== "string" || !Number.isSafeInteger(b.t) || !firmado(b, publica)) return r(403, { error: "firma" });
  if (Math.abs(ahora - b.t) > 10 * 60e3) return r(403, { error: "firma-caducada" });
  if (b.plan.length > 28000) return r(413, { error: "demasiado-largo" });
  let p; try { p = JSON.parse(b.plan); } catch { return r(400, { error: "json" }); }
  let casas = 0, avisados = 0;
  for (const h of await redis.smembers("casas")) {
    const casa = casaDe(h), R = await leeCasa(redis, casa);
    if (!R) continue;
    const mal = revisa(p, Object.keys(recetas(R)));
    if (mal.length) return r(400, { error: "plan", mal });
    const id = String(b.t), k = "propuesta/" + id;
    if (R[k]) return r(409, { error: "repetido" });
    await escribeCasa(redis, casa, { [k]: { plan: p, fecha: iso(new Date(ahora)) } }, R, ahora);
    casas++;
    if (new Date(ahora).getHours() >= 9 && new Date(ahora).getHours() < 22) avisados += await manda(redis, casa, { titulo: p.titulo, texto: "Míralo y dime si lo pongo", ir: "propuesta-" + id, k: "propuesta" + id }, envia);
  }
  return casas ? r(200, { casas, avisados }) : r(404, { error: "sin-casa" });
}
