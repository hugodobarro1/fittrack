// El guerrero que pasea por abajo en todas las pantallas. No se puede tocar ni tapa ningún botón: solo se mira.
import { useEffect, useRef, useState } from "react";
import { animo, nivel, semanasNuevas } from "../lib/niveles.js";
import { cintas, comidos, sesiones } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { ponLocal, siembra, useLocal } from "../lib/store.js";
import { ALTO, AZUL, HOJAS, MS, ORO, pinta, pintaAura } from "./dibujo.js";
import { Nombre } from "./Ficha.jsx";
import "./guerrero.css";

const azar = (a, b) => a + Math.random() * (b - a), uno = (l) => l[Math.floor(Math.random() * l.length)];
const series = (v) => (v?.ejercicios || []).reduce((a, e) => a + e.series.filter((s) => s.ok).length, 0);

export default function Guerrero({ R, hoy, donde = "" }) {
  const vivo = donde === "vivo", local = useLocal(), g = val(R, "cfg/guerrero", {}), N = nivel(R), como = animo(R, hoy), lienzo = useRef(null), yo = useRef(null), [grito, ponG] = useState(null);
  // Lo ganado se guarda solo. `t` sube con el nivel, así que un aparato atrasado no puede bajarlo.
  const nuevas = JSON.stringify(semanasNuevas(R, hoy));
  useEffect(() => { const o = Object.entries(JSON.parse(nuevas)).map(([k, v]) => [k, { v, t: 1 }]); if (o.length) siembra(Object.fromEntries(o)); }, [nuevas]);
  useEffect(() => { if (N.sube) siembra({ "nivel/alto": { v: { n: N.n, f: hoy }, t: 1 + N.n } }); }, [N.sube, N.n]);
  const hecho = Object.keys(comidos(R, hoy)).length + [...sesiones(R), ...cintas(R)].filter((x) => x.fecha === hoy).length, golpes = series(vivo ? val(R, "vivo") : null);

  // Lo que pasa fuera le llega por aquí; el bucle vive aparte y no se reinicia al pintar la pantalla
  if (!yo.current) yo.current = { n: N.n, hoja: null, x: 0.3, mira: 1, a: "quieto", t: 0, dura: 1500, cola: [], como, ki: como === "lleno" ? 1 : 0 };
  const Y = yo.current; Y.rango = vivo ? [0.08, 0.18] : [0.09, 0.91]; // entrenando, solo por la esquina libre
  useEffect(() => { if (vivo) { Y.x = Y.de = Y.va = 0.12; Y.mira = 1; } }, [vivo]);
  const antes = useRef({ hecho, golpes, como, n: N.n, hoy });
  useEffect(() => {
    const A = antes.current; antes.current = { hecho, golpes, como, n: N.n, hoy }; Y.como = como;
    if (N.n > A.n) { Y.cola = [["evoluciona", 1500, N.n], ["gana", 2700]]; Y.t = Y.dura; }
    else if (como === "lleno" && A.como !== "lleno" && A.hoy === hoy) { Y.cola = [["carga", 1500], ["gana", 1800]]; Y.t = Y.dura; }
    else if ((hecho > A.hecho || golpes > A.golpes) && A.hoy === hoy) { Y.cola = [[uno(["pega", N.n ? "corte" : "giro", "giro", "rafaga"])]]; Y.t = Y.dura; }
    if (como !== "lleno") Y.ki = 0; else if (A.hoy !== hoy) Y.ki = 1;
  }, [hecho, golpes, como, N.n, hoy]);
  useEffect(() => { let on = true; const pon = (n) => HOJAS[n]().then((m) => { const i = new Image(); i.src = m.default; return i.decode().then(() => { if (on) { Y.hojas = { ...Y.hojas, [n]: i }; if (!Y.hoja) { Y.hoja = i; Y.n = n; } } }); }).catch(() => {}); pon(N.n); return () => { on = false; }; }, [N.n]);

  useEffect(() => {
    const c = lienzo.current; if (!c) return; const x = c.getContext("2d"), calma = matchMedia("(prefers-reduced-motion:reduce)"); let id, ult = 0, W = 0, H = 0, d = 1;
    const mide = () => { d = devicePixelRatio || 1; W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); };
    const o = new ResizeObserver(mide); o.observe(c); mide();
    const sigue = () => {
      Y.t = 0; const s = Y.cola.shift();
      if (s) { [Y.a, Y.dura] = [s[0], s[1] || MS[s[0]]]; Y.pasa = s[2]; return; }
      if (Y.como === "cansado") { Y.a = "cansado"; Y.dura = MS.cansado * 3; return; }
      if (Y.a !== "anda" && Y.a !== "corre") { Y.a = Math.random() < 0.8 ? "anda" : "corre"; const [i, f] = Y.rango; let a; do a = azar(i, f); while (Math.abs(a - Y.x) < (f - i) * 0.17); Y.de = Y.x; Y.va = a; Y.mira = a > Y.x ? 1 : -1; Y.dura = (Math.abs(a - Y.x) * W) / (Y.a === "anda" ? 0.024 : 0.075); return; }
      const q = Math.random(); if (Y.x > 0.6) Y.mira = -1; else if (Y.x < 0.4) Y.mira = 1;
      if (q < 0.7) { Y.a = "quieto"; Y.dura = azar(3500, 9000); } else if (q < 0.84) { Y.a = "guardia"; Y.dura = 2480; Y.cola = [[uno(["pega", "giro", "rafaga", Y.n ? "corte" : "pega"])]]; } else { Y.a = "gana"; Y.dura = 1800; }
    };
    const f = (ms) => {
      id = requestAnimationFrame(f); if (document.hidden || ms - ult < 30) return; const dt = Math.min(80, ms - ult); ult = ms; if (!Y.hoja || !W) return;
      if (calma.matches) { Y.a = Y.como === "cansado" ? "cansado" : "quieto"; Y.t = 0; Y.ki = Y.como === "lleno" ? 1 : 0; const nn = Math.max(...Object.keys(Y.hojas).map(Number)); Y.n = nn; Y.hoja = Y.hojas[nn]; } else { Y.t += dt; if (Y.t >= Y.dura) { if (Y.a === "evoluciona" && Y.hojas[Y.pasa]) { Y.n = Y.pasa; Y.hoja = Y.hojas[Y.pasa]; Y.brillo = 1; ponG(Y.pasa); } if (Y.a === "carga") { Y.ki = 1; Y.brillo = 0.7; } sigue(); } }
      const z = (Math.max(1, Math.round((H * d * 0.55) / ALTO * 2)) / 2), q = Math.min(1, Y.t / Y.dura), u = z * 4, cs = Y.n > 3 ? ORO : AZUL, suelo = H * d - 1;
      if (Y.a === "anda" || Y.a === "corre") Y.x = Y.de + (Y.va - Y.de) * q;
      const px = Y.x * W * d, pose = Y.a === "evoluciona" ? "carga" : Y.a, uni = u / 2;
      x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
      const k = Y.a === "carga" || Y.a === "evoluciona" ? q * (0.85 + 0.15 * Math.sin(ms / 40)) : Y.ki && Y.a !== "cansado" ? 1 : 0; if (k) pintaAura(x, cs, ms, px, suelo, uni * 0.95, k);
      pinta(x, Y.hoja, Y.n, pose, Y.t / MS[pose] >= 1 && ["pega", "corte", "giro", "rafaga"].includes(pose) ? 0.99 : Y.t / MS[pose], px, suelo, z, Y.mira);
      if (Y.brillo > 0.02) { x.save(); x.globalAlpha = Y.brillo; x.strokeStyle = cs[1]; x.lineWidth = 3 * d; x.beginPath(); x.arc(px, suelo - 40 * uni, (1 - Y.brillo) * 90 * uni + 4, 0, 6.3); x.stroke(); x.restore(); Y.brillo *= 0.88; }
    };
    id = requestAnimationFrame(f); return () => { cancelAnimationFrame(id); o.disconnect(); };
  }, [!g.fuera]); // si se apaga y se vuelve a encender, el lienzo es otro
  useEffect(() => { if (grito === null) return; const t = setTimeout(() => ponG(null), 4200); return () => clearTimeout(t); }, [grito]);
  if (g.fuera) return null;
  return <><canvas ref={lienzo} className={"guerrero" + (donde && " en-" + donde)} aria-hidden="true" />
    {grito !== null && <p className="sube-nivel" role="status"><small>{g.nombre || "Tu guerrero"} ya es</small>{["Novato", "Aprendiz", "Guerrero", "Maestro", "Leyenda"][grito]}</p>}
    {!g.nombre && !local.sinNombre && !donde && <Nombre R={R} cerrar={() => ponLocal({ sinNombre: true })} />}</>;
}
