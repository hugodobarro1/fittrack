// El guerrero: 144 fotogramas por nivel en una hoja (g0..g4.png) y, en sitios.json, dónde está cada uno: [x, y, ancho, alto, dx, dy].
// Se dibuja con scripts de /mnt/project-files/app/personaje/final4. El pie cae en el punto (292, 576) del fotograma entero.
import SITIOS from "./sitios.json";
export const HOJAS = [() => import("./g0.png"), () => import("./g1.png"), () => import("./g2.png"), () => import("./g3.png"), () => import("./g4.png")];
const N = { quieto: 8, guardia: 8, anda: 10, corre: 8, pega: 20, corte: 20, carga: 6, gana: 10, cansado: 12, giro: 18, rafaga: 24 };
export const MS = { quieto: 1200, guardia: 620, anda: 760, corre: 420, pega: 1150, corte: 1250, carga: 280, gana: 900, cansado: 2600, giro: 950, rafaga: 1350 };
const INI = {}; let ac = 0; for (const k in N) { INI[k] = ac; ac += N[k]; }
export const PIE = [292, 576], ALTO = 306; // alto: de los pies a la coronilla, más o menos
// Pinta la pose con los pies en (x, y). z: píxeles de pantalla por píxel de dibujo; mira: 1 a la derecha, -1 a la izquierda.
export function pinta(c, hoja, n, pose, t, x, y, z, mira = 1) {
  const f = Math.floor((((t % 1) + 1) % 1) * N[pose]), [X, Y, w, h, dx, dy] = SITIOS[n][INI[pose] + f];
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(mira, 1); c.drawImage(hoja, X, Y, w, h, (dx - PIE[0]) * z, (dy - PIE[1]) * z, w * z, h * z); c.restore();
}
// El aura: doce fotogramas de llamas, pintados una sola vez en su propio lienzo y pasados a píxel duro.
const hechas = {}, L = 224, A = 280;
export function aura(cs) {
  const k0 = cs.join(); if (hechas[k0]) return hechas[k0];
  const c = document.createElement("canvas"); c.width = L * 12; c.height = A; const X = c.getContext("2d");
  for (let f = 0; f < 12; f++) [cs[2], cs[1], cs[0], "#000"].forEach((col, l) => {
    const o = document.createElement("canvas"); o.width = L; o.height = A; const x = o.getContext("2d", { willReadFrequently: true }), t = f / 12, z = [0, 3, 6, 9.5][l];
    const C = (s, u) => { u = Math.max(0, Math.min(1, u)); if (u < 0.6) { const q = u / 0.6; return [s * (28 - z + 5 * Math.sin(q * 2.6 + 0.3) - 9 * q), -q * 66]; } const g = ((u - 0.6) / 0.4) * 1.571; return [s * (21.5 - z) * Math.cos(g), -66 - (24 - z) * Math.sin(g)]; };
    x.scale(2, 2); x.translate(56, 136); x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 40; i++) x.lineTo(...C(-1, i / 40)); for (let i = 40; i >= 0; i--) x.lineTo(...C(1, i / 40)); x.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = ((i + (s > 0 ? 0.5 : 0) + t * 3) / 6) % 1, k = i % 3, H = (23 + k * 5 + 4 * Math.sin((t + k / 3) * 6.283)) * Math.min(1, 0.4 + u * 4) * Math.min(1, 0.62 + (1 - u) * 2) - z * 1.5; if (H < 4) continue; const a = C(s, u - 0.1), b = C(s, u + 0.075), c0 = C(s, u), out = s * (13 - u * u * 11) * (1 - z * 0.07);
      x.beginPath(); x.moveTo(a[0] * 0.8, a[1] * 0.97); x.lineTo(...a); x.quadraticCurveTo(c0[0] + out * 1.45, c0[1] - H * 0.05, c0[0] + out * 0.8, c0[1] - H); x.quadraticCurveTo(c0[0] + out * 0.35, c0[1] - H * 0.35, b[0] * 0.97, b[1]); x.lineTo(b[0] * 0.75, b[1] * 0.97); x.fill(); }
    const d = x.getImageData(0, 0, L, A), D = d.data, tinta = (v, al) => { const r = parseInt(v.slice(1), 16); for (let q = 0; q < D.length; q += 4) { const on = D[q + 3] > 127, p = q / 4; D[q] = r >> 16; D[q + 1] = (r >> 8) & 255; D[q + 2] = r & 255; D[q + 3] = on ? al(p % L, (p / L) | 0) : 0; } x.putImageData(d, 0, 0); };
    if (l < 3) { tinta(col, (a, b) => (l === 2 && (a + b) % 2 ? 0 : 255)); X.drawImage(o, f * L, 0); } else { tinta(cs[2], () => 255); X.globalCompositeOperation = "destination-out"; X.drawImage(o, f * L, 0); X.globalCompositeOperation = "source-over"; tinta(cs[2], () => 46); X.drawImage(o, f * L, 0); }
  });
  return (hechas[k0] = c);
}
export const AZUL = ["#ffffff", "#8fd0ff", "#2f7bf0"], ORO = ["#ffffff", "#fff08a", "#ffb81c"];
// u: unidades del cuerpo por píxel de pantalla (4 píxeles de dibujo por unidad de aura)
export function pintaAura(c, cs, t, x, y, u, k = 1) { const h = 140 * k * u; if (h < 4) return; const w = 112 * (0.7 + 0.3 * k) * u; c.drawImage(aura(cs), (Math.floor(t / 75) % 12) * L, 0, L, A, x - w / 2, y + 5 * u - h, w, h); }
