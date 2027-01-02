// Lee el código de barras de una foto o de la cámara: con el lector del propio navegador si lo tiene y, si no, con uno que se baja solo entonces.
import { codigo } from "./producto.js";

const FORMATOS = ["ean_13", "ean_8", "upc_a"];
let nativo; // null si este navegador no sabe
async function delNavegador() {
  if (nativo !== undefined) return nativo;
  try { const hay = await BarcodeDetector.getSupportedFormats(); nativo = hay.includes("ean_13") ? new BarcodeDetector({ formats: FORMATOS.filter((f) => hay.includes(f)) }) : null; } catch { nativo = null; }
  return nativo;
}
// Dibuja el centro de la imagen, sin pasar de `lado`, y de pie o tumbado: el lector propio solo ve los códigos con las barras verticales.
function lienzo(x, lado, tumbado, parte = 1) {
  const w = (x.videoWidth || x.width) * parte, h = (x.videoHeight || x.height) * parte, k = Math.min(1, lado / Math.max(w, h)), c = document.createElement("canvas"), W = Math.round(w * k), H = Math.round(h * k);
  c.width = tumbado ? H : W; c.height = tumbado ? W : H;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  if (tumbado) { g.translate(H, 0); g.rotate(Math.PI / 2); }
  g.drawImage(x, w * (1 / parte - 1) / 2, h * (1 / parte - 1) / 2, w, h, 0, 0, W, H);
  return c;
}
const propio = async (c, aFondo) => codigo((await import("./zxing.js")).lee(c.getContext("2d").getImageData(0, 0, c.width, c.height), aFondo));

let vez = 0;
export async function leeVideo(v) {
  if (!v.videoWidth) return null;
  const n = await delNavegador();
  if (n) try { return (await n.detect(v)).map((x) => codigo(x.rawValue)).find(Boolean) || null; } catch { nativo = null; }
  return propio(lienzo(v, 960, ++vez % 3 === 0, 0.8), true);
}
export async function leeFoto(f) {
  const i = await createImageBitmap(f);
  try {
    const n = await delNavegador();
    if (n) try { const x = (await n.detect(lienzo(i, 1600))).map((x) => codigo(x.rawValue)).find(Boolean); if (x) return x; } catch { nativo = null; }
    for (const parte of [1, 0.55]) for (const lado of [1600, 900]) for (const t of [false, true]) { const x = await propio(lienzo(i, lado, t, parte), true); if (x) return x; }
    return null;
  } finally { i.close(); }
}
