import { useId } from "react";
import { aMin, minDe } from "../lib/fecha.js";
import { acostarse, horario } from "../lib/motor.js";
import { D, cual } from "../lib/dibujos.js";
import { Icono } from "./comun.jsx";

const AN = 390, AL = 268, SUELO = 226, TECHO = 74, R0 = 9, LADO = 40;

// El día es una escalera: cada comida, un peldaño tan alto como sus kcal, con el plato encima.
// Lo que ya has subido va en negro y rayado; lo que queda, en línea fina.
export default function Dia({ R, items, d, meta, extra = 0, alTocar }) {
  const id = useId().replace(/:/g, ""), h = horario(R), a = aMin(h.despertar) - 75, b = Math.max(Math.min(1440, acostarse(h) + 15), a + 600), ya = Math.max(a + 5, Math.min(b, minDe(d)));
  const X = (m) => ((m - a) / (b - a)) * AN;
  const com = items.filter((i) => i.tipo === "comida" && i.hora).map((i) => { const m = aMin(i.hora); return { i, m, k: i.rac.m.kcal, est: i.hecho ? "ok" : m < ya - 180 ? "pasa" : "" }; });
  const pasos = [...com.filter((c) => c.est !== "pasa").map((c) => ({ ...c, m: c.est === "ok" ? Math.min(c.m, ya - 40) : Math.max(c.m, ya + 25) })), ...(extra ? [{ m: ya - 25, k: extra, est: "ok" }] : [])].sort((p, q) => p.m - q.m);
  const max = Math.max(meta, pasos.reduce((s, p) => s + p.k, 0)) || 1;
  // Los números de la izquierda no se pisan: si un plato caería sobre ellos, el suelo baja y la escalera sube menos.
  let baja = 0, alto = SUELO - TECHO, ac = 0, fx = 0; const bajo = [];
  for (const p of pasos) { const px = Math.min(AN - LADO - 6, Math.max(X(p.m) - LADO / 2, fx + 4)); ac += p.k; fx = px + LADO; if (px + 7 < 188) bajo.push([ac / max, p.i ? 62 : 88]); }
  for (const [q, l] of bajo) baja = Math.max(baja, Math.min(28, q * alto - l));
  for (const [q, l] of bajo) alto = Math.min(alto, (l + baja) / q);
  const suelo = SUELO + baja;
  // La línea, peldaño a peldaño, con las esquinas redondeadas.
  let k = 0, y = suelo, hecho = `M0 ${suelo}`, queda = "", yYa = suelo, x = 0;
  const xs = [];
  for (const p of pasos) {
    const n = suelo - ((k + p.k) / max) * alto, px = Math.min(AN - LADO - 6, Math.max(X(p.m) - LADO / 2, x + 4)), r = Math.min(R0, (y - n) / 2), t = `H${px - r}Q${px} ${y} ${px} ${y - r}V${n + r}Q${px} ${n} ${px + r} ${n}`;
    if (p.est === "ok") { hecho += t; yYa = n; } else { if (!queda) queda = `M${X(ya)} ${y}`; queda += t; }
    k += p.k; y = n; x = px + LADO; p.x = px + 7; p.y = n; xs.push(p);
  }
  const xYa = Math.max(Math.min(X(ya), AN - 20), ...xs.filter((p) => p.est === "ok").map((p) => p.x + 8));
  hecho += `H${xYa}`; queda = queda ? queda.replace(/^M\S+/, `M${xYa}`) + `H${AN}` : `M${xYa} ${y}H${AN}`;
  const otros = [];
  for (const i of items.filter((i) => i.hora && ["entreno", "evento", "google", "cocinar"].includes(i.tipo))) { let q = X(aMin(i.hora)); const u = otros.at(-1); if (u && q - u.x < 26) q = u.x + 26; otros.push({ ...i, x: Math.min(AN - 14, q) }); }
  const yTope = suelo - (meta / max) * alto, toca = (i) => () => i && alTocar?.(i);
  return (
    <svg className="dia" viewBox={`0 0 ${AN} ${AL + baja}`} role="img" aria-label={`Tu día: ${com.filter((c) => c.est === "ok").length} de ${com.length} comidas hechas`}>
      <defs><pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(48)"><path d="M0 0V5" className="raya" /></pattern></defs>
      <path className="tope" d={`M${AN * 0.52} ${yTope}H${AN - 20}`} />
      <path className="relleno" d={`${hecho}V${suelo}H0Z`} style={{ fill: `url(#${id})` }} />
      <path className="prev" d={queda} />
      <path className="eje" d={`M0 ${suelo}H${AN}`} />
      <path className="real" pathLength="1" d={hecho} />
      {xs.filter((p) => p.i).map(({ i, x, y, est }) => (
        <g key={i.k} className={"plato " + est} style={{ "--x": x / AN }} transform={`translate(${x} ${y - 34})`} onClick={toca(i)}><title>{`${i.hora} ${i.n}`}</title><rect x="-6" y="-8" width="48" height="48" className="dedo" /><svg className="salta" width="34" height="34" viewBox="0 0 64 64">{est === "ok" && <path className="base" d={D[cual(i.rac.r)]} />}<path d={D[cual(i.rac.r)]} /></svg></g>))}
      <path className="hilo" d={`M${xYa} ${yYa}V${suelo + 10}`} /><circle className="onda" cx={xYa} cy={yYa} r="4" /><circle className="aqui" cx={xYa} cy={yYa} r="4" />
      {otros.map((i) => <g key={i.k} className={"hito" + (i.hecho ? " ok" : "")} transform={`translate(${i.x} ${suelo + 23})`} onClick={toca(i)}><title>{`${i.hora} ${i.n}`}</title><circle r="16" className="dedo" /><Icono de={i.tipo} x={-8} y={-8} size={16} strokeWidth={1.4} /></g>)}
      {[8, 12, 16, 20].filter((t) => t * 60 > a && t * 60 < b && !otros.some((o) => Math.abs(o.x - X(t * 60)) < 22) && Math.abs(X(t * 60) - xYa) > 14).map((t) => <text key={t} x={X(t * 60)} y={suelo + 27} textAnchor="middle">{t}</text>)}
    </svg>
  );
}
