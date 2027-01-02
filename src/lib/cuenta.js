// Hablar con tu cuenta de Claude en vez de con la clave: la app abre Claude con tu mensaje ya escrito y él entra aquí por el conector.
// Entrar con esa cuenta dentro de la app no se puede: Anthropic solo deja usar el plan en sus propias aplicaciones.
// code.claude.com/docs/en/legal-and-compliance, 29 dic 2026.
import { val } from "./registros.js";

export const conCuenta = (R) => !!val(R, "cfg/claude", {}).cuenta;

const QUIEN = { nutricion: ["mi nutricionista", "nutricion"], entreno: ["mi entrenador", "entreno"], taller: ["quien cuida de la app", "app"], plan: ["mi nutricionista y mi entrenador", "dia"], dia: ["quien lleva mi día a día", "dia"] };
export function mensajeCuenta(t, { con = "dia", modo, pregunta } = {}) {
  const [quien, papel] = QUIEN[con] || QUIEN.dia;
  const extra = modo === "semana" ? " Mira también el informe de las últimas semanas." : modo === "noche" ? ` Contesto a la pregunta de la noche${pregunta ? `: «${pregunta.slice(0, 300).replace(/[\ud800-\udbff]$/, "")}»` : ""}. Guárdalo en el diario de ese día.` : "";
  return `${t.trim() || "Mira la foto."}\n\n(Te escribo desde mi app Hoy. Contéstame como ${quien}. Antes, usa el conector Hoy: lee situacion con papel ${papel} y apunta ahí lo que te cuente.${extra})`;
}
// Un enlace muy largo puede llegar cortado: entonces Claude se abre vacío y el texto, que va copiado, se pega.
const LARGO = 6000;
export function enlaceCuenta(texto) {
  const u = "https://claude.ai/new?q=" + encodeURIComponent(texto);
  return u.length > LARGO ? { url: "https://claude.ai/new", entero: false } : { url: u, entero: true };
}
