// Los dibujos de la cuenta atrás en tres planos. Va aparte: solo se baja en el nivel que los tiene.
import { mide, monta, TOTAL } from "./cinematica.js";
export { TOTAL };
export const SALE = TOTAL - 200; // desde aquí el último plano se abre y se ve el entreno detrás
const URL = import.meta.glob("./planos/*.png", { eager: true, query: "?url", import: "default" });

// Los deja guardados en el móvil, para que al empezar estén ya aquí, también sin conexión
export const guarda = () => Object.values(URL).forEach((u) => { new Image().src = u; });
export async function prepara(w, h, frases, quieta) {
  const m = mide(w, h, devicePixelRatio || 1);
  await document.fonts.load('italic 900 40px "Barlow Condensed"');
  return { m, izq: (w - m.ancho) / 2, paso: await monta({ medida: m, frases, quieta, src: (n) => URL[`./planos/${n}.png`] }) };
}
