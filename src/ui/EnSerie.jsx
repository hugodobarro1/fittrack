import { useEffect, useRef, useState } from "react";
import { Link2, Minus, Plus } from "lucide-react";
import { di, Hoja } from "./comun.jsx";
import Cifras from "./Cifras.jsx";
import Figura from "./Figura.jsx";
import Aparte from "./Aparte.jsx";
import FichaEjercicio from "./FichaEjercicio.jsx";
import { HUESO, Punto } from "./Brocha.jsx";
import { ejercicio, pauta } from "../lib/motor.js";
import { puntua } from "../lib/tipos.js";
import { cadaLado, otroPeso } from "../lib/discos.js";
import { comoSePesa, enSegundos, TIPO_SERIE } from "../data/ejercicios.js";
import * as A from "../lib/acciones.js";
import "../entreno.css";

// Lo avanzado del entreno en marcha, siempre detrás de un toque: opciones del ejercicio, la lista y corregir una serie.
const n1 = (x) => String(x).replace(".", ","), mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const hechas = (e) => e.series.filter((s) => s.ok).length, breve = (s, bw) => (!s.kg ? `${s.reps}` : `${n1(s.kg)} kg × ${s.reps}`);

export function Numero({ n, v, paso, mueve, pon, id }) {
  const [t, ponT] = useState(null), va = (mas) => pon(mueve ? mueve(mas) : Math.max(0, v + (mas ? paso : -paso)));
  return <div className="numero"><button type="button" aria-label={`Menos ${n}`} onClick={() => va(false)}><Minus strokeWidth={1.7} /></button>
    <label htmlFor={id}><span className="pinta">{t === null && <Cifras t={n1(v)} tonos={HUESO} />}<input id={id} inputMode="decimal" className={t === null ? "tapa" : ""} value={t ?? n1(v)} onFocus={(e) => { ponT(n1(v)); e.target.select(); }} onChange={(e) => ponT(e.target.value)} onBlur={() => { const x = parseFloat((t || "").replace(",", ".")); if (Number.isFinite(x) && x >= 0) pon(x); ponT(null); }} /></span>{n}</label>
    <button type="button" aria-label={`Más ${n}`} onClick={() => va(true)}><Plus strokeWidth={1.7} /></button></div>;
}
// Los dos números de una serie, con los discos debajo.
export function Numeros({ R, n, kg, reps, pon, id = "n" }) {
  const discos = ejercicio(R, n).bw ? "" : cadaLado(R, n, kg);
  return <><div className="numeros">{!ejercicio(R, n).bw && <Numero n={`kg ${comoSePesa(n)}`.trim()} id={id + "-kg"} v={kg} mueve={(mas) => otroPeso(R, n, kg, mas)} pon={(kg) => pon({ kg })} />}<Numero n={enSegundos(n) ? "segundos" : "repes"} id={id + "-re"} v={reps} paso={enSegundos(n) ? 5 : 1} pon={(reps) => pon({ reps })} /></div>
    {discos && <p className="discos">{discos}</p>}</>;
}

// Cuántas más le salían: lo que decide el peso de la próxima vez.
export const Sobran = ({ v, pon, de }) => <fieldset className="rir"><legend>¿Cuántas más te salían{de ? ` en ${de.toLowerCase()}` : ""}?</legend>{[0, 1, 2, 3, 4].map((n) => <button type="button" key={n} aria-pressed={v === n} onClick={() => pon(n)}><Punto on={v === n} semilla={n + 1} /><span>{n === 4 ? "4+" : n}</span></button>)}</fieldset>;

export function Tecnica({ R, n, cerrar, mas }) {
  return <Hoja titulo={n} cerrar={cerrar} pie={mas && <button type="button" className="sec" onClick={mas}>Más opciones</button>}><FichaEjercicio R={R} n={n} /></Hoja>;
}

function Nota({ ei, e }) {
  const [t, pon] = useState(e.nota || ""), ult = useRef(t); ult.current = t;
  const guarda = () => A.anota(ei, ult.current);
  useEffect(() => guarda, []);
  return <label>Una nota para la próxima vez<input id="n-nota" value={t} maxLength={200} autoComplete="off" placeholder="Por ejemplo, banco en el segundo agujero" onChange={(x) => pon(x.target.value)} onBlur={guarda} /></label>;
}

export function Opciones({ R, v, ei, cerrar }) {
  const e = v.ejercicios[ei], bw = ejercicio(R, e.n).bw, si = e.series.findIndex((s) => !s.ok), cal = A.calentar(R, v, ei), p = e.pausa || 90, ya = hechas(e), [otro, ponO] = useState(false);
  const haz = (f) => () => { cerrar(); f(); };
  if (otro) return <Hoja key="otro" titulo="Cambiarlo por otro" cerrar={cerrar}><Aparte trae={() => import("./Biblioteca.jsx")} R={R} de={ejercicio(R, e.n).muscle} quita={v.ejercicios.map((x) => x.n)} onElige={(x) => { cerrar(); di(`Hoy, ${x.name.toLowerCase()}`, A.cambiaEjercicio(ei, x.name)); }} /></Hoja>;
  return <Hoja key="op" titulo={e.n} cerrar={cerrar}><div className="opciones"><div className="menu">
    {si >= 0 && (ya > 0 || v.ejercicios.length > 1) && <button type="button" onClick={haz(() => di(ya ? "Hasta aquí con este" : `Hoy, sin ${e.n.toLowerCase()}`, A.quitaEjercicio(ei)))}><b>{ya ? "No hago más de este" : "Hoy no lo hago"}</b><small>{ya ? "Se guardan las series hechas" : "Solo hoy. No cambia tu plan ni tus pesos"}</small></button>}
    {si >= 0 && <button type="button" onClick={() => ponO(true)}><b>Cambiarlo por otro</b><small>Solo hoy, con lo que tienes en casa</small></button>}
    {!bw && e.series.some((s) => s.ok && s.t !== "aprox" && s.kg > 0) && <button type="button" onClick={haz(() => A.bajaPeso(ei))}><b>Bajar peso y seguir</b><small>Quitas discos y haces más sin descansar</small></button>}
    {hechas(e) > 0 && <button type="button" onClick={haz(() => A.otraSerie(ei))}><b>Una serie más</b><small>De propina: no cambia el peso del próximo día</small></button>}
    {cal.length > 0 && <button type="button" onClick={haz(() => di("Series de calentar añadidas", A.ponCalentar(ei)))}><b>Calentar poco a poco</b><small>{cal.map((x) => `${n1(x.kg)} kg × ${x.reps}`).join(", ")}</small></button>}
    {si >= 0 && e.series.length > 1 && <button type="button" onClick={haz(() => di("Serie quitada", A.quitaSerie(ei, si)))}><b>Quitar una serie</b><small>La {si + 1} de {e.series.length}, que está sin hacer</small></button>}</div>
    <div className="fila"><span><b>Descanso</b><small>Solo en este entreno</small></span><div className="contador" role="group" aria-label="Descanso entre series"><button type="button" aria-label="Quitar 15 segundos" disabled={p <= 15} onClick={() => A.ponPausa(ei, p - 15)}>−</button><b>{mmss(p)}</b><button type="button" aria-label="Añadir 15 segundos" disabled={p >= 600} onClick={() => A.ponPausa(ei, p + 15)}>+</button></div></div>
    <Nota ei={ei} e={e} /></div></Hoja>;
}

function Corrige({ R, v, ei, si, cerrar }) {
  const e = v.ejercicios[ei], s = e.series[si], [x, pon] = useState({ kg: s.kg || 0, reps: s.reps, ...(s.rir === undefined ? {} : { rir: s.rir }) });
  return <Hoja titulo={`${e.n}, serie ${si + 1}`} cerrar={cerrar} pie={<><button type="button" className="sec peligro" onClick={() => { cerrar(); di("Serie borrada", A.quitaSerie(ei, si)); }}>Borrar</button><button type="button" className="pri" disabled={!(x.reps > 0)} onClick={() => { cerrar(); di("Serie corregida", A.serie(ei, si, x)); }}>Guardar</button></>}>
    <div className="corrige"><Numeros R={R} n={e.n} id="c" kg={x.kg} reps={x.reps} pon={(y) => pon((z) => ({ ...z, ...y }))} />{puntua(s) && !pauta(R, v.nombre, e.n).fijo && <Sobran v={x.rir} pon={(rir) => pon((z) => ({ ...z, rir }))} />}</div></Hoja>;
}

export function Lista({ R, v, ej, cerrar, salta, anade = false }) {
  const [mas, ponM] = useState(anade), [cual, ponC] = useState(null);
  if (cual && v.ejercicios[cual[0]]?.series[cual[1]]) return <Corrige key="c" R={R} v={v} ei={cual[0]} si={cual[1]} cerrar={() => ponC(null)} />;
  if (mas) return <Hoja key="m" titulo="Añadir ejercicio" cerrar={cerrar}><Aparte trae={() => import("./Biblioteca.jsx")} R={R} quita={v.ejercicios.map((y) => y.n)} onElige={(x) => { A.anade(x.name); ponM(false); if (v.rutina === "libre") cerrar(); }} /></Hoja>;
  return <Hoja key="l" titulo={v.nombre} cerrar={cerrar} pie={<button type="button" className="sec" onClick={() => ponM(true)}>Añadir ejercicio</button>}>
    <p className="flojo chico">Toca una serie hecha para corregirla. La cadena une un ejercicio con el de abajo, para hacerlos seguidos y descansar después.</p>
    <ul className="ejs lista1">{v.ejercicios.map((x, i) => { const bw = ejercicio(R, x.n).bw, abajo = v.ejercicios[i + 1]; return <li key={i} className={(hechas(x) === x.series.length ? "hecho" : "") + (x.junto && abajo ? " junto1" : "")}><button type="button" aria-current={i === ej || undefined} onClick={() => { cerrar(); salta(i); }}><Figura n={x.n} size={64} /><span><b>{i === ej ? <mark>{x.n}</mark> : x.n}</b><small>{hechas(x)} de {x.series.length} series{x.junto && abajo ? ", y seguido el de abajo" : ""}</small></span></button>
      {abajo && <button type="button" className="redondo une" aria-pressed={!!x.junto} aria-label={`Hacer ${x.n} seguido con ${abajo.n}`} onClick={() => A.junta(i)}><Link2 size={19} strokeWidth={1.7} /></button>}
      {hechas(x) > 0 && <div className="chips">{x.series.map((s, j) => s.ok && <button type="button" key={j} aria-label={`Corregir la serie ${j + 1} de ${x.n}: ${breve(s, bw)}`} onClick={() => ponC([i, j])}>{breve(s, bw)}{["aprox", "baja", "extra"].includes(s.t) && <small>{TIPO_SERIE[s.t]}</small>}</button>)}</div>}</li>; })}</ul></Hoja>;
}
