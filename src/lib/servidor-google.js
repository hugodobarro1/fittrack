// Google Calendar en los dos sentidos.
// Hay dos maneras de llegar a Google. Con la app de Android (cfg/google.movil), el móvil hace de puente con su propio calendario: recoge lo pendiente, lo apunta y deja aquí cómo ha quedado.
// Sin ella (cfg/google.clave), un guion en la cuenta de su dueño.
// Lo creado en la app (evento/ID) se pasa a Google y allí se queda; lo cambiado (gcambio/ID) se aplica y se borra la nota.
import { createHash } from "node:crypto";
import { escribeCasa, huellaCitas, huellaDe, leeCasa } from "./servidor-casa.js";
import { nuevoId, val } from "./registros.js";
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

// Mientras se puede pulsar Deshacer (6 s, ui/comun.jsx) no sale nada: deshacer aquí no lo quitaría de allí. Lo que hace Claude desde su cuenta (lleva su hecho/ID) no tiene ese botón.
const DESHACER = 7e3;
// Lo que toca mandar ya. De varios cambios al mismo evento vale el último: todos parten de la misma foto.
const grupo = (R, k) => (k.startsWith("evento/") ? k : [R[k].v.g, R[k].v.ini, !!R[k].v.todos].join("|"));
function listos(R, espera = DESHACER) {
  const ks = pendientesGoogle(R).sort((a, b) => R[a].t - R[b].t), ult = new Map(ks.map((k) => [grupo(R, k), k]));
  const deClaude = new Set(ks.length ? Object.keys(R).filter((k) => k.startsWith("hecho/")).map((k) => R[k].t) : []);
  return ks.filter((k) => ult.get(grupo(R, k)) === k && (Date.now() - R[k].t >= espera || deClaude.has(R[k].t)));
}
const leeJ = async (redis, k) => JSON.parse((await redis.get(k)) || "null");
// Una pantalla puede enseñar todavía la hora de antes. Si el evento es único, el cambio va al que hay ahora.
function alDia(x, l = []) {
  if (x.crea || x.todos || l.some((e) => e.g === x.g && e.ini === x.ini)) return x;
  const e = l.filter((y) => y.g === x.g);
  return e.length === 1 && !e[0].serie ? { ...x, ini: e[0].ini } : x;
}
async function hecho(redis, casa, R, ks) {
  const ya = ks.flatMap((k) => (k.startsWith("evento/") ? [k] : pendientesGoogle(R).filter((y) => grupo(R, y) === grupo(R, k) && R[y].t <= R[k].t)));
  if (ya.length) await escribeCasa(redis, casa, Object.fromEntries(ya.map((k) => [k, null])), R, 0);
}
// Qué eventos se han llevado a Google y con qué hora. Si después aparece borrado aquí (deshacer, o borrar justo entonces), se borra allí: si no, volvería solo.
async function anota(redis, casa, R, ks) {
  const k = "goog-dado:" + huellaDe(casa), d = (await leeJ(redis, k)) || {}, n = ks.filter((x) => x.startsWith("evento/")).map((x) => [x.slice(7), R[x].t]);
  if (n.length) await redis.set(k, JSON.stringify(Object.fromEntries([...Object.entries({ ...d, ...Object.fromEntries(n) })].slice(-60))), { ex: 2 * 86400 });
  return d;
}
async function fantasmas(redis, casa, R, eventos) { // eventos: una función, que leerlos todos cuesta
  const k = "goog-dado:" + huellaDe(casa), d = await leeJ(redis, k), c = {};
  for (const id in d || {}) {
    const a = R["evento/" + id], e = a?.v === null && a.t > d[id] + 1 && (await eventos())?.find((x) => x.de === id); // al llevárselo queda borrado con su hora más uno
    if (e) { c["gcambio/" + nuevoId()] = { g: e.g, cal: e.cal, ini: e.ini, n: e.n, borrar: true, ...(e.serie ? { todos: true } : {}) }; delete d[id]; }
  }
  if (!Object.keys(c).length) return false;
  await escribeCasa(redis, casa, c, R);
  await redis.set(k, JSON.stringify(d), { ex: 2 * 86400 });
  return true;
}

// Pasa a Google lo pendiente. Un solo servidor a la vez; si se corta a medias, repetirlo no duplica.
async function empuja(redis, casa, R, cfg, zona, l) {
  const ks = listos(R).slice(0, 40), id = huellaDe(casa);
  if (!ks.length || !(await redis.set("goog-ocupado:" + id, "1", { ex: 60, nx: true }))) return false;
  try {
    const antes = await anota(redis, casa, R, ks);
    const { hechos } = await llama(cfg, { que: "guarda", zona, cosas: ks.map((k) => alDia({ k, crea: k.startsWith("evento/"), ...(antes[k.slice(7)] ? { otra: true } : {}), ...R[k].v }, l)) });
    // Solo se quita lo que nadie haya vuelto a tocar mientras tanto.
    const bien = (hechos || []).filter((k) => ks.includes(k));
    await hecho(redis, casa, R, bien);
    return bien.length === ks.length;
  } finally { await redis.del("goog-ocupado:" + id); }
}

export async function eventosDe(redis, casa, R, { forzar = false } = {}) {
  const cfg = val(R, "cfg/google");
  if (cfg?.movil) return (mismas(casa) || (await guardadas(redis, casa)))?.eventos || []; // lo último que dejó el móvil
  if (!cfg?.clave) return [];
  const id = huellaDe(casa), zona = val(R, "cfg/zona", "Europe/Madrid"), pend = listos(R).length > 0, ya = !forzar && !pend && mismas(casa);
  if (ya && Date.now() - ya.t < FRESCO) return ya.eventos;
  const a = await guardadas(redis, casa); // antes de molestar a Google, por si otra función acaba de hacerlo
  if (a?.mal > Date.now() && !forzar) return a.eventos;
  if (a && !forzar && !pend && Date.now() - a.t < FRESCO) return a.eventos;
  try {
    const queda = pend && !(await empuja(redis, casa, R, cfg, zona, a?.eventos));
    const hoy = iso(new Date()), { eventos } = await llama(cfg, { que: "lee", desde: masDias(hoy, -35), hasta: masDias(hoy, 120), zona });
    const l = eventos.slice(0, 1500);
    await deja(redis, id, { t: Date.now(), eventos: l, ...(queda ? { mal: Date.now() + 120e3 } : {}) });
    await fantasmas(redis, casa, R, () => l);
    return l;
  } catch (e) {
    if (forzar) throw e;
    await deja(redis, id, { t: 0, eventos: [], ...a, mal: Date.now() + 120e3 }); // no insiste durante dos minutos, aunque haya algo pendiente
    return a?.eventos || [];
  }
}

// ── El móvil como puente ────────────────────────────────────────────────────
const CERCA = 120, DIA = 86400e3;
// Con la app en dos móviles, solo uno hace de puente: si no, cada uno crearía lo suyo, y el número de un evento (g) solo vale en el móvil que lo dio.
// Es el último que se conectó, o el otro si ese lleva un día sin aparecer. quien: el modelo, que es lo único que se sabe de él.
const puente = (redis, casa) => leeJ(redis, "goog-movil:" + huellaDe(casa));
const suyo = (p, quien) => !p || !quien || p.q === quien;
export async function pideMovil(R, { redis, casa, quien, espera = 0 } = {}) {
  const cfg = val(R, "cfg/google");
  if (!cfg?.movil) return { conectado: false };
  const hoy = iso(new Date()), da = (cosas) => ({ conectado: true, zona: val(R, "cfg/zona", "Europe/Madrid"), desde: masDias(hoy, -35), hasta: masDias(hoy, 400), cosas });
  const cosas = () => listos(R, espera).slice(0, 40).map((k) => ({ k, t: R[k].t, crea: k.startsWith("evento/"), ...R[k].v }));
  if (!redis) return da(cosas());
  const id = huellaDe(casa), p = await puente(redis, casa), ahora = Date.now(), deOtro = [];
  if (!suyo(p, quien)) {
    if (p.m === cfg.movil && ahora - p.t < DIA) { const x = da([]); return { ...x, hasta: x.desde }; } // sin días que mirar: así, si un día le toca, su lista le sale nueva y la manda
    deOtro.push(...pendientesGoogle(R).filter((k) => k.startsWith("gcambio/")));
  }
  const cambio = suyo(p, quien) ? p?.cambio : ahora;
  if (quien) await redis.set("goog-movil:" + id, JSON.stringify({ q: quien, m: cfg.movil, t: ahora, ...(cambio ? { cambio } : {}) }));
  const lista = async () => { const x = await leeJ(redis, "goog:" + id); return !cambio || x?.q === quien ? x?.eventos : undefined; }, l = pendientesGoogle(R).some((k) => k.startsWith("gcambio/")) ? await lista() : undefined;
  // Recién cambiado de móvil, otra pantalla puede mandar aún un número del anterior: solo pasa si es justo el evento que enseñaba.
  if (ahora - cambio < DIA) deOtro.push(...pendientesGoogle(R).filter((k) => k.startsWith("gcambio/") && !l?.some((e) => e.g === R[k].v.g && e.ini === R[k].v.ini)));
  if (deOtro.length) await escribeCasa(redis, casa, Object.fromEntries(deOtro.map((k) => [k, null])), R, 0);
  if (deOtro.length || (await fantasmas(redis, casa, R, lista))) R = await leeCasa(redis, casa);
  const van = cosas();
  await anota(redis, casa, R, van.map((x) => x.k));
  return da(van.map((x) => alDia(x, l)));
}
const texto = (x, n = 200) => (typeof x === "string" ? x.slice(0, n) : null), FECHA = /^\d{4}-\d\d-\d\d$/, HORA = /^\d\d:\d\d$/;
const limpio = (e) => (!e || !FECHA.test(e.fecha) || !FECHA.test(e.finFecha) || !Number.isSafeInteger(e.ini) ? [] : [{ id: texto(e.id, 60), g: texto(e.g, 30), cal: texto(e.cal, 30), ini: e.ini, n: texto(e.n) || "(Sin título)", fecha: e.fecha, hora: HORA.test(e.hora) ? e.hora : null, fin: HORA.test(e.fin) ? e.fin : null, finFecha: e.finFecha, ...(texto(e.lugar) ? { lugar: texto(e.lugar) } : {}), ...(e.serie ? { serie: true } : {}), ...(e.solo ? { solo: true } : {}), ...(texto(e.de, 60) ? { de: texto(e.de, 60) } : {}) }]);
export async function dejaMovil(redis, casa, R, { hechos, eventos }, quien) {
  if (!val(R, "cfg/google")?.movil) return { conectado: false };
  if (!Array.isArray(eventos) || !Array.isArray(hechos)) throw fallo("json");
  if (!suyo(await puente(redis, casa), quien)) return { conectado: true };
  // De lo lejano, una vez cada cosa: lo que se repite llenaría la lista.
  const corte = masDias(iso(new Date()), CERCA), vistos = new Set(), l = eventos.slice(0, 1500).flatMap(limpio).filter((e) => { const ya = vistos.has(e.g); vistos.add(e.g); return !ya || !e.serie || e.fecha <= corte; });
  await deja(redis, huellaDe(casa), { t: Date.now(), eventos: l, ...(quien ? { q: quien } : {}) });
  // Si lo has vuelto a tocar mientras el móvil lo apuntaba, se queda para la siguiente vuelta.
  await hecho(redis, casa, R, hechos.filter((h) => /^(evento|gcambio)\//.test(h?.k) && R[h.k]?.v && R[h.k].t === h.t).map((h) => h.k));
  await fantasmas(redis, casa, R, () => l);
  return { conectado: true };
}
