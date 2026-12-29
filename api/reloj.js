import { handleSchedule } from "@vercel/schedules";
import { redis } from "../src/lib/servidor.js";
import { casaDe } from "../src/lib/servidor-casa.js";
import { pasada } from "../src/lib/servidor-avisos.js";

// Privada: solo la llama el reloj de Vercel (vercel.json, schedules).
export const POST = handleSchedule(async () => {
  const r = redis();
  if (!r || process.env.VERCEL_ENV !== "production") return;
  for (const id of await r.smembers("casas-avisos")) await pasada(r, casaDe(id));
});
