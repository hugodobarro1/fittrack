import { useEffect, useRef, useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { ChevronLeft, ChevronRight, List, Minus, Plus, X } from "lucide-react";
import { Chips, di, fluido, Hoja, ir, useAhora } from "../ui/comun.jsx";
import { val } from "../lib/registros.js";
import Cuenta from "../ui/Cuenta.jsx";
import Cifras from "../ui/Cifras.jsx";
import { Aro, Banda, Bot, calienta, Fondo, gasta, HUESO, Punto, Tira } from "../ui/Brocha.jsx";
import CintaViva, { pita } from "../ui/Cinta.jsx";
import Figura from "../ui/Figura.jsx";
import { MATIZ } from "../lib/figuras.js";
import { cinta, cintas, tocaCinta, biblioteca, ejercicio, horario, pauta, metasEntreno, planEntreno, sesiones, siguienteSesion, tocaEntreno } from "../lib/motor.js";
import { nivel } from "../lib/niveles.js";
import { objetivos, pesos } from "../lib/nutricion.js";
import { cuando, deIso, lunes, masDias, MESES } from "../lib/fecha.js";
import { ASALTO, comoSePesa, COOLDOWN_STEPS, TIPO_SERIE, WARMUP_STEPS } from "../data/ejercicios.js";
import { quieto } from "../lib/brocha.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import { Pesar } from "../ui/hojas.jsx";

export const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const n1 = (x) => String(x).replace(".", ",");
export const kgs = (s, bw) => (bw && !s.kg ? `${s.reps}` : `${n1(s.kg)} kg × ${s.reps}`);

export function Curva({ pts, meta, alto = 130 }) {
  if (pts.length < 2) return <p className="flojo">Con dos registros dibujo la curva.</p>;
  const ys = [...pts.map((p) => p.y), ...(meta ? [meta] : [])], a = Math.min(...ys), b = Math.max(...ys), r = b - a || 1;
  const X = (i) => 8 + (i / (pts.length - 1)) * 300, Y = (y) => 16 + (1 - (y - a) / r) * (alto - 32), u = pts[pts.length - 1];
  return <svg className="curva" viewBox={`0 0 360 ${alto}`} role="img" aria-label={`De ${pts[0].y} a ${u.y}`}>
    {meta && <><path d={`M8 ${Y(meta)}H308`} stroke="var(--flojo)" strokeDasharray="3 5" /><text x="314" y={Y(meta) + 5}>{meta}</text></>}
    <path d={"M" + pts.map((p, i) => `${X(i)} ${Y(p.y)}`).join("L")} fill="none" stroke="var(--tinta)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={X(pts.length - 1)} cy={Y(u.y)} r="5" fill="var(--marca)" stroke="var(--tinta)" strokeWidth="2.5" />{(!meta || Math.abs(Y(meta) - Y(u.y)) > 18) && <text className="ult" x="314" y={Y(u.y) + 5}>{String(u.y).replace(".", ",")}</text>}</svg>;
}

export function Descanso({ v, grande }) {
  useAhora(500);
  const q = v.descanso ? Math.ceil((v.descanso - Date.now()) / 1000) : 0, tot = (v.total || 90000) / 1000;
  useEffect(() => { if (q === 0 && v.descanso && Date.now() - v.descanso < 1500) navigator.vibrate?.([200, 100, 200]); }, [q]);
  if (q <= 0) return null;
  return <div className={"descanso" + (grande ? " g" : "")} role="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" className="v" strokeDasharray={`${(Math.min(1, q / tot)) * 276.5} 277`} transform="rotate(-90 50 50)" /></svg><b>{reloj(q)}</b><span>Descansa</span>
    {v.hecha && v.ejercicios[v.hecha[0]]?.series[v.hecha[1]]?.t !== "aprox" && <div className="rir" role="group" aria-label="Cuántas más te salían"><span>¿Cuántas más te salían?</span>{[0, 1, 2, 3, 4].map((n) => <button type="button" key={n} aria-pressed={v.ejercicios[v.hecha[0]].series[v.hecha[1]].rir === n} onClick={() => A.vivo((x) => { x.ejercicios[x.hecha[0]].series[x.hecha[1]].rir = n; return x; })}>{n === 4 ? "4+" : n}</button>)}</div>}
    <button type="button" onClick={() => A.vivo((x) => ({ ...x, descanso: (x.descanso || Date.now()) + 30000 }))}>+30 s</button><button type="button" onClick={() => A.vivo((x) => ({ ...x, descanso: null }))}>Saltar</button></div>;
}


// ── Entrenando: una sola cosa en pantalla y un solo botón grande ────────────
const hechas = (e) => e.series.filter((s) => s.ok).length;
const salta = (i) => fluido(() => A.vivo((y) => ({ ...y, ej: i, descanso: null, cal: true })), "paso");

function Numero({ n, v, paso, pon, id }) {
  const [t, ponT] = useState(null);
  return <div className="numero"><button type="button" aria-label={`Menos ${n}`} onClick={() => pon(Math.max(0, v - paso))}><Minus strokeWidth={1.7} /></button>
    <label htmlFor={id}><span className="pinta">{t === null && <Cifras t={n1(v)} tonos={HUESO} />}<input id={id} inputMode="decimal" className={t === null ? "tapa" : ""} value={t ?? n1(v)} onFocus={(e) => { ponT(n1(v)); e.target.select(); }} onChange={(e) => ponT(e.target.value)} onBlur={() => { const x = parseFloat((t || "").replace(",", ".")); if (Number.isFinite(x) && x >= 0) pon(x); ponT(null); }} /></span>{n}</label>
    <button type="button" aria-label={`Más ${n}`} onClick={() => pon(v + paso)}><Plus strokeWidth={1.7} /></button></div>;
}

function Tecnica({ R, n, cerrar }) {
  return <Hoja titulo={n} cerrar={cerrar}><Figura n={n} viva size="100%" /><p className="flojo">Trabaja {ejercicio(R, n).muscle.toLowerCase()}. {MATIZ[n]}</p><ul className="cues">{ejercicio(R, n).cues.map((c) => <li key={c}>{c}</li>)}</ul></Hoja>;
}

function Lista({ R, v, ej, cerrar }) {
  const [mas, ponM] = useState(false);
  if (mas) return <Hoja titulo="Añadir ejercicio" cerrar={cerrar}><ul className="ejs">{biblioteca(R).filter((x) => !v.ejercicios.some((y) => y.n === x.name)).map((x) => <li key={x.name}><button type="button" onClick={() => { A.vivo((y) => ({ ...y, ejercicios: [...y.ejercicios, A.nuevoEjercicio(x.name, v.nombre)] })); ponM(false); }}><Figura n={x.name} size={64} /><span><b>{x.name}</b><small>{x.muscle}</small></span></button></li>)}</ul></Hoja>;
  return <Hoja titulo={v.nombre} cerrar={cerrar} pie={<button type="button" className="sec" onClick={() => ponM(true)}>Añadir ejercicio</button>}><ul className="ejs">{v.ejercicios.map((x, i) => <li key={i} className={hechas(x) === x.series.length ? "hecho" : ""}><button type="button" aria-current={i === ej || undefined} onClick={() => { cerrar(); salta(i); }}><Figura n={x.n} size={64} /><span><b>{i === ej ? <mark>{x.n}</mark> : x.n}</b><small>{hechas(x)} de {x.series.length} series{hechas(x) ? `: ${x.series.filter((s) => s.ok).map((s) => kgs(s, ejercicio(R, x.n).bw)).join(", ")}` : ""}</small></span></button></li>)}</ul></Hoja>;
}

// El calentamiento, por asaltos: uno en pantalla, con su reloj, y pasa solo al siguiente.
function Calienta({ v, espera, listo }) {
  useAhora(250);
  const c = v.asalto, i = c?.i ?? 0, p = WARMUP_STEPS[i], sig = WARMUP_STEPS[i + 1], ms = c ? c.fin - Date.now() : ASALTO[0] * 1000, q = Math.min(ASALTO[i], Math.max(0, Math.ceil(ms / 1000)));
  const pasa = () => (sig ? fluido(() => A.vivo((y) => ({ ...y, asalto: { i: i + 1, fin: Date.now() + ASALTO[i + 1] * 1000 } })), "paso") : listo());
  useEffect(() => { if (!c && !espera) A.vivo((y) => ({ ...y, asalto: { i: 0, fin: Date.now() + ASALTO[0] * 1000 } })); }, [c, espera]);
  useEffect(() => { if (!c || espera) return; if (q === 0) { pita(2); navigator.vibrate?.([200, 100, 200]); pasa(); } else if (q <= 3) pita(1); }, [q, i]);
  return <><div className="cuerpo asalto"><p className="ronda"><Tira key={i}>Calentamiento {i + 1} de {WARMUP_STEPS.length}</Tira></p><h1 key={i}><i className="t">{p.name}</i></h1><b className="crono" role="timer"><Cifras t={q <= 3 ? String(q) : reloj(q)} ya={q <= 3} /></b>
    <p className="cuanto">{p.duration}</p><p className="flojo">{p.cues[0]}</p></div>
    <footer className="abajo"><Bot onClick={pasa}>{sig ? "Siguiente" : "A pelear"}</Bot><button type="button" className="enlace" onClick={listo}>Ya he calentado</button><p>{sig ? `Luego, ${sig.name.toLowerCase()}` : `Empiezas con ${v.ejercicios[0].n.toLowerCase()}`}</p></footer></>;
}

function Serie({ R, v, ej, si }) {
  const e = v.ejercicios[ej], s = e.series[si], L = ejercicio(R, e.n), g = A.sugiere(R, e.n, si), P = pauta(R, v.nombre, e.n), [ver, ponV] = useState(false);
  const kg = s.kg ?? g.kg ?? 0, re = s.reps ?? g.reps, ult = A.ultimaVez(R, e.n), u = ult?.[Math.min(si, ult.length - 1)];
  const tipo = TIPO_SERIE[s.t] === "Serie" ? "" : `, ${TIPO_SERIE[s.t].toLowerCase()}`;
  return <><div className="cuerpo">
    <button type="button" className="gesto" aria-label="Ver la técnica" onClick={() => ponV(true)}><Banda key={e.n + si} color="sombra" className="tras" semilla={4 + (ej % 5)} /><Figura key={e.n} n={e.n} viva size="100%" /><span>{L.cues[si % (L.cues.length || 1)]}</span></button>
    <h1><i className="t">{e.n}</i><small>Serie {si + 1} de {e.series.length}{tipo}. {u ? `La última vez, ${kgs(u, L.bw)}${L.bw ? " repeticiones" : ""}` : `Busca entre ${P.reps[0]} y ${P.reps[1]} repeticiones`}</small></h1>
    {g.por && s.kg === null && s.reps === null && (g.sube ? <p className="subida"><Tira>{g.por}</Tira></p> : <p className="flojo">{g.por}</p>)}{g.primera && si === 0 && <p className="flojo">Es un peso de prueba. Al acabar, dime cuántas más te salían y te ajusto el siguiente.</p>}{P.nota && <p className="flojo">{P.nota}</p>}
    <div className="numeros">{!L.bw && <Numero n={`kg ${comoSePesa(e.n)}`.trim()} id="n-kg" v={kg} paso={1} pon={(kg) => A.serie(ej, si, { kg })} />}<Numero n={e.n === "Plancha" ? "segundos" : "repes"} id="n-re" v={re} paso={e.n === "Plancha" ? 5 : 1} pon={(reps) => A.serie(ej, si, { reps })} /></div></div>
    <footer className="abajo"><Bot onClick={() => fluido(() => A.serie(ej, si, { ok: true, kg: L.bw ? 0 : kg, reps: re }), "paso")}>Serie hecha</Bot><Vecinos v={v} ej={ej} /></footer>
    {ver && <Tecnica R={R} n={e.n} cerrar={() => ponV(false)} />}</>;
}
function Vecinos({ v, ej }) {
  const a = v.ejercicios[ej - 1], b = v.ejercicios[ej + 1];
  return <div className="vecinos">{a ? <button type="button" onClick={() => salta(ej - 1)}><ChevronLeft size={18} strokeWidth={1.7} /><span>{a.n}</span></button> : <i />}{b ? <button type="button" onClick={() => salta(ej + 1)}><span>{b.n}</span><ChevronRight size={18} strokeWidth={1.7} /></button> : <i />}</div>;
}

function Pausa({ R, v, ej }) {
  useAhora(250);
  const ms = v.descanso - Date.now(), q = Math.max(0, Math.ceil(ms / 1000)), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok), g = A.sugiere(R, e.n, si), h = v.hecha && v.ejercicios[v.hecha[0]]?.series[v.hecha[1]], sigue = () => fluido(() => A.vivo((x) => ({ ...x, descanso: null })), "paso");
  const kg = e.series[si].kg ?? g.kg, pide = h && h.t !== "aprox" && !pauta(R, v.nombre, v.ejercicios[v.hecha[0]].n).fijo;
  useEffect(() => { if (q > 0 && q <= 3) pita(1); }, [q]);
  return <><div className="cuerpo pausa">
    <div className={"aro" + (q <= 3 ? " ya" : "")} role="timer"><Aro parte={Math.max(0, Math.min(1, ms / (v.total || 90000)))} ya={q <= 3} /><b><Cifras t={q <= 3 ? String(q) : reloj(q)} ya={q <= 3} /></b><span>{q <= 3 ? "Prepárate" : "Descansa"}</span></div>
    {pide && <fieldset className="rir"><legend>¿Cuántas más te salían?</legend>{[0, 1, 2, 3, 4].map((n) => <button type="button" key={n} aria-pressed={h.rir === n} onClick={() => A.vivo((x) => { x.ejercicios[x.hecha[0]].series[x.hecha[1]].rir = n; return x; })}><Punto on={h.rir === n} semilla={n + 1} /><span>{n === 4 ? "4+" : n}</span></button>)}</fieldset>}
    <div className="viene"><Figura n={e.n} size={76} /><span><small>Luego</small><b>{e.n}</b><small>Serie {si + 1} de {e.series.length}{kg ? `, ${n1(kg)} kg` : ""}{g.reps ? ` × ${g.reps}` : ""}</small></span></div>{h?.rir !== undefined && v.hecha[0] === ej && g.por && <p className="porque" key={g.por}>{g.por}</p>}</div>
    <footer className="abajo"><div className="par"><Bot className="sec" semilla={8} onClick={() => A.vivo((x) => ({ ...x, descanso: (x.descanso || Date.now()) + 30000, total: (x.total || 90000) + 30000 }))}>+30 s</Bot><Bot onClick={sigue}>Seguir ya</Bot></div>
      {h && <button type="button" className="enlace" onClick={() => fluido(() => { const [a, b] = v.hecha; A.vivo((x) => { x.ejercicios[a].series[b].ok = false; x.ej = a; x.descanso = null; x.hecha = null; return x; }); }, "paso")}>Corregir la serie anterior</button>}</footer></>;
}

function Fin({ R, v }) {
  const t = v.ejercicios.reduce((a, e) => a + hechas(e), 0), kg = v.ejercicios.reduce((a, e) => a + e.series.reduce((b, s) => b + (s.ok ? (s.kg || 0) * s.reps : 0), 0), 0), [est, ponE] = useState(false);
  return <><div className="cuerpo"><h1 className="gana">Victoria</h1><dl className="resumen"><div><dt>min</dt><dd>{Math.max(1, Math.round((Date.now() - v.ini) / 6e4))}</dd></div><div><dt>series</dt><dd>{t}</dd></div>{kg > 0 && <div><dt>kg movidos</dt><dd>{Math.round(kg).toLocaleString("es-ES")}</dd></div>}</dl>
    <ul className="ejs">{v.ejercicios.filter(hechas).map((e) => <li key={e.n}><Figura n={e.n} size={56} /><span><b>{e.n}</b><small>{e.series.filter((s) => s.ok).map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</small></span></li>)}</ul></div>
    <footer className="abajo"><Bot onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}>Guardar entreno</Bot><button type="button" className="enlace" onClick={() => ponE(true)}>Estirar 5 minutos</button></footer>
    {est && <Hoja titulo="Estira 5 minutos" cerrar={() => ponE(false)}><ol className="pasos">{COOLDOWN_STEPS.map((p) => <li key={p.name}><b>{p.name}</b><small>{p.duration}</small><p>{p.desc}</p></li>)}</ol></Hoja>}</>;
}

// El nivel con el que sale en los tres planos de la cuenta atrás, o null si toca la de siempre
const planosDe = (R) => { const { n } = nivel(R); return A.conPlanos(n) && !val(R, "cfg/guerrero", {}).fuera ? n : null; };

function Vivo({ R, v }) {
  useAhora(500); useEffect(() => { calienta(); }, []);
  const nv = planosDe(R), [hoja, ponH] = useState(null), [cuenta, ponC] = useState(() => (!v.cal && !v.asalto && Date.now() - v.ini < 3000 ? "¡Calienta!" : null)), ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok), todas = v.ejercicios.every((x) => hechas(x) === x.series.length), alguna = v.ejercicios.some(hechas);
  const descansa = v.descanso > Date.now() && si >= 0, antes = useRef(descansa), x0 = useRef(null);
  useEffect(() => { if (antes.current && !descansa && v.descanso && Date.now() - v.descanso < 2000) { pita(2); navigator.vibrate?.([200, 100, 200]); } antes.current = descansa; }, [descansa]);
  useEffect(() => { let w; navigator.wakeLock?.request("screen").then((y) => { w = y; }, () => {}); return () => w?.release?.(); }, []);
  const desliza = (ev) => { const d = ev.changedTouches[0].clientX - (x0.current ?? 0); if (hoja || x0.current === null || Math.abs(d) < 70 || todas || !(v.cal || alguna)) return; const i = ej + (d < 0 ? 1 : -1); if (v.ejercicios[i]) salta(i); };
  return <section className="vivo" onTouchStart={(ev) => { x0.current = ev.target.closest(".numero,.hoja") ? null : ev.touches[0].clientX; }} onTouchEnd={desliza}><Fondo />
    <header><button type="button" className="redondo" aria-label="Salir del entreno" onClick={() => ponH("salir")}><X size={20} strokeWidth={1.7} /></button>
      <div className="avance" role="img" aria-label={`Ejercicio ${ej + 1} de ${v.ejercicios.length}`}>{v.ejercicios.map((x, i) => <i key={i} className={i === ej ? "va" : ""} style={{ flex: x.series.length }}><i style={{ width: `${(hechas(x) / x.series.length) * 100}%` }} /></i>)}</div>
      <button type="button" className="redondo" aria-label="Ver todos los ejercicios" onClick={() => ponH("lista")}><List size={20} strokeWidth={1.7} /></button></header>
    {todas ? <Fin R={R} v={v} /> : !v.cal && !alguna ? <Calienta v={v} espera={!!cuenta || !!hoja} listo={() => { ponC("¡Dale!"); A.vivo((y) => ({ ...y, cal: true })); }} /> : descansa ? <Pausa R={R} v={v} ej={ej} /> : si >= 0 ? <Serie key={ej + "-" + si} R={R} v={v} ej={ej} si={si} />
      : <><div className="cuerpo"><div className="gesto"><Figura n={e.n} size="100%" /></div><h1><i className="t">{e.n}</i><small>Hecho: {e.series.map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</small></h1><button type="button" className="sec" onClick={() => A.vivo((y) => { const l = y.ejercicios[ej].series; l.push({ t: l.at(-1).t, kg: null, reps: null, ok: false }); return y; })}>Hacer otra serie</button></div><footer className="abajo"><Bot onClick={() => salta(v.ejercicios.findIndex((x) => hechas(x) < x.series.length))}>Ir a lo que falta</Bot><Vecinos v={v} ej={ej} /></footer></>}
    {cuenta && <Cuenta titulo={cuenta === "¡Dale!" ? v.ejercicios[ej].n : v.nombre} grito={cuenta} nivel={nv} frases={cuenta === "¡Calienta!" && nv !== null ? A.reta(R, v.ejercicios[0].n, nv) : null} fin={() => ponC(null)} />}
    {hoja === "lista" && <Lista R={R} v={v} ej={ej} cerrar={() => ponH(null)} />}
    {hoja === "salir" && <Hoja titulo="¿Qué hacemos?" cerrar={() => ponH(null)}><div className="menu"><button type="button" onClick={() => { ponH(null); ir("hoy"); }}><b>Seguir luego</b><small>El entreno se queda abierto donde está</small></button>{alguna && <button type="button" onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}><b>Terminar aquí</b><small>Se guardan las series que has hecho</small></button>}<button type="button" className="peligro" onClick={() => di("Entreno descartado", escribe({ vivo: null }))}><b>Descartar</b><small>No se guarda nada</small></button></div></Hoja>}
  </section>;
}

// ── Antes de entrenar ───────────────────────────────────────────────────────
function Plan({ R, hoy }) {
  // La cuenta atrás se deja hecha aquí, cuando la pantalla ya está quieta, para que al pulsar Empezar no espere a nada. Si te vas sin empezar, se suelta.
  const nv = planosDe(R); useEffect(() => {
    if (nv === null) return; let P; const t = setTimeout(() => import("../guerrero/planos.js").then((x) => { P = x; return P.prepara(nv, document.documentElement.clientWidth, innerHeight, quieto()); }).catch(() => {}), 450);
    return () => { clearTimeout(t); P?.suelta(3000); };
  }, [nv]);
  const ci = cintas(R), h = sesiones(R), cintaHoy = tocaCinta(R, hoy) && !ci.some((c) => c.fecha === hoy), PL = planEntreno(R), sig = siguienteSesion(R), ops = [...Object.keys(PL.sesiones), ...(horario(R).diasCinta.length ? ["Cinta"] : [])];
  const [el, ponE] = useState(null), [tec, ponT] = useState(null), [otra, ponO] = useState(false), n = ops.includes(el) ? el : cintaHoy ? "Cinta" : sig, C = cinta(R);
  let prox = hoy; for (let i = 0; i < 8 && (!tocaEntreno(R, prox) || h.some((s) => s.fecha === prox)); i++) prox = masDias(prox, 1);
  const hecho = h.some((s) => s.fecha === hoy) || ci.some((c) => c.fecha === hoy), toca = n === "Cinta" ? (cintaHoy ? "hoy" : null) : n === sig && tocaEntreno(R, prox) ? cuando(prox, hoy) : null;
  return <>
    <section className="toca"><p>{toca ? <Tira>{hecho && toca !== "hoy" ? `Hoy ya está. Te toca ${toca}` : `Te toca ${toca}`}</Tira> : enPausa(R, hoy) ? "En pausa. Si te apetece, puedes hacerlo igual" : "Fuera del plan de hoy"}</p><h2>{n}</h2><p>{n === "Cinta" ? `${C.sub}. Unos ${C.min} min en total.` : `Unos ${PL.F.min} min. ${PL.F.lema}`}</p></section>
    {n === "Cinta" ? <div className="gesto suelto"><Figura n="Trote" size={190} /></div> : <ul className="ejs grande">{PL.sesiones[n].map((x) => x.n || x).map((e) => { const P = pauta(R, n, e), s = A.sugiere(R, e, P.series[0] === "aprox" ? 1 : 0, n); return <li key={e}><button type="button" onClick={() => ponT(e)}><Figura n={e} size={84} /><span><b>{e}</b><small>{P.series.length} series de {P.reps[0] === P.reps[1] ? P.reps[0] : `${P.reps[0]} a ${P.reps[1]}`}{s.kg ? `, con ${n1(s.kg)} kg ${comoSePesa(e)}`.trimEnd() : ""}</small></span></button></li>; })}</ul>}
    <div className="fijo"><Bot onClick={() => { (n === "Cinta" ? A.empiezaCinta : A.empieza)(n); /* sin transición: la cuenta atrás tapa de golpe y nada se cruza con ella */ }}>Empezar</Bot></div>
    <button type="button" className="enlace otras" onClick={() => ponO(true)}>Hoy prefiero otra cosa</button>
    {otra && <Hoja titulo="Cambiar lo de hoy" cerrar={() => ponO(false)}><div className="menu">{ops.filter((x) => x !== n).map((x) => <button type="button" key={x} onClick={() => { ponO(false); fluido(() => ponE(x)); }}><b>{x}</b><small>{x === "Cinta" ? `Unos ${C.min} min` : x === sig || cintaHoy ? "Es lo que tocaba" : "Es la siguiente. Después sigues en orden"}</small></button>)}{prox === hoy && n === sig && <button type="button" onClick={() => { ponO(false); const { d, antes } = A.mueveEntreno(hoy); di(`Lo dejamos para ${cuando(d, hoy)}`, antes); }}><b>Hoy no puedo</b><small>Pasa al primer día libre</small></button>}</div></Hoja>}
    {tec && <Tecnica R={R} n={tec} cerrar={() => ponT(null)} />}
  </>;
}

function Progreso({ R, hoy }) {
  const h = sesiones(R), ci = cintas(R), [ver, ponV] = useState("Dominadas"), [ses, ponS] = useState(null), [peso, ponP] = useState(false);
  const rec = A.records(R), hechos = Object.keys(rec), cual = hechos.includes(ver) ? ver : hechos[0], pe = pesos(R), o = objetivos(R), l = lunes(hoy), HR = horario(R);
  const pts = h.flatMap((s) => { const e = s.ejercicios.find((x) => x.n === cual); return e ? [{ y: Math.max(...e.series.map((x) => (ejercicio(R, cual).bw ? x.reps : x.kg))) }] : []; });
  return <>
    <section><h2>Esta semana</h2><ol className="semana7">{["L", "M", "X", "J", "V", "S", "D"].map((d, i) => { const f = masDias(l, i), ok = [...h, ...ci].some((s) => s.fecha === f), t = !enPausa(R, f) && (tocaEntreno(R, f) || HR.diasCinta.includes(i)); return <li key={i} className={(ok ? "ok" : t ? "toca" : "") + (f === hoy ? " hoy" : "")}><i /><span>{d}</span></li>; })}</ol></section>
    {metasEntreno(R, hoy).length > 0 && <section><h2>Tus metas</h2><ul className="hitos">{metasEntreno(R, hoy).map((m) => <li key={m.n}><div className="fila"><b>{m.n}</b><small>{m.va ? `${n1(m.va)} de ${m.fin} ${m.u}` : "Sin datos todavía"}</small></div><span><i style={{ width: `${m.parte * 100}%` }} /></span></li>)}</ul></section>}
    <section><h2>Fuerza</h2>{hechos.length ? <><label className="oculto" htmlFor="ej-ver">Ejercicio</label><select id="ej-ver" value={cual} onChange={(e) => ponV(e.target.value)}>{hechos.map((x) => <option key={x}>{x}</option>)}</select><Curva pts={pts} /><p className="flojo">Tu mejor marca: {kgs(rec[cual], ejercicio(R, cual).bw)}{ejercicio(R, cual).bw ? " repeticiones" : ""}, {cuando(rec[cual].fecha, hoy)}</p></> : <p className="flojo">Después de tu primer entreno verás aquí cuánto subes.</p>}</section>
    <section><div className="fila tit"><h2>Peso</h2><button type="button" className="sec" onClick={() => ponP(true)}>Pesarme</button></div>{pe.length > 0 && <Curva pts={pe.slice(-16).map((p) => ({ y: p.kg }))} meta={val(R, "cfg/perfil", {}).meta} />}<p className="flojo">{pe.length ? `Buscas ${o.ritmo > 0 ? "subir" : o.ritmo < 0 ? "bajar" : "mantenerte"}${o.ritmo ? ` ${Math.abs(o.ritmo).toLocaleString("es-ES", { maximumFractionDigits: 2 })} kg por semana` : ""}.` : "Pésate una vez por semana y ajusto las calorías."}</p></section>
    {h.length > 0 && <section><h2>Últimos entrenos</h2><ul className="lista">{h.slice(-6).reverse().map((s) => <li key={s.id}><button type="button" onClick={() => ponS(s)}><span><b>{s.nombre}</b><small>{deIso(s.fecha).getDate()} de {MESES[deIso(s.fecha).getMonth()]}, {s.min} min{s.marcas?.length ? `. Récord en ${s.marcas.join(", ")}` : ""}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" /></button></li>)}</ul></section>}
    {ses && <Hoja titulo={ses.nombre} cerrar={() => ponS(null)} pie={<button type="button" className="sec peligro" onClick={() => { di("Entreno borrado", escribe({ ["sesion/" + ses.id]: null })); ponS(null); }}>Borrar</button>}><ul className="ejs">{ses.ejercicios.map((e) => <li key={e.n}><Figura n={e.n} size={56} /><span><b>{e.n}</b><small>{e.series.map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</small></span></li>)}</ul></Hoja>}
    {peso && <Pesar cerrar={() => ponP(false)} />}
  </>;
}

function Fases({ R }) {
  const PL = planEntreno(R), ids = Object.keys(PL.fases), va = ids.indexOf(PL.fase);
  return <section><ol className="fases">{ids.map((i, k) => { const f = PL.fases[i]; return <li key={i} className={k < va ? "ok" : k === va ? "va" : ""}><b>{k === va ? <mark>{f.n}</mark> : f.n}</b><small>{f.dura ? `${f.dura} sesiones. ` : ""}{f.lema}</small>{k !== va && <button type="button" className="enlace" onClick={() => di(`Fase: ${f.n}`, escribe({ "cfg/entreno": { ...val(R, "cfg/entreno", {}), fase: i } }))}>Pasar a esta</button>}</li>; })}</ol><p className="flojo">{PL.notas || "Las fases pasan solas al completar sus sesiones."}</p></section>;
}

export default function Entreno({ R, hoy }) {
  const v = val(R, "vivo"), [t, pon] = useState("Hoy"); useEffect(gasta, []);
  if (v) return <Vivo R={R} v={v} />;
  if (val(R, "corriendo")) return <CintaViva R={R} />;
  return <><header className="cab"><h1>Entreno</h1></header>
    <div className="subs" role="group" aria-label="Ver">{["Hoy", "Progreso", "Plan"].map((x) => <button type="button" key={x} aria-pressed={t === x} onClick={() => fluido(() => pon(x))}>{x}</button>)}</div>
    {t === "Hoy" ? <Plan R={R} hoy={hoy} /> : t === "Progreso" ? <Progreso R={R} hoy={hoy} /> : <Fases R={R} />}</>;
}
