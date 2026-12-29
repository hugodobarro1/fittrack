// Google Calendar en los dos sentidos, a través de un guion que vive en la cuenta de Google del dueño (guion-google.js).
// Lo creado en la app (evento/ID) se pasa a Google y allí se queda; lo cambiado (gcambio/ID) se aplica y se borra la nota.
import { escribeCasa, huellaDe } from "./servidor-casa.js";
import { val } from "./registros.js";
import { iso, masDias } from "./fecha.js";

const FRESCO = 10 * 60e3, SIRVE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
export const guionValido = (u) => SIRVE.test(u || "");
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
  if (!cfg?.clave) return [];
  const k = "goog:" + huellaDe(casa), a = JSON.parse((await redis.get(k)) || "null"), zona = val(R, "cfg/zona", "Europe/Madrid"), pend = pendientesGoogle(R).length > 0;
  if (a && !forzar && !pend && Date.now() - a.t < FRESCO) return a.eventos;
  try {
    if (pend) await empuja(redis, casa, R, cfg, zona);
    const hoy = iso(new Date()), { eventos } = await llama(cfg, { que: "lee", desde: masDias(hoy, -35), hasta: masDias(hoy, 120), zona });
    const l = eventos.slice(0, 1500);
    await redis.set(k, JSON.stringify({ t: Date.now(), eventos: l }), { ex: 30 * 86400 });
    return l;
  } catch (e) {
    if (forzar) throw e;
    if (a) await redis.set(k, JSON.stringify({ ...a, t: Date.now() - FRESCO + 120e3 }), { ex: 30 * 86400 }); // no insiste durante dos minutos
    return a?.eventos || [];
  }
}
