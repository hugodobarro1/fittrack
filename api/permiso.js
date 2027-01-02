// Las direcciones del permiso (vercel.json las trae aquí): qué se protege, quién da paso, y los pasos para darlo.
import { cuerpo, j, redis } from "../src/lib/servidor.js";
import * as P from "../src/lib/servidor-permiso.js";

const que = (u) => u.searchParams.get("que") || u.pathname.split("/").pop();
const LIBRE = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, authorization, mcp-protocol-version" };
export const OPTIONS = () => new Response(null, { status: 204, headers: LIBRE });
const con = (f) => async (req) => { try { return await f(req, new URL(req.url)); } catch (e) { console.error(e); return j({ error: "server_error" }, 502); } };

export const GET = con(async (req, u) => {
  const q = que(u), r = redis();
  if (q === "recurso") return Response.json(P.recurso(u.origin), { headers: LIBRE });
  if (q === "servidor") return Response.json(P.servidor(u.origin), { headers: LIBRE });
  if (q === "va" && r) return P.va(r, u.searchParams, u.origin);
  return q === "entra" && r ? P.entra(r, u.searchParams, u.origin, req) : j({ error: "no" }, 404);
});
export const POST = con(async (req, u) => {
  const q = que(u), r = redis();
  if (!r) return j({ error: "falta-almacen" }, 503);
  if (q === "ficha") return P.ficha(r, new URLSearchParams((await req.text()).slice(0, 8000)), u.origin);
  const b = await cuerpo(req, 2e4);
  if (!b) return j({ error: "json" }, 400);
  if (q === "alta") return P.alta(b);
  if (q === "mira") return P.mira(r, b, u.origin);
  if (q === "acepta") return P.acepta(r, b, req);
  if (q === "empieza") return P.empieza(r, b);
  return q === "conexion" ? P.conexion(r, b) : j({ error: "no" }, 404);
});
