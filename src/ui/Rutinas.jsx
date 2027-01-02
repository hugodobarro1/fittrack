import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Link2, Trash2 } from "lucide-react";
import { Contador, di, Hoja } from "./comun.jsx";
import Figura, { useCatalogo } from "./Figura.jsx";
import Biblioteca from "./Biblioteca.jsx";
import { HECHAS } from "../data/rutinas.js";
import { DE_CASA, delCatalogo } from "../lib/catalogo.js";
import { borra, deEntreno, duplica, guarda, minutos, mueve, nuevo, pasa, TOPE, ultimoLibre } from "../lib/rutinas.js";
import { rutinas } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { cuando, iso } from "../lib/fecha.js";
import { comoSePesa, enSegundos } from "../data/ejercicios.js";
import { estado, escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import "../biblioteca.css";

const n1 = (x) => String(x).replace(".", ","), mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const cuantas = (e) => `${e.series.length} ${e.series.length === 1 ? "serie" : "series"} de ${e.reps[0] === e.reps[1] ? e.reps[0] : `${e.reps[0]} a ${e.reps[1]}`}${enSegundos(e.n) ? " segundos" : ""}`;
const resumen = (l) => `${l.length} ${l.length === 1 ? "ejercicio" : "ejercicios"}, unos ${minutos(l)} min`;

let clave = 0;
const conClave = (l) => l.map((e) => ({ ...e, k: ++clave }));

function Num({ v, pon, label }) {
  const [t, ponT] = useState(null);
  return <input inputMode="numeric" aria-label={label} value={t ?? v} onFocus={(e) => { ponT(String(v)); e.target.select(); }} onChange={(e) => ponT(e.target.value.replace(/\D/g, "").slice(0, 3))} onBlur={() => { const x = parseInt(t, 10); if (x > 0) pon(Math.min(300, x)); ponT(null); }} />;
}

function Fila({ e, i, de, abierta, abre, pon, quita, va }) {
  const u = enSegundos(e.n) ? "Segundos" : "Repeticiones";
  return <li><button type="button" className="cabe" aria-expanded={abierta} onClick={abre}><Figura n={e.n} size={58} /><span><b>{e.n}</b><small>{cuantas(e)}{e.junto && i < de - 1 ? ", seguido del de abajo" : ""}</small></span><ChevronRight size={18} strokeWidth={1.7} /></button>
    {abierta && <div className="ajusta">
      <div className="fila"><b>Series</b><Contador label={`series de ${e.n}`} v={e.series.length} min={1} max={10} pon={(x) => pon({ series: x > e.series.length ? [...e.series, "normal"] : e.series.slice(0, x) })} /></div>
      <div className="fila"><b>{u}</b><span className="reps">de<Num label={`${u}, de`} v={e.reps[0]} pon={(x) => pon({ reps: [x, Math.max(x, e.reps[1])] })} />a<Num label={`${u}, a`} v={e.reps[1]} pon={(x) => pon({ reps: [Math.min(x, e.reps[0]), x] })} /></span></div>
      <div className="fila"><b>Descanso</b><div className="contador" role="group" aria-label={`Descanso en ${e.n}`}><button type="button" aria-label="Quitar 15 segundos" disabled={e.pausa <= 15} onClick={() => pon({ pausa: e.pausa - 15 })}>−</button><b>{mmss(e.pausa)}</b><button type="button" aria-label="Añadir 15 segundos" disabled={e.pausa >= 600} onClick={() => pon({ pausa: e.pausa + 15 })}>+</button></div></div>
      <div className="orden"><button type="button" className="redondo" aria-label={`Subir ${e.n}`} disabled={!i} onClick={() => va(-1)}><ArrowUp size={19} strokeWidth={1.7} /></button><button type="button" className="redondo" aria-label={`Bajar ${e.n}`} disabled={i === de - 1} onClick={() => va(1)}><ArrowDown size={19} strokeWidth={1.7} /></button>
        {i < de - 1 && <button type="button" className={"redondo" + (e.junto ? " on" : "")} aria-pressed={!!e.junto} aria-label="Hacerlo seguido con el de abajo" onClick={() => pon({ junto: !e.junto })}><Link2 size={19} strokeWidth={1.7} /></button>}
        <button type="button" className="redondo" style={{ marginLeft: "auto" }} aria-label={`Quitar ${e.n}`} onClick={quita}><Trash2 size={19} strokeWidth={1.7} /></button></div></div>}</li>;
}

// Crear o cambiar una rutina. Nada se guarda hasta pulsar Guardar.
function Edita({ R, b, pon, listo, sal }) {
  const L = b.l, [abierta, ponA] = useState(null), [pone, ponP] = useState(false), [duda, ponD] = useState(false), todo = (l) => pon({ ...b, l, tocada: true });
  const fin = () => { const c = guarda(estado(), { id: b.id, n: b.n, l: b.l.map(({ k, ...e }) => e) }); if (!c) return di("No caben más rutinas. Borra alguna antes"); di("Rutina guardada", escribe(c)); listo(Object.keys(c)[0].slice(7)); };
  if (pone) return <Hoja key="pone" titulo="Añadir ejercicio" cerrar={() => ponP(false)}><Biblioteca R={R} quita={b.l.map((e) => e.n)} onElige={(e) => { todo([...L, ...conClave([nuevo(e.name)])]); ponP(false); }} /></Hoja>;
  return <Hoja key="edita" titulo={b.id ? "Cambiar rutina" : "Rutina nueva"} cerrar={() => (b.tocada && b.l.length && !duda ? ponD(true) : sal())} pie={duda ? <div className="salir2"><p>¿Guardo los cambios?</p><div><button type="button" className="sec" onClick={sal}>No, salir</button><button type="button" className="pri" onClick={fin}>Guardar</button></div></div> : <><button type="button" className="sec" disabled={b.l.length >= TOPE} onClick={() => ponP(true)}>Añadir ejercicio</button><button type="button" className="pri" disabled={!b.l.length} onClick={fin}>Guardar</button></>}>
    <label className="rut-nombre">Nombre<input id="rut-n" value={b.n} maxLength={40} autoComplete="off" placeholder="Por ejemplo, Brazos del viernes" onChange={(e) => pon({ ...b, n: e.target.value, tocada: true })} /></label>
    {b.l.length ? <ul className="ejs rut-l">{L.map((e, i) => <Fila key={e.k} e={e} i={i} de={L.length} abierta={abierta === e.k} abre={() => ponA(abierta === e.k ? null : e.k)} pon={(x) => todo(L.map((y, j) => (j === i ? { ...y, ...x } : y)))} quita={() => { ponA(null); todo(L.filter((_, j) => j !== i)); }} va={(d) => todo(mueve(L, i, d))} />)}</ul>
      : <p className="flojo" style={{ marginTop: 16 }}>Todavía no tiene ejercicios. Añade el primero.</p>}</Hoja>;
}

// Tus rutinas, el entreno libre y la biblioteca. `al`: por dónde se entra (lista, libre, biblioteca o el id de una rutina).
export default function Rutinas({ R, cerrar, al = "lista" }) {
  useCatalogo();
  const mias = rutinas(R), [v, pon] = useState(al), [b, ponB] = useState(null), tiene = val(R, "cfg/equipo", DE_CASA), r = mias.find((x) => x.id === v);
  const edita = (x) => { ponB({ ...x, l: conClave(x.l) }); pon("edita"); }, copia = (h) => edita({ n: h.n, l: h.l.map(pasa), tocada: true });
  if (v === "libre") return <Hoja key="libre" titulo="¿Con qué empiezas?" cerrar={cerrar}><p className="flojo">Elige el primero. Después vas añadiendo los que quieras desde la lista del entreno.</p><Biblioteca R={R} onElige={(e) => A.empiezaLibre(e.name)} /></Hoja>;
  if (v === "biblioteca") return <Hoja key="biblio" titulo="Ejercicios" cerrar={cerrar}><Biblioteca R={R} /></Hoja>;
  if (v === "edita" && b) return <Edita R={R} b={b} pon={ponB} listo={(id) => pon(id)} sal={() => pon(b.id || "lista")} />;
  if (v === "nueva") {
    const u = ultimoLibre(R), falta = (h) => [...new Set(h.l.flatMap((e) => (delCatalogo(e.n)?.eq || []).filter((k) => !tiene.includes(k))))].length > 0;
    return <Hoja key="nueva" titulo="Rutina nueva" cerrar={() => pon("lista")}><div className="menu"><button type="button" onClick={() => edita({ n: "", l: [] })}><b>Empezar de cero</b><small>Eliges tú los ejercicios</small></button>
      {u && <button type="button" onClick={() => edita({ n: "", l: deEntreno(u), tocada: true })}><b>Copiar tu último entreno libre</b><small>El de {cuando(u.fecha, iso(new Date()))}: {u.ejercicios.map((e) => e.n).join(", ")}</small></button>}</div>
      <h3 style={{ margin: "26px 0 4px" }}>O parte de una hecha</h3><div className="menu">{HECHAS.filter((h) => !falta(h)).map((h) => <button type="button" key={h.n} onClick={() => copia(h)}><b>{h.n}</b><small>{h.para}. {resumen(h.l.map(pasa))}</small></button>)}</div></Hoja>;
  }
  if (r) return <Hoja key={r.id} titulo={r.n} cerrar={() => (al === r.id ? cerrar() : pon("lista"))} pie={<button type="button" className="pri" onClick={() => A.empiezaRutina(r.id)}>Empezar</button>}>
    <p className="flojo">{resumen(r.l)}. No cambia tu plan: después sigues donde estabas.</p>
    <ul className="ejs rut-ve">{r.l.map((e) => { const s = A.sugiere(R, e.n, 0, r.n); return <li key={e.n}><Figura n={e.n} size={62} /><span><b>{e.n}</b><small>{cuantas(e)}{s.kg ? `, con ${n1(s.kg)} kg ${comoSePesa(e.n)}`.trimEnd() : ""}{e.junto ? ", seguido del de abajo" : ""}</small></span></li>; })}</ul>
    <p style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 14 }}><button type="button" className="enlace" onClick={() => edita({ id: r.id, n: r.n, l: r.l })}>Cambiar</button>
      <button type="button" className="enlace" onClick={() => { const c = duplica(estado(), r.id); if (!c) return di("No caben más rutinas. Borra alguna antes"); di("Copia hecha", escribe(c)); pon(Object.keys(c)[0].slice(7)); }}>Duplicar</button>
      <button type="button" className="enlace" onClick={() => { const c = borra(estado(), r.id); pon("lista"); if (al === r.id) cerrar(); di("Rutina borrada", escribe(c)); }}>Borrar</button></p></Hoja>;
  return <Hoja key="lista" titulo="Tus rutinas" cerrar={cerrar} pie={<button type="button" className="sec" disabled={mias.length >= TOPE} onClick={() => pon("nueva")}>Rutina nueva</button>}>
    {mias.length ? <div className="menu">{mias.map((x) => <button type="button" key={x.id} onClick={() => pon(x.id)}><b>{x.n}</b><small>{resumen(x.l)}</small></button>)}</div>
      : <p className="flojo">Aquí van los entrenos que te montes tú. No cambian tu plan y lo que hagas cuenta en tu historial y tus marcas.</p>}</Hoja>;
}
