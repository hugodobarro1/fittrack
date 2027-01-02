// Notificaciones en el móvil. Las claves se crean solas la primera vez y viven en el almacén; cada móvil se apunta con su dirección.
import { escribeCasa, huellaDe, leeCasa } from "./servidor-casa.js";
import { eventosDe } from "./servidor-google.js";
import { delDia, tocan } from "./recordatorios.js";
import { botones, responde } from "./responde.js";
import { val } from "./registros.js";
import { iso } from "./fecha.js";
import { createHash, randomBytes } from "node:crypto";

// Pesa, y casi ninguna vuelta lo usa: se carga la primera vez que hace falta.
const wp = async () => { const m = await import("web-push"); return m.default?.sendNotification ? m.default : m; };
export async function claves(redis) {
  const a = await redis.get("vapid");
  if (a) return JSON.parse(a);
  await redis.set("vapid", JSON.stringify((await wp()).generateVAPIDKeys()), { nx: true });
  return JSON.parse(await redis.get("vapid"));
}
// Solo servicios de notificaciones conocidos: el servidor no llama a cualquier dirección que le manden.
const SERVICIO = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)\//;
// La app de Android no tiene servicio de notificaciones: cada móvil tiene un buzón con un número secreto y pasa a recogerlo.
const APP = /^[a-f0-9]{32}$/, buzon = (app) => "buzon:" + huellaDe(app), DURA_BUZON = 3600;
export const subValida = (s) => (typeof s?.app === "string" && APP.test(s.app)) || typeof s?.endpoint === "string" && s.endpoint.length < 1000 && SERVICIO.test(s.endpoint) && typeof s.keys?.p256dh === "string" && typeof s.keys?.auth === "string";
const idSub = (s) => createHash("sha256").update(s.app || s.endpoint).digest("hex").slice(0, 24);
export async function apunta(redis, casa, s) {
  const k = "subs:" + huellaDe(casa);
  if ((await redis.hlen(k)) >= 6 && !(await redis.hexists(k, idSub(s)))) { const [v] = await redis.hkeys(k); await redis.hdel(k, v); }
  await redis.hset(k, { [idSub(s)]: JSON.stringify(s.app ? { app: s.app } : { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }) });
  await redis.sadd("casas-avisos", huellaDe(casa));
}
export const quita = (redis, casa, s) => redis.hdel("subs:" + huellaDe(casa), idSub(s));

// vistos: lo que el móvil ya tiene de la vez anterior. Hasta que lo dice no se borra: si se corta la conexión, se le da otra vez. La app de antes de la 8 no lo manda, y a ella se le borra al darlo.
export async function recoge(redis, app, ahora = Date.now(), vistos = null) {
  if (typeof app !== "string" || !APP.test(app)) return [];
  const l = pares(await redis.hgetall(buzon(app))).map(([k, v]) => { const x = typeof v === "string" ? JSON.parse(v) : v; return { ...x, k, m: `${x.t}.${k}`, vale: ahora - x.t < DURA_BUZON * 1000 }; });
  const ya = Array.isArray(vistos) ? l.filter((x) => !x.vale || vistos.includes(x.m)) : l;
  if (ya.length) await redis.hdel(buzon(app), ...ya.map((x) => x.k));
  return l.filter((x) => x.vale && !(vistos && ya.includes(x))).sort((a, b) => a.t - b.t).map((x) => (vistos ? { ...x.a, visto: x.m } : x.a));
}
const pares = (x) => (Array.isArray(x) ? x.flatMap((y, i) => (i % 2 ? [[x[i - 1], y]] : [])) : Object.entries(x || {}));
export async function manda(redis, casa, aviso, envia = async (...x) => (await wp()).sendNotification(...x)) {
  const k = "subs:" + huellaDe(casa), v = await claves(redis), x = (await redis.hgetall(k)) || {}, subs = pares(x);
  let bien = 0;
  await Promise.all(subs.map(async ([id, s]) => {
    const d = typeof s === "string" ? JSON.parse(s) : s;
    if (d.app) { await redis.hset(buzon(d.app), { [aviso.k || "hoy"]: JSON.stringify({ t: Date.now(), a: aviso }) }); await redis.expire(buzon(d.app), DURA_BUZON); bien++; return; }
    try { await envia(d, JSON.stringify(aviso), { TTL: 3600, urgency: "high", vapidDetails: { subject: "https://github.com/hugodobarro1/fittrack", publicKey: v.publicKey, privateKey: v.privateKey } }); bien++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await redis.hdel(k, id); else console.error("aviso", e.statusCode || e.message); }
  }));
  return bien;
}

// Cada aviso con botones lleva un vale: sirve solo para contestar ese aviso, y caduca. La llave de la casa nunca viaja en él.
const VALE = /^[a-f0-9]{32}$/, DURA = 30 * 3600;
async function conBotones(redis, casa, x, f) {
  const a = { titulo: x.titulo, texto: x.texto, ir: x.ir, k: x.k }, b = x.botones || botones(x.k);
  if (!b.length) return a;
  const vale = randomBytes(16).toString("hex");
  await redis.set("vale:" + vale, JSON.stringify({ casa: huellaDe(casa), k: x.k, f, ir: x.ir }), { ex: DURA });
  return { ...a, botones: b, vale };
}
const PAUSA = 60; // minutos hasta que vuelve un «más tarde»
export async function contesta(redis, vale, que, casaDe, ahora = Date.now()) {
  if (!VALE.test(vale)) return null;
  const v = JSON.parse((await redis.get("vale:" + vale)) || "null");
  if (!v) return null;
  const casa = casaDe(v.casa), guarda = (x) => redis.set("vale:" + vale, JSON.stringify({ ...v, ...x }), { ex: DURA });
  if (que === "luego") {
    await redis.hset("luego:" + v.casa, { [v.k]: JSON.stringify({ min: ahora + (v.k === "noche" ? 30 : PAUSA) * 60e3, f: v.f }) });
    await redis.expire("luego:" + v.casa, 86400);
    return { dicho: v.k === "noche" ? "Te lo recuerdo en media hora" : "Te lo recuerdo en una hora" };
  }
  const R = await leeCasa(redis, casa);
  if (!R) return null;
  if (que === "deshaz") {
    // Solo vuelve atrás lo que nadie ha tocado después.
    const c = Object.fromEntries(Object.entries(v.antes || {}).filter(([k]) => R[k]?.t === v.t));
    if (!Object.keys(c).length) return { dicho: "Ya no se puede deshacer" };
    await escribeCasa(redis, casa, c, R, ahora); await guarda({ antes: null });
    return { dicho: "Deshecho" };
  }
  if (v.antes) return { dicho: "Ya estaba hecho", deshacer: true };
  const { cambios, dicho } = responde(R, v.k, que, v.f, await eventosDe(redis, casa, R));
  if (!cambios) return { dicho };
  const t = Math.max(ahora, ...Object.keys(cambios).map((k) => (R[k]?.t || 0) + 1));
  await guarda({ t, antes: Object.fromEntries(Object.keys(cambios).map((k) => [k, val(R, k) ?? null])) });
  await escribeCasa(redis, casa, cambios, R, t);
  return { dicho, deshacer: true };
}

// Una pasada del reloj. Cada aviso sale una vez al día aunque el reloj pase dos veces.
export async function pasada(redis, casa, ahora = () => new Date(), envia) {
  if (!(await redis.hlen("subs:" + huellaDe(casa)))) return []; // sin móviles apuntados no hay a quién avisar: ni se lee la casa
  const R = await leeCasa(redis, casa);
  if (!R) return [];
  const google = await eventosDe(redis, casa, R), d = ahora(), hechos = `avisado:${huellaDe(casa)}:${iso(d)}`, van = [];
  for (const x of tocan(R, d, google)) {
    const una = x.tipo === "agenda" ? `${x.titulo} ${x.min}` : x.k; // un evento cambia de número al pasar a Google (no se repite) y puede cambiar de hora (se vuelve a avisar)
    if (!(await redis.hsetnx(hechos, una, "1"))) continue;
    await redis.expire(hechos, 2 * 86400);
    const n = await manda(redis, casa, await conBotones(redis, casa, x, iso(d)), envia);
    if (n) van.push(x.k); else await redis.hdel(hechos, una);
  }
  // Los que dejaste para más tarde, si siguen sin hacer.
  const kl = "luego:" + huellaDe(casa), l = pares(await redis.hgetall(kl));
  for (const [k, v] of l) {
    const { min, f } = JSON.parse(v);
    if (f === iso(d) && min > +d + 7 * 60e3) continue;
    const x = f === iso(d) && delDia(R, d, google).find((y) => y.k === k);
    if (!x || (await manda(redis, casa, await conBotones(redis, casa, x, f), envia))) await redis.hdel(kl, k);
    if (x) van.push("luego " + k);
  }
  return van;
}
