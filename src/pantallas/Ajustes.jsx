import { useEffect, useState } from "react";
import { Interruptor } from "../ui/Pausa.jsx";
import { Ficha } from "../guerrero/Ficha.jsx";
import { ArrowLeft, ChevronRight, CircleCheck, Copy, RefreshCw, X } from "lucide-react";
import { llano } from "../lib/busca.js";
import { aspecto, MOVIL, TELES } from "../lib/aspecto.js";
import { Chips, Contador, di, enSuSitio, fluido, Hoja, ir, leeNumero, LETRA, Pestanas } from "../ui/comun.jsx";
import { ACTUALIZA, actualiza, EN_APP, pideVersion, ULTIMA } from "../lib/nativa.js";
import { DEMO, escribe, estado, ponLocal, recibe, useLocal, useR, vacia } from "../lib/store.js";
import { activa, desactiva } from "../lib/notifica.js";
import { quiere, TIPOS } from "../lib/recordatorios.js";
import { api } from "../lib/sync.js";
import { lista, val } from "../lib/registros.js";
import { Pesar } from "../ui/hojas.jsx";
import { Copias } from "./Copias.jsx";
import { arranque, generaSemana, gustos, horario, menu, comidos, metaDia, recetas, suplementosActivos } from "../lib/motor.js";
import { abre, aplica, cierra, apartados, informe, revisa, soloNuevo } from "../lib/plan.js";
import { objetivos, perfil, pesoActual, pesos } from "../lib/nutricion.js";
import { ALERGENOS, ALIMENTOS } from "../data/alimentos.js";
import { SUPLEMENTOS } from "../data/suplementos.js";
import { AGENTES } from "../lib/agentes.js";
import { Google } from "./ConectaCalendario.jsx";
import { Puesta, useCuenta } from "./TraerCuenta.jsx";
import { ConCuenta, Cuenta } from "./CuentaClaude.jsx";
import { Mejoras } from "./Memoria.jsx";
import { Pantallas } from "./Unir.jsx";
import { SLOTS } from "../data/recetas.js";
import MusicaAjustes from "../ui/MusicaAjustes.jsx";
import Vacias from "../ui/Vacias.jsx";
import { useCatalogo } from "../ui/Figura.jsx";
import { cuando, DIAS, iso, lunes, masDias } from "../lib/fecha.js";

export const FALLOS = {
  "falta-almacen": "Falta el almacén en Vercel. Es un paso de una sola vez.", "sin-servidor": "Esta versión no tiene servidor.", "casa-no-existe": "Esta casa ya no existe en el servidor.",
  "no-caben-mas-casas": "Ya hay una casa creada. Entra con tu enlace de acceso.", "sin-avisos": "Este navegador no admite avisos. Usa Chrome.", "avisos-bloqueados": EN_APP ? "Los avisos están bloqueados. Permítelos en los ajustes del móvil, en Aplicaciones, Hoy." : "Los avisos están bloqueados. Permítelos en los ajustes de esta página en Chrome.",
  "codigo-caducado": "Ese código ha caducado. Mira el que sale ahora en la pantalla.",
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

// Un número imposible (1,80 de altura, 800 kg) cambiaría las calorías de todo: no se guarda y vuelve el que había. Con `quita`, vacío es no tenerlo.
function Num({ id, n, v, pon, u, de = 0.1, a = 500, quita }) {
  const sale = (e) => { const x = leeNumero(e.target.value, de, a); if (x === null && quita) return v !== "" && pon(null); if (x) return x !== v && pon(x); e.target.value = String(v).replace(".", ","); if (x !== null) di("Ese número no puede ser"); };
  return <label>{n}<input id={id} key={v} inputMode="decimal" defaultValue={String(v).replace(".", ",")} onBlur={sale} />{u}</label>;
}

export function Avisos({ R }) {
  const L = useLocal(), q = quiere(R), [esp, ponE] = useState(false), con = async (f, t) => { ponE(true); try { await f(); if (t) di(t); } catch (e) { fallo(e); } ponE(false); };
  if (!DEMO && !L.casa) return <p className="flojo">Primero crea <a href="#ajustes-conexiones-teles">tu casa</a>.</p>;
  return <>
    {DEMO ? <p className="flojo">En tu app te llegarán al móvil aunque la tengas cerrada. Pueden tardar unos minutos.</p> : L.avisos ? <><p className="bien"><CircleCheck size={18} /> Este móvil recibe tus avisos</p><div className="dos"><button type="button" className="sec" disabled={esp} onClick={() => con(() => api("avisos", { casa: L.casa, que: "prueba" }), "Te acabo de mandar uno")}>Mándame uno</button><button type="button" className="sec" disabled={esp} onClick={() => con(desactiva)}>Quitar</button></div></>
      : <button type="button" className="pri" disabled={esp} onClick={() => con(activa, "Avisos activados")}>{esp ? "Activando…" : "Activar avisos en este móvil"}</button>}
    {(DEMO || L.avisos) && Object.entries(TIPOS).map(([k, n]) => <div className="fila" key={k}><b>{n}</b><button type="button" role="switch" aria-checked={q[k]} aria-label={n} className="inter" onClick={() => escribe({ "cfg/avisos": { ...q, [k]: !q[k] } })} /></div>)}</>;
}
function Claude() {
  const L = useLocal(), [g, pon] = useState(null), usd = (x) => x.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  useEffect(() => { if (!DEMO && L.casa) api("claude", { casa: L.casa, que: "gasto" }).then(pon, () => {}); }, [L.casa]);
  if (DEMO || !g) return <p className="flojo">Habla con él desde Hoy. Aquí verás cuánto llevas gastado y el tope que no puede pasar.</p>;
  if (!g.hay) return <p className="ojo">Aún falta conectar a Claude. Se hace una sola vez, en Vercel.</p>;
  const por = Object.entries(g.por || {}).sort((a, b) => b[1].usd - a[1].usd);
  return <><p className="cuenta"><b>{usd(g.mes)} $</b> este mes, de un tope de {usd(g.topeMes)} $</p><div className="barra"><i style={{ width: `${Math.min(100, (g.mes / g.topeMes) * 100)}%` }} /></div>
    {por.length > 0 && <ul className="reparto">{por.map(([k, x]) => <li key={k}><span>{AGENTES[k]?.n || "Ordenar la memoria"}{k === "plan" && <small>Repaso y cambios de plan</small>}</span><small>{x.n} {x.n === 1 ? "vez" : "veces"}, {x.usd / Math.max(1, x.n) < 0.001 ? "menos de 0,1" : "a " + (x.usd / x.n * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })} cts</small><b>{usd(x.usd)} $</b></li>)}</ul>}<p className="flojo chico">Es mi cálculo. La cuenta exacta está en la consola de Claude.</p></>;
}
function CuentaMercadona() { const si = useCuenta(); return <><Puesta si={si} /><a className="sec" href="#mercadona">{si === "si" ? "Ver o borrar mi cuenta" : "Poner mi cuenta"}</a></>; }
// La app de Android: bajarla, pasarle tu casa de un toque y saber si hay que ponerla otra vez.
const PASO = {
  listo: "Descargada. Di que sí cuando Android te pregunte y pulsa Abrir.",
  permiso: "Solo la primera vez: activa el permiso para Hoy y vuelve. Sigue sola.",
  sinPermiso: "Sin ese permiso Android no deja que Hoy se actualice. Pulsa otra vez y actívalo.",
  error: "No se ha podido descargar. Mira tu conexión y prueba otra vez.",
};
function AppMovil() {
  const L = useLocal(), [v, pon] = useState(null), [va, ponVa] = useState("");
  useEffect(() => { pideVersion().then(pon); }, []);
  const baja = <a className="sec" href="/hoy.apk" download="hoy.apk">{EN_APP ? "Descargar la nueva" : "1. Descargar"}</a>;
  if (EN_APP && !v) return <p className="flojo">Mirando si hay versión nueva…</p>;
  if (EN_APP && v >= ULTIMA) return <p className="bien"><CircleCheck size={18} /> Tienes la última versión ({v})</p>;
  if (EN_APP && v < ACTUALIZA) return <><p className="ojo">Hay una versión nueva. Se instala encima y no pierdes nada. Es la última vez que la descargas a mano: después habrá un botón.</p>{baja}</>;
  if (EN_APP) return <><p className="ojo">Hay una versión nueva. Se instala encima y no pierdes nada.</p>
    <button type="button" className="pri" style={{ margin: "12px 0" }} disabled={va === "baja"} onClick={() => { ponVa("baja"); actualiza((x) => ponVa(x.listo ? "listo" : x.permiso ? "permiso" : x.sinPermiso ? "sinPermiso" : "error")); }}>{va === "baja" ? "Descargando…" : "Actualizar"}</button>
    {PASO[va] && <p className="flojo" role="status">{PASO[va]}</p>}{va === "error" && baja}</>;
  if (!/android/i.test(navigator.userAgent)) return <p className="flojo">Abre esto desde tu móvil Android para instalarla.</p>;
  return <><p>Una app de verdad, sin navegador por debajo. Lleva tus mismos datos y llena el carrito del súper.</p><div className="dos">{baja}{L.casa && <button type="button" className="pri" onClick={() => { location.href = `intent://entra?casa=${L.casa}#Intent;scheme=hoy;package=app.hoy.movil;end`; }}>2. Pasar casa</button>}</div><p className="flojo chico">Cuando actives los avisos en la nueva, quítalos en esta para que no te lleguen dos veces.</p></>;
}
// Lo que propone un asesor: se lee entero antes de aceptar.
export function PlanNuevo({ codigo, id }) {
  const R = useR(), L = useLocal(), rs = recetas(R), cat = useCatalogo(); // un plan puede traer ejercicios de la biblioteca
  let p, mal = [];
  try { p = id ? val(R, "propuesta/" + id)?.plan : abre(codigo); if (id && !p) throw 0; mal = revisa(p, Object.keys(rs)); } catch { mal = [id ? "Ya no está pendiente: o lo pusiste, o lo descartaste." : "El enlace está cortado o no es un plan."]; }
  const cerrar = () => enSuSitio("hoy"); // sin dejar el plan detrás: atrás volvería a abrirlo
  if (mal.length && cat === false && p?.entreno) return null;
  if (mal.length) return <Hoja titulo="Este plan no se puede abrir" cerrar={cerrar} pie={<button type="button" className="pri" onClick={cerrar}>Entendido</button>}><ul className="cues">{mal.map((m) => <li key={m}>{m}</li>)}</ul></Hoja>;
  p = soloNuevo(p, R);
  const ap = apartados(p).map((x) => (x[0] === "Lo que recordará tu equipo" ? [x[0], x[1].filter((t) => !lista(R, "memoria/").some((m) => m.fijo && t.endsWith(": " + m.t)))] : x)).filter((x) => x[1].length);
  const aplicar = () => { di("Plan aplicado", escribe({ ...aplica(p, R, iso(new Date())), ...(id ? { ["propuesta/" + id]: null } : {}) })); cerrar(); };
  const copiar = () => navigator.clipboard.writeText(location.href).then(() => di("Copiado"), () => di("No se ha podido copiar"));
  const antes = val(R, "cfg/nutricion", {}).semana, sem = p.nutricion?.semana, plato = (id) => p.recetas?.[id]?.n || rs[id]?.n || id, igual = (d, s) => JSON.stringify(antes?.[d]?.[s]) === JSON.stringify(sem[d][s]) && ![sem[d][s]].flat().some((id) => p.recetas?.[id] && p.recetas[id].n !== rs[id]?.n);
  // Abierto fuera de la app de siempre, aplicarlo aquí no llegaría a su casa.
  const suelto = !id && !L.casa && !DEMO;
  return <Hoja entera titulo={p.titulo} cerrar={cerrar} pie={suelto ? <><button type="button" className="sec" onClick={aplicar}>Aplicar aquí</button><button type="button" className="pri" onClick={copiar}>Copiar el plan</button></> : !ap.length ? <button type="button" className="pri" onClick={() => { if (id) escribe({ ["propuesta/" + id]: null }); cerrar(); }}>Entendido</button> : <><button type="button" className="sec" onClick={cerrar}>Ahora no</button><button type="button" className="pri" onClick={aplicar}>Aplicar</button></>}>
    {suelto && <p className="recado">Este navegador no está unido a tu casa. Pulsa Copiar el plan, abre la app donde la usas siempre y pégalo en Ajustes, Tu equipo, Planes.</p>}
    {p.de && <p className="flojo">De tu {p.de}</p>}{p.porque && <p className="grande">{p.porque}</p>}
    {!ap.length && <p>Ya lo tienes todo puesto.</p>}
    {ap.map(([t, l, que], i) => que && sem ? <section key={t}><h3>{t}</h3>{antes && <p className="flojo chico">En negro, lo que cambia.</p>}
      <ul className="propuesta">{Object.keys(sem).sort().map((d) => <li key={d}><b>{DIAS[d]}</b><span>{["Comida", "Cena"].filter((s) => sem[d][s]).map((s) => <span key={s} className={igual(d, s) ? "flojo" : ""}><small>{s}</small><span>{[sem[d][s]].flat().map(plato).join(", o ")}</span></span>)}</span></li>)}</ul>
      {["Desayuno", "Merienda"].map((s) => [...new Set(Object.values(sem).flatMap((m) => m[s] || []))]).map((ids, k) => ids.length > 0 && <p key={k} className="flojo">{k ? "Merienda" : "Desayuno"}: {ids.map(plato).join(", o ")}</p>)}</section>
      : <details key={t} open={i < 2}><summary>{t}<ChevronRight size={18} strokeWidth={1.7} aria-hidden="true" /></summary><ul className="cues">{l.map((x) => <li key={x}>{x}</li>)}</ul></details>)}
    {id && ap.length > 0 && <button type="button" className="enlace" onClick={() => { di("Descartado", escribe({ ["propuesta/" + id]: null })); cerrar(); }}>No lo quiero</button>}</Hoja>;
}
// Si hay versión nueva de la app de Android, se dice nada más entrar en Ajustes.
function useNueva() { const [v, pon] = useState(null); useEffect(() => { pideVersion().then(pon); }, []); return EN_APP && !!v && v < ULTIMA; }
let desdeAqui = false; // se entró al apartado desde el índice: volver es ir atrás, sin repetir el índice en el historial
export default function Ajustes({ ruta = "ajustes" }) {
  const [, pag, cual] = ruta.split("-"), nueva = useNueva();
  useEffect(() => () => { desdeAqui = false; }, []);
  const R = useR(), p = perfil(R), o = objetivos(R), h = horario(R), g = gustos(R), sup = val(R, "cfg/suplementos", {}), dis = val(R, "cfg/discos", {}), [q, ponQ] = useState(""), [borra, ponB] = useState(false), [pl, ponPl] = useState(null), [pesa, ponPesa] = useState(false), hoy = iso(new Date()), AR = arranque(R, hoy), pesado = pesos(R).findLast((x) => !x.antes), hallados = q.trim() ? Object.entries(ALIMENTOS).filter(([i, a]) => !g.no.includes(i) && llano(a.n).includes(llano(q.trim()))).slice(0, 6) : [];
  const P = (k) => (v) => escribe({ "cfg/perfil": { ...p, [k]: v } }), H = (k) => (v) => escribe({ "cfg/horario": { ...val(R, "cfg/horario", {}), [k]: v } });
  const as = aspecto(R), alt = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const dias = (k) => <Chips label={k} v={h[k]} pon={(d) => H(k)(alt(h[k], d).sort())} ops={LETRA.map((d, i) => [i, <span aria-label={DIAS[i]}>{d}</span>])} clase="siete" />;
  const act = suplementosActivos(R);
  const Hora = (k, n) => <label key={k}>{n}<input id={"h-" + k} type="time" value={h[k]} onChange={(e) => e.target.value && H(k)(e.target.value)} /></label>;
  // Cada apartado tiene su página, y dentro, pestañas. Ninguna debería pasar de pantalla y media.
  // id: título, qué hay dentro (es lo que se busca con la vista) y sus pestañas: id, nombre y contenido.
  const PAGINAS = {
    horario: ["Tu horario", "Horas y días de fuerza, cinta y cocina", [
      ["horas", "Horas", () => <><div className="tresc">{[["despertar", "Te levantas"], ...SLOTS.map((s) => [s, s]), ["entreno", "Entrenas"], ["cocina", "Cocinas (diario)"], ["cocinaFinde", "Cocinas (finde)"], ["dormir", "Te acuestas"]].map(([k, n]) => Hora(k, n))}</div></>],
      ["dias", "Días", () => <><h3>Días de fuerza</h3>{dias("diasEntreno")}<h3>Días de cinta</h3>{dias("diasCinta")}<h3>Días de cocina</h3>{dias("diasCocina")}</>]]],
    comida: ["Tu comida", "Objetivo, lo que no comes y suplementos", [
      ["objetivo", "Objetivo", () => <><div className="fila"><span><b>Pesas {pesoActual(R).toLocaleString("es-ES")} kg</b><small>{pesado ? `Apuntado ${cuando(pesado.fecha, hoy)}` : "El que pusiste en tus datos"}</small></span><button type="button" className="sec" onClick={() => ponPesa(true)}>Apuntar mi peso</button></div>
        <div className="dos"><Num id="p-peso" n="Empezaste en (kg)" v={p.peso} de={35} a={250} pon={P("peso")} /><Num id="p-meta" n="Quieres llegar a (kg)" v={p.meta} de={35} a={250} pon={P("meta")} /><Num id="p-edad" n="Edad" v={p.edad} de={10} a={110} pon={P("edad")} /><Num id="p-alt" n="Altura (cm)" v={p.altura} de={100} a={230} pon={P("altura")} /></div>
        <div className="fila"><span><b>En cuántas semanas</b><small>{Math.abs((p.meta - p.peso) / p.semanas).toLocaleString("es-ES", { maximumFractionDigits: 2 })} kg por semana</small></span><Contador label="semanas" v={p.semanas} min={4} max={60} pon={P("semanas")} /></div>
        <h3>Cuánto te mueves</h3><Chips label="Actividad" v={p.actividad} pon={P("actividad")} ops={[[1.3, "Casi no me muevo"], [1.45, "Oficina y 2 a 4 entrenos"], [1.6, "Activo o 5 entrenos"], [1.75, "Muy activo"]]} />
        <p className="cuenta"><b>{o.kcal.toLocaleString("es-ES", { useGrouping: "always" })} kcal</b> al día, con <b>{o.prot} g</b> de proteína</p>
        {AR && <p>Ahora estás empezando: hoy te tocan {metaDia(R, hoy).kcal.toLocaleString("es-ES", { useGrouping: "always" })} kcal. Irás subiendo hasta esa cifra.</p>}
        <p className="flojo">Con {pesoActual(R).toLocaleString("es-ES")} kg gastas unas {o.gasto.toLocaleString("es-ES", { useGrouping: "always" })} kcal al día (fórmula Mifflin-St Jeor). {p.ajuste ? `He ${p.ajuste > 0 ? "sumado" : "restado"} ${Math.abs(p.ajuste)} según tu báscula. ` : ""}Es una estimación: por eso se corrige con tu peso real cada dos semanas.</p></>],
      ["no", "No como", () => <><h3>Alergias o intolerancias</h3><Chips label="Alergias" v={g.alergias} pon={(a) => di("Menú rehecho", guardaGustos(R, { alergias: alt(g.alergias, a) }))} ops={ALERGENOS.map((a) => [a, a[0].toUpperCase() + a.slice(1)])} />
        <h3>No me gusta</h3><Chips label="No me gusta" v={g.no} pon={(i) => di("Menú rehecho", guardaGustos(R, { no: alt(g.no, i) }))} ops={g.no.map((i) => [i, ALIMENTOS[i].n])} />
        <input id="no-gusta" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Busca un alimento" aria-label="Busca un alimento que no te guste" autoComplete="off" />
        {q.trim() && !hallados.length && <p className="flojo">{Object.entries(ALIMENTOS).some(([i, a]) => g.no.includes(i) && llano(a.n).includes(llano(q.trim()))) ? "Ya lo tienes puesto." : "No hay nada con ese nombre en tus platos."}</p>}
        {hallados.length > 0 && <div className="chips">{hallados.map(([i, a]) => <button type="button" key={i} onClick={() => { di("Menú rehecho", guardaGustos(R, { no: [...g.no, i] })); ponQ(""); }}>{a.n}</button>)}</div>}
        {g.vetadas.length > 0 && <button type="button" className="enlace" onClick={() => escribe({ "cfg/gustos": { ...g, vetadas: [] } })}>Recuperar {g.vetadas.length} platos descartados</button>}
        <p className="flojo chico">Si tienes una alergia seria, revisa siempre las etiquetas: aquí no se controlan las trazas.</p></>],
      ["suplementos", "Suplementos", () => <>{Object.entries(SUPLEMENTOS).map(([id, s]) => { const on = act.find((a) => a.id === id); return (
        <div className="supl" key={id}><div className="fila"><span><b>{s.n}</b><small>{s.nivel === "si" ? "Merece la pena para ti" : "Solo en algunos casos"}. {s.dosis[0].toUpperCase() + s.dosis.slice(1)}</small></span><button type="button" role="switch" aria-checked={!!on} aria-label={s.n} className="inter" onClick={() => escribe({ "cfg/suplementos": { ...sup, [id]: { ...sup[id], on: !on, stock: sup[id]?.stock ?? null } } })} /></div>
          <p className="flojo">{s.por} {s.fuente && <a href={s.fuente} target="_blank" rel="noreferrer">{s.fn}</a>}</p>
          {on && <div className="fila"><small>{on.stock === null ? "Dime cuántas tomas te quedan y te aviso" : "Tomas que te quedan"}</small><Contador label={`tomas de ${s.n}`} v={on.stock ?? 0} max={400} pon={(n) => escribe({ "cfg/suplementos": { ...sup, [id]: { on: true, stock: n } } })} /></div>}</div>); })}
        <p className="flojo">El menú llega a tu proteína solo con comida, sin batidos de proteína. Si tomas medicación o tienes algo de riñón, consulta antes con tu médico.</p></>]]],
    entreno: ["Tu entreno", "Tus discos y tu guerrero", [
      ["discos", "Discos", () => <><p>Dime cuántos tienes de cada uno y subo el peso lo justo. Mientras no lo sepa, subo de 2 en 2 kg.</p>
        {[0.5, 1, 1.25, 2, 2.5, 5].map((k) => <div className="fila" key={k}><span><b>{k.toLocaleString("es-ES")} kg</b></span><Contador label={`discos de ${k} kg`} v={dis.d?.[k] || 0} max={20} pon={(n) => escribe({ "cfg/discos": { ...dis, d: { ...dis.d, [k]: n } } })} /></div>)}
        <div className="dos"><Num id="d-mano" n="Tope mancuerna (kg)" v={dis.maxMano || ""} quita pon={(n) => escribe({ "cfg/discos": { ...dis, maxMano: n || null } })} /><Num id="d-barra" n="Tope barra (kg)" v={dis.maxBarra || ""} quita pon={(n) => escribe({ "cfg/discos": { ...dis, maxBarra: n || null } })} /></div><Vacias dis={dis} /></>],
      ["guerrero", "Guerrero", () => <Ficha R={R} />]]],
    avisos: ["Avisos y aspecto", "Qué te aviso, y claro u oscuro", [
      ["avisos", "Avisos", () => <Avisos R={R} />],
      ["aspecto", "Aspecto", () => <><h3>Este móvil</h3><Chips label="Aspecto del móvil" v={as.movil} pon={(movil) => fluido(() => escribe({ "cfg/aspecto": { ...as, movil } }))} ops={MOVIL} /><h3>Las teles</h3><Chips label="Aspecto de las teles" v={as.teles} pon={(teles) => escribe({ "cfg/aspecto": { ...as, teles, elegida: true } })} ops={TELES} /><p className="flojo" style={{ marginTop: 14 }}>El entreno va siempre en negro. Y si no tocas la tele en un rato, baja la luz y pasa a negro ella sola, para cuidar la pantalla.</p></>]]],
    equipo: ["Tu equipo", "Lo que saben de ti, tu cuenta de Claude, planes y mejoras de la app", [
      ["equipo", "Equipo", () => <><a className="sec" href="#memoria">Lo que saben de ti</a>{!DEMO && <ConCuenta R={R} />}<Claude /></>],
      !DEMO && ["claude", "Claude", () => <><h2>Tu cuenta de Claude</h2><Cuenta R={R} /></>],
      ["planes", "Planes", () => <><p>Cuando tu nutricionista o tu entrenador cambien algo, te saldrá en Hoy. Ves qué cambia y decides.</p>
        <div className="dos"><button type="button" className="sec" onClick={() => navigator.clipboard.writeText(informe(R, iso(new Date()))).then(() => di("Informe copiado. Pégalo en su hilo"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar informe</button><button type="button" className="sec" onClick={() => ponPl("")}>Pegar un plan</button></div>
        <p className="flojo chico">El informe resume tus últimas 4 semanas: peso, comidas marcadas y entrenos.</p></>],
      ["mejoras", "Mejoras", () => <Mejoras R={R} />]]],
    conexiones: ["Conexiones", "Teles, Spotify y Google Calendar", [
      ["teles", "Teles y móviles", () => <Pantallas />],
      ["spotify", "Spotify", () => <MusicaAjustes />],
      ["google", "Calendario", () => <Google R={R} />]]],
    mercadona: EN_APP && ["Tu cuenta de Mercadona", "Para llenar tu carrito", [["cuenta", "Cuenta", () => <CuentaMercadona />]]],
    app: [DEMO ? "Copia de seguridad" : "La app en tu móvil", DEMO ? "Tus datos, a salvo" : "Versión, copia de seguridad y traer datos de otra app", [
      !DEMO && ["version", "La app", () => <><AppMovil /><a className="sec pmarcha" href="#empezar">Puesta en marcha, paso a paso</a></>],
      ["copia", "Copia de seguridad", () => <><Copias />
        <button type="button" className="enlace peligro" onClick={() => ponB(true)}>Borrar los datos de este aparato</button></>]]],
  };
  const pg = PAGINAS[pag], subs = pg && pg[2].filter(Boolean), sub = subs && (subs.find((x) => x[0] === cual) || subs[0]);
  if (!pg) return (
    <>
      <header className="cab plano"><h1><span className="pluma">Ajustes</span></h1><a href="#hoy" className="redondo cierra" aria-label="Cerrar"><X size={20} /></a></header>
      {nueva && <section className="junto nueva1"><a className="sec ancho" href="#ajustes-app" onClick={() => { desdeAqui = true; }}><RefreshCw size={18} />Hay una versión nueva. Actualizar</a></section>}
      <section className="junto"><Interruptor R={R} hoy={iso(new Date())} /></section>
      <section className="junto indice"><ul className="menu">{Object.entries(PAGINAS).filter((x) => x[1]).map(([id, [n, que]]) => <li key={id}><a href={"#ajustes-" + id} onClick={() => { desdeAqui = true; }}><span><b>{n}</b><small>{que}</small></span><ChevronRight size={18} strokeWidth={1.7} className="flecha" aria-hidden="true" /></a></li>)}</ul></section>
      <p className="flojo chico creditos">Dibujos de ejercicios: Everkinetic. Dibujos de productos: OpenMoji. Los dos con licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, adaptados.</p>
    </>
  );
  return (
    <>
      <header className="cab plano dentro1"><button type="button" className="redondo" aria-label="Volver a Ajustes" onClick={() => (desdeAqui ? history.back() : enSuSitio("ajustes"))}><ArrowLeft size={20} /></button><h1><span className="pluma">{pg[0]}</span></h1></header>
      {subs.length > 1 && <Pestanas label={pg[0]} v={sub[0]} pon={(x) => enSuSitio(`ajustes-${pag}-${x}`)} ops={subs} />}
      <section className="sub1" key={pag + sub[0]}>{sub[2]()}</section>
      {pl !== null && <Hoja titulo="Pegar un plan" cerrar={() => ponPl(null)} pie={<button type="button" className="pri" disabled={!pl.trim()} onClick={() => { const c = pl.trim().match(/#plan-([\w-]+)/)?.[1]; try { ir("plan-" + (c || cierra(JSON.parse(pl)))); } catch { di("Eso no parece un plan"); } }}>Ver qué cambia</button>}><textarea id="plan" rows={7} value={pl} onChange={(e) => ponPl(e.target.value)} aria-label="Pega aquí el enlace o el texto del plan" placeholder="Pega aquí el enlace o el texto" /></Hoja>}
      {pesa && <Pesar cerrar={() => ponPesa(false)} />}
      {borra && <Hoja titulo="¿Borrar todo aquí?" cerrar={() => ponB(false)} pie={<><button type="button" className="sec" onClick={() => ponB(false)}>Cancelar</button><button type="button" className="pri peligro" onClick={() => { vacia(); ir("hoy"); location.reload(); }}>Borrar</button></>}><p>Se borra lo guardado en este aparato y se desconecta de la casa. {"Si no tienes otra pantalla unida ni una copia, no se puede recuperar."}</p></Hoja>}
    </>
  );
}
