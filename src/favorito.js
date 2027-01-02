// La página donde se crea el favorito (favorito.html). Se abre en el navegador, no dentro de la app.
import { MARCADOR } from "./lib/traer.js";
const b = document.getElementById("copia");
b.onclick = async () => {
  try { await navigator.clipboard.writeText(MARCADOR); b.textContent = "Copiado. Ahora el paso 2"; } catch { b.textContent = "No se ha copiado. Toca otra vez"; }
};
