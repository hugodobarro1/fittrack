// Las copias de cada día: las de dentro (ver y abrir) y la que pide el repositorio privado de GitHub, sin llave o con la antigua.
import { createHash, randomBytes } from "node:crypto";
import { j, punto } from "../src/lib/servidor.js";
import { casaDe, hayCasa, huellaDe, leeCasa } from "../src/lib/servidor-casa.js";
import { abreFoto, estadoCopias, esSuCopia, foto, limpia } from "../src/lib/servidor-copias.js";

const de = (ll) => "copia:" + createHash("sha256").update(String(ll)).digest("hex"), suyas = (x) => String(x || "").split(" ").filter(Boolean);
export async function copia(r, b, _req, vale = esSuCopia) {
  if (b.ficha) {
    if (!(await vale(b.ficha))) return j({ error: "ficha" }, 403);
    const l = await r.smembers("casas");
    if (l.length !== 1) return j({ error: "casa-no-existe" }, 404);
    if (b.que === "guardada") { await r.set("copia-ult:" + l[0], String(Date.now())); return j({ ok: true }); } // cuenta como hecha cuando ya está guardada
    const R = await leeCasa(r, casaDe(l[0]));
    return R ? j(limpia(R)) : j({ error: "casa-no-existe" }, 404);
  }
  if (b.casa) {
    if (!(await hayCasa(r, b.casa))) return j({ error: "casa-no-existe" }, 404);
    const id = huellaDe(b.casa);
    if (b.que === "llave") { // la anterior sigue valiendo hasta que GitHub use la nueva: copiarla dos veces no rompe nada
      const llave = randomBytes(24).toString("hex"), l = [...suyas(await r.get("copia-de:" + id)), de(llave)], sobran = l.splice(0, Math.max(0, l.length - 5));
      await r.set(de(llave), id); await r.set("copia-de:" + id, l.join(" "));
      for (const x of sobran) await r.del(x);
      return j({ llave });
    }
    if (b.que === "dia") { const datos = await abreFoto(r, b.casa, b.dia); return datos ? j({ datos }) : j({ error: "sin-copia" }, 404); }
    await foto(r, b.casa);
    return j(await estadoCopias(r, b.casa));
  }
  const id = /^[a-f0-9]{48}$/.test(b.llave) && (await r.get(de(b.llave)));
  if (!id) return j({ error: "llave" }, 404);
  const R = await leeCasa(r, casaDe(id));
  if (!R) return j({ error: "casa-no-existe" }, 404);
  const l = suyas(await r.get("copia-de:" + id)), i = l.indexOf(de(b.llave));
  if (i > 0) { for (const x of l.slice(0, i)) await r.del(x); await r.set("copia-de:" + id, l.slice(i).join(" ")); }
  await r.set("copia-ult:" + id, String(Date.now()));
  return j(limpia(R));
}
export const POST = punto(copia);
