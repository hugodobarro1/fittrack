import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Demo, di, fluido, Icono, ir, LETRA } from "../ui/comun.jsx";
import { Pesar } from "../ui/hojas.jsx";
import { primerDia, repasoSemana } from "../lib/semana.js";
import { hablada, hablaSemana } from "../lib/charla.js";
import { conCuenta } from "../lib/cuenta.js";
import { deIso, DIAS, cuando, dow, lunes, masDias, MESES } from "../lib/fecha.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import "../semana.css";

const n1 = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 1 }), n0 = (x) => Math.round(x).toLocaleString("es-ES", { useGrouping: "always" });
const dia = (f, mes) => deIso(f).getDate() + (mes ? " de " + MESES[deIso(f).getMonth()] : "");
const lapso = (l) => { const b = masDias(l, 6); return `Del ${dia(l, l.slice(5, 7) !== b.slice(5, 7))} al ${dia(b, true)}`; };
const junta = (l) => (l.length > 2 ? `${l.slice(0, 2).join(", ")} y ${l.length - 2} más` : l.join(" y "));
const Dato = ({ n, children, sub }) => <div><dt>{n}</dt><dd><b>{children}</b>{sub && <small>{sub}</small>}</dd></div>;

export default function Semana({ R, hoy }) {
  const esta = lunes(hoy), [l, ponL] = useState(esta), [peso, ponP] = useState(false), r = useMemo(() => repasoSemana(R, hoy, l), [R, hoy, l]), primera = lunes(primerDia(R) || hoy);
  const va = (n) => fluido(() => ponL(masDias(l, n)), "semana7", n < 0 ? "izquierda" : "derecha");
  const haz = (a) => a.pesar ? ponP(true) : a.ajustar ? di("Calorías ajustadas", A.ajustar(a.ajustar)) : ir(a.ir);
  // Mirarla entre semana no cuenta como repasada: el domingo se avisa igual.
  const listo = () => { if (dow(hoy) === 6) di("Semana repasada", escribe({ ["repaso/" + esta]: { fecha: hoy } })); ir("hoy"); };
  const de = (x) => `${x.ok} de ${x.de}`, P = r.peso, m = r.media, hablado = hablada(R);
  return <>
    <header className="cab plano"><h1><span className="pluma">Tu semana</span></h1><a href="#hoy" className="redondo cierra" aria-label="Cerrar"><X size={20} /></a></header>
    <div className="cual7"><button type="button" aria-label="Semana anterior" disabled={l <= primera} onClick={() => va(-7)}><ChevronLeft size={22} strokeWidth={1.5} /></button><b>{lapso(l)}</b><button type="button" aria-label="Semana siguiente" disabled={l >= esta} onClick={() => va(7)}><ChevronRight size={22} strokeWidth={1.5} /></button></div>
    <section className="junto"><p className="dicho7">{r.frase}</p></section>
    {!r.vacia && <><section className="junto"><ol className="dias7">{r.dias.map((x) => <li key={x.f} className={(x.f === hoy ? "hoy" : "") + (x.cuenta ? "" : " no")} aria-label={`${DIAS[dow(x.f)]}: ${x.cuenta ? `${x.ok} comidas marcadas${x.entreno ? ", con entreno" : ""}` : x.pausa ? "en pausa" : "sin contar"}`}>
      <span className="pila" aria-hidden="true">{[3, 2, 1, 0].map((i) => <i key={i} className={i < x.ok ? "si" : ""} />)}</span><em aria-hidden="true">{x.entreno && <Icono de="entreno" size={17} strokeWidth={1.6} />}</em><span aria-hidden="true">{LETRA[dow(x.f)]}</span></li>)}</ol>
      <p className="flojo chico">Un bloque, una comida marcada. La pesa, entreno.</p></section>
    <section className="junto"><dl className="datos7">
      {m && <Dato n="Comes al día" sub={`${n0(m.prot)} g de proteína. Media de ${m.dias === 1 ? "1 día completo" : `${m.dias} días completos`}`}>{n0(m.kcal)} kcal</Dato>}
      {P && <Dato n="Peso" sub={P.ritmo ? `${P.ritmo} kg por semana` : P.cambio !== undefined ? `${P.cambio > 0 ? "+" : ""}${n1(P.cambio)} kg desde ${cuando(P.desde, hoy)}` : P.nuevo ? "Primer dato" : `De ${cuando(P.fecha, hoy)}`}>{n1(P.kg)} kg</Dato>}
      {r.fuerza.de > 0 && <Dato n="Fuerza" sub={r.suben.de > 0 ? `Subes en ${r.suben.suben} de ${r.suben.de} ejercicios` : ""}>{de(r.fuerza)}</Dato>}
      {r.cinta.de > 0 && <Dato n="Cinta">{de(r.cinta)}</Dato>}
      {(r.sueno || r.animo) && <Dato n="Cómo estás" sub={r.sueno && r.animo ? `Energía ${n1(r.animo)} de 5` : ""}>{r.sueno ? `${n1(r.sueno)} h de sueño` : `Energía ${n1(r.animo)} de 5`}</Dato>}
      {r.marcas.length > 0 && <Dato n={r.marcas.length > 1 ? "Marcas nuevas" : "Marca nueva"} sub={junta(r.marcas)}><mark>{r.marcas.length}</mark></Dato>}
    </dl></section></>}
    {r.haz.length > 0 && <section className="haz7"><h2>{r.haz.length > 1 ? "Dos cosas" : "Una cosa"} para la próxima</h2><ul className="avisos">{r.haz.map((a) => <li key={a.k} className={a.salud ? "p1" : ""}>{a.accion ? <button type="button" onClick={() => haz(a.accion)}><Icono de={a.icono} size={24} strokeWidth={1.3} /><span><b>{a.n}</b><small>{a.sub}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></button>
      : <div className="solo7"><Icono de={a.icono} size={24} strokeWidth={1.3} /><span><b>{a.n}</b><small>{a.sub}</small></span></div>}</li>)}</ul></section>}
    {r.viene && <section className="haz7"><h2>La semana que viene</h2>{r.viene.map((x) => <p key={x}>{x}</p>)}</section>}
    {l === esta && !r.vacia && r.activos > 2 && !r.haz.length && !r.viene && <section className="haz7"><p>Nada que cambiar. Sigue igual.</p></section>}
    {l === esta && <section className="fin7"><button type="button" className="pri" onClick={listo}>Entendido</button>
      {!r.vacia && <><button type="button" className="enlace" onClick={() => { hablaSemana(); ir("charla"); }}>{hablado ? "Seguir hablándolo con Claude" : "Hablarlo con Claude"}</button>
        {!hablado && <small className="flojo">{conCuenta(R) ? "Se abre Claude y usa tu plan." : "Cuesta unos céntimos. Lo de arriba, nada."}</small>}</>}</section>}
    <Demo />
    {peso && <Pesar cerrar={() => ponP(false)} />}
  </>;
}
