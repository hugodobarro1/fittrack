import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Camera, Eye, Mic, Square, X } from "lucide-react";
import { reduce } from "../ui/Objeto.jsx";
import { di, Hoja, ir } from "../ui/comun.jsx";
import { abreNoche, deshazRespuesta, habla, mensajes, para, puedeDeshacer, reintenta, useVivo } from "../lib/charla.js";
import { AGENTES, DUENOS, ELEGIBLES, NOMBRES } from "../lib/agentes.js";
import { conCuenta } from "../lib/cuenta.js";
import { DEMO, escribe, estadoLocal } from "../lib/store.js";
import { cuando } from "../lib/fecha.js";
import { ideas } from "../lib/nota-dia.js";
import { contexto } from "../lib/claude-casa.js";
import { suelto } from "../lib/hacer.js";
import { Extra } from "../ui/Extra.jsx";
import { SinEscribir } from "../ui/Noche.jsx";

const Oido = window.SpeechRecognition || window.webkitSpeechRecognition;
const cts = (usd) => (usd < 0.0005 ? "menos de 0,1" : (usd * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 }));

function dice(t, luego) {
  if (!window.speechSynthesis) return luego?.();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = "es-ES"; u.rate = 1.05;
  u.onend = luego; u.onerror = null;
  speechSynthesis.speak(u);
}

const Cambios = ({ l, id, m }) => l?.length > 0 && <div className={"cambios" + (m?.deshecho ? " nada" : "")}><ul>{l.map((x, i) => <li key={i}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path pathLength="1" d="M4 12.5 9.5 18 20 6.5" /></svg><span>{x}</span></li>)}</ul>
  {m?.deshecho ? <small>Deshecho</small> : id && puedeDeshacer(id) && <button type="button" className="enlace" onClick={() => deshazRespuesta(id) && di("Una parte ha cambiado después y se queda como está")}>Deshacer</button>}</div>;

// Lo que Claude ha calculado a ojo, con su ración a mano para corregirla: ya está guardado, y tocarlo no gasta nada.
const Raciones = ({ R, l, abre }) => { const v = l.map((k) => suelto(R, k)).filter(Boolean); return v.length > 0 && <div className="raciones"><small>¿Era más o menos eso?</small>{v.map((x) => <button type="button" key={x.k} onClick={() => abre(x)}><span><b>{x.n}</b><small>{x.gr ? `${x.gr} ${x.ml ? "ml" : "g"}, ` : ""}{Math.round(x.kcal)} kcal{Number.isFinite(x.p) ? `, ${Math.round(x.p)} g de proteína` : ""}</small></span><em>Ajustar</em></button>)}</div>; };

// Los datos que lee el equipo, tal cual, sin los códigos internos.
function LoQueVen({ R, cerrar }) {
  const l = contexto(R, new Date(), estadoLocal().google || []).split(/^## /m).filter(Boolean).map((x) => { const [n, ...t] = x.trim().split("\n"); return [n, t.map((y) => y.replace(/ ?\[[^\]]*\]/g, "").replace(/^- /, "").replace(/[{}"]/g, "").replace(/,(?=\w+:)/g, ", "))]; });
  return <Hoja titulo="Qué ve tu equipo" cerrar={cerrar}><p className="flojo">Cada uno lee solo lo que le hace falta, y solo cuando le escribes.</p>
    <div className="loqueven">{l.map(([n, t]) => <details key={n}><summary>{n}</summary>{t.map((x, i) => <p key={i}>{x}</p>)}</details>)}</div>
    <button type="button" className="enlace" onClick={() => ir("memoria")}>Corregir lo que saben de ti</button></Hoja>;
}

export default function Charla({ R, hoy, ruta }) {
  const l = mensajes(R).slice(-60), v = useVivo(), [t, pon] = useState(""), [fotos, ponF] = useState([]), [oye, ponO] = useState(false), [voz, ponV] = useState(false), fin = useRef(null), oido = useRef(null), sigue = useRef(false), [con, ponC] = useState(null), caja = useRef(null);
  const ocupado = v && !v.error, cuenta = !DEMO && conCuenta(R), [ve, ponVe] = useState(false), [aj, ponAj] = useState(null);
  useEffect(() => {
    if (ruta === "charla-noche") abreNoche();
    if (ruta === "charla-voz") escucha();
    if (ruta !== "charla") history.replaceState(null, "", "#charla"); // al recargar no se repite
  }, [ruta]);
  useEffect(() => {
    return () => { sigue.current = false; oido.current?.abort(); window.speechSynthesis?.cancel(); };
  }, []);
  const visto = useRef(false);
  useLayoutEffect(() => { fin.current?.scrollIntoView({ block: "end", behavior: visto.current ? "smooth" : "auto" }); visto.current = true; }, [l.length, v?.t, v?.hecho?.length, v?.error]);
  useEffect(() => { const c = caja.current; if (!c) return; c.style.height = "auto"; c.style.height = Math.min(150, c.scrollHeight) + "px"; }, [t, voz]); // mientras hablas no hay caja de texto

  async function manda(texto = t, hablado = false) {
    texto = texto.trim();
    if (ocupado || (!texto && !fotos.length)) return;
    const f = fotos; pon(""); ponF([]);
    const r = await habla(texto, { fotos: f.map((x) => x.d), mini: f[0]?.mini, con: con || undefined });
    if (hablado && r && sigue.current) dice(r, () => sigue.current && escucha());
    else if (hablado) { sigue.current = false; ponV(false); }
  }
  // Conversación hablada: escucha, contesta en voz alta y vuelve a escuchar hasta que la paras.
  function escucha() {
    if (!Oido) return di("Este navegador no puede escucharte. Usa el micrófono del teclado");
    const o = new Oido(); let dicho = "", mal = null;
    o.lang = "es-ES"; o.interimResults = true; oido.current = o;
    o.onresult = (e) => { dicho = [...e.results].map((r) => r[0].transcript).join(""); pon(dicho); };
    o.onerror = (e) => { mal = e.error; };
    o.onend = () => {
      ponO(false);
      if (!sigue.current) return;
      if (dicho.trim() && !cuenta) return manda(dicho, true); // con tu cuenta, lo dicho se queda escrito: Claude solo se abre con un toque
      sigue.current = false; ponV(false);
      if (mal && mal !== "no-speech" && mal !== "aborted") di({ "not-allowed": "Dale permiso al micrófono en los ajustes del móvil", network: "Aquí no se puede dictar. Usa el micrófono del teclado", "service-not-allowed": "Aquí no se puede dictar. Usa el micrófono del teclado" }[mal] || "No he podido escucharte");
    };
    sigue.current = true; ponV(true); ponO(true);
    try { o.start(); } catch { sigue.current = false; ponV(false); ponO(false); }
  }
  const calla = () => { sigue.current = false; ponV(false); ponO(false); oido.current?.abort(); window.speechSynthesis?.cancel(); };
  async function conFotos(e) {
    const a = [...e.target.files].slice(0, 4); e.target.value = "";
    try { ponF(await Promise.all(a.map(async (x) => ({ d: await reduce(x, 1400, 9e5, false), mini: await reduce(x, 200, 9000) })))); caja.current?.focus(); } catch { di("No he podido abrir esa foto"); }
  }
  let dia = null;
  // Tocar una idea solo la escribe: enviarla es cosa tuya. El repaso lo hace la app.
  const sugiere = <><button type="button" onClick={() => ir("repaso")}>Ver cómo va mi semana<small>Sin gastar</small></button>{ideas(R, new Date()).map((x) => <button type="button" key={x} onClick={() => { pon(x); caja.current?.focus(); }}>{x}</button>)}</>;
  return (
    <div className="charla">
      <header className="cab plano"><h1><span className="pluma">Tu equipo</span></h1><button type="button" className="redondo" aria-label="Qué ve tu equipo" onClick={() => ponVe(true)}><Eye size={20} strokeWidth={1.5} /></button><a href="#hoy" className="redondo cierra" aria-label="Cerrar"><X size={20} /></a></header>
      <div className="hilo1" aria-live="polite">
        {!l.length && !v && <div className="saluda"><p>Aquí están tu nutricionista, tu entrenador y quien cuida de la app. Escribe y contesta quien toque.</p>{sugiere}</div>}
        {l.map((m, i) => { const nuevo = m.fecha !== dia; dia = m.fecha; return [nuevo && <time key={"d" + m.id}>{cuando(m.fecha, hoy)}</time>,
          m.de === "yo" ? <div className="yo" key={m.id}>{m.mini && <img src={m.mini} alt="Foto que has mandado" />}{m.t && <p>{m.t}</p>}</div>
            : <div className="claude" key={m.id}>{NOMBRES[m.con] && l[i - 2]?.con !== m.con && <h2>{NOMBRES[m.con]}</h2>}{m.t.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}<Cambios l={m.hecho} id={m.id} m={m} />{m.comida && !m.deshecho && <Raciones R={R} l={m.comida} abre={ponAj} />}{(m.solo || m.usd > 0) && <small className="coste">{m.solo ? "Sin gastar" : `${cts(m.usd)} céntimos de dólar`}{!DEMO && !cuenta && !v && i === l.length - 1 && AGENTES[m.con] && !AGENTES[m.con].serio && m.con !== "taller" && !m.hecho && !m.modo && <button type="button" className="enlace" onClick={() => habla("Dale otra vuelta, con más detalle.", { con: "plan" })}>Piénsalo mejor</button>}</small>}</div>]; })}
        {ocupado && <div className="claude">{NOMBRES[v.con] && <h2>{NOMBRES[v.con]}</h2>}{v.t.split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}<Cambios l={v.hecho} /><svg className="piensa" viewBox="0 0 120 20" width="120" height="20" role="img" aria-label="Pensando"><path d="M2 10q7-12 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0" /></svg></div>}
        {v?.error && <div className="claude"><p className="ojo">{v.error}</p><button type="button" className="enlace" onClick={reintenta}>Probar otra vez</button></div>}
        {!v && l.at(-1)?.modo === "noche" && l.at(-1).de === "claude" && !l.slice(0, -1).some((m) => m.de === "yo" && m.modo === "noche" && m.dia === l.at(-1).dia) && <SinEscribir R={R} f={l.at(-1).dia || l.at(-1).fecha} google={estadoLocal().google} />}
        {l.length > 0 && l.at(-1).fecha !== hoy && !v && !t && <div className="saluda otra1">{sugiere}</div>}
        <i ref={fin} />
      </div>
      {aj && <Extra f={aj.f} edita={aj.k} cerrar={() => ponAj(null)} />}
      <form className="escribe" onSubmit={(e) => { e.preventDefault(); manda(); }}>
        {fotos.length > 0 && <div className="mias">{fotos.map((f, i) => <button type="button" key={i} aria-label="Quitar foto" onClick={() => ponF(fotos.filter((_, j) => j !== i))}><img src={f.mini} alt="" /><X size={14} /></button>)}</div>}
        {!voz && !DEMO && <p className="gasta">{cuenta ? "Se abre Claude y usa tu plan. " : "Aquí cada respuesta cuesta unos céntimos. "}<button type="button" onClick={() => escribe({ "cfg/claude": { cuenta: !cuenta } })}>{cuenta ? "Contestar aquí, con la clave" : "Usar mi cuenta de Claude"}</button></p>}
        {!voz && <div className="quien" role="group" aria-label="Con quién hablas">{[[null, "Quien toque"], ...ELEGIBLES.map((k) => [k, DUENOS[k]])].map(([k, n]) => <button type="button" key={n} aria-pressed={con === k} onClick={() => ponC(k)}>{n}</button>)}</div>}
        {voz ? <div className="oyendo"><span className={oye ? "on" : ""} aria-hidden="true"><i /><i /><i /><i /><i /></span><p>{oye ? t || "Te escucho" : ocupado ? "Un momento" : "Contestando"}</p><button type="button" className="redondo cierra" aria-label="Terminar de hablar" onClick={calla}><Square size={16} fill="currentColor" /></button></div> : <>
          <label className="redondo" aria-label="Mandar una foto"><Camera size={21} strokeWidth={1.5} /><input type="file" accept="image/*" multiple hidden onChange={conFotos} /></label>
          <textarea id="charla" ref={caja} rows={1} maxLength={8000} value={t} onChange={(e) => pon(e.target.value)} placeholder="Cuéntame o pregunta" aria-label="Mensaje" enterKeyHint="send" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); manda(); } }} />
          {ocupado && !DEMO ? <button type="button" className="redondo cierra" aria-label="Parar" onClick={para}><Square size={16} fill="currentColor" /></button> : t.trim() || fotos.length || !Oido ? <button type="submit" className="redondo cierra" aria-label="Enviar" disabled={ocupado}><ArrowUp size={21} /></button> : <button type="button" className="redondo cierra" aria-label="Hablar" disabled={ocupado} onClick={escucha}><Mic size={20} strokeWidth={1.7} /></button>}</>}
      </form>
      {ve && <LoQueVen R={R} cerrar={() => ponVe(false)} />}
    </div>
  );
}
