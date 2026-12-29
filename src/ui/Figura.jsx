import { useEffect, useMemo, useRef } from "react";
import { FIGURAS, PASEO, TROTE } from "../data/figuras.js";

const TRONCO = 46, BRAZO = 26, ANTE = 26, MUSLO = 39, PIERNA = 39, rad = Math.PI / 180;
const va = ([x, y], g, l) => [x + Math.cos(g * rad) * l, y - Math.sin(g * rad) * l];
// Dónde queda el codo o la rodilla: dos huesos de largo fijo entre dos puntos.
function dobla(a, b, l1, l2, lado) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const max = l1 + l2 - 0.01;
  if (d > max) { b = [a[0] + (dx / d) * max, a[1] + (dy / d) * max]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = max; }
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * lado;
  return [[a[0] + (dx * k) / d + (dy * h) / d, a[1] + (dy * k) / d - (dx * h) / d], b];
}
const mezcla = (a, z, t) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((n, i) => n + (z[k][i] - n) * t) : a[k] + (z[k] - a[k]) * t; return o; };
const L = (...p) => "M" + p.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
const espejo = (p) => [200 - p[0], p[1]];

// De la postura a los trazos.
function traza(F, P) {
  const fr = F.frente, c = P.c, h = fr && F.tumbado ? [100, c[1] - 14] : va(c, P.t, TRONCO), o = {};
  const hm = fr ? [h[0] + 13, h[1]] : h, cm = fr ? [c[0] + 8, c[1]] : c;
  const brazo = (m, b, lado) => { if (b) { const k = va(hm, b[0], BRAZO); return [hm, k, va(k, b[1], ANTE)]; } return [hm, ...dobla(hm, m, BRAZO, ANTE, lado)]; };
  const pierna = (p, lado) => [cm, ...dobla(cm, p, MUSLO, F.corta || PIERNA, lado)];
  const B = brazo(P.m, P.b, F.codo), G = pierna(P.p, F.rodilla);
  o.brazo = L(B[0], B[1]); o.ante = L(B[1], B[2]); o.muslo = L(G[0], G[1]); o.pierna = L(G[1], G[2]);
  const B2 = fr ? B.map(espejo) : P.m2 || P.b2 ? brazo(P.m2, P.b2, F.codo2 || F.codo) : null, G2 = fr ? G.map(espejo) : P.p2 ? pierna(P.p2, F.rodilla) : null;
  o.brazo2 = B2 ? L(...B2) : ""; o.pierna2 = G2 ? L(...G2) : "";
  // El pie: un trazo corto que dice hacia dónde mira.
  const pie = (g, s) => { const q = g[2]; return Math.abs(q[1] - 178) < 5 && !F.apoya ? L(q, [q[0] + 10 * s, q[1]]) : ""; };
  o.pie = pie(G, 1); o.pie2 = G2 ? pie(G2, fr ? -1 : 1) : "";
  o.torso = fr ? (F.tumbado ? L([87, h[1]], [113, h[1]]) : L([87, h[1]], [113, h[1]], cm, espejo(cm)) + "z") : L(c, h);
  o.cabeza = fr ? (F.tumbado ? [100, h[1] - 6] : [100, h[1] - 19]) : va(h, P.t + (F.apoya || Math.abs(P.t) < 40 ? 12 : 0), 19);
  o.mano = B[2]; o.mano2 = B2?.[2]; o.gluteo = c; o.pecho = fr ? L([90, h[1] + 6], [110, h[1] + 6]) : L(va(c, P.t, 30), h); o.hombro = L(hm, B[1]); 
  if (fr) o.brazoB = L(B2[0], B2[1]);
  return o;
}

const CLAVES = ["pierna2", "pie2", "brazo2", "torso", "muslo", "pierna", "pie", "brazo", "ante"];
function pinta(g, F, P) {
  const o = traza(F, P), q = (s) => g.querySelector("." + s);
  for (const k of CLAVES) q(k)?.setAttribute("d", o[k]);
  q("cabeza").setAttribute("cx", o.cabeza[0]); q("cabeza").setAttribute("cy", o.cabeza[1]);
  g.querySelectorAll("[data-m]").forEach((x) => { const k = x.dataset.m; x.setAttribute("d", k === "gluteo" ? L(o.gluteo, [o.gluteo[0] + 0.1, o.gluteo[1]]) : o[k]); });
  for (const [k, m] of [["pesa", o.mano], ["pesa2", o.mano2]]) if (m) q(k)?.setAttribute("transform", `translate(${m[0].toFixed(1)} ${m[1].toFixed(1)})`);
}
function Pesa({ de }) {
  if (de === "barra") return <><circle r="17" className="lleno" /><circle r="3" /></>;
  if (de === "mancuerna") return <path d="M-12 0H12M-12-7V7M12-7V7" className="gordo" />;
  if (de === "copa") return <path d="M0-12V12M-8-12H8M-8 12H8" className="gordo" />;
  return <><circle r="8" className="lleno" /><circle r="2" /></>;
}
function Cuerpo({ F, claro }) {
  return <>
    {!claro && F.marca?.flatMap((m) => (F.frente && ["brazo", "hombro"].includes(m) ? [m, "brazoB"] : [m])).filter((m, i, l) => l.indexOf(m) === i).map((m) => <path key={m} data-m={m} className="marca" />)}
    <path className={"pierna2" + (F.frente ? "" : " lejos")} /><path className={"pie2" + (F.frente ? "" : " lejos")} /><path className={"brazo2" + (F.frente ? "" : " lejos")} />
    <path className="torso" /><path className="muslo" /><path className="pierna" /><path className="pie" />
    <circle className="cabeza" r="11" />
    <path className="brazo" /><path className="ante" />
    {F.pesa && <g className="pesa"><Pesa de={F.pesa} /></g>}{F.pesa && F.frente && <g className="pesa2"><Pesa de={F.pesa} /></g>}
  </>;
}
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const quieto = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

// `viva`: se mueve. Si no, el final del gesto en negro y el principio en gris.
export default function Figura({ n, viva, size, ritmo }) {
  const F = useMemo(() => (n === "Trote" || n === "Andar" ? { ciclo: n === "Trote" ? TROTE : PASEO, codo: -1, rodilla: 1, marca: ["muslo"] } : FIGURAS[n]), [n]);
  const g = useRef(null), s = useRef(null);
  useEffect(() => {
    if (!F) return;
    const a = F.ciclo?.[0] || F.a, z = F.ciclo?.[1] || F.z;
    if (s.current) pinta(s.current, F, a);
    pinta(g.current, F, viva ? a : z);
    if (!viva || quieto()) return;
    let id; const t0 = performance.now();
    const paso = (t) => {
      id = requestAnimationFrame(paso);
      if (F.ciclo) { const q = ((t - t0) / (ritmo || (n === "Trote" ? 170 : 290))) % 4, i = Math.floor(q); return pinta(g.current, F, mezcla(F.ciclo[i], F.ciclo[(i + 1) % 4], q - i)); }
      // Baja en 1,6 s, para, sube en 1 s, para.
      const q = ((t - t0) / 1000) % 3.6, k = q < 0.4 ? 0 : q < 2 ? suave((q - 0.4) / 1.6) : q < 2.4 ? 1 : q < 3.4 ? 1 - suave((q - 2.4) / 1) : 0;
      pinta(g.current, F, mezcla(F.a, F.z, k));
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [F, viva, ritmo]);
  if (!F) return <svg className="figura" viewBox="0 0 200 200" width={size} height={size} aria-hidden="true"><circle className="cabeza" cx="100" cy="62" r="11" /><path d="M100 81V128M100 128L88 180M100 128L112 180M100 88L78 120M100 88L122 120" /></svg>;
  const [bx, by, bl, bg = 0] = F.banco || [], fin = F.banco && va([bx, by], bg, bl);
  return (
    <svg className="figura" viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`Cómo se hace: ${n}`}>
      <path className="suelo" d="M14 183H186" />
      {F.banco && <path className="mueble" d={L([bx, by], fin) + (bg ? L([F.asiento[0], by], [F.asiento[0] + F.asiento[2], by]) + L([bx + 4, by], [bx + 4, 183]) + L(va([bx, by], bg, bl * 0.7), [va([bx, by], bg, bl * 0.7)[0], 183]) : L([bx + 9, by], [bx + 9, 183]) + L([bx + bl - 9, by], [bx + bl - 9, 183]))} />}
      {F.tumbado && <path className="mueble" d="M80 128H120M86 128V183M114 128V183" />}
      {F.techo && <path className="mueble" d={`M34 ${F.techo}H166`} />}
      {!viva && !F.apoya && <g className="antes" ref={s}><Cuerpo F={F} claro /></g>}
      <g ref={g}><Cuerpo F={F} /></g>
    </svg>
  );
}
