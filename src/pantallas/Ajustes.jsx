import { useRef, useState } from "react";
import { ChevronRight, CircleCheck, Copy, RefreshCw, Tv } from "lucide-react";
import { Chips, Contador, di, Hoja, ir } from "../ui/comun.jsx";
import { DEMO, escribe, estado, ponLocal, recibe, useLocal, useR, vacia } from "../lib/store.js";
import { api, creaCasa, leeGoogle, sincroniza } from "../lib/sync.js";
import { val } from "../lib/registros.js";
import { guion } from "../lib/guion-google.js";
import { generaSemana, gustos, horario, menu, comidos, recetas, suplementosActivos } from "../lib/motor.js";
import { abre, aRegistros, cierra, informe, resumen, revisa } from "../lib/plan.js";
import { objetivos, perfil, pesoActual } from "../lib/nutricion.js";
import { ALERGENOS, ALIMENTOS } from "../data/alimentos.js";
import { SUPLEMENTOS } from "../data/suplementos.js";
import { SLOTS } from "../data/recetas.js";
import { DIAS, iso, lunes, masDias } from "../lib/fecha.js";

export const FALLOS = {
  "falta-almacen": "Falta el almacén en Vercel. Es un paso de una sola vez.", "sin-servidor": "Esta versión no tiene servidor.", "casa-no-existe": "Esta casa ya no existe en el servidor.",
  "codigo-caducado": "Ese código ha caducado. Mira el que sale ahora en la pantalla.", "url-no-valida": "Esa dirección no es la del guion: tiene que acabar en /exec.", "clave-google": "El guion de Google es de otra conexión. Copia el texto otra vez y vuelve a publicarlo.", "google-no-responde": "Google no responde. Prueba en un rato.",
};
const fallo = (e) => di(FALLOS[e.codigo] || "No hay conexión. Prueba otra vez.");

function guardaGustos(R, cambio) { // rehace los días que quedan con lo nuevo
  const g = { ...gustos(R), ...cambio }, R2 = { ...R, "cfg/gustos": { v: g, t: Infinity } }, hoy = iso(new Date()), c = { "cfg/gustos": g };
  for (let w = 0; w < 3; w++) {
    const l = masDias(lunes(hoy), 7 * w), s = generaSemana(R2, l);
    for (const f in s) if (f >= hoy) { const m = menu(R, f), ya = comidos(R, f), g2 = menu(R2, f); c["menu/" + f] = Object.fromEntries(SLOTS.map((x) => [x, ya[x] ? m[x] : g2[x] === m[x] ? m[x] : s[f][x]])); }
  }
  return escribe(c);
}

function Num({ id, n, v, pon, u }) {
  return <label>{n}<input id={id} key={v} inputMode="decimal" defaultValue={String(v).replace(".", ",")} onBlur={(e) => { const x = parseFloat(e.target.value.replace(",", ".")); if (x > 0 && x !== v) pon(x); }} />{u}</label>;
}

function Pantallas({ R }) {
  const L = useLocal(), [cod, ponC] = useState(""), [esp, ponE] = useState(false);
  const con = async (f) => { ponE(true); try { await f(); } catch (e) { if (e.codigo === "falta-almacen") ponLocal({ sync: e.codigo }); fallo(e); } ponE(false); };
  if (DEMO) return <><p className="flojo">La tele abre una página propia, se une con un código de 6 cifras y va pasando sola lo de hoy, la compra, el calendario y el entreno.</p><Ver /></>;
  if (!L.casa) return <>
    <p>Crea tu casa y todo lo que apuntes aparecerá en el móvil, la tele y la cocina.</p>
    {L.sync === "falta-almacen" && <ol className="pasos"><li>Abre tu proyecto en <a href="https://vercel.com/marketplace/upstash/upstash-kv" target="_blank" rel="noreferrer">Vercel, Upstash Redis</a> y pulsa Install. El plan gratis vale.</li><li>Conéctalo al proyecto fittrack.</li><li>Vuelve a desplegar y pulsa otra vez el botón de abajo.</li></ol>}
    <button type="button" className="pri" disabled={esp} onClick={() => con(async () => { await creaCasa(); di("Casa creada"); })}>{esp ? "Creando…" : "Crear mi casa"}</button>
    <Ver /></>;
  return <>
    <p className={L.sync === "ok" ? "bien" : "ojo"}>{L.sync === "ok" ? <><CircleCheck size={18} /> Casa conectada</> : FALLOS[L.sync] || "Sin conexión. Se guardará al volver."}</p>
    <p>En la tele, abre el navegador y entra en <b>{location.host}/tv</b>. Escribe aquí el código que salga:</p>
    <form className="apunta" onSubmit={(e) => { e.preventDefault(); con(async () => { await api("casa", { accion: "unir", casa: L.casa, codigo: cod }); di("Tele unida"); ponC(""); }); }}><input id="codigo" inputMode="numeric" maxLength={6} value={cod} onChange={(e) => ponC(e.target.value.replace(/\D/g, ""))} placeholder="123456" aria-label="Código de la pantalla" /><button type="submit" className="pri" disabled={cod.length !== 6 || esp}>Unir</button></form><Ver /></>;
}
const Ver = () => <a className="sec" href="#tele"><Tv size={20} />Ver cómo queda en la tele</a>;

export function UnirPantalla({ codigo }) {
  const L = useLocal(), ok = /^\d{6}$/.test(codigo);
  const cerrar = () => ir("ajustes");
  return <Hoja titulo="Unir una pantalla" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!ok || !L.casa} onClick={async () => { try { await api("casa", { accion: "unir", casa: L.casa, codigo }); di("Tele unida"); cerrar(); } catch (e) { fallo(e); } }}>Sí, es mía</button>}>
    <p className="codigo">{ok ? codigo : "Código no válido"}</p><p>{L.casa ? "Comprueba que es el mismo número que ves en la pantalla. Podrá ver y cambiar todo lo de tu casa." : "Primero crea tu casa en Ajustes, desde este móvil."}</p></Hoja>;
}

function Google({ R }) {
  const L = useLocal(), cfg = val(R, "cfg/google", {}), [t, pon] = useState(""), [esp, ponE] = useState(false), clave = useRef(null);
  clave.current ||= [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (DEMO) return <p className="flojo">En tu app, lo que pongas aquí aparece en Google Calendar, y al revés, sin que tengas que confirmar nada. Los eventos de Google que ves ahora son de ejemplo.</p>;
  if (!L.casa) return <p className="flojo">Primero crea tu casa, aquí arriba.</p>;
  if (cfg.clave) return <><p className={L.googleError ? "ojo" : "bien"}>{L.googleError ? FALLOS[L.googleError] || "No se ha podido leer." : <><CircleCheck size={18} /> Conectado en los dos sentidos</>}</p><div className="dos"><button type="button" className="sec" onClick={() => leeGoogle(true).then(() => di("Calendario actualizado"), fallo)}><RefreshCw size={18} />Actualizar</button><button type="button" className="sec" onClick={() => { escribe({ "cfg/google": null }); ponLocal({ google: null, googleError: null }); }}>Quitar</button></div></>;
  return <><ol className="pasos"><li><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(guion(clave.current)).then(() => di("Copiado"), () => di("No se ha podido copiar"))}><Copy size={18} />Copia este texto</button></li><li>Abre <a href="https://script.google.com/create" target="_blank" rel="noreferrer">script.google.com</a>, borra lo que haya, pégalo y guarda.</li><li>Pulsa Implementar, Nueva implementación, tipo Aplicación web. En "Ejecutar como", tú. En "Quién tiene acceso", Cualquier usuario.</li><li>Acepta los permisos y pega aquí la dirección que te da, la que acaba en /exec.</li></ol>
    <form className="apunta" onSubmit={async (e) => { e.preventDefault(); ponE(true); const antes = escribe({ "cfg/google": { url: t.trim(), clave: clave.current } }); try { await sincroniza(); await leeGoogle(true); di("Google Calendar conectado"); } catch (x) { escribe(antes); ponLocal({ googleError: null }); fallo(x); } ponE(false); }}><input id="guion" value={t} onChange={(e) => pon(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" aria-label="Dirección de tu guion de Google" autoComplete="off" /><button type="submit" className="pri" disabled={!t.trim() || esp}>{esp ? "Probando…" : "Conectar"}</button></form>
    <p className="flojo chico">Sin la clave que lleva dentro, esa dirección no contesta. No la compartas.</p></>;
}

// Lo que propone un asesor: se lee entero antes de aceptar.
export function PlanNuevo({ codigo }) {
  const R = useR();
  let p, mal = [];
  try { p = abre(codigo); mal = revisa(p, Object.keys(recetas(R))); } catch { mal = ["El enlace está cortado o no es un plan."]; }
  const cerrar = () => ir("hoy");
  if (mal.length) return <Hoja titulo="Este plan no se puede abrir" cerrar={cerrar}><ul className="cues">{mal.map((m) => <li key={m}>{m}</li>)}</ul></Hoja>;
  return <Hoja titulo={p.titulo} cerrar={cerrar} pie={<><button type="button" className="sec" onClick={cerrar}>Ahora no</button><button type="button" className="pri" onClick={() => { di("Plan aplicado", aplica(R, p)); cerrar(); }}>Aplicar</button></>}>
    {p.de && <p className="flojo">De tu {p.de}</p>}{p.porque && <p className="grande">{p.porque}</p>}<h3>Qué cambia</h3><ul className="cues">{resumen(p).map((x) => <li key={x}>{x}</li>)}</ul></Hoja>;
}
function aplica(R, p) {
  const hoy = iso(new Date()), c = aRegistros(p, R, hoy);
  const antes = escribe(c);
  if (!p.nutricion && !p.recetas && !p.gustos) return antes;
  const R2 = estado(), m = {}; // los días que quedan se rehacen con lo nuevo, salvo los que traiga el plan
  for (let w = 0; w < 3; w++) { const s = generaSemana(R2, masDias(lunes(hoy), 7 * w)); for (const f in s) if (f >= hoy && !p.menu?.[f]) { const ya = comidos(R2, f), v = menu(R2, f); m["menu/" + f] = Object.fromEntries(SLOTS.map((x) => [x, ya[x] ? v[x] : s[f][x]])); } }
  return { ...escribe(m), ...antes };
}

export default function Ajustes() {
  const R = useR(), p = perfil(R), o = objetivos(R), h = horario(R), g = gustos(R), sup = val(R, "cfg/suplementos", {}), [q, ponQ] = useState(""), [borra, ponB] = useState(false), [copia, ponCo] = useState(null), [pl, ponPl] = useState(null);
  const P = (k) => (v) => escribe({ "cfg/perfil": { ...p, [k]: v } }), H = (k) => (v) => escribe({ "cfg/horario": { ...val(R, "cfg/horario", {}), [k]: v } });
  const alt = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const dias = (k) => <Chips label={k} v={h[k]} pon={(d) => H(k)(alt(h[k], d).sort())} ops={DIAS.map((d, i) => [i, d.slice(0, 3)])} />;
  const act = suplementosActivos(R);
  const Hora = (k, n) => <label key={k}>{n}<input id={"h-" + k} type="time" value={h[k]} onChange={(e) => e.target.value && H(k)(e.target.value)} /></label>;
  return (
    <>
      <header className="cab plano"><h1>Ajustes</h1></header>
      <section><h2>Tus teles</h2><Pantallas R={R} /></section>
      <section><h2>Google Calendar</h2><Google R={R} /></section>
      <section><h2>Tus asesores</h2><p>Cuando tu nutricionista o tu entrenador cambien algo, te mandarán un enlace. Lo abres aquí, ves qué cambia y decides.</p>
        <div className="dos"><button type="button" className="sec" onClick={() => navigator.clipboard.writeText(informe(R, iso(new Date()))).then(() => di("Informe copiado. Pégalo en su hilo"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar mi informe</button><button type="button" className="sec" onClick={() => ponPl("")}>Pegar un plan</button></div>
        <p className="flojo chico">El informe resume tus últimas 4 semanas: peso, comidas marcadas y entrenos.</p></section>
      <section><h2>Tu objetivo</h2>
        <div className="dos"><Num id="p-peso" n="Empezaste en (kg)" v={p.peso} pon={P("peso")} /><Num id="p-meta" n="Quieres llegar a (kg)" v={p.meta} pon={P("meta")} /><Num id="p-edad" n="Edad" v={p.edad} pon={P("edad")} /><Num id="p-alt" n="Altura (cm)" v={p.altura} pon={P("altura")} /></div>
        <div className="fila"><span><b>En cuántas semanas</b><small>{Math.abs((p.meta - p.peso) / p.semanas).toLocaleString("es-ES", { maximumFractionDigits: 2 })} kg por semana</small></span><Contador label="semanas" v={p.semanas} min={4} max={60} pon={P("semanas")} /></div>
        <Chips label="Actividad" v={p.actividad} pon={P("actividad")} ops={[[1.3, "Casi no me muevo"], [1.45, "Oficina y 2 a 4 entrenos"], [1.6, "Activo o 5 entrenos"], [1.75, "Muy activo"]]} />
        <p className="cuenta"><b>{o.kcal.toLocaleString("es-ES")} kcal</b> al día, con <b>{o.prot} g</b> de proteína</p>
        <p className="flojo">Con {pesoActual(R).toLocaleString("es-ES")} kg gastas unas {o.gasto.toLocaleString("es-ES")} kcal al día (fórmula Mifflin-St Jeor). {p.ajuste ? `He ${p.ajuste > 0 ? "sumado" : "restado"} ${Math.abs(p.ajuste)} según tu báscula. ` : ""}Es una estimación: por eso se corrige con tu peso real cada dos semanas.</p></section>
      <section><h2>Lo que no comes</h2><h3>Alergias o intolerancias</h3><Chips label="Alergias" v={g.alergias} pon={(a) => di("Menú rehecho", guardaGustos(R, { alergias: alt(g.alergias, a) }))} ops={ALERGENOS.map((a) => [a, a[0].toUpperCase() + a.slice(1)])} />
        <h3>No me gusta</h3><Chips label="No me gusta" v={g.no} pon={(i) => di("Menú rehecho", guardaGustos(R, { no: alt(g.no, i) }))} ops={g.no.map((i) => [i, ALIMENTOS[i].n])} />
        <input id="no-gusta" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Busca un alimento" aria-label="Busca un alimento que no te guste" autoComplete="off" />
        {q && <div className="chips">{Object.entries(ALIMENTOS).filter(([i, a]) => !g.no.includes(i) && a.n.toLowerCase().includes(q.toLowerCase())).slice(0, 6).map(([i, a]) => <button type="button" key={i} onClick={() => { di("Menú rehecho", guardaGustos(R, { no: [...g.no, i] })); ponQ(""); }}>{a.n}</button>)}</div>}
        {g.vetadas.length > 0 && <button type="button" className="enlace" onClick={() => escribe({ "cfg/gustos": { ...g, vetadas: [] } })}>Recuperar {g.vetadas.length} platos descartados</button>}
        <p className="flojo chico">Si tienes una alergia seria, revisa siempre las etiquetas: aquí no se controlan las trazas.</p></section>
      <section><h2>Tu horario</h2><div className="tresc">{[["despertar", "Te levantas"], ...SLOTS.map((s) => [s, s]), ["entreno", "Entrenas"], ["cocina", "Cocinas (diario)"], ["cocinaFinde", "Cocinas (finde)"], ["dormir", "Te acuestas"]].map(([k, n]) => Hora(k, n))}</div>
        <h3>Días de fuerza</h3>{dias("diasEntreno")}<h3>Días de cinta</h3>{dias("diasCinta")}<h3>Días de cocina</h3>{dias("diasCocina")}</section>
      <section><h2>Suplementos</h2>{Object.entries(SUPLEMENTOS).map(([id, s]) => { const on = act.find((a) => a.id === id); return (
        <div className="supl" key={id}><div className="fila"><span><b>{s.n}</b><small>{s.nivel === "si" ? "Merece la pena para ti" : "Solo en algunos casos"}. {s.dosis}</small></span><button type="button" role="switch" aria-checked={!!on} aria-label={s.n} className="inter" onClick={() => escribe({ "cfg/suplementos": { ...sup, [id]: { ...sup[id], on: !on, stock: sup[id]?.stock ?? null } } })} /></div>
          <p className="flojo">{s.por} {s.fuente && <a href={s.fuente} target="_blank" rel="noreferrer">{s.fn}</a>}</p>
          {on && <div className="fila"><small>{on.stock === null ? "Dime cuántas tomas te quedan y te aviso" : "Tomas que te quedan"}</small><Contador label={`tomas de ${s.n}`} v={on.stock ?? 0} max={400} pon={(n) => escribe({ "cfg/suplementos": { ...sup, [id]: { on: true, stock: n } } })} /></div>}</div>); })}
        <p className="flojo">El menú llega a tu proteína solo con comida, sin batidos de proteína. Si tomas medicación o tienes algo de riñón, consulta antes con tu médico.</p></section>
      <section><h2>Copia de seguridad</h2><div className="dos"><button type="button" className="sec" onClick={() => navigator.clipboard.writeText(JSON.stringify(R)).then(() => di("Copiado. Pégalo en un sitio seguro"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar mis datos</button><button type="button" className="sec" onClick={() => ponCo("")}>Restaurar</button></div>
        <button type="button" className="enlace peligro" onClick={() => ponB(true)}>Borrar los datos de este aparato</button></section>
      {pl !== null && <Hoja titulo="Pegar un plan" cerrar={() => ponPl(null)} pie={<button type="button" className="pri" disabled={!pl.trim()} onClick={() => { const c = pl.trim().match(/#plan-([\w-]+)/)?.[1]; try { ir("plan-" + (c || cierra(JSON.parse(pl)))); } catch { di("Eso no parece un plan"); } }}>Ver qué cambia</button>}><textarea id="plan" rows={7} value={pl} onChange={(e) => ponPl(e.target.value)} aria-label="Pega aquí el enlace o el texto del plan" placeholder="Pega aquí el enlace o el texto" /></Hoja>}
      {copia !== null && <Hoja titulo="Restaurar copia" cerrar={() => ponCo(null)} pie={<button type="button" className="pri" disabled={!copia.trim()} onClick={() => { try { const x = JSON.parse(copia); if (!Object.keys(x).length || !Object.values(x).every((r) => r && typeof r.t === "number" && "v" in r)) throw 0; recibe(x); escribe(Object.fromEntries(Object.entries(x).filter(([k]) => estado()[k]?.t === x[k].t && x[k].t > 1).map(([k, r]) => [k, r.v]))); di("Datos restaurados"); ponCo(null); } catch { di("Ese texto no es una copia de esta app"); } }}>Restaurar</button>}><textarea id="copia" rows={8} value={copia} onChange={(e) => ponCo(e.target.value)} aria-label="Pega aquí tu copia" placeholder="Pega aquí el texto copiado" /></Hoja>}
      {borra && <Hoja titulo="¿Borrar todo aquí?" cerrar={() => ponB(false)} pie={<><button type="button" className="sec" onClick={() => ponB(false)}>Cancelar</button><button type="button" className="pri peligro" onClick={() => { vacia(); ir("hoy"); location.reload(); }}>Borrar</button></>}><p>Se borra lo guardado en este aparato y se desconecta de la casa. {"Si no tienes otra pantalla unida ni una copia, no se puede recuperar."}</p></Hoja>}
      <p className="flojo chico creditos">Dibujos de ejercicios: Everkinetic. Dibujos de productos: OpenMoji. Los dos con licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, adaptados.</p>
      <a className="enlace" href="#hoy">Volver a hoy <ChevronRight size={18} /></a>
    </>
  );
}
