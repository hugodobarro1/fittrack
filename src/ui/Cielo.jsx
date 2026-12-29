import { Check } from "lucide-react";
import { aMin, minDe } from "../lib/fecha.js";
import { horario } from "../lib/motor.js";
import { Icono } from "./comun.jsx";
import { ALIMENTOS } from "../data/alimentos.js";

export const fase = (d) => { const h = d.getHours() + d.getMinutes() / 60; return h < 6.5 ? "noche" : h < 9 ? "alba" : h < 17 ? "dia" : h < 19.5 ? "ocaso" : "noche"; };

// Tu día como un arco: el sol eres tú, ahora. Lo de la izquierda ya ha pasado.
export default function Cielo({ R, items, d, ancho = 400, alto = 190, alTocar }) {
  const h = horario(R), a = aMin(h.despertar) - 20, b = Math.max(aMin(h.dormir), a + 600);
  const T = (m) => Math.max(0, Math.min(1, (m - a) / (b - a)));
  const P = (t) => [26 + t * (ancho - 52), alto - 40 - Math.sin(Math.PI * t) * (alto - 92)];
  const noche = ["noche"].includes(fase(d));
  let ult = -99;
  const nodos = items.filter((i) => i.hora && ["comida", "entreno", "evento", "google", "cocinar"].includes(i.tipo)).map((i) => {
    let t = T(aMin(i.hora));
    if ((t - ult) * (ancho - 52) < 31) t = ult + 31 / (ancho - 52);
    ult = t;
    return { ...i, xy: P(Math.min(1, t)) };
  });
  const [sx, sy] = P(T(minDe(d)));
  const arco = Array.from({ length: 41 }, (_, i) => P(i / 40).map((n) => n.toFixed(1)).join(" ")).join("L");
  const color = (i) => { if (i.tipo !== "comida") return "var(--nodo)"; const k = Object.entries(i.rac.todo).filter(([x]) => !["leche", "aceite", "lechuga", "cebolla"].includes(x)).sort((p, q) => q[1] - p[1])[0]; return k ? ALIMENTOS[k[0]].color : "#ddd"; };
  return (
    <svg className="arco" viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={`Tu día: ${nodos.filter((n) => n.hecho).length} de ${nodos.length} hechas`}>
      <path d={`M0 ${alto - 30}C${ancho * 0.2} ${alto - 62} ${ancho * 0.35} ${alto - 22} ${ancho * 0.55} ${alto - 40}S${ancho * 0.85} ${alto - 58} ${ancho} ${alto - 34}V${alto}H0z`} fill="var(--monte1)" />
      <path d={`M0 ${alto - 12}C${ancho * 0.25} ${alto - 34} ${ancho * 0.5} ${alto - 4} ${ancho * 0.72} ${alto - 20}S${ancho * 0.94} ${alto - 26} ${ancho} ${alto - 16}V${alto}H0z`} fill="var(--monte2)" />
      <path d={"M" + arco} fill="none" stroke="var(--traza)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
      <circle cx={sx} cy={sy} r="30" fill="var(--sol)" opacity=".22" />
      <circle cx={sx} cy={sy} r="21" fill="var(--sol)" />
      {noche && <circle cx={sx + 8} cy={sy - 6} r="17" fill="var(--cielo1)" />}
      {nodos.map((n) => (
        <g key={n.k} transform={`translate(${n.xy[0]} ${n.xy[1]})`} onClick={alTocar && (() => alTocar(n))} style={alTocar && { cursor: "pointer" }}>
          <title>{`${n.hora} ${n.n}`}</title>
          <circle r="14" fill={n.hecho ? "var(--hecho)" : "#fff"} stroke={n.hecho ? "#fff" : color(n)} strokeWidth={n.hecho ? 2 : 3.5} />
          {n.hecho ? <Check x={-8} y={-8} size={16} strokeWidth={3.5} color="#fff" /> : <Icono de={n.tipo === "google" ? "evento" : n.tipo} x={-7.5} y={-7.5} size={15} color="#1d2530" />}
        </g>
      ))}
    </svg>
  );
}
