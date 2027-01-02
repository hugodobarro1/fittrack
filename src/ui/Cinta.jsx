import { useEffect, useRef, useState } from "react";
import Cuenta from "./Cuenta.jsx";
import { val } from "../lib/registros.js";
import { cinta, tramoDe } from "../lib/motor.js";
import { di, useAhora } from "./comun.jsx";
import * as A from "../lib/acciones.js";
import Figura from "./Figura.jsx";
import Cifras from "./Cifras.jsx";
import { Banda, Bot, Fondo } from "./Brocha.jsx";

let audio;
export function pita(veces = 3) { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); Array.from({ length: veces }, (_, i) => i * 0.35).forEach((t) => { const o = audio.createOscillator(), v = audio.createGain(); o.frequency.value = 880; o.connect(v).connect(audio.destination); v.gain.setValueAtTime(0.25, audio.currentTime + t); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.3); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.3); }); } catch { /* sin sonido */ } }
// La pantalla no se apaga. El navegador lo suelta al cambiar de app, así que se vuelve a pedir al volver.
export function useDespierta() {
  useEffect(() => {
    let w, va = true; const pide = () => document.visibilityState === "visible" && navigator.wakeLock?.request("screen").then((y) => { if (va) w = y; else y.release(); }, () => {});
    pide(); document.addEventListener("visibilitychange", pide); return () => { va = false; document.removeEventListener("visibilitychange", pide); w?.release?.(); };
  }, []);
}
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// El temporizador se calcula con la hora de inicio, así que el móvil y la tele van a la vez.
export default function CintaViva({ R }) {
  useAhora(500);
  const v = val(R, "corriendo"), x = tramoDe(v, Date.now()), T = v.tramos[x.i], sig = v.tramos[x.i + 1], antes = useRef(x.i);
  useEffect(() => { if (x.i !== antes.current) { antes.current = x.i; if (!v.parado) { pita(x.fin ? 3 : 2); navigator.vibrate?.([250, 120, 250]); } } }, [x.i, x.fin]);
  useDespierta();
  const [cuenta, ponC] = useState(() => Date.now() - v.ini < 3000);
  const guarda = () => { if (A.corrido(v) <= 300) return di("Cinta descartada", A.dejaCinta()); const antes = A.acabaCinta(); di(v.extra ? "Guardado. Te quedan " + v.extra : "Cinta guardada", antes); };
  return <section className={"cinta " + (x.fin ? "fin" : T.t)}>{cuenta && <Cuenta titulo="Cinta" grito="¡En marcha!" fin={() => ponC(false)} />}
    <Fondo /><p>{x.fin ? "Has terminado" : v.parado ? "En pausa" : T.t === "corre" ? `Trote ${T.vuelta} de ${v.rondas}` : T.t === "anda" ? "Recupera" : T.t === "calienta" ? "Calienta" : "Baja el ritmo"}</p>
    {!x.fin && <div className="gesto"><Banda color="sombra" className="tras" semilla={6} /><Figura n="Trote" size="100%" /></div>}
    <h1>{x.fin ? "Victoria" : T.t === "corre" ? "Trota" : "Anda"}</h1>
    <b role="timer">{x.fin ? `${Math.round(A.corrido(v) / 60)} min` : <Cifras t={reloj(x.quedan)} />}</b>
    <p>{x.fin ? v.extra ? "Ahora, " + v.extra : "" : `Pon la cinta a ${String(T.kmh).replace(".", ",")} km/h.${T.t === "corre" ? " Tienes que poder hablar." : ""}`}</p>
    <div className="tramos" aria-hidden="true">{v.tramos.map((t, i) => <i key={i} className={t.t} style={{ flex: t.s }}><i style={{ width: `${x.fin || i < x.i ? 100 : i > x.i ? 0 : (1 - x.quedan / t.s) * 100}%` }} /></i>)}</div>
    <p className="sig">{!x.fin && (sig ? `Después: ${sig.t === "corre" ? "trota" : "anda"} ${reloj(sig.s)}. ` : "")}{!x.fin && `Quedan ${Math.ceil((x.total - x.van) / 60)} min en total.`}</p>
    <div className="botones">{x.fin ? <Bot autoFocus onClick={guarda}>{A.corrido(v) > 300 ? "Guardar" : "Salir sin guardar"}</Bot> : <>
      <Bot autoFocus onClick={() => { pita(1); A.pausaCinta(); }}>{v.parado ? "Seguir" : "Pausa"}</Bot>
      <Bot className="sec" onClick={A.saltaTramo}>Saltar tramo</Bot>
      <Bot className="sec" semilla={8} onClick={() => (A.corrido(v) > 300 ? guarda() : di("Cinta descartada", A.dejaCinta()))}>Terminar ya</Bot></>}</div>
  </section>;
}

export function TocaCinta({ R, cuando }) {
  const c = cinta(R);
  return <section className="sesion"><em>{cuando}</em><strong>Cinta</strong><p>{c.sub}, unos {c.min} min con el calentamiento.{c.extra ? ` Al acabar, ${c.extra}.` : ""}</p><button type="button" className="pri" autoFocus={!!document.querySelector(".tele")} onClick={() => { pita(1); A.empiezaCinta(); }}>Empezar</button></section>;
}
