// La copia de cada día. Un repositorio privado de GitHub la pide con una llave que solo sirve para leer.
import { createHash, randomBytes } from "node:crypto";
import { j, punto } from "../src/lib/servidor.js";
import { casaDe, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";

const de = (ll) => "copia:" + createHash("sha256").update(String(ll)).digest("hex"), suyas = (x) => String(x || "").split(" ").filter(Boolean);
export async function copia(r, b) {
  if (b.casa) {
    if (!(await leeCasa(r, b.casa))) return j({ error: "casa-no-existe" }, 404);
    const id = huellaDe(b.casa);
    if (b.que === "llave") { // la anterior sigue valiendo hasta que GitHub use la nueva: copiarla dos veces no rompe nada
      const llave = randomBytes(24).toString("hex"), l = [...suyas(await r.get("copia-de:" + id)), de(llave)], sobran = l.splice(0, Math.max(0, l.length - 5));
      await r.set(de(llave), id); await r.set("copia-de:" + id, l.join(" "));
      for (const x of sobran) await r.del(x);
      return j({ llave });
    }
    return j({ ultima: +(await r.get("copia-ult:" + id)) || null });
  }
  const id = /^[a-f0-9]{48}$/.test(b.llave) && (await r.get(de(b.llave)));
  if (!id) return j({ error: "llave" }, 404);
  const R = await leeCasa(r, casaDe(id));
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const l = suyas(await r.get("copia-de:" + id)), i = l.indexOf(de(b.llave));
  if (i > 0) { for (const x of l.slice(0, i)) await r.del(x); await r.set("copia-de:" + id, l.slice(i).join(" ")); }
  await r.set("copia-ult:" + id, String(Date.now()));
  return j(Object.fromEntries(Object.keys(R).filter((k) => k !== "cfg/google").sort().map((k) => [k, R[k]]))); // sin la conexión con Google
}
export const POST = punto(copia);
