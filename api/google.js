import { j, punto } from "../src/lib/servidor.js";
import { leeCasa } from "../src/lib/servidor-casa.js";
import { dejaMovil, eventosDe, pideMovil } from "../src/lib/servidor-google.js";

export const POST = punto(async (r, b, req) => {
  const R = await leeCasa(r, b.casa);
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const quien = (req.headers.get("user-agent") || "").match(/Android [^;)]*; *(.+?) Build\//)?.[1]; // el modelo de móvil
  if (b.movil === "pide") return j(await pideMovil(R, { redis: r, casa: b.casa, quien, espera: 7e3 }));
  if (b.movil === "deja") return j(await dejaMovil(r, b.casa, R, b, quien));
  return j({ eventos: await eventosDe(r, b.casa, R, { forzar: b.forzar === true }) });
});
