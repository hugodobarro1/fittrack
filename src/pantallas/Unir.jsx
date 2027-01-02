import { useEffect, useRef, useState } from "react";
import { CircleCheck, Copy, Smartphone, Tv } from "lucide-react";
import { di, Hoja, ir } from "../ui/comun.jsx";
import { DEMO, estadoLocal, ponLocal, useLocal } from "../lib/store.js";
import { api, creaCasa, entraEnCasa } from "../lib/sync.js";
import { EN_APP } from "../lib/nativa.js";
import { FALLOS } from "./Ajustes.jsx";
import "../unir.css";

// Unir teles y móviles a tu casa. El aparato nuevo enseña un número y el tuyo pregunta: con un toque entra. Nada se une sin ese toque o sin un pase sacado de tu móvil.
const fallo = (e) => di(FALLOS[e.codigo] || "No hay conexión. Prueba otra vez.");
const ANDROID = /android/i.test(navigator.userAgent), visible = () => document.visibilityState === "visible";
const junta = (c) => c.slice(0, 3) + " " + c.slice(3);
const Qr = ({ de, n }) => <div className="paraCamara" role="img" aria-label={n}>{de && <svg viewBox={`-3 -3 ${de.n + 6} ${de.n + 6}`}><path d={de.d} /></svg>}</div>;

function Pregunta({ codigo, que, cerrar, no }) {
  const [esp, ponE] = useState(false), movil = que === "movil";
  const si = async () => { ponE(true); try { await api("casa", { accion: "unir", casa: estadoLocal().casa, codigo }); di(movil ? "Móvil unido" : "Tele unida"); cerrar(); } catch (e) { fallo(e); ponE(false); if (e.codigo === "codigo-caducado") cerrar(); } };
  return <Hoja titulo={movil ? "¿Este móvil es tuyo?" : "¿Esta tele es tuya?"} cerrar={no} pie={<><button type="button" className="sec" onClick={no}>No</button><button type="button" className="pri" disabled={esp} onClick={si}>{esp ? "Uniendo…" : "Sí, unir"}</button></>}>
    <p>{movil ? "Un móvil" : "Una tele"} quiere entrar en tu casa. Di que sí solo si enseña este número:</p>
    <p className="codigo cifras6">{junta(codigo)}</p><p className="flojo chico">Podrá ver y cambiar todo lo tuyo.</p></Hoja>;
}

// Siempre atento: si hay una tele o un móvil esperando en tu misma wifi, pregunta. En un móvil sin casa, es él quien pide entrar.
export function Cerca({ ruta }) {
  const { casa } = useLocal(), [l, pon] = useState([]), [pide, ponP] = useState(false), no = useRef(new Set());
  useEffect(() => {
    if (DEMO || !casa) return;
    let desde = Date.now(), ultima = 0, va = false;
    const mira = async () => {
      // Con datos móviles se comparte dirección con desconocidos: ahí no se pregunta. Queda la cámara.
      if (!visible() || va || navigator.connection?.type === "cellular") return;
      va = true; ultima = Date.now();
      try { pon((await api("casa", { accion: "cerca", casa })).l); } catch { /* ya se verá */ }
      va = false;
    };
    const t = setInterval(() => { const d = Date.now() - desde; if (Date.now() - ultima >= (d < 90e3 ? 4e3 : d < 6e5 ? 15e3 : 60e3)) mira(); }, 1000);
    const toque = () => { if (Date.now() - desde > 90e3 && Date.now() - ultima > 4e3) { desde = Date.now() - 90e3; mira(); } }, vuelta = () => { if (visible()) { desde = Date.now(); mira(); } };
    addEventListener("pointerdown", toque, { passive: true }); document.addEventListener("visibilitychange", vuelta); mira();
    return () => { clearInterval(t); removeEventListener("pointerdown", toque); document.removeEventListener("visibilitychange", vuelta); };
  }, [casa]);
  useEffect(() => { if (!DEMO && !casa) api("casa", { accion: "hola" }).then((x) => { if (x.casas && !estadoLocal().casa) ponP(true); }, () => {}); }, [casa]);
  if (/^(unir|entra|acceso)-/.test(ruta)) return null;
  if (!casa) return pide ? <Entrar cerrar={() => ponP(false)} /> : null;
  const x = l.find((y) => !no.current.has(y.codigo)), quita = () => { no.current.add(x.codigo); pon([...l]); };
  return x ? <Pregunta key={x.codigo} {...x} cerrar={quita} no={quita} /> : null;
}

// El móvil nuevo: enseña su número y su dibujo, y espera a que el otro diga que sí.
export function Entrar({ cerrar }) {
  const [c, pon] = useState(null), [mal, ponM] = useState(""), [pega, ponPe] = useState(null);
  useEffect(() => {
    let vivo = true, t;
    const pide = () => api("casa", { accion: "codigo", que: "movil" }).then((x) => { if (vivo) { pon(x); ponM(""); t = setTimeout(mira, 2500, x); } }, (e) => { if (vivo) { ponM("No hay conexión. Lo intento otra vez."); t = setTimeout(pide, 8000); } });
    const mira = async (x) => {
      let r = null;
      if (visible()) try { r = await api("casa", { accion: "esperar", codigo: x.codigo, secreto: x.secreto }); } catch (e) { if (vivo && e.codigo === "codigo-caducado") return pide(); }
      if (r?.casa) { await entraEnCasa(r.casa); di("Ya estás en tu casa"); return cerrar(); }
      if (vivo) t = setTimeout(mira, 2500, x);
    };
    pide();
    return () => { vivo = false; clearTimeout(t); };
  }, []);
  const llave = pega?.match(/(?:^|acceso-)([a-f0-9]{32})\s*$/)?.[1];
  return <Hoja titulo="Entra en tu casa" cerrar={cerrar}>
    <p>Abre Hoy en tu otro móvil, con la misma wifi, y di que sí. Comprueba que pone este número:</p>
    <p className="codigo cifras6">{c ? junta(c.codigo) : "···"}</p>{mal && <p className="ojo" role="status">{mal}</p>}
    <h3>¿No te sale allí?</h3><p>Apunta a este dibujo con la cámara del otro móvil.</p><Qr de={c?.qr} n="Dibujo para la cámara del otro móvil" />
    {pega === null ? <button type="button" className="enlace" onClick={() => ponPe("")}>Ya no tengo el otro móvil</button>
      : <><p>Pega aquí el enlace de acceso que guardaste:</p><form className="apunta" onSubmit={(e) => { e.preventDefault(); cerrar(); ir("acceso-" + llave); }}><input id="pega-acceso" value={pega} onChange={(e) => ponPe(e.target.value.trim())} aria-label="Enlace de acceso" autoComplete="off" /><button type="submit" className="pri" disabled={!llave}>Seguir</button></form></>}</Hoja>;
}

// Se llega con la cámara, desde el dibujo que enseña tu móvil. Entra solo.
export function Entra({ pase }) {
  const [v, pon] = useState("va"), una = useRef(false);
  useEffect(() => {
    if (una.current) return; una.current = true;
    history.replaceState(null, "", "#entra-");
    if (estadoLocal().casa) return pon("ya");
    api("casa", { accion: "entrar", pase }).then(async (x) => { await entraEnCasa(x.casa); pon("si"); }, (e) => pon(e.codigo === "pase-caducado" ? "caduco" : "red"));
  }, []);
  const cerrar = () => ir("hoy"), T = { va: "Entrando…", ya: "Este móvil ya estaba en tu casa.", si: "Este móvil ya está en tu casa, con todo lo tuyo.", caduco: "Ese dibujo ya no vale: dura cinco minutos y sirve una vez. Saca otro en tu móvil de siempre.", red: "No hay conexión. Vuelve a apuntar con la cámara." };
  return <Hoja titulo="Tu casa" cerrar={cerrar} pie={v !== "va" && <button type="button" className="pri" onClick={cerrar}>Ir a Hoy</button>}><p role="status" className={v === "si" ? "bien" : ""}>{v === "si" && <CircleCheck size={18} />}{T[v]}</p>
    {v === "si" && ANDROID && !EN_APP && <p>Estás en el navegador. Si la quieres como app, está en <a href="#ajustes-app">Ajustes</a>.</p>}</Hoja>;
}

// La cámara de tu móvil ha leído el dibujo de una tele o de un móvil nuevo
export function UnirPantalla({ codigo: x }) {
  const L = useLocal(), [codigo, que] = x.split("-"), cerrar = () => ir("hoy");
  if (/^\d{6}$/.test(codigo) && L.casa) return <Pregunta codigo={codigo} que={que} cerrar={cerrar} no={cerrar} />;
  const app = ANDROID && !EN_APP && !L.casa;
  return <Hoja titulo="Unir un aparato" cerrar={cerrar} pie={app && <a className="pri" href={`intent://${location.host}/#unir-${x}#Intent;scheme=https;package=app.hoy.movil;end`}>Abrir en la app</a>}><p>{L.casa ? "Ese número no es válido. Vuelve a apuntar con la cámara." : "Este navegador no tiene tu casa. Ábrelo donde usas Hoy todos los días."}</p></Hoja>;
}

// El enlace de acceso de siempre: no caduca, para cuando no queda ningún aparato dentro.
export function Acceso({ llave }) {
  const L = useLocal(), ok = /^[a-f0-9]{32}$/.test(llave), cerrar = () => { history.replaceState(null, "", "#hoy"); location.reload(); };
  return <Hoja titulo="Entrar en tu casa" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!ok || L.casa === llave} onClick={async () => { await entraEnCasa(llave); if (estadoLocal().sync === "ok") return cerrar(); fallo({ codigo: estadoLocal().sync }); ponLocal({ casa: L.casa }); }}>Entrar</button>}><p>{!ok ? "Este enlace está cortado." : L.casa === llave ? "Este aparato ya está en tu casa." : "Este aparato verá y podrá cambiar todo lo de tu casa."}</p></Hoja>;
}

function MovilNuevo({ cerrar }) {
  const { casa } = useLocal(), [p, pon] = useState(null), [mal, ponM] = useState(false);
  useEffect(() => {
    let vivo = true, t;
    const saca = () => api("casa", { accion: "pase", casa }).then((x) => { if (vivo) { pon(x); ponM(false); t = setTimeout(saca, (x.dura - 20) * 1e3); } }, () => { if (vivo) { pon(null); ponM(true); t = setTimeout(saca, 8000); } });
    saca(); return () => { vivo = false; clearTimeout(t); };
  }, []);
  return <Hoja titulo="Añadir un móvil" cerrar={cerrar}><p>Apunta aquí con la cámara del móvil nuevo y abre lo que salga. Entra solo.</p>{mal && <p className="ojo" role="status">No hay conexión. Lo intento otra vez.</p>}<Qr de={p?.qr} n="Dibujo para la cámara del móvil nuevo" /><p className="flojo chico">Sirve una sola vez y cambia cada cinco minutos.</p></Hoja>;
}

const Ver = () => <a className="sec" href="#tele"><Tv size={20} />Ver cómo queda en la tele</a>;
export function Pantallas() {
  const L = useLocal(), [cod, ponC] = useState(null), [esp, ponE] = useState(false), [nuevo, ponN] = useState(false), [entra, ponEn] = useState(false);
  const con = async (f) => { ponE(true); try { await f(); } catch (e) { if (e.codigo === "falta-almacen") ponLocal({ sync: e.codigo }); if (e.codigo === "no-caben-mas-casas") ponEn(true); else fallo(e); } ponE(false); };
  if (DEMO) return <><p className="flojo">Abres la tele, te sale en el móvil y dices que sí. Ella va pasando sola lo de hoy, la compra, el calendario y el entreno.</p><Ver /></>;
  if (!L.casa) return <>
    <p>Crea tu casa y todo lo que apuntes aparecerá en el móvil, la tele y la cocina.</p>
    {L.sync === "falta-almacen" && <p className="ojo">Falta el almacén de datos. <a href="#empezar">Ver los pasos</a></p>}
    <div className="dos"><button type="button" className="sec" onClick={() => ponEn(true)}>Ya tengo casa</button><button type="button" className="sec" disabled={esp} onClick={() => con(async () => { await creaCasa(); di("Casa creada"); })}>{esp ? "Creando…" : "Crear mi casa"}</button></div>
    {entra && <Entrar cerrar={() => ponEn(false)} />}</>;
  return <>
    <p className={L.sync === "ok" ? "bien" : "ojo"}>{L.sync === "ok" ? <><CircleCheck size={18} /> Casa conectada</> : FALLOS[L.sync] || "Sin conexión. Se guardará al volver."}</p>
    <h3>Una tele</h3><p>Abre su navegador y entra en <b>{location.host}</b>. Te saldrá aquí sola: di que sí y ya está. Es una vez por tele.</p>
    {cod === null ? <button type="button" className="enlace" onClick={() => ponC("")}>¿No te sale? Escribe su número</button>
      : <form className="apunta" onSubmit={(e) => { e.preventDefault(); con(async () => { await api("casa", { accion: "unir", casa: L.casa, codigo: cod }); di("Tele unida"); ponC(null); }); }}><input id="codigo" inputMode="numeric" maxLength={7} value={cod} onChange={(e) => ponC(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" aria-label="Número de la pantalla" /><button type="submit" className="pri" disabled={cod.length !== 6 || esp}>Unir</button></form>}
    <Ver />
    <h3>Otro móvil</h3><button type="button" className="sec" onClick={() => ponN(true)}><Smartphone size={20} />Añadir un móvil</button>
    <h3>Por si pierdes este</h3><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(`${location.origin}/#acceso-${L.casa}`).then(() => di("Copiado. Guárdalo donde tengas tus contraseñas"), () => di("No se ha podido copiar"))}><Copy size={18} />Copiar mi enlace de acceso</button>
    <p className="flojo chico">Abre tu casa en un móvil nuevo sin tener otro a mano. Quien lo tenga puede verlo todo.</p>
    {nuevo && <MovilNuevo cerrar={() => ponN(false)} />}</>;
}
