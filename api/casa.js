import { atiende } from "../src/lib/servidor-casa.js";
import { j, punto } from "../src/lib/servidor.js";

// La dirección la pone Vercel y no se puede falsear desde fuera. Sirve para saber que dos aparatos están en la misma red.
export const POST = punto(async (r, b, req) => {
  const ip = (req.headers.get("x-vercel-forwarded-for") || "").split(",")[0].trim();
  const x = await atiende(r, b, Date.now(), { ip, origen: new URL(req.url).origin });
  return j(x.body, x.status);
});
