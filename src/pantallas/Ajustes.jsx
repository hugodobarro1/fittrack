import { useEffect, useRef, useState } from "react";
import { deshace, hechos } from "../lib/hecho.js";
import { Interruptor } from "../ui/Pausa.jsx";
import { Ficha } from "../guerrero/Ficha.jsx";
import { ArrowLeft, ChevronRight, CircleCheck, Copy, RefreshCw, Tv, X } from "lucide-react";
import { aspecto, MOVIL, TELES } from "../lib/aspecto.js";
import { Chips, Contador, di, enSuSitio, fluido, Hoja, ir, Pestanas } from "../ui/comun.jsx";
import { ACTUALIZA, actualiza, EN_APP, pideVersion, ULTIMA } from "../lib/nativa.js";
import { DEMO, escribe, estado, estadoLocal, ponLocal, recibe, useLocal, useR, vacia } from "../lib/store.js";
import { activa, desactiva } from "../lib/notifica.js";
import { quiere, TIPOS } from "../lib/recordatorios.js";
import { api, creaCasa, entraEnCasa, leeGoogle, sincroniza } from "../lib/sync.js";
import { lista, porRestaurar, val } from "../lib/registros.js";
import { conCuenta } from "../lib/cuenta.js";
import { enlaces } from "../lib/copia-github.js";
import { guion } from "../lib/guion-google.js";
import { generaSemana, gustos, horario, menu, comidos, recetas, suplementosActivos } from "../lib/motor.js";
import { abre, aplica, cierra, apartados, informe, revisa, soloNuevo } from "../lib/plan.js";
import { objetivos, perfil, pesoActual } from "../lib/nutricion.js";
import { ALERGENOS, ALIMENTOS } from "../data/alimentos.js";
import { SUPLEMENTOS } from "../data/suplementos.js";
import { AGENTES } from "../lib/agentes.js";
import { Puesta, useCuenta } from "./TraerCuenta.jsx";
import { Mejoras } from "./Memoria.jsx";
import { SLOTS } from "../data/recetas.js";
import MusicaAjustes from "../ui/MusicaAjustes.jsx";
import { cuando, DIAS, iso, lunes, masDias } from "../lib/fecha.js";

export const FALLOS = {
  "falta-almacen": "Falta el almacén en Vercel. Es un paso de una sola vez.", "sin-servidor": "Esta versión no tiene servidor.", "casa-no-existe": "Esta casa ya no existe en el servidor.",
  "no-caben-mas-casas": "Ya hay una casa creada. Entra con tu enlace de acceso.", "sin-avisos": "Este navegador no admite avisos. Usa Chrome.", "avisos-bloqueados": EN_APP ? "Los avisos están bloqueados. Permítelos en los ajustes del móvil, en Aplicaciones, Hoy." : "Los avisos están bloqueados. Permítelos en los ajustes de esta página en Chrome.",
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

export function Pantallas({ R }) {
  const L = useLocal(), [cod, ponC] = useState(""), [esp, ponE] = useState(false);
  const con = async (f) => { ponE(true); try { await f(); } catch (e) { if (e.codigo === "falta-almacen") ponLocal({ sync: e.codigo }); fallo(e); } ponE(false); };
  if (DEMO) return <><p className="flojo">La tele abre una página propia, se une con un código de 6 cifras y va pasando sola lo de hoy, la compra, el calendario y el entreno.</p><Ver /></>;
  if (!L.casa) return <>
    <p>Crea tu casa y todo lo que apuntes aparecerá en el móvil, la tele y la cocina.</p>
    {L.sync === "falta-almacen" && <p className="ojo">Falta el almacén de datos. <a href="#empezar">Ver los pasos</a></p>}
    <button type="button" className="pri" disabled={esp} onClick={() => con(async () => { await creaCasa(); di("Casa creada"); })}>{esp ? "Creando…" : "Crear mi casa"}</button>
    <Ver /></>;
  return <>
    <p className={L.sync === "ok" ? "bien" : "ojo"}>{L.sync === "ok" ? <><CircleCheck size={18} /> Casa conectada</> : FALLOS[L.sync] || "Sin conexión. Se guardará al volver."}</p>
    <p>En la tele, abre el navegador y entra en <b>{location.host}/tv</b>. Escribe aquí el código que salga:</p>
    <form className="apunta" onSubmit={(e) => { e.preventDefault(); con(async () => { await api("casa", { accion: "unir", casa: L.casa, codigo: cod }); di("Tele unida"); ponC(""); }); }}><input id="codigo" inputMode="numeric" maxLength={6} value={cod} onChange={(e) => ponC(e.target.value.replace(/\D/g, ""))} placeholder="123456" aria-label="Código de la pantalla" /><button type="submit" className="pri" disabled={cod.length !== 6 || esp}>Unir</button></form><Ver /></>;
}
const Ver = () => <a className="sec" href="#tele"><Tv size={20} />Ver cómo queda en la tele</a>;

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
// Con qué se habla: con tu cuenta (se abre Claude y gasta tu plan) o con la clave (contesta aquí y cuesta céntimos).
function ConCuenta({ R }) {
  const L = useLocal(), on = conCuenta(R), [lista, ponL] = useState(null);
  useEffect(() => { if (on && L.casa) api("permiso/conexion", { casa: L.casa }).then((d) => ponL(!!d.lista), () => {}); }, [on, L.casa]);
  return <><div className="fila"><span><b>Hablar con mi cuenta de Claude</b><small>{on ? "Tu mensaje se abre en Claude, con tu plan. Lo que cambie llega aquí" : "Ahora contestan aquí dentro, con la clave, y cuesta céntimos"}</small></span><button type="button" role="switch" aria-checked={on} aria-label="Hablar con mi cuenta de Claude" className="inter" onClick={() => escribe({ "cfg/claude": { cuenta: !on } })} /></div>
    {on && lista === false && <p className="ojo">Falta conectar tu cuenta con la app: está al lado, en <a href="#ajustes-equipo-claude">Claude</a>.</p>}</>;
}
const ACCESO = "acceso-";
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
  const baja = <a className="sec" href="/hoy.apk" download="hoy.apk">{EN_APP ? "Descargar la nueva" : "1. Descargar la app"}</a>;
  if (EN_APP && !v) return <p className="flojo">Mirando si hay versión nueva…</p>;
  if (EN_APP && v >= ULTIMA) return <p className="bien"><CircleCheck size={18} /> Tienes la última versión ({v})</p>;
  if (EN_APP && v < ACTUALIZA) return <><p className="ojo">Hay una versión nueva. Se instala encima y no pierdes nada. Es la última vez que la descargas a mano: después habrá un botón.</p>{baja}</>;
  if (EN_APP) return <><p className="ojo">Hay una versión nueva. Se instala encima y no pierdes nada.</p>
    <button type="button" className="pri" style={{ margin: "12px 0" }} disabled={va === "baja"} onClick={() => { ponVa("baja"); actualiza((x) => ponVa(x.listo ? "listo" : x.permiso ? "permiso" : x.sinPermiso ? "sinPermiso" : "error")); }}>{va === "baja" ? "Descargando…" : "Actualizar"}</button>
    {PASO[va] && <p className="flojo" role="status">{PASO[va]}</p>}{va === "error" && baja}</>;
  if (!/android/i.test(navigator.userAgent)) return <p className="flojo">Abre esto desde tu móvil Android para instalarla.</p>;
  return <><p>Una app de verdad, sin navegador por debajo. Lleva tus mismos datos y llena el carrito del súper.</p><div className="dos">{baja}{L.casa && <button type="button" className="pri" onClick={() => { location.href = `intent://entra?casa=${L.casa}#Intent;scheme=hoy;package=app.hoy.movil;end`; }}>2. Pasar mi casa</button>}</div><p className="flojo chico">Cuando actives los avisos en la nueva, quítalos en esta para que no te lleguen dos veces.</p></>;
}
export function Copias() {
  const L = useLocal(), [u, pon] = useState(undefined);
  useEffect(() => { if (!DEMO && L.casa) api("copia", { casa: L.casa }).then((x) => pon(x.ultima), () => {}); }, [L.casa]);
  if (DEMO || !L.casa) return null;
  const copia = async (f, t) => { try { await navigator.clipboard.writeText(await f()); di(t); } catch (e) { e.codigo ? fallo(e) : di("No se ha podido copiar"); } };
  const G = enlaces(location.origin), llave = <button type="button" className="enlace" onClick={() => copia(async () => (await api("copia", { casa: L.casa, que: "llave" })).llave, "Copiada. Ahora pégala en GitHub")}><Copy size={18} />Copia la llave</button>;
  return <>
    <p className={u ? "bien" : "flojo"}>{u ? <><CircleCheck size={18} /> Última copia en GitHub: {cuando(iso(new Date(u)), iso(new Date()))}</> : "Aún no se ha hecho ninguna copia en GitHub. Se prepara una vez:"}</p>
    {u === null && <ol className="pasos"><li><a href={G.crear} target="_blank" rel="noreferrer">Crea el repositorio privado</a>. Marca "Add README" y pulsa Create.</li><li>{llave}</li><li><a href={G.secreto} target="_blank" rel="noreferrer">Guárdala en GitHub</a>. En Name escribe LLAVE, y en Secret pega lo copiado.</li><li><a href={G.tarea} target="_blank" rel="noreferrer">Añade la tarea diaria</a>. Ya viene escrita: solo pulsa Commit changes. La primera copia se hace en un minuto.</li></ol>}
    <button type="button" className="enlace" onClick={() => copia(async () => `${location.origin}/#${ACCESO}${L.casa}`, "Copiado. Guárdalo donde tengas tus contraseñas")}><Copy size={18} />Copiar mi enlace de acceso</button>
    <p className="flojo chico">Ese enlace abre tu casa en un móvil nuevo. Quien lo tenga puede verlo todo.</p></>;
}
export function Acceso({ llave }) {
  const L = useLocal(), ok = /^[a-f0-9]{32}$/.test(llave), cerrar = () => { history.replaceState(null, "", "#hoy"); location.reload(); };
  return <Hoja titulo="Entrar en tu casa" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!ok || L.casa === llave} onClick={async () => { await entraEnCasa(llave); if (estadoLocal().sync === "ok") return cerrar(); fallo({ codigo: estadoLocal().sync }); ponLocal({ casa: L.casa }); }}>Entrar</button>}><p>{!ok ? "Este enlace está cortado." : L.casa === llave ? "Este aparato ya está en tu casa." : "Este aparato verá y podrá cambiar todo lo de tu casa."}</p></Hoja>;
}

export function UnirPantalla({ codigo }) {
  const L = useLocal(), ok = /^\d{6}$/.test(codigo);
  const cerrar = () => ir("ajustes-conexiones-teles");
  return <Hoja titulo="Unir una pantalla" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!ok || !L.casa} onClick={async () => { try { await api("casa", { accion: "unir", casa: L.casa, codigo }); di("Tele unida"); cerrar(); } catch (e) { fallo(e); } }}>Sí, es mía</button>}>
    <p className="codigo">{ok ? codigo : "Código no válido"}</p><p>{L.casa ? "Comprueba que es el mismo número que ves en la pantalla. Podrá ver y cambiar todo lo de tu casa." : "Primero crea tu casa en Ajustes, desde este móvil."}</p></Hoja>;
}

// El conector: tu cuenta de Claude lee y apunta aquí. Se autoriza con un código que sale en la página de Claude.
export function Cuenta({ R, codigo = "" }) {
  const L = useLocal(), [d, ponD] = useState(undefined), [cod, ponC] = useState(codigo), [esp, ponE] = useState(false), h = hechos(R), dir = location.origin + "/api/mcp";
  useEffect(() => { if (L.casa) api("permiso/conexion", { casa: L.casa }).then(ponD, () => {}); }, [L.casa]);
  const espera = !!d?.desde && !d.lista;
  useEffect(() => { // mientras falta volver a Claude, mira si ya ha terminado
    if (!espera) return;
    const mira = () => !document.hidden && api("permiso/conexion", { casa: L.casa }).then(ponD, () => {}), t = setInterval(mira, 4000);
    document.addEventListener("visibilitychange", mira);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", mira); };
  }, [espera, L.casa]);
  if (!L.casa) return <p className="flojo">Abre la app donde la usas siempre: este navegador no está unido a tu casa.</p>;
  const acepta = async (e) => { e.preventDefault(); ponE(true); try { await api("permiso/acepta", { casa: L.casa, codigo: cod }); ponD(await api("permiso/conexion", { casa: L.casa })); ponC(""); di("Código aceptado. Vuelve a la página de Claude"); } catch (x) { fallo(x); } ponE(false); };
  return <>
    {espera && <p className="ojo">{d.vuelto ? "Volviste a Claude, pero no ha terminado de conectarse. Si sigue así en un minuto, dímelo." : "Falta el último paso: vuelve a la página de Claude donde salió el código y espera a que termine. Si ya no la tienes, pulsa Conectar otra vez y escribe aquí el código nuevo."}</p>}
    {d?.lista ? <p className="bien"><CircleCheck size={18} /> Conectada. Tus asesores ven y apuntan aquí</p> : <><p>Para que tu nutricionista y tu entrenador de Claude trabajen con estos mismos datos.</p>
      <ol className="pasos"><li><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(dir).then(() => di("Copiada"), () => di("No se ha podido copiar"))}><Copy size={18} />Copia esta dirección</button></li><li>En <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">los conectores de Claude</a>, añade uno personalizado, ponle de nombre Hoy y pega la dirección.</li><li>Pulsa Conectar. Si se abre dentro de esta app, toca Autorizar y termina en Brave.</li><li>Si sale un código, escríbelo aquí y vuelve a esa página: termina sola.</li></ol></>}
    <form className="apunta" onSubmit={acepta}><input id="codigo-claude" inputMode="numeric" maxLength={7} value={cod} onChange={(e) => ponC(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Código de 6 cifras" aria-label="Código que sale en la página de Claude" autoComplete="off" /><button type="submit" className="pri" disabled={cod.length !== 6 || esp}>Autorizar</button></form>
    <p className="flojo chico">Autoriza solo un código que hayas pedido tú. Podrá ver y cambiar tus datos, pero no la conexión con Google ni tu enlace de acceso.</p>
    {h.length > 0 && <><h3>Lo último que ha cambiado</h3><ul className="hechos">{h.slice(0, 6).map((x) => { const c = deshace(R, x.id); return <li key={x.id}><span><b>{x.dicho.split("\n")[0]}</b><small>{cuando(x.fecha, iso(new Date()))}</small></span>{c && <button type="button" className="enlace" onClick={() => di("Deshecho", escribe(c))}>Deshacer</button>}</li>; })}</ul></>}
    {d?.desde && <button type="button" className="enlace peligro" onClick={() => api("permiso/conexion", { casa: L.casa, corta: true }).then(() => { ponD({}); di("Desconectada"); }, fallo)}>Desconectar</button>}</>;
}

export function Google({ R }) {
  const L = useLocal(), cfg = val(R, "cfg/google", {}), [t, pon] = useState(""), [esp, ponE] = useState(false), clave = useRef(null);
  clave.current ||= [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (DEMO) return <p className="flojo">En tu app, lo que pongas aquí aparece en Google Calendar, y al revés, sin que tengas que confirmar nada. Los eventos de Google que ves ahora son de ejemplo.</p>;
  if (!L.casa) return <p className="flojo">Primero crea <a href="#ajustes-conexiones-teles">tu casa</a>.</p>;
  if (cfg.clave) return <><p className={L.googleError ? "ojo" : "bien"}>{L.googleError ? FALLOS[L.googleError] || "No se ha podido leer." : <><CircleCheck size={18} /> Conectado en los dos sentidos</>}</p><div className="dos"><button type="button" className="sec" onClick={() => leeGoogle(true).then(() => di("Calendario actualizado"), fallo)}><RefreshCw size={18} />Actualizar</button><button type="button" className="sec" onClick={() => { escribe({ "cfg/google": null }); ponLocal({ google: null, googleError: null }); }}>Quitar</button></div></>;
  return <><ol className="pasos"><li><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(guion(clave.current)).then(() => di("Copiado"), () => di("No se ha podido copiar"))}><Copy size={18} />Copia este texto</button></li><li>Abre <a href="https://script.google.com/create" target="_blank" rel="noreferrer">script.google.com</a>, borra lo que haya, pégalo y guarda.</li><li>Pulsa Implementar, Nueva implementación, tipo Aplicación web. En "Ejecutar como", tú. En "Quién tiene acceso", Cualquier usuario.</li><li>Acepta los permisos. Google dirá que no ha verificado la app: es la tuya, así que pulsa Configuración avanzada y continúa.</li><li>Pega aquí la dirección que te da, la que acaba en /exec.</li></ol>
    <form className="apunta" onSubmit={async (e) => { e.preventDefault(); ponE(true); const antes = escribe({ "cfg/google": { url: t.trim(), clave: clave.current } }); try { await sincroniza(); await leeGoogle(true); di("Google Calendar conectado"); } catch (x) { escribe(antes); ponLocal({ googleError: null }); fallo(x); } ponE(false); }}><input id="guion" value={t} onChange={(e) => pon(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" aria-label="Dirección de tu guion de Google" autoComplete="off" /><button type="submit" className="pri" disabled={!t.trim() || esp}>{esp ? "Probando…" : "Conectar"}</button></form>
    <p className="flojo chico">Sin la clave que lleva dentro, esa dirección no contesta. No la compartas.</p></>;
}

// Lo que propone un asesor: se lee entero antes de aceptar.
export function PlanNuevo({ codigo, id }) {
  const R = useR(), L = useLocal(), rs = recetas(R);
  let p, mal = [];
  try { p = id ? val(R, "propuesta/" + id)?.plan : abre(codigo); if (id && !p) throw 0; mal = revisa(p, Object.keys(rs)); } catch { mal = [id ? "Ya no está pendiente: o lo pusiste, o lo descartaste." : "El enlace está cortado o no es un plan."]; }
  const cerrar = () => ir("hoy");
  if (mal.length) return <Hoja titulo="Este plan no se puede abrir" cerrar={cerrar}><ul className="cues">{mal.map((m) => <li key={m}>{m}</li>)}</ul></Hoja>;
  p = soloNuevo(p, R);
  const ap = apartados(p).map((x) => (x[0] === "Lo que recordará tu equipo" ? [x[0], x[1].filter((t) => !lista(R, "memoria/").some((m) => m.fijo && t.endsWith(": " + m.t)))] : x)).filter((x) => x[1].length);
  const aplicar = () => { di("Plan aplicado", escribe({ ...aplica(p, R, iso(new Date())), ...(id ? { ["propuesta/" + id]: null } : {}) })); cerrar(); };
  const copiar = () => navigator.clipboard.writeText(location.href).then(() => di("Copiado"), () => di("No se ha podido copiar"));
  const antes = val(R, "cfg/nutricion", {}).semana, sem = p.nutricion?.semana, plato = (id) => p.recetas?.[id]?.n || rs[id]?.n || id, igual = (d, s) => JSON.stringify(antes?.[d]?.[s]) === JSON.stringify(sem[d][s]) && ![sem[d][s]].flat().some((id) => p.recetas?.[id] && p.recetas[id].n !== rs[id]?.n);
  // Abierto fuera de la app de siempre, aplicarlo aquí no llegaría a su casa.
  const suelto = !id && !L.casa && !DEMO;
  return <Hoja entera titulo={p.titulo} cerrar={cerrar} pie={suelto ? <><button type="button" className="sec" onClick={aplicar}>Aplicar aquí</button><button type="button" className="pri" onClick={copiar}>Copiar el plan</button></> : <><button type="button" className="sec" onClick={cerrar}>Ahora no</button><button type="button" className="pri" onClick={aplicar}>Aplicar</button></>}>
    {suelto && <p className="recado">Este navegador no está unido a tu casa. Pulsa Copiar el plan, abre la app donde la usas siempre y pégalo en Ajustes, Tu equipo, Planes.</p>}
    {p.de && <p className="flojo">De tu {p.de}</p>}{p.porque && <p className="grande">{p.porque}</p>}
    {!ap.length && <p>Ya lo tienes todo puesto.</p>}
    {ap.map(([t, l, que], i) => que && sem ? <section key={t}><h3>{t}</h3>{antes && <p className="flojo chico">En negro, lo que cambia.</p>}
      <ul className="propuesta">{Object.keys(sem).sort().map((d) => <li key={d}><b>{DIAS[d]}</b><span>{["Comida", "Cena"].filter((s) => sem[d][s]).map((s) => <span key={s} className={igual(d, s) ? "flojo" : ""}><small>{s}</small><span>{[sem[d][s]].flat().map(plato).join(", o ")}</span></span>)}</span></li>)}</ul>
      {["Desayuno", "Merienda"].map((s) => [...new Set(Object.values(sem).flatMap((m) => m[s] || []))]).map((ids, k) => ids.length > 0 && <p key={k} className="flojo">{k ? "Merienda" : "Desayuno"}: {ids.map(plato).join(", o ")}</p>)}</section>
      : <details key={t} open={i < 2}><summary>{t}<ChevronRight size={18} strokeWidth={1.7} aria-hidden="true" /></summary><ul className="cues">{l.map((x) => <li key={x}>{x}</li>)}</ul></details>)}
    {id && <button type="button" className="enlace" onClick={() => { di("Descartado", escribe({ ["propuesta/" + id]: null })); cerrar(); }}>No lo quiero</button>}</Hoja>;
}
// Si hay versión nueva de la app de Android, se dice nada más entrar en Ajustes.
function useNueva() { const [v, pon] = useState(null); useEffect(() => { pideVersion().then(pon); }, []); return EN_APP && !!v && v < ULTIMA; }
let desdeAqui = false; // se entró al apartado desde el índice: volver es ir atrás, sin repetir el índice en el historial
export default function Ajustes({ ruta = "ajustes" }) {
  const [, pag, cual] = ruta.split("-"), nueva = useNueva();
  useEffect(() => () => { desdeAqui = false; }, []);
  const R = useR(), p = perfil(R), o = objetivos(R), h = horario(R), g = gustos(R), sup = val(R, "cfg/suplementos", {}), dis = val(R, "cfg/discos", {}), [q, ponQ] = useState(""), [borra, ponB] = useState(false), [copia, ponCo] = useState(null), [pl, ponPl] = useState(null);
  const P = (k) => (v) => escribe({ "cfg/perfil": { ...p, [k]: v } }), H = (k) => (v) => escribe({ "cfg/horario": { ...val(R, "cfg/horario", {}), [k]: v } });
  const as = aspecto(R), alt = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const dias = (k) => <Chips label={k} v={h[k]} pon={(d) => H(k)(alt(h[k], d).sort())} ops={DIAS.map((d, i) => [i, d.slice(0, 3)])} />;
  const act = suplementosActivos(R);
  const Hora = (k, n) => <label key={k}>{n}<input id={"h-" + k} type="time" value={h[k]} onChange={(e) => e.target.value && H(k)(e.target.value)} /></label>;
  // Cada apartado tiene su página, y dentro, pestañas. Ninguna debería pasar de pantalla y media.
  // id: título, qué hay dentro (es lo que se busca con la vista) y sus pestañas: id, nombre y contenido.
  const PAGINAS = {
    horario: ["Tu horario", "Horas y días de fuerza, cinta y cocina", [
      ["horas", "Horas", () => <><div className="tresc">{[["despertar", "Te levantas"], ...SLOTS.map((s) => [s, s]), ["entreno", "Entrenas"], ["cocina", "Cocinas (diario)"], ["cocinaFinde", "Cocinas (finde)"], ["dormir", "Te acuestas"]].map(([k, n]) => Hora(k, n))}</div></>],
      ["dias", "Días", () => <><h3>Días de fuerza</h3>{dias("diasEntreno")}<h3>Días de cinta</h3>{dias("diasCinta")}<h3>Días de cocina</h3>{dias("diasCocina")}</>]]],
    comida: ["Tu comida", "Objetivo, lo que no comes y suplementos", [
      ["objetivo", "Objetivo", () => <><div className="dos"><Num id="p-peso" n="Empezaste en (kg)" v={p.peso} pon={P("peso")} /><Num id="p-meta" n="Quieres llegar a (kg)" v={p.meta} pon={P("meta")} /><Num id="p-edad" n="Edad" v={p.edad} pon={P("edad")} /><Num id="p-alt" n="Altura (cm)" v={p.altura} pon={P("altura")} /></div>
        <div className="fila"><span><b>En cuántas semanas</b><small>{Math.abs((p.meta - p.peso) / p.semanas).toLocaleString("es-ES", { maximumFractionDigits: 2 })} kg por semana</small></span><Contador label="semanas" v={p.semanas} min={4} max={60} pon={P("semanas")} /></div>
        <Chips label="Actividad" v={p.actividad} pon={P("actividad")} ops={[[1.3, "Casi no me muevo"], [1.45, "Oficina y 2 a 4 entrenos"], [1.6, "Activo o 5 entrenos"], [1.75, "Muy activo"]]} />
        <p className="cuenta"><b>{o.kcal.toLocaleString("es-ES")} kcal</b> al día, con <b>{o.prot} g</b> de proteína</p>
        <p className="flojo">Con {pesoActual(R).toLocaleString("es-ES")} kg gastas unas {o.gasto.toLocaleString("es-ES")} kcal al día (fórmula Mifflin-St Jeor). {p.ajuste ? `He ${p.ajuste > 0 ? "sumado" : "restado"} ${Math.abs(p.ajuste)} según tu báscula. ` : ""}Es una estimación: por eso se corrige con tu peso real cada dos semanas.</p></>],
      ["no", "No como", () => <><h3>Alergias o intolerancias</h3><Chips label="Alergias" v={g.alergias} pon={(a) => di("Menú rehecho", guardaGustos(R, { alergias: alt(g.alergias, a) }))} ops={ALERGENOS.map((a) => [a, a[0].toUpperCase() + a.slice(1)])} />
        <h3>No me gusta</h3><Chips label="No me gusta" v={g.no} pon={(i) => di("Menú rehecho", guardaGustos(R, { no: alt(g.no, i) }))} ops={g.no.map((i) => [i, ALIMENTOS[i].n])} />
        <input id="no-gusta" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Busca un alimento" aria-label="Busca un alimento que no te guste" autoComplete="off" />
        {q && <div className="chips">{Object.entries(ALIMENTOS).filter(([i, a]) => !g.no.includes(i) && a.n.toLowerCase().includes(q.toLowerCase())).slice(0, 6).map(([i, a]) => <button type="button" key={i} onClick={() => { di("Menú rehecho", guardaGustos(R, { no: [...g.no, i] })); ponQ(""); }}>{a.n}</button>)}</div>}
        {g.vetadas.length > 0 && <button type="button" className="enlace" onClick={() => escribe({ "cfg/gustos": { ...g, vetadas: [] } })}>Recuperar {g.vetadas.length} platos descartados</button>}
        <p className="flojo chico">Si tienes una alergia seria, revisa siempre las etiquetas: aquí no se controlan las trazas.</p></>],
      ["suplementos", "Suplementos", () => <>{Object.entries(SUPLEMENTOS).map(([id, s]) => { const on = act.find((a) => a.id === id); return (
        <div className="supl" key={id}><div className="fila"><span><b>{s.n}</b><small>{s.nivel === "si" ? "Merece la pena para ti" : "Solo en algunos casos"}. {s.dosis}</small></span><button type="button" role="switch" aria-checked={!!on} aria-label={s.n} className="inter" onClick={() => escribe({ "cfg/suplementos": { ...sup, [id]: { ...sup[id], on: !on, stock: sup[id]?.stock ?? null } } })} /></div>
          <p className="flojo">{s.por} {s.fuente && <a href={s.fuente} target="_blank" rel="noreferrer">{s.fn}</a>}</p>
          {on && <div className="fila"><small>{on.stock === null ? "Dime cuántas tomas te quedan y te aviso" : "Tomas que te quedan"}</small><Contador label={`tomas de ${s.n}`} v={on.stock ?? 0} max={400} pon={(n) => escribe({ "cfg/suplementos": { ...sup, [id]: { on: true, stock: n } } })} /></div>}</div>); })}
        <p className="flojo">El menú llega a tu proteína solo con comida, sin batidos de proteína. Si tomas medicación o tienes algo de riñón, consulta antes con tu médico.</p></>]]],
    entreno: ["Tu entreno", "Tus discos y tu guerrero", [
      ["discos", "Discos", () => <><p>Dime cuántos tienes de cada uno y subo el peso lo justo. Mientras no lo sepa, subo de 2 en 2 kg.</p>
        {[0.5, 1, 1.25, 2, 2.5, 5].map((k) => <div className="fila" key={k}><span><b>{k.toLocaleString("es-ES")} kg</b></span><Contador label={`discos de ${k} kg`} v={dis.d?.[k] || 0} max={20} pon={(n) => escribe({ "cfg/discos": { ...dis, d: { ...dis.d, [k]: n } } })} /></div>)}
        <div className="dos"><Num id="d-mano" n="Tope mancuerna (kg)" v={dis.maxMano || ""} pon={(n) => escribe({ "cfg/discos": { ...dis, maxMano: n || null } })} /><Num id="d-barra" n="Tope barra (kg)" v={dis.maxBarra || ""} pon={(n) => escribe({ "cfg/discos": { ...dis, maxBarra: n || null } })} /></div></>],
      ["guerrero", "Guerrero", () => <Ficha R={R} />]]],
    avisos: ["Avisos y aspecto", "Qué te aviso, y claro u oscuro", [
      ["avisos", "Avisos", () => <Avisos R={R} />],
      ["aspecto", "Aspecto", () => <><h3>Este móvil</h3><Chips label="Aspecto del móvil" v={as.movil} pon={(movil) => fluido(() => escribe({ "cfg/aspecto": { ...as, movil } }))} ops={MOVIL} /><h3>Las teles</h3><Chips label="Aspecto de las teles" v={as.teles} pon={(teles) => escribe({ "cfg/aspecto": { ...as, teles, elegida: true } })} ops={TELES} /><p className="flojo" style={{ marginTop: 14 }}>El entreno va siempre en negro. Y si no tocas la tele en un rato, baja la luz y pasa a negro ella sola, para cuidar la pantalla.</p></>]]],
    equipo: ["Tu equipo", "Lo que saben de ti, tu cuenta de Claude, planes y mejoras de la app", [
      ["equipo", "Equipo", () => <><a className="sec" href="#memoria">Lo que saben de ti</a>{!DEMO && <ConCuenta R={R} />}<Claude /></>],
      !DEMO && ["claude", "Claude", () => <><h2>Tu cuenta de Claude</h2><Cuenta R={R} /></>],
      ["planes", "Planes", () => <><p>Cuando tu nutricionista o tu entrenador cambien algo, te saldrá en Hoy. Ves qué cambia y decides.</p>
        <div className="dos"><button type="button" className="sec" onClick={() => navigator.clipboard.writeText(informe(R, iso(new Date()))).then(() => di("Informe copiado. Pégalo en su hilo"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar mi informe</button><button type="button" className="sec" onClick={() => ponPl("")}>Pegar un plan</button></div>
        <p className="flojo chico">El informe resume tus últimas 4 semanas: peso, comidas marcadas y entrenos.</p></>],
      ["mejoras", "Mejoras", () => <Mejoras R={R} />]]],
    conexiones: ["Teles, música y calendario", "Tus teles, Spotify y Google Calendar", [
      ["teles", "Teles", () => <Pantallas R={R} />],
      ["spotify", "Spotify", () => <MusicaAjustes />],
      ["google", "Calendario", () => <Google R={R} />]]],
    mercadona: EN_APP && ["Tu cuenta de Mercadona", "Para llenar tu carrito", [["cuenta", "Cuenta", () => <CuentaMercadona />]]],
    app: [DEMO ? "Copia de seguridad" : "La app en tu móvil", DEMO ? "Tus datos, a salvo" : "Versión, puesta en marcha y copia de seguridad", [
      !DEMO && ["version", "La app", () => <><AppMovil /><a className="sec pmarcha" href="#empezar">Puesta en marcha, paso a paso</a></>],
      ["copia", "Copia de seguridad", () => <><Copias /><div className="dos"><button type="button" className="sec" onClick={() => navigator.clipboard.writeText(JSON.stringify(R)).then(() => di("Copiado. Pégalo en un sitio seguro"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar mis datos</button><button type="button" className="sec" onClick={() => ponCo("")}>Restaurar</button></div>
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
      {copia !== null && <Hoja titulo="Restaurar copia" cerrar={() => ponCo(null)} pie={<button type="button" className="pri" disabled={!copia.trim()} onClick={() => { try { const x = JSON.parse(copia); if (!Object.keys(x).length || !Object.values(x).every((r) => r && typeof r.t === "number" && "v" in r)) throw 0; const c = porRestaurar(estado(), x), n = Object.keys(c).length; if (!n) di("Ya lo tienes todo igual que en esa copia"); else di(n === 1 ? "Un dato restaurado" : `${n} datos restaurados`, escribe(c)); ponCo(null); } catch { di("Ese texto no es una copia de esta app"); } }}>Restaurar</button>}><p className="flojo">Todo lo que haya en la copia vuelve a como estaba. Lo que hayas apuntado después se queda.</p><textarea id="copia" rows={8} value={copia} onChange={(e) => ponCo(e.target.value)} aria-label="Pega aquí tu copia" placeholder="Pega aquí el texto copiado" /></Hoja>}
      {borra && <Hoja titulo="¿Borrar todo aquí?" cerrar={() => ponB(false)} pie={<><button type="button" className="sec" onClick={() => ponB(false)}>Cancelar</button><button type="button" className="pri peligro" onClick={() => { vacia(); ir("hoy"); location.reload(); }}>Borrar</button></>}><p>Se borra lo guardado en este aparato y se desconecta de la casa. {"Si no tienes otra pantalla unida ni una copia, no se puede recuperar."}</p></Hoja>}
    </>
  );
}
