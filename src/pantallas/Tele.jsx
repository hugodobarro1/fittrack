import { useEffect, useState } from "react";
import qrcode from "qrcode-generator";
import { ChevronLeft, ChevronRight, Minus, Plus, Timer } from "lucide-react";
import Cielo from "../ui/Cielo.jsx";
import { di, Icono, ir, Mensaje, Plato, Tic, useAhora, Demo } from "../ui/comun.jsx";
import { DEMO, escribe, useLocal, useR } from "../lib/store.js";
import { api, entraEnCasa } from "../lib/sync.js";
import { agenda, ahora, avisos, bajo, colorEj, compra, ejercicio, pauta, planEntreno, porCocinar, prever, raciones, recetas, sesiones, siguienteSesion, tandas } from "../lib/motor.js";
import { val } from "../lib/registros.js";
import { cantidad, objetivos } from "../lib/nutricion.js";
import { llevas } from "../lib/motor.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { COLOR_MUSCULO, TIPO_SERIE } from "../data/ejercicios.js";
import { aMin, cuando, iso, largo, masDias, minDe } from "../lib/fecha.js";
import { hazlo, subDe } from "./Hoy.jsx";
import { Anade, compra1 } from "./Compra.jsx";
import { Descanso, kgs, reloj } from "./Entreno.jsx";
import { FALLOS } from "./Ajustes.jsx";
import * as A from "../lib/acciones.js";

// Mando de la tele: las flechas saltan al botón más cercano en esa dirección.
function mando(e) {
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
  const act = document.activeElement;
  if (!dir || (act?.tagName === "INPUT" && dir[0])) return;
  const ops = [...document.querySelectorAll(".tele button:not(:disabled), .tele a, .tele input")].filter((x) => x.offsetParent);
  if (!ops.length) return;
  e.preventDefault();
  if (!ops.includes(act)) return ops[0].focus();
  const c = (r) => [r.left + r.width / 2, r.top + r.height / 2], [x, y] = c(act.getBoundingClientRect());
  let mejor, min = Infinity;
  for (const o of ops) {
    if (o === act) continue;
    const [a, b] = c(o.getBoundingClientRect()), av = (a - x) * dir[0] + (b - y) * dir[1], la = Math.abs((a - x) * dir[1]) + Math.abs((b - y) * dir[0]);
    if (av < 4) continue;
    const s = av + la * 2.5;
    if (s < min) { min = s; mejor = o; }
  }
  mejor?.focus();
  mejor?.scrollIntoView({ block: "nearest" });
}

const hora = (d) => d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

export default function Tele({ modo, d }) {
  const L = useLocal(), R = useR();
  useEffect(() => {
    document.documentElement.classList.add("en-tele");
    addEventListener("keydown", mando);
    let w; const pide = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((x) => { w = x; }, () => {}); };
    pide(); document.addEventListener("visibilitychange", pide);
    return () => { document.documentElement.classList.remove("en-tele"); removeEventListener("keydown", mando); document.removeEventListener("visibilitychange", pide); w?.release?.(); };
  }, []);
  const nueva = !DEMO && !L.casa && !Object.values(R).some((r) => r.t > 1);
  if (modo === "unir" ? !L.casa : nueva) return <div className="tele"><Unir /></div>;
  const P = { salon: Salon, cocina: Cocina, gimnasio: Gimnasio }[modo];
  if (!P) return <div className="tele elige"><h1>¿Dónde está esta pantalla?</h1><div>{[["salon", "Salón", "evento", "Tu día entero de un vistazo"], ["cocina", "Cocina", "olla", "Qué comes, la receta y la compra"], ["gimnasio", "Gimnasio", "entreno", "Los ejercicios y tus series"]].map(([i, n, ic, t]) => <a key={i} href={"#tele-" + i}><Icono de={ic} size={64} /><b>{n}</b><span>{t}</span></a>)}</div><Mensaje /></div>;
  return <div className={"tele " + modo}><header><h1>{modo === "salon" ? largo(iso(d)) : modo === "cocina" ? "Cocina" : "Gimnasio"}</h1><nav>{[["salon", "Salón"], ["cocina", "Cocina"], ["gimnasio", "Gimnasio"]].map(([i, n]) => <a key={i} href={"#tele-" + i} aria-current={i === modo ? "page" : undefined}>{n}</a>)}<a href="#hoy">Salir</a></nav><time>{hora(d)}</time></header><P R={R} d={d} hoy={iso(d)} g={L.google} /><Mensaje /></div>;
}

function Unir() {
  const [c, pon] = useState(null), [mal, ponM] = useState(null), [vez, ponV] = useState(0);
  useEffect(() => {
    let vivo = true, t;
    (async () => {
      try {
        const x = await api("casa", { accion: "codigo" });
        if (!vivo) return;
        pon(x.codigo); ponM(null);
        const mira = async () => {
          try { const y = await api("casa", { accion: "esperar", ...x }); if (y.casa) { await entraEnCasa(y.casa); return ir("tele"); } } catch (e) { if (e.codigo === "codigo-caducado") return vivo && ponV((n) => n + 1); }
          if (vivo) t = setTimeout(mira, 3000);
        };
        t = setTimeout(mira, 3000);
      } catch (e) { if (vivo) ponM(FALLOS[e.codigo] || "No hay conexión."); }
    })();
    return () => { vivo = false; clearTimeout(t); };
  }, [vez]);
  const url = location.origin + location.pathname, q = c && (() => { const x = qrcode(0, "M"); x.addData(url + "#unir-" + c); x.make(); return x.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); })();
  return <div className="unir"><div><h1>Une esta pantalla a tu casa</h1>{mal ? <><p>{mal}</p><button type="button" className="pri" onClick={() => ponV(vez + 1)}>Probar otra vez</button></> : <><p>Apunta con la cámara de tu móvil al código, o escribe este número en Ajustes, Tus pantallas.</p><p className="codigo">{c ? c.slice(0, 3) + " " + c.slice(3) : "…"}</p></>}<a href="#hoy">Volver</a></div>{q && !mal && <div className="qr" dangerouslySetInnerHTML={{ __html: q }} />}</div>;
}

const verReceta = (r, n) => { escribe({ "tele/cocina": { r, paso: 0, n } }); ir("tele-cocina"); };

function Salon({ R, d, hoy, g }) {
  const items = agenda(R, hoy, hoy, g), y = ahora(items, d), av = avisos(R, d, g).slice(0, 3), m = minDe(d);
  const luego = items.filter((i) => i !== y && !i.hecho && i.hora && i.tipo !== "suplemento" && aMin(i.hora) >= m - 60).slice(0, 4), man = agenda(R, masDias(hoy, 1), hoy, g).filter((i) => ["evento", "google", "entreno", "cocinar"].includes(i.tipo) || i.slot === "Comida").slice(0, 3);
  const o = objetivos(R), l = llevas(R, hoy), rec = (rid) => verReceta(rid, recetas(R)[rid].tanda);
  return <>
    <div className="cielo"><Cielo R={R} items={items} d={d} ancho={1100} alto={250} />
      <div className="ahora">{y ? <>{y.tipo === "comida" ? <Plato ing={y.rac.todo} vaso={y.rac.r.vaso} size="9em" /> : <span className={"ico xl " + y.tipo}><Icono de={y.tipo} size="4em" /></span>}<span><em>{aMin(y.hora) > m ? `A las ${y.hora}` : "Ahora"}</em><strong>{y.n}</strong><small>{subDe(y)}</small></span>
        {!["evento", "google"].includes(y.tipo) && <button type="button" className="pri" onClick={() => (y.tipo === "entreno" ? ir("tele-gimnasio") : hazlo(y, hoy, { cocina: rec }))}>{y.tipo === "entreno" ? "Empezar" : y.tipo === "cocinar" || y.de === "cocinar" ? "Ver receta" : "Hecho"}</button>}</> : <span><strong>Por hoy, nada más.</strong></span>}</div></div>
    <div className="cols"><section><h2>Luego</h2><ul className="lt">{luego.map((i) => <li key={i.k}><time>{i.hora}</time>{i.tipo === "comida" ? <Plato ing={i.rac.todo} vaso={i.rac.r.vaso} size="2.6em" /> : <span className={"ico " + i.tipo}><Icono de={i.tipo} size="1.4em" /></span>}<b>{i.n}</b></li>)}{!luego.length && <li>Nada más por hoy.</li>}</ul></section>
      <section><h2>Que no se te pase</h2><ul className="lt">{av.map((a) => <li key={a.k} className={"p" + a.p}><span className="ico"><Icono de={a.icono} size="1.4em" /></span><span><b>{a.n}</b><small>{a.sub}</small></span></li>)}{!av.length && <li>Todo bajo control.</li>}</ul></section>
      <section><h2>Mañana</h2><ul className="lt">{man.map((i) => <li key={i.k}><time>{i.hora || "Todo el día"}</time><b>{i.n}</b></li>)}</ul><p className="hoykcal"><b>{Math.round(l.kcal).toLocaleString("es-ES")}</b> de {o.kcal.toLocaleString("es-ES")} kcal y <b>{Math.round(l.p)}</b> de {o.prot} g de proteína</p><Demo /></section></div>
  </>;
}

let audio;
function pita() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); [0, 0.35, 0.7].forEach((t) => { const o = audio.createOscillator(), v = audio.createGain(); o.frequency.value = 880; o.connect(v).connect(audio.destination); v.gain.setValueAtTime(0.25, audio.currentTime + t); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.3); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.3); }); } catch { /* sin sonido */ } }

function Receta({ R, x }) {
  const r = recetas(R)[x.r], n = x.n || 1, paso = Math.min(x.paso, r.pasos.length - 1), pon = (c) => escribe({ "tele/cocina": { ...x, ...c } });
  useAhora(500);
  const t = r.pasos[paso]?.match(/(?:(\d+)-)?(\d+) minutos?/), q = x.fin ? Math.ceil((x.fin - Date.now()) / 1000) : 0;
  useEffect(() => { if (x.fin && q === 0) pita(); }, [q === 0]);
  const ing = r.tanda ? r.ing : { ...r.ing, ...r.dia };
  return <div className="receta">
    <aside><Plato ing={ing} vaso={r.vaso} size="8em" /><h2>{r.n}</h2><p>{r.base ? `Salen ${cantidad(r.base, r.rinde * n)}` : n > 1 ? `${n} raciones` : "1 ración"}, {r.min} min</p><ul className="ings">{Object.entries(ing).sort((a, b) => b[1] - a[1]).map(([i, g]) => <li key={i}><i style={{ background: ALIMENTOS[i].color }} /><span>{ALIMENTOS[i].n}</span><b>{cantidad(i, g * n)}</b></li>)}</ul></aside>
    <div className="paso"><p>Paso {paso + 1} de {r.pasos.length || 1}</p><strong>{r.pasos[paso] || "Sin pasos apuntados."}</strong>
      {x.fin ? <button type="button" className={"cron" + (q <= 0 ? " ya" : "")} onClick={() => pon({ fin: null })}><Timer size="1.2em" />{q > 0 ? reloj(q) : "¡Tiempo! Pulsa para parar"}</button> : t && <button type="button" className="cron" onClick={() => { pon({ fin: Date.now() + t[2] * 6e4 }); }}><Timer size="1.2em" />Poner {t[2]} min</button>}
      <div className="botones"><button type="button" className="sec" disabled={!paso} onClick={() => pon({ paso: paso - 1 })}><ChevronLeft size="1.3em" />Atrás</button>
        {paso < r.pasos.length - 1 ? <button type="button" className="pri" autoFocus onClick={() => pon({ paso: paso + 1 })}>Siguiente<ChevronRight size="1.3em" /></button> : <button type="button" className="pri" onClick={() => { if (r.base) { di("Tomate frito listo", A.cocinar(x.r, 0, n)); } else if (r.tanda) { const nev = Math.min(1, n); di(`${n} raciones guardadas: ${nev} a la nevera y ${n - nev} al congelador`, A.cocinar(x.r, nev, n - nev)); } escribe({ "tele/cocina": null }); }}>{r.base ? "Ya está hecho" : r.tanda ? "Cocinado, guardar raciones" : "Terminado"}</button>}
        <button type="button" className="sec" onClick={() => escribe({ "tele/cocina": null })}>Salir</button></div></div></div>;
}

function Cocina({ R, d, hoy }) {
  const x = val(R, "tele/cocina"), rs = recetas(R);
  if (x && rs[x.r]) return <Receta R={R} x={x} />;
  const rac = raciones(R, hoy), pr = prever(R, hoy), pc = porCocinar(R, hoy, pr), l = compra(R, hoy), hechas = tandas(R).filter((t) => rs[t.r]), m = minDe(d);
  const cuenta = {}; hechas.forEach((t) => { cuenta[t.r] = (cuenta[t.r] || 0) + t.quedan; });
  const H = agenda(R, hoy, hoy, [], pr).filter((i) => i.tipo === "comida"), sig = H.find((i) => !i.hecho && aMin(i.hora) > m - 120);
  return <div className="cols coc">
    <section><h2>Hoy comes</h2><ul className="lt grandes">{H.map((i) => <li key={i.k} className={(i.hecho ? "hecho " : "") + (i === sig ? "sig" : "")}><button type="button" onClick={() => verReceta(i.rid, rs[i.rid].tanda || 1)}><Plato ing={i.rac.todo} vaso={i.rac.r.vaso} size={i === sig ? "5.5em" : "3em"} /><span><small>{i.slot}, {i.hora}</small><b>{i.n}</b></span></button>{i.de !== "cocinar" && <Tic ok={i.hecho} label={"Hecho: " + i.n} onClick={() => hazlo(i, hoy)} />}</li>)}</ul></section>
    <section><h2>Toca cocinar</h2><ul className="lt">{pc.slice(0, 3).map((c, i) => <li key={i}><button type="button" onClick={() => verReceta(c.r, c.raciones)}><Plato ing={rs[c.r].ing} size="3em" /><span><b>{rs[c.r].n}</b><small>{cuando(c.dia, hoy)}, {rs[c.r].min} min</small></span></button></li>)}{!pc.length && <li>Nada esta semana.</li>}</ul>
      <h2>Ya hecho</h2><ul className="lt">{Object.entries(cuenta).map(([i, n]) => <li key={i}><b className="n">{n}</b><span>{rs[i].n}</span></li>)}{!hechas.length && <li>No queda nada cocinado.</li>}</ul></section>
    <section className="lista"><h2>Comprar<small>{l.length}</small></h2><Anade grande /><ul className="lt">{l.map((c) => <li key={c.clave}><Tic label={"Comprado: " + c.n} onClick={() => compra1(c)} /><span><b>{c.n}</b>{c.texto && <small>{c.texto}</small>}</span></li>)}</ul></section></div>;
}

const Sube = ({ n, u, x, paso = 1, pon }) => <div className="sube"><button type="button" aria-label={`Bajar ${u}`} onClick={() => pon(Math.max(0, x - paso))}><Minus size="1em" /></button><span><b>{String(x).replace(".", ",")}</b>{n}</span><button type="button" aria-label={`Subir ${u}`} onClick={() => pon(x + paso)}><Plus size="1em" /></button></div>;

function Gimnasio({ R, hoy }) {
  const v = val(R, "vivo"), sig = siguienteSesion(R);
  if (!v) { const u = sesiones(R).slice(-1)[0]; return <div className="cols gin0"><section className="toca"><em>Hoy</em><strong>{sig}</strong><button type="button" className="pri" autoFocus onClick={() => A.empieza(sig)}>Empezar</button><p>{planEntreno(R).F.n}. {planEntreno(R).F.lema}</p>{u && <p>Último: {bajo(u.nombre)}, {cuando(u.fecha, hoy)}, {u.min} min</p>}</section><section><ul className="lt">{planEntreno(R).sesiones[sig].map((x) => x.n || x).map((e) => { const s = A.sugiere(R, e, 1, sig); return <li key={e}><i style={{ background: colorEj(R, e) }} /><b>{e}</b><span>{s.kg === null ? `${s.reps} repes` : kgs(s, ejercicio(R, e).bw)}</span></li>; })}</ul></section></div>; }
  const ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], L = ejercicio(R, e.n), si = e.series.findIndex((s) => !s.ok), s = e.series[si], g = si >= 0 && A.sugiere(R, e.n, si);
  const kg = s ? s.kg ?? (e.series[si - 1]?.t === s.t ? e.series[si - 1].kg : null) ?? g.kg ?? 0 : 0, re = s ? s.reps ?? g.reps : 0, sigE = v.ejercicios[ej + 1], todo = v.ejercicios.every((x) => x.series.every((y) => y.ok));
  return <div className="gim" style={{ "--c": COLOR_MUSCULO[e.m] }}>
    <div className="izq"><p>{e.m}, ejercicio {ej + 1} de {v.ejercicios.length}</p><h2>{e.n}</h2>
      <ol className="ss">{e.series.map((x, i) => <li key={i} className={x.ok ? "ok" : i === si ? "va" : ""}><small>{TIPO_SERIE[x.t] === "Serie" ? `Serie ${i + 1}` : TIPO_SERIE[x.t]}</small><b>{x.ok ? kgs(x, L.bw) : i === si ? "Ahora" : ""}</b></li>)}</ol>
      {s ? <div className="mete">{!L.bw && <Sube n="kg" u="kilos" x={kg} pon={(kg) => A.serie(ej, si, { kg })} />}<Sube n={e.n === "Plancha" ? "seg" : "repes"} u="repeticiones" x={re} pon={(reps) => A.serie(ej, si, { reps })} /><button type="button" className="pri" autoFocus onClick={() => A.serie(ej, si, { ok: true, kg: L.bw ? 0 : kg, reps: re })}>Serie hecha</button></div>
        : <div className="mete">{todo ? <button type="button" className="pri" onClick={() => { const r = A.termina(); di(r?.marcas.length ? `Récord en ${r.marcas.join(", ")}` : "Entreno guardado"); }}>Terminar entreno</button> : <button type="button" className="pri" onClick={() => A.vivo((y) => ({ ...y, ej: y.ejercicios.findIndex((z) => z.series.some((w) => !w.ok)) }))}>Ir a lo que falta</button>}</div>}
      <div className="botones"><button type="button" className="sec" disabled={!ej} onClick={() => A.vivo((y) => ({ ...y, ej: ej - 1 }))}><ChevronLeft size="1.2em" />Anterior</button><button type="button" className="sec" disabled={!sigE} onClick={() => A.vivo((y) => ({ ...y, ej: ej + 1 }))}>{sigE ? `Luego: ${sigE.n}` : "Es el último"}<ChevronRight size="1.2em" /></button></div></div>
    <div className="der">{v.descanso > Date.now() ? <Descanso v={v} grande /> : <><h3>Técnica</h3><p className="lema">{pauta(R, v.nombre, e.n).nota} {planEntreno(R).F.lema}</p><ul className="cues">{L.cues.map((c) => <li key={c}>{c}</li>)}</ul></>}</div></div>;
}
