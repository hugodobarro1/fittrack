// Google Calendar en los dos sentidos.
// Hay dos maneras de llegar a Google. Con la app de Android (cfg/google.movil), el móvil hace de puente con su propio calendario: recoge lo pendiente, lo apunta y deja aquí cómo ha quedado.
// Sin ella (cfg/google.clave), un guion en la cuenta de su dueño.
// Lo creado en la app (evento/ID) se pasa a Google y allí se queda; lo cambiado (gcambio/ID) se aplica y se borra la nota.
import { createHash } from "node:crypto";
import { escribeCasa, huellaCitas, huellaDe } from "./servidor-casa.js";
import { val } from "./registros.js";
import { iso, masDias } from "./fecha.js";

const DURA = 30 * 86400, FRESCO = 10 * 60e3, SIRVE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
export const guionValido = (u) => SIRVE.test(u || "");
// Las citas guardadas pesan más que todo lo demás y casi nunca cambian. Junto a ellas va su huella («googv»), que llega gratis en la misma lectura que la revisión de la casa:
// mientras sea la de las que tengo en memoria, son las mismas y no se vuelven a leer. La huella sale de lo leído, no de quien lo escribió: si algo no cuadra, se lee. Y a los diez minutos, también.
const citas = new Map(), sella = (l) => createHash("sha256").update(JSON.stringify(l)).digest("hex").slice(0, 24);
async function guardadas(redis, casa) {
  const id = huellaDe(casa), a = JSON.parse((await redis.get("goog:" + id)) || "null");
  citas.set(id, { v: a?.eventos && sella(a.eventos), a, leido: Date.now() });
  if (a?.eventos && huellaCitas(casa) === null) await redis.set("googv:" + id, citas.get(id).v, { ex: DURA, nx: true }); // guardadas antes de que hubiera huella
  return a;
}
const mismas = (casa) => { const c = citas.get(huellaDe(casa)), v = huellaCitas(casa); return c?.v && c.v === v && Date.now() - c.leido < FRESCO ? c.a : null; };
// Primero la huella y luego las citas: a medias, la huella no cuadra con nada y se lee siempre.
async function deja(redis, id, a) { await redis.set("googv:" + id, sella(a.eventos), { ex: DURA }); await redis.set("goog:" + id, JSON.stringify(a), { ex: DURA }); citas.set(id, { v: sella(a.eventos), a, leido: Date.now() }); }
const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });

export async function llama(cfg, cuerpo) {
  if (!guionValido(cfg.url)) throw fallo("url-no-valida");
  let x;
  try { const r = await fetch(cfg.url, { method: "POST", body: JSON.stringify({ ...cuerpo, clave: cfg.clave }), signal: AbortSignal.timeout(25000) }); x = await r.json(); } catch { throw fallo("google-no-responde"); }
  if (x.error) throw fallo(x.error === "clave" ? "clave-google" : "google-no-responde");
  return x;
}
export const pendientesGoogle = (R) => Object.keys(R).filter((k) => /^(evento|gcambio)\//.test(k) && R[k].v !== null);

// Pasa a Google lo pendiente. Un solo servidor a la vez; si se corta a medias, repetirlo no duplica.
async function empuja(redis, casa, R, cfg, zona) {
  const ks = pendientesGoogle(R).slice(0, 40), id = huellaDe(casa);
  if (!ks.length || !(await redis.set("goog-ocupado:" + id, "1", { ex: 60, nx: true }))) return false;
  try {
    const { hechos } = await llama(cfg, { que: "guarda", zona, cosas: ks.map((k) => ({ k, crea: k.startsWith("evento/"), ...R[k].v })) });
    // Solo se quita lo que nadie haya vuelto a tocar mientras tanto.
    if (hechos?.length) await escribeCasa(redis, casa, Object.fromEntries(hechos.filter((k) => ks.includes(k)).map((k) => [k, null])), R, 0);
    return true;
  } finally { await redis.del("goog-ocupado:" + id); }
}

export async function eventosDe(redis, casa, R, { forzar = false } = {}) {
  const cfg = val(R, "cfg/google");
  if (cfg?.movil) return (mismas(casa) || (await guardadas(redis, casa)))?.eventos || []; // lo último que dejó el móvil
  if (!cfg?.clave) return [];
  const id = huellaDe(casa), zona = val(R, "cfg/zona", "Europe/Madrid"), pend = pendientesGoogle(R).length > 0, ya = !forzar && !pend && mismas(casa);
  if (ya && Date.now() - ya.t < FRESCO) return ya.eventos;
  const a = await guardadas(redis, casa); // antes de molestar a Google, por si otra función acaba de hacerlo
  if (a && !forzar && !pend && Date.now() - a.t < FRESCO) return a.eventos;
  try {
    if (pend) await empuja(redis, casa, R, cfg, zona);
    const hoy = iso(new Date()), { eventos } = await llama(cfg, { que: "lee", desde: masDias(hoy, -35), hasta: masDias(hoy, 120), zona });
    const l = eventos.slice(0, 1500);
    await deja(redis, id, { t: Date.now(), eventos: l });
    return l;
  } catch (e) {
    if (forzar) throw e;
    if (a) await deja(redis, id, { ...a, t: Date.now() - FRESCO + 120e3 }); // no insiste durante dos minutos
    return a?.eventos || [];
  }
}

// ── El móvil como puente ────────────────────────────────────────────────────
export async function pideMovil(R) {
  if (!val(R, "cfg/google")?.movil) return { conectado: false };
  const hoy = iso(new Date());
  return { conectado: true, zona: val(R, "cfg/zona", "Europe/Madrid"), desde: masDias(hoy, -35), hasta: masDias(hoy, 120), cosas: pendientesGoogle(R).slice(0, 40).map((k) => ({ k, t: R[k].t, crea: k.startsWith("evento/"), ...R[k].v })) };
}
const texto = (x, n = 200) => (typeof x === "string" ? x.slice(0, n) : null), FECHA = /^\d{4}-\d\d-\d\d$/, HORA = /^\d\d:\d\d$/;
const limpio = (e) => (!e || !FECHA.test(e.fecha) || !FECHA.test(e.finFecha) || !Number.isSafeInteger(e.ini) ? [] : [{ id: texto(e.id, 60), g: texto(e.g, 30), cal: texto(e.cal, 30), ini: e.ini, n: texto(e.n) || "(Sin título)", fecha: e.fecha, hora: HORA.test(e.hora) ? e.hora : null, fin: HORA.test(e.fin) ? e.fin : null, finFecha: e.finFecha, ...(texto(e.lugar) ? { lugar: texto(e.lugar) } : {}), ...(e.serie ? { serie: true } : {}), ...(e.solo ? { solo: true } : {}), ...(texto(e.de, 60) ? { de: texto(e.de, 60) } : {}) }]);
export async function dejaMovil(redis, casa, R, { hechos, eventos }) {
  if (!val(R, "cfg/google")?.movil) return { conectado: false };
  if (!Array.isArray(eventos) || !Array.isArray(hechos)) throw fallo("json");
  await deja(redis, huellaDe(casa), { t: Date.now(), eventos: eventos.slice(0, 1500).flatMap(limpio) });
  // Si lo has vuelto a tocar mientras el móvil lo apuntaba, se queda para la siguiente vuelta.
  const ya = hechos.filter((h) => /^(evento|gcambio)\//.test(h?.k) && R[h.k]?.v && R[h.k].t === h.t).map((h) => [h.k, null]);
  if (ya.length) await escribeCasa(redis, casa, Object.fromEntries(ya), R, 0);
  return { conectado: true };
}
