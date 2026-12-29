// Claro u oscuro: se elige aparte para el móvil y para las teles. El entreno va siempre en negro.
// Las teles, en negro si no se dice otra cosa: son OLED. Un «claro» sin `elegida` es de cuando venía puesto así, no una elección.
import { val } from "./registros.js";
export const MOVIL = [["claro", "Claro"], ["oscuro", "Oscuro"], ["movil", "Como el móvil"]], TELES = [["oscuro", "Oscuro"], ["claro", "Claro"], ["noche", "Oscuro de noche"]];
export const aspecto = (R) => { const a = { movil: "claro", teles: "oscuro", ...val(R, "cfg/aspecto", {}) }; return a.teles === "claro" && !a.elegida ? { ...a, teles: "oscuro" } : a; };
export const teleOscura = (R, d) => { const t = aspecto(R).teles, h = d.getHours(); return t === "oscuro" || (t === "noche" && (h >= 20 || h < 8)); };
