// Claro u oscuro: se elige aparte para el móvil y para las teles. El entreno va siempre en negro.
import { val } from "./registros.js";
export const MOVIL = [["claro", "Claro"], ["oscuro", "Oscuro"], ["movil", "Como el móvil"]], TELES = [["claro", "Claro"], ["oscuro", "Oscuro"], ["noche", "Oscuro de noche"]];
export const aspecto = (R) => ({ movil: "claro", teles: "claro", ...val(R, "cfg/aspecto", {}) });
export const teleOscura = (R, d) => { const t = aspecto(R).teles, h = d.getHours(); return t === "oscuro" || (t === "noche" && (h >= 20 || h < 8)); };
