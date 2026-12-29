import { j, punto } from "../src/lib/servidor.js";
import { leeCasa } from "../src/lib/servidor-casa.js";
import { eventosDe } from "../src/lib/servidor-google.js";

export const POST = punto(async (r, b) => {
  const R = await leeCasa(r, b.casa);
  return R ? j({ eventos: await eventosDe(r, b.casa, R, { forzar: b.forzar === true }) }) : j({ error: "casa-no-existe" }, 404);
});
