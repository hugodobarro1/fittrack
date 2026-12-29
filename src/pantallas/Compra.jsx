import { useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { Camera, Plus } from "lucide-react";
import { Chips, di, Hoja, Tic } from "../ui/comun.jsx";
import { compra, bajo, despensa } from "../lib/motor.js";
import { ALIMENTOS, PASILLOS } from "../data/alimentos.js";
import { cantidad } from "../lib/nutricion.js";
import { cuando, difDias } from "../lib/fecha.js";
import { interpreta } from "../lib/captura.js";
import Objeto, { guardaFoto } from "../ui/Objeto.jsx";
import { claveFoto } from "../lib/objetos.js";
import { val } from "../lib/registros.js";
import * as A from "../lib/acciones.js";
import { escribe } from "../lib/store.js";

export function Anade({ grande }) {
  const [t, pon] = useState("");
  return <form className="apunta" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; const i = interpreta("comprar " + t); A.apuntaCompra(i.cosas); pon(""); }}>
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
  const a = ALIMENTOS[x.id], [p, pon] = useState(a ? String(Math.round((x.euros / x.env) * 100) / 100).replace(".", ",") : "");
  const n = parseFloat(p.replace(",", "."));
  if (!a) return <Hoja titulo={x.n} cerrar={cerrar} pie={x.mano && <button type="button" className="sec" onClick={() => { di("Quitado", escribe({ ["compra/" + x.id]: null })); cerrar(); }}>Quitar de la lista</button>}><Foto R={R} x={x} /><p className="flojo">La foto se queda guardada para la próxima vez que lo apuntes.</p></Hoja>;
  return <Hoja titulo={x.n} cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { if (n >= 0) escribe({ ["precio/" + x.id]: n }); cerrar(); }}>Guardar precio</button>}>
    <Foto R={R} x={x} />
    <p>Necesitas {cantidad(x.id, x.g)} esta semana y te {despensa(R, x.id) ? `quedan ${cantidad(x.id, despensa(R, x.id))}` : "falta todo"}.</p>
    <p className="flojo">Para {x.usos.map(bajo).join(", ")}.</p>
    <label>Lo que te cuesta ({a.env.n}), en euros<input id="precio" inputMode="decimal" value={p} onChange={(e) => pon(e.target.value)} /></label>
    <button type="button" className="sec" onClick={() => { di(`${x.n}: ya tenías`, escribe({ ["despensa/" + x.id]: { g: x.g } })); cerrar(); }}>Ya tengo suficiente en casa</button></Hoja>;
}

export default function Compra({ R, hoy }) {
  const l = compra(R, hoy), [por, ponP] = useState("pasillo"), [d, ponD] = useState(null), euros = l.reduce((a, x) => a + x.euros, 0), P = enPausa(R, hoy);
  const grupos = por === "pasillo" ? PASILLOS.map((p) => [p, l.filter((x) => x.pasillo === p)]) : [["Para hoy y mañana", l.filter((x) => x.para && difDias(hoy, x.para) <= 1)], ["Para esta semana", l.filter((x) => x.para && difDias(hoy, x.para) > 1)], ["Apuntado por ti", l.filter((x) => !x.para)]];
  return (
    <>
      <header className="cab plano"><h1>Compra<small>{l.length ? `${l.length} cosas, unos ${Math.round(euros)} €` : ""}</small></h1></header>
      <section className="junto"><Anade /></section>
      {l.length > 0 && <Chips label="Ordenar" v={por} pon={ponP} ops={[["pasillo", "Por pasillo"], ["prisa", "Por prisa"]]} />}
      {!l.length && <p className="vacio"><b>{P ? "Nada que comprar." : "No te falta nada."}</b>{P ? "El plan está en pausa: aquí solo sale lo que apuntes tú." : "Con lo que hay en casa llegas a los próximos 7 días."}</p>}
      {grupos.filter((g) => g[1].length).map(([n, xs]) => <section key={n}><h2>{n}</h2><ul className="compra">{xs.map((x) => (
        <li key={x.clave}><Tic label={`Comprado: ${x.n}`} onClick={() => compra1(x)} /><button type="button" className="que" onClick={() => ponD(x)}><Objeto R={R} x={x} size={46} /><span><b>{x.n}</b>{(x.texto || x.para) && <small>{[x.texto, x.para && difDias(hoy, x.para) <= 1 && por === "pasillo" ? `lo usas ${cuando(x.para, hoy)}` : ""].filter(Boolean).join(", ")}</small>}</span></button></li>))}</ul></section>)}
      {l.length > 0 && <p className="flojo chico">La lista sale de tu menú de 7 días menos lo que ya hay en casa. Si algo lo tienes, tócalo y dímelo. Los precios son aproximados y puedes cambiarlos.</p>}
      {d && <Detalle R={R} x={d} cerrar={() => ponD(null)} />}
    </>
  );
}
