// Apuntar este móvil a los avisos.
import { api } from "./sync.js";
import { estadoLocal, ponLocal } from "./store.js";

export const puede = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const bytes = (s) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });

export async function activa() {
  if (!puede()) throw fallo("sin-avisos");
  if ((await Notification.requestPermission()) !== "granted") throw fallo("avisos-bloqueados");
  const { casa } = estadoLocal(), { clave } = await api("avisos", { casa, que: "clave" }), sw = await navigator.serviceWorker.ready, k = bytes(clave);
  let s = await sw.pushManager.getSubscription();
  const suya = s && new Uint8Array(s.options.applicationServerKey || []);
  if (s && (suya.length !== k.length || suya.some((x, i) => x !== k[i]))) { await s.unsubscribe(); s = null; } // era de otra casa
  s ||= await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api("avisos", { casa, que: "apunta", sub: s.toJSON() });
  ponLocal({ avisos: Date.now() });
}
export async function desactiva() {
  const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (s) { await api("avisos", { casa: estadoLocal().casa, que: "quita", sub: s.toJSON() }).catch(() => {}); await s.unsubscribe(); }
  ponLocal({ avisos: null });
}
// El navegador puede cambiar la dirección por su cuenta: de vez en cuando se vuelve a apuntar.
export function repasa() { const { avisos, casa } = estadoLocal(); if (avisos && casa && puede() && Notification.permission === "granted" && Date.now() - avisos > 3 * 86400e3) activa().catch(() => {}); }
