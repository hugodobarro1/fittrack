import { useEffect, useState } from "react";
import { CircleCheck, Copy } from "lucide-react";
import { conCuenta } from "../lib/cuenta.js";
import { cuando, iso } from "../lib/fecha.js";
import { deshace, hechos } from "../lib/hecho.js";
import { EN_APP } from "../lib/nativa.js";
import { escribe, ponLocal, useLocal } from "../lib/store.js";
import { api } from "../lib/sync.js";
import { di, Hoja, ir } from "../ui/comun.jsx";

// Conectar tu cuenta de Claude: un botón que abre Claude con todo relleno. Cómo se autoriza, en lib/servidor-permiso.js.
const RATO = 15 * 60e3, copia = (t) => navigator.clipboard.writeText(t).then(() => di("Copiada"), () => di("No se ha podido copiar"));
const fallo = (e) => di({ "casa-no-existe": "Esta casa ya no existe en el servidor.", "codigo-caducado": "Ese código ha caducado. Vuelve a pulsar Conectar." }[e.codigo] || "No hay conexión. Prueba otra vez.");

// Cómo está la conexión. Mientras se está conectando, mira cada poco; si no, solo al volver a la app.
function useConexion() {
  const { casa, claudeDesde } = useLocal(), [d, pon] = useState(null), lista = d?.lista;
  useEffect(() => {
    if (!casa) return;
    const mira = () => !document.hidden && api("permiso/conexion", { casa }).then((x) => { pon(x); if (x.lista) ponLocal({ claudeDesde: null }); }, () => pon((d) => d || { mal: true }));
    mira();
    const t = setInterval(() => { if (claudeDesde && Date.now() - claudeDesde < RATO) mira(); }, 4000);
    document.addEventListener("visibilitychange", mira); addEventListener("online", mira);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", mira); removeEventListener("online", mira); };
  }, [casa, claudeDesde]);
  return [d, pon, !!claudeDesde && !lista && Date.now() - claudeDesde < RATO];
}

// Dentro de la app de Android, una dirección https nuestra se queda en la app. Con http sale al navegador, que la abre segura él solo (.app siempre va cifrado).
async function abreClaude(casa, ya) {
  const aqui = EN_APP || matchMedia("(display-mode: standalone)").matches, w = aqui ? null : open("", "_blank");
  try {
    const { t } = await api("permiso/empieza", { casa }), u = `${location.origin}/api/permiso/va?t=${t}${ya ? "&ya=1" : ""}`;
    ponLocal({ claudeDesde: Date.now() });
    if (w) { w.opener = null; w.location.replace(u); } else location.assign(EN_APP ? u.replace(/^https:/, "http:") : u);
  } catch (e) { w?.close(); fallo(e); }
}

function Codigo({ alAcabar }) {
  const L = useLocal(), [cod, pon] = useState(""), [esp, ponE] = useState(false);
  const acepta = async (e) => { e.preventDefault(); ponE(true); try { await api("permiso/acepta", { casa: L.casa, codigo: cod }); ponLocal({ claudeDesde: Date.now() }); pon(""); di("Autorizado. Vuelve a la página de Claude"); alAcabar?.(); } catch (x) { fallo(x); } ponE(false); };
  return <form className="apunta" onSubmit={acepta}><input id="codigo-claude" inputMode="numeric" maxLength={7} value={cod} onChange={(e) => pon(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Código de 6 cifras" aria-label="Código que sale en la página de Claude" autoComplete="off" /><button type="submit" className="pri" disabled={cod.length !== 6 || esp}>Autorizar</button></form>;
}

function Conectar({ d, esperando }) {
  const L = useLocal(), [esp, ponE] = useState(false), [otra, ponO] = useState(false);
  const abre = (ya) => async () => { ponE(true); await abreClaude(L.casa, ya); ponE(false); };
  return <>
    <button type="button" className="pri" style={{ margin: "14px 0" }} disabled={esp || !d || d.mal} onClick={abre(d?.ya)}>{esp ? "Abriendo…" : esperando ? "Abrir Claude otra vez" : "Conectar con Claude"}</button>
    {d?.mal && <p className="flojo">No hay conexión. En cuanto vuelva, podrás conectar.</p>}
    <p className="flojo">{d?.ya ? "En Claude, toca Hoy y pulsa Conectar." : "Claude se abre con todo relleno: pulsa Añadir y, si te lo pide, Conectar y Autorizar."}{esperando && " Cuando acabes, esto se marca solo."}</p>
    <p className="flojo chico">Podrá ver y cambiar tus comidas, entrenos, agenda y compra, pero no la conexión con Google ni tu enlace de acceso. Lo que cambie se puede deshacer.</p>
    <button type="button" className="enlace" aria-expanded={otra} onClick={() => ponO(!otra)}>Tengo un código, o algo no sale</button>
    {otra && <>{d?.ya ? <p>Si borraste Hoy de Claude, <button type="button" className="enlace" onClick={abre(false)}>añádelo de nuevo</button></p> : <p>Si Hoy ya está en tu lista de Claude, <button type="button" className="enlace" onClick={abre(true)}>ábrela</button> y pulsa Conectar.</p>}
      <p>Si Claude no trae la dirección puesta, <button type="button" className="enlace" onClick={() => copia(location.origin + "/api/mcp")}><Copy size={18} />cópiala</button> y pégala allí.</p>
      <p>Si te sale un código, escríbelo aquí. Solo si acabas de pedirlo tú.</p><Codigo /></>}
  </>;
}

const SinCasa = () => <p className="flojo">Abre la app donde la usas siempre: este navegador no está unido a tu casa.</p>;

export function Cuenta({ R }) {
  const L = useLocal(), [d, pon, esperando] = useConexion(), h = hechos(R), [cod, ponC] = useState(false);
  if (!L.casa) return <SinCasa />;
  return <>
    {d?.lista ? <><p className="bien"><CircleCheck size={18} /> Conectada. Tus asesores ven y apuntan aquí</p>{cod ? <Codigo alAcabar={() => ponC(false)} /> : <button type="button" className="enlace" onClick={() => ponC(true)}>Tengo un código</button>}</>
      : <><p>Para que tu nutricionista y tu entrenador de Claude trabajen con estos mismos datos.</p><Conectar d={d} esperando={esperando} /></>}
    {h.length > 0 && <><h3>Lo último que ha cambiado</h3><ul className="hechos">{h.slice(0, 6).map((x) => { const c = deshace(R, x.id); return <li key={x.id}><span><b>{x.dicho.split("\n")[0]}</b><small>{cuando(x.fecha, iso(new Date()))}</small></span>{c && <button type="button" className="enlace" onClick={() => di("Deshecho", escribe(c))}>Deshacer</button>}</li>; })}</ul></>}
    {d?.desde && <button type="button" className="enlace peligro" onClick={() => api("permiso/conexion", { casa: L.casa, corta: true }).then((x) => { pon(x); di("Desconectada"); }, fallo)}>Desconectar</button>}</>;
}

// Con qué se habla: con tu cuenta (se abre Claude y gasta tu plan) o con la clave (contesta aquí y cuesta céntimos).
export function ConCuenta({ R }) {
  const L = useLocal(), on = conCuenta(R), [d, , esperando] = useConexion();
  return <><div className="fila"><span><b>Hablar con mi cuenta de Claude</b><small>{on ? "Tu mensaje se abre en Claude, con tu plan. Lo que cambie llega aquí" : "Ahora contestan aquí dentro, con la clave, y cuesta céntimos"}</small></span><button type="button" role="switch" aria-checked={on} aria-label="Hablar con mi cuenta de Claude" className="inter" onClick={() => escribe({ "cfg/claude": { cuenta: !on } })} /></div>
    {on && L.casa && d && !d.lista && <Conectar d={d} esperando={esperando} />}</>;
}

// Llega desde la página del permiso («Autorizar en la app Hoy»). El botón solo sale si acabas de empezar tú desde aquí: un enlace ajeno no basta.
export function AutorizaClaude({ codigo }) {
  const L = useLocal(), [hecho, ponH] = useState(false), [mia] = useState(() => !!L.claudeDesde && Date.now() - L.claudeDesde < RATO), cerrar = () => ir("ajustes-equipo-claude");
  const si = () => api("permiso/acepta", { casa: L.casa, codigo }).then(() => ponH(true), fallo);
  if (!L.casa) return <Hoja titulo="Tu cuenta de Claude" cerrar={cerrar}><SinCasa /></Hoja>;
  if (hecho) return <Hoja titulo="Autorizado" cerrar={cerrar}><p className="bien"><CircleCheck size={18} /> Ya está</p><p>Vuelve a la página de Claude: termina sola.</p></Hoja>;
  return <Hoja titulo="¿Conectar con Claude?" cerrar={cerrar} pie={mia && <button type="button" className="pri" onClick={si}>Sí, autorizar</button>}>
    {mia ? <><p className="codigo cifras6">{codigo.slice(0, 3)} {codigo.slice(3)}</p><p>Comprueba que es el número que has visto en la página de Claude. Podrá ver y cambiar tus comidas, entrenos, agenda y compra.</p></>
      : <><p>Si acabas de pulsar Conectar en Claude, escribe el código que sale en su página. Si no has sido tú, cierra esto.</p><Codigo alAcabar={() => ponH(true)} /></>}</Hoja>;
}
