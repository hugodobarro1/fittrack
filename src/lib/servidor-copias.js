// Las copias de seguridad, sin que nadie tenga que hacer nada:
// - Dentro: una foto de todo cada día, en el mismo almacén. Sirve para volver atrás de un toque.
// - Fuera: un repositorio privado de GitHub la pide cada noche. No lleva llave: GitHub firma quién es y aquí se comprueba.
import { createPublicKey, verify } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { guardaBase, huellaDe, leeCasa } from "./servidor-casa.js";
import { manda } from "./servidor-avisos.js";
import { masDias } from "./fecha.js";
import { DUENO_ID, PARA, REPOS } from "./copia-github.js";

const DIAS = 30, MESES = 24, AVISA = 4 * 864e5;
const diaDe = (ms) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ms);
// Ni la conexión con Google ni los cambios sueltos del calendario: volver a aplicarlos movería citas de hoy.
export const limpia = (R) => Object.fromEntries(Object.keys(R).filter((k) => !/^(cfg\/google|gcambio\/)/.test(k)).sort().map((k) => [k, R[k]]));

// Los últimos 30 días, y el primer día guardado de cada uno de los últimos 24 meses.
export function sobran(dias, hoy) {
  const l = [...dias].sort(), corte = masDias(hoy, -DIAS), primeros = [...new Map([...l].reverse().map((d) => [d.slice(0, 7), d])).values()].sort().slice(-MESES);
  return l.filter((d) => d <= corte && !primeros.includes(d));
}
// Guarda la de hoy si falta. → si la ha hecho
export async function foto(redis, casa, ahora = Date.now()) {
  const k = "copias:" + huellaDe(casa), hoy = diaDe(ahora);
  if (await redis.hexists(k, hoy)) return false;
  const R = await leeCasa(redis, casa), x = R && limpia(R);
  if (!x || !Object.keys(x).length) return false;
  await redis.hset(k, { [hoy]: gzipSync(JSON.stringify(x)).toString("base64") });
  await guardaBase(redis, casa);
  const fuera = sobran(await redis.hkeys(k), hoy);
  if (fuera.length) await redis.hdel(k, ...fuera);
  return true;
}
export const abreFoto = async (redis, casa, dia) => { const x = /^\d{4}-\d\d-\d\d$/.test(dia) && (await redis.hget("copias:" + huellaDe(casa), dia)); return x ? JSON.parse(gunzipSync(Buffer.from(x, "base64")).toString()) : null; };
export const estadoCopias = async (redis, casa) => { const [dias, u] = await Promise.all([redis.hkeys("copias:" + huellaDe(casa)), redis.get("copia-ult:" + huellaDe(casa))]); return { dias: dias.sort().reverse(), ultima: +u || null }; };

// Si la de fuera funcionaba y lleva días parada, se avisa una vez por semana: una copia que se para callada no sirve.
export async function vigila(redis, casa, ahora = Date.now(), envia) {
  const id = huellaDe(casa), u = +(await redis.get("copia-ult:" + id)) || 0;
  if (!u || ahora - u < AVISA || !(await redis.set("copia-aviso:" + id, "1", { ex: 7 * 86400, nx: true }))) return false;
  const n = await manda(redis, casa, { k: "copia", titulo: "La copia de seguridad se ha parado", texto: `La última en GitHub es de hace ${Math.floor((ahora - u) / 864e5)} días. Díselo al desarrollador.`, ir: "ajustes-app-copia" }, envia);
  if (!n) await redis.del("copia-aviso:" + id);
  return n > 0;
}

// ── Quién pide la copia de fuera ────────────────────────────────────────────
const EMISOR = "https://token.actions.githubusercontent.com";
let llaves = null;
async function llavesGithub(kid) {
  if (!llaves?.some((k) => k.kid === kid)) llaves = (await (await fetch(EMISOR + "/.well-known/jwks", { signal: AbortSignal.timeout(8000) })).json()).keys;
  return llaves.find((k) => k.kid === kid);
}
const parte = (x) => JSON.parse(Buffer.from(x, "base64url").toString());
// Solo vale la tarea de un repositorio del dueño, con su nombre, desde main y mientras sea privado: si se hiciera público, no sale ni un dato.
export async function esSuCopia(ficha, ahora = Date.now(), busca = llavesGithub) {
  try {
    const [a, b, c, mas] = String(ficha).split("."), { alg, kid } = parte(a), x = parte(b), s = ahora / 1000;
    if (mas !== undefined || alg !== "RS256" || x.iss !== EMISOR || x.aud !== PARA || !(x.exp > s - 30) || !(x.nbf < s + 60)) return false;
    if (String(x.repository_owner_id) !== DUENO_ID || !REPOS.includes(x.repository) || x.repository_visibility !== "private" || x.ref !== "refs/heads/main") return false;
    const jwk = await busca(kid);
    return !!jwk && verify("RSA-SHA256", Buffer.from(a + "." + b), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(c, "base64url"));
  } catch (e) { console.error("ficha", e.message); return false; }
}
