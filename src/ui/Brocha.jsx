import { useEffect, useRef } from "react";
import { mancha, pinta, quieto, TONOS, trazos } from "../lib/brocha.js";

// Todo lo que rodea a los números del entreno, con la misma brocha: bandas, botones, aros, fondo y letras gastadas.
export const HUESO = ["#8d877e", "#d6cfc3", "#f3eee4", "#ffffff"], SOMBRA = ["#170a0b", "#260c0f", "#350f13", "#431318"], GRIS = ["#1b1b1b", "#262626", "#303030", "#3b3b3b"];
const COLOR = { rojo: TONOS, hueso: HUESO, sombra: SOMBRA, gris: GRIS };
const hechas = new Map();
// Los trazos cuestan: se guardan por tamaño, y como mucho unos cuantos.
function guarda(k, f) { let v = hechas.get(k); if (!v) { v = f(); hechas.set(k, v); if (hechas.size > 40) hechas.delete(hechas.keys().next().value); } return v; }
const escala = () => Math.min(2, devicePixelRatio || 1);
function lienzo(c) { const d = escala(), w = c.clientWidth, h = c.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); return { x, w, h }; }

// Una pasada de brocha de lado a lado de su caja. Entra pintándose.
export function Banda({ color = "rojo", semilla = 3, sube = 0.06, className = "" }) {
  const c = useRef(null);
  useEffect(() => {
    const k = c.current; let id, visto = false;
    const f = () => {
      cancelAnimationFrame(id); const { x, w, h } = lienzo(k); if (!w || !h) return;
      const e = h / 31, W = w / e, tr = guarda(`b${semilla}|${Math.round(W / 4)}|${sube}`, () => trazos("-", semilla, [[[1, 15.5 + W * sube * 0.12], [W * 0.35, 15], [W * 0.7, 16], [W - 9, 15.5 - W * sube * 0.12]]]));
      const t0 = performance.now(), ya = visto || quieto(); visto = true;
      const paso = () => { const p = ya ? 1 : Math.min(1, (performance.now() - t0) / 240); const z = p < 1 ? p ** 0.8 : 1.01; x.clearRect(0, 0, w, h); pinta(x, tr, 0, e * 0.9, e, [COLOR[color][0], COLOR[color][1], COLOR[color][1], COLOR[color][1]], 0, z); pinta(x, tr, 0, 0, e, COLOR[color], 0, z); if (p < 1) id = requestAnimationFrame(paso); };
      paso();
    };
    const o = new ResizeObserver(f); o.observe(k); return () => { o.disconnect(); cancelAnimationFrame(id); };
  }, [color, semilla]);
  return <canvas ref={c} className={"banda " + className} aria-hidden="true" />;
}
export const Bot = ({ children, className = "pri", color = className === "sec" ? "gris" : "rojo", semilla, ...x }) => <button type="button" className={className + " bot"} {...x}><Banda color={color} semilla={semilla} /><span>{children}</span></button>;
export const Tira = ({ children, className = "", ...x }) => <span className={"tira " + className} {...x}><Banda /><span>{children}</span></span>;

const giro = (a) => [150 + Math.cos(a) * 126, 150 + Math.sin(a) * 126];
const aro = (s) => guarda("aro" + s, () => trazos("o", s, [Array.from({ length: 30 }, (_, i) => giro(-1.62 + (i / 29) * 6.36))]));
export const calienta = () => (window.requestIdleCallback || setTimeout)(() => aro(5));
// El reloj del descanso: un círculo de una sola pincelada que se va gastando.
export function Aro({ parte, ya }) {
  const c = useRef(null), va = useRef({ p: parte });
  useEffect(() => {
    const { x, w } = lienzo(c.current), e = w / 300, V = va.current; let id;
    if (V.w !== w || V.ya !== ya) { const h = document.createElement("canvas"), d = escala(); h.width = h.height = Math.round(w * d); const y = h.getContext("2d"); y.setTransform(d, 0, 0, d, 0, 0); pinta(y, aro(5), 0, 0, e, ya ? TONOS : HUESO, 0, 1.01); Object.assign(V, { hoja: h, w, ya, dientes: Array.from({ length: 26 }, () => Math.random()) }); }
    const de = V.p, t0 = performance.now();
    const f = () => {
      const k = quieto() ? 1 : Math.min(1, (performance.now() - t0) / 250), p = de + (parte - de) * k; V.p = p;
      x.clearRect(0, 0, w, w); x.globalAlpha = 0.13; x.drawImage(V.hoja, 0, 0, w, w); x.globalAlpha = 1;
      if (p > 0.004) { x.save(); x.beginPath(); x.moveTo(w / 2, w / 2); x.lineTo(w / 2 + Math.cos(-1.75) * w, w / 2 + Math.sin(-1.75) * w); const fin = -1.75 + p * 6.5; if (p < 0.985) { for (let a = -1.75; a < fin - 0.12; a += 0.2) x.lineTo(w / 2 + Math.cos(a) * w, w / 2 + Math.sin(a) * w); V.dientes.forEach((q, i) => { const r = w * (0.52 - (i / 25) * 0.18), a = fin - q * 0.13; x.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); }); } else x.rect(0, 0, w, w); x.clip(); x.drawImage(V.hoja, 0, 0, w, w); x.restore(); }
      if (k < 1) id = requestAnimationFrame(f);
    };
    f(); return () => cancelAnimationFrame(id);
  }, [parte, ya]);
  return <canvas ref={c} className="enso" aria-hidden="true" />;
}
// Un botón redondo a pincel. Al elegirlo se llena de un manchazo.
export function Punto({ on, semilla = 1 }) {
  const c = useRef(null);
  useEffect(() => {
    const { x, w } = lienzo(c.current); x.clearRect(0, 0, w, w);
    if (on) { mancha(x, w / 2, w / 2, w * 0.42, TONOS[1]); x.beginPath(); x.fillStyle = TONOS[1]; x.arc(w / 2, w / 2, w * 0.33, 0, 7); x.fill(); }
    const e = w / 100, tr = guarda("p" + semilla, () => trazos("o", semilla, [Array.from({ length: 16 }, (_, i) => { const a = semilla * 1.3 + (i / 15) * 6.1; return [150 + Math.cos(a) * 118, 150 + Math.sin(a) * 118]; })]));
    if (!on) pinta(x, tr, 4, 4, e * 0.307, HUESO, 0, 1.01);
  }, [on, semilla]);
  return <canvas ref={c} className="punto" aria-hidden="true" />;
}
// El suelo del entreno: brochazos casi negros y salpicaduras secas. Se pinta una vez.
export function Fondo() {
  const c = useRef(null);
  useEffect(() => {
    const { x, w, h } = lienzo(c.current), e = w / 60;
    x.save(); x.translate(w / 2, h / 2); x.rotate(-0.5); x.translate(-w * 0.9, 0); const W = (w * 1.8) / e, tr = guarda("fondo" + Math.round(W), () => trazos("-", 11, [[[0, 0], [W * 0.5, -3], [W, 2]]]));
    [[-0.3, "#120d0d,#151010,#181112,#1b1213"], [0.22, "#110d0d,#141010,#171011,#1a1213"]].forEach(([y, t]) => pinta(x, tr, 0, h * y, e, t.split(","), 0, 1.01)); x.restore();
  }, []);
  return <><canvas ref={c} className="fondo-tinta" aria-hidden="true" /><svg className="oculto" aria-hidden="true"><filter id="solo-trazo" colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -.36 -.36 -.36 1.05 0" /></filter></svg></>;
}
// Letras gastadas: una máscara con rayas de brocha seca para los títulos.
export function gasta() {
  const de = document.documentElement; if (de.style.getPropertyValue("--seco")) return;
  const c = document.createElement("canvas"); c.width = 460; c.height = 150; const x = c.getContext("2d"); x.fillRect(0, 0, 460, 150); x.globalCompositeOperation = "destination-out"; x.lineCap = "round";
  for (let i = 0; i < 52; i++) { const X = Math.random() * 460, Y = Math.random() * 150, l = 14 + Math.random() ** 2 * 130; x.globalAlpha = 0.55 + Math.random() * 0.45; x.lineWidth = 0.6 + Math.random() ** 2 * 1.9; for (const o of [0, -460]) { x.beginPath(); x.moveTo(X + o, Y); x.lineTo(X + o + l, Y - l * 0.05); x.stroke(); } }
  de.style.setProperty("--seco", `url(${c.toDataURL()})`);
}
