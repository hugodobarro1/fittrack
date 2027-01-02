import { useState } from "react";
import { Copy, Plus, X } from "lucide-react";
import { Chips, di, enSuSitio, Hoja } from "../ui/comun.jsx";
import { escribe } from "../lib/store.js";
import { DUENOS } from "../lib/agentes.js";
import { memoria, TOPE_MEMORIA } from "../lib/claude-casa.js";
import { lista, nuevoId, val } from "../lib/registros.js";
import { cuando } from "../lib/fecha.js";

// Lo que el equipo recuerda. Todo a la vista y todo se puede corregir.
export default function Memoria({ R, hoy }) {
  const l = memoria(R), re = val(R, "hilo/resumen"), [e, pon] = useState(null);
  const guarda = () => { const t = e.t.trim();
    // Lo de un asesor corregido por ti pasa a ser tuyo, en sitio propio: en el suyo lo pisaría su próximo plan.
    if (t) di("Guardado", escribe({ ...(e.fijo ? { ["memoria/" + e.id]: null } : {}), ["memoria/" + (e.id && !e.fijo ? e.id : nuevoId())]: { t, fecha: hoy, de: e.de, mio: true } })); pon(null); };
  return <>
    <header className="cab plano"><h1><span className="pluma">Lo que sé de ti</span></h1><a href="#ajustes-equipo" onClick={(e) => { e.preventDefault(); enSuSitio("ajustes-equipo"); }} className="redondo cierra" aria-label="Cerrar"><X size={20} /></a></header>
    <p className="flojo cuantos">Tu equipo lo lee antes de contestarte y lo pone al día solo. Toca algo para corregirlo. Lo que escribas tú no lo cambia nadie sin que se lo pidas.</p>
    {!l.length && <p className="cuantos">Todavía nada. Se irá llenando cuando habléis.</p>}
    {Object.entries(DUENOS).map(([k, n]) => { const x = l.filter((m) => m.de === k); return x.length > 0 && <section className="recuerdos" key={k}><h2>{n}</h2><ul>{x.map((m) => <li key={m.id}><button type="button" onClick={() => pon(m)}><span>{m.t}</span><small>{m.fijo ? "Del plan de tus asesores" : m.mio ? "Escrito por ti" : cuando(m.fecha, hoy)}</small></button></li>)}</ul></section>; })}
    {re?.t && <section className="recuerdos"><h2>De qué veníais hablando</h2><p>{re.t}</p><button type="button" className="enlace" onClick={() => di("Olvidado", escribe({ "hilo/resumen": { hasta: re.hasta } }))}>Olvidarlo</button></section>}
    <div className="recuerdos">{l.length < TOPE_MEMORIA ? <button type="button" className="sec" onClick={() => pon({ t: "", de: "todos" })}><Plus size={18} />Añadir algo</button> : <p className="flojo">Está llena. Borra algo que ya no valga.</p>}</div>
    {e && <Hoja titulo={e.id ? "Corregir" : "Que lo sepan"} cerrar={() => pon(null)} pie={<>{e.id && <button type="button" className="sec" onClick={() => { di("Olvidado", escribe({ ["memoria/" + e.id]: null })); pon(null); }}>Olvidar</button>}<button type="button" className="pri" disabled={!e.t.trim()} onClick={guarda}>Guardar</button></>}>
      <textarea id="recuerdo" rows={4} maxLength={300} value={e.t} onChange={(x) => pon({ ...e, t: x.target.value })} aria-label="Qué tienen que saber" placeholder="El pan por la mañana no me sienta bien" />
      <h3>Quién lo necesita</h3><Chips label="Quién lo necesita" v={e.de} pon={(de) => pon({ ...e, de })} ops={Object.entries(DUENOS)} /></Hoja>}
  </>;
}

// Lo que has pedido para la app, listo para llevarlo al hilo donde se programa.
export function Mejoras({ R }) {
  const l = lista(R, "peticion/").filter((p) => !p.hecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!l.length) return <p className="flojo">Cuéntale al desarrollador, en la conversación, qué cambiarías o qué falla. Lo dejará aquí bien explicado.</p>;
  const texto = "Mejoras para la app:\n" + l.map((p, i) => `${i + 1}. ${p.tipo === "fallo" ? "Fallo: " : ""}${p.n}. ${p.detalle}`).join("\n");
  return <><ul className="mejoras">{l.map(({ id, ...p }) => <li key={id}><span><b>{p.n}</b><small>{p.detalle}</small></span><button type="button" className="enlace" onClick={() => di("Quitada", escribe({ ["peticion/" + id]: { ...p, hecha: true } }))}>Hecha</button></li>)}</ul>
    <button type="button" className="sec" onClick={() => navigator.clipboard.writeText(texto).then(() => di("Copiado. Pégalo en el chat del proyecto"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar para el proyecto</button></>;
}
