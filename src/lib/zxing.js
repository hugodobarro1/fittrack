// Solo lo que lee códigos de barras de productos: el resto de la biblioteca pesa mucho. Se carga aparte, al hacer falta.
import BinaryBitmap from "@zxing/library/esm/core/BinaryBitmap.js";
import DecodeHintType from "@zxing/library/esm/core/DecodeHintType.js";
import GlobalHistogramBinarizer from "@zxing/library/esm/core/common/GlobalHistogramBinarizer.js";
import EAN13Reader from "@zxing/library/esm/core/oned/EAN13Reader.js";
import EAN8Reader from "@zxing/library/esm/core/oned/EAN8Reader.js";
import RGBLuminanceSource from "@zxing/library/esm/core/RGBLuminanceSource.js";

// Un UPC-A es un EAN-13 que empieza por cero, así que bastan dos.
const lectores = [new EAN13Reader(), new EAN8Reader()];
export function lee({ data, width, height }, aFondo) {
  const gris = new Uint8ClampedArray(width * height), H = new Map(aFondo ? [[DecodeHintType.TRY_HARDER, true]] : []);
  for (let i = 0; i < gris.length; i++) gris[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
  for (const l of lectores) try { return l.decode(new BinaryBitmap(new GlobalHistogramBinarizer(new RGBLuminanceSource(gris, width, height))), H).getText(); } catch { /* no hay código en esta imagen */ }
  return null;
}
