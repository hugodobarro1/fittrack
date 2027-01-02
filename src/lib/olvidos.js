// Entrenos y cintas que se quedaron abiertos. Los terminados se guardan solos; los que van a medias de otro día, se pregunta.
import { val } from "./registros.js";
import { tramoDe } from "./motor.js";
import { acabaCinta, corrido, diaDe, termina } from "./entreno.js";
import { iso } from "./fecha.js";

const hecha = (v) => v.ejercicios.some((e) => e.series.some((s) => s.ok)), entero = (v) => v.ejercicios.every((e) => e.series.every((s) => s.ok));
const viejo = (v, ahora) => diaDe(v) < iso(new Date(ahora)) && ahora - (v.ult || v.ini) > 4 * 36e5; // quien entrena a medianoche no lo ha olvidado
// Lo que se cierra sin preguntar: al salir de la pantalla (`sale`) o pasado un rato. En el libre se espera más, que se van añadiendo ejercicios.
export function cierra(R, sale, ahora = Date.now()) {
  const v = val(R, "vivo"), c = val(R, "corriendo"), libre = v?.rutina === "libre";
  if (v && entero(v) && ((sale && !libre) || ahora - (v.ult || v.ini) > (libre ? 18e5 : 6e5))) return { dicho: "Entreno guardado", cambios: termina(R) };
  if (v && !hecha(v) && viejo(v, ahora)) return { cambios: { vivo: null } };
  const x = c && tramoDe(c, ahora);
  if (x?.fin && (sale || ahora - c.ini - x.total * 1000 > 6e5)) return corrido(c, ahora) > 300 ? { dicho: "Cinta guardada", cambios: acabaCinta(R) } : { cambios: { corriendo: null } };
  return null;
}
// El que se quedó a medias otro día: su fecha, o null.
export const aMedias = (R, ahora = Date.now()) => { const v = val(R, "vivo"); return v && hecha(v) && !entero(v) && viejo(v, ahora) ? diaDe(v) : null; };
export const sigueHoy = (R, ahora = Date.now()) => ({ vivo: { ...val(R, "vivo"), fecha: iso(new Date(ahora)), descanso: null } });
