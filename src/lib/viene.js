// Lo que cambia la semana que viene en pesas: si pasa de fase y qué pesos suben. Solo lee.
import { planEntreno, sesiones, siguienteSesion, tocaEntreno } from "./motor.js";
import { sugiere } from "./carga.js";
import { suya } from "./registros.js";
import { cuando, lunes, masDias } from "./fecha.js";

const n1 = (x) => String(x).replace(".", ","), may = (s) => s.replace(/^./, (x) => x.toUpperCase());
export function loQueViene(R, hoy) {
  const l = masDias(lunes(hoy), 7), H = sesiones(R).filter((s) => suya(s) && !s.rutina), hecho = H.some((s) => s.fecha === hoy);
  for (let f = hoy; f < l; f = masDias(f, 1)) if (tocaEntreno(R, f) && !(f === hoy && hecho)) return null; // esta semana aún queda entreno
  const dias = Array.from({ length: 7 }, (_, i) => masDias(l, i)).filter((f) => tocaEntreno(R, f)); if (!dias.length || !H.length) return null;
  const S = planEntreno(R).sesiones, O = Object.keys(S), i0 = O.indexOf(siguienteSesion(R)), out = [];
  // La fase de cada día, contando los entrenos de antes como hechos. Se compara con la del último que hizo.
  const antes = planEntreno(Object.fromEntries(Object.entries(R).filter(([k]) => k !== "sesion/" + H.at(-1).id))).fase; let Q = R;
  for (const [i, f] of dias.entries()) {
    const P = planEntreno(Q);
    if (P.fase !== antes) { out.push(`${may(cuando(f, hoy))} pasas a «${P.F.n}». ${P.F.lema}`); break; }
    Q = { ...Q, ["sesion/~" + i]: { v: { nombre: O[(i0 + i) % O.length], fecha: f, ejercicios: [] }, t: 1 } };
  }
  const suben = dias.slice(0, O.length).flatMap((f, i) => { const s = O[(i0 + i) % O.length]; return S[s].map((x) => [x.n || x, sugiere(R, x.n || x, (x.series || planEntreno(R).F.series).findIndex((t) => t !== "aprox"), s, f)]); }).filter(([, s]) => s.sube && s.kg).map(([n, s]) => `${n.toLowerCase()} a ${n1(s.kg)} kg`);
  if (suben.length) out.push(`Subes ${suben.length > 3 ? `${suben.slice(0, 2).join(", ")} y ${suben.length - 2} más` : suben.join(", ").replace(/, ([^,]*)$/, " y $1")}.`);
  return out.length ? out : null;
}
