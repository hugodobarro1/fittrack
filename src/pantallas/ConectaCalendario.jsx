// Conectar Google Calendar. En la app de Android, un toque: el móvil ya tiene el calendario y solo hace falta su permiso.
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Copy, RefreshCw } from "lucide-react";
import { Chips, di } from "../ui/comun.jsx";
import { guion } from "../lib/guion-google.js";
import { CALENDARIO, EN_APP, manda, pideVersion } from "../lib/nativa.js";
import { DEMO, escribe, pendientes, ponLocal, useLocal } from "../lib/store.js";
import { conectaMovil, leeGoogle, quitaGoogle, sincroniza } from "../lib/sync.js";
import { val } from "../lib/registros.js";

const MAL = {
  "url-no-valida": "Esa dirección no es la del guion: tiene que acabar en /exec.", "clave-google": "El guion de Google es de otra conexión. Copia el texto otra vez y vuelve a publicarlo.", "google-no-responde": "Google no responde. Prueba en un rato.",
  "sin-permiso": "Hace falta tu permiso. Toca otra vez y pulsa Permitir.", nunca: "El permiso está bloqueado. Ábrelo, entra en Permisos, Calendario, y pulsa Permitir.",
  "sin-calendarios": "Este móvil no tiene ningún calendario de Google a la vista. Abre Google Calendar, entra con tu cuenta y vuelve a tocar.",
};
const dice = (c) => MAL[c] || "No hay conexión. Prueba otra vez.";
const fallo = (e) => di(dice(e.codigo));
const useVersion = () => { const [v, pon] = useState(EN_APP ? undefined : 0); useEffect(() => { if (EN_APP) pideVersion().then(pon); }, []); return v; };

// Vale suelto en cualquier pantalla: un toque, el permiso de Android y ya está.
export function UnToque({ texto = "Conectar Google Calendar" }) {
  const [va, ponVa] = useState(false), [mal, ponMal] = useState(null);
  const toca = async () => { ponVa(true); ponMal(null); try { await conectaMovil(); di("Google Calendar conectado"); } catch (e) { ponMal(e.codigo || "sin-red"); } ponVa(false); };
  return <><button type="button" className="pri" disabled={va} onClick={toca}>{va ? "Conectando…" : texto}</button>
    {mal && <p className="ojo" role="alert">{dice(mal)}</p>}
    {mal === "nunca" && <button type="button" className="sec" onClick={() => manda("ajustes")}>Abrir los permisos</button>}
    {mal === "sin-calendarios" && <button type="button" className="sec" onClick={() => manda("abrecalendario")}>Abrir Google Calendar</button>}</>;
}

// En Agenda, mientras no esté conectado.
export function InvitaCalendario() {
  const L = useLocal(), v = useVersion();
  if (DEMO || !L.casa || v === undefined) return null;
  return v >= CALENDARIO ? <section><p className="flojo">Mira aquí tu Google Calendar junto con lo demás.</p><UnToque /></section> : <a className="aviso" href="#ajustes-conexiones-google">Conecta tu Google Calendar para verlo aquí junto con lo demás.</a>;
}

export function Google({ R }) {
  const L = useLocal(), cfg = val(R, "cfg/google", {}), v = useVersion(), puede = v >= CALENDARIO, cs = L.calendarios || [];
  if (DEMO) return <p className="flojo">En tu app, lo que pongas aquí aparece en Google Calendar, y al revés, sin que tengas que confirmar nada. Los eventos de Google que ves ahora son de ejemplo.</p>;
  if (!L.casa) return <p className="flojo">Primero crea <a href="#ajustes-conexiones-teles">tu casa</a>.</p>;
  if (v === undefined) return null;
  if (cfg.movil || cfg.clave) return <><p className={L.googleError ? "ojo" : "bien"}>{L.googleError ? dice(L.googleError) : <><CircleCheck size={18} /> Conectado en los dos sentidos</>}</p>
    {L.googleError && puede && <div style={{ margin: "12px 0" }}><UnToque texto="Conectar con un toque" /></div>}
    {cfg.movil && puede && cs.length > 1 && <><h3>Lo nuevo se apunta en</h3><Chips label="Calendario para lo nuevo" v={cs[0].id} pon={(id) => leeGoogle(true, 0, ["calendarioen", { id }]).then(() => di("Cambiado"), fallo)} ops={[...cs].sort((a, b) => a.id - b.id).map((c) => [c.id, c.n])} /></>}
    {cfg.movil && !puede && <p className="flojo">Lo lleva tu móvil, con la app de Hoy. Lo que apuntes aquí llega a Google en un cuarto de hora como mucho.</p>}
    <div className="dos"><button type="button" className="sec" onClick={() => leeGoogle(true).then(() => di("Calendario actualizado"), fallo)}><RefreshCw size={18} />Actualizar</button><button type="button" className="sec" onClick={quitaGoogle}>Quitar</button></div></>;
  if (puede) return <><p className="flojo">Un toque y el permiso de tu móvil. Lo que pongas aquí sale en Google Calendar, y al revés.</p><UnToque /></>;
  return <><p>{EN_APP ? <>Con la última versión de la app se conecta con un toque. <a href="#ajustes-app">Actualízala</a> y vuelve aquí.</> : /android/i.test(navigator.userAgent) ? <>Con la app de Hoy en tu móvil se conecta con un toque. <a href="#ajustes-app">Ponla en tu móvil</a> y tócalo allí.</> : "Ábrela en la app de Hoy de tu móvil Android y se conecta con un toque. También saldrá aquí."}</p>
    {!EN_APP && <details><summary>No tengo Android</summary><ConGuion /></details>}</>;
}

// Sin la app: un guion que se publica a mano en la cuenta de Google.
function ConGuion() {
  const [t, pon] = useState(""), [esp, ponE] = useState(false), L = useLocal(), clave = useRef(L.claveGuion);
  // Se recuerda al copiar: si el navegador recarga la página mientras estás en Google, el guion que has pegado sigue valiendo.
  clave.current ||= [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
  return <><ol className="pasos"><li><button type="button" className="enlace" onClick={() => { ponLocal({ claveGuion: clave.current }); navigator.clipboard.writeText(guion(clave.current)).then(() => di("Copiado"), () => di("No se ha podido copiar")); }}><Copy size={18} />Copia este texto</button></li><li>Abre <a href="https://script.google.com/create" target="_blank" rel="noreferrer">script.google.com</a>, borra lo que haya, pégalo y guarda.</li><li>Pulsa Implementar, Nueva implementación, tipo Aplicación web. En "Ejecutar como", tú. En "Quién tiene acceso", Cualquier usuario.</li><li>Acepta los permisos. Google dirá que no ha verificado la app: es la tuya, así que pulsa Configuración avanzada y continúa.</li><li>Pega aquí la dirección que te da, la que acaba en /exec.</li></ol>
    <form className="apunta" onSubmit={async (e) => { e.preventDefault(); ponE(true); const antes = escribe({ "cfg/google": { url: t.trim(), clave: clave.current } }); try {
      // Sin esto, con otra sincronización a medias, el servidor aún no tiene la dirección y diría que sí sin probarla.
      for (let i = 0; i < 40 && pendientes()["cfg/google"]; i++) { await sincroniza(); await new Promise((f) => setTimeout(f, 250)); }
      if (pendientes()["cfg/google"]) throw new Error("sin-red");
      await leeGoogle(true); di("Google Calendar conectado"); } catch (x) { escribe(antes); ponLocal({ googleError: null }); fallo(x); } ponE(false); }}><input id="guion" value={t} onChange={(e) => pon(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" aria-label="Dirección de tu guion de Google" autoComplete="off" /><button type="submit" className="pri" disabled={!t.trim() || esp}>{esp ? "Probando…" : "Conectar"}</button></form>
    <p className="flojo chico">Sin la clave que lleva dentro, esa dirección no contesta. No la compartas.</p></>;
}
