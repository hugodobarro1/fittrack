import { cual } from "../lib/figuras.js";
import Dibujo from "./Dibujo.jsx";

const F = import.meta.glob("../figuras/*.svg", { eager: true, query: "?url", import: "default" });
export const FIG = (k) => F[`../figuras/${k}.svg`];
// El gesto en dos posturas dibujadas a tinta. `viva`: pasa de una a otra; si no, la del esfuerzo.
export default function Figura({ n, viva, size }) {
  const k = cual(n), s = { width: size, height: size };
  if (!k) return <span className="figura sin" style={s}><Dibujo de={n === "Trote" || n === "Andar" ? "zapatilla" : "mancuerna"} grueso={1.2} size="100%" /></span>;
  return <span className={"figura" + (viva ? " viva" : "")} style={s} role="img" aria-label={`Cómo se hace: ${n}`}>{viva && <img src={FIG(k + "-0")} alt="" />}<img src={FIG(k + "-1")} alt="" /></span>;
}
