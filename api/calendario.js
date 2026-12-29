import { lee, urlValida } from "../src/lib/servidor-calendario.js";

const j = (x, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });
const FECHA = /^\d{4}-\d\d-\d\d$/;

export async function POST(req) {
  const { url, desde, hasta, zona } = await req.json().catch(() => ({}));
  if (!urlValida(url)) return j({ error: "url-no-valida" }, 400);
  if (!FECHA.test(desde) || !FECHA.test(hasta) || typeof zona !== "string") return j({ error: "fechas" }, 400);
  try {
    const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(9000) });
    if (!r.ok) return j({ error: r.status === 404 ? "url-no-valida" : "google-no-responde" }, 502);
    const t = await r.text();
    if (t.length > 15e6) return j({ error: "demasiado-grande" }, 413);
    return j({ eventos: lee(t, desde, hasta, zona) });
  } catch { return j({ error: "google-no-responde" }, 502); }
}
