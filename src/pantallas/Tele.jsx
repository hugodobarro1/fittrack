import { useEffect, useRef } from "react";
import "../tele/pinta.js"; // el mismo pintor que ejecutan las teles
import css from "../tele/tele.css?raw";
import { escribe, useLocal, useR } from "../lib/store.js";
import { conMas, FIG } from "../ui/Figura.jsx";
import { datosTele, haceTele } from "../lib/tele.js";

// Cómo se ve la tele, desde el móvil. Las teles de verdad abren /tv.
export default function Tele() {
  const R = useR(), g = useLocal().google || [], casa = useRef(null), caja = useRef(null), vista = useRef(null), va = useRef({ R, g });
  va.current = { R, g };
  const da = () => vista.current?.recibe(datosTele(va.current.R, new Date(), va.current.g));
  useEffect(() => {
    const T = window.PintaTele, h1 = casa.current, som = h1.shadowRoot || h1.attachShadow({ mode: "open" }), c = document.createElement("div"); som.innerHTML = `<style>${css}</style>`; c.className = "tv"; som.append(c); caja.current = c; T.dibujos("fig://"); { const ya = location.hash === "#tele-calma"; T.calma(ya ? 20000 : 60000, ya); };
    vista.current = T.monta(c, (h) => { const x = h && haceTele(va.current.R, h); if (x) escribe(x); else da(); });
    const cambia = (otra) => c.querySelectorAll('img[src^="fig://"]').forEach((i) => { const u = FIG(i.getAttribute("src").slice(6, -4)); if (u) i.src = u; else if (!otra) conMas().then((ok) => ok && cambia(true)); }), o = new MutationObserver(() => cambia()); o.observe(c, { childList: true, subtree: true });
    da(); const t = setInterval(da, 5000), k = (e) => vista.current.tecla(e.keyCode) && e.preventDefault(); addEventListener("keydown", k);
    return () => { clearInterval(t); o.disconnect(); removeEventListener("keydown", k); vista.current.para(); vista.current = null; };
  }, []);
  useEffect(da, [R, g]);
  // Fuera de los botones, tocar un lado u otro pasa de pantalla. En vertical la tele va tumbada: su ancho es el alto del móvil.
  const toca = (e) => { if (e.nativeEvent.composedPath().some((x) => x.tagName === "BUTTON")) return; if (vista.current.viva()) return; const r = caja.current.getBoundingClientRect(); const x = innerHeight > innerWidth ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; vista.current.a(vista.current.pase() + (x < 1 / 3 ? -1 : 1)); };
  return <div className="mira-tele"><div className="marco"><div onClick={toca} ref={casa} /></div><a className="pil" href="#ajustes">Volver al móvil</a></div>;
}
