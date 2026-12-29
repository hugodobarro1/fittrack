import { useId } from "react";
import { aMin, minDe } from "../lib/fecha.js";
import { horario } from "../lib/motor.js";
import { Icono } from "./comun.jsx";

const AN = 360, AL = 186, IZ = 14, DE = 14, SUELO = 148, TECHO = 22;
const S = (x) => 1 / (1 + Math.exp(-x * 5)); // cada comida es un escalón suave

// El día en un trazo. Hacia la derecha, las horas; hacia arriba, las kcal.
// Línea fina: lo previsto. Línea gruesa: lo que llevas de verdad.
export default function Dia({ R, items, d, meta, extra = 0, alTocar }) {
  const id = useId(), h = horario(R), a = aMin(h.despertar) - 30, b = Math.max(aMin(h.dormir), a + 600), ya = Math.max(a + 5, Math.min(b, minDe(d)));
  const com = items.filter((i) => i.tipo === "comida" && i.hora), plan = com.reduce((s, i) => s + i.rac.m.kcal, 0), max = Math.max(meta, plan, com.filter((i) => i.hecho).reduce((s, i) => s + i.rac.m.kcal, extra)) || 1;
  const X = (m) => IZ + ((m - a) / (b - a)) * (AN - IZ - DE), Y = (k) => SUELO - (k / max) * (SUELO - TECHO);
  const sube = (l, m) => l.reduce((s, [t, k]) => s + k * S((m - t) / 30), 0);
  const prev = com.map((i) => [aMin(i.hora), i.rac.m.kcal]), real = [...com.filter((i) => i.hecho).map((i) => [Math.min(aMin(i.hora), ya - 45), i.rac.m.kcal]), ...(extra ? [[ya - 45, extra]] : [])];
  const linea = (l, fin) => "M" + Array.from({ length: 90 }, (_, i) => { const m = a + ((fin - a) * i) / 89; return X(m).toFixed(1) + " " + Y(sube(l, m)).toFixed(1); }).join("L");
  const dReal = linea(real, ya), otros = [];
  for (const i of items.filter((i) => i.hora && ["entreno", "evento", "google", "cocinar"].includes(i.tipo))) {
    let x = X(aMin(i.hora)); const u = otros.at(-1);
    if (u && x - u.x < 24) x = u.x + 24;
    otros.push({ ...i, x });
  }
  return (
    <svg className="dia" viewBox={`0 0 ${AN} ${AL}`} role="img" aria-label={`Tu día: ${com.filter((i) => i.hecho).length} de ${com.length} comidas hechas`}>
      <path className="rot" d={`M${X(ya)} ${TECHO - 10}V${SUELO}`} />
      <path className="tope" d={`M${IZ} ${Y(meta)}H${AN - DE}`} /><text x={IZ} y={Y(meta) - 6}>{Math.round(meta).toLocaleString("es-ES")}</text>
      <path className="prev" d={linea(prev, b)} />
      <path className="real" pathLength="1" d={dReal} style={{ d: `path("${dReal}")` }} />
      <path className="eje" d={`M${IZ} ${SUELO}H${AN - DE}`} />
      {com.map((i) => { const m = aMin(i.hora), x = X(m), y = Y(sube(prev, m)); return (
        <g key={i.k} className={"nudo" + (i.hecho ? " ok" : m < ya - 90 ? " pasa" : "")} transform={`translate(${x} ${y})`} onClick={() => alTocar?.(i)}><title>{`${i.hora} ${i.n}`}</title><circle r="20" className="dedo" /><circle r="8" />{i.hecho && <path d="M-3.6.2-1 3 4-2.8" />}</g>); })}
      {otros.map((i) => <g key={i.k} className={"hito" + (i.hecho ? " ok" : "")} transform={`translate(${i.x} ${SUELO + 17})`} onClick={() => alTocar?.(i)}><title>{`${i.hora} ${i.n}`}</title><circle r="16" className="dedo" /><Icono de={i.tipo} x={-8} y={-8} size={16} strokeWidth={1.8} /></g>)}
      {[8, 12, 16, 20].filter((x) => x * 60 > a && x * 60 < b && !otros.some((o) => Math.abs(o.x - X(x * 60)) < 20)).map((x) => <text key={x} x={X(x * 60)} y={SUELO + 22} textAnchor="middle">{x}</text>)}
      <circle className="aqui" cx={X(ya)} cy={Y(sube(real, ya))} r="5" id={id} />
    </svg>
  );
}
