import { useEffect, useState } from "react";
import { CalendarDays, Dumbbell, Plus, ShoppingBasket, Sun, Utensils } from "lucide-react";
import { estado, seGuarda, siembra, useR } from "./lib/store.js";
import { compra, menuQueFalta } from "./lib/motor.js";
import { val } from "./lib/registros.js";
import { iso } from "./lib/fecha.js";
import { ir, Mensaje, useAhora } from "./ui/comun.jsx";
import { Apuntar, Cocinar } from "./ui/hojas.jsx";
import MiPlato from "./ui/MiPlato.jsx";
import { fase } from "./ui/Cielo.jsx";
import Hoy from "./pantallas/Hoy.jsx";
import Agenda from "./pantallas/Agenda.jsx";
import Comida from "./pantallas/Comida.jsx";
import Compra from "./pantallas/Compra.jsx";
import Entreno from "./pantallas/Entreno.jsx";
import Ajustes, { PlanNuevo, UnirPantalla } from "./pantallas/Ajustes.jsx";
import Tele from "./pantallas/Tele.jsx";

const TABS = [["hoy", "Hoy", Sun], ["agenda", "Agenda", CalendarDays], ["comida", "Comida", Utensils], ["compra", "Compra", ShoppingBasket], ["entreno", "Entreno", Dumbbell]];
const lee = () => location.hash.slice(1) || "hoy";

export default function App() {
  const R = useR(), d = useAhora(), hoy = iso(d);
  const [ruta, pon] = useState(lee), [apunta, ponA] = useState(null), [cocina, ponC] = useState(null), [mide, ponM] = useState(null);
  useEffect(() => {
    const f = () => { pon(lee()); scrollTo(0, 0); };
    addEventListener("hashchange", f);
    const t = new URLSearchParams(location.search).get("texto"); // compartir desde otra app de Android
    if (t) { ponA(t); history.replaceState(null, "", location.pathname + location.hash); }
    if (lee() === "apuntar") { ponA(""); ir("hoy"); }
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => { siembra(menuQueFalta(estado(), hoy, 3)); }, [hoy, R]);
  useEffect(() => { document.documentElement.dataset.fase = fase(d); }, [d]);

  if (ruta.startsWith("tele")) return <Tele modo={ruta.split("-")[1]} d={d} />;
  const p = { R, d, hoy, cocina: (rid, n) => ponC({ rid, n }), mide: ponM, apunta: (t = "") => ponA(t) };
  const faltan = compra(R, hoy).length;
  return (
    <div className="movil">
      <main>
        {ruta === "agenda" ? <Agenda {...p} apuntaDia={(f) => ponA({ fecha: f })} /> : ruta === "comida" ? <Comida {...p} /> : ruta === "compra" ? <Compra {...p} /> : ruta === "entreno" ? <Entreno {...p} /> : ruta === "ajustes" ? <Ajustes {...p} /> : <Hoy {...p} />}
      </main>
      {!seGuarda() && <p className="nota alerta">Este navegador no deja guardar datos. Lo que apuntes se perderá al cerrar.</p>}
      {!(ruta === "entreno" && (val(R, "vivo") || val(R, "corriendo"))) && ruta !== "ajustes" && <button type="button" className="fab" aria-label="Apuntar algo" onClick={() => ponA("")}><Plus size={28} strokeWidth={2.4} /></button>}
      <nav aria-label="Secciones">{TABS.map(([id, n, I]) => {
        const on = ruta === id || (id === "hoy" && !TABS.some((t) => t[0] === ruta) && ruta !== "ajustes");
        return <a key={id} href={"#" + id} aria-current={on ? "page" : undefined}><span><I size={22} strokeWidth={on ? 2.5 : 2} aria-hidden="true" />{id === "compra" && faltan > 0 && <i>{faltan}</i>}{id === "entreno" && (val(R, "vivo") || val(R, "corriendo")) && <i className="punto" />}</span>{n}</a>;
      })}</nav>
      {apunta !== null && <Apuntar texto={typeof apunta === "string" ? apunta : ""} fecha={apunta.fecha} cerrar={() => ponA(null)} />}
      {cocina && <Cocinar rid={cocina.rid} inicial={cocina.n} cerrar={() => ponC(null)} mide={(x) => { ponC(null); ponM(x); }} />}
      {mide !== null && <MiPlato id={mide} cerrar={() => ponM(null)} />}
      {ruta.startsWith("unir-") && <UnirPantalla codigo={ruta.slice(5)} />}
      {ruta.startsWith("plan-") && <PlanNuevo codigo={ruta.slice(5)} />}
      <Mensaje />
    </div>
  );
}
