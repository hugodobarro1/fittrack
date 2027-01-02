import { useEffect, useMemo, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { Chips, di, Hoja } from "../ui/comun.jsx";
import { escribe, estado, seGuarda, useR } from "../lib/store.js";
import { cosas, detalles, FALLO, leeArchivo, prepara, resumen, traido } from "../lib/importa.js";
import { ARCHIVOS } from "../lib/nativa.js";
import { useDesde } from "../ui/app.js";
import { iso } from "../lib/fecha.js";

const DONDE = [
  ["Hevy", "Perfil, Ajustes, Exportar e importar datos, Exportar entrenos."],
  ["Strong", "Perfil, Ajustes, Exportar datos."],
  ["MyFitnessPal", "En su web, Informes, Exportar datos. Te llega un zip al correo. Es de pago."],
  ["Báscula", "En su app, busca Exportar y elige CSV. Suelen valer Renpho, Zepp Life, Withings, Fitbit o Samsung Health."],
  ["iPhone", "En Salud, toca tu foto y Exportar todos los datos. Solo traigo los pesajes."],
];
// Elegir el archivo, ver qué trae y un botón. Nada se guarda hasta pulsarlo.
export function Importa({ cerrar }) {
  const puede = useDesde(ARCHIVOS), R = useR(), hoy = iso(new Date()), [f, ponF] = useState(null), [L, ponL] = useState(null), [va, ponVa] = useState(null), [mal, ponMal] = useState(null), ent = useRef(null), viva = useRef(0);
  useEffect(() => () => { viva.current = -1; }, []);
  const abre = async (x, libras) => {
    if (!x) return;
    const yo = ++viva.current, mia = () => viva.current === yo; ponF(x); ponMal(null); ponVa(0); if (libras === undefined) ponL(null);
    await new Promise((s) => setTimeout(s, 60)); // que se vea «Leyendo» antes de empezar
    try { const l = await leeArchivo(x, { libras, hoy }, (n) => mia() && ponVa(Math.round(n * 100))); if (mia()) ponL(l); }
    catch (e) { if (mia()) { ponL(null); ponMal(FALLO[e.codigo] || "No he podido leer ese archivo."); } }
    if (mia()) ponVa(null);
  };
  const p = useMemo(() => L && prepara(R, L, hoy), [L, R, hoy]), ya = Object.keys(traido(R)).length, elige = () => ent.current.click();
  const trae = () => {
    const antes = escribe(p.cambios); cerrar(); di(`Ya está: ${cosas(p)}`, antes);
    setTimeout(() => { if (!seGuarda()) { escribe(antes); di("No cabe en este móvil. No he traído nada."); } }, 300);
  };
  const quita = () => { cerrar(); di("Quitado lo de otras apps", escribe(traido(estado()))); };
  const leyendo = va !== null && !L;
  return <Hoja titulo="Traer datos de otra app" cerrar={cerrar} pie={!puede ? null : p?.total ? <><button type="button" className="sec" disabled={va !== null} onClick={elige}>Otro archivo</button><button type="button" className="pri" disabled={va !== null} onClick={trae}>Traerlo</button></> : <button type="button" className="pri" disabled={leyendo} onClick={elige}>{leyendo ? `Leyendo…${va ? ` ${va} %` : ""}` : <><FileUp size={18} aria-hidden="true" />{f ? "Elegir otro archivo" : "Elegir archivo"}</>}</button>}>
    <input ref={ent} id="otra-app" type="file" hidden aria-label="Archivo de la otra app" onChange={(e) => { abre(e.target.files?.[0]); e.target.value = ""; }} />
    {!puede ? <p>Para elegir archivos hace falta la última versión de la app. <a href="#ajustes-app">Actualízala</a> y vuelve aquí.</p>
      : p ? <div role="status"><p className="grande">{p.total ? resumen(p, hoy) : p.noCaben ? "No queda sitio." : p.salta.pesos + p.salta.comidas + p.salta.sesiones ? "Ya lo tienes todo." : "No hay nada que traer en ese archivo."}</p>
        {L.duda && p.total > 0 && <><p className="flojo" style={{ marginTop: 14 }}>El archivo no dice en qué van los pesos.</p><Chips label="Los pesos van en" v={L.libras ? "lb" : "kg"} pon={(u) => abre(f, u === "lb")} ops={[["kg", "Kilos"], ["lb", "Libras"]]} /></>}
        {(p.total || p.noCaben ? detalles(p) : []).map((x) => <p key={x} className="flojo" style={{ marginTop: 10 }}>{x}</p>)}
        {p.total > 0 && <p className="flojo" style={{ marginTop: 10 }}>Es tu historial: lo verás en tus curvas y récords. {Object.entries(p.cambios).some(([k, v]) => k.startsWith("peso/") && !v.antes) ? "Los pesajes de ahora cuentan como si te pesaras aquí." : "Tu plan no cambia."}</p>}</div>
      : <>{mal && <p className="ojo" role="alert" style={{ marginBottom: 14 }}>{mal}</p>}
        <p>Elige el archivo que te da la otra app, tal como te llega. Lo que ya tengas apuntado aquí no se toca.</p>
        <details style={{ marginTop: 14 }}><summary>¿De dónde lo saco?</summary><ul className="cues">{DONDE.map(([n, t]) => <li key={n}><b>{n}.</b> {t}</li>)}</ul></details></>}
    {ya > 0 && !p && <button type="button" className="enlace peligro" onClick={quita}>Quitar lo que traje de otras apps</button>}
  </Hoja>;
}
