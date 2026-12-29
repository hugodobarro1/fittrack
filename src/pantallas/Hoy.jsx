import { useState } from "react";
import { ChevronRight, Settings } from "lucide-react";
import Cielo from "../ui/Cielo.jsx";
import { Barra, Demo, di, Hoja, Icono, ir, Plato, Tic } from "../ui/comun.jsx";
import { Comida, Evento, Extra, Pesar } from "../ui/hojas.jsx";
import { useLocal } from "../lib/store.js";
import { agenda, ahora, avisos, extras, llevas, planEntreno, subidas } from "../lib/motor.js";
import { objetivos } from "../lib/nutricion.js";
import { aMin, deIso, DIAS, dow, MESES, minDe } from "../lib/fecha.js";
import * as A from "../lib/acciones.js";
import { escribe, estado } from "../lib/store.js";
import { val } from "../lib/registros.js";

export const DE = { congelador: "Del congelador", nevera: "En la nevera", tanda: "De lo que cocines", cocinar: "Hay que cocinarlo", fresco: "Se hace al momento" };
export const subDe = (i) => i.tipo === "comida" ? `${i.slot}, ${Math.round(i.rac.m.kcal)} kcal. ${i.de === "fresco" ? `${i.rac.r.min} min` : DE[i.de] || ""}` : i.tipo === "entreno" ? i.sub || "" : i.tipo === "preparar" ? "Para mañana" : i.tipo === "cocinar" ? (i.c.base ? "Se guarda hecho para varios platos" : `${i.c.raciones} raciones, ${i.min} min`) : i.lugar || (i.tipo === "google" ? "Google Calendar" : "");
const falta = (hora, d) => { const m = aMin(hora) - minDe(d); return m <= 0 ? "Ahora" : m < 60 ? `En ${m} min` : `A las ${hora}`; };

// Marcar algo de la línea del día: lo mismo en el móvil que en la tele.
export function hazlo(i, f, x = {}) {
  if (i.tipo === "comida") return i.hecho ? A.descomer(f, i.slot) : i.de === "cocinar" ? x.cocina?.(i.rid) : di(`${i.slot} hecha`, A.comer(f, i.slot));
  if (i.tipo === "tarea") return A.tarea(i.id, f);
  if (i.tipo === "preparar") return A.preparado(f, i.rid);
  if (i.tipo === "suplemento") return A.supl(f, i.sid);
  if (i.tipo === "descongelar") return di("A la nevera. Mañana estará lista", A.descongela(i.tanda));
  if (i.tipo === "cocinar") return x.cocina?.(i.rid);
  if (i.tipo === "entreno") return ir("entreno");
}

export function Linea({ items, f, d, abre, cocina }) {
  const m = d && minDe(d);
  let puesta = false;
  return (
    <ol className="linea">{items.map((i) => {
      const raya = d && !puesta && i.hora && aMin(i.hora) > m;
      if (raya) puesta = true;
      const marca = ["comida", "tarea", "suplemento", "descongelar", "preparar"].includes(i.tipo) && !(i.tipo === "comida" && i.de === "cocinar");
      return [raya && <li key="ahora" className="ya" aria-label="Ahora"><time>{String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}</time><i /></li>,
        <li key={i.k} className={i.hecho ? "hecho" : ""}>
          <time>{i.hora || ""}</time>
          <button type="button" className="que" onClick={() => abre(i)}>
            {i.tipo === "comida" ? <Plato ing={i.rac.todo} vaso={i.rac.r.vaso} size={42} /> : <span className={"ico " + i.tipo}><Icono de={i.tipo} /></span>}
            <span><b>{i.n}</b>{(subDe(i) || i.dosis || i.atrasada) && <small className={i.atrasada || i.de === "cocinar" ? "ojo" : ""}>{i.atrasada ? "Pendiente de otro día" : i.dosis || subDe(i)}</small>}</span>
          </button>
          {marca ? <Tic ok={i.hecho} label={`${i.hecho ? "Desmarcar" : "Hecho"}: ${i.n}`} onClick={() => hazlo(i, f, { cocina })} /> : i.hecho ? <Tic ok label="Hecho" onClick={() => abre(i)} /> : <ChevronRight className="flecha" size={20} aria-hidden="true" />}
        </li>];
    })}</ol>
  );
}

export function useAbrir(f, cocina, mide) {
  const [s, pon] = useState(null), cerrar = () => pon(null);
  const abre = (i) => ({ comida: () => pon(i), evento: () => pon(i), google: () => pon(i), tarea: () => pon(i), entreno: () => ir("entreno"), cocinar: () => cocina(i.rid, i.c.raciones), descongelar: () => ir("comida"), preparar: () => A.preparado(f, i.rid), suplemento: () => A.supl(f, i.sid) })[i.tipo]();
  return [abre, s && (s.tipo === "comida" ? <Comida f={f} slot={s.slot} cerrar={cerrar} cocina={cocina} mide={mide} /> : <Evento e={s} cerrar={cerrar} />)];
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

export default function Hoy({ R, d, hoy, cocina, mide }) {
  const g = useLocal().google, items = agenda(R, hoy, hoy, g), y = ahora(items, d), av = avisos(R, d, g);
  const [abre, hoja] = useAbrir(hoy, cocina, mide), [otra, ponO] = useState(null), [todos, ponT] = useState(false);
  const o = objetivos(R), ll = llevas(R, hoy), quedan = items.filter((i) => !i.hecho && i.tipo !== "suplemento").length;
  const haz = (a) => a.nota || a.fase ? ponO(a) : a.ir ? ir(a.ir) : a.cocinar ? cocina(a.cocinar) : a.pesar ? ponO("peso") : a.congelar ? di("Al congelador", A.congela(a.congelar)) : a.ajustar && di("Calorías ajustadas", A.ajustar(a.ajustar));
  const ver = todos ? av : av.slice(0, 3);
  return (
    <>
      <header className="cielo">
        <div className="cab"><h1>{DIAS[dow(hoy)]}<small>{deIso(hoy).getDate()} de {MESES[deIso(hoy).getMonth()]}</small></h1><a href="#ajustes" className="redondo" aria-label="Ajustes"><Settings size={20} /></a></div>
        <Cielo R={R} items={items} d={d} alTocar={abre} />
      </header>
      <section className="ahora" aria-label="Lo que toca ahora">
        {y ? <>
          <button type="button" className="que" onClick={() => abre(y)}>
            {y.tipo === "comida" ? <Plato ing={y.rac.todo} vaso={y.rac.r.vaso} size={92} /> : <span className={"ico xl " + y.tipo}><Icono de={y.tipo} size={38} /></span>}
            <span><em>{falta(y.hora, d)}</em><strong>{y.n}</strong><small>{subDe(y)}</small></span>
          </button>
          {["evento", "google"].includes(y.tipo) ? null : <button type="button" className="pri" onClick={() => hazlo(y, hoy, { cocina })}>{{ comida: y.de === "cocinar" ? "Cocinar" : "Me lo he comido", entreno: "Empezar", cocinar: "Ver receta", descongelar: "Ya está en la nevera", tarea: "Hecho", preparar: "Hecho" }[y.tipo]}</button>}
        </> : <p className="fin"><strong>Por hoy, nada más.</strong><small>{quedan ? `Han quedado ${quedan} cosas sin marcar.` : "Lo has hecho todo."}</small></p>}
      </section>
      <Demo />
      {av.length > 0 && <section><h2>Que no se te pase</h2>
        <ul className="avisos">{ver.map((a) => <li key={a.k} className={"p" + a.p}><button type="button" onClick={() => haz(a.accion)}><span className="ico"><Icono de={a.icono} /></span><span><b>{a.n}</b><small>{a.sub}</small></span><ChevronRight size={20} className="flecha" aria-hidden="true" /></button></li>)}</ul>
        {av.length > 3 && <button type="button" className="enlace" onClick={() => ponT(!todos)}>{todos ? "Ver menos" : `Ver ${av.length - 3} más`}</button>}</section>}
      <section><h2>Comida de hoy</h2><div className="medidas"><Barra v={ll.kcal} max={o.kcal} texto="" unidad="kcal" /><Barra v={ll.p} max={o.prot} unidad="g de proteína" texto="" /></div>
        {extras(R, hoy).map((e) => <p className="extra" key={e.id}>{e.n}, {Math.round(e.kcal)} kcal <button type="button" onClick={() => di("Quitado", escribe({ [`extra/${hoy}/${e.id}`]: null }))}>Quitar</button></p>)}
        <button type="button" className="enlace" onClick={() => ponO("extra")}>He comido otra cosa</button></section>
      <section><h2>Tu día</h2><Linea items={items} f={hoy} d={d} abre={abre} cocina={cocina} /></section>
      {hoja}{otra?.fase && <Fase id={otra.fase} cerrar={() => ponO(null)} />}{otra?.nota && <Nota id={otra.nota} cerrar={() => ponO(null)} />}{otra === "peso" && <Pesar cerrar={() => ponO(null)} />}{otra === "extra" && <Extra f={hoy} cerrar={() => ponO(null)} />}
    </>
  );
}
