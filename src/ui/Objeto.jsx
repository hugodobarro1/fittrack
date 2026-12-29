import { claveFoto, dibujoDe } from "../lib/objetos.js";
import { val } from "../lib/registros.js";
import { escribe } from "../lib/store.js";

// Un producto: tu foto si la has hecho; si no, su dibujo.
export default function Objeto({ R, x, size = 48 }) {
  const f = val(R, claveFoto(x));
  if (f) return <img className="objeto foto" src={f.d} width={size} height={size} alt="" />;
  return <svg className="objeto" viewBox="6 6 60 60" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: dibujoDe(x) }} />;
}

// Reduce una foto. `lado` corto y calidad baja para guardarla con tus datos; más grande para que Claude la lea.
export async function reduce(archivo, lado = 240, tope = 16000, cuadrada = true) {
  const b = await createImageBitmap(archivo), c = document.createElement("canvas"), m = Math.min(b.width, b.height), k = Math.min(1, lado / (cuadrada ? m : Math.max(b.width, b.height)));
  c.width = Math.round((cuadrada ? m : b.width) * k); c.height = Math.round((cuadrada ? m : b.height) * k);
  const w = c.width / k, h = c.height / k;
  c.getContext("2d").drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, 0, 0, c.width, c.height);
  for (let q = 0.82; ; q -= 0.12) { const d = c.toDataURL("image/jpeg", q); if (d.length < tope || q < 0.3) return d; }
}
export async function guardaFoto(x, archivo) { return escribe({ [claveFoto(x)]: { d: await reduce(archivo) } }); }
