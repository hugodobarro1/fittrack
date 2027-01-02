import { useState } from "react";
import { deIso, difDias, MESES } from "../lib/fecha.js";

const W = 360, L = 6, D = 318, A = 10, PIE = 24; // ancho, izquierda, derecha del dibujo, aire arriba y sitio de las fechas
export const corta = (f) => `${deIso(f).getDate()} ${MESES[deIso(f).getMonth()].slice(0, 3)}`;
export const num = (x, d = 1) => x.toLocaleString("es-ES", { maximumFractionDigits: d, useGrouping: "always" });
// Dos o tres rayas en números redondos
function marcas(a, b, min = 0) { const r = (b - a) / 3, e = 10 ** Math.floor(Math.log10(r)), p = Math.max(min, [1, 2, 5, 10].map((k) => k * e).find((x) => x >= r)), o = []; for (let y = Math.ceil(a / p - 1e-9) * p; y <= b + 1e-9; y += p) o.push(Math.round(y * 100) / 100 || 0); return o; }

// Una medida en el tiempo, con cada punto en su fecha. Al pasar el dedo, arriba se lee ese punto.
//   pts: [{ f, y, va? }]   linea: la que se dibuja si no es la que une los puntos   fina: otra medida en la misma unidad   barras: por semanas, desde cero
export default function Grafica({ pts, linea, fina, meta, u, alto = 168, barras, dice, d = 1 }) {
  const [i, pon] = useState(null), k = Math.min(i ?? pts.length - 1, pts.length - 1), s = pts[k];
  const ys = [...pts, ...(linea || []), ...(fina || [])].map((p) => p.y).concat(meta ?? []), m0 = barras ? 0 : Math.min(...ys), m1 = Math.max(...ys), aire = barras ? 0 : Math.max((m1 - m0) * 0.12, 0.3), a = m0 - aire, b = (m1 + aire) * (barras ? 1.04 : 1) || 1;
  const f0 = pts[0].f, dias = Math.max(1, difDias(f0, pts.at(-1).f)), paso = (D - L) / pts.length, ancho = Math.min(24, paso - 2);
  const X = (f, n) => (barras ? L + paso * (n + 0.5) : L + 4 + (difDias(f0, f) / dias) * (D - L - 10)), Y = (y) => A + (1 - (y - a) / (b - a)) * (alto - A - PIE);
  const raya = (l) => "M" + l.map((p, n) => `${X(p.f, n).toFixed(1)} ${Y(p.y).toFixed(1)}`).join("L");
  const toca = (e) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; let c = 0; pts.forEach((p, n) => { if (Math.abs(X(p.f, n) - x) < Math.abs(X(pts[c].f, c) - x)) c = n; }); pon(c); };
  const tecla = (e) => { const q = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (q) { e.preventDefault(); pon(Math.max(0, Math.min(pts.length - 1, k + q))); } };
  return <figure className="grafica"><figcaption aria-live="polite"><b>{barras && !s.y ? "Sin datos" : `${num(s.y, d)} ${u}`}</b><small>{dice ? dice(s) : corta(s.f)}</small></figcaption>
    <svg viewBox={`0 0 ${W} ${alto}`} role="group" tabIndex={0} aria-label={`De ${num(pts[0].y, d)} a ${num(pts.at(-1).y, d)} ${u}. Con las flechas se lee punto a punto`} onPointerDown={toca} onPointerMove={toca} onPointerLeave={(e) => e.pointerType === "mouse" && pon(null)} onKeyDown={tecla} onBlur={() => pon(null)}>
      {marcas(a, b, barras ? 1 : 0).map((y) => <g key={y}><path className="reja" d={`M${L} ${Y(y)}H${D}`} /><text x={D + 8} y={Y(y) + 4.5}>{num(y, 2)}</text></g>)}
      {barras && pts.map((p, n) => { const h = Y(0) - Y(p.y), q = Math.min(3, ancho / 2, h), x = X(p.f, n) - ancho / 2; return p.y > 0 && <path key={p.f} className={"barra" + (p.va ? " va" : "") + (i === n ? " esta" : "")} d={`M${x} ${Y(0)}v${-(h - q)}q0 ${-q} ${q} ${-q}h${ancho - 2 * q}q${q} 0 ${q} ${q}v${h - q}z`} />; })}
      {meta && <path className="meta" d={`M${L} ${Y(meta)}H${D}`} />}
      {i !== null && !barras && <path className="reja esta" d={`M${X(s.f)} ${A}V${alto - PIE}`} />}
      {!barras && <>{fina?.length > 1 && <path className="fina" d={raya(fina)} />}<path className="gorda" d={raya(linea?.length ? linea : pts)} />
        {linea?.length > 0 && pts.map((p) => <circle key={p.f} className="punto" cx={X(p.f)} cy={Y(p.y)} r={pts.length > 40 ? 2 : 3.2} />)}
        <circle className="ultimo" cx={X(s.f)} cy={Y(s.y)} r="5.5" /></>}
      <text x={L} y={alto - 3}>{corta(f0)}</text>{pts.length > 1 && <text x={D} y={alto - 3} textAnchor="end">{barras && pts.at(-1).va ? "esta semana" : corta(pts.at(-1).f)}</text>}
    </svg></figure>;
}
