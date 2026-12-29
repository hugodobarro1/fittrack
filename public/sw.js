// Abre sin conexión: página de la red con copia de respaldo; ficheros con hash, de la copia.
const C = "hoy-2";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icono-192.png"]))); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put("/", k)); } return r; }).catch(() => caches.match("/")));
  } else if (u.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; })));
  }
});
// Un aviso: se enseña, y al tocarlo se abre la app en su sitio.
self.addEventListener("push", (e) => {
  let a = {}; try { a = e.data.json(); } catch { /* sin datos */ }
  e.waitUntil(self.registration.showNotification(a.titulo || "Hoy", { body: a.texto || "", icon: "/icono-192.png", badge: "/insignia.png", tag: a.k || "hoy", data: { ir: a.ir || "hoy" }, lang: "es" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const u = "/#" + e.notification.data.ir;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (l) => { const c = l.find((x) => !new URL(x.url).pathname.startsWith("/tv")); if (!c) return self.clients.openWindow(u); await c.focus(); return c.postMessage({ ir: e.notification.data.ir }); }));
});
