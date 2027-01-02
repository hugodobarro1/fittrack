import { useEffect, useMemo, useRef, useState } from "react";
import { enPausa } from "../lib/pausa.js";
import { ChevronLeft, ChevronRight, List, X } from "lucide-react";
import { Chips, di, fluido, Hoja, ir, useAhora } from "../ui/comun.jsx";
import { val } from "../lib/registros.js";
import Cuenta from "../ui/Cuenta.jsx";
import Cifras from "../ui/Cifras.jsx";
import { Aro, Banda, Bot, calienta, Fondo, gasta, Punto, Tira } from "../ui/Brocha.jsx";
import CintaViva, { pita, useDespierta } from "../ui/Cinta.jsx";
import Figura, { conMas } from "../ui/Figura.jsx";
import { cinta, cintas, tocaCinta, ejercicio, horario, pauta, metasEntreno, planEntreno, rutinas, sesiones, siguienteSesion, tocaEntreno } from "../lib/motor.js";
import { nivel } from "../lib/niveles.js";
import { objetivos, pesos } from "../lib/nutricion.js";
import { cuando, deIso, lunes, masDias, MESES } from "../lib/fecha.js";
import { ASALTO, comoSePesa, COOLDOWN_STEPS, enSegundos, TIPO_SERIE, WARMUP_STEPS } from "../data/ejercicios.js";
import { quieto } from "../lib/brocha.js";
import { escribe } from "../lib/store.js";
import * as A from "../lib/acciones.js";
import { mueveEntreno } from "../lib/hacer.js";
import { Pesar } from "../ui/hojas.jsx";
import { Lista, Numeros, Opciones, Sobran, Tecnica } from "../ui/EnSerie.jsx";
import { cadaLado } from "../lib/discos.js";
import { cuenta, puntua } from "../lib/tipos.js";
import { aMedias } from "../lib/olvidos.js";
import { minutosDe } from "../lib/entreno.js";
import Progreso from "./Progreso.jsx";
import Aparte from "../ui/Aparte.jsx";

export const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const n1 = (x) => String(x).replace(".", ",");
export const kgs = (s, bw) => (!s.kg ? `${s.reps}` : `${n1(s.kg)} kg × ${s.reps}`);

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

// El calentamiento, por asaltos: uno en pantalla, con su reloj, y pasa solo al siguiente.
function Calienta({ v, espera, listo }) {
  useAhora(250);
  const c = v.asalto, i = c?.i ?? 0, p = WARMUP_STEPS[i], sig = WARMUP_STEPS[i + 1], ms = c ? c.fin - Date.now() : ASALTO[0] * 1000, q = Math.min(ASALTO[i], Math.max(0, Math.ceil(ms / 1000)));
  const pasa = () => (sig ? fluido(() => A.vivo((y) => ({ ...y, asalto: { i: i + 1, fin: Date.now() + ASALTO[i + 1] * 1000 } })), "paso") : listo());
  useEffect(() => { if (!c && !espera) A.vivo((y) => ({ ...y, asalto: { i: 0, fin: Date.now() + ASALTO[0] * 1000 } })); }, [c, espera]);
  useEffect(() => { if (!c || espera || document.hidden) return; if (q > 0) { if (q <= 3) pita(1); return; }
    const ya = () => { pita(2); navigator.vibrate?.([200, 100, 200]); pasa(); }; if (Date.now() - c.fin < 1500) return ya();
    // Acabó con la pantalla apagada: antes de escribir se espera a saber si ya ha seguido desde la tele, o borraría las series hechas allí.
    const t = setTimeout(ya, 5000); return () => clearTimeout(t); }, [q, i, espera, document.hidden]);
  return <><div className="cuerpo asalto"><p className="ronda"><Tira key={i}>Calentamiento {i + 1} de {WARMUP_STEPS.length}</Tira></p><h1 key={i}><i className="t">{p.name}</i></h1><b className="crono" role="timer"><Cifras t={q <= 3 ? String(q) : reloj(q)} ya={q <= 3} /></b>
    <p className="cuanto">{p.duration}</p><p className="flojo">{p.cues[0]}</p></div>
    <footer className="abajo"><Bot onClick={pasa}>{sig ? "Siguiente" : "A pelear"}</Bot><button type="button" className="enlace" onClick={listo}>Ya he calentado</button><p>{sig ? `Luego, ${sig.name.toLowerCase()}` : `Empiezas con ${v.ejercicios[0].n.toLowerCase()}`}</p></footer></>;
}

function Serie({ R, v, ej, si }) {
  const e = v.ejercicios[ej], s = e.series[si], L = ejercicio(R, e.n), g = A.sugiere(R, e.n, si), P = pauta(R, v.nombre, e.n), [ver, ponV] = useState(false);
  const kg = s.kg ?? g.kg ?? 0, re = s.reps ?? g.reps, u = A.laAnterior(R, e, si), nota = si === 0 ? A.notaAnterior(R, e.n) : "", viene = A.luegoDe({ ...v, ejercicios: v.ejercicios.map((x, i) => (i === ej ? { ...x, series: x.series.map((y, j) => (j === si ? { ...y, ok: true } : y)) } : x)) }, ej, si), [op, ponO] = useState(false);
  const tipo = TIPO_SERIE[s.t] === "Serie" ? "" : `, ${TIPO_SERIE[s.t].toLowerCase()}`;
  return <><div className="cuerpo">
    <button type="button" className="gesto" aria-label="Ver la técnica" onClick={() => ponV(true)}><Banda key={e.n + si} color="sombra" className="tras" semilla={4 + (ej % 5)} /><Figura key={e.n} n={e.n} viva size="100%" /><span>{L.cues[si % (L.cues.length || 1)]}</span></button>
    <h1 className={e.n.length > 26 ? "largo" : ""}><i className="t">{e.n}</i><small>Serie {si + 1} de {e.series.length}{tipo}. {u ? `La última vez, ${kgs(u, L.bw)}${!u.kg ? (enSegundos(e.n) ? " segundos" : " repeticiones") : ""}` : A.queBusca(s.t, P, e.n)}</small></h1>
    {g.por && s.kg === null && s.reps === null && (g.sube ? <p className="subida"><Tira>{g.por}</Tira></p> : <p className="flojo">{g.por}</p>)}{g.primera && si === 0 && <p className="flojo">Es un peso de prueba. Al acabar, dime cuántas más te salían y te ajusto el siguiente.</p>}{g.kg === null && s.kg === null && <p className="flojo">Aún no sé tu peso en este. Pon uno con el que te sobren unas 3.</p>}{P.nota && <p className="flojo">{P.nota}</p>}{nota && <p className="flojo">Apuntaste: {nota}</p>}{!viene.para && viene.ej !== ej && <p className="flojo">Después, sin descansar, {v.ejercicios[viene.ej].n.toLowerCase()}.</p>}
    <Numeros R={R} n={e.n} kg={kg} reps={re} pon={(x) => A.serie(ej, si, x)} /></div>
    <footer className="abajo"><Bot disabled={!re} onClick={() => fluido(() => A.serie(ej, si, { ok: true, kg: L.bw ? 0 : kg, reps: re }), "paso")}>Serie hecha</Bot><Vecinos v={v} ej={ej} /></footer>
    {ver && <Tecnica R={R} n={e.n} cerrar={() => ponV(false)} mas={() => { ponV(false); ponO(true); }} />}{op && <Opciones R={R} v={v} ei={ej} cerrar={() => ponO(false)} />}</>;
}
function Vecinos({ v, ej }) {
  const a = v.ejercicios[ej - 1], b = v.ejercicios[ej + 1];
  return <div className="vecinos">{a ? <button type="button" onClick={() => salta(ej - 1)}><ChevronLeft size={18} strokeWidth={1.7} /><span>{a.n}</span></button> : <i />}{b ? <button type="button" onClick={() => salta(ej + 1)}><span>{b.n}</span><ChevronRight size={18} strokeWidth={1.7} /></button> : <i />}</div>;
}

function Pausa({ R, v, ej }) {
  useAhora(250);
  const ms = v.descanso - Date.now(), q = Math.max(0, Math.ceil(ms / 1000)), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok), g = A.sugiere(R, e.n, si), h = v.hecha && v.ejercicios[v.hecha[0]]?.series[v.hecha[1]], sigue = () => fluido(() => A.vivo((x) => ({ ...x, descanso: null })), "paso");
  const kg = e.series[si].kg ?? g.kg, re = e.series[si].reps ?? g.reps, [op, ponO] = useState(false), discos = !ejercicio(R, e.n).bw && cadaLado(R, e.n, kg);
  // Lo hecho desde el último descanso: en una tanda son varios ejercicios y se pregunta por cada uno, de uno en uno.
  const ronda = (v.ronda?.length ? v.ronda : v.hecha ? [v.hecha] : []).filter(([a, b]) => v.ejercicios[a]?.series[b]?.ok), pide = ronda.filter(([a, b]) => puntua(v.ejercicios[a].series[b]) && !pauta(R, v.nombre, v.ejercicios[a].n).fijo), cual = pide.find(([a, b]) => v.ejercicios[a].series[b].rir === undefined) || pide.at(-1), rir = cual && v.ejercicios[cual[0]].series[cual[1]].rir;
  const marcas = useMemo(() => ronda.map(([a, b]) => [A.bate(R, v, a, b), v.ejercicios[a], v.ejercicios[a].series[b]]).filter((x) => x[0]), [R]);
  useEffect(() => { if (q > 0 && q <= 3) pita(1); }, [q]);
  return <><div className="cuerpo pausa">
    <div className={"aro" + (q <= 3 ? " ya" : "")} role="timer"><Aro parte={Math.max(0, Math.min(1, ms / (v.total || 90000)))} ya={q <= 3} /><b><Cifras t={q <= 3 ? String(q) : reloj(q)} ya={q <= 3} /></b><span>{q <= 3 ? "Prepárate" : "Descansa"}</span></div>
    {marcas.length > 0 && <div>{marcas.map(([q, x, y]) => <p className="record" key={x.n}>{q === "marca" ? `Récord en ${x.n.toLowerCase()}: ${y.kg ? kgs(y) : `${y.reps} ${enSegundos(x.n) ? "segundos" : "repeticiones"}`}` : `Más fuerza que nunca en ${x.n.toLowerCase()}, contando peso y repeticiones`}</p>)}</div>}
    {cual && <Sobran v={rir} de={pide.length > 1 && v.ejercicios[cual[0]].n} pon={(n) => A.vivo((x) => { x.ejercicios[cual[0]].series[cual[1]].rir = n; return x; })} />}
    <div className="viene"><Figura n={e.n} size={76} /><span><small>Luego</small><b>{e.n}</b><small>Serie {si + 1} de {e.series.length}{kg ? `, ${n1(kg)} kg` : ""}{re ? ` × ${re}` : ""}</small>{discos && <small>{discos}</small>}</span></div>{h?.rir !== undefined && v.hecha[0] === ej && g.por && <p className="porque" key={g.por}>{g.por}</p>}</div>
    <footer className="abajo"><div className="par"><Bot className="sec" semilla={6} aria-label="Quitar 15 segundos" onClick={() => A.alarga(-15)}>−15 s</Bot><Bot className="sec" semilla={8} aria-label="Añadir 30 segundos" onClick={() => A.alarga(30)}>+30 s</Bot><Bot onClick={sigue}>Seguir ya</Bot></div>
      {h && <div className="links"><button type="button" className="enlace" onClick={() => fluido(A.corrige, "paso")}>Corregir la anterior</button><button type="button" className="enlace" onClick={() => ponO(true)}>Más opciones</button></div>}</footer>
    {op && v.hecha && <Opciones R={R} v={v} ei={v.hecha[0]} cerrar={() => ponO(false)} />}</>;
}

function Fin({ R, v, otro }) {
  const t = v.ejercicios.reduce((a, e) => a + hechas(e), 0), gana = useMemo(() => A.marcas(R, v.ejercicios), [R]), kg = v.ejercicios.reduce((a, e) => a + e.series.reduce((b, s) => b + (s.ok ? (s.kg || 0) * s.reps : 0), 0), 0), [est, ponE] = useState(false);
  // Lo que se quedó sin contestar: la última serie de cada ejercicio, empezando por el último, de una en una.
  const falta = v.ejercicios.map((e, i) => [i, e.series.findLastIndex((s) => s.ok && cuenta(s))]).filter(([i, j]) => j >= 0 && v.ejercicios[i].series[j].rir === undefined && !pauta(R, v.nombre, v.ejercicios[i].n).fijo).at(-1);
  return <><div className="cuerpo"><h1 className="gana">Victoria</h1><dl className="resumen"><div><dt>min</dt><dd>{minutosDe(v)}</dd></div><div><dt>series</dt><dd>{t}</dd></div>{kg > 0 && <div><dt>kg movidos</dt><dd>{Math.round(kg).toLocaleString("es-ES", { useGrouping: "always" })}</dd></div>}</dl>
    {falta && <div style={{ margin: "4px 0 18px" }}><Sobran key={falta.join()} de={v.ejercicios[falta[0]].n} pon={(n) => A.vivo((x) => { x.ejercicios[falta[0]].series[falta[1]].rir = n; return x; })} /></div>}
    <ul className="ejs">{v.ejercicios.filter(hechas).map((e) => <li key={e.n}><Figura n={e.n} size={56} /><span><b>{e.n}</b><small>{e.series.filter((s) => s.ok).map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}{gana.includes(e.n) && <b className="gano">Récord</b>}</small></span></li>)}</ul></div>
    <footer className="abajo"><Bot onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}>Guardar entreno</Bot>{otro && <button type="button" className="enlace" style={{ marginRight: 22 }} onClick={otro}>Añadir otro ejercicio</button>}<button type="button" className="enlace" onClick={() => ponE(true)}>Estirar 5 minutos</button></footer>
    {est && <Hoja titulo="Estira 5 minutos" cerrar={() => ponE(false)}><ol className="pasos">{COOLDOWN_STEPS.map((p) => <li key={p.name}><b>{p.name}</b><small>{p.duration}</small><p>{p.desc}</p></li>)}</ol></Hoja>}</>;
}

// El nivel con el que sale en los tres planos de la cuenta atrás, o null si toca la de siempre
const planosDe = (R) => { const { n } = nivel(R); return A.conPlanos(n) && !val(R, "cfg/guerrero", {}).fuera ? n : null; };

function Vivo({ R, v }) {
  useAhora(500); useEffect(() => { calienta(); }, []);
  const nv = planosDe(R), [hoja, ponH] = useState(null), [mira, ponM] = useState(false), [cuenta, ponC] = useState(() => (!v.cal && !v.asalto && Date.now() - v.ini < 3000 ? "¡Calienta!" : null)), ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok), todas = v.ejercicios.every((x) => hechas(x) === x.series.length), alguna = v.ejercicios.some(hechas);
  const descansa = v.descanso > Date.now() && si >= 0, antes = useRef(descansa), x0 = useRef(null);
  useEffect(() => { if (antes.current && !descansa && v.descanso && Date.now() - v.descanso < 2000) { pita(2); navigator.vibrate?.([200, 100, 200]); } antes.current = descansa; }, [descansa]);
  useEffect(() => { if (!todas) ponM(false); }, [todas]);
  useDespierta();
  // En pleno descanso no cuenta: lo borraba.
  const desliza = (ev) => { const d = ev.changedTouches[0].clientX - (x0.current ?? 0); if (hoja || x0.current === null || Math.abs(d) < 70 || todas || descansa || !(v.cal || alguna)) return; const i = ej + (d < 0 ? 1 : -1); if (v.ejercicios[i]) salta(i); };
  return <section className="vivo" onTouchStart={(ev) => { x0.current = ev.target.closest(".numero,.hoja") ? null : ev.touches[0].clientX; }} onTouchEnd={desliza}><Fondo />
    <header><button type="button" className="redondo" aria-label="Salir del entreno" onClick={() => ponH("salir")}><X size={20} strokeWidth={1.7} /></button>
      <div className="avance" role="img" aria-label={`Ejercicio ${ej + 1} de ${v.ejercicios.length}`}>{v.ejercicios.map((x, i) => <i key={i} className={i === ej ? "va" : ""} style={{ flex: x.series.length }}><i style={{ width: `${(hechas(x) / x.series.length) * 100}%` }} /></i>)}</div>
      <button type="button" className="redondo" aria-label="Ver todos los ejercicios" onClick={() => ponH("lista")}><List size={20} strokeWidth={1.7} /></button></header>
    {todas && !mira ? <Fin R={R} v={v} otro={v.rutina === "libre" && (() => ponH("anade"))} /> : !v.cal && !alguna ? <Calienta v={v} espera={!!cuenta || !!hoja} listo={() => { ponC("¡Dale!"); A.vivo((y) => ({ ...y, cal: true })); }} /> : descansa ? <Pausa R={R} v={v} ej={ej} /> : si >= 0 ? <Serie key={ej + "-" + si} R={R} v={v} ej={ej} si={si} />
      : <><div className="cuerpo"><div className="gesto"><Figura n={e.n} size="100%" /></div><h1 className={e.n.length > 26 ? "largo" : ""}><i className="t">{e.n}</i><small>Hecho: {e.series.map((s) => kgs(s, ejercicio(R, e.n).bw)).join(", ")}</small></h1><button type="button" className="sec" onClick={() => A.otraSerie(ej)}>Hacer otra serie</button></div><footer className="abajo">{todas ? <Bot onClick={() => ponM(false)}>Volver al final</Bot> : <Bot onClick={() => salta(v.ejercicios.findIndex((x) => hechas(x) < x.series.length))}>Ir a lo que falta</Bot>}<Vecinos v={v} ej={ej} /></footer></>}
    {cuenta && <Cuenta titulo={cuenta === "¡Dale!" ? v.ejercicios[ej].n : v.nombre} grito={cuenta} nivel={nv} frases={cuenta === "¡Calienta!" && nv !== null ? A.reta(R, v.ejercicios[0].n, nv) : null} fin={() => ponC(null)} />}
    {(hoja === "lista" || hoja === "anade") && <Lista R={R} v={v} ej={ej} anade={hoja === "anade"} salta={(i) => { ponM(todas); salta(i); }} cerrar={() => ponH(null)} />}
    {hoja === "opciones" && <Opciones R={R} v={v} ei={ej} cerrar={() => ponH(null)} />}
    {hoja === "salir" && <Hoja titulo="¿Qué hacemos?" cerrar={() => ponH(null)}><div className="menu">{(!todas || v.rutina === "libre") && <button type="button" onClick={() => { ponH(null); ir("hoy"); }}><b>Seguir luego</b><small>El entreno se queda abierto donde está</small></button>}{si >= 0 && (v.cal || alguna) && <button type="button" onClick={() => ponH("opciones")}><b>Saltar o cambiar este ejercicio</b><small>{e.n}</small></button>}{alguna && <button type="button" onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}><b>Terminar aquí</b><small>Se guardan las series que has hecho</small></button>}<button type="button" className="peligro" onClick={() => di("Entreno descartado", escribe({ vivo: null }))}><b>Descartar</b><small>No se guarda nada</small></button></div></Hoja>}
  </section>;
}

// ── Antes de entrenar ───────────────────────────────────────────────────────
function Plan({ R, hoy }) {
  // La cuenta atrás se deja hecha aquí, cuando la pantalla ya está quieta, para que al pulsar Empezar no espere a nada. Si te vas sin empezar, se suelta.
  const nv = planosDe(R); useEffect(() => {
    if (nv === null) return; let P; const t = setTimeout(() => import("../guerrero/planos.js").then((x) => { P = x; return P.prepara(nv, document.documentElement.clientWidth, innerHeight, quieto()); }).catch(() => {}), 450);
    return () => { clearTimeout(t); P?.suelta(3000); };
  }, [nv]);
  useEffect(() => { const t = setTimeout(() => { traeMias().catch(() => {}); conMas(); }, 6000); return () => clearTimeout(t); }, []); // para que también abran sin conexión
  const ci = cintas(R), h = sesiones(R), cintaHoy = tocaCinta(R, hoy) && !ci.some((c) => c.fecha === hoy), PL = planEntreno(R), sig = siguienteSesion(R), ops = [...Object.keys(PL.sesiones), ...(horario(R).diasCinta.length ? ["Cinta"] : [])];
  const [mia, ponMia] = useState(null), [el, ponE] = useState(null), [tec, ponT] = useState(null), [otra, ponO] = useState(false), n = ops.includes(el) ? el : cintaHoy ? "Cinta" : sig, C = cinta(R);
  let prox = hoy; for (let i = 0; i < 8 && (!tocaEntreno(R, prox) || h.some((s) => s.fecha === prox)); i++) prox = masDias(prox, 1);
  const hecho = h.some((s) => s.fecha === hoy) || ci.some((c) => c.fecha === hoy), toca = n === "Cinta" ? (cintaHoy ? "hoy" : null) : n === sig && tocaEntreno(R, prox) ? cuando(prox, hoy) : null;
  const pasa = otra && prox === hoy ? mueveEntreno(R, hoy) : {}, sinDiscos = n !== "Cinta" && !Object.values(val(R, "cfg/discos", {}).d || {}).some((x) => x > 0);
  return <>
    <section className="toca"><p>{toca ? <Tira>{hecho && toca !== "hoy" ? `Hoy ya está. Te toca ${toca}` : `Te toca ${toca}`}</Tira> : enPausa(R, hoy) ? "En pausa. Si te apetece, puedes hacerlo igual" : "Fuera del plan de hoy"}</p><h2>{n}</h2><p>{n === "Cinta" ? `${C.sub}. Unos ${C.min} min en total.` : `Unos ${PL.F.min} min. ${PL.F.lema}`}</p></section>
    {n === "Cinta" ? <div className="gesto suelto"><Figura n="Trote" size={190} /></div> : <ul className="ejs grande">{PL.sesiones[n].map((x) => x.n || x).map((e) => { const P = pauta(R, n, e), s = A.sugiere(R, e, P.series[0] === "aprox" ? 1 : 0, n); return <li key={e}><button type="button" onClick={() => ponT(e)}><Figura n={e} size={84} /><span><b>{e}</b><small>{P.series.length} {P.series.length === 1 ? "serie" : "series"} de {P.reps[0] === P.reps[1] ? P.reps[0] : `${P.reps[0]} a ${P.reps[1]}`}{s.kg ? `, con ${n1(s.kg)} kg ${comoSePesa(e)}`.trimEnd() : ""}</small></span></button></li>; })}</ul>}
    <div className="fijo"><Bot onClick={() => { (n === "Cinta" ? A.empiezaCinta : A.empieza)(n); /* sin transición: la cuenta atrás tapa de golpe y nada se cruza con ella */ }}>Empezar</Bot></div>
    {sinDiscos && <p className="flojo chico"><a href="#ajustes-entreno-discos">Dime qué discos tienes</a> y te propongo pesos que puedas montar.</p>}
    <button type="button" className="enlace otras" onClick={() => ponO(true)}>Hoy prefiero otra cosa</button>
    {otra && <Hoja titulo="Cambiar lo de hoy" cerrar={() => ponO(false)}><div className="menu">{ops.filter((x) => x !== n).map((x) => <button type="button" key={x} onClick={() => { ponO(false); fluido(() => ponE(x)); }}><b>{x}</b><small>{x === "Cinta" ? `Unos ${C.min} min` : x === sig ? (cintaHoy ? "La próxima de pesas" : "Es lo que tocaba") : "Es la siguiente. Después sigues en orden"}</small></button>)}{prox === hoy && n === sig && <button type="button" onClick={() => { ponO(false); const { d, cinta, antes } = A.mueveEntreno(hoy); di(`Lo dejamos para ${cuando(d, hoy)}${cinta ? ", en vez de la cinta" : ""}`, antes); }}><b>Hoy no puedo</b><small>{pasa.cinta ? `Pasa ${`a ${cuando(pasa.d, hoy)}`.replace("a el ", "al ")}, en vez de la cinta` : "Pasa al primer día libre"}</small></button>}</div>
      <h3 style={{ margin: "26px 0 4px" }}>Aparte de tu plan</h3><div className="menu">{rutinas(R).slice(0, 4).map((x) => <button type="button" key={x.id} onClick={() => { ponO(false); ponMia(x.id); }}><b>{x.n}</b><small>Tu rutina, {x.l.length} {x.l.length === 1 ? "ejercicio" : "ejercicios"}</small></button>)}{rutinas(R).length !== 0 && rutinas(R).length < 5 ? null : <button type="button" onClick={() => { ponO(false); ponMia("lista"); }}><b>Tus rutinas</b><small>{rutinas(R).length ? "Verlas todas" : "Móntate una o copia una hecha"}</small></button>}<button type="button" onClick={() => { ponO(false); ponMia("libre"); }}><b>Entreno libre</b><small>Vas eligiendo sobre la marcha</small></button></div></Hoja>}
    {mia && <Mias R={R} al={mia} cerrar={() => ponMia(null)} />}
    {tec && <Tecnica R={R} n={tec} cerrar={() => ponT(null)} />}
  </>;
}

const traeMias = () => import("../ui/Rutinas.jsx");
const Mias = (p) => <Aparte trae={traeMias} falla={(t) => <Hoja titulo="No se puede abrir" cerrar={p.cerrar}>{t}</Hoja>} {...p} />;

function Fases({ R }) {
  const [al, ponA] = useState(null), m = rutinas(R).length, PL = planEntreno(R), ids = Object.keys(PL.fases), va = ids.indexOf(PL.fase);
  return <><section><ol className="fases">{ids.map((i, k) => { const f = PL.fases[i]; return <li key={i} className={k < va ? "ok" : k === va ? "va" : ""}><b>{k === va ? <Tira>{f.n}</Tira> : f.n}</b><small>{f.dura ? `${f.dura} sesiones. ` : ""}{f.lema}</small>{k !== va && <button type="button" className="enlace" onClick={() => di(`Fase: ${f.n}`, escribe({ "cfg/entreno": { ...val(R, "cfg/entreno", {}), fase: i } }))}>Pasar a esta</button>}</li>; })}</ol><p className="flojo">{PL.notas || "Las fases pasan solas al completar sus sesiones."}</p></section>
    <section><h2>Aparte de tu plan</h2><div className="menu"><button type="button" onClick={() => ponA("lista")}><b>Tus rutinas</b><small>{m ? `${m} ${m === 1 ? "guardada" : "guardadas"}` : "Móntate una o copia una hecha"}</small></button><button type="button" onClick={() => ponA("libre")}><b>Entreno libre</b><small>Vas eligiendo sobre la marcha</small></button><button type="button" onClick={() => ponA("biblioteca")}><b>Ejercicios</b><small>Cómo se hacen y tus marcas en cada uno</small></button></div></section>
    {al && <Mias R={R} al={al} cerrar={() => ponA(null)} />}</>;
}

// Se quedó a medias otro día: se pregunta una vez, en vez de meterle en mitad de una serie de entonces.
function Olvidado({ R, v, f, hoy }) {
  const n = v.ejercicios.reduce((a, e) => a + hechas(e), 0), dia = cuando(f, hoy), total = v.ejercicios.reduce((a, e) => a + e.series.length, 0);
  return <section className="vivo"><Fondo /><Hoja titulo={`Dejaste a medias el entreno ${dia === "ayer" ? "de ayer" : dia.replace(/^el/, "del")}`} cerrar={() => ir("hoy")}><p className="flojo">{v.nombre}. Hiciste {n} de {total} series.</p><div className="menu">
    <button type="button" onClick={() => { A.termina(); di("Entreno guardado"); }}><b>Guardar lo que hice</b><small>Se queda con su fecha y sigues con el siguiente</small></button>
    <button type="button" onClick={() => A.sigueHoy()}><b>Seguirlo ahora</b><small>Se guardará con la fecha de hoy</small></button>
    <button type="button" className="peligro" onClick={() => di("Entreno descartado", escribe({ vivo: null }))}><b>Descartar</b><small>No se guarda nada</small></button></div></Hoja></section>;
}

export default function Entreno({ R, hoy }) {
  const v = val(R, "vivo"), [t, pon] = useState("Hoy"); useEffect(gasta, []);
  // Lo terminado y sin guardar se guarda solo: al entrar, pasado un rato o al salir de aquí.
  useEffect(() => { const f = (sale) => { const t = A.cierra(sale); if (t) di(t); }, t = setInterval(f, 30000, false); f(false); return () => { clearInterval(t); f(true); }; }, []);
  const viejo = aMedias(R); if (viejo) return <Olvidado R={R} v={v} f={viejo} hoy={hoy} />;
  if (v) return <Vivo R={R} v={v} />;
  if (val(R, "corriendo")) return <CintaViva R={R} />;
  return <><header className="cab"><h1>Entreno</h1></header>
    <div className="subs" role="group" aria-label="Ver">{["Hoy", "Progreso", "Plan"].map((x) => <button type="button" key={x} aria-pressed={t === x} onClick={() => fluido(() => pon(x), "pestana")}>{x}</button>)}</div>
    {t === "Hoy" ? <Plan R={R} hoy={hoy} /> : t === "Progreso" ? <Progreso R={R} hoy={hoy} /> : <Fases R={R} />}</>;
}
