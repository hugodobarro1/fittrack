// El mando de Spotify. La música suena en Spotify; aquí solo se pregunta qué suena y se dan órdenes.
// OAuth con PKCE: no hace falta clave secreta. Las fichas viven en Redis, aparte de los datos de la casa: ni la app, ni la copia, ni Claude las ven.
// Las normas de Spotify no dejan usarlo con asistentes de IA, por voz ni en juegos: que ninguna herramienta de Claude llame a esto.
import { createHash, randomBytes } from "node:crypto";
import { casaDe, escribeCasa, hayCasa, huellaDe, leeCasa } from "./servidor-casa.js";

const CUENTA = "https://accounts.spotify.com", API = "https://api.spotify.com/v1";
const PERMISOS = "user-read-playback-state user-modify-playback-state playlist-read-private user-top-read user-read-recently-played user-library-read user-library-modify";
const CLIENTE = /^[a-f0-9]{32}$/, URI = /^spotify:(track|episode):[A-Za-z0-9]{22}$/, CTX = /^spotify:(playlist|album|artist|show):[A-Za-z0-9]{22}$|^spotify:user:[^\s:]+:collection$/;
const MEDIO = 180 * 86400e3; // lo que dura el permiso de Spotify antes de volver a entrar
const h = (x) => createHash("sha256").update(String(x)).digest("hex"), lee = async (r, k) => JSON.parse((await r.get(k)) || "null");
const fallo = (codigo, x) => Object.assign(new Error(codigo), { codigo, estado: 409, ...x });
const espera = (ms) => new Promise((s) => setTimeout(s, ms));
export const VUELTA = "/api/spotify";

// ── Entrar ──────────────────────────────────────────────────────────────────
export async function entra(redis, id, cliente, o, app) {
  const k = "spot:" + id, a = await lee(redis, k), c = cliente || a?.c;
  if (!CLIENTE.test(c || "")) throw fallo("spotify-id");
  const estado = randomBytes(24).toString("hex"), ver = randomBytes(48).toString("base64url");
  await redis.set("spot-e:" + h(estado), JSON.stringify({ id, ver, c, red: o + VUELTA, app: !!app }), { ex: 900 });
  const u = new URL(CUENTA + "/authorize");
  for (const [n, v] of Object.entries({ client_id: c, response_type: "code", redirect_uri: o + VUELTA, scope: PERMISOS, state: estado, code_challenge_method: "S256", code_challenge: createHash("sha256").update(ver).digest("base64url") })) u.searchParams.set(n, v);
  return { ir: u.href, antes: a?.desde || 0 };
}
async function pideFicha(x) {
  let r;
  try { r = await fetch(CUENTA + "/api/token", { method: "POST", body: new URLSearchParams(x), signal: AbortSignal.timeout(10000) }); } catch { throw fallo("spotify-no-responde"); }
  const b = await r.json().catch(() => ({}));
  if (r.ok && b.access_token) return b;
  throw fallo(b.error === "invalid_grant" ? "spotify-entra" : b.error === "invalid_client" ? "spotify-id" : "spotify-no-responde");
}
// Spotify devuelve aquí al navegador. Quien vuelve sin un estado que hayamos dado, no pasa.
export async function vuelta(redis, q) {
  const k = "spot-e:" + h(q.get("state") || ""), e = await lee(redis, k);
  if (!e || !(await redis.del(k))) return pagina("Este enlace ya no vale", "Vuelve a la app y pulsa Conectar otra vez.", 400);
  const a1 = e.app ? "hoy://entra" : "/#hoy";
  if (!q.get("code")) return pagina("No se ha conectado", "Le has dicho que no a Spotify, o ha fallado. Vuelve a la app y prueba otra vez.", 400, a1);
  let f;
  try { f = await pideFicha({ grant_type: "authorization_code", code: q.get("code"), redirect_uri: e.red, client_id: e.c, code_verifier: e.ver }); } catch (x) { console.error(x); return pagina("No se ha conectado", "Spotify no ha aceptado la entrada. Vuelve a la app y prueba otra vez.", 502, a1); }
  const a = await lee(redis, "spot:" + e.id), casa = casaDe(e.id);
  await redis.set("spot:" + e.id, JSON.stringify({ auto: a?.auto || null, c: e.c, desde: Date.now(), ti: /user-top-read/.test(f.scope || ""), ...guardable(f) }));
  olvida(e.id);
  const R = await leeCasa(redis, casa);
  if (R) await escribeCasa(redis, casa, { "cfg/spotify": { si: true } }, R); // así lo saben todas tus pantallas
  // De vuelta a la app sin tocar nada más. En Android se sale del navegador por hoy://; si no lo deja hacer solo, queda el botón.
  return e.app ? pagina("Spotify conectado", "Volviendo a tu app…", 200, a1, true) : new Response(null, { status: 302, headers: { location: a1, "cache-control": "no-store" } });
}
const guardable = (f) => ({ a: f.access_token, hasta: Date.now() + (f.expires_in || 3600) * 1000, r: f.refresh_token });
const pagina = (t, p, status = 200, a = "/#hoy", sola = false) => new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${sola ? `<meta http-equiv="refresh" content="0;url=${a}">` : ""}<title>${t}</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;font:18px/1.45 system-ui,sans-serif;color:#0b0b0b;background:#fff}h1{font-size:34px;line-height:1.05;letter-spacing:-.03em;margin:0 0 8px}a{display:block;margin-top:24px;background:#0b0b0b;color:#fff;border-radius:99px;padding:16px;text-align:center;text-decoration:none;font-weight:600}</style><h1>${t}</h1><p>${p}</p><a href="${a}">Volver a Hoy</a></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });

// ── La ficha: dura una hora y se renueva sola. Solo la renueva uno a la vez, porque la vieja deja de valer. ──
const vivas = new Map(); // id → { ficha, suena, listas, gusta }: ahorra viajes mientras la función sigue viva
const mem = (id) => vivas.get(id) || vivas.set(id, { gusta: new Map() }).get(id);
export const olvida = (id) => vivas.delete(id);

async function ficha(redis, id, vieja) {
  const m = mem(id), vale = (x) => x?.a && x.a !== vieja && x.hasta > Date.now() + 60e3;
  if (vale(m.ficha)) return m.ficha.a;
  for (let i = 0; i < 12; i++) {
    const a = await lee(redis, "spot:" + id);
    if (!a) throw fallo("spotify-id");
    if (!a.r) throw fallo("spotify-entra");
    if (vale(a)) { m.ficha = { a: a.a, hasta: a.hasta }; return a.a; }
    if (!(await redis.set("spot-o:" + id, "1", { ex: 15, nx: true }))) { await espera(500); continue; }
    try {
      const f = await pideFicha({ grant_type: "refresh_token", refresh_token: a.r, client_id: a.c }), b = await lee(redis, "spot:" + id);
      if (b?.r !== a.r) continue; // mientras tanto lo has desconectado, o has vuelto a entrar: esta ficha ya no cuenta
      const n = { ...b, ...guardable(f), r: f.refresh_token || a.r };
      await redis.set("spot:" + id, JSON.stringify(n));
      m.ficha = { a: n.a, hasta: n.hasta };
      return n.a;
    } catch (e) {
      // Caducado o retirado: hay que volver a entrar. Si Spotify ya no conoce el Client ID, hay que poner otro.
      if (["spotify-entra", "spotify-id"].includes(e.codigo)) { const b = await lee(redis, "spot:" + id); if (b?.r !== a.r) continue; await redis.set("spot:" + id, JSON.stringify({ auto: b.auto || null, ...(e.codigo === "spotify-entra" ? { c: a.c } : {}) })); }
      throw e;
    } finally { await redis.del("spot-o:" + id); }
  }
  throw fallo("spotify-no-responde");
}

async function pide(redis, id, met, ruta, { q, cuerpo } = {}, otra = false, vieja) {
  const m = mem(id);
  if (m.calla > Date.now()) throw fallo("spotify-espera", { espera: Math.ceil((m.calla - Date.now()) / 1000) });
  const t = await ficha(redis, id, vieja), u = new URL(API + ruta);
  for (const k in q || {}) if (q[k] !== undefined && q[k] !== null) u.searchParams.set(k, q[k]);
  let r, txt;
  try { r = await fetch(u, { method: met, headers: { authorization: "Bearer " + t, ...(cuerpo ? { "content-type": "application/json" } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: AbortSignal.timeout(10000) }); txt = await r.text(); } catch { throw fallo("spotify-no-responde"); }
  let b = null; try { b = JSON.parse(txt); } catch { /* las órdenes contestan vacío o con texto suelto */ }
  if (r.ok) return b;
  if (r.status === 401 && !otra) { m.ficha = null; return pide(redis, id, met, ruta, { q, cuerpo }, true, t); }
  if (r.status === 429) { const s = Math.min(3600, Math.max(5, +r.headers.get("retry-after") || 60)); m.calla = Date.now() + s * 1000; throw fallo("spotify-espera", { espera: s }); }
  const razon = b?.error?.reason;
  if (r.status === 404 && (razon === "NO_ACTIVE_DEVICE" || /device/i.test(txt))) throw fallo("spotify-dormido");
  if (r.status === 403) throw fallo(razon === "PREMIUM_REQUIRED" ? "spotify-premium" : /not (be )?registered/i.test(txt) ? "spotify-lista" : "spotify-no-deja");
  throw fallo(r.status === 401 ? "spotify-entra" : r.status === 400 || r.status === 404 ? "spotify-no-deja" : "spotify-no-responde");
}

// ── Qué suena ───────────────────────────────────────────────────────────────
const foto = (l, ancho) => { const s = [...(l || [])].sort((a, b) => (a.width || 640) - (b.width || 640)); return (s.find((x) => (x.width || 640) >= ancho) || s.at(-1))?.url || null; };
const cancion = (x) => x && { uri: x.uri, n: x.name, a: x.artists?.map((y) => y.name).join(", ") || x.show?.name || "", ms: x.duration_ms || 0, img: foto((x.album || x.show || x).images, 300), mini: foto((x.album || x.show || x).images, 64), tapa: foto((x.album || x.show || x).images, 600), ir: x.external_urls?.spotify || null };
const aparato = (d) => d && { id: d.id, n: d.name, tipo: d.type, si: !!d.is_active };
export function resume(x) {
  if (!x?.item) return { dormido: !x?.device, play: false };
  return { ...cancion(x.item), van: x.progress_ms || 0, play: !!x.is_playing, ctx: x.context?.uri || null, ap: aparato(x.device), no: Object.entries(x.actions?.disallows || {}).filter(([, v]) => v).map(([k]) => k) };
}
async function suena(redis, id, vale = 3000) {
  const m = mem(id);
  if (!m.suena || Date.now() - m.suena.t >= vale) m.suena = { t: Date.now(), x: resume(await pide(redis, id, "GET", "/me/player", { q: { additional_types: "track,episode" } })) };
  const { t, x } = m.suena;
  return x.play ? { ...x, van: Math.min(x.ms, x.van + Date.now() - t) } : x;
}
async function gusta(redis, id, uri) {
  const g = mem(id).gusta;
  if (!URI.test(uri || "")) return null;
  if (!g.has(uri)) { if (g.size > 200) g.clear(); g.set(uri, !!(await pide(redis, id, "GET", "/me/library/contains", { q: { uris: uri } }))?.[0]); }
  return g.get(uri);
}
const aparatos = async (redis, id) => ((await pide(redis, id, "GET", "/me/player/devices"))?.devices || []).filter((d) => d.id && !d.is_restricted);
async function listas(redis, id) {
  const m = mem(id);
  if (!m.listas || Date.now() - m.listas.t > 5 * 60e3) m.listas = { t: Date.now(), l: ((await pide(redis, id, "GET", "/me/playlists", { q: { limit: 20 } }))?.items || []).filter(Boolean).map((p) => ({ uri: p.uri, n: p.name, img: foto(p.images, 64), son: (p.items || p.tracks)?.total ?? null })) };
  return m.listas.l;
}

// Spotify no da sus recomendaciones ni sus listas propias (Descubrimiento semanal, los mix) a apps como esta desde nov 2024. Esto es lo más cercano que sí da: lo que él ya calcula, tal cual.
async function paraTi(redis, id) {
  const m = mem(id);
  if (!(await lee(redis, "spot:" + id))?.ti) return { falta: true }; // entró antes de que pidiéramos este permiso
  if (!m.ti || Date.now() - m.ti.t > 5 * 60e3) {
    const [mas, grupos, ult] = await Promise.all([pide(redis, id, "GET", "/me/top/tracks", { q: { time_range: "short_term", limit: 50 } }), pide(redis, id, "GET", "/me/top/artists", { q: { time_range: "short_term", limit: 6 } }), pide(redis, id, "GET", "/me/player/recently-played", { q: { limit: 30 } })]);
    const vale = (l) => { const ya = new Set(); return l.filter((x) => URI.test(x?.uri || "") && !ya.has(x.uri) && ya.add(x.uri)).map(cancion); };
    m.ti = { t: Date.now(), x: { mas: vale(mas?.items || []), grupos: (grupos?.items || []).filter((x) => CTX.test(x?.uri || "")).map((x) => ({ uri: x.uri, n: x.name, img: foto(x.images, 160) })), ultimo: vale((ult?.items || []).map((x) => x.track)).slice(0, 8) } };
  }
  return m.ti.x;
}

// Si nada está activo pero Spotify está abierto en algún sitio, suena ahí: antes el móvil que otra cosa.
async function toca(redis, id, cuerpo) {
  try { return await pide(redis, id, "PUT", "/me/player/play", { cuerpo }); } catch (e) {
    if (e.codigo !== "spotify-dormido") throw e;
    const l = await aparatos(redis, id), d = l.find((x) => x.is_active) || l.find((x) => x.type === "Smartphone") || l[0];
    if (!d) throw e;
    return pide(redis, id, "PUT", "/me/player/play", { q: { device_id: d.id }, cuerpo });
  }
}
const uris = (l) => { const u = Array.isArray(l) ? l.filter((x) => URI.test(x)).slice(0, 50) : []; if (!u.length) throw fallo("json", { estado: 400 }); return u; };

const ORDENES = {
  sigue: (r, id) => toca(r, id),
  pausa: (r, id) => pide(r, id, "PUT", "/me/player/pause"),
  siguiente: (r, id) => pide(r, id, "POST", "/me/player/next"),
  anterior: (r, id) => pide(r, id, "POST", "/me/player/previous"),
  // Una canción dentro de su lista, para que después siga la lista; si ya no está ahí, esa y las que venían detrás.
  async pon(r, id, b) {
    const u = uris(b.uris);
    if (CTX.test(b.ctx || "")) try { return await toca(r, id, { context_uri: b.ctx, offset: { uri: u[0] } }); } catch (e) { if (e.codigo !== "spotify-no-deja") throw e; }
    return toca(r, id, { uris: u });
  },
  lista: (r, id, b) => { if (!CTX.test(b.uri || "")) throw fallo("json", { estado: 400 }); return toca(r, id, { context_uri: b.uri }); },
  cola: (r, id, b) => pide(r, id, "POST", "/me/player/queue", { q: { uri: uris([b.uri])[0] } }),
  aparato: (r, id, b) => { if (typeof b.id !== "string" || !b.id || b.id.length > 200) throw fallo("json", { estado: 400 }); return pide(r, id, "PUT", "/me/player", { cuerpo: { device_ids: [b.id], play: b.play !== false } }); },
  async gusta(r, id, b) { const u = uris([b.uri])[0]; await pide(r, id, b.si ? "PUT" : "DELETE", "/me/library", { q: { uris: u } }); mem(id).gusta.set(u, !!b.si); },
};

export async function musica(redis, b, o) {
  if (!b.casa || !(await hayCasa(redis, b.casa))) throw fallo("casa-no-existe", { estado: 404 });
  const id = huellaDe(b.casa), k = "spot:" + id;
  if (b.que === "entra") return entra(redis, id, b.cliente, o, b.app);
  if (b.que === "conexion") { const a = await lee(redis, k); return { cliente: !!a?.c, si: !!a?.r, desde: a?.desde || 0, hasta: a?.r ? a.desde + MEDIO : null, auto: a?.auto || null, ti: !!a?.ti }; }
  if (b.que === "quita") { const a = await lee(redis, k); if (a?.c) await redis.set(k, JSON.stringify({ c: a.c })); else await redis.del(k); olvida(id); /* el Client ID se queda: volver a conectar es un toque */ const R = await leeCasa(redis, b.casa); await escribeCasa(redis, b.casa, { "cfg/spotify": null }, R); return { ok: true }; }
  if (b.que === "suena") { const x = await suena(redis, id); return b.gusta ? { ...x, gusta: await gusta(redis, id, x.uri).catch(() => null) } : x; }
  if (b.que === "todo") {
    const cola = pide(redis, id, "GET", "/me/player/queue").then((x) => (x?.queue || []).slice(0, 10).map(cancion), (e) => { if (e.codigo === "spotify-dormido") return []; throw e; });
    const [l, ap, c, a] = await Promise.all([listas(redis, id), aparatos(redis, id), cola, lee(redis, k)]);
    return { listas: l, aparatos: ap.map(aparato), cola: c, auto: a?.auto || null };
  }
  if (b.que === "parati") return paraTi(redis, id);
  if (b.que === "busca") {
    const q = String(b.q || "").trim().slice(0, 100);
    return { canciones: q ? ((await pide(redis, id, "GET", "/search", { q: { q, type: "track", limit: 10 } }))?.tracks?.items || []).filter(Boolean).map(cancion) : [] };
  }
  if (b.que === "auto") { // qué lista arranca al empezar el entreno
    const auto = b.uri ? { uri: String(b.uri), n: String(b.n || "").slice(0, 200) } : null;
    if (auto && !CTX.test(auto.uri)) throw fallo("json", { estado: 400 });
    // Con el mismo turno que la renovación: si no, podría volver a guardar la ficha vieja, que ya no vale.
    for (let i = 0; !(await redis.set("spot-o:" + id, "1", { ex: 15, nx: true })); i++) { if (i > 24) throw fallo("spotify-no-responde"); await espera(500); }
    try {
      const a = await lee(redis, k);
      if (!a) throw fallo("json", { estado: 400 });
      await redis.set(k, JSON.stringify({ ...a, auto }));
    } finally { await redis.del("spot-o:" + id); }
    return { auto };
  }
  if (b.que === "entreno") {
    const a = await lee(redis, k);
    if (!a?.r || !a.auto || !(await redis.set("spot-t:" + id, "1", { ex: 90, nx: true }))) return {};
    const x = await suena(redis, id, 0);
    if (x.play && x.ctx === a.auto.uri) return x;
    await toca(redis, id, { context_uri: a.auto.uri });
  } else {
    if (!Object.hasOwn(ORDENES, b.que)) throw fallo("json", { estado: 400 });
    await ORDENES[b.que](redis, id, b);
    if (b.que === "gusta" || b.que === "cola") return { ok: true };
  }
  await espera(450); // Spotify tarda un poco en enterarse de su propia orden
  return suena(redis, id, 0);
}

// ── Para las teles: lo justo, y nunca estropea la pantalla si Spotify falla ──
export async function musicaTele(redis, casa, R, hacer) {
  if (!R["cfg/spotify"]?.v?.si) return null;
  const id = huellaDe(casa);
  try {
    if (["sigue", "pausa", "siguiente", "anterior"].includes(hacer)) { await ORDENES[hacer](redis, id, {}); await espera(450); return paraTele(await suena(redis, id, 0)); }
    return paraTele(await suena(redis, id, 15000));
  } catch (e) { if (!e.codigo) console.error(e); return e.codigo === "spotify-dormido" ? paraTele({}) : null; }
}
// Si no suena nada, `play` va solo: la tele enseña la pestaña al mover el puntero, para poder poner algo.
export const paraTele = (x) => (!x?.n ? { play: false } : { uri: x.uri, tapa: x.tapa, n: x.n, a: x.a, img: x.img, play: x.play, van: x.van, ms: x.ms });
