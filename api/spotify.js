import { cuerpo, j, redis } from "../src/lib/servidor.js";
import { musica, vuelta } from "../src/lib/servidor-spotify.js";

export const GET = async (req) => {
  const r = redis();
  if (!r) return j({ error: "falta-almacen" }, 503);
  try { return await vuelta(r, new URL(req.url).searchParams); } catch (e) { console.error(e); return j({ error: "almacen-no-responde" }, 502); }
};
export const POST = async (req) => {
  const r = redis(), b = await cuerpo(req, 2e4);
  if (!r) return j({ error: "falta-almacen" }, 503);
  if (!b) return j({ error: "json" }, 400);
  try { return j(await musica(r, b, new URL(req.url).origin)); } catch (e) { if (!e.codigo) console.error(e); return j({ error: e.codigo || "almacen-no-responde", ...(e.espera ? { espera: e.espera } : {}) }, e.estado || 502); }
};
