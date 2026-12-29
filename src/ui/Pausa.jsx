import { useState } from "react";
import { Chips, di, fluido, Hoja } from "./comun.jsx";
import * as A from "../lib/acciones.js";
import { enPausa, nuevo, vuelta } from "../lib/pausa.js";
import { deIso, DIAS, dow, iso, lunes, masDias, MESES } from "../lib/fecha.js";

const dia = (f) => `${DIAS[dow(f)].toLowerCase()} ${deIso(f).getDate()} de ${MESES[deIso(f).getMonth()]}`;
const para = () => fluido(() => di("Todo en pausa", A.pausa(iso(new Date()))));
const sigue = () => fluido(() => di("En marcha desde hoy", A.reanuda(iso(new Date()))));

export function Interruptor({ R, hoy }) {
  const p = enPausa(R, hoy);
  return <div className="fila pausar"><span><b>Pausar todo</b><small>{p ? "La agenda, tus tareas y hablar con tu equipo siguen" : "Sin avisos, comidas, entrenos ni compra hasta que quieras"}</small></span><button type="button" role="switch" aria-checked={p} aria-label="Pausar todo" className="inter" onClick={p ? sigue : para} /></div>;
}

// Lo que ocupa el sitio de las comidas y del entreno mientras está parado.
export function EnPausa({ R }) {
  const [abre, pon] = useState(false), v = vuelta(R), n = nuevo(R);
  return <section className="parado" aria-label="En pausa">
    <h2>En pausa</h2>
    <p>{v ? `${n ? "Empiezas" : "Sigues"} el ${dia(v)}. Dos días antes te aviso de la compra.` : `${n ? "El plan empieza" : "El plan sigue"} cuando tú quieras. Hasta entonces no se acumula nada.`}</p>
    <div className="dos"><button type="button" className="sec" onClick={() => pon(true)}>{v ? "Cambiar fecha" : "Poner fecha"}</button><button type="button" className="pri" onClick={sigue}>{n ? "Empezar hoy" : "Seguir hoy"}</button></div>
    {abre && <Fecha v={v} n={n} cerrar={() => pon(false)} />}
  </section>;
}

function Fecha({ v, n, cerrar }) {
  const hoy = iso(new Date()), l = [1, 2, 3].map((k) => masDias(lunes(hoy), 7 * k)), [f, pon] = useState(v || l[1]);
  const guarda = (x) => { cerrar(); fluido(() => di(x ? `${n ? "Empiezas" : "Sigues"} el ${dia(x)}` : "Sin fecha de vuelta", A.pausa(hoy, x))); };
  return <Hoja titulo={n ? "¿Qué día empiezas?" : "¿Qué día sigues?"} cerrar={cerrar} pie={<>{v && <button type="button" className="sec" onClick={() => guarda(null)}>Sin fecha</button>}<button type="button" className="pri" disabled={!f || f <= hoy} onClick={() => guarda(f)}>Guardar</button></>}>
    <p className="flojo">Mejor un lunes: la compra cae en sábado y la cocina en domingo.</p>
    <Chips label="Lunes" v={f} pon={pon} ops={l.map((x) => [x, `Lunes ${deIso(x).getDate()}`])} />
    <label>Otro día<input id="vuelta" type="date" min={masDias(hoy, 1)} value={f} onChange={(e) => pon(e.target.value)} /></label></Hoja>;
}
