import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CIFRAS, deCifra, llena, mancha, pinta, quieto, TONOS, trazos, vierte } from "../lib/brocha.js";

let audio;
// Un golpe grave por número y otro largo al final. Suena sin ficheros.
function golpe(fuerte, [hz, d, v0] = fuerte ? [220, 0.9, 0.9] : [170, 0.35, 0.9]) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(42, t + d);
    o.connect(v).connect(audio.destination); v.gain.setValueAtTime(v0, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d);
  } catch { /* sin sonido */ }
}
const vibra = (x) => navigator.vibrate?.(x), R = Math.random, aj = (x) => Math.max(0, Math.min(1, x));
const TITULO = 1000, NUM = 800, GRITO = 1250, PINTA = 0.3; // ms de cada paso, y qué parte del número se va en pintarlo

// La cuenta entera en un lienzo: cada cifra se pinta, golpea, mancha la pantalla y la parte en dos la siguiente. La banda del final lo limpia.
function monta(c, grito) {
  const d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, x = c.getContext("2d"), hoja = () => { const o = document.createElement("canvas"); o.width = W * d; o.height = H * d; const y = o.getContext("2d"); y.setTransform(d, 0, 0, d, 0, 0); return { o, y }; };
  c.width = W * d; c.height = H * d;
  let act = hoja(), ant = hoja(), gotas = [], tem = 0, fase = -1, pi = 0, dado = 0, g = 0, rot = 0, banda = null, claro = false;
  const sucia = hoja(), es = Math.min(W / 118, H / 190), alto = Math.min(H * 0.42, W * 0.95), eb = alto / 27;
  const gota = (X, Y, v, a) => { const q = v * (0.25 + R()); gotas.push({ x: X, y: Y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 90, v: 0, d: 300 + R() * 420, s: 1 + R() * R() * 9, c: TONOS[1 + ((R() * 3) | 0)] }); };
  const salpica = (tr, h, n) => { for (let k = 0; k < n; k++) { let s; for (let j = 0; j < 8; j++) { s = tr[(R() * tr.length) | 0]; if (s.t < h && (h >= 1 || s.t > h - 0.25)) break; } const X = W / 2 + (s.p[0][0] - 50) * es, Y = H / 2 + (s.p[0][1] - 70) * es; gota(X, Y, n > 20 ? 820 : 420, Math.atan2(Y - H / 2, X - W / 2) + (R() - 0.5) * 1.1); } };
  const ensucia = (n) => { for (let k = 0; k < n; k++) { const a = R() * 6.283, l = 0.55 + R() * 0.75; mancha(sucia.y, W / 2 + Math.cos(a) * l * W * 0.5, H / 2 + Math.sin(a) * l * H * 0.42, 4 + R() ** 2.2 * W * 0.085); } };
  return (t, dt) => {
    x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, W, H);
    tem = tem < 0.4 ? 0 : tem * Math.pow(0.004, dt / 260);
    const dx = (R() - 0.5) * 2 * tem, dy = (R() - 0.5) * 2 * tem, i = Math.floor(t / NUM), q = (t - i * NUM) / NUM;
    if (!claro) x.drawImage(sucia.o, dx * 0.6, dy * 0.6, W, H);
    if (i < 3) {
      const n = 3 - i, tr = deCifra(n);
      if (fase !== i) { fase = i; [act, ant] = [ant, act]; act.y.clearRect(0, 0, W, H); pi = 0; dado = 0; g = 0; rot = (R() - 0.5) * 0.12 - 0.03; }
      const p = aj(q / PINTA), cu = CIFRAS[n].length, pr = p < 1 ? (Math.floor(p * cu) + Math.pow((p * cu) % 1, 0.75)) / cu : 1.01;
      if (pr > pi) { pinta(act.y, tr, W / 2 - 50 * es, H / 2 - 70 * es, es, TONOS, pi, pr); if (Math.floor(pr * cu) > Math.floor(pi * cu) && pr < 1) { tem = 10; salpica(tr, pr, 10); vibra(14); } pi = pr; }
      if (p >= 1 && !dado) { dado = 1; tem = 26; salpica(tr, 1, 54); ensucia(5 + i * 2); vibra(45); golpe(false); }
      if (dado) g += dt;
      // líneas de velocidad hacia el número
      const il = dado ? aj(1 - g / 300) : p * 0.5;
      if (il > 0) { x.save(); x.translate(W / 2 + dx, H / 2 + dy); x.fillStyle = TONOS[1]; for (let k = 0; k < 38; k++) { const r0 = (W * 0.5 + R() * 60) * (dado ? 1 + g / 700 : 1.2 - p * 0.2), w = (1 + R() * 4) * il; x.save(); x.rotate((k / 38) * 6.283 + R() * 0.16); x.globalAlpha = 0.75 * il + 0.1; x.beginPath(); x.moveTo(r0, 0); x.lineTo(r0 + H * 0.6, -w * 3); x.lineTo(r0 + H * 0.6, w * 3); x.fill(); x.restore(); } x.restore(); }
      // la cifra anterior sale partida en dos por el tajo
      if (i > 0 && q < 0.3) {
        const s = Math.pow(q / 0.3, 0.6), A = -0.62, L = W + H;
        for (const l of [-1, 1]) { x.save(); x.translate(W / 2, H / 2); x.rotate(A); x.beginPath(); x.rect(-L, l < 0 ? -L : 0, L * 2, L); x.clip(); x.rotate(-A); x.translate(l * s * W * 0.32, l * s * H * 0.3); x.rotate(l * s * 0.35); x.globalAlpha = 1 - s; x.drawImage(ant.o, -W / 2, -H / 2, W, H); x.restore(); }
        x.save(); x.translate(W / 2, H / 2); x.rotate(A); x.fillStyle = "#fff"; x.globalAlpha = aj(1.2 - s * 1.5); x.fillRect(-L, -3 * (1 - s) - 0.5, L * 2, 6 * (1 - s) + 1); x.restore(); x.globalAlpha = 1;
      }
      const z = !dado ? 1.34 : g < 70 ? 1.34 - 0.42 * (g / 70) : g < 170 ? 0.92 + 0.08 * ((g - 70) / 100) : 1 + (g - 170) * 0.00012, inv = dado && g < 55;
      if (inv) { x.fillStyle = TONOS[2]; x.fillRect(0, 0, W, H); }
      x.save(); x.translate(W / 2 + dx, H / 2 + dy); x.rotate(rot * z); x.scale(z, z);
      if (dado && g < 190 && !inv) { x.globalAlpha = 0.3; for (const l of [-1, 1]) x.drawImage(act.o, -W / 2 + l * 16 * (1 - g / 190), -H / 2, W, H); x.globalAlpha = 1; }
      if (inv) x.filter = "brightness(0)"; x.drawImage(act.o, -W / 2, -H / 2, W, H); x.filter = "none"; x.restore();
    } else {
      const u = t - NUM * 3;
      if (fase !== 3) { fase = 3; tem = 28; g = 0; pi = 0; act.y.clearRect(0, 0, W, H); vibra([40, 30, 110]); golpe(true); banda = llena(Array.from({ length: 90 }, (_, i) => { const t = i / 89; return [-alto * 0.8 + t * (W + alto * 1.6), H / 2 + (0.5 - t) * alto * 0.3]; }), alto / 2, 7); }
      const pr = aj(Math.pow(u / 230, 0.8));
      if (pr > pi) { act.y.clearRect(0, 0, W, H); act.y.save(); act.y.beginPath(); act.y.moveTo(0, 0); act.y.lineTo(pr * (W + H) + 1, 0); act.y.lineTo(pr * (W + H) + 1 - H, H); act.y.lineTo(0, H); act.y.clip(); vierte(act.y, banda, "#e8322b"); act.y.restore(); for (let k = 0; k < 5; k++) gota(W * pr, H / 2 + (R() - 0.5) * alto, 600, (R() - 0.5) * 1.2); pi = pr >= 1 ? 1.01 : pr; tem = Math.max(tem, 14); }
      const sal = u > GRITO - 230 ? ((u - GRITO + 230) / 230) ** 2 : 0;
      if (sal) { claro = true; x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, W, H); x.drawImage(sucia.o, sal * W * 1.3, 0, W, H); }
      x.save(); x.translate(dx + sal * W * 1.3, dy); x.drawImage(act.o, 0, 0, W, H);
      if (u > 160) {
        const z = u < 260 ? 2.6 - 1.6 * Math.pow((u - 160) / 100, 0.7) : 1 + Math.sin(u / 45) * 0.012 * aj(1 - (u - 260) / 700), tx = grito.toUpperCase();
        if (u > 252 && !g) { g = 1; tem = 32; vibra(70); for (let k = 0; k < 60; k++) gota(W / 2, H / 2, 850, R() * 6.283); }
        x.translate(W / 2, H / 2); x.rotate(-0.09); x.scale(z, z); x.font = '900 100px "Barlow Condensed",sans-serif'; const s = Math.min((W * 0.86) / x.measureText(tx).width, (alto * 0.8) / 78); x.font = `italic 900 ${100 * s}px "Barlow Condensed",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#0b0b0b"; x.fillText(tx, 0, 5 * s);
      }
      x.restore();
    }
    gotas = gotas.filter((p) => (p.v += dt) < p.d); x.lineCap = "round";
    for (const p of gotas) { p.vy += 1.5 * dt; p.x += (p.vx * dt) / 1000; p.y += (p.vy * dt) / 1000; x.strokeStyle = p.c; x.lineWidth = p.s * (1 - (p.v / p.d) * 0.6); x.beginPath(); x.moveTo(p.x + dx, p.y + dy); x.lineTo(p.x - p.vx * 0.022 + dx, p.y - p.vy * 0.022 + dy); x.stroke(); }
    return t < NUM * 3 + GRITO;
  };
}

// Los golpes de los tres planos: el número pintado, la mirada, el salto de cámara (o los ojos que se encienden) y el corte final
const SON = (n, k) => [[170, 0.35, 0.7], [130, 0.3, 0.6], n === 1 ? [220, 0.9, 0.9] : [95, 0.18, 0.35], [260, 0.25, 0.5]][k];

// La entrada de un combate: nombre, 3, 2, 1 y el grito. Tocar la salta.
// Con `frases`, la cuenta va en tres planos de él, que Entreno ya dejó preparados. Si no, se preparan durante el nombre; si no llegan a tiempo o fallan, sale la de siempre.
export default function Cuenta({ titulo, grito, fin, frases, nivel }) {
  const [va, pon] = useState(false), lienzo = useRef(null), marco = useRef(null), planos = useRef(null), acaba = useRef(fin); acaba.current = fin;
  useEffect(() => { if (!frases) return; let on = true; const q = marco.current; import("../guerrero/planos.js").then(async (P) => { const x = await P.prepara(nivel, q.clientWidth, q.clientHeight, quieto()); if (!on) return; x.di(frases); P.suelta(); planos.current ||= { ...x, TOTAL: P.TOTAL, SALE: P.SALE }; }).catch((e) => console.error(e)); return () => { on = false; }; }, []);
  useEffect(() => { golpe(false); vibra(30); [3, 2, 1].forEach((n) => deCifra(n)); const t = setTimeout(() => pon(planos.current ? "planos" : true), TITULO); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!va) return;
    if (va === "planos") {
      const { m, izq, paso, TOTAL, SALE } = planos.current, c = lienzo.current, x = c.getContext("2d"), t0 = performance.now(); let a = t0, id;
      c.width = m.pw; c.height = m.ph; c.style.width = m.ancho + "px"; c.style.left = izq + "px";
      const f = () => {
        const n = performance.now(), t = n - t0; if (t >= TOTAL) return acaba.current();
        try { for (const [i, k] of paso(x, t, Math.min(60, n - a))) { golpe(false, SON(i, k)); if (!k) vibra(45); else if (i === 1 && k === 2) vibra([40, 30, 110]); } } catch (e) { console.error(e); return acaba.current(); }
        if (t >= SALE && !quieto()) marco.current.style.background = "none"; a = n; id = requestAnimationFrame(f);
      };
      f(); return () => cancelAnimationFrame(id);
    }
    if (quieto()) { const t = setTimeout(() => acaba.current(), 900); return () => clearTimeout(t); }
    const paso = monta(lienzo.current, grito), t0 = performance.now(); let a = t0, id;
    const f = () => { const n = performance.now(), sigue = paso(n - t0, Math.min(60, n - a)); a = n; if (sigue) id = requestAnimationFrame(f); else acaba.current(); };
    f(); return () => cancelAnimationFrame(id);
  }, [va]);
  const tx = va ? grito : titulo;
  return createPortal(<button ref={marco} type="button" className={"cuenta-atras" + (va === "planos" ? " planos" : "")} aria-label="Saltar la cuenta atrás" onClick={fin}>{va === "planos" || (va && !quieto()) ? <canvas ref={lienzo} /> : <><i aria-hidden="true" /><b style={{ fontSize: `min(30dvh,${Math.max(13, Math.min(34, 185 / Math.max(...tx.split(" ").map((x) => x.length), 5)))}vw)` }}>{tx}</b></>}</button>, document.body);
}
