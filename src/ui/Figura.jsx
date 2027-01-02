import { useEffect, useState } from "react";
import { cual } from "../lib/figuras.js";
import { carga, delCatalogo } from "../lib/catalogo.js";
import Dibujo from "./Dibujo.jsx";

const F = import.meta.glob("../figuras/*.svg", { eager: true, query: "?url", import: "default" });
// Los dibujos de la biblioteca grande van aparte: se pide la lista la primera vez que hace falta uno, y cada dibujo al verlo.
let mas = null, pide = null;
export const FIG = (k) => F[`../figuras/${k}.svg`] || mas?.[`../figuras/${k}.svg`];
export const conMas = () => (pide ||= Promise.all([carga(), import("./figurasMas.js")]).then(([, m]) => { mas = m.default; return true; }, () => { pide = null; return false; }));
// true cuando la biblioteca grande ya está; null si no se ha podido traer
export function useCatalogo(hace = true) {
  const [ok, pon] = useState(!!mas);
  useEffect(() => { let va = true; if (hace && !ok) conMas().then((x) => va && pon(x || null)); return () => { va = false; }; }, [hace]);
  return ok;
}
// El gesto en dos posturas dibujadas a tinta. `viva`: pasa de una a otra; si no, la del esfuerzo.
export default function Figura({ n, viva, size }) {
  const suelto = n === "Trote" || n === "Andar", propio = cual(n); useCatalogo(!propio && !suelto);
  const x = !propio && delCatalogo(n), k = propio || (x?.f && FIG(`mas/${x.f}-1`) ? "mas/" + x.f : null), s = { width: size, height: size };
  if (!k) return <span className="figura sin" style={s}>{x && !x.eq.some((q) => q === "mancuernas" || q === "barra") ? <i className="letra">{x.muscle}</i> : <Dibujo de={suelto ? "zapatilla" : "mancuerna"} grueso={1.2} size="100%" />}</span>;
  return <span className={"figura" + (viva ? " viva" : "")} style={s} role="img" aria-label={`Cómo se hace: ${n}`}>{viva && <img src={FIG(k + "-0")} alt="" loading="lazy" />}<img src={FIG(k + "-1")} alt="" loading="lazy" /></span>;
}
