// Su nombre, su nivel y lo que falta para el siguiente
import { useEffect, useRef, useState } from "react";
import { Hoja } from "../ui/comun.jsx";
import { NIVELES, nivel, semana } from "../lib/niveles.js";
import { iso, lunes } from "../lib/fecha.js";
import { val } from "../lib/registros.js";
import { escribe } from "../lib/store.js";
import { HOJAS, MS, pinta } from "./dibujo.js";

const guarda = (R, x) => escribe({ "cfg/guerrero": { ...val(R, "cfg/guerrero", {}), ...x } });
function Retrato({ n, pose = "guardia" }) {
  const ref = useRef(null);
  useEffect(() => { let on = true, id; HOJAS[n]().then((m) => { const i = new Image(); i.src = m.default; return i.decode().then(() => i); }).then((i) => { const c = ref.current, x = c?.getContext("2d"), q = matchMedia("(prefers-reduced-motion:reduce)").matches; const f = (t) => { if (!on) return; x.clearRect(0, 0, c.width, c.height); pinta(x, i, n, pose, q ? 0 : t / MS[pose], 230, 420, 1); if (!q) id = requestAnimationFrame(f); }; if (on && x) f(0); }).catch(() => {}); return () => { on = false; cancelAnimationFrame(id); }; }, [n, pose]);
  return <canvas ref={ref} width="560" height="430" className="retrato" aria-hidden="true" />;
}

export function Nombre({ R, cerrar }) {
  const [t, pon] = useState(""), ok = t.trim().slice(0, 20), listo = () => { if (ok) guarda(R, { nombre: ok }); cerrar(); };
  return <Hoja titulo="Este eres tú" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!ok} onClick={listo}>Es su nombre</button>}>
    <Retrato n={nivel(R).n} /><p>Se hace fuerte contigo: con cada entreno y cada comida. ¿Cómo se llama?</p>
    <input id="nombre-guerrero" value={t} maxLength={20} onChange={(e) => pon(e.target.value)} onKeyDown={(e) => e.key === "Enter" && listo()} placeholder="Su nombre" aria-label="Nombre del guerrero" autoComplete="off" /></Hoja>;
}

export function Ficha({ R }) {
  const g = val(R, "cfg/guerrero", {}), N = nivel(R), s = N.sig, S = semana(R, lunes(iso(new Date()))), [t, pon] = useState(g.nombre || "");
  const Paso = ({ v, max, n }) => <div className="paso-nivel"><p><b>{Math.min(v, max)}</b> de {max} {n}</p><i><b style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></i></div>;
  return <><Retrato n={N.n} /><h3 className="rango">{N.nombre}</h3>
    {s ? <><p className="flojo">Para ser {s.n}:</p><Paso v={N.w} max={s.semanas} n="semanas cumplidas" />{s.dom && <><Paso v={N.d.sin} max={s.dom} n="dominadas seguidas" />{s.lastre && <p className="flojo chico">O 5 dominadas con {s.lastre} kg{N.d.lastre ? `. Llevas ${N.d.lastre} kg` : ""}.</p>}</>}
      {!S.neutra && <p className="flojo chico">Esta semana llevas {S.e} de {S.pideE} entrenos y {S.c} de {S.pideC} comidas. Una semana mala no quita nada.</p>}</> : <p>No hay nadie por encima.</p>}
    <label>Su nombre<input id="guerrero" value={t} maxLength={20} onChange={(e) => pon(e.target.value)} onBlur={() => t.trim() !== (g.nombre || "") && guarda(R, { nombre: t.trim() })} autoComplete="off" /></label>
    <div className="fila"><span><b>Que pasee por la app</b><small>Si lo apagas, sigue subiendo de nivel igual</small></span><button type="button" role="switch" aria-checked={!g.fuera} aria-label="Que pasee por la app" className="inter" onClick={() => guarda(R, { fuera: !g.fuera })} /></div>
    <details className="niveles"><summary>Todos los niveles</summary><ol>{NIVELES.map((x, i) => <li key={x.n} className={i === N.n ? "va" : ""}><b>{x.n}</b><span>{x.semanas ? `${x.semanas} semanas${x.dom ? ` y ${x.dom} dominadas${x.lastre ? `, o 5 con ${x.lastre} kg` : ""}` : ""}` : "Donde empiezas"}</span></li>)}</ol></details></>;
}
