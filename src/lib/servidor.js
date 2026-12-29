// Lo común de las funciones del servidor: el almacén, las respuestas y leer lo que llega.
import { Redis } from "@upstash/redis";

let r;
export function redis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return r ||= url && token ? new Redis({ url, token, automaticDeserialization: false }) : null;
}
export const j = (x, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });
export async function cuerpo(req, max = 3e6) {
  const t = await req.text();
  if (t.length > max) return null;
  try { return JSON.parse(t); } catch { return null; }
}
// Envuelve una función: comprueba el almacén y que nada reviente sin respuesta.
export const punto = (f, max) => async (req) => {
  const alm = redis(), b = await cuerpo(req, max);
  if (!alm) return j({ error: "falta-almacen" }, 503);
  if (!b) return j({ error: "json" }, 400);
  try { return await f(alm, b, req); } catch (e) { console.error(e); return j({ error: e.codigo || "almacen-no-responde" }, e.estado || 502); }
};
