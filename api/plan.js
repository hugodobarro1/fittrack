import { j, punto } from "../src/lib/servidor.js";
import { recibePlan } from "../src/lib/servidor-plan.js";

export const POST = punto(async (r, b) => { const x = await recibePlan(r, b); return j(x.body, x.status); }, 2e5);
