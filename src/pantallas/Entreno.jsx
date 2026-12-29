import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CirclePlay, Plus, Trophy } from "lucide-react";
import { Chips, di, Hoja, Icono, Tic, useAhora } from "../ui/comun.jsx";
import { val } from "../lib/registros.js";
import CintaViva, { TocaCinta } from "../ui/Cinta.jsx";
import { cinta, cintas, tocaCinta, biblioteca, colorEj, ejercicio, horario, pauta, metasEntreno, planEntreno, sesiones, siguienteSesion, tocaEntreno } from "../lib/motor.js";
import { objetivos, pesos } from "../lib/nutricion.js";
import { cuando, deIso, lunes, masDias, MESES } from "../lib/fecha.js";
import { COLOR_MUSCULO, COOLDOWN_STEPS, TIPO_SERIE, WARMUP_STEPS } from "../data/ejercicios.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import { Pesar } from "../ui/hojas.jsx";

export const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const kgs = (s, bw) => (bw && !s.kg ? `${s.reps}` : `${String(s.kg).replace(".", ",")} kg × ${s.reps}`);
const video = (n) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(n + " técnica correcta");

export function Curva({ pts, meta, alto = 130 }) {
  if (pts.length < 2) return <p className="flojo">Con dos registros dibujo la curva.</p>;
  const ys = [...pts.map((p) => p.y), ...(meta ? [meta] : [])], a = Math.min(...ys), b = Math.max(...ys), r = b - a || 1;
  const X = (i) => 8 + (i / (pts.length - 1)) * 300, Y = (y) => 16 + (1 - (y - a) / r) * (alto - 32), u = pts[pts.length - 1];
  return <svg className="curva" viewBox={`0 0 360 ${alto}`} role="img" aria-label={`De ${pts[0].y} a ${u.y}`}>
    {meta && <><path d={`M8 ${Y(meta)}H308`} stroke="var(--flojo)" strokeDasharray="3 5" /><text x="314" y={Y(meta) + 5}>{meta}</text></>}
    <path d={"M" + pts.map((p, i) => `${X(i)} ${Y(p.y)}`).join("L")} fill="none" stroke="var(--tomate)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={X(pts.length - 1)} cy={Y(u.y)} r="5" fill="var(--tomate)" />{(!meta || Math.abs(Y(meta) - Y(u.y)) > 18) && <text className="ult" x="314" y={Y(u.y) + 5}>{String(u.y).replace(".", ",")}</text>}</svg>;
}

export function Descanso({ v, grande }) {
  useAhora(500);
  const q = v.descanso ? Math.ceil((v.descanso - Date.now()) / 1000) : 0, tot = (v.total || 90000) / 1000;
  useEffect(() => { if (q === 0 && v.descanso && Date.now() - v.descanso < 1500) navigator.vibrate?.([200, 100, 200]); }, [q]);
  if (q <= 0) return null;
  return <div className={"descanso" + (grande ? " g" : "")} role="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" className="v" strokeDasharray={`${(Math.min(1, q / tot)) * 276.5} 277`} transform="rotate(-90 50 50)" /></svg><b>{reloj(q)}</b><span>Descansa</span>
    {v.hecha && v.ejercicios[v.hecha[0]]?.series[v.hecha[1]]?.t !== "aprox" && <div className="rir" role="group" aria-label="Cuántas más te salían"><span>¿Cuántas más te salían?</span>{[0, 1, 2, 3].map((n) => <button type="button" key={n} aria-pressed={v.ejercicios[v.hecha[0]].series[v.hecha[1]].rir === n} onClick={() => A.vivo((x) => { x.ejercicios[x.hecha[0]].series[x.hecha[1]].rir = n; return x; })}>{n === 3 ? "3+" : n}</button>)}</div>}
    <button type="button" onClick={() => A.vivo((x) => ({ ...x, descanso: (x.descanso || Date.now()) + 30000 }))}>+30 s</button><button type="button" onClick={() => A.vivo((x) => ({ ...x, descanso: null }))}>Saltar</button></div>;
}

function Guia({ que, cerrar }) {
  const pasos = que === "calienta" ? WARMUP_STEPS : COOLDOWN_STEPS;
  return <Hoja titulo={que === "calienta" ? "Calienta 5 minutos" : "Estira 5 minutos"} cerrar={cerrar}>{pasos.map((p) => <div className="guia" key={p.name}><b>{p.name}</b><small>{p.duration}</small><p>{p.desc}</p></div>)}</Hoja>;
}

function Vivo({ R, v }) {
  const [guia, ponG] = useState(null), [mas, ponM] = useState(false), [fin, ponF] = useState(false), ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], L = ejercicio(R, e.n), P = pauta(R, v.nombre, e.n);
  const ult = A.ultimaVez(R, e.n), hechas = v.ejercicios.flatMap((x) => x.series).filter((s) => s.ok).length, tot = v.ejercicios.flatMap((x) => x.series).length;
  useAhora(15000);
  const num = (k, si) => (ev) => { const n = parseFloat(ev.target.value.replace(",", ".")); A.serie(ej, si, { [k]: Number.isFinite(n) ? n : null }); };
  return (
    <>
      <header className="cab plano"><h1>{v.nombre}<small>{Math.max(0, Math.round((Date.now() - v.ini) / 6e4))} min, {hechas} de {tot} series</small></h1><button type="button" className="sec" onClick={() => ponF(true)}>Terminar</button></header>
      <div className="tira">{v.ejercicios.map((x, i) => <button type="button" key={i} aria-label={x.n} aria-pressed={i === ej} style={{ "--c": COLOR_MUSCULO[x.m] }} onClick={() => A.vivo((y) => ({ ...y, ej: i }))}><i style={{ height: `${(x.series.filter((s) => s.ok).length / x.series.length) * 100}%` }} /></button>)}</div>
      <section className="ejer" style={{ "--c": COLOR_MUSCULO[e.m] }}>
        <div className="fila"><button type="button" className="redondo" aria-label="Anterior" disabled={!ej} onClick={() => A.vivo((y) => ({ ...y, ej: ej - 1 }))}><ChevronLeft /></button><h2>{e.n}<small>{e.m}{ult ? `. Última vez: ${ult.map((s) => kgs(s, L.bw)).join(", ")}` : ". Primera vez"}</small></h2><button type="button" className="redondo" aria-label="Siguiente" disabled={ej === v.ejercicios.length - 1} onClick={() => A.vivo((y) => ({ ...y, ej: ej + 1 }))}><ChevronRight /></button></div>
        <table className="series"><thead><tr><th>Serie</th>{!L.bw && <th>kg</th>}<th>{e.n === "Plancha" ? "Segundos" : "Repes"}</th><th><span className="oculto">Hecha</span></th></tr></thead><tbody>{e.series.map((s, si) => { const g = A.sugiere(R, e.n, si); return (
          <tr key={ej + "-" + si} className={s.ok ? "hecho" : ""}><td className={s.t}>{TIPO_SERIE[s.t] === "Serie" ? si + 1 : TIPO_SERIE[s.t]}</td>{!L.bw && <td><input id={`kg-${ej}-${si}`} key={`k${s.kg}`} aria-label={`Kilos, serie ${si + 1}`} inputMode="decimal" defaultValue={s.kg ?? ""} placeholder={String((e.series[si - 1]?.t === s.t ? e.series[si - 1]?.kg : null) ?? g.kg ?? "0").replace(".", ",")} onBlur={num("kg", si)} /></td>}<td><input id={`re-${ej}-${si}`} key={`r${s.reps}`} aria-label={`Repeticiones, serie ${si + 1}`} inputMode="numeric" defaultValue={s.reps ?? ""} placeholder={g.reps} onBlur={num("reps", si)} /></td>
            <td><Tic ok={s.ok} label={`Serie ${si + 1} hecha`} onClick={() => A.serie(ej, si, { ok: !s.ok })} /></td></tr>); })}</tbody></table>
        <button type="button" className="enlace" onClick={() => A.vivo((y) => { y.ejercicios[ej].series.push({ t: y.ejercicios[ej].series.at(-1)?.t || "normal", kg: null, reps: null, ok: false }); return y; })}><Plus size={18} />Otra serie</button>
        {A.sugiere(R, e.n, 0).sube && <p className="sube">La última vez llegaste al tope de repeticiones. Hoy sube el peso, lo mínimo que te permitan los discos.</p>}
        <p className="lema">{P.nota && P.nota + " "}{planEntreno(R).F.lema}</p>
        <h3>Técnica</h3><ul className="cues">{L.cues.map((c) => <li key={c}>{c}</li>)}</ul>
        <a className="enlace" href={video(e.n)} target="_blank" rel="noreferrer"><CirclePlay size={18} />Ver en vídeo</a>
      </section>
      <Descanso v={v} />
      <div className="dos"><button type="button" className="sec" onClick={() => ponG("calienta")}>Calentar</button><button type="button" className="sec" onClick={() => ponG("estira")}>Estirar</button></div>
      <button type="button" className="enlace" onClick={() => ponM(true)}><Plus size={18} />Añadir ejercicio</button>
      {guia && <Guia que={guia} cerrar={() => ponG(null)} />}
      {mas && <Hoja titulo="Añadir ejercicio" cerrar={() => ponM(false)}><ul className="platos">{biblioteca(R).filter((x) => !v.ejercicios.some((y) => y.n === x.name)).map((x) => <li key={x.name}><button type="button" onClick={() => { A.vivo((y) => ({ ...y, ej: y.ejercicios.length, ejercicios: [...y.ejercicios, A.nuevoEjercicio(x.name, v.nombre)] })); ponM(false); }}><i className="mus" style={{ background: COLOR_MUSCULO[x.muscle] }} /><span><b>{x.name}</b><small>{x.muscle}</small></span></button></li>)}</ul></Hoja>}
      {fin && <Hoja titulo="¿Terminas aquí?" cerrar={() => ponF(false)} pie={<><button type="button" className="sec peligro" onClick={() => { di("Entreno descartado", escribe({ vivo: null })); }}>Descartar</button><button type="button" className="pri" disabled={!hechas} onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}>Guardar entreno</button></>}><p className="grande">{hechas} de {tot} series</p><p className="flojo">Se guardan solo las series marcadas.</p></Hoja>}
    </>
  );
}

export default function Entreno({ R, hoy }) {
  const v = val(R, "vivo"), h = sesiones(R), sig = siguienteSesion(R), [el, ponE] = useState(null), [ver, ponV] = useState("Dominadas"), [ses, ponS] = useState(null), [peso, ponP] = useState(false);
  if (v) return <Vivo R={R} v={v} />;
  if (val(R, "corriendo")) return <CintaViva R={R} />;
  const ci = cintas(R), hayCinta = horario(R).diasCinta.length > 0, cintaHoy = tocaCinta(R, hoy) && !ci.some((c) => c.fecha === hoy);
  const n = planEntreno(R).sesiones[el] ? el : sig, rec = A.records(R), hechos = Object.keys(rec), cual = hechos.includes(ver) ? ver : hechos[0];
  const pts = h.flatMap((s) => { const e = s.ejercicios.find((x) => x.n === cual); return e ? [{ y: Math.max(...e.series.map((x) => (ejercicio(R, cual).bw ? x.reps : x.kg))) }] : []; });
  let prox = hoy; for (let i = 0; i < 8 && (!tocaEntreno(R, prox) || h.some((s) => s.fecha === prox)); i++) prox = masDias(prox, 1);
  const l = lunes(hoy), estas = [...h, ...ci].filter((s) => s.fecha >= l).length, quiero = horario(R).diasEntreno.length + horario(R).diasCinta.length;
  const vol = {}; h.filter((s) => s.fecha >= l).forEach((s) => s.ejercicios.forEach((e) => { vol[e.m] = (vol[e.m] || 0) + e.series.length; }));
  const PL = planEntreno(R), F = PL.F, fi = PL.fase;
  const pe = pesos(R), o = objetivos(R);
  return (
    <>
      <header className="cab plano"><h1>Entreno<small>{estas} de {quiero} esta semana</small></h1></header>
      {cintaHoy && <TocaCinta R={R} cuando="Hoy toca" />}
      <section className="sesion"><em>{h.some((s) => s.fecha === hoy) ? "Hoy ya has entrenado" : `Te toca ${cuando(prox, hoy)}`}</em><strong>{n}</strong><p>{F.n}, unos {F.min} min. {F.lema}</p>
        <ul>{PL.sesiones[n].map((x) => x.n || x).map((e) => <li key={e}><i style={{ background: colorEj(R, e) }} />{e}</li>)}</ul>
        <button type="button" className="pri" onClick={() => A.empieza(n)}>Empezar</button>{prox === hoy && <button type="button" className="mueve" onClick={() => { const { d, antes } = A.mueveEntreno(hoy); di(`Lo dejamos para ${cuando(d, hoy)}`, antes); }}>Hoy no puedo, muévelo</button>}</section>
      <Chips label="Sesión" v={n} pon={ponE} ops={Object.keys(PL.sesiones).map((x) => [x, x])} />
      {hayCinta && !cintaHoy && <section><div className="fila tit"><h2>Cinta</h2><button type="button" className="sec" onClick={A.empiezaCinta}>Empezar</button></div><p className="flojo">{cinta(R).sub}. {ci.length ? `Llevas ${ci.length}.` : "Aún no has hecho ninguna."}</p></section>}
      <section><h2>Tu plan</h2><ol className="fases">{Object.entries(PL.fases).map(([i, f]) => <li key={i}><button type="button" aria-pressed={i === fi} onClick={() => di(`Fase: ${f.n}`, escribe({ "cfg/entreno": { ...val(R, "cfg/entreno", {}), fase: i } }))}><b>{f.n}</b><small>{f.dura ? `${f.dura} sesiones. ` : ""}{f.lema}</small></button></li>)}</ol><p className="flojo">{PL.notas || "Las fases pasan solas al completar sus sesiones. Si quieres cambiar antes, toca la que quieras."}</p></section>
      {Object.keys(vol).length > 0 && <section><h2>Series por músculo esta semana</h2><ul className="vol">{Object.entries(vol).sort((a, b) => b[1] - a[1]).map(([m, x]) => <li key={m}><span>{m}</span><span><i style={{ width: `${Math.min(100, (x / 12) * 100)}%`, background: COLOR_MUSCULO[m] }} /></span><b>{x}</b></li>)}</ul></section>}
      {metasEntreno(R, hoy).length > 0 && <section><h2>Tus metas</h2><ul className="hitos">{metasEntreno(R, hoy).map((m) => <li key={m.n}><div className="fila"><b>{m.n}</b><small>{m.va ? `${String(m.va).replace(".", ",")} de ${m.fin} ${m.u}` : "Sin datos todavía"}</small></div><span><i style={{ width: `${m.parte * 100}%` }} /></span></li>)}</ul></section>}
      <section><h2>Tu progreso</h2>{hechos.length ? <><label className="oculto" htmlFor="ej-ver">Ejercicio</label><select id="ej-ver" value={cual} onChange={(e) => ponV(e.target.value)}>{hechos.map((x) => <option key={x}>{x}</option>)}</select><Curva pts={pts} /><p className="flojo"><Trophy size={16} aria-hidden="true" /> Tu mejor marca: {kgs(rec[cual], ejercicio(R, cual).bw)}{ejercicio(R, cual).bw ? " repeticiones" : ""}, {cuando(rec[cual].fecha, hoy)}</p></> : <p className="flojo">Después de tu primer entreno verás aquí cuánto subes.</p>}</section>
      <section><div className="fila tit"><h2>Peso</h2><button type="button" className="sec" onClick={() => ponP(true)}>Pesarme</button></div>{pe.length > 0 && <Curva pts={pe.slice(-16).map((p) => ({ y: p.kg }))} meta={val(R, "cfg/perfil", {}).meta} />}<p className="flojo">{pe.length ? `Buscas ${o.ritmo > 0 ? "subir" : o.ritmo < 0 ? "bajar" : "mantenerte"}${o.ritmo ? ` ${Math.abs(o.ritmo).toLocaleString("es-ES", { maximumFractionDigits: 2 })} kg por semana` : ""}.` : "Pésate una vez por semana y ajusto las calorías."}</p></section>
      {h.length > 0 && <section><h2>Últimos entrenos</h2><ul className="platos">{h.slice(-6).reverse().map((s) => <li key={s.id}><button type="button" onClick={() => ponS(s)}><span className="ico entreno"><Icono de="entreno" /></span><span><b>{s.nombre}</b><small>{deIso(s.fecha).getDate()} de {MESES[deIso(s.fecha).getMonth()]}, {s.min} min{s.marcas?.length ? `. Récord en ${s.marcas.join(", ")}` : ""}</small></span></button></li>)}</ul></section>}
      {ses && <Hoja titulo={ses.nombre} cerrar={() => ponS(null)} pie={<button type="button" className="sec peligro" onClick={() => { di("Entreno borrado", escribe({ ["sesion/" + ses.id]: null })); ponS(null); }}>Borrar</button>}><ul className="ings">{ses.ejercicios.map((e) => <li key={e.n}><i style={{ background: COLOR_MUSCULO[e.m] }} /><span>{e.n}</span><b>{e.series.map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</b></li>)}</ul></Hoja>}
      {peso && <Pesar cerrar={() => ponP(false)} />}
    </>
  );
}
