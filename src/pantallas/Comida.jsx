import { useState } from "react";
import { ChevronRight, CookingPot, Plus } from "lucide-react";
import { Chips, Contador, di, Hoja, Plato } from "../ui/comun.jsx";
import { Comida as HojaComida, Ings, Macros } from "../ui/hojas.jsx";
import { generaSemana, menu, porCocinar, prever, raciones, recetas, repaso, tandas, comidos } from "../lib/motor.js";
import { suma } from "../lib/nutricion.js";
import { cuando, deIso, DIAS, difDias, dow, lunes, masDias } from "../lib/fecha.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { SLOTS } from "../data/recetas.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";

const colorDe = (r) => ALIMENTOS[Object.entries(r.ing).sort((a, b) => b[1] - a[1])[0][0]].color;

// Un táper por ración. Lo que ves es lo que hay.
export function Taperes({ R, sitio, abre, hoy }) {
  const rs = recetas(R), g = {};
  tandas(R).filter((t) => t.sitio === sitio && rs[t.r]).forEach((t) => (g[t.r] ||= []).push(t));
  const l = Object.entries(g), tot = l.reduce((a, [, t]) => a + t.reduce((b, x) => b + x.quedan, 0), 0);
  return (
    <div className={"cajon " + sitio}>
      <h3>{sitio === "nevera" ? "Nevera" : "Congelador"}<span>{tot} {tot === 1 ? "ración" : "raciones"}</span></h3>
      {!l.length && <p className="flojo">{sitio === "nevera" ? "No hay nada hecho en la nevera." : "Vacío. Cuando cocines una tanda, aparecerá aquí."}</p>}
      {l.map(([id, ts]) => { const n = ts.reduce((a, t) => a + t.quedan, 0), c = colorDe(rs[id]); return (
        <button type="button" className="balda" key={id} onClick={() => abre?.(id, sitio)}>
          <span className="tapers">{Array.from({ length: Math.min(n, 8) }, (_, i) => <svg key={i} viewBox="0 0 40 34" width="40" height="34" aria-hidden="true"><path d="M4 10h32l-3 20a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill={c} stroke="#0002" /><path d="M5 14h30l-.6 4H5.600z" fill="#fff5" /><rect x="1" y="4" width="38" height="7" rx="3" fill="var(--tapa)" /></svg>)}</span>
          <span><b>{rs[id].n}</b><small>{n} {n > 1 ? "raciones" : "ración"}, {cuando(ts[0].fecha, hoy).replace(/^hoy/, "de hoy").replace(/^ayer/, "de ayer").replace(/^el /, "del ")}</small></span></button>); })}
    </div>
  );
}

export default function Comida({ R, hoy, cocina, mide }) {
  const [sem, ponS] = useState(0), l = masDias(lunes(hoy), sem * 7), [f, ponF] = useState(hoy), [ab, ponAb] = useState(null), [caja, ponCaja] = useState(null);
  const rs = recetas(R), rac = raciones(R, f), t = suma(Object.values(rac).filter(Boolean).map((x) => x.m)), ya = comidos(R, f);
  const prev = prever(R, hoy, 14), pc = porCocinar(R, hoy, prev), rep = repaso(R, l);
  const otra = () => {
    const s = generaSemana(R, masDias(l, 7 * (1 + Math.floor(Math.random() * 40)))), c = {};
    for (let i = 0; i < 7; i++) { const a = masDias(l, i); if (a < hoy) continue; const n = s[masDias(Object.keys(s)[0], i)]; const m = menu(R, a), hechas = comidos(R, a); c["menu/" + a] = Object.fromEntries(SLOTS.map((x) => [x, hechas[x] ? m[x] : n[x]])); }
    di("Semana nueva", escribe(c));
  };
  return (
    <>
      <header className="cab plano"><h1>Comida</h1><Chips label="Semana" v={sem} pon={(s) => { ponS(s); ponF(s ? masDias(lunes(hoy), 7) : hoy); }} ops={[[0, "Esta semana"], [1, "La que viene"]]} /></header>
      <div className="semana">{Array.from({ length: 7 }, (_, i) => masDias(l, i)).map((x) => { const m = menu(R, x), r = rs[m.Comida]; return (
        <button type="button" key={x} aria-pressed={x === f} className={x < hoy ? "pasado" : ""} onClick={() => ponF(x)}><span>{DIAS[dow(x)].slice(0, 3)}</span><b>{deIso(x).getDate()}</b>{r && <Plato ing={{ ...r.ing, ...r.dia }} size={34} />}</button>); })}</div>
      <section className="junto"><ul className="platos">{SLOTS.map((s) => { const x = rac[s], de = prev.plan[f]?.[s]?.de; return (
        <li key={s}><button type="button" onClick={() => ponAb(s)} className={ya[s] ? "hecho" : ""}>{x ? <Plato ing={x.todo} vaso={x.r.vaso} size={56} /> : <span className="ico" />}<span><small>{s}</small><b>{x ? x.r.n : "Sin plato"}</b>{x && <small className={de === "cocinar" ? "ojo" : ""}>{Math.round(x.m.kcal)} kcal, {Math.round(x.m.p)} g de proteína{de === "congelador" || de === "nevera" ? `. Hecho, en ${de === "nevera" ? "la nevera" : "el congelador"}` : de === "cocinar" ? ". Por cocinar" : ""}</small>}</span><ChevronRight size={20} className="flecha" aria-hidden="true" /></button></li>); })}</ul>
        <Macros m={t} /></section>

      {pc.length > 0 && <section><h2>Te tocará cocinar</h2><ul className="avisos">{pc.slice(0, 4).map((c, i) => <li key={i} className={difDias(hoy, c.dia) < 1 ? "p1" : ""}><button type="button" onClick={() => cocina(c.r, c.raciones)}><span className="ico"><CookingPot size={20} /></span><span><b>{rs[c.r].n}</b><small>{cuando(c.dia, hoy).replace(/^./, (x) => x.toUpperCase())}, {c.base ? `${rs[c.r].min} min. Lo usas` : `${c.raciones} raciones en ${rs[c.r].min} min. Lo comes`} {cuando(c.para, hoy)}</small></span><ChevronRight size={20} className="flecha" aria-hidden="true" /></button></li>)}</ul></section>}

      <section className="frio"><Taperes R={R} hoy={hoy} sitio="congelador" abre={(id, s) => ponCaja([id, s])} /><Taperes R={R} hoy={hoy} sitio="nevera" abre={(id, s) => ponCaja([id, s])} />
        <button type="button" className="enlace" onClick={() => ponCaja(["", "congelador"])}><Plus size={18} />Ya tengo algo hecho en casa</button></section>

      <section><h2>Cómo va la semana</h2><ul className="metas">{rep.map((m) => <li key={m.id} className={m.ok ? "ok" : ""}><span>{m.n}</span><span className="pts" aria-hidden="true">{Array.from({ length: Math.max(m.min || m.max, m.van) }, (_, i) => <i key={i} className={i < m.van ? (m.max && i >= m.max ? "mal" : "si") : ""} />)}</span><small>{m.van} de {m.min ? `${m.min} o más` : `${m.max} como mucho`}{m.ideal ? `. Ideal: ${m.ideal}` : ""}</small></li>)}</ul>
        <p className="flojo chico">Contado en comidas y cenas. Partimos de cómo comes ahora. El ideal es el de la <a href="https://www.consumer.es/alimentacion/recomendaciones-dieteticas-cesta-basica-alimentos-saludables" target="_blank" rel="noreferrer">AESAN</a>, y nos iremos acercando.</p>
        <div className="dos"><button type="button" className="sec" onClick={otra}>Proponme otra semana</button><button type="button" className="sec" onClick={() => mide("")}><Plus size={18} />Añadir un plato mío</button></div></section>
      {ab && <HojaComida f={f} slot={ab} cerrar={() => ponAb(null)} cocina={cocina} mide={mide} />}
      {caja && <Caja R={R} caja={caja} pon={ponCaja} cerrar={() => ponCaja(null)} />}
    </>
  );
}

function Caja({ R, caja: [id, sitio], pon, cerrar }) {
  const rs = recetas(R);
  if (!id) return <Hoja titulo="¿Qué tienes hecho?" cerrar={cerrar}><ul className="platos">{Object.entries(rs).filter(([, r]) => r.tanda).map(([i, r]) => <li key={i}><button type="button" onClick={() => pon([i, "congelador"])}><Plato ing={r.ing} size={48} /><b>{r.n}</b></button></li>)}</ul></Hoja>;
  const n = (s) => tandas(R).filter((t) => t.r === id && t.sitio === s).reduce((a, t) => a + t.quedan, 0);
  return <Hoja titulo={rs[id].n} cerrar={cerrar} pie={<button type="button" className="pri" onClick={cerrar}>Listo</button>}>
    {["congelador", "nevera"].map((s) => <div className="fila" key={s}><b>{s === "nevera" ? "En la nevera" : "En el congelador"}</b><Contador label={`raciones en ${s}`} v={n(s)} pon={(x) => A.ajustaTanda(id, s, x - n(s))} /></div>)}
    <h3>En cada ración</h3><Ings ing={rs[id].ing} /></Hoja>;
}
