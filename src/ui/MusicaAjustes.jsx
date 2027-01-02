import { useEffect, useState } from "react";
import { CircleCheck, Copy } from "lucide-react";
import { DEMO, escribe, useLocal } from "../lib/store.js";
import { conecta, pide } from "../lib/musica.js";
import { sincroniza } from "../lib/sync.js";
import { FALLOS_MUSICA } from "./Musica.jsx";
import { di, Hoja } from "./comun.jsx";

const falla = (e) => di(FALLOS_MUSICA[e.codigo] || "No hay conexión. Prueba otra vez.");
// Conectar Spotify es un toque. Solo la primera vez en la vida hay que dar de alta la app en su página: Spotify no deja saltárselo.
export default function MusicaAjustes() {
  const L = useLocal(), [d, ponD] = useState(null), [id, ponId] = useState(""), [esp, ponE] = useState(false), [quita, ponQ] = useState(false), [mal, ponM] = useState(false), dir = location.origin + "/api/spotify";
  useEffect(() => {
    if (DEMO || !L.casa) return;
    const f = () => document.visibilityState === "visible" && pide("conexion").then((x) => { ponD(x); ponM(false); if (x.si) sincroniza(); }, () => ponM(true));
    f(); document.addEventListener("visibilitychange", f); addEventListener("online", f);
    return () => { document.removeEventListener("visibilitychange", f); removeEventListener("online", f); };
  }, [L.casa]);
  if (DEMO) return <p className="flojo">Toca la pestaña negra de arriba. Las canciones son inventadas y no suenan. En tu app manda sobre tu Spotify.</p>;
  if (!L.casa) return <p className="flojo">Primero crea <a href="#ajustes-conexiones-teles">tu casa</a>.</p>;
  if (!d) return <p className="flojo">{mal ? "No hay conexión. En cuanto vuelva, lo miro otra vez." : "Mirando si está conectado…"}</p>;
  const entra = async (cliente) => { ponE(true); try { await conecta(cliente); } catch (e) { falla(e); } ponE(false); }, dias = d.hasta ? Math.max(0, Math.ceil((d.hasta - Date.now()) / 86400e3)) : 0;
  return <>
    {d.si ? <><p className="bien"><CircleCheck size={18} /> Conectado. Está en la pestaña de arriba</p>{!d.ti ? <p className="ojo">Falta un permiso para ver lo que más escuchas.</p> : dias < 15 && <p className="ojo">Spotify pide renovarlo cada seis meses. Quedan {dias} días.</p>}</>
      : d.cliente ? null
        : <><p>Para poner música, buscar canciones y cambiar de lista sin salir de aquí. Hace falta Spotify Premium.</p>
          <ol className="pasos"><li>Entra en <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">la página de Spotify para apps</a> con tu cuenta de siempre y pulsa Create app.</li>
            <li>En App name y en App description escribe Hoy.</li>
            <li><button type="button" className="enlace" onClick={() => navigator.clipboard.writeText(dir).then(() => di("Copiada"), () => di("No se ha podido copiar"))}><Copy size={18} />Copia esta dirección</button> y pégala en Redirect URIs. Pulsa Add.</li>
            <li>Si pregunta qué API vas a usar, marca Web API. Acepta las condiciones y pulsa Save.</li>
            <li>Copia el Client ID que sale y pégalo aquí. El Client secret no hace falta.</li></ol>
          <form className="apunta" onSubmit={(e) => { e.preventDefault(); entra(id.trim().toLowerCase()); }}><input id="spotify-id" value={id} onChange={(e) => ponId(e.target.value)} placeholder="Client ID" aria-label="Client ID de Spotify" autoComplete="off" autoCapitalize="off" spellCheck="false" /><button type="submit" className="pri" disabled={esp || !/^[a-f0-9]{32}$/i.test(id.trim())}>Conectar</button></form></>}
    {d.cliente && (!d.si || !d.ti || dias < 15) && <button type="button" className="pri" disabled={esp} onClick={() => entra()}>{!d.si ? "Conectar Spotify" : !d.ti ? "Dar permiso" : "Renovar"}</button>}
    {d.si && <button type="button" className="enlace" onClick={() => ponQ(true)}>Desconectar</button>}
    {quita && <Hoja titulo="¿Desconectar Spotify?" cerrar={() => ponQ(false)} pie={<><button type="button" className="sec" onClick={() => ponQ(false)}>Cancelar</button><button type="button" className="pri" onClick={() => pide("quita").then(() => { escribe({ "cfg/spotify": null }); ponD({ cliente: true }); ponQ(false); di("Desconectado"); }, falla)}>Desconectar</button></>}><p>La pestaña de música desaparece de tus pantallas. Para volver, un toque.</p></Hoja>}</>;
}
