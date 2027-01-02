// Abre sin conexión: página de la red con copia de respaldo; ficheros con hash, de la copia.
const C = "hoy-2";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icono-192.png"]))); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate" && u.pathname !== "/") return; // solo la app: la copia sin conexión es la suya
  if (e.request.mode === "navigate") {
    // Si la red no contesta en 2,5 s, la copia. La de la red, cuando llegue, queda guardada para la próxima vez.
    const red = fetch(e.request).then(async (r) => { if (r.ok) { const k = r.clone(); await caches.open(C).then((c) => c.put("/", k)).catch(() => {}); } return r; }), copia = () => caches.match("/");
    e.waitUntil(red.catch(() => {}));
    e.respondWith(Promise.race([red, new Promise((s) => setTimeout(s, 2500)).then(copia).then((m) => m || red)]).catch(async () => (await copia()) || Response.error()));
  } else if (u.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; })));
  }
});
// Un aviso: se enseña con sus botones. Al tocarlo se abre la app en su sitio; con un botón se contesta sin abrirla.
const aviso = (titulo, o) => self.registration.showNotification(titulo, { icon: "/icono-192.png", badge: "/insignia.png", lang: "es", ...o });
const botones = (l) => (l || []).map(([action, title]) => ({ action, title }));
self.addEventListener("push", (e) => {
  let a = {}; try { a = e.data.json(); } catch { /* sin datos */ }
  e.waitUntil(aviso(a.titulo || "Hoy", { body: a.texto || "", tag: a.k || "hoy", renotify: true, data: { ir: a.ir || "hoy", vale: a.vale, titulo: a.titulo, botones: a.botones }, actions: botones(a.botones) }));
});
async function contesta(que, tag, d) {
  try {
    const r = await fetch("/api/avisos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ vale: d.vale, que }) }), x = await r.json();
    if (r.status === 404) return aviso("Ese aviso ya ha caducado", { body: "Tócalo y lo marcas en la app.", tag, silent: true, data: { ir: d.ir } });
    if (!r.ok) throw 0;
    // Confirma sin hacer ruido y se quita solo.
    await aviso(x.dicho, { body: x.deshacer ? "Si ha sido sin querer, deshazlo." : "", tag, silent: true, data: d, actions: x.deshacer ? botones([["deshaz", "Deshacer"]]) : [] });
    await new Promise((s) => setTimeout(s, x.deshacer ? 7000 : 3500));
    for (const n of await self.registration.getNotifications({ tag })) if (n.title === x.dicho) n.close();
  } catch { await aviso("No se ha guardado", { body: `${d.titulo}. Prueba otra vez cuando tengas conexión.`, tag, silent: true, data: d, actions: botones(d.botones) }); }
}
self.addEventListener("notificationclick", (e) => {
  const d = e.notification.data || {}, tag = e.notification.tag;
  e.notification.close();
  if (e.action && d.vale) return e.waitUntil(contesta(e.action, tag, d));
  const u = "/#" + d.ir;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (l) => { const c = l.find((x) => !new URL(x.url).pathname.startsWith("/tv")); if (!c) return self.clients.openWindow(u); await c.focus(); return c.postMessage({ ir: d.ir }); }));
});
