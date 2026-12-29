// El conector para tu cuenta de Claude. Sin permiso dado desde la app, aquí no se pasa.
import { j, redis } from "../src/lib/servidor.js";
import { deQuien } from "../src/lib/servidor-permiso.js";
import { manejador } from "../src/lib/servidor-mcp.js";

async function atiende(req) {
  try {
    const r = redis(), o = new URL(req.url).origin;
    if (!r) return j({ error: "falta-almacen" }, 503);
    const id = await deQuien(r, req);
    if (!id) return new Response(JSON.stringify({ error: "invalid_token" }), { status: 401, headers: { "content-type": "application/json", "cache-control": "no-store", "www-authenticate": `Bearer resource_metadata="${o}/.well-known/oauth-protected-resource/api/mcp", scope="casa"` } });
    return await manejador(r, id).fetch(req);
  } catch (e) { console.error(e); return j({ error: "server_error" }, 502); }
}
export const GET = atiende, POST = atiende, DELETE = atiende;
