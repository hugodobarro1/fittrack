import { cual, D } from "../lib/dibujos.js";

export { cual };
const VAHO = { cuenco: 3, crema: 2, olla: 2 }; // cuántos de sus últimos trazos son vapor
// `vivo`: respira despacio y, si está caliente, humea
export default function Dibujo({ de, size = 64, grueso = 2, vivo }) {
  const d = D[de] || D.plato, t = d.split(/(?=M)/), n = vivo ? VAHO[de] || 0 : 0;
  return <svg className={"dibujo" + (vivo ? " respira" : "")} viewBox="0 0 64 64" width={size} height={size} strokeWidth={grueso} aria-hidden="true"><path pathLength="1" d={n ? t.slice(0, -n).join("") : d} />{n > 0 && t.slice(-n).map((x, i) => <path key={i} className="vaho" pathLength="1" d={x} style={{ "--i": i }} />)}</svg>;
}
