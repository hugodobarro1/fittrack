// La cuenta atrás en tres planos, con los dibujos de cada nivel. Va aparte: solo se baja en los niveles que los tienen.
// Otro nivel: su carpeta `planos/N/` (dibujos y `capas.json`, con sus colores si cambian) y sus frases en `RETOS` (lib/entreno.js).
import { mide, monta, TOTAL } from "./cinematica.js";
export { TOTAL };
export const SALE = TOTAL - 200; // desde aquí el último plano se abre y se ve el entreno detrás
const URL = import.meta.glob("./planos/*/*.png", { eager: true, query: "?url", import: "default" }), CAPAS = import.meta.glob("./planos/*/capas.json", { eager: true, import: "default" });

// Se prepara al abrir Entreno y espera hecha: al pulsar Empezar solo falta ponerle las frases. Cada una vale para una vez.
let lista = null, adios;
export function prepara(n, w, h, quieta) {
  clearTimeout(adios); const k = [n, w, h, quieta].join();
  if (lista?.k === k) return lista.va;
  const m = mide(w, h, devicePixelRatio || 1), frases = [], mia = { k };
  mia.va = document.fonts.load('italic 900 40px "Barlow Condensed"').then(() => monta({ medida: m, frases, quieta, capas: CAPAS[`./planos/${n}/capas.json`], src: (d) => URL[`./planos/${n}/${d}.png`] })).then((paso) => ({ m, izq: (w - m.ancho) / 2, paso, di: (f) => frases.splice(0, 3, ...f) }));
  mia.va.catch(() => { if (lista === mia) lista = null; }); lista = mia; return mia.va;
}
export const suelta = (ms = 0) => { clearTimeout(adios); if (ms) adios = setTimeout(suelta, ms); else lista = null; };
