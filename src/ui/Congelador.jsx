import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Settings2 } from "lucide-react";
import Dibujo, { cual } from "./Dibujo.jsx";
import { Chips, Contador, di, fluido, Hoja, vt } from "./comun.jsx";
import { cajones, cajonLibre, congelador, mitad, prever, recetas, sinRepetir } from "../lib/motor.js";
import { cuando } from "../lib/fecha.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import "../comida.css";

const MAX = 4; // táperes que se dibujan en una pila; si hay más, lo dice el número

function Taper({ r, toca }) {
  return <svg className="taper" viewBox="0 0 72 34" aria-hidden="true">
    <path d="M6 9 9.500 30.500Q10 33 12.500 33H59.500Q62 33 62.500 30.500L66 9Z" /><rect className={toca ? "tapon toca" : "tapon"} x="2" y="2" width="68" height="8" rx="3" /><path d="M2 6H-.5M70 6h2.500" />
    <svg x="25" y="11.500" width="22" height="20" viewBox="0 0 64 64" overflow="visible"><Dibujo de={cual(r)} size={64} grueso={3.6} /></svg></svg>;
}
const Pila = ({ r, n, toca }) => <span className="pila">{Array.from({ length: Math.min(n, MAX) }, (_, i) => <Taper key={i} r={r} toca={toca && i === 0} />)}</span>;

// Tu congelador, cajón a cajón. Cada pila es una tanda: arrastras un táper, o la pila entera por su nombre.
export default function Congelador({ R, hoy }) {
  const rs = recetas(R), N = cajones(R), l = congelador(R).filter((t) => rs[t.r]), tot = l.reduce((a, t) => a + t.quedan, 0);
  const [abierto, ponAb] = useState(false), [mano, ponMano] = useState(null), [sobre, ponSobre] = useState(null), [hoja, ponHoja] = useState(null);
  const caja = useRef(null), vuelo = useRef(null), g = useRef(null);
  const sig = new Set(); const pl = prever(R, hoy, 3).plan; for (const f in pl) for (const s in pl[f]) if (pl[f][s].de === "congelador") sig.add(pl[f][s].tanda);

  useEffect(() => { // la puerta se abre sola cuando llegas
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ponAb(true); o.disconnect(); } }, { threshold: 0.45 });
    o.observe(caja.current);
    return () => o.disconnect();
  }, []);

  function baja(e, t, todos) {
    if (e.button) return;
    const el = e.currentTarget, tactil = e.pointerType !== "mouse", c = { width: t.nueva ? 74 : el.closest(".tanda").offsetWidth };
    const x0 = e.clientX, y0 = e.clientY; let vivo = false, x = x0, y = y0, vx = 0, donde = null, raf, tm;
    const coge = () => { vivo = true; navigator.vibrate?.(12); flushSync(() => ponMano({ t, n: todos ? t.quedan : 1, w: c.width })); pinta(); };
    const pinta = () => { vx *= 0.86; if (vuelo.current) vuelo.current.style.transform = `translate(${x}px,${y}px) translate(-50%,-70%) rotate(${Math.max(-16, Math.min(16, vx * 1.3))}deg)`; raf = requestAnimationFrame(pinta); };
    const mira = () => {
      const q = document.elementsFromPoint(x, y), en = (s) => q.map((a) => a.closest?.(s)).find(Boolean);
      if (en("[data-sacar]")) return { sacar: true };
      const niv = en("[data-nivel]"); if (!niv) return null;
      const otra = en("[data-tanda]"), nivel = +niv.dataset.nivel, id = otra?.dataset.tanda;
      if (id && id !== t.id && l.find((a) => a.id === id)?.r === t.r) return { junta: id, nivel };
      const v = [...niv.querySelectorAll("[data-tanda]")].filter((a) => !(todos && a.dataset.tanda === t.id)).filter((a) => { const b = a.getBoundingClientRect(); return b.bottom < y || (b.top < y && b.left + b.width / 2 < x); }).at(-1);
      return { nivel, tras: v?.dataset.tanda || null, propia: !!id && id === t.id };
    };
    const mueve = (a) => {
      vx += (a.clientX - x) * 0.35; x = a.clientX; y = a.clientY;
      if (!vivo) { const d = Math.hypot(x - x0, y - y0); if (tactil ? d > 9 : d > 4) tactil ? fin() : coge(); if (!vivo) return; }
      const m = mira(); if (JSON.stringify(m) !== JSON.stringify(donde)) { donde = m; ponSobre(m); }
    };
    const quieto = (a) => { if (vivo) a.preventDefault(); };
    const fin = () => { clearTimeout(tm); cancelAnimationFrame(raf); removeEventListener("pointermove", mueve); removeEventListener("pointerup", suelta); removeEventListener("pointercancel", fin); removeEventListener("touchmove", quieto); ponMano(null); ponSobre(null); };
    const suelta = () => {
      const era = vivo, m = vivo && mira(); fin();
      if (!era) return;
      g.current = Date.now(); // que soltar no cuente como un toque
      if (!m || (m.propia && !todos) || (t.nueva && m.sacar)) return;
      navigator.vibrate?.(8);
      if (t.nueva) return entra(t.r, m);
      if (m.sacar) fluido(() => saca(t, todos ? t.quedan : 1));
      else fluido(() => A.mueveTaper(t.id, todos ? t.quedan : 1, m));
    };
    addEventListener("pointermove", mueve); addEventListener("pointerup", suelta); addEventListener("pointercancel", fin); addEventListener("touchmove", quieto, { passive: false });
    if (tactil) tm = setTimeout(coge, 190);
  }
  const saca = (t, n) => { const q = l.filter((a) => a.r === t.r).reduce((a, b) => a + b.quedan, 0) - n; di(`${rs[t.r].n}: ${n > 1 ? n + " fuera" : "una fuera"}, ${q ? `quedan ${q}` : "no quedan más"}`, A.descongela(t.id, n)); };
  // Un táper nuevo: encima de uno igual si lo sueltas ahí; si no, a su sitio en el cajón.
  const entra = (r, m) => { const i = m.junta && l.find((a) => a.id === m.junta), igual = i || l.find((a) => a.r === r && a.nivel === m.nivel && a.fecha === hoy); fluido(() => di(`${rs[r].n}, al cajón ${m.nivel + 1}`, igual ? A.cuentaTaper(igual.id, igual.quedan + 1) : A.meteTaper(r, 1, m.nivel))); };
  const platos = sinRepetir(R, Object.keys(rs).filter((id) => rs[id].tanda)).map((id) => [id, rs[id]]).sort((a, b) => l.some((t) => t.r === b[0]) - l.some((t) => t.r === a[0]));
  const toca = (t) => { if (Date.now() - (g.current || 0) > 350) ponHoja(t.id); };

  return <section className="hielo"><div className="fila tit"><h2>Congelador<small>{tot} {tot === 1 ? "ración" : "raciones"}</small></h2><button type="button" className="redondo" aria-label="Cómo es tu congelador" onClick={() => ponHoja("cfg")}><Settings2 size={20} strokeWidth={1.7} /></button></div>
    <div className={"nevera3 " + (abierto ? "abierto" : "") + (mano ? " cogido" : "")} ref={caja}>
      <div className="mueble">
        {Array.from({ length: N }, (_, i) => { const ts = l.filter((t) => t.nivel === i); return (
          <div className={"cajon3 " + (sobre?.nivel === i && !sobre.junta ? "aqui" : "")} key={i} data-nivel={i} role="group" aria-label={`Cajón ${i + 1}`}>
            {ts.map((t) => { const q = mano?.t.id === t.id ? t.quedan - mano.n : t.quedan; return (
              <div key={t.id} data-tanda={t.id} className={"tanda " + (q === 0 ? "ida " : "") + (sobre?.junta === t.id ? "junta" : "")} style={vt("t" + t.id)}>
                <button type="button" aria-label={`${rs[t.r].n}, ${t.quedan} en el cajón ${i + 1}`} onPointerDown={(e) => baja(e, t)} onClick={() => toca(t)} onContextMenu={(e) => e.preventDefault()}><Pila r={rs[t.r]} n={Math.max(1, q)} toca={sig.has(t.id)} /></button>
                <button type="button" tabIndex={-1} className="rotulo" onPointerDown={(e) => baja(e, t, true)} onClick={() => toca(t)} onContextMenu={(e) => e.preventDefault()}>{t.quedan > 1 && <b>{Math.max(1, q)}</b>}{mitad(t) && <b>½</b>}{rs[t.r].n}</button></div>); })}
          </div>); })}
        <svg className="frio1" viewBox="0 0 300 60" aria-hidden="true"><path pathLength="1" d="M40 50C30 38 52 32 42 16M150 54C138 40 164 32 152 12M258 50C248 38 270 32 260 16" /></svg>
      </div>
      <button type="button" className="puerta" tabIndex={abierto ? -1 : 0} aria-hidden={abierto} aria-label="Abrir el congelador" onClick={() => ponAb(true)}><i /><b>{tot}</b><svg viewBox="0 0 48 48" width="54" height="54"><path d="M24 4V44M7 14 41 34M41 14 7 34M19 7l5 5 5-5M19 41l5-5 5 5M8 20l7-2-2-7M40 28l-7 2 2 7M40 20l-7-2 2-7M8 28l7 2-2 7" /></svg></button>
    </div>
    {abierto && <div className="bandeja"><h3>Para meter<button type="button" className="enlace" onClick={() => ponHoja({ nivel: cajonLibre(R) })}>Varias de una vez</button></h3><div className="estante">{platos.map(([id, r]) => (
      <button type="button" key={id} aria-label={`Meter ${r.n}`} onPointerDown={(e) => baja(e, { nueva: true, r: id, quedan: 1 })} onClick={() => { if (Date.now() - (g.current || 0) > 350) { navigator.vibrate?.(8); entra(id, { nivel: cajonLibre(R) }); } }} onContextMenu={(e) => e.preventDefault()}><Taper r={r} /><span>{r.n}</span></button>))}</div></div>}
    <p className="flojo chico">{tot ? <>Mantén pulsado un táper y llévalo a otro cajón, encima de otro igual o fuera. Por el nombre mueves la pila entera.{sig.size > 0 && <> La tapa <mark>amarilla</mark> es lo próximo que comes.</>}</> : "Vacío. Toca o arrastra un táper de los de arriba para meterlo."}</p>
    {mano && createPortal(<><div className="vuelo" ref={vuelo} style={{ width: mano.w }}><Pila r={rs[mano.t.r]} n={mano.n} toca={sig.has(mano.t.id)} /></div>{!mano.t.nueva && <div data-sacar="" className={"sacar " + (sobre?.sacar ? "aqui" : "")}>{sobre?.sacar ? "Suelta y lo saco" : "Tráelo aquí para sacarlo"}</div>}</>, document.body)}
    {hoja === "cfg" && <Hoja titulo="Tu congelador" cerrar={() => ponHoja(null)} pie={<button type="button" className="pri" onClick={() => ponHoja(null)}>Listo</button>}><h3>Cuántos cajones tiene</h3><Chips label="Cajones" v={N} pon={(niveles) => escribe({ "cfg/congelador": { niveles } })} ops={[1, 2, 3, 4, 5].map((n) => [n, String(n)])} /><p className="flojo chico">Si quitas un cajón, lo que tenía pasa al último.</p></Hoja>}
    {hoja?.nivel !== undefined && <Mete R={R} rs={rs} nivel={hoja.nivel} cerrar={() => ponHoja(null)} />}
    {typeof hoja === "string" && hoja !== "cfg" && <Ficha t={l.find((t) => t.id === hoja)} l={l} rs={rs} N={N} hoy={hoy} saca={saca} cerrar={() => ponHoja(null)} />}
  </section>;
}

function Ficha({ t, l, rs, N, hoy, saca, cerrar }) {
  if (!t) return null;
  const iguales = l.filter((x) => x.r === t.r).length, ya = (f) => { cerrar(); fluido(f); };
  return <Hoja titulo={rs[t.r].n} cerrar={cerrar} pie={<><button type="button" className="sec" onClick={cerrar}>Listo</button><button type="button" className="pri" onClick={() => ya(() => saca(t, 1))}>Sacar una</button></>}>
    <p className="flojo">Congelado {cuando(t.fecha, hoy)}.</p>
    <div className="fila"><b>Cuántas hay en esta pila</b><Contador label="raciones" v={t.quedan} pon={(n) => { const antes = A.cuentaTaper(t.id, n); if (!n) { di(`${rs[t.r].n}: no quedan más`, antes); cerrar(); } }} /></div>
    <h3>En qué cajón</h3><Chips label="Cajón" v={t.nivel} pon={(nivel) => fluido(() => A.mueveTaper(t.id, t.quedan, { nivel }))} ops={Array.from({ length: N }, (_, i) => [i, `Cajón ${i + 1}`])} />
    <div className="menu">{t.quedan > 1 && <button type="button" onClick={() => ya(() => A.separaTaper(t.id))}><b>Separar</b><small>Cada táper por su lado</small></button>}{iguales > 1 && <button type="button" onClick={() => ya(() => A.juntaTaper(t.id))}><b>Juntar</b><small>Todos los de {rs[t.r].n.toLowerCase()} en una pila, aquí</small></button>}</div></Hoja>;
}

function Mete({ R, rs, nivel, cerrar }) {
  const [id, pon] = useState(null), [n, ponN] = useState(2);
  const lista = (l) => <ul className="platos">{l.map((i) => <li key={i}><button type="button" onClick={() => pon(i)}><Dibujo de={cual(rs[i])} size={40} /><b>{rs[i].n}</b></button></li>)}</ul>;
  const otros = Object.keys(rs).filter((i) => rs[i].propia && !rs[i].tanda && !rs[i].base);
  if (!id) return <Hoja titulo="¿Qué metes?" cerrar={cerrar}>{lista(sinRepetir(R, Object.keys(rs).filter((i) => rs[i].tanda)))}{otros.length > 0 && <details className="mas3"><summary>Otros platos tuyos</summary>{lista(otros)}</details>}</Hoja>;
  return <Hoja titulo={rs[id].n} cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { cerrar(); fluido(() => di(`${n} ${n > 1 ? "raciones" : "ración"} al cajón ${nivel + 1}`, A.meteTaper(id, n, nivel))); }}>Meter en el cajón {nivel + 1}</button>}>
    <div className="muestra"><Pila r={rs[id]} n={n} /></div><div className="fila"><b>Cuántas raciones</b><Contador label="raciones" v={n} min={1} max={12} pon={ponN} /></div></Hoja>;
}
