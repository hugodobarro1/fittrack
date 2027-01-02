import { useEffect, useMemo, useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { ChevronLeft, ChevronRight, CookingPot, Plus } from "lucide-react";
import { Contador, Corre, di, enSuSitio, fluido, Hoja, LETRA, Pestanas, Titulo, vt } from "../ui/comun.jsx";
import Dibujo, { cual } from "../ui/Dibujo.jsx";
import Congelador from "../ui/Congelador.jsx";
import { Comida as HojaComida, Extra } from "../ui/hojas.jsx";
import { generaSemana, menu, porCocinar, prever, raciones, recetas, pasado, repaso, tandas, comidos, extras, llevas, metaDia } from "../lib/motor.js";
import { macros, suma } from "../lib/nutricion.js";
import { cuando, deIso, DIAS, difDias, dow, lunes, masDias, MESES } from "../lib/fecha.js";
import { SLOTS } from "../data/recetas.js";
import { lista, val } from "../lib/registros.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import "../comida.css";

const fuera = (R, id, sitio) => tandas(R).filter((t) => t.r === id && t.sitio === sitio);
const cuantas = (n) => `${n} ${n === 1 ? "ración" : "raciones"}`;

// Lo que ya está fuera del congelador.
function Nevera({ R, hoy, abre }) {
  const rs = recetas(R), l = tandas(R).filter((t) => rs[t.r]), grupo = (s) => Object.entries(l.filter((t) => t.sitio === s).reduce((g, t) => ({ ...g, [t.r]: [...(g[t.r] || []), t] }), {})), suman = (ts) => ts.reduce((a, t) => a + t.quedan, 0);
  const nevera = grupo("nevera");
  if (!nevera.length) return null;
  return <section className="casa"><h2>Fuera, en la nevera</h2><ul>{nevera.map(([id, ts]) => { const t = ts[0], dias = difDias(hoy, masDias(t.fecha, t.desc ? 2 : 3)); return <li key={id} style={vt("nevera" + id)}><button type="button" className="que" onClick={() => abre(id)}><b className="cifra">{suman(ts)}</b><span><b>{rs[id].n}</b><small className={dias <= 0 ? "ojo" : ""}>{dias < 0 ? "Se ha pasado de días" : dias === 0 ? "Cómela hoy" : `Aguanta hasta ${cuando(masDias(hoy, dias), hoy)}`}</small></span></button></li>; })}</ul></section>;
}

// Otro menú para los días que quedan: se ve entero antes de cambiar nada.
function OtraSemana({ R, l, hoy, cerrar }) {
  const [k, ponK] = useState(1), rs = recetas(R), dias = Array.from({ length: 7 }, (_, i) => masDias(l, i)).filter((f) => f >= hoy);
  const s = useMemo(() => generaSemana(R, masDias(l, 7 * k * 3), [], true), [k]), base = Object.keys(s)[0];
  const n = (f, x) => comidos(R, f)[x] ? menu(R, f)[x] : s[masDias(base, difDias(l, f))][x];
  return <Hoja titulo="Otro menú" cerrar={cerrar} pie={<><button type="button" className="sec" onClick={() => fluido(() => ponK(k + 1), "paso")}>Ver otro</button><button type="button" className="pri" onClick={() => { di("Menú cambiado. La compra ya cuenta con él", escribe(Object.fromEntries(dias.map((f) => ["menu/" + f, Object.fromEntries(SLOTS.map((x) => [x, n(f, x)]))])))); cerrar(); }}>Usar este</button></>}>
    <p className="flojo">Así quedarían los días que faltan. Hasta que no lo elijas, no cambia nada.</p>
    <ul className="propuesta">{dias.map((f) => <li key={f}><b>{f === hoy ? "Hoy" : DIAS[dow(f)]}</b><span>{["Comida", "Cena"].map((x) => { const id = n(f, x), igual = id === menu(R, f)[x]; return <span key={x} className={igual ? "flojo" : ""}><small>{x}</small>{rs[id]?.n || "Sin plato"}</span>; })}</span></li>)}</ul></Hoja>;
}

// Todos los días en una sola lista, para leer el plan de un vistazo.
function Semana({ R, l, hoy, cerrar, abre }) {
  const rs = recetas(R), dias = Array.from({ length: 7 }, (_, i) => masDias(l, i));
  return <Hoja entera titulo={`Semana del ${deIso(l).getDate()} al ${deIso(dias[6]).getDate()}`} cerrar={cerrar}>
    <ul className="propuesta">{dias.map((f) => <li key={f}><button type="button" onClick={() => abre(f)}><b>{f === hoy ? "Hoy" : DIAS[dow(f)]}</b></button><span>{SLOTS.map((x) => <span key={x} className={f < hoy ? "flojo" : ""}><small>{x}</small><span>{rs[menu(R, f)[x]]?.n || "Sin plato"}</span></span>)}</span></li>)}</ul></Hoja>;
}

// Cuántas veces sale cada cosa en la semana, y cuánto sería lo suyo.
function Balance({ rep, cerrar }) {
  return <Hoja titulo="Cómo va la semana" cerrar={cerrar}><ul className="metas">{rep.map((m) => <li key={m.id} className={m.ok ? "ok" : ""}><span>{m.n}</span><span className="pts" aria-hidden="true">{Array.from({ length: Math.max(m.min || m.max, m.van) }, (_, i) => <i key={i} className={i < m.van ? (m.max && i >= m.max ? "mal" : "si") : ""} />)}</span><small>{m.min ? `${m.van}, mínimo ${m.min}` : `${m.van}, máximo ${m.max}`}{m.ideal ? `. Ideal: ${m.ideal}` : ""}</small></li>)}</ul>
        <p className="flojo chico">Contado en comidas y cenas. El ideal es el de la <a href="https://www.consumer.es/alimentacion/recomendaciones-dieteticas-cesta-basica-alimentos-saludables" target="_blank" rel="noreferrer">AESAN</a>; nos iremos acercando.</p></Hoja>;
}

const apuntado = (R, f) => Object.keys(comidos(R, f)).length > 0 || extras(R, f).length > 0;
const miles = (x) => Math.round(x).toLocaleString("es-ES", { useGrouping: "always" });
// Hidratos, grasa y lo que queda del día. Sin nada apuntado no se compara: sin marcar no quiere decir que no comiera.
function Resto({ R, f, hoy, t, sin }) { // sin: de algo no se saben los hidratos o la grasa, así que es un mínimo
  const o = metaDia(R, f), ll = Math.round(llevas(R, f).kcal), q = Math.round(o.kcal) - ll, para = enPausa(R, f);
  return <p className="resto">{t.c + t.g > 0 && <>{sin ? "Al menos " : ""}{Math.round(t.c)} g de hidratos y {Math.round(t.g)} g de grasa. </>}
    {f > hoy || para || !apuntado(R, f) ? null : f < hoy ? <>Apuntaste <b>{miles(ll)}</b> de {miles(o.kcal)} kcal.</> : q > 0 ? <>Llevas {miles(ll)}, te quedan <b>{miles(q)} kcal</b>.</> : <>Ya llevas {miles(ll)} de {miles(o.kcal)} kcal.</>}</p>;
}

export default function Comida({ R, hoy, ruta, cocina, mide }) {
  const ve = ruta.slice(7) || "menu", [bal, ponB] = useState(false);
  const [ex, ponEx] = useState(null), [sem, ponS] = useState(0), l = masDias(lunes(hoy), sem * 7), [f, ponF] = useState(hoy), [ab, ponAb] = useState(null), [caja, ponCaja] = useState(null), [otra, ponO] = useState(false), [toda, ponT] = useState(false);
  // Con la app abierta desde ayer, lo que marcaras iría a ayer. Si estás a mitad de apuntar algo, no se mueve.
  useEffect(() => { if (!ab && !ex && !otra) { ponS(0); ponF(hoy); } }, [hoy]);
  const rs = recetas(R), rac = raciones(R, f), ya = comidos(R, f), mas = extras(R, f), sin = f < hoy && !val(R, "menu/" + f), t = suma([...SLOTS.map((s) => (ya[s] || (!sin && rac[s]))?.m).filter(Boolean), ...mas]);
  const prev = prever(R, hoy, 14), pc = porCocinar(R, hoy, prev), rep = repaso(R, l), mios = lista(R, "receta/").filter((r) => rs[r.id].n && !r.base);
  const mueve = (n) => fluido(() => { ponS(sem + n); ponF(sem + n ? masDias(f, n * 7) : hoy); }, "paso", n < 0 ? "izquierda" : "derecha");
  const pc1 = pc.filter((c) => difDias(hoy, c.dia) <= 7).slice(0, 4);
  return (
    <>
      <header className="cab plano"><Titulo sub={enPausa(R, hoy) && "En pausa"}>Comida</Titulo><span className="viva"><Dibujo de="olla" size={62} grueso={1.5} vivo /></span></header>
      <Pestanas label="Ver" v={ve} pon={(x) => enSuSitio(x === "menu" ? "comida" : "comida-" + x)} ops={[["menu", "Menú"], ["casa", "En casa"], ["cocinar", "Cocinar", , pc1.some((c) => difDias(hoy, c.dia) < 1)]]} />
      {ve === "menu" && <><div className="cualsem"><b>{sem === 0 ? "Esta semana" : sem === 1 ? "La semana que viene" : `Del ${deIso(l).getDate()} al ${deIso(masDias(l, 6)).getDate()} de ${MESES[deIso(masDias(l, 6)).getMonth()]}`}</b><span className="lados"><button type="button" className="redondo" aria-label="Semana anterior" disabled={sem <= -52} onClick={() => mueve(-1)}><ChevronLeft size={20} strokeWidth={1.5} /></button><button type="button" className="redondo" aria-label="Semana siguiente" disabled={sem >= 1} onClick={() => mueve(1)}><ChevronRight size={20} strokeWidth={1.5} /></button></span></div>
      <div className="semana">{Array.from({ length: 7 }, (_, i) => masDias(l, i)).map((x) => <button type="button" key={x} aria-pressed={x === f} aria-label={`${DIAS[dow(x)]} ${deIso(x).getDate()}${apuntado(R, x) ? ", con comida apuntada" : ""}`} className={(x < hoy ? "pasado " : "") + (x === hoy ? "hoy " : "") + (apuntado(R, x) ? "con" : "")} onClick={() => fluido(() => ponF(x), "paso", x < f ? "izquierda" : "derecha")}><span>{LETRA[dow(x)]}</span><b>{deIso(x).getDate()}</b></button>)}</div>
      <section className="junto dia1">{sin && !apuntado(R, f) ? <p className="flojo">De este día no hay nada guardado.</p> : <><p className="total"><b><Corre v={Math.round(t.kcal)} /></b> kcal{t.p > 0 && <span><b><Corre v={Math.round(t.p)} /></b> g de proteína</span>}</p>
        <Resto R={R} f={f} hoy={hoy} t={t} sin={[...Object.values(ya).map((x) => x.m), ...mas].some((x) => !Number.isFinite(x.c) || !Number.isFinite(x.g))} /></>}
        <ul className="platos">{SLOTS.filter((s) => !sin || ya[s]).map((s) => { const x = rac[s], de = prev.plan[f]?.[s]?.de; return (
        <li key={s}><button type="button" onClick={() => ponAb(s)} className={ya[s] ? "hecho" : ""}><Dibujo key={x?.id} de={ya[s] && !ya[s].r ? "plato" : cual(x?.r)} size={54} grueso={1.8} /><span><small>{s}</small><b>{ya[s] && !ya[s].r ? ya[s].n : x ? x.r.n : "Sin plato"}</b>{x && <small className={de === "cocinar" ? "ojo" : ""}>{Math.round((ya[s]?.m || x.m).kcal)} kcal{de === "congelador" ? ", en el congelador" : de === "nevera" ? ", en la nevera" : de === "cocinar" ? ", por cocinar" : ""}</small>}</span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></button></li>); })}</ul>
        {mas.length > 0 && <ul className="ademas" aria-label="Además del menú">{mas.map((e) => { const k = `extra/${f}/${e.id}`; return <li key={e.id}><button type="button" className="que" onClick={() => ponEx(k)}><b>{e.n}</b><small>{Math.round(e.kcal)} kcal{Number.isFinite(e.p) ? `, ${Math.round(e.p)} g de proteína` : ""}</small></button><button type="button" className="quita" aria-label={`Quitar ${e.n}`} onClick={() => fluido(() => di("Quitado", escribe({ [k]: null })))}>Quitar</button></li>; })}</ul>}
        {f <= hoy && <button type="button" className="enlace" onClick={() => ponEx("nuevo")}><Plus size={18} />Añadir otra cosa que {f === hoy ? "has comido" : "comiste"}</button>}
        {val(R, "menu/" + l) && <div className="menu"><button type="button" onClick={() => ponT(true)}><b>Ver la semana entera</b><small>Todos los días en una lista</small></button>{sem >= 0 && <button type="button" onClick={() => ponO(true)}><b>Ver otro menú</b><small>Para {sem ? "la semana que viene" : "esta semana"}. No cambia nada hasta que lo elijas</small></button>}<button type="button" onClick={() => ponB(true)}><b>Cómo va la semana</b><small>{rep.filter((m) => m.ok).length} de {rep.length} metas: legumbre, pescado, carne…</small></button></div>}</section></>}

      {ve === "casa" && <><Congelador R={R} hoy={hoy} /><Nevera R={R} hoy={hoy} abre={ponCaja} /></>}

      {ve === "cocinar" && <>{!pc1.length && <p className="vacio"><b>Nada que cocinar.</b>Con lo que hay hecho llegas a los próximos 7 días.</p>}
      {pc1.length > 0 && <section><h2>Te tocará cocinar</h2><ul className="avisos">{pc1.map((c, i) => <li key={i} className={difDias(hoy, c.dia) < 1 ? "p1" : ""}><button type="button" onClick={() => cocina(c.r, c.raciones)}><CookingPot size={22} strokeWidth={1.7} /><span><b>{rs[c.r].n}</b><small>{cuando(c.dia, hoy).replace(/^./, (x) => x.toUpperCase())}, {rs[c.r].min} min{c.base ? "" : `, ${cuantas(c.raciones)}`}{rs[c.r].remojo ? ". En remojo la noche antes" : ""}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></button></li>)}</ul></section>}

      <section>{!mios.length && <><h2>Tus platos</h2><p className="flojo">Añade los que haces tú, con las calorías que quieras ponerles. Luego los eliges en cualquier comida.</p></>}
        {mios.length > 0 && <details className="mas3"><summary>Tus platos ({mios.length})</summary><ul className="platos">{mios.map((r) => { const x = rs[r.id], m = x.m || macros({ ...x.ing, ...x.dia }); return <li key={r.id}><button type="button" onClick={() => mide(r.id)}><Dibujo de={cual(x)} size={44} /><span><b>{x.n}</b><small>{miles(m.kcal)} kcal{Number.isFinite(m.p) ? `, ${Math.round(m.p)} g de proteína` : ""}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></button></li>; })}</ul></details>}
        <button type="button" className="enlace" onClick={() => mide("")}><Plus size={18} />Añadir un plato mío</button></section></>}

      {ab && <HojaComida f={f} slot={ab} cerrar={() => ponAb(null)} cocina={cocina} mide={mide} />}
      {ex && <Extra key={ex} f={f} edita={ex === "nuevo" ? undefined : ex} cerrar={() => ponEx(null)} />}
      {caja !== null && <Caja R={R} id={caja} hoy={hoy} cerrar={() => ponCaja(null)} />}
      {toda && <Semana R={R} l={l} hoy={hoy} cerrar={() => ponT(false)} abre={(d) => { ponT(false); ponF(d); }} />}
      {bal && <Balance rep={rep} cerrar={() => ponB(false)} />}
      {otra && <OtraSemana R={R} l={l} hoy={hoy} cerrar={() => ponO(false)} />}
    </>
  );
}

function Caja({ R, id, hoy, cerrar }) {
  const l = fuera(R, id, "nevera"), n = l.reduce((a, t) => a + t.quedan, 0), sirve = l.find((t) => !t.desc && !pasado(t, hoy)); // lo descongelado o viejo no se congela
  return <Hoja titulo={recetas(R)[id].n} cerrar={cerrar} pie={<button type="button" className="pri" onClick={cerrar}>Listo</button>}><p className="flojo">Lo que te comas del menú se resta solo.</p>
    <div className="fila"><b>En la nevera</b><Contador label="raciones en la nevera" v={n} pon={(x) => A.ajustaTanda(id, "nevera", x - n)} /></div>
    {sirve && <button type="button" className="enlace" onClick={() => { cerrar(); fluido(() => di("Al congelador", A.congela(sirve.id))); }}>Congelar</button>}</Hoja>;
}
