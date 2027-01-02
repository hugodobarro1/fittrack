import { Fragment, useEffect, useMemo, useState } from "react";
import { Heart, Mic, Minus, Ruler, RefreshCw, Trash2, Tv } from "lucide-react";
import { Chips, Contador, di, Hoja, Icono, ir } from "./comun.jsx";
import Dibujo, { cual } from "./Dibujo.jsx";
import { Extra } from "./Extra.jsx";
import { useR, escribe, ponLocal, useLocal } from "../lib/store.js";
import { cuandoCae, guardados, interpreta, repite } from "../lib/captura.js";
import { seAcaba } from "../lib/despensa.js";
import { nuevoId, val } from "../lib/registros.js";
import { cantidad, pesoActual, pesos } from "../lib/nutricion.js";
import { bajo, despensa, gustos, comidos, menu, opciones, porCocinar, prever, quedan, raciones, recetas, sinRepetir } from "../lib/motor.js";
import * as A from "../lib/acciones.js";
import { dichoComer, FUERA, sobraMedia } from "../lib/hacer.js";
import { aMin, cuando, deIso, DIAS, difDias, dow, iso, largo, lunes, masDias } from "../lib/fecha.js";
import { ALIMENTOS } from "../data/alimentos.js";

const REP = [[null, "Una vez"], ["dia", "Cada día"], ["laborable", "Lun a vie"], ["semana", "Cada semana"], ["mes", "Cada mes"], ["año", "Cada año"]];
// «Cada 2 días» o «Hasta el 12»: solo sale si es lo que tiene.
const conSuyo = (x) => (x.cada || x.hasta ? [["suyo", x.cada ? repite(x).replace("c", "C") : `Hasta el ${deIso(x.hasta).getDate()}`], ...REP] : REP);
const Voz = window.SpeechRecognition || window.webkitSpeechRecognition;

// ── Apuntar cualquier cosa ──────────────────────────────────────────────────
export function Apuntar({ cerrar, texto = "", fecha }) {
  const [t, ponT] = useState(texto), [cambio, ponCambio] = useState({}), [oye, ponOye] = useState(false);
  const hoy = iso(new Date());
  const x = useMemo(() => {
    if (!t.trim()) return null;
    const fin = seAcaba(t);
    if (fin && (cambio.destino || "compra") === "compra") return { destino: "compra", cosas: fin, fin: true };
    const i = interpreta(t, new Date(), fecha), destino = cambio.destino || i.destino;
    if (destino === "compra") return { destino, cosas: i.cosas || [i.n] };
    // Lo que se toca a mano manda, y quita lo que se había entendido de más.
    const { cosas, ...x } = { n: t.trim(), fecha: fecha || hoy, hora: null, fin: null, rep: null, ...i, ...cambio, destino };
    if (cambio.fecha) delete x.dias;
    if ("rep" in cambio || (x.cada && destino === "evento")) { if (x.cada && !("rep" in cambio)) x.rep = null; delete x.cada; delete x.hasta; }
    if (x.hasta && x.hasta <= x.fecha) { delete x.hasta; x.rep = null; }
    if ("hora" in cambio) x.fin = null;
    return x;
  }, [t, cambio]);
  const pon = (k) => (v) => ponCambio((c) => ({ ...c, [k]: v }));
  function guarda(e) {
    e?.preventDefault();
    if (!x) return;
    if (x.destino === "compra") di(x.cosas.length > 1 ? `${x.cosas.length} cosas a la compra` : `${x.cosas[0]}, a la compra`, A.apuntaCompra(x.cosas, x.fin));
    else di(`${x.n}, ${cuandoCae(x, hoy)}`, escribe(guardados(x)));
    cerrar();
  }
  function dicta() {
    const v = new Voz(); v.lang = "es-ES"; v.interimResults = true;
    v.onresult = (e) => ponT([...e.results].map((r) => r[0].transcript).join(""));
    v.onend = () => ponOye(false); v.onerror = () => { ponOye(false); di("No he podido escucharte"); };
    ponOye(true); v.start();
  }
  return (
    <Hoja titulo="Apunta lo que sea" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!x} onClick={guarda}>{!x ? "Guardar" : x.destino === "compra" ? "Añadir a la compra" : x.destino === "evento" ? "Guardar en la agenda" : "Guardar tarea"}</button>}>
      <form onSubmit={guarda} className="apunta"><input id="apunta" autoFocus value={t} onChange={(e) => ponT(e.target.value)} placeholder="Dentista el jueves a las 5" aria-label="Qué quieres apuntar" autoComplete="off" enterKeyHint="done" />
        {Voz && <button type="button" className={`redondo ${oye ? "on" : ""}`} aria-label="Dictar" onClick={dicta}><Mic size={20} /></button>}</form>
      {!x ? <ul className="ejemplos">{["Leche, huevos y café", "Fisio cada miércoles a las 19:00", "Pagar el alquiler el 3"].map((e) => <li key={e}><button type="button" onClick={() => ponT(e)}>{e}</button></li>)}</ul> : <>
        <Chips label="Dónde va" v={x.destino} pon={pon("destino")} ops={[["evento", "Agenda"], ["tarea", "Tarea"], ["compra", "Compra"]]} />
        {x.destino === "compra" ? <ul className="previa">{x.cosas.map((c) => <li key={c}>{c}</li>)}</ul> : <>
          <p className="grande">{x.n}</p><p className="flojo">{cuandoCae(x, hoy).replace(/^./, (c) => c.toUpperCase())}</p>
          <div className="dos"><label>Día<input id="ap-dia" type="date" value={x.fecha} onChange={(e) => e.target.value && pon("fecha")(e.target.value)} /></label>
            <label>Hora<input id="ap-hora" type="time" value={x.hora || ""} onChange={(e) => pon("hora")(e.target.value || null)} /></label></div>
          <Chips label="Se repite" v={x.cada || x.hasta ? "suyo" : x.rep} pon={(k) => k !== "suyo" && pon("rep")(k)} ops={conSuyo(x)} /></>}
      </>}
      {!x && <button type="button" className="enlace" onClick={() => { cerrar(); ir("charla"); }}>Hablar con Claude o mandarle una foto</button>}
    </Hoja>
  );
}

export function Evento({ e, cerrar }) {
  const tipo = e.tipo === "tarea" ? "tarea" : "evento", R = useR(), k = `${tipo}/${e.id}`, orig = val(R, k, e), serie = !!orig.rep, dia = e.dia || orig.fecha;
  const [todos, ponT] = useState(!!orig.hasta), [v, pon] = useState({ n: e.n, fecha: orig.fecha, dia, hora: orig.hora || "", fin: orig.fin || "", hasta: orig.hasta || "", rep: orig.rep || null, cada: orig.cada });
  const c = (q) => (x) => pon({ ...v, [q]: x?.target ? x.target.value : x }), uno = serie && !todos, cual = uno ? "dia" : "fecha";
  if (e.tipo === "google") return <DeGoogle e={e} cerrar={cerrar} />;
  const horas = { hora: v.hora || null, fin: (v.hora && v.fin) || undefined }, sinDia = { [k]: { ...orig, saltos: [...(orig.saltos || []), dia] } }; // la serie se queda sin este día
  const borra = () => { di(uno ? "Borrado solo este día" : serie ? "Borrados todos" : "Borrado", escribe(uno ? sinDia : { [k]: null })); cerrar(); };
  const guarda = () => {
    const { saltos, rep, cada, hasta, hechas, ...resto } = orig, igual = uno && v.n === orig.n && v.dia === dia && v.hora === (orig.hora || "") && v.fin === (orig.fin || "");
    if (!igual) di(uno ? "Guardado solo este día" : "Guardado", escribe(uno ? { ...sinDia, [`${tipo}/${nuevoId()}`]: { ...resto, n: v.n, fecha: v.dia, rep: null, ...horas, ...(hechas?.[dia] ? { hechas: { [v.dia]: 1 } } : {}) } }
      : { [k]: { ...orig, n: v.n, fecha: v.fecha, rep: v.rep, cada: v.cada, hasta: v.hasta || undefined, ...horas } }));
    cerrar();
  };
  return (
    <Hoja titulo={tipo === "tarea" ? "Tarea" : "Evento"} cerrar={cerrar} pie={<>
      <button type="button" className="sec peligro" onClick={borra}><Trash2 size={18} />Borrar{serie && todos ? " todos" : ""}</button>
      <button type="button" className="pri" disabled={!v.n.trim() || !v[cual] || (!!v.hasta && v.hasta < v.fecha)} onClick={guarda}>Guardar</button></>}>
      <label>Qué<input id="ev-n" value={v.n} onChange={c("n")} /></label>
      {serie && <Chips label="Qué cambias" v={todos} pon={ponT} ops={[[false, "Solo este día"], [true, "Todos"]]} />}
      {!uno && v.hasta ? <div className="dos"><label>Empieza el<input id="ev-dia" type="date" value={v.fecha} onChange={c("fecha")} /></label><label>Acaba el<input id="ev-hasta" type="date" min={v.fecha} value={v.hasta} onChange={(x) => x.target.value && c("hasta")(x)} /></label></div>
        : <label>{serie && todos ? "Desde el día" : "Día"}<input id="ev-dia" type="date" value={v[cual]} onChange={c(cual)} /></label>}
      <div className="dos"><label>{tipo === "tarea" ? "Hora" : "Empieza"}<input id="ev-hora" type="time" value={v.hora} onChange={(x) => pon({ ...v, hora: x.target.value, fin: v.fin && v.hora ? mueveFin(v, x.target.value) : v.fin })} /></label>{tipo === "evento" && <label>Acaba<input id="ev-fin" type="time" value={v.fin} onChange={c("fin")} /></label>}</div>
      {!uno && !v.hasta && <Chips label="Se repite" v={v.cada ? "suyo" : v.rep} pon={(x) => x !== "suyo" && pon({ ...v, rep: x, cada: undefined })} ops={conSuyo(v)} />}
    </Hoja>
  );
}

// Un evento que vive en Google: se cambia aquí y se cambia allí.
function DeGoogle({ e, cerrar }) {
  const g = useLocal().google?.find((x) => "g" + x.id === e.id) || e, [v, pon] = useState({ n: e.n, fecha: e.fecha || g.fecha, hora: e.hora || "", fin: e.fin || "" }), [todos, ponT] = useState(false);
  const c = (k) => (x) => pon({ ...v, [k]: x.target.value }), dura = g.fecha !== g.finFecha;
  const manda = (que, texto) => { di(texto, escribe({ ["gcambio/" + nuevoId()]: { g: g.g, cal: g.cal, ini: g.ini, n: v.n.trim(), ...(todos ? { todos: true } : {}), ...que } })); cerrar(); };
  const cuando = <p className="grande">{largo(g.fecha)}{dura ? ` a ${largo(g.finFecha)}` : ""}{g.hora && !dura && <><br />{g.fin ? `De ${g.hora} a ${g.fin}` : `A las ${g.hora}`}</>}</p>;
  if (g.solo || !g.g) return <Hoja titulo={e.n} cerrar={cerrar}>{cuando}{e.lugar && <p>{e.lugar}</p>}<p className="flojo">{g.g ? "Es de un calendario compartido que no puedes cambiar." : "Evento de ejemplo de Google Calendar."}</p></Hoja>;
  const fijo = todos || dura;
  return (
    <Hoja titulo="Evento" cerrar={cerrar} pie={<>
      <button type="button" className="sec peligro" onClick={() => manda({ borrar: true }, "Borrado")}><Trash2 size={18} />Borrar{todos ? " todos" : ""}</button>
      <button type="button" className="pri" disabled={!v.n.trim() || !v.fecha} onClick={() => manda(fijo ? { todos: true } : { fecha: v.fecha, hora: v.hora || null, fin: v.hora ? v.fin || null : null }, "Guardado")}>Guardar</button></>}>
      <label>Qué<input id="ev-n" value={v.n} onChange={c("n")} /></label>
      {e.lugar && <p className="flojo" style={{ marginTop: 10 }}>{e.lugar}</p>}
      {g.serie && <Chips label="Qué cambias" v={todos} pon={ponT} ops={[[false, "Solo este día"], [true, "Todos"]]} />}
      {fijo ? cuando : <><label>Día<input id="ev-dia" type="date" value={v.fecha} onChange={c("fecha")} /></label><div className="dos"><label>Empieza<input id="ev-hora" type="time" value={v.hora} onChange={(x) => pon({ ...v, hora: x.target.value, fin: v.fin && v.hora ? mueveFin(v, x.target.value) : v.fin })} /></label><label>Acaba<input id="ev-fin" type="time" value={v.fin} onChange={c("fin")} /></label></div></>}
      {todos && <p className="flojo chico">Para todos a la vez se puede cambiar el nombre o borrarlos. La hora, día a día o en Google.</p>}
    </Hoja>
  );
}
// Al mover la hora de empezar, el evento sigue durando lo mismo.
function mueveFin(v, hora) {
  if (!hora) return v.fin;
  const t = (aMin(v.fin) - aMin(v.hora) + aMin(hora) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export const Ings = ({ ing, R, por = 1 }) => (
  <ul className="ings">{Object.entries(ing).sort((a, b) => b[1] - a[1]).map(([i, g]) => {
    const falta = R && despensa(R, i) < g * por * 0.94;
    return <li key={i}><span>{ALIMENTOS[i].n}</span>{falta && <em>falta</em>}<b>{cantidad(i, g * por)}</b></li>;
  })}</ul>
);
// Lo que no se sabe no sale: un cero sería mentira.
export const Macros = ({ m }) => <p className="macros">{[["kcal", "kcal"], ["p", "g proteína"], ["c", "g hidratos"], ["g", "g grasa"]].filter(([k]) => Number.isFinite(m[k])).map(([k, t]) => <Fragment key={k}><span><b>{Math.round(m[k]).toLocaleString("es-ES", { useGrouping: "always" })}</b> {t}</span> </Fragment>)}</p>;

// ── Un plato concreto de un día ─────────────────────────────────────────────
export function Comida({ f, slot, cerrar, cocina, mide }) {
  const R = useR(), loc = useLocal(), hoy = iso(new Date()), x = raciones(R, f)[slot], ya = val(R, `comido/${f}/${slot}`), rs = recetas(R), g = gustos(R);
  const [cambia, ponC] = useState(false), [sale, ponS] = useState(false), [cam, ponCam] = useState(false);
  const de = prever(R, hoy, Math.max(10, difDias(hoy, f) + 1)).plan[f]?.[slot]?.de;
  if (cam) return <Extra f={f} edita={`comido/${f}/${slot}`} cerrar={cerrar} />;
  if (ya && !ya.r) return <Hoja titulo={ya.n || slot} cerrar={cerrar} pie={<>{!ya.fuera && ya.n && <button type="button" className="sec" onClick={() => ponCam(true)}>Cambiar</button>}<button type="button" className="sec" onClick={() => { di("Vuelve lo que tocaba", A.descomer(f, slot)); cerrar(); }}>Al final, no</button></>}><Macros m={ya.m} />{ya.fuera && <p className="flojo">A ojo. Lo que tocaba sigue guardado.</p>}</Hoja>;
  if (!x) return <Hoja titulo={slot} cerrar={cerrar}><p>No queda ningún plato de {bajo(slot)} con lo que has descartado. Quita algún descarte en <a href="#ajustes-comida-no" onClick={cerrar}>Ajustes</a>.</p></Hoja>;
  if (sale) return <Fuera f={f} slots={[slot]} cerrar={cerrar} />;
  const r = x.r, hechas = (id) => quedan(R, id, hoy), enStock = hechas(x.id);
  // Lo que toca otro día de esta semana: se cambia un día por el otro.
  const otros = f < hoy || !cambia ? [] : Array.from({ length: 7 }, (_, i) => masDias(lunes(f), i)).filter((d) => d >= hoy && d !== f && !comidos(R, d)[slot]).map((d) => [d, menu(R, d)[slot]]).filter(([, id], i, l) => id && id !== x.id && l.findIndex((y) => y[1] === id) === i);
  if (cambia) return (
    <Hoja titulo={`Cambiar ${bajo(slot)}`} cerrar={() => ponC(false)}>
      {otros.length > 0 && <><h3>Por el de otro día</h3><ul className="platos">{otros.map(([d, id]) => <li key={d}><button type="button" onClick={() => { di(`${DIAS[dow(f)]} y ${DIAS[dow(d)].toLowerCase()}, cambiados`, A.intercambia(f, d, slot)); ponC(false); }}>
        <Dibujo de={cual(rs[id])} size={44} /><span><b>{rs[id].n}</b><small>Toca el {DIAS[dow(d)].toLowerCase()}. Se intercambian</small></span></button></li>)}</ul><h3>Solo este día</h3></>}
      <ul className="platos">{sinRepetir(R, opciones(R, slot)).sort((a, b) => hechas(b) - hechas(a) || g.fav.includes(b) - g.fav.includes(a)).map((id) => (
        <li key={id}><button type="button" aria-pressed={id === x.id} onClick={() => { di(`${rs[id].n}, ${cuando(f, hoy)}`, A.cambiaPlato(f, slot, id)); ponC(false); }}>
          <Dibujo de={cual(rs[id])} size={44} /><span><b>{rs[id].n}</b><small>{hechas(id) ? `${hechas(id)} ${hechas(id) > 1 ? "raciones hechas" : "ración hecha"}` : `${rs[id].min} min`}{g.fav.includes(id) ? ", te encanta" : ""}</small></span></button></li>))}</ul>
    </Hoja>
  );
  const listo = f <= hoy;
  return (
    <Hoja titulo={r.n} cerrar={cerrar} pie={<>
      {!ya && <button type="button" className="sec" onClick={() => ponC(true)}><RefreshCw size={18} />Cambiar</button>}
      {!ya && <button type="button" className="sec" onClick={() => ponS(true)}>Como fuera</button>}
      {ya ? <button type="button" className="sec" onClick={() => { A.descomer(f, slot); cerrar(); }}>No me lo he comido</button>
        : de === "cocinar" ? <button type="button" className="pri" onClick={() => { cerrar(); cocina(x.id); }}>Cocinar</button>
        : listo && <button type="button" className="pri" onClick={() => { di(dichoComer(R, f, slot), A.comer(f, slot)); cerrar(); }}>Me lo he comido</button>}</>}>
      <div className="portada"><Dibujo de={cual(r)} size={132} grueso={1.4} /></div>
      <Macros m={ya?.m || x.m} />
      {x.media && <p className="grande">Esta semana, media ración{!ya && r.tanda && (de === "cocinar" || de === "tanda" || sobraMedia(R, f, slot)) ? ". Congela la otra mitad aparte" : ""}.</p>}
      {de === "congelador" && f === hoy && <p className="flojo">Sigue congelado. Caliéntalo en un cazo con un poco de agua, tapado y a fuego suave, o en el microondas, removiendo a ratos. Está listo cuando hierve en el centro.</p>}
      {!ya && x.todo.cremaVerduras > 0 && <p className="flojo">Si la crema está congelada, al cazo tal cual, a fuego suave, hasta que hierva en el centro.</p>}
      {r.tanda && <p className="flojo">{enStock ? `Tienes ${enStock} ${enStock > 1 ? "raciones hechas" : "ración hecha"}.` : `Salen ${r.tanda} raciones de una vez.`} {Object.keys(x.dia).length ? "En el momento solo haces lo de abajo." : "Solo hay que calentar."}</p>}
      {r.tanda && Object.keys(x.dia).length > 0 && <><h3>Ese día</h3><Ings ing={x.dia} R={R} /></>}
      {Object.keys(x.todo).length > 0 && <><h3>{r.tanda ? (x.media ? "En tu media ración" : "En cada ración") : "Cantidades"}</h3><Ings ing={r.tanda ? x.tanda : x.dia} R={r.tanda ? null : R} /></>}
      {!r.tanda && r.pasos?.length > 0 && <><h3>Cómo se hace</h3><ol className="pasos">{r.pasos.map((p) => <li key={p}>{p}</li>)}</ol>{loc.casa && listo && <button type="button" className="enlace" onClick={() => { escribe({ "tele/cocina": { r: x.id, paso: 0, n: 1, f, slot } }); di("Ya sale en la pantalla de la cocina"); }}><Tv size={18} />Ver la receta en la cocina</button>}</>}
      <div className="gusta"><button type="button" aria-pressed={g.fav.includes(x.id)} onClick={() => A.gusta(x.id, "fav")}><Heart size={18} />Me encanta</button>
        <button type="button" onClick={() => { di(`${r.n} no volverá a salir${enStock ? `. ${enStock > 1 ? `Te quedan ${enStock} raciones hechas` : "Te queda una ración hecha"}` : ""}`, A.gusta(x.id, "vetadas")); cerrar(); }}><Minus size={18} />No la quiero más</button>
        <button type="button" onClick={() => { cerrar(); mide(x.id); }}><Ruler size={18} />{r.m ? "Cambiar sus calorías" : "Poner mis medidas"}</button></div>
      <p className="flojo chico">{r.m ? "Con las calorías que pusiste tú." : "Valores medios por ingrediente en crudo."} {r.m ? "" : r.propia ? "Con tus medidas." : "Las cantidades son mi estimación hasta que pongas las tuyas."}</p>
    </Hoja>
  );
}

// ── Cocinar una tanda ───────────────────────────────────────────────────────
export function Cocinar({ rid, inicial, cerrar, mide }) {
  const R = useR(), r = recetas(R)[rid], loc = useLocal(), hoy = iso(new Date());
  // Lo que llevas de la receta se guarda en este aparato hasta que esté cocinada, o hasta mañana.
  const a = Object.fromEntries(Object.entries(loc.cocinando || {}).filter(([, x]) => x?.f === hoy)), [antes] = useState(() => { const n = inicial || porCocinar(R, hoy).find((c) => c.r === rid)?.raciones || r.tanda || 1; return { f: hoy, n, nev: r.base ? 0 : 1, hechos: [] }; });
  const va = a[rid] || antes, { n, nev, hechos } = va, pon = (x) => ponLocal({ cocinando: { ...a, [rid]: { ...va, ...x } } });
  useEffect(() => { let w; navigator.wakeLock?.request("screen").then((y) => { w = y; }, () => {}); return () => w?.release?.(); }, []);
  const ing = r.ing;
  const faltan = Object.entries(ing).filter(([i, g]) => despensa(R, i) < g * n * 0.94);
  return (
    <Hoja titulo={r.n} cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { di(r.base ? `Guardado: ${r.n.toLowerCase()}` : `${n} ${n === 1 ? "ración guardada" : "raciones guardadas"}`, A.cocinar(rid, nev, n - nev)); ponLocal({ cocinando: { ...a, [rid]: undefined } }); cerrar(); }}>Ya está cocinado</button>}>
      <div className="fila"><span><b>{r.base ? "Tandas" : "Raciones"}</b><small>{r.min} min{r.base ? `, salen ${cantidad(r.base, r.rinde * n)}` : ""}</small></span><Contador label="raciones" v={n} min={1} max={12} pon={(x) => pon({ n: x, nev: Math.min(nev, x) })} /></div>
      {loc.casa && <button type="button" className="enlace" onClick={() => { escribe({ "tele/cocina": { r: rid, paso: 0, n } }); di("Ya sale en la pantalla de la cocina"); }}><Tv size={18} />Ver la receta en la cocina</button>}
      <h3>Ingredientes</h3><Ings ing={ing} R={R} por={n} />
      {faltan.length > 0 && <button type="button" className="enlace" onClick={() => { cerrar(); ir("compra"); }}><Icono de="compra" size={18} />Ver lo que falta en la compra</button>}
      <h3>Pasos</h3>
      <ol className="pasos tacha">{r.pasos.map((p, i) => <li key={p}><button type="button" aria-pressed={hechos.includes(i)} onClick={() => pon({ hechos: hechos.includes(i) ? hechos.filter((x) => x !== i) : [...hechos, i] })}>{p}</button></li>)}</ol>
      {!r.base && <><h3>Dónde lo guardas</h3>
      <div className="fila"><span><b>A la nevera</b><small>Para comer en 3 días</small></span><Contador label="a la nevera" v={nev} max={n} pon={(x) => pon({ nev: x })} /></div>
      <div className="fila"><span><b>Al congelador</b><small>Aguanta unos 3 meses</small></span><b className="num">{n - nev}</b></div></>}
      <button type="button" className="enlace" onClick={() => mide(rid)}><Ruler size={18} />Poner mis medidas</button>
    </Hoja>
  );
}

// `fecha`: un día concreto, para corregirlo o borrarlo; sin nada, hoy. Cada día tiene un solo pesaje.
export function Pesar({ cerrar, fecha }) {
  const R = useR(), hoy = iso(new Date()), coma = (x) => (x ? String(x).replace(".", ",") : ""), de = (f) => val(R, "peso/" + f);
  const [f, ponF] = useState(fecha || hoy), ya = de(f), [kg, pon] = useState(coma(ya?.kg ?? pesoActual(R))), [ci, ponC] = useState(coma(ya?.cintura)), viejo = fecha && de(fecha);
  const n = parseFloat(kg.replace(",", ".")), c = parseFloat(ci.replace(",", ".")), otros = pesos(R).filter((x) => x.fecha !== f && x.fecha !== fecha), cerca = otros.findLast((x) => x.fecha < f) || otros[0];
  const dia = (x) => { ponF(x); if (!viejo) { const y = de(x); if (y) pon(coma(y.kg)); ponC(coma(y?.cintura)); } };
  const raro = n > 35 && n < 250 && cerca && Math.abs(n - cerca.kg) > Math.max(3, Math.abs(difDias(cerca.fecha, f)) / 7), pisa = ya && f !== fecha;
  return (
    <Hoja titulo={f === hoy ? "¿Cuánto pesas hoy?" : viejo ? "Corregir pesaje" : "¿Cuánto pesabas?"} cerrar={cerrar} pie={<>{viejo && <button type="button" className="sec peligro" onClick={() => { di("Pesaje borrado", escribe({ ["peso/" + fecha]: null })); cerrar(); }}><Trash2 size={18} />Borrar</button>}
      <button type="button" className="pri" disabled={!(n > 35 && n < 250) || !f || f > hoy} onClick={() => { di("Peso guardado", A.pesar(n, c > 40 && c < 200 ? c : null, f, viejo ? fecha : f)); cerrar(); }}>Guardar</button></>}>
      <label className="peso"><input id="peso" inputMode="decimal" value={kg} onChange={(e) => pon(e.target.value)} aria-label="Peso en kilos" onFocus={(e) => e.target.select()} />kg</label>
      {raro && <p className="ojo">{cuando(cerca.fecha, hoy).replace(/^./, (x) => x.toUpperCase())} pesabas {coma(cerca.kg)} kg. ¿Está bien escrito?</p>}
      <div className="dos"><label>Día<input id="peso-dia" type="date" max={hoy} value={f} onChange={(e) => e.target.value && dia(e.target.value)} /></label>
        <label>Cintura, si te mides<input id="cintura" inputMode="decimal" value={ci} onChange={(e) => ponC(e.target.value)} placeholder="En cm" /></label></div>
      {pisa && <p className="flojo chico">Ese día ya tenías {coma(ya.kg)} kg. Al guardar, lo cambias.</p>}
      <p className="flojo chico">Pésate en ayunas y siempre el mismo día de la semana. La cintura, una vez al mes, a la altura del ombligo.</p>
    </Hoja>
  );
}

// Un toque y listo: ligero, normal o grande.
export function Fuera({ f, slots, cerrar }) {
  const [slot, pon] = useState(slots[0]);
  return (
    <Hoja titulo={`${slot} fuera`} cerrar={cerrar}>
      {slots.length > 1 && <Chips label="Cuál" v={slot} pon={pon} ops={slots.map((s) => [s, s])} />}
      <ul className="fuera">{Object.entries(FUERA).map(([k, x]) => <li key={k}><button type="button" onClick={() => { di(`${slot} fuera, ${x.n.toLowerCase()}`, A.fuera(f, slot, k)); cerrar(); }}><b>{x.n}</b><small>{x.dicho}</small><em>{x.m.kcal.toLocaleString("es-ES", { useGrouping: "always" })} kcal</em></button></li>)}</ul>
      <p className="flojo chico">Ocupa el sitio de lo que tocaba. Lo que tengas hecho se queda guardado.</p>
    </Hoja>
  );
}

export { Extra } from "./Extra.jsx";
