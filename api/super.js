import { j, punto } from "../src/lib/servidor.js";
import { leeCasa } from "../src/lib/servidor-casa.js";
import { precios, producto } from "../src/lib/servidor-super.js";

export const POST = punto(async (r, b) => ((await leeCasa(r, b.casa)) ? j(await (b.que === "producto" ? producto : precios)(r, b)) : j({ error: "casa-no-existe" }, 404)), 3e4);
