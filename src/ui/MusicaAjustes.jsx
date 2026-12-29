import { useEffect, useState } from "react";
import { CircleCheck, Copy } from "lucide-react";
import { DEMO, escribe, useLocal } from "../lib/store.js";
import { pide } from "../lib/musica.js";
import { sincroniza } from "../lib/sync.js";
import { FALLOS_MUSICA } from "./Musica.jsx";
import { di, Hoja } from "./comun.jsx";

const falla = (e) => di(FALLOS_MUSICA[e.codigo] || "No hay conexión. Prueba otra vez.");
// Conectar Spotify: se da de alta una vez en su página y se entra cada seis meses.
export default function MusicaAjustes() {
  const L = useLocal(), [d, ponD] = useState(null), [id, ponId] = useState(""), [esp, ponE] = useState(false), [quita, ponQ] = useState(false), dir = location.origin + "/api/spotify";
  useEffect(() => {
    if (DEMO || !L.casa) return;
    const f = () => document.visibilityState === "visible" && pide("conexion").then((x) => { ponD(x); if (x.si) sincroniza(); }, () => {});
    f(); document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [L.casa]);
  if (DEMO) return <p className="flojo">Toca la pestaña negra de arriba. Las canciones son inventadas y no suenan. En tu app manda sobre tu Spotify.</p>;
  if (!L.casa) return <p className="flojo">Primero crea tu casa, aquí arriba.</p>;
  if (!d) return <p className="flojo">Mirando si está conectado…</p>;
  const entra = async (cliente) => { ponE(true); try { location.assign((await pide("entra", cliente ? { cliente } : {})).ir); } catch (e) { falla(e); } ponE(false); }, dias = d.hasta ? Math.max(0, Math.ceil((d.hasta - Date.now()) / 86400e3)) : 0;
  return <>
    {d.si ? <><p className="bien"><CircleCheck size={18} /> Conectado. Está en la pestaña de arriba</p><p className={dias < 15 ? "ojo" : "flojo"}>Spotify te pedirá entrar otra vez en {dias} días.</p>{!d.ti && <p className="ojo">Falta un permiso nuevo para ver lo que más escuchas y lo último que has puesto. Pulsa Entrar otra vez y acepta.</p>}</>
      : d.cliente ? <p className="ojo">Falta entrar con tu cuenta de Spotify. Lo pide cada seis meses.</p>
        : <><p>Para poner música, buscar canciones y cambiar de lista sin salir de aquí. Hace falta Spotify Premium.</p>
          <ol className="pasos"><li>Entra en <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">la página de Spotify para apps</a> con tu cuenta de siempre y pulsa Create app.</li>
            <li>En App name y en App description escribe Hoy.</li>
            <li><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(dir).then(() => di("Copiada"), () => di("No se ha podido copiar"))}><Copy size={18} />Copia esta dirección</button> y pégala en Redirect URIs. Pulsa Add.</li>
            <li>Si pregunta qué API vas a usar, marca Web API. Acepta las condiciones y pulsa Save.</li>
            <li>Copia el Client ID que sale y pégalo aquí. El Client secret no hace falta.</li></ol>
          <form className="apunta" onSubmit={(e) => { e.preventDefault(); entra(id.trim().toLowerCase()); }}><input id="spotify-id" value={id} onChange={(e) => ponId(e.target.value)} placeholder="Client ID" aria-label="Client ID de Spotify" autoComplete="off" autoCapitalize="off" spellCheck="false" /><button type="submit" className="pri" disabled={esp || !/^[a-f0-9]{32}$/i.test(id.trim())}>Conectar</button></form></>}
    {d.cliente && <div className="dos"><button type="button" className={d.si && d.ti ? "sec" : "pri"} disabled={esp} onClick={() => entra()}>{d.si ? "Entrar otra vez" : "Entrar en Spotify"}</button><button type="button" className="sec" onClick={() => ponQ(true)}>Quitar</button></div>}
    {quita && <Hoja titulo="¿Quitar Spotify?" cerrar={() => ponQ(false)} pie={<><button type="button" className="sec" onClick={() => ponQ(false)}>Cancelar</button><button type="button" className="pri" onClick={() => pide("quita").then(() => { escribe({ "cfg/spotify": null }); ponD({}); ponQ(false); di("Quitado"); }, falla)}>Quitar</button></>}><p>La pestaña de música desaparece de tus pantallas. Tu cuenta de Spotify no cambia.</p></Hoja>}</>;
}
