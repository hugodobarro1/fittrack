import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Red from "./ui/Red.jsx";
import { Dumbbell, Plus, ShoppingBasket, Sun, Utensils } from "lucide-react";
import { estado, seGuarda, siembra, useR } from "./lib/store.js";
import { compra, menuQueFalta } from "./lib/motor.js";
import { aspecto } from "./lib/aspecto.js";
import { val } from "./lib/registros.js";
import { iso } from "./lib/fecha.js";
import { enSuSitio, fluido, ir, Mensaje, useAhora } from "./ui/comun.jsx";
import { Apuntar, Cocinar } from "./ui/hojas.jsx";
import { dibuja, vida } from "./ui/vida.js";
import MiPlato from "./ui/MiPlato.jsx";
import Hoy from "./pantallas/Hoy.jsx";
import SinEnviar from "./ui/SinEnviar.jsx";
import Guerrero from "./guerrero/Guerrero.jsx";
import { de, esta, lee, lista, pieza, traeTodo } from "./piezas.js";

const TABS = [["hoy", "Hoy", Sun], ["comida", "Comida", Utensils], ["compra", "Compra", ShoppingBasket], ["entreno", "Entreno", Dumbbell]];
const pagina = (r) => r.split("-").slice(0, r.startsWith("ajustes") ? 2 : 1).join("-");

export default function App() {
  const R = useR(), d = useAhora(), hoy = iso(d);
  const [ruta, pon] = useState(lee), [apunta, ponA] = useState(null), [cocina, ponC] = useState(null), [mide, ponM] = useState(null), [, yaEsta] = useState(false);
  useEffect(() => {
    // Cada pantalla entra por el lado en el que está en el menú. Al entreno se entra, y se sale, de un brochazo.
    let era = lee(), vez = 0; const sitio = (r) => { const i = TABS.findIndex((t) => t[0] === pagina(r)); return i >= 0 ? i : r.startsWith("ajustes-") ? 0.6 : r === "memoria" ? 0.7 : 0.5; };
    const f = () => { if (lee() === "apuntar") { ponA(""); return enSuSitio("hoy"); } // el acceso directo, con la app ya abierta
      const a = lee(), yo = ++vez, entra = () => { if (yo !== vez) return; const antes = era; era = a; fluido(() => { pon(a); scrollTo(0, 0); }, pagina(a) === pagina(antes) ? "pestana" : (a === "entreno") !== (antes === "entreno") ? "brocha" : "pagina", sitio(a) < sitio(antes) ? "izquierda" : "derecha"); }; esta(pieza(a)) ? entra() : lista(a).then(entra); };
    addEventListener("hashchange", f);
    const t = new URLSearchParams(location.search).get("texto"); // compartir desde otra app de Android
    if (t) { ponA(t); history.replaceState(null, "", location.pathname + location.hash); }
    if (lee() === "apuntar") { ponA(""); ir("hoy"); }
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => { traeTodo().then(() => yaEsta(true)); }, []);
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") import("./lib/charla.js").then((m) => m.ordenaMemoria(), () => {}); }, t = setTimeout(f, 4000), c = setInterval(f, 5 * 60e3); document.addEventListener("visibilitychange", f); return () => { clearTimeout(t); clearInterval(c); document.removeEventListener("visibilitychange", f); }; }, []);
  useEffect(() => { siembra(menuQueFalta(estado(), hoy, 3)); }, [hoy, R]);
  // La app se queda abierta de un día para otro: las pantallas que guardan un día elegido vuelven a hoy, o se apuntaría en ayer. Con una hoja abierta se espera a que acabes.
  const [dia, ponDia] = useState(hoy);
  useEffect(() => { if (dia !== hoy && !document.documentElement.classList.contains("quieto")) ponDia(hoy); }, [d]);

  const pelea = ruta === "entreno", hoja = useRef(null), habia = useRef("");
  // Al cambiar de pestaña, el título y el icono del menú ya estaban: no se pintan otra vez
  useLayoutEffect(() => { const misma = habia.current === pagina(ruta); habia.current = pagina(ruta); if (!misma) dibuja(document.querySelector("nav a[aria-current] svg")); return pelea ? undefined : vida(hoja.current, misma ? 100 : 30, false, misma ? ",.cab,.subs" : ""); }, [ruta]);
  const como = aspecto(R).movil;
  useLayoutEffect(() => {
    const q = matchMedia("(prefers-color-scheme:dark)"), H = document.documentElement;
    const f = () => { const o = como === "oscuro" || (como === "movil" && q.matches); H.classList.toggle("pelea", pelea); H.classList.toggle("oscuro", o); document.querySelector("meta[name=theme-color]")?.setAttribute("content", pelea || o ? "#0b0b0b" : "#ffffff"); };
    try { localStorage.setItem("aspecto", como); } catch {}
    f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f);
  }, [pelea, como]);
  // Lo de la ruta ya está traído antes de llegar aquí (piezas.js). Si de verdad falta, Red lo cuenta.
  const Agenda = de("agenda"), Semana = de("repaso"), Comida = de("comida"), Compra = de("compra"), Entreno = de("entreno"), Empezar = de("empezar"), Memoria = de("memoria"), Ajustes = de("ajustes"), Charla = de("charla"), Tele = de("tele");
  const PlanNuevo = de("ajustes", "PlanNuevo"), AutorizaClaude = de("claude", "AutorizaClaude"), TraerCuenta = de("mercadona"), Cerca = de("unir", "Cerca"), UnirPantalla = de("unir", "UnirPantalla"), Acceso = de("unir", "Acceso"), Entra = de("unir", "Entra");
  if (ruta.startsWith("tele")) return <Tele />;
  const p = { R, d, hoy, ruta, cocina: (rid, n) => ponC({ rid, n }), mide: ponM, apunta: (t = "") => ponA(t) };
  const faltan = compra(R, hoy).length;
  const charla = ruta === "charla" || ruta.startsWith("charla-"), enVivo = ruta === "entreno" && (val(R, "vivo") || val(R, "corriendo"));
  if (charla) return <div className="movil envivo"><main><Charla R={R} hoy={hoy} ruta={ruta} /></main><Red ruta={ruta} calla><Guerrero R={R} hoy={hoy} donde="charla" /></Red><Mensaje /></div>;
  return (
    <div className={"movil" + (enVivo ? " envivo" : "")}>
      <main ref={hoja}>
        {!enVivo && <SinEnviar d={d} />}
        <Red ruta={ruta}>{ruta === "agenda" ? <Agenda key={dia} {...p} apuntaDia={(f) => ponA({ fecha: f })} /> : pagina(ruta) === "comida" ? <Comida key={dia} {...p} /> : ruta === "repaso" ? <Semana key={dia} {...p} /> : ruta === "compra" ? <Compra {...p} /> : ruta === "entreno" ? <Entreno {...p} /> : ruta === "empezar" ? <Empezar {...p} /> : ruta === "memoria" ? <Memoria {...p} /> : ruta.startsWith("ajustes") ? <Ajustes {...p} /> : <Hoy {...p} />}</Red>
      </main>
      {!seGuarda() && <p className="nota alerta">Este navegador no deja guardar datos. Lo que apuntes se perderá al cerrar.</p>}
      {!enVivo && <nav aria-label="Secciones">{TABS.map(([id, n, I], i) => {
        const on = pagina(ruta) === id || (id === "hoy" && !TABS.some((t) => t[0] === pagina(ruta)));
        return [i === 2 && <button type="button" key="mas" className="mas" aria-label="Apuntar algo" onClick={() => ponA("")}><Plus size={24} strokeWidth={1.8} /></button>,
          <a key={id} href={"#" + id} aria-current={on ? "page" : undefined}><span><I size={22} strokeWidth={1.7} aria-hidden="true" />{id === "compra" && faltan > 0 && <i>{faltan}</i>}{id === "entreno" && (val(R, "vivo") || val(R, "corriendo")) && <i className="punto" />}</span>{n}</a>];
      })}</nav>}
      <Red ruta={ruta}>
      {apunta !== null && <Apuntar texto={typeof apunta === "string" ? apunta : ""} fecha={apunta.fecha} cerrar={() => ponA(null)} />}
      {cocina && <Cocinar rid={cocina.rid} inicial={cocina.n} cerrar={() => ponC(null)} mide={(x) => { ponC(null); ponM(x); }} />}
      {mide !== null && <MiPlato id={mide} cerrar={() => ponM(null)} />}
      {ruta.startsWith("unir-") && <UnirPantalla codigo={ruta.slice(5)} />}
      {/^claude-\d{6}$/.test(ruta) && <AutorizaClaude key={ruta} codigo={ruta.slice(7)} />}
      {/^mercadona(-[1-3e])?$/.test(ruta) && <TraerCuenta key={ruta} paso={ruta.slice(10)} />}
      {ruta.startsWith("acceso-") && <Acceso llave={ruta.slice(7)} />}
      {ruta.startsWith("entra-") && <Entra pase={ruta.slice(6)} />}
      {esta("unir") && <Cerca ruta={ruta} />}
      {ruta.startsWith("plan-") && <PlanNuevo codigo={ruta.slice(5)} />}
      {ruta.startsWith("propuesta-") && <PlanNuevo id={ruta.slice(10)} />}
      </Red>
      <Red ruta={ruta} calla><Guerrero R={R} hoy={hoy} donde={enVivo ? "vivo" : ""} solo={ruta === "hoy" && apunta === null && !cocina && mide === null} /></Red>
      <Mensaje />
    </div>
  );
}
