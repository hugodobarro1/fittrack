import { j, punto } from "../src/lib/servidor.js";
import { escribeCasa, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { eventosDe } from "../src/lib/servidor-google.js";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { musicaTele } from "../src/lib/servidor-spotify.js";
import { fusiona } from "../src/lib/registros.js";

const ver = process.env.VERCEL_GIT_COMMIT_SHA || "local"; // al cambiar la versión, la tele se recarga sola
const pronto = (p, ms) => { let t; return Promise.race([p, new Promise((s) => { t = setTimeout(s, ms); })]).finally(() => clearTimeout(t)); };
export const POST = punto(async (r, b) => {
  let R = await leeCasa(r, b.casa);
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const c = b.hacer && haceTele(R, b.hacer);
  if (c) R = fusiona(R, await escribeCasa(r, b.casa, c, R));
  // Spotify y Google pueden tardar medio minuto, y la tele se cansa a los veinte segundos: si no llegan, se pinta con el último calendario guardado. Tras pulsar un botón se espera aún menos.
  const ms = b.hacer ? 4e3 : 15e3, [musica, ev] = await Promise.all([pronto(musicaTele(r, b.casa, R, b.hacer?.musica), ms), pronto(eventosDe(r, b.casa, R), ms)]);
  const g = ev || JSON.parse((await r.get("goog:" + huellaDe(b.casa))) || "null")?.eventos || [];
  return j({ musica, ...datosTele(R, new Date(), g), ver });
});
