import { j, punto } from "../src/lib/servidor.js";
import { leeCasa } from "../src/lib/servidor-casa.js";
import { eventosDe } from "../src/lib/servidor-google.js";
import { conversa, gasto, ordena, reparto, revisaCharla } from "../src/lib/servidor-claude.js";

export const maxDuration = 300;
const sdk = () => import("@anthropic-ai/sdk").then((m) => m.default); // pesa: mirar el gasto no lo necesita
const cual = (e, Anthropic) => e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? "clave-claude" : e instanceof Anthropic.RateLimitError ? "claude-ocupado"
  : e instanceof Anthropic.BadRequestError ? (/credit balance/i.test(e.message) ? "sin-saldo" : "claude-no-responde") : "claude-no-responde";

export const POST = punto(async (r, b, req) => {
  const R = await leeCasa(r, b.casa);
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const hay = !!process.env.ANTHROPIC_API_KEY;
  if (b.que === "gasto") { const [g, por] = await Promise.all([gasto(r), reparto(r)]); return j({ hay, ...g, por }); }
  if (!hay) return j({ error: "falta-claude" }, 503);
  const Anthropic = await sdk();
  if (b.que === "memoria") {
    if (!Array.isArray(b.mensajes) || !b.mensajes.length || b.mensajes.length > 60 || !b.mensajes.every((m) => ["yo", "claude"].includes(m?.de) && typeof m.t === "string" && m.t.length <= 8000) || !Number.isFinite(b.hasta)) return j({ error: "json" }, 400);
    try { return j(await ordena({ redis: r, R, b, cliente: new Anthropic() })); } catch (e) { console.error(e); return j({ e: cual(e, Anthropic) }); }
  }
  if (!revisaCharla(b)) return j({ error: "json" }, 400);
  const google = await eventosDe(r, b.casa, R), cliente = new Anthropic(), en = new TextEncoder();
  let vivo = true;
  const corta = new AbortController(), fuera = () => { vivo = false; corta.abort(); }; // si se va quien pregunta, se deja de gastar
  req.signal?.addEventListener("abort", () => corta.abort());
  return new Response(new ReadableStream({
    async start(c) {
      const manda = (x) => { if (vivo) c.enqueue(en.encode(JSON.stringify(x) + "\n")); };
      const late = setInterval(() => manda({}), 5000); // mientras piensa, la conexión no se queda muda
      try { await conversa({ redis: r, R, google, b, manda, cliente, senal: corta.signal }); } catch (e) { console.error(e); manda({ e: cual(e, Anthropic) }); }
      clearInterval(late);
      if (vivo) c.close();
    },
    cancel: fuera,
  }), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store, no-transform" } });
}, 4.4e6);
