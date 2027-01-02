// La página de la extensión (extension.html). La propia extensión se anuncia en <html data-hoy-extension>.
import { FICHA } from "./lib/extension.js";
const $ = (id) => document.getElementById(id);
const mira = () => {
  const ya = !!document.documentElement.dataset.hoyExtension;
  $("ya").hidden = !ya; $("falta").hidden = ya || !FICHA; $("pronto").hidden = ya || !!FICHA;
};
if (FICHA) $("instala").href = FICHA;
mira();
// Recién instalada, no actúa en las páginas que ya estaban abiertas: al volver a esta, se recarga.
document.addEventListener("visibilitychange", () => { if (!document.hidden && !document.documentElement.dataset.hoyExtension) location.reload(); });
