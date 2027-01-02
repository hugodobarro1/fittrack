import { useEffect, useMemo, useRef, useState } from "react";
import { Info, Search, X } from "lucide-react";
import { Chips, di } from "./comun.jsx";
import Figura, { useCatalogo } from "./Figura.jsx";
import FichaEjercicio from "./FichaEjercicio.jsx";
import { catalogo, DE_CASA, delCatalogo, EQUIPO, MUSCULOS } from "../lib/catalogo.js";
import { busca, llano } from "../lib/busca.js";
import { enUso, inventa, usados } from "../lib/rutinas.js";
import { biblioteca } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { estado, escribe } from "../lib/store.js";
import "../biblioteca.css";

const may = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const Uno = ({ e, toca, info }) => <li><button type="button" onClick={toca}><Figura n={e.name} size={62} /><span><b>{e.name}</b><small>{may(e.y || e.muscle.toLowerCase())}</small></span></button>{info && <button type="button" className="redondo" aria-label={`Cómo se hace: ${e.name}`} onClick={info}><Info size={19} strokeWidth={1.7} /></button>}</li>;

function Inventa({ R, n: n0, listo, vuelve }) {
  const [n, ponN] = useState(may(n0)), [m, ponM] = useState(null), [bw, ponB] = useState(false);
  const va = (ev) => { ev.preventDefault(); const x = inventa(R, { n, muscle: m, bw }); if (!x) return; const ya = [...biblioteca(R), ...catalogo()].find((e) => llano(e.name) === llano(x.n)); if (!ya) escribe(x.c); listo(ya || { name: x.n, muscle: m, bw }); };
  return <form onSubmit={va}><label>Cómo se llama<input value={n} maxLength={50} autoComplete="off" onChange={(ev) => ponN(ev.target.value)} /></label>
    <p className="flojo" style={{ marginTop: 16 }}>Qué trabaja</p><Chips label="Qué trabaja" v={m} pon={ponM} ops={MUSCULOS.map((x) => [x, x])} />
    <p className="flojo" style={{ marginTop: 16 }}>Qué apuntas</p><Chips label="Qué apuntas" v={bw ? "b" : "k"} pon={(x) => ponB(x === "b")} ops={[["k", "Kilos y repeticiones"], ["b", "Solo repeticiones"]]} />
    <p style={{ display: "flex", gap: 10, marginTop: 24 }}><button type="button" className="sec" onClick={vuelve}>Volver</button><button type="submit" className="pri" style={{ flex: 1 }} disabled={!n.trim() || !m}>Guardar</button></p></form>;
}

// La biblioteca con su buscador, para poner dentro de una Hoja. Con `onElige(ejercicio)`, tocar uno lo elige; sin él, abre su ficha. `quita`: nombres que no deben salir. `de`: el músculo por el que empieza.
export default function Biblioteca({ R, onElige, quita = [], de = null }) {
  const ok = useCatalogo(), [q, ponQ] = useState(""), [m, ponM] = useState(MUSCULOS.includes(de) ? de : null), [todo, ponT] = useState(false), [tope, ponTope] = useState(24), [ve, ponV] = useState(null), [mat, ponMat] = useState(false), [crea, ponC] = useState(false);
  const caja = useRef(null), alto = useRef(0), tiene = val(R, "cfg/equipo", DE_CASA);
  const L = useMemo(() => { const c = ok ? catalogo() : []; return [...c, ...biblioteca(R).filter((e) => !ok || !delCatalogo(e.name))]; }, [ok, R]), U = useMemo(() => usados(R), [R]);
  const op = { musculo: m, usados: U, quita }, aqui = busca(L, q, { ...op, tiene }), total = busca(L, q, op), l = todo ? total : aqui, fuera = total.length - aqui.length, exacto = l.some((e) => llano(e.name) === llano(q));
  const dentro = () => caja.current?.closest(".dentro"), cambia = (f) => (x) => { f(x); ponTope(24); dentro()?.scrollTo(0, 0); };
  useEffect(() => { const d = dentro(); if (!d) return; d.scrollTo(0, ve || crea ? 0 : alto.current); }, [ve, crea]);
  const abre = (f) => { alto.current = dentro()?.scrollTop || 0; f(); };
  if (crea) return <div ref={caja}><Inventa R={R} n={q.trim()} vuelve={() => ponC(false)} listo={(e) => { ponC(false); onElige ? onElige(e) : ponV(e.name); }} /></div>;
  if (ve) { const e = L.find((x) => x.name === ve); return <div ref={caja}><h3 style={{ fontSize: 21 }}>{ve}</h3><FichaEjercicio R={R} n={ve} /><p style={{ display: "flex", gap: 10, marginTop: 16 }}><button type="button" className="sec" onClick={() => ponV(null)}>Volver</button>{onElige && e && <button type="button" className="pri" style={{ flex: 1 }} onClick={() => onElige(e)}>Añadir</button>}{val(R, "ejercicio/" + ve)?.propio && !enUso(R, ve) && <button type="button" className="sec peligro" onClick={() => { ponV(null); di("Ejercicio borrado", escribe({ ["ejercicio/" + ve]: null })); }}>Borrar</button>}</p></div>; }
  return <div ref={caja}>
    <div className="busca-ej"><div className="campo"><Search size={19} strokeWidth={1.8} aria-hidden="true" /><input type="text" inputMode="search" enterKeyHint="search" value={q} placeholder="Nombre, músculo o material" aria-label="Buscar ejercicio" autoComplete="off" maxLength={50} onChange={(e) => cambia(ponQ)(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.target.blur()} />{q && <button type="button" aria-label="Borrar lo escrito" onClick={() => cambia(ponQ)("")}><X size={19} /></button>}</div>
      <Chips label="Músculo" v={m} pon={cambia((x) => ponM(x === m ? null : x))} ops={MUSCULOS.map((x) => [x, x])} /></div>
    {ok === null && <p className="flojo">Sin conexión solo salen los de siempre.</p>}
    {l.length > 0 && <ul className="ejs biblio">{l.slice(0, tope).map((e) => <Uno key={e.name} e={e} toca={() => (onElige ? onElige(e) : abre(() => ponV(e.name)))} info={onElige && (() => abre(() => ponV(e.name)))} />)}</ul>}
    <div className="biblio-pie">{l.length > tope && <button type="button" className="sec" onClick={() => ponTope(tope + 40)}>Ver más</button>}
      {!l.length && !fuera && <p className="flojo">{q.trim() ? `No encuentro «${q.trim()}».` : "No queda ninguno por añadir."}</p>}
      {fuera > 0 && !todo && <p><button type="button" className="enlace" onClick={() => ponT(true)}>{fuera === 1 ? "Ver 1 más" : `Ver ${fuera} más`} con material que no has marcado</button></p>}
      {q.trim().length > 2 && !exacto && <p><button type="button" className="enlace" onClick={() => abre(() => ponC(true))}>Crear «{q.trim()}»</button></p>}
      <p><button type="button" className="enlace" aria-expanded={mat} onClick={() => ponMat(!mat)}>Qué material tengo</button></p>
      {mat && <Chips label="Qué material tengo" v={tiene} pon={(k) => { ponT(false); const t = val(estado(), "cfg/equipo", DE_CASA); escribe({ "cfg/equipo": t.includes(k) ? t.filter((x) => x !== k) : [...t, k] }); }} ops={Object.entries(EQUIPO)} />}</div></div>;
}
