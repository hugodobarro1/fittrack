import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { Linea, useAbrir } from "./Hoy.jsx";
import { InvitaCalendario } from "./ConectaCalendario.jsx";
import { fluido, Titulo } from "../ui/comun.jsx";
import { useLocal } from "../lib/store.js";
import { lista, val } from "../lib/registros.js";
import { inicio } from "../lib/pausa.js";
import { agenda, eventos, tareas, tocaCinta, tocaEntreno } from "../lib/motor.js";
import { deIso, difDias, iso, largo, lunes, masDias, MESES } from "../lib/fecha.js";

export default function Agenda({ R, d, hoy, cocina, mide, apuntaDia }) {
  const L = useLocal(), g = L.google, [f, pon] = useState(hoy), [mes, ponM] = useState(hoy.slice(0, 7));
  useEffect(() => { if (f < hoy) { pon(hoy); ponM(hoy.slice(0, 7)); } }, [hoy]); // abierta desde ayer, pasa a hoy
  const ini = lunes(mes + "-01"), fin = new Date(+mes.slice(0, 4), +mes.slice(5), 0, 12);
  const n = Math.ceil((difDias(ini, iso(fin)) + 1) / 7) * 7;
  const mueve = (k) => { const x = new Date(+mes.slice(0, 4), +mes.slice(5) - 1 + k, 1, 12); fluido(() => ponM(iso(x).slice(0, 7)), "mes", k < 0 ? "izquierda" : "derecha"); };
  const [abre, hoja] = useAbrir(f, cocina, mide), lejos = difDias(hoy, f) > 20 || f < hoy;
  // Lo previsto de un día pasado, también sin marcar. Antes de empezar el plan no había nada previsto.
  const empezo = f < hoy ? inicio(R) || lista(R, "comido/").map((x) => x.id.slice(0, 10)).sort()[0] || hoy : hoy;
  const items = lejos && f > hoy ? agenda(R, f, hoy, g).filter((i) => i.tipo !== "comida" && i.tipo !== "cocinar" && i.tipo !== "descongelar" && i.tipo !== "preparar") : agenda(R, f, hoy, g).filter((i) => f >= hoy || i.hecho || ["evento", "google", "tarea"].includes(i.tipo) || (["comida", "entreno"].includes(i.tipo) && f >= empezo)).map((i) => (i.k === "entreno" && !i.hecho && f < hoy ? { ...i, n: "Entreno de fuerza", sub: "" } : i));
  const m = deIso(mes + "-01");
  return (
    <>
      <header className="cab plano"><Titulo key={mes} sub={m.getFullYear()}>{MESES[m.getMonth()].replace(/^./, (c) => c.toUpperCase())}</Titulo>
        <a href="#hoy" className="redondo cierra" aria-label="Cerrar la agenda"><X size={20} strokeWidth={1.5} /></a></header>
      <div className="flechas"><button type="button" className="icono" aria-label="Mes anterior" onClick={() => mueve(-1)}><ChevronLeft strokeWidth={1.4} /></button><button type="button" className="enlace" onClick={() => { ponM(hoy.slice(0, 7)); pon(hoy); }}>Hoy</button><button type="button" className="icono" aria-label="Mes siguiente" onClick={() => mueve(1)}><ChevronRight strokeWidth={1.4} /></button></div>
      <div className="mes" role="grid" aria-label="Calendario">
        {["L", "M", "X", "J", "V", "S", "D"].map((x) => <span key={x} className="dl">{x}</span>)}
        {Array.from({ length: n }, (_, i) => masDias(ini, i)).map((x) => {
          const ev = eventos(R, x, g), ta = tareas(R, x, hoy);
          return <button type="button" key={x} className={(x.slice(0, 7) !== mes ? "fuera " : "") + (x === hoy ? "hoy" : "")} aria-pressed={x === f} aria-label={`${largo(x)}, ${ev.length} eventos`} onClick={() => x !== f && fluido(() => pon(x), "paso", x < f ? "izquierda" : "derecha")}>
            {deIso(x).getDate()}<span>{ev.slice(0, 3).map((e) => <i key={e.id} className={e.tipo} />)}{ta.some((t) => !t.hecho) && <i className="tarea" />}{(tocaEntreno(R, x) || tocaCinta(R, x)) && x >= hoy && <i className="entreno" />}</span></button>;
        })}
      </div>
      <p className="leyenda"><i className="evento" />Tuyo <i className="google" />Google <i className="tarea" />Tarea <i className="entreno" />Entreno</p>
      <section className="diaA"><div className="fila tit"><h2>{largo(f)}</h2><button type="button" className="sec" onClick={() => apuntaDia(f)}><Plus size={18} />Añadir</button></div>
        {items.length ? <Linea items={items} f={f} d={f === hoy ? d : null} abre={abre} cocina={cocina} /> : <p className="flojo">Nada apuntado.</p>}
        {f < hoy && items.some((i) => i.tipo === "comida" && !i.hecho) && <p className="flojo chico">Lo que tocaba y quedó sin marcar. Si te lo comiste, toca su círculo.</p>}</section>
      {!val(R, "cfg/google") && !g && <InvitaCalendario />}
      {L.googleError && <p className="aviso ojo">{["sin-permiso", "nunca"].includes(L.googleError) ? "A Hoy le falta el permiso del calendario. Se arregla en Ajustes." : "Google Calendar no responde. Enseño lo último que leí."}</p>}
      {hoja}
    </>
  );
}
