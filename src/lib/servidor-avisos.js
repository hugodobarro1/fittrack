// Notificaciones en el móvil. Las claves se crean solas la primera vez y viven en el almacén; cada móvil se apunta con su dirección.
import * as webPush from "web-push";
import { huellaDe, leeCasa } from "./servidor-casa.js";
import { eventosDe } from "./servidor-google.js";
import { tocan } from "./recordatorios.js";
import { iso } from "./fecha.js";
import { createHash } from "node:crypto";

const wp = webPush.default?.sendNotification ? webPush.default : webPush;
export async function claves(redis) {
  const a = await redis.get("vapid");
  if (a) return JSON.parse(a);
  await redis.set("vapid", JSON.stringify(wp.generateVAPIDKeys()), { nx: true });
  return JSON.parse(await redis.get("vapid"));
}
// Solo servicios de notificaciones conocidos: el servidor no llama a cualquier dirección que le manden.
const SERVICIO = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)\//;
export const subValida = (s) => typeof s?.endpoint === "string" && s.endpoint.length < 1000 && SERVICIO.test(s.endpoint) && typeof s.keys?.p256dh === "string" && typeof s.keys?.auth === "string";
const idSub = (s) => createHash("sha256").update(s.endpoint).digest("hex").slice(0, 24);
export async function apunta(redis, casa, s) {
  const k = "subs:" + huellaDe(casa);
  if ((await redis.hlen(k)) >= 6 && !(await redis.hexists(k, idSub(s)))) { const [v] = await redis.hkeys(k); await redis.hdel(k, v); }
  await redis.hset(k, { [idSub(s)]: JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }) });
  await redis.sadd("casas-avisos", huellaDe(casa));
}
export const quita = (redis, casa, s) => redis.hdel("subs:" + huellaDe(casa), idSub(s));

export async function manda(redis, casa, aviso, envia = wp.sendNotification.bind(wp)) {
  const k = "subs:" + huellaDe(casa), v = await claves(redis), x = (await redis.hgetall(k)) || {}, subs = Array.isArray(x) ? x.flatMap((y, i) => (i % 2 ? [[x[i - 1], y]] : [])) : Object.entries(x);
  let bien = 0;
  await Promise.all(subs.map(async ([id, s]) => {
    try { await envia(typeof s === "string" ? JSON.parse(s) : s, JSON.stringify(aviso), { TTL: 3600, urgency: "high", vapidDetails: { subject: "https://github.com/hugodobarro1/fittrack", publicKey: v.publicKey, privateKey: v.privateKey } }); bien++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await redis.hdel(k, id); else console.error("aviso", e.statusCode || e.message); }
  }));
  return bien;
}

// Una pasada del reloj. Cada aviso sale una vez al día aunque el reloj pase dos veces.
export async function pasada(redis, casa, ahora = () => new Date(), envia) {
  const R = await leeCasa(redis, casa);
  if (!R || !(await redis.hlen("subs:" + huellaDe(casa)))) return [];
  const google = await eventosDe(redis, casa, R), d = ahora(), hechos = `avisado:${huellaDe(casa)}:${iso(d)}`, van = [];
  for (const x of tocan(R, d, google)) {
    if (!(await redis.hsetnx(hechos, x.k, "1"))) continue;
    const n = await manda(redis, casa, { titulo: x.titulo, texto: x.texto, ir: x.ir, k: x.k }, envia);
    if (n) van.push(x.k); else await redis.hdel(hechos, x.k);
  }
  await redis.expire(hechos, 2 * 86400);
  return van;
}
