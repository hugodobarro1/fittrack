import { useRef, useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { Camera, Plus } from "lucide-react";
import { Chips, Contador, di, fluido, Hoja, Tic, Titulo, vt } from "../ui/comun.jsx";
import { compra, bajo, despensa } from "../lib/motor.js";
import { ALIMENTOS, PASILLOS } from "../data/alimentos.js";
import { cantidad } from "../lib/nutricion.js";
import { cuando, difDias } from "../lib/fecha.js";
import { interpreta } from "../lib/captura.js";
import { aguanta, seAcaba } from "../lib/despensa.js";
import { cesta } from "../lib/hacer.js";
import Objeto, { guardaFoto } from "../ui/Objeto.jsx";
import { salta } from "../ui/vida.js";
import { claveFoto } from "../lib/objetos.js";
import { val } from "../lib/registros.js";
import * as A from "../lib/acciones.js";
import { escribe } from "../lib/store.js";
import Super, { Pedido } from "./Super.jsx";

export function Anade({ grande }) {
  const [t, pon] = useState("");
  return <form className="apunta" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; const fin = seAcaba(t), l = fin || interpreta("comprar " + t).cosas || [t.trim()], antes = A.apuntaCompra(l, !!fin); di(l.length > 1 ? `${l.length} cosas a la compra` : antes ? `${l[0]}, a la compra` : `${l[0]}: ya está en la lista`, antes); pon(""); }}>
    <input id={grande ? "tele-compra" : "nueva-compra"} value={t} onChange={(e) => pon(e.target.value)} placeholder="Añadir a la lista" aria-label="Añadir a la lista de la compra" autoComplete="off" enterKeyHint="done" /><button type="submit" className="redondo on" aria-label="Añadir"><Plus size={22} /></button></form>;
}
export const compra1 = (x) => di(`${x.n}, en casa`, A.comprado(x));

function Foto({ R, x }) {
  const hay = val(R, claveFoto(x));
  return <div className="retrato"><Objeto R={R} x={x} size={148} />
    <div className="dos"><label className="sec"><Camera size={18} strokeWidth={1.6} />{hay ? "Cambiar foto" : "Hacer foto"}<input type="file" accept="image/*" capture="environment" className="oculto" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { di("Foto guardada", await guardaFoto(x, f)); } catch { di("No he podido leer esa foto"); } }} /></label>
      {hay && <button type="button" className="sec" onClick={() => di("Foto quitada", escribe({ [claveFoto(x)]: null }))}>Quitar</button>}</div></div>;
}
function Detalle({ R, x, cerrar }) {
  const a = ALIMENTOS[x.id], u = a?.u, por = u ? u[2] : 1, [p, pon] = useState(a ? (x.euros / x.env).toFixed(2).replace(".", ",") : ""), [n, ponN] = useState(x.env), [trae, ponT] = useState(a ? coma(a.env.g / por) : "");
  const num = (t) => parseFloat(t.replace(",", ".")), g = Math.round(n * num(trae) * por);
  if (!a) return <Hoja titulo={x.n} cerrar={cerrar} pie={x.mano && <button type="button" className="sec" onClick={() => { di("Quitado", escribe({ ["compra/" + x.id]: null })); cerrar(); }}>Quitar de la lista</button>}><Foto R={R} x={x} />{x.mano && <p className="flojo">La foto se queda guardada para la próxima vez que lo apuntes.</p>}</Hoja>;
  return <Hoja titulo={x.n} cerrar={cerrar} pie={<button type="button" className="pri" disabled={!(g > 0 && g < 5e4)} onClick={() => { di(`${x.n}, en casa`, A.comprado(x, g)); cerrar(); }}>En casa{g > 0 ? `, ${cantidad(x.id, g)}` : ""}</button>}>
    <p>Necesitas {cantidad(x.id, x.g)} esta semana y te {despensa(R, x.id) ? `quedan ${cantidad(x.id, despensa(R, x.id))}` : "falta todo"}.</p>
    {aguanta(x.id) > 0 && <p className="ojo">{x.frio ? may(x.frio) + ". " : ""}Lo que no uses en {aguanta(x.id)} días, al congelador.</p>}
    <div className="fila"><span><b>He cogido</b><small>envases</small></span><Contador v={n} min={1} max={20} label="envases" pon={ponN} /></div>
    <label>Cada uno trae, en {u ? "unidades" : a.ml ? "mililitros" : "gramos"}<input id="trae" inputMode="decimal" value={trae} onFocus={(e) => e.target.select()} onChange={(e) => ponT(e.target.value)} /></label>
    <button type="button" className="sec ancho tengo" onClick={() => { di(`${x.n}: ya tenías`, A.yaTengo(x)); cerrar(); }}>Ya tengo suficiente en casa</button>
    <p className="flojo">Para {x.usos.slice(0, 3).map(bajo).join(", ")}{x.usos.length > 3 ? ` y ${x.usos.length - 3} más` : ""}.</p>
    <label>Lo que te cuesta ({a.env.n}), en euros<input id="precio" inputMode="decimal" value={p} onChange={(e) => pon(e.target.value)} /></label>
    <button type="button" className="sec" disabled={!(num(p) >= 0)} onClick={() => { di("Precio guardado", escribe({ ["precio/" + x.id]: num(p) })); cerrar(); }}>Guardar precio</button>
    <Foto R={R} x={x} /></Hoja>;
}
const coma = (v) => String(v).replace(".", ","), may = (s) => s[0].toUpperCase() + s.slice(1);

// La cesta de arriba: lo que vas comprando salta dentro y se queda asomando.
function Cesta({ R, dentro, sitio }) {
  return <span className="cesta1" key={dentro.length} ref={sitio}>
    <span className="asoma1">{dentro.slice(-3).map((x) => <Objeto key={x.clave} R={R} x={x} size={27} />)}</span>
    <svg className="dibujo" viewBox="0 0 64 40" width="68" height="42" strokeWidth="1.5" aria-hidden="true"><path pathLength="1" d="M4 7H60L54 34C53.500 36.500 52 38 49.500 38H14.500C12 38 10.500 36.500 10 34Z" /><path pathLength="1" d="M21 14 23 31M32 14V31M43 14 41 31" /></svg></span>;
}

export default function Compra({ R, hoy }) {
  const [pide, ponPide] = useState(false), [idas, ponI] = useState([]), sitio = useRef(null), dentro = cesta(R).map((y) => ({ ...y, clave: y.k }));
  const coge = (x, ev) => {
    if (idas.includes(x.clave)) return;
    ponI((i) => [...i, x.clave]);
    salta(ev.currentTarget.closest("li").querySelector(".objeto,.dibujo"), sitio.current).then(() => fluido(() => { compra1(x); ponI((i) => i.filter((k) => k !== x.clave)); }));
  };
  const l = compra(R, hoy), [por, ponP] = useState("pasillo"), [d, ponD] = useState(null), euros = l.reduce((a, x) => a + x.euros, 0), P = enPausa(R, hoy);
  const grupos = por === "pasillo" ? PASILLOS.map((p) => [p, l.filter((x) => x.pasillo === p)]) : [["Para hoy y mañana", l.filter((x) => x.para && difDias(hoy, x.para) <= 1)], ["Para esta semana", l.filter((x) => x.para && difDias(hoy, x.para) > 1)], ["Apuntado por ti", l.filter((x) => !x.para)]];
  return (
    <>
      <header className="cab plano"><Titulo sub={l.length ? `${l.length} ${l.length === 1 ? "cosa" : "cosas"}${euros >= 1 ? `, unos ${Math.round(euros)} €` : ""}` : ""}>Compra</Titulo><Cesta R={R} dentro={dentro} sitio={sitio} /></header>
      <section className="junto"><Anade /></section>
      {val(R, "super/pedido") ? <Pedido R={R} hoy={hoy} /> : l.length > 0 && <section className="junto"><button type="button" className="pri pide" onClick={() => ponPide(true)}>Pedirla online</button></section>}
      {l.length > 0 && <Chips label="Ordenar" v={por} pon={ponP} ops={[["pasillo", "Por pasillo"], ["prisa", "Por prisa"]]} />}
      {!l.length && <p className="vacio"><b>{P ? "Nada que comprar." : "No te falta nada."}</b>{val(R, "super/pedido") ? "Lo que falta ya viene en el pedido." : P ? "El plan está en pausa: aquí solo sale lo que apuntes tú." : "Con lo que hay en casa llegas a los próximos 7 días."}</p>}
      {grupos.filter((g) => g[1].length).map(([n, xs]) => <section key={n}><h2 style={vt("g" + n)}>{n}</h2><ul className="compra">{xs.map((x) => (
        <li key={x.clave} style={vt("c" + x.clave)} className={idas.includes(x.clave) ? "ida2" : ""}><Tic ok={idas.includes(x.clave)} label={`Comprado: ${x.n}`} onClick={(ev) => coge(x, ev)} /><button type="button" className="que" onClick={() => ponD(x)}><Objeto R={R} x={x} size={46} /><span><b>{x.n}</b>{(x.texto || x.para) && <small>{[x.texto, aguanta(x.id) && x.falta * 1.25 < x.env * ALIMENTOS[x.id].env.g ? `necesitas ${cantidad(x.id, x.falta)}` : "", x.frio || (x.para && difDias(hoy, x.para) <= 1 && por === "pasillo" ? `${x.id in ALIMENTOS && despensa(R, x.id) ? "se acaba" : "lo usas"} ${cuando(x.para, hoy)}` : "")].filter(Boolean).join(", ")}</small>}</span></button></li>))}</ul></section>)}
      {dentro.length > 0 && <section><details className="mas3"><summary>Marcado hoy ({dentro.length})</summary>{dentro.map((y, i) => <div className="fila" key={i}><span><b>{y.n}</b>{y.texto && <small>{y.texto}</small>}</span><button type="button" className="sec" aria-label={`Devolver a la lista: ${y.n}`} onClick={() => fluido(() => di(`${y.n}, otra vez en la lista`, A.devuelve(i)))}>Devolver</button></div>)}</details></section>}
      {l.length > 0 && <p className="flojo chico">La lista sale de tu menú de 7 días menos lo que ya hay en casa. Si algo lo tienes, tócalo y dímelo. Los precios son aproximados y puedes cambiarlos.</p>}
      {pide && <Super R={R} l={l} hoy={hoy} cerrar={() => ponPide(false)} />}
      {d && <Detalle R={R} x={d} cerrar={() => ponD(null)} />}
    </>
  );
}
