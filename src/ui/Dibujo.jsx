import { cual, D } from "../lib/dibujos.js";

export { cual };
const VAHO = { cuenco: 3, crema: 2, olla: 2 }; // cuántos de sus últimos trazos son vapor
const MUEVE = { bocata: [0, 3, 4, 5], taper: [0], tarro: [0], olla: [3, 4], pasta: [3, 4], remojo: [2], pizza: [2, 3, 4], ensalada: [2] }; // la pieza que se levanta: la tapa, el pan, el tenedor
// `vivo`: respira despacio, la línea tiembla como hecha a mano, algo se levanta y, si está caliente, humea
export default function Dibujo({ de, size = 64, grueso = 2, vivo }) {
  const d = D[de] || D.plato, t = d.split(/(?=M)/), n = vivo ? VAHO[de] || 0 : 0, m = vivo ? MUEVE[de] || [] : [], quietos = (n ? t.slice(0, -n) : t).filter((_, i) => !m.includes(i));
  return <svg className={"dibujo" + (vivo ? " respira" : "")} viewBox="0 0 64 64" width={size} height={size} strokeWidth={grueso} aria-hidden="true"><g className={vivo ? "pulso" : undefined}><path pathLength="1" d={quietos.join("")} />{m.length > 0 && <g className="pieza"><path pathLength="1" d={m.map((i) => t[i] || "").join("")} /></g>}</g>{n > 0 && t.slice(-n).map((x, i) => <path key={i} className="vaho" pathLength="1" d={x} style={{ "--i": i }} />)}</svg>;
}
