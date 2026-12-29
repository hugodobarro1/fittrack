import { cual, D } from "../lib/dibujos.js";

export { cual };
export default function Dibujo({ de, size = 64, grueso = 2 }) {
  return <svg className="dibujo" viewBox="0 0 64 64" width={size} height={size} strokeWidth={grueso} aria-hidden="true"><path pathLength="1" d={D[de] || D.plato} /></svg>;
}
