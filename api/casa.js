import { Redis } from "@upstash/redis";
import { atiende } from "../src/lib/servidor-casa.js";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token, automaticDeserialization: false }) : null;
const j = (x, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });

export async function POST(req) {
  if (!redis) return j({ error: "falta-almacen" }, 503);
  const texto = await req.text();
  if (texto.length > 3e6) return j({ error: "demasiado-grande" }, 413);
  let b;
  try { b = JSON.parse(texto); } catch { return j({ error: "json" }, 400); }
  try { const r = await atiende(redis, b); return j(r.body, r.status); } catch (e) { console.error(e); return j({ error: "almacen-no-responde" }, 502); }
}
