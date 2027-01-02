import { DEMO, pendientes, useLocal } from "../lib/store.js";
import { sinEnviar, sinSitio } from "../lib/sync.js";

// Solo si lleva un rato sin poder enviar. Se quita solo.
export default function SinEnviar({ d }) {
  const L = useLocal(), n = DEMO || !L.casa || !L.falla ? 0 : sinEnviar(L, pendientes(), Math.max(+d, L.falla)), m = DEMO || !L.casa ? 0 : sinSitio();
  return <>{n > 0 && <p className="sinenviar" role="status">{n === 1 ? "1 cosa sin enviar" : `${n} cosas sin enviar`}. Aquí está guardado.</p>}
    {m > 0 && <p className="sinenviar" role="status">{m === 1 ? "1 cosa no cabe en tu casa y solo está" : `${m} cosas no caben en tu casa y solo están`} en este aparato.</p>}</>;
}
