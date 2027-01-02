import { useMemo, useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { ChevronRight } from "lucide-react";
import { di, fluido, Hoja, ir as va } from "../ui/comun.jsx";
import { val } from "../lib/registros.js";
import Figura from "../ui/Figura.jsx";
import Grafica, { corta, num } from "../ui/Grafica.jsx";
import { cintas, ejercicio, horario, metasEntreno, sesiones, tocaEntreno } from "../lib/motor.js";
import { objetivos, pesos } from "../lib/nutricion.js";
import { cambio, comoVas, desdeLaOtra, diasComidos, fuerza, mantenimiento, mediaComida, PLAZOS, porSemanas, suaviza } from "../lib/progreso.js";
import { cuando, deIso, lunes, masDias, MESES } from "../lib/fecha.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import { Pesar } from "../ui/hojas.jsx";
import { kgs } from "./Entreno.jsx";
import "../progreso.css";

const dia = (f) => `${deIso(f).getDate()} de ${MESES[deIso(f).getMonth()]}`, semanaDel = (x) => (x.va ? "esta semana, a medias" : `semana del ${corta(x.f)}`);
const Plazo = ({ v, pon }) => <div className="plazo" role="group" aria-label="Cuánto tiempo">{PLAZOS.map(([n, t]) => <button type="button" key={n} aria-pressed={v === n} onClick={() => pon(n)}>{t}</button>)}</div>;

function Resumen({ R, hoy, ve }) {
  const h = sesiones(R), ci = cintas(R), l = lunes(hoy), HR = horario(R), M = metasEntreno(R, hoy), [ses, ponS] = useState(null), [todos, ponT] = useState(false), pe = pesos(R);
  const F = fuerza(R, masDias(hoy, -90)).map(cambio).filter(Boolean), sube = F.filter((x) => x.a > x.de).length, c = mediaComida(diasComidos(R, hoy, 28).filter((x) => x.todo));
  const Fila = (s) => <li key={s.id}><button type="button" onClick={() => ponS(s)}><span><b>{s.nombre}</b><small>{dia(s.fecha)}, {s.min} min{s.marcas?.length ? `. Récord en ${s.marcas.join(", ")}` : ""}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" /></button></li>;
  const ir = [pe.length && ["Peso", `${num(pe.at(-1).kg, 2)} kg`, desdeLaOtra(R, hoy) || cuando(pe.at(-1).fecha, hoy)], F.length && ["Fuerza", sube ? `Subes en ${sube} de ${F.length} ejercicios` : "De momento, igual", "En los últimos 3 meses"], c && ["Comida", `${num(c.kcal, 0)} kcal al día`, `Media de ${c.dias} ${c.dias > 1 ? "días completos" : "día completo"} en 4 semanas`]].filter(Boolean);
  return <>
    <section><h2>Esta semana</h2><ol className="semana7">{["L", "M", "X", "J", "V", "S", "D"].map((d, i) => { const f = masDias(l, i), ok = [...h, ...ci].some((s) => s.fecha === f), t = !enPausa(R, f) && (tocaEntreno(R, f) || HR.diasCinta.includes(i)); return <li key={i} className={(ok ? "ok" : t ? "toca" : "") + (f === hoy ? " hoy" : "")}><i /><span>{d}</span></li>; })}</ol><button type="button" className="enlace" onClick={() => va("repaso")}>Ver el repaso de la semana</button></section>
    {ir.length > 0 && <section className="junta1"><ul className="lista">{ir.map(([id, a, b]) => <li key={id}><button type="button" onClick={() => ve(id)}><span><b>{a}</b><small>{b}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" /></button></li>)}</ul></section>}
    {M.length > 0 && <section><h2>Tus metas</h2><ul className="hitos">{M.map((m) => <li key={m.n}><div className="fila"><b>{m.n}</b><small>{m.parte >= 1 ? `Conseguida${m.u === "esta semana" ? " esta semana" : ""}` : m.va ? `${num(m.va, 2)} de ${num(m.fin, 2)} ${m.u}` : "Sin datos todavía"}</small></div><span><i style={{ width: `${m.parte * 100}%` }} /></span></li>)}</ul></section>}
    {h.length > 0 && <section><h2>Últimos entrenos</h2><ul className="lista">{h.slice(-3).reverse().map(Fila)}</ul>{h.length > 3 && <button type="button" className="enlace" onClick={() => ponT(true)}>Ver todos</button>}</section>}
    {!h.length && !ir.length && <p className="flojo">Después de tu primer entreno o tu primer pesaje verás aquí cómo avanzas.</p>}
    {todos && !ses && <Hoja titulo="Tus entrenos" cerrar={() => ponT(false)}><ul className="lista">{h.slice(-100).reverse().map(Fila)}</ul></Hoja>}
    {ses && <Hoja titulo={ses.nombre} cerrar={() => ponS(null)} pie={<button type="button" className="sec peligro" onClick={() => { di("Entreno borrado", escribe({ ["sesion/" + ses.id]: null })); ponS(null); }}>Borrar</button>}><p className="flojo">{dia(ses.fecha)}, {ses.min} min</p><ul className="ejs">{ses.ejercicios.map((e) => <li key={e.n}><Figura n={e.n} size={56} /><span><b>{e.n}</b><small>{e.series.map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</small></span></li>)}</ul></Hoja>}
  </>;
}

function Fuerza({ R, hoy, plazo, sem }) {
  const [ver, ponV] = useState("Dominadas"), rec = A.records(R), nombres = fuerza(R).map((x) => x.n), d0 = masDias(hoy, -plazo), L = fuerza(R, d0), cual = nombres.includes(ver) ? ver : L[0]?.n || nombres[0], x = L.find((y) => y.n === cual), c = x && cambio(x), bw = cual && ejercicio(R, cual).bw;
  const pe = pesos(R).filter((p) => p.fecha >= d0), lleno = sem.some((w) => w.series);
  if (!cual) return <section className="junta1"><p className="flojo">Después de tu primer entreno verás aquí cuánto subes.</p></section>;
  return <section className="junta1"><label className="oculto" htmlFor="ej-ver">Ejercicio</label><select id="ej-ver" value={cual} onChange={(e) => ponV(e.target.value)}>{nombres.map((n) => <option key={n}>{n}</option>)}</select>
    {c ? <><Grafica key={cual + plazo} pts={x.puntos} fina={bw ? null : x.puntos.map((p) => ({ f: p.f, y: p.kg }))} u={x.u === "kg" ? "kg" : x.u} />
      {bw ? null : <p className="claves"><span><i />Lo que podrías levantar una vez</span><span><i className="f" />Lo que has levantado</span></p>}
      <p className="vas">{c.a > c.de ? `Has subido ${num(c.a - c.de)} ${x.u} desde ${cuando(x.puntos[0].f, hoy)}.` : c.a < c.de ? `Estás ${num(c.de - c.a)} ${x.u} por debajo de ${cuando(x.puntos[0].f, hoy)}.` : `Igual que ${cuando(x.puntos[0].f, hoy)}.`}{pe.length > 1 && pe[0].kg !== pe.at(-1).kg ? ` Tu peso ha pasado de ${num(pe[0].kg, 2)} a ${num(pe.at(-1).kg, 2)} kg.` : ""}</p></>
      : <p className="flojo vas">{x ? "Con dos entrenos dibujo la línea." : "En este tiempo no lo has hecho."}</p>}
    {rec[cual] && <p className="flojo">Tu mejor marca: {kgs(rec[cual], bw)}{bw || !rec[cual].kg ? ` ${x?.u === "segundos" ? "segundos" : "repeticiones"}` : ""}, {cuando(rec[cual].fecha, hoy)}.</p>}
    {lleno && <><h2>Semana a semana</h2><Grafica key={"s" + plazo} barras alto={104} pts={sem.map((w) => ({ f: w.l, y: w.series, va: w.va }))} u="series" dice={semanaDel} d={0} />
      {sem.some((w) => w.kg) && <><h2>Kilos movidos</h2><Grafica key={"k" + plazo} barras alto={104} pts={sem.map((w) => ({ f: w.l, y: w.kg, va: w.va }))} u="kg" dice={semanaDel} d={0} /><p className="flojo chico">Peso por repeticiones, sin contar el calentamiento ni tu propio cuerpo.</p></>}</>}
  </section>;
}

function Peso({ R, hoy, plazo }) {
  const pe = pesos(R), p = pe.filter((x) => x.fecha >= masDias(hoy, -plazo) && x.fecha <= hoy), [h, ponH] = useState(null), v = comoVas(R, hoy), o = objetivos(R), meta = val(R, "cfg/perfil", {}).meta, u = pe.at(-1);
  const falta = meta && u ? Math.round((meta - u.kg) * 10) / 10 : 0, cerca = meta && p.length && Math.min(...p.map((x) => Math.abs(x.kg - meta))) < 2, otra = desdeLaOtra(R, hoy), llega = o.sentido === 0;
  const Fila = (x) => <li key={x.fecha}><button type="button" onClick={() => ponH({ f: x.fecha, todos: h?.todos })}><b>{num(x.kg, 2)} kg</b><small className="fecha">{x.cintura ? `cintura ${num(x.cintura)} cm, ` : ""}{x.fecha === hoy ? "hoy" : dia(x.fecha)}</small><ChevronRight size={18} strokeWidth={1.7} style={{ margin: 0 }} className="flecha" /></button></li>;
  return <section className="junta1">
    {p.length > 1 ? <><Grafica key={plazo} pts={p.map((x) => ({ f: x.fecha, y: x.kg }))} linea={suaviza(p)} meta={cerca ? meta : null} u="kg" d={2} /><p className="claves"><span><i />Tu tendencia</span>{cerca && <span><i className="g" />Tu objetivo, {num(meta)} kg</span>}</p></> : pe.length > 0 && <p className="flojo">{p.length ? "Con otro pesaje dibujo la línea." : "En este tiempo no te has pesado."}</p>}
    <p className="vas">{pe.length ? v.dice : "Pésate una vez por semana y ajusto las calorías a cómo responde tu cuerpo."}</p>{pe.length > 0 && v.pero && <p className="flojo">{v.pero}</p>}
    {u && (otra || meta) && <p className="flojo">{otra ? `${otra}. ` : ""}{!meta ? "" : llega ? "Estás en tu objetivo." : `Te ${Math.abs(falta) === 1 ? "falta" : "faltan"} ${num(Math.abs(falta))} kg para ${num(meta)}.`}</p>}
    <div className="fila tit"><h2>Pesajes</h2><button type="button" className="sec" onClick={() => ponH({ f: null })}>Pesarme</button></div>
    {pe.length > 0 && <ul className="lista pesajes">{pe.slice(-4).reverse().map(Fila)}</ul>}{pe.length > 4 && <button type="button" className="enlace" onClick={() => ponH({ todos: true })}>Ver todos</button>}
    {h && "f" in h ? <Pesar key={h.f} fecha={h.f} cerrar={() => ponH(h.todos ? { todos: true } : null)} /> : h?.todos && <Hoja titulo="Tus pesajes" cerrar={() => ponH(null)}><p className="flojo">Toca uno para corregirlo o borrarlo.</p><ul className="lista pesajes">{[...pe].reverse().map(Fila)}</ul></Hoja>}
  </section>;
}

function Comida({ R, hoy, plazo, sem }) {
  const c = mediaComida(diasComidos(R, hoy, plazo).filter((x) => x.todo)), m = mantenimiento(R, hoy), o = objetivos(R), W = sem.slice(Math.max(0, sem.findIndex((w) => w.dias))), dice = (x) => `${semanaDel(x)}${x.n ? `, ${x.n} ${x.n > 1 ? "días" : "día"}` : ""}`;
  if (!c) return <section className="junta1"><p className="flojo">Cuando marques un día entero, aquí verás lo que comes de media. Los días a medias no cuentan, porque parecería que comes menos.</p></section>;
  return <section className="junta1"><p className="vas">Comes {num(c.kcal, 0)} kcal y {c.p} g de proteína al día.</p><p className="flojo">Media de {c.dias} {c.dias > 1 ? "días" : "día"} con todo marcado. Los días a medias no cuentan.</p>
    {m && <p className="vas">Comiendo unas {num(m.kcal, 0)} kcal te mantienes.</p>}{m && <p className="flojo">Sale de lo que has comido y pesado en las últimas 4 semanas. Es orientativo y no cambia tu plan.</p>}
    <h2>Calorías</h2><Grafica key={"c" + plazo} barras alto={124} meta={o.kcal} pts={W.map((w) => ({ f: w.l, y: w.kcal, va: w.va, n: w.dias }))} u="kcal" dice={dice} d={0} />
    <h2>Proteína</h2><Grafica key={"p" + plazo} barras alto={124} meta={o.prot} pts={W.map((w) => ({ f: w.l, y: w.p, va: w.va, n: w.dias }))} u="g" dice={dice} d={0} />
    <p className="claves"><span><i className="g" />Tu objetivo de ahora: {num(o.kcal, 0)} kcal y {o.prot} g</span></p>
  </section>;
}

export default function Progreso({ R, hoy }) {
  const [t, pon] = useState("Resumen"), [plazo, ponP] = useState(91), sem = useMemo(() => (t === "Fuerza" || t === "Comida" ? porSemanas(R, hoy, plazo) : []), [R, hoy, plazo, t]), ve = (x) => fluido(() => pon(x), "pestana"), p = { R, hoy, plazo, sem };
  return <><div className="chips trozos" role="group" aria-label="Qué ver">{["Resumen", "Fuerza", "Peso", "Comida"].map((x) => <button type="button" key={x} aria-pressed={t === x} onClick={() => ve(x)}>{x}</button>)}</div>
    {t !== "Resumen" && <section className="junta1"><Plazo v={plazo} pon={ponP} /></section>}
    {t === "Resumen" ? <Resumen R={R} hoy={hoy} ve={ve} /> : t === "Fuerza" ? <Fuerza {...p} /> : t === "Peso" ? <Peso {...p} /> : <Comida {...p} />}</>;
}
