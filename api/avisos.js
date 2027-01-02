import { j, punto } from "../src/lib/servidor.js";
import { casaDe, hayCasa } from "../src/lib/servidor-casa.js";
import { apunta, claves, contesta, manda, quita, recoge, subValida } from "../src/lib/servidor-avisos.js";

export const POST = punto(async (r, b) => {
  // Desde un botón del aviso: el vale es el permiso.
  if (b.vale) { const x = ["hecho", "paso", "luego", "deshaz"].includes(b.que) && (await contesta(r, String(b.vale), b.que, casaDe)); return x ? j(x) : j({ error: "vale-caducado" }, 404); }
  if (b.que === "recoge") return j({ l: await recoge(r, b.app, Date.now(), Array.isArray(b.vistos) ? b.vistos : null) }); // el número del buzón es el permiso
  if (!(await hayCasa(r, b.casa))) return j({ error: "casa-no-existe" }, 404);
  if (b.que === "clave") return j({ clave: (await claves(r)).publicKey });
  if (b.que === "prueba") return j({ bien: await manda(r, b.casa, { titulo: "Así te avisaré", texto: "Tócalo y se abre la app.", ir: "hoy", k: "prueba" }) });
  if (!subValida(b.sub)) return j({ error: "json" }, 400);
  await (b.que === "quita" ? quita(r, b.casa, b.sub) : apunta(r, b.casa, b.sub));
  return j({ ok: true });
});
