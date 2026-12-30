// El guerrero que pasea por abajo en todas las pantallas. No se puede tocar ni tapa ningún botón: solo se mira.
// Llega después que la app y, si algo le falla, desaparece él solo.
import { useEffect, useRef, useState } from "react";
import { animo, nivel, semanasNuevas } from "../lib/niveles.js";
import { cintas, comidos, sesiones } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { ponLocal, siembra, useLocal } from "../lib/store.js";
import { Nombre } from "./Ficha.jsx";
import "./guerrero.css";

const series = (v) => (v?.ejercicios || []).reduce((a, e) => a + e.series.filter((s) => s.ok).length, 0);

export default function Guerrero({ R, hoy, donde = "" }) {
  const vivo = donde === "vivo", local = useLocal(), g = val(R, "cfg/guerrero", {}), N = nivel(R), como = animo(R, hoy), lienzo = useRef(null), ef = useRef(null), el = useRef(null), sitio = useRef(null), [grito, ponG] = useState(null);
  // Lo ganado se guarda solo. `t` sube con el nivel, así que un aparato atrasado no puede bajarlo.
  const nuevas = JSON.stringify(semanasNuevas(R, hoy));
  useEffect(() => { const o = Object.entries(JSON.parse(nuevas)).map(([k, v]) => [k, { v, t: 1 }]); if (o.length) siembra(Object.fromEntries(o)); }, [nuevas]);
  useEffect(() => { if (N.sube) siembra({ "nivel/alto": { v: { n: N.n, f: hoy }, t: 1 + N.n } }); }, [N.sube, N.n]);
  const hecho = Object.keys(comidos(R, hoy)).length + [...sesiones(R), ...cintas(R)].filter((x) => x.fecha === hoy).length, golpes = series(vivo ? val(R, "vivo") : null);
  sitio.current = { rango: vivo ? [0.09, 0.09] : [0.1, 0.9], quieto: vivo || como === "cansado" }; // entrenando, solo en la esquina libre

  const antes = useRef({ hecho, golpes, n: N.n, hoy });
  useEffect(() => {
    const A = antes.current; antes.current = { hecho, golpes, n: N.n, hoy };
    if (N.n > A.n) { ponG(N.n); el.current?.hecho(); } else if (A.hoy === hoy && (hecho > A.hecho || golpes > A.golpes)) el.current?.hecho();
  }, [hecho, golpes, N.n, hoy]);
  useEffect(() => {
    if (g.fuera) return; let on = true;
    Promise.all([import("./cuerpo.js"), import("./hoja.webp")]).then(async ([m, h]) => { const hojas = await m.carga(h.default); if (on && lienzo.current) el.current = m.crea(lienzo.current, ef.current, hojas, { rango: () => sitio.current.rango, quieto: () => sitio.current.quieto, vivo: () => vivo }); }).catch((e) => console.error(e));
    return () => { on = false; el.current?.fin(); el.current = null; };
  }, [!g.fuera, vivo]); // si se apaga y se enciende, o se entra al entreno, empieza de nuevo en su sitio
  useEffect(() => { if (grito === null) return; const t = setTimeout(() => ponG(null), 4200); return () => clearTimeout(t); }, [grito]);
  if (g.fuera) return null;
  return <><canvas ref={lienzo} className={"guerrero" + (donde && " en-" + donde)} aria-hidden="true" /><canvas ref={ef} className="guerrero-ki" aria-hidden="true" />
    {grito !== null && <p className="sube-nivel" role="status"><small>{g.nombre || "Tu guerrero"} ya es</small>{["Novato", "Aprendiz", "Guerrero", "Maestro", "Leyenda"][grito]}</p>}
    {!g.nombre && !local.sinNombre && !donde && <Nombre R={R} cerrar={() => ponLocal({ sinNombre: true })} />}</>;
}
