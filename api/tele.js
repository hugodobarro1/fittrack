import { j, punto } from "../src/lib/servidor.js";
import { escribeCasa, leeCasa } from "../src/lib/servidor-casa.js";
import { eventosDe } from "../src/lib/servidor-google.js";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { musicaTele } from "../src/lib/servidor-spotify.js";
import { fusiona } from "../src/lib/registros.js";

const ver = process.env.VERCEL_GIT_COMMIT_SHA || "local"; // al cambiar la versión, la tele se recarga sola
export const POST = punto(async (r, b) => {
  let R = await leeCasa(r, b.casa);
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const c = b.hacer && haceTele(R, b.hacer);
  if (c) R = fusiona(R, await escribeCasa(r, b.casa, c, R));
  const [musica, google] = await Promise.all([musicaTele(r, b.casa, R, b.hacer?.musica), eventosDe(r, b.casa, R)]);
  return j({ musica, ...datosTele(R, new Date(), google), ver });
});
