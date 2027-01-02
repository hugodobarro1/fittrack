// El guerrero que pasea por abajo en todas las pantallas. No se puede tocar ni tapa ningún botón: solo se mira.
// Llega después que la app y, si algo le falla, desaparece él solo.
import { useEffect, useRef, useState } from "react";
import { animo, nivel, rato, semanasNuevas } from "../lib/niveles.js";
import { cintas, comidos, sesiones } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { DEMO, ponLocal, siembra, useLocal } from "../lib/store.js";
import { Nombre } from "./Ficha.jsx";
import "./guerrero.css";

const series = (v) => (v?.ejercicios || []).reduce((a, e) => a + e.series.filter((s) => s.ok).length, 0);

export default function Guerrero({ R, hoy, donde = "", solo }) {
  const vivo = donde === "vivo", local = useLocal(), g = val(R, "cfg/guerrero", {}), N = nivel(R), como = animo(R, hoy), lienzo = useRef(null), ef = useRef(null), el = useRef(null), puesta = useRef(null), sitio = useRef(null), [grito, ponG] = useState(null), [saluda, ponS] = useState(false);
  // Lo ganado se guarda solo. `t` sube con el nivel, así que un aparato atrasado no puede bajarlo.
  const nuevas = JSON.stringify(semanasNuevas(R, hoy));
  useEffect(() => { const o = Object.entries(JSON.parse(nuevas)).map(([k, v]) => [k, { v, t: 1 }]); if (o.length) siembra(Object.fromEntries(o)); }, [nuevas]);
  useEffect(() => { if (N.sube) siembra({ "nivel/alto": { v: { n: N.n, f: hoy }, t: 1 + N.n } }); }, [N.sube, N.n]);
  const hecho = Object.keys(comidos(R, hoy)).length + [...sesiones(R), ...cintas(R)].filter((x) => x.fecha === hoy).length, golpes = series(vivo ? val(R, "vivo") : null);
  sitio.current = { vivo, rango: vivo ? [0.09, 0.09] : [0.1, 0.9], quieto: vivo || como === "cansado", dia: { lleno: "completo", cansado: "fallado" }[como] || "", rato: () => (vivo || como === "cansado" ? [] : rato(R, hoy, new Date())) }; // entrenando, solo en la esquina libre

  // Lo que pasa en el entreno: empezar, seguir tras el descanso, pasar de asalto o de ejercicio y terminar
  const v = val(R, "vivo"), e = JSON.stringify([!!(v || val(R, "corriendo")), !!v?.descanso, v?.asalto?.i || 0, v?.ej || 0, !!v?.cal, series(v)]);
  const antes = useRef({ hecho, golpes, n: N.n, hoy, e });
  useEffect(() => {
    const A = antes.current; antes.current = { hecho, golpes, n: N.n, hoy, e }; const [en, des, as, ej, cal, se] = JSON.parse(e), [en0, des0, as0, ej0, cal0, se0] = JSON.parse(A.e);
    if (N.n > A.n) { ponG(N.n); el.current?.hecho(); } else if (A.hoy === hoy && (hecho > A.hecho || golpes > A.golpes)) el.current?.hecho(en0 && !en ? "fin" : undefined);
    else if (en && !en0) el.current?.hecho("empieza"); else if (en && se === se0) { if (des0 && !des && ej === ej0) el.current?.hecho("sigue"); else if (ej !== ej0 || as !== as0 || (cal && !cal0)) el.current?.hecho("paso"); }
  }, [hecho, golpes, N.n, hoy, e]);
  useEffect(() => { el.current?.cambia(); }, [vivo]);
  // La figura de su nivel. Al subir, la nueva se prepara aparte y entra cuando ha acabado el golpe, sin dejar el hueco vacío.
  useEffect(() => {
    if (g.fuera) return; let on = true;
    Promise.all([import("./cuerpo.js"), import("./figuras.js")]).then(async ([m, f]) => {
      const n = f.figura(N.n); if (el.current && puesta.current === n) return; const F = await f.trae(n); while (on && el.current?.ocupado()) await new Promise((r) => setTimeout(r, 200)); if (!on || !lienzo.current) return;
      el.current?.fin(); puesta.current = n; el.current = m.crea(lienzo.current, ef.current, F, { rango: () => sitio.current.rango, quieto: () => sitio.current.quieto, vivo: () => sitio.current.vivo, dia: () => sitio.current.dia, rato: () => sitio.current.rato().filter((k) => f.hace(n, k)), trae: (k) => f.rato(n, k) });
    }).catch((e) => console.error(e));
    return () => { on = false; };
  }, [!g.fuera, N.n]);
  useEffect(() => () => { el.current?.fin(true); el.current = null; }, [!g.fuera]);
  useEffect(() => { if (grito === null) return; const t = setTimeout(() => ponG(null), 4200); return () => clearTimeout(t); }, [grito]);
  // «Este eres tú» sale solo en Hoy y sin otra hoja abierta, nunca encima de la puesta en marcha
  const falta = !g.fuera && !g.nombre && (DEMO || (local.casa && local.sync === "ok")) && !local.sinNombre && !donde && !!solo;
  useEffect(() => { if (!falta) return ponS(false); const t = setInterval(() => { if (!document.querySelector(".velo")) { ponS(true); clearInterval(t); } }, 1200); return () => clearInterval(t); }, [falta]);
  if (g.fuera) return null;
  return <><canvas ref={lienzo} className={"guerrero" + (donde && " en-" + donde)} aria-hidden="true" /><canvas ref={ef} className="guerrero-ki" aria-hidden="true" />
    {grito !== null && <p className="sube-nivel" role="status"><small>{g.nombre || "Tu guerrero"} ya es</small>{["Novato", "Aprendiz", "Guerrero", "Maestro", "Leyenda"][grito]}</p>}
    {falta && saluda && <Nombre R={R} cerrar={() => ponLocal({ sinNombre: true })} />}</>;
}
