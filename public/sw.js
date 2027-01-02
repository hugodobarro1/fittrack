// Abre sin conexión: página de la red con copia de respaldo; ficheros con hash, de la copia.
const C = "hoy-2";
// Al compilar, vite.config.js pone aquí los ficheros de esta versión: los que hacen falta para abrirla entera y todos los que existen.
const PIEZAS = [], TODOS = [];
// Un «no está» puede haberse quedado guardado en el móvil: se pregunta otra vez de verdad.
// Si se pide dos veces a la vez, se baja una.
const bajan = {}, baja = (q) => { const k = new URL(q.url || q, location.origin).href; return (bajan[k] ||= fetch(q).then((r) => (r.ok ? r : fetch(q, { cache: "reload" }))).finally(() => { delete bajan[k]; })).then((r) => r.clone()); };
// Primero los trozos y al final la página: la copia sin conexión nunca se queda a medias. Lo que ya estaba no se vuelve a bajar.
async function guarda() {
  const c = await caches.open(C), pon = async (u) => { if (u.startsWith("/assets/") && await c.match(u)) return; const r = await baja(u); if (!r.ok) throw new Error(u); await c.put(u, r); };
  const r = await fetch("/", { cache: "reload" }), h = await r.clone().text(), de = h.match(/\/assets\/index-[^"]+\.js/)?.[0];
  if (!r.ok || (PIEZAS.length && !PIEZAS.includes(de))) throw new Error("otra versión"); // se ha publicado mientras tanto: lo hará la siguiente
  await Promise.all(["/manifest.webmanifest", "/icono-192.png", ...PIEZAS].map(pon));
  await c.put("/", r);
}
// Se quedan los ficheros de esta versión y los de la anterior, por si sigue abierta. El resto se borra.
async function limpia() {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  const c = await caches.open(C), antes = await (await c.match("/ficheros"))?.json(), vale = new Set([...TODOS, ...(antes || [])]);
  if (!TODOS.length) return;
  if (antes) for (const q of await c.keys()) { const u = new URL(q.url).pathname; if (u.startsWith("/assets/") && !vale.has(u)) await c.delete(q); }
  await c.put("/ficheros", new Response(JSON.stringify(TODOS)));
}
self.addEventListener("install", (e) => { e.waitUntil(guarda()); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(limpia().catch(() => {}).then(() => self.clients.claim())));
// La primera visita baja cosas antes de que esto exista: la página dice cuáles y se guardan también.
self.addEventListener("message", (e) => { if (e.data?.guarda) e.waitUntil(caches.open(C).then((c) => Promise.all(e.data.guarda.map(async (u) => { if (TODOS.includes(u) && !(await c.match(u))) { const r = await baja(u); if (r.ok) await c.put(u, r); } }))).catch(() => {})); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate" && u.pathname !== "/") return; // solo la app: la copia sin conexión es la suya
  if (e.request.mode === "navigate") {
    // Si la red no contesta en 2,5 s, la copia. La copia la cambia solo `guarda`, junto con sus trozos. Si el servidor falla, también la copia.
    const pide = fetch(e.request), copia = () => caches.match("/"), red = pide.then(async (r) => (r.status >= 400 && (await copia())) || r);
    e.waitUntil(pide.catch(() => {}));
    e.respondWith(Promise.race([red, new Promise((s) => setTimeout(s, 2500)).then(copia).then((m) => m || red)]).catch(async () => (await copia()) || Response.error()));
  } else if (u.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((m) => m || baja(e.request).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, k)).catch(() => {})); } return r; })));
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
