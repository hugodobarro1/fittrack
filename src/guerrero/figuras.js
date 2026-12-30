// Una hoja de dibujos por nivel (0 Novato … 4 Leyenda). Solo se baja y se guarda en memoria la del nivel de ahora.
// Para añadir un nivel: su hoja, sacada con el mismo empaquetador, y una línea aquí. El que falte se ve como el Guerrero.
// A una hoja le pueden faltar golpes o gestos (Novato no lleva espada): cuerpo.js hace los que haya.
import { carga } from "./cuerpo.js";

const HOJAS = {
  0: () => [import("./hoja-0.json"), import("./hoja-0.webp")],
  // Aprendiz: preparado, falta el sí de Hugo a sus movimientos y las hojas definitivas. Al quitar las barras, sale él.
  // 1: () => [import("./hoja-1.json"), import("./hoja-1.webp")],
  2: () => [import("./hoja.json"), import("./hoja.webp")],
  // Maestro: preparado, falta el sí de Hugo a sus movimientos.
  // 3: () => [import("./hoja-3.json"), import("./hoja-3.webp")],
};
export const figura = (n) => (HOJAS[n] ? n : 2);
export async function trae(f) { const [{ default: H }, { default: url }] = await Promise.all((HOJAS[f] || HOJAS[2])()); return { H, hojas: await carga(url) }; }

// Gestos sueltos de su día, cada uno en su hoja: solo se bajan cuando se acerca su hora. El nivel que no los tenga, no los hace.
const RATOS = {
  0: { boles: () => [import("./rato-0-boles.json"), import("./rato-0-boles.webp")], curl: () => [import("./rato-0-curl.json"), import("./rato-0-curl.webp")] },
};
export async function rato(f, k) { const r = RATOS[f]?.[k]; if (!r) return null; const [{ default: H }, { default: url }] = await Promise.all(r()); return { k, H, hojas: await carga(url) }; }
