import { useEffect, useRef, useState } from "react";
import "../tele/pinta.js"; // el mismo pintor que ejecutan las teles
import "../tele/tele.css";
import { escribe, useLocal, useR } from "../lib/store.js";
import { FIG } from "../ui/Figura.jsx";
import { datosTele, haceTele } from "../lib/tele.js";

// Cómo se ve la tele, desde el móvil. Las teles de verdad abren /tv.
export default function Tele() {
  const R = useR(), g = useLocal().google || [], caja = useRef(null), [pase, pon] = useState(0), [, tic] = useState(0);
  const T = window.PintaTele;
  T.dibujos("fig://");
  const datos = datosTele(R, new Date(), g), n = T.cuantos(datos), i = pase % n, vivo = datos.modo !== "pases";
  const html = T.html(datos, i), desde = useRef(0);
  useEffect(() => { desde.current = Date.now(); }, [html]);
  useEffect(() => {
    let k = 0;
    const t = setInterval(() => { if (T.late(caja.current, k++, desde.current) || k % 30 === 0) tic((x) => x + 1); }, 130);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (vivo) return; const t = setTimeout(() => pon(i + 1), 14000); return () => clearTimeout(t); }, [i, vivo]);
  const toca = (e) => { const b = e.target.closest("[data-hacer]"); if (!b) return !vivo && pon(i + 1); const c = haceTele(R, JSON.parse(b.dataset.hacer)); if (c) escribe(c); };
  return <div className="mira-tele"><div className="marco"><div className={datos.oscuro ? "tv osc" : "tv"} ref={caja} onClick={toca} dangerouslySetInnerHTML={{ __html: html.replace(/fig:\/\/([\w-]+)\.svg/g, (_, k) => FIG(k)) }} /></div><a className="pil" href="#ajustes">Volver al móvil</a></div>;
}
