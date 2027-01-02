import { handleSchedule } from "@vercel/schedules";
import { redis } from "../src/lib/servidor.js";
import { casaDe } from "../src/lib/servidor-casa.js";
import { pasada } from "../src/lib/servidor-avisos.js";
import { foto, vigila } from "../src/lib/servidor-copias.js";

// Privada: solo la llama el reloj de Vercel (vercel.json, schedules).
export const POST = handleSchedule(async () => {
  const r = redis();
  if (!r || process.env.VERCEL_ENV !== "production") return;
  // Lo primero, la copia del día. Si falla, los avisos salen igual.
  for (const id of await r.smembers("casas")) try { await foto(r, casaDe(id)); await vigila(r, casaDe(id)); } catch (e) { console.error("copia", e); }
  for (const id of await r.smembers("casas-avisos")) await pasada(r, casaDe(id));
});
