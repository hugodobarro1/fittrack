import { DEMO, pendientes, useLocal } from "../lib/store.js";
import { sinEnviar } from "../lib/sync.js";

// Solo si lleva un rato sin poder enviar. Se quita solo.
export default function SinEnviar({ d }) {
  const L = useLocal(), n = DEMO || !L.casa || !L.falla ? 0 : sinEnviar(L, pendientes(), Math.max(+d, L.falla));
  return n > 0 && <p className="sinenviar" role="status">{n === 1 ? "1 cosa sin enviar" : `${n} cosas sin enviar`}. Aquí está guardado.</p>;
}
