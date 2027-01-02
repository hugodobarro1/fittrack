import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { di, ir } from "../ui/comun.jsx";
import { ponLocal, useLocal } from "../lib/store.js";
import { api, creaCasa } from "../lib/sync.js";
import { val } from "../lib/registros.js";
import { EN_APP } from "../lib/nativa.js";
import { Copias } from "./Copias.jsx";
import { Avisos, FALLOS } from "./Ajustes.jsx";
import { Entrar, Pantallas } from "./Unir.jsx";
import { Google } from "./ConectaCalendario.jsx";

const VERCEL = "https://vercel.com/hugodobarro1-2860s-projects/fittrack";
const A = ({ a, children }) => <a href={a} target="_blank" rel="noreferrer">{children}</a>;
let instala = window.instala || null; // Chrome avisa una vez, al cargar, de que la app se puede instalar
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instala = e; });

// Todo lo que hay que hacer una sola vez, de uno en uno. Lo que se puede comprobar se marca solo.
export default function Empezar({ R }) {
  const L = useLocal(), [s, pon] = useState(null), [abierto, ponA] = useState(null), [copia, ponCo] = useState(null), [tele, ponT] = useState(!!L.teleVista), [entra, ponEn] = useState(false), [crea, ponCr] = useState(false);
  const mira = () => api("casa", { accion: "hola" }).then((x) => pon({ almacen: true, ...x }), (e) => pon({ almacen: false, codigo: e.codigo }));
  useEffect(() => { const f = () => { if (document.visibilityState !== "visible") return; mira(); if (L.casa) api("copia", { casa: L.casa }).then((x) => ponCo(x.ultima || x.dias.length), () => {}); }; f(); addEventListener("visibilitychange", f); return () => removeEventListener("visibilitychange", f); }, [L.casa]);
  const app = EN_APP || matchMedia("(display-mode: standalone)").matches;
  const pasos = [
    ["almacen", "El sitio donde se guardan tus datos", s?.almacen, <><ol className="pasos"><li>Entra en <A a="https://vercel.com/marketplace/upstash/upstash-kv">Upstash para Redis</A> y pulsa Install.</li><li>En Primary Region escribe Frankfurt. Si no sale, Dublin. Deja Read Regions vacío y elige el plan Free.</li><li>Cuando te pida conectar un proyecto (Connect Project), elige fittrack y deja lo demás como esté.</li><li>Haz también el paso 2 antes de seguir: así solo hay que reiniciar una vez.</li></ol></>],
    ["claude", "Claude", s?.claude, <><ol className="pasos"><li>En la <A a="https://platform.claude.com/spending/billing">consola de Claude</A> compra 5 $ de saldo y deja apagada la recarga automática (auto-reload). Así nunca puede cobrarte más de lo que metas.</li><li>Crea una llave en <A a="https://platform.claude.com/settings/keys">API keys</A>. Si pregunta dónde se ejecuta tu código, elige Somewhere else. En Expires, que no caduque o la fecha más lejana. Cópiala en ese momento: solo se enseña una vez.</li><li>En <A a={VERCEL + "/settings/environment-variables"}>Vercel</A> añade una variable de tipo Secret. En Key escribe ANTHROPIC_API_KEY, en Value pega la llave, deja lo demás como esté y guarda.</li><li>En <A a={VERCEL + "/deployments"}>Deployments</A>, busca el que ponga Production y Current, pulsa los tres puntos de esa misma fila y Redeploy. El botón Create Deployment de arriba es otra cosa. Si no lo encuentras, pídemelo en el chat del proyecto y lo hago yo. Tarda un minuto.</li></ol><p className="flojo">No pegues esa llave en ningún chat. El saldo caduca al año.</p></>],
    ["casa", "Tu casa", !!L.casa, <><p>Es lo que une tu móvil y tus teles. Hazlo en el navegador que vayas a usar siempre: mejor Chrome.</p>{L.casa ? <p className="bien">Este aparato ya está en tu casa.</p> : s?.casas ? <button type="button" className="pri" onClick={() => ponEn(true)}>Entrar en mi casa</button> : <button type="button" className="pri" disabled={!s?.almacen || crea} onClick={() => { ponCr(true); creaCasa().then(() => di("Casa creada"), (e) => di(FALLOS[e.codigo] || "No hay conexión. Prueba otra vez.")).then(() => ponCr(false)); }}>{crea ? "Creando…" : "Crear mi casa"}</button>}{!L.casa && s && !s.almacen && <p className="flojo">Antes hace falta el paso 1.</p>}{entra && <Entrar cerrar={() => ponEn(false)} />}</>],
    ["app", "La app en tu pantalla de inicio", app, <><p>Se abre sin barras del navegador, como una app más.</p>{instala ? <button type="button" className="pri" onClick={async () => { await instala.prompt(); instala = null; }}>Instalar</button> : <p>En el menú de Chrome, los tres puntos, pulsa "Añadir a pantalla de inicio". Luego ábrela desde ahí.</p>}</>],
    ["plan", "Tu plan de comida y entreno", !!val(R, "cfg/perfil"), <p>Abre el archivo del plan que te he dejado en el chat, copia todo el texto y pégalo en <a href="#ajustes-equipo-planes">Ajustes, Tu equipo, Planes</a>, "Pegar un plan". Luego pulsa "Ver qué cambia" y "Aplicar".</p>],
    ["avisos", "Avisos en el móvil", !!L.avisos, <Avisos R={R} />],
    ["google", "Google Calendar", !!val(R, "cfg/google") && !L.googleError, <Google R={R} />],
    ["copia", "Copia de seguridad diaria", !!copia, <Copias />],
    ["tele", "Tus teles", tele, <><Pantallas /><button type="button" className="enlace" onClick={() => { ponLocal({ teleVista: true }); ponT(true); }}>Ya están</button></>],
  ];
  const n = pasos.filter((p) => p[2]).length, sig = pasos.find((p) => !p[2])?.[0], ve = abierto ?? sig;
  return (
    <>
      <header className="cab plano"><h1><span className="pluma">Puesta en marcha</span></h1><a href="#hoy" className="redondo cierra" aria-label="Cerrar"><X size={20} /></a></header>
      <p className="flojo cuantos">{n === pasos.length ? "Está todo." : `${n} de ${pasos.length}. Puedes dejarlo a medias y seguir otro día.`}</p>
      {navigator.brave && <p className="ojo cuantos">Estás en Brave. Desde el paso 3 abre esta página en Chrome: aquí puede que no funcione hablarle a la app.</p>}
      <ol className="marcha">{pasos.map(([id, t, ok, x], i) => <li key={id} className={(ok ? "ok" : "") + (ve === id ? " ve" : "")}><button type="button" aria-expanded={ve === id} onClick={() => ponA(ve === id ? "" : id)}><i>{ok ? <Check size={18} strokeWidth={2.2} aria-label="Hecho" /> : i + 1}</i><b>{t}</b></button>{ve === id && <div>{x}</div>}</li>)}</ol>
      <button type="button" className="enlace otras" onClick={() => { ponLocal({ listo: true }); ir("hoy"); }}>{n === pasos.length ? "Ir a Hoy" : "No enseñarme esto más en Hoy"}</button>
    </>
  );
}
