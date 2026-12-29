import { atiende } from "../src/lib/servidor-casa.js";
import { j, punto } from "../src/lib/servidor.js";

export const POST = punto(async (r, b) => { const x = await atiende(r, b); return j(x.body, x.status); });
