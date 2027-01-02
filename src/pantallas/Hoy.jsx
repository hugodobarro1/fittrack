import { memo, useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronRight, Mic, Settings2 } from "lucide-react";
import { EnPausa, Interruptor } from "../ui/Pausa.jsx";
import { enPausa } from "../lib/pausa.js";
import Dia from "../ui/Dia.jsx";
import Dibujo, { cual } from "../ui/Dibujo.jsx";
import Figura from "../ui/Figura.jsx";
import { Demo, di, fluido, Frase, Hoja, Icono, ir, Tic, vt } from "../ui/comun.jsx";
import { Comida, Evento, Extra, Fuera, Pesar } from "../ui/hojas.jsx";
import { AlgoNo, hecha, segunPlan } from "../ui/Noche.jsx";
import { useLocal } from "../lib/store.js";
import { agenda, ahora, arranque, atras, avisos, extras, llevas, metaDia, planEntreno, subidas } from "../lib/motor.js";
import { aMin, deIso, DIAS, dow, masDias, MESES, minDe } from "../lib/fecha.js";
import * as A from "../lib/acciones.js";
import { notaDia } from "../lib/nota-dia.js";
import { dichoComer } from "../lib/hacer.js";
import { pasaEntreno } from "../lib/responde.js";
import { DEMO, escribe, estado } from "../lib/store.js";
import { val } from "../lib/registros.js";

export const DE = { congelador: "Del congelador", nevera: "En la nevera", tanda: "De lo que cocines", cocinar: "Hay que cocinarlo", fresco: "Se hace al momento" };
export const subDe = (i) => i.tipo === "comida" ? `${i.slot}, ${Math.round(i.rac.m.kcal)} kcal. ${i.de === "fresco" ? `${i.rac.r.min} min` : DE[i.de] || ""}` : i.tipo === "entreno" ? i.sub || "" : i.tipo === "preparar" ? "Para mañana" : i.tipo === "cocinar" ? (i.c.base ? "Se guarda hecho para varios platos" : `${i.c.raciones} raciones, ${i.min} min`) : i.lugar || (i.tipo === "google" ? "Google Calendar" : "");
const falta = (hora, d) => { const m = aMin(hora) - minDe(d); return m <= 0 ? "Ahora" : m < 60 ? `En ${m} min` : `A las ${hora}`; };

// Marcar algo de la línea del día: lo mismo en el móvil que en la tele.
const dados = new WeakSet(); // el cambio llega un instante después del toque: un segundo toque en la misma fila no puede gastar otro táper ni desmarcarla
export function hazlo(i, f, x = {}) {
  if (MARCA.includes(i.tipo) && i.de !== "cocinar") { if (dados.has(i)) return; dados.add(i); }
  if (i.tipo === "comida") return i.hecho ? A.descomer(f, i.slot) : i.de === "cocinar" ? x.cocina?.(i.rid) : di(dichoComer(estado(), f, i.slot), A.comer(f, i.slot));
  if (i.tipo === "tarea") return A.tarea(i.id, f);
  if (i.tipo === "preparar") return A.preparado(f, i.rid);
  if (i.tipo === "suplemento") return A.supl(f, i.sid);
  if (i.tipo === "descongelar") return di("A la nevera. Mañana estará lista", A.descongela(i.tanda, 1, i.media));
  if (i.tipo === "cocinar") return x.cocina?.(i.rid);
  if (i.tipo === "entreno") return ir("entreno");
}

const raya1 = (d) => <li key="ahora" className="ya" aria-label="Ahora"><time>{String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}</time><i /><span>Ahora</span></li>;
const MARCA = ["comida", "tarea", "suplemento", "descongelar", "preparar"];
export function Linea({ items, f, d, abre, cocina }) {
  const m = d && minDe(d);
  let puesta = false;
  return (
    <ol className="linea">{items.map((i) => {
      const antes = m === undefined ? false : i.hora ? aMin(i.hora) <= m : true, raya = d && !puesta && i.hora && !antes;
      if (raya) puesta = true;
      const marca = MARCA.includes(i.tipo) && !(i.tipo === "comida" && i.de === "cocinar");
      return [raya && raya1(d),
        <li key={i.k} className={(i.hecho ? "hecho " : "") + (antes ? "antes" : "")}>
          <time>{i.hora || ""}</time>
          {marca ? <Tic ok={i.hecho} label={`${i.hecho ? "Desmarcar" : "Hecho"}: ${i.n}`} onClick={() => fluido(() => hazlo(i, f, { cocina }))} /> : <span className="nodo">{i.hecho ? <Tic ok label="Hecho" onClick={() => abre(i)} /> : <Icono de={i.tipo} size={18} strokeWidth={1.4} />}</span>}
          <button type="button" className="que" onClick={() => abre(i)}><b>{i.n}</b>{(subDe(i) || i.dosis || i.atrasada) && <small className={i.atrasada || i.de === "cocinar" ? "ojo" : ""}>{i.atrasada ? "Pendiente de otro día" : i.dosis || subDe(i)}</small>}</button>
        </li>];
    })}{d && !puesta && raya1(d)}</ol>
  );
}

export function useAbrir(f, cocina, mide) {
  const [s, pon] = useState(null), cerrar = () => pon(null);
  const abre = (i) => ({ comida: () => pon({ ...i, f }), evento: () => pon(i), google: () => pon(i), tarea: () => pon(i), entreno: () => ir("entreno"), cocinar: () => cocina(i.rid, i.c.raciones), descongelar: () => ir("comida-casa"), preparar: () => A.preparado(f, i.rid), suplemento: () => A.supl(f, i.sid) })[i.tipo]();
  return [abre, s && (s.tipo === "comida" ? <Comida f={s.f} slot={s.slot} cerrar={cerrar} cocina={cocina} mide={mide} /> : <Evento e={s} cerrar={cerrar} />)];
}

function Nota({ id, cerrar }) {
  const n = val(estado(), "nota/" + id, {});
  return <Hoja titulo={n.titulo} cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { escribe({ ["nota/" + id]: { ...n, vista: true } }); cerrar(); }}>Entendido</button>}><p>{n.texto}</p></Hoja>;
}

function Fase({ id, cerrar }) {
  const R = estado(), F = planEntreno(R).fases[id], s = subidas(R);
  const listo = (t, antes) => { cerrar(); di(t, antes); };
  return <Hoja titulo={`¿Pasamos a "${F.n}"?`} cerrar={cerrar} pie={<><button type="button" className="sec" onClick={() => listo("Sigues igual. Te pregunto en 3 sesiones", A.fasePronto())}>Aún no</button><button type="button" className="pri" onClick={() => listo(`Empiezas "${F.n}"`, A.subeFase(id))}>Sí, subimos</button></>}>
    <p>{F.confirma}</p>{s.de > 0 && <p className="grande">Has mejorado en {s.suben} de {s.de} ejercicios.</p>}<p className="flojo">{s.suben * 2 >= s.de ? "Tus marcas acompañan. Si te molesta un codo, un hombro o la espalda, espera." : "Tus marcas aún no suben lo suficiente. Mejor quédate un poco más donde estás."}</p></Hoja>;
}

// Abrir una hoja encima no cambia nada de aquí: solo se vuelve a pintar con otros datos u otra hora. `cocina` y `mide` hacen siempre lo mismo.
export default memo(function Hoy({ R, d, hoy, cocina, mide }) {
  const L = useLocal(), g = L.google, items = agenda(R, hoy, hoy, g), y = ahora(items, d), todosAv = avisos(R, d, g), av = todosAv.filter((a) => !a.k.startsWith("propuesta-")), nuevos = todosAv.filter((a) => a.k.startsWith("propuesta-"));
  const [abre, hoja] = useAbrir(hoy, cocina, mide), [otra, ponO] = useState(null), [todos, ponT] = useState(false), P = enPausa(R, hoy);
  const o = metaDia(R, hoy), AR = !P && arranque(R, hoy), ll = llevas(R, hoy), quedan = items.filter((i) => !i.hecho && !["suplemento", "evento", "google"].includes(i.tipo)).length, nota = notaDia(R, d, items, av);
  const [algo, ponA] = useState(null), sin = atras(items, d, y).slice(0, 3);
  const pasa = (f) => { const x = pasaEntreno(R, f, hoy); fluido(() => di(x.dicho, escribe(x.cambios))); };
  const haz = (a) => a.remojo ? di("En remojo. Mañana, a la olla", A.preparado(hoy, a.remojo)) : a.nota || a.fase ? ponO(a) : a.ir ? ir(a.ir) : a.cocinar ? cocina(a.cocinar) : a.pesar ? ponO("peso") : a.congelar ? di("Al congelador", A.congela(a.congelar)) : a.ajustar && di("Calorías ajustadas", A.ajustar(a.ajustar));
  const ver = todos ? av : av.slice(0, 3), ex = extras(R, hoy), eventosHoy = items.filter((i) => ["evento", "google"].includes(i.tipo)).length;
  // Comer fuera: primero la comida que toca. La del mediodía deja de salir la primera a las cinco.
  const sale = items.filter((i) => i.tipo === "comida" && !i.hecho && ["Comida", "Cena"].includes(i.slot)).map((i) => i.slot);
  if (sale.length > 1 && d.getHours() >= 17) sale.reverse();
  useEffect(() => { const f = () => { const t = A.cierra(); if (t) di(t); }, a = setTimeout(f, 3000), c = setInterval(f, 30000); return () => { clearTimeout(a); clearInterval(c); }; }, []);
  return (
    <>
      <header className="cab hoy1"><h1><b>{DIAS[dow(hoy)]}</b> {deIso(hoy).getDate()} de {MESES[deIso(hoy).getMonth()]}</h1>
        <a href="#agenda" className="icono" aria-label={`Agenda, ${eventosHoy} eventos hoy`}><CalendarDays size={23} strokeWidth={1.35} aria-hidden="true" />{eventosHoy > 0 && <i>{eventosHoy}</i>}</a><a href="#ajustes" className="icono" aria-label="Ajustes"><Settings2 size={23} strokeWidth={1.35} /></a></header>
      {nuevos.map((a) => <section className="plannuevo" key={a.k}><b>{a.n}</b><p>Tu plan nuevo está listo. Míralo y pulsa Aplicar.</p><button type="button" className="pri" onClick={() => haz(a.accion)}>Ver el plan</button></section>)}
      {P ? <EnPausa R={R} /> : <div className="escalera"><section className="llevas" aria-label="Lo que llevas comido"><p><b><Cuenta v={ll.kcal} /></b></p><p>de {Math.round(o.kcal).toLocaleString("es-ES", { useGrouping: "always" })} kcal</p><p>{Math.round(ll.p)} de {Math.round(o.prot)} g proteína</p></section>
      <Dia R={R} items={items} d={d} meta={o.kcal} extra={ex.reduce((s, e) => s + e.kcal, 0)} alTocar={abre} /></div>}
      {AR && <section><p className="flojo chico">Semana {AR.n} de tu arranque. {AR.dicho}</p></section>}
      {nota && <section className="notadia"><p>{nota}</p></section>}
      {(!P || y) && <section className="ahora" aria-label="Lo que toca ahora">
        {y ? <div key={y.k}>
          <button type="button" className="que" onClick={() => abre(y)}>
            <span className="arte">{y.tipo === "comida" ? <Dibujo de={cual(y.rac.r)} size={128} grueso={0.75} vivo /> : y.tipo === "entreno" ? <Figura n={y.n === "Cinta" ? "Trote" : planEntreno(R).sesiones[y.n]?.map((x) => x.n || x)[0]} viva size={136} /> : ARTE[y.tipo] ? <Dibujo de={ARTE[y.tipo]} size={128} grueso={0.75} vivo /> : <Dibujo de="calendario" size={128} grueso={0.75} vivo />}</span>
            <span><mark>{falta(y.hora, d)}</mark><strong><Frase de={y.n} /></strong><small>{subDe(y)}</small></span>
          </button>
          {["evento", "google"].includes(y.tipo) ? null : <button type="button" className="pri" onClick={() => fluido(() => hazlo(y, hoy, { cocina }))}>{{ comida: y.de === "cocinar" ? "Cocinar" : "Me lo he comido", entreno: val(R, "vivo") || val(R, "corriendo") ? "Seguir el entreno" : "Empezar", cocinar: "Ver receta", descongelar: "Ya está en la nevera", tarea: "Hecho", preparar: "Hecho" }[y.tipo]}</button>}
        </div> : <p className="fin"><strong><Frase de="Por hoy, nada más." /></strong><small>{quedan ? (quedan > 1 ? `Han quedado ${quedan} cosas sin marcar.` : "Ha quedado una cosa sin marcar.") : "Lo has hecho todo."}</small></p>}
        {sin.length > 0 && <p className="otras"><span className="flojo" style={{ margin: "8px -8px 0 0", lineHeight: "44px" }}>Sin hacer:</span>{sin.map((i) => <button type="button" className="enlace otra" key={i.k} onClick={() => abre(i)}>{i.tipo === "comida" ? i.slot : i.k === "entreno" ? "Entreno" : i.n}</button>)}</p>}
        {!P && <p className="otras">{sale.length > 0 && <button type="button" className="enlace otra" onClick={() => ponO("fuera")}>Hoy como fuera</button>}<button type="button" className="enlace otra" onClick={() => ponO("extra")}>He comido otra cosa</button></p>}
        {ex.map((e) => <p className="extra" key={e.id}>{e.n}, {Math.round(e.kcal)} kcal <button type="button" onClick={() => di("Quitado", escribe({ [`extra/${hoy}/${e.id}`]: null }))}>Quitar</button></p>)}
      </section>}
      <div className="cuenta1"><a href="#charla">Cuéntame o pregunta</a><a href="#charla-voz" className="redondo cierra" aria-label="Hablar"><Mic size={20} strokeWidth={1.7} /></a></div>
      <Demo />
      {!DEMO && !L.listo && <a className="sec empieza" href="#empezar">{L.casa ? "Seguir preparando la app" : "Preparar la app, paso a paso"}<ChevronRight size={18} /></a>}
      {algo && <section><AlgoNo R={R} {...algo} /></section>}
      {av.length > 0 && <section><h2>Que no se te pase</h2>
        <ul className="avisos">{ver.map((a) => <li key={a.k} className={"p" + a.p} style={vt("av" + a.k)}><button type="button" onClick={() => haz(a.accion)}><Icono de={a.icono} size={24} strokeWidth={1.3} /><span><b>{a.n}</b><small>{a.sub}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></button>{["noche", "ayer"].includes(a.k) && <button type="button" className="sec plan1" onClick={() => fluido(() => ponA(segunPlan(R, a.k === "ayer" ? masDias(hoy, -1) : hoy, g)))}>Todo según el plan</button>}{a.pasa && <button type="button" className="sec plan1" onClick={() => pasa(a.pasa)}>Pasar el entreno</button>}</li>)}</ul>
        {av.length > 3 && <button type="button" className="enlace" onClick={() => fluido(() => ponT(!todos))}>{todos ? "Ver menos" : `Ver ${av.length - 3} más`}</button>}</section>}
      {items.length > 0 && <section><h2>Tu día</h2><Linea items={items} f={hoy} d={d} abre={abre} cocina={cocina} /></section>}
      {!P && <section><Interruptor R={R} hoy={hoy} /></section>}
      {hoja}{otra?.fase && <Fase id={otra.fase} cerrar={() => ponO(null)} />}{otra?.nota && <Nota id={otra.nota} cerrar={() => ponO(null)} />}{otra === "peso" && <Pesar cerrar={() => ponO(null)} />}{otra === "fuera" && <Fuera f={hoy} slots={sale} cerrar={() => ponO(null)} />}{otra === "extra" && <Extra f={hoy} cerrar={() => ponO(null)} />}
    </>
  );
}, (a, b) => a.R === b.R && a.d === b.d && a.hoy === b.hoy);
const ARTE = { cocinar: "olla", preparar: "remojo", descongelar: "taper", tarea: "lapiz" };

// El número corre hasta su valor nuevo. Al abrir la app, desde cero.
let contado = matchMedia("(prefers-reduced-motion:reduce)").matches;
function Cuenta({ v }) {
  const [n, pon] = useState(contado ? v : 0), de = useRef(contado ? v : 0);
  useEffect(() => {
    const a = de.current, t0 = performance.now(); let id;
    de.current = v; contado = true;
    if (a === v) return;
    const f = (t) => { const k = Math.min(1, (t - t0) / (a ? 650 : 1100)); pon(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(id); pon(v); };
  }, [v]);
  return Math.round(n).toLocaleString("es-ES");
}
