import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

let audio;
// Un golpe grave por número y otro largo al final. Suena sin ficheros.
function golpe(fuerte) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, d = fuerte ? 0.9 : 0.35, o = audio.createOscillator(), v = audio.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(fuerte ? 220 : 170, t); o.frequency.exponentialRampToValueAtTime(42, t + d);
    o.connect(v).connect(audio.destination); v.gain.setValueAtTime(0.9, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d);
  } catch { /* sin sonido */ }
}

// La entrada de un combate: nombre, 3, 2, 1 y el grito. Tocar la salta.
export default function Cuenta({ titulo, grito, fin }) {
  const pasos = [titulo, "3", "2", "1", grito], [i, pon] = useState(0), num = i > 0 && i < 4;
  useEffect(() => {
    golpe(i === 4); navigator.vibrate?.(i === 4 ? [60, 40, 260] : num ? 70 : 30);
    const t = setTimeout(() => (i < 4 ? pon(i + 1) : fin()), i === 0 ? 1000 : i === 4 ? 800 : 720);
    return () => clearTimeout(t);
  }, [i]);
  return createPortal(<button type="button" className={"cuenta" + (num ? " num" : i === 4 ? " grito" : "")} aria-label="Saltar la cuenta atrás" onClick={fin}><i key={"r" + i} aria-hidden="true" /><b key={i} style={num ? undefined : { fontSize: `min(30dvh,${Math.max(13, Math.min(34, 185 / Math.max(...pasos[i].split(" ").map((x) => x.length), 5)))}vw)` }}>{pasos[i]}</b></button>, document.body);
}
