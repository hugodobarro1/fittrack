import Figura, { useCatalogo } from "./Figura.jsx";
import { MATIZ } from "../lib/figuras.js";
import { delCatalogo, EQUIPO } from "../lib/catalogo.js";
import { ejercicio } from "../lib/motor.js";
import { historial } from "../lib/rutinas.js";
import { records } from "../lib/entreno.js";
import { cuando, iso } from "../lib/fecha.js";
import { comoSePesa, enSegundos } from "../data/ejercicios.js";
import "../biblioteca.css";

const n1 = (x) => String(x).replace(".", ","), may = (s) => s.charAt(0).toUpperCase() + s.slice(1), y = (l) => l.join(", ").replace(/, ([^,]*)$/, " y $1");
// Series seguidas con el mismo peso, juntas: «20 kg × 10, 10 y 8».
export function dichas(S, n) {
  const u = enSegundos(n) ? " segundos" : "", G = [];
  for (const s of S) { const k = s.kg || 0; if (G.at(-1)?.k === k) G.at(-1).r.push(s.reps); else G.push({ k, r: [s.reps] }); }
  return G.map((g) => (g.k ? `${n1(g.k)} kg × ${y(g.r)}` : y(g.r)) + u).join("; ");
}
// Todo lo que se sabe de un ejercicio: cómo se hace, qué trabaja, la última vez y la mejor marca.
export default function FichaEjercicio({ R, n }) {
  useCatalogo();
  const e = ejercicio(R, n), c = delCatalogo(n) || e, H = historial(R, n), m = records(R)[n], hoy = iso(new Date()), eq = (c.eq || []).map((k) => EQUIPO[k].toLowerCase()), pesa = comoSePesa(n);
  return <div className="ficha"><Figura n={n} viva size="100%" />
    <p className="flojo">{may(c.y || e.muscle.toLowerCase())}. {c.eq ? (eq.length ? `Con ${y(eq)}. ` : c.propio ? "" : "Sin material. ") : ""}{!e.bw && pesa ? `El peso se apunta ${pesa === "la mancuerna" ? "de una sola mancuerna" : pesa}. ` : ""}{MATIZ[n]}</p>
    <ul className="cues">{e.cues.map((x) => <li key={x}>{x}</li>)}</ul>
    <dl className="datos">{H.ult && <div><dt>Última vez</dt><dd>{dichas(H.ult.series, n)}<small>{may(cuando(H.ult.fecha, hoy))}</small></dd></div>}
      {m && <div><dt>Mejor marca</dt><dd>{dichas([m], n)}{!m.kg && !enSegundos(n) ? " seguidas" : ""}<small>{may(cuando(m.fecha, hoy))}</small></dd></div>}
      {!H.dias && <div><dt>Todavía no lo has hecho</dt></div>}</dl></div>;
}
