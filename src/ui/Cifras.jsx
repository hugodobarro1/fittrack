import { useEffect, useRef } from "react";
import { deCifra, mancha, pinta, quieto } from "../lib/brocha.js";

const ANCHO = (c) => (c === ":" || c === "," ? 40 : 84), VUELA = 16; // sitio de más por fuera, para que las cerdas y las manchas no se corten
// Un contador pintado: solo se repinta, de un brochazo, la cifra que cambia. Con `ya`, entra de golpe y mancha; las manchas se quedan.
export default function Cifras({ t, ya, tonos }) {
  const c = useRef(null), m = useRef({}), n = t.length, W = [...t].reduce((a, x) => a + ANCHO(x), 0) + VUELA * 2, H = 140 + VUELA * 2;
  useEffect(() => {
    const k = c.current, x = k.getContext("2d"), z = 2 * Math.max(1, k.clientHeight / H), w = Math.round(W * z), h = Math.round(H * z), M = m.current, antes = M.t?.length === n && M.w === w ? M.t : null;
    if (M.w !== w || M.h !== h) { Object.assign(M, { w, h, sucia: null }); k.width = w; k.height = h; }
    if (ya && !M.sucia) { M.sucia = document.createElement("canvas"); M.sucia.width = w; M.sucia.height = h; }
    if (!ya) M.sucia = null;
    M.t = t;
    const t0 = performance.now(); let id, dado = false;
    const f = () => {
      const p = quieto() || (!antes && !ya) ? 1 : Math.min(1, (performance.now() - t0) / 210), g = performance.now() - t0 - 210;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
      if (ya && p >= 1 && !dado) { dado = true; const s = M.sucia.getContext("2d"); s.setTransform(z, 0, 0, z, 0, 0); for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283; mancha(s, W / 2 + Math.cos(a) * W * 0.44, H / 2 + Math.sin(a) * H * 0.4, 2 + Math.random() ** 2 * 9); } }
      if (M.sucia) x.drawImage(M.sucia, 0, 0);
      let X = VUELA;
      [...t].forEach((q, i) => {
        const a = ANCHO(q), nueva = !antes || antes[i] !== q || ya, e = nueva ? (p < 1 ? 1 + 0.3 * (1 - p) ** 2 : ya && g < 130 ? 1 + 0.14 * Math.sin((g / 130) * 3.14) : 1) : 1;
        x.setTransform(z * e, 0, 0, z * e, (X + a / 2) * z, (H / 2) * z);
        pinta(x, deCifra(q, 1 + i), q === ":" || q === "," ? -25 : -50, -70, 1, tonos, 0, nueva && p < 1 ? p : 1.01); X += a;
      });
      if (p < 1 || (ya && g < 140)) id = requestAnimationFrame(f);
    };
    f(); return () => cancelAnimationFrame(id);
  }, [t, ya, tonos]);
  return <><span className="oculto">{t}</span><canvas ref={c} className="cifras" aria-hidden="true" style={{ aspectRatio: `${W}/${H}` }} /></>;
}
