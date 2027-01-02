// Guarda la casa en Redis. Un hash por casa: clave -> "t|rev|json".
// La llave de la casa (128 bits) es la contraseña; en Redis solo queda su huella.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import qrcode from "qrcode-generator";
import { gunzipSync, gzipSync } from "node:zlib";
import { cabe, fusiona, val } from "./registros.js";
import { reparte } from "./series.js";

// Una sola casa: cuando la tuya existe, nadie que encuentre la dirección puede crear otra ni gastar tu Claude.
const MAX_CASAS = +process.env.MAX_CASAS || 1, MAX_CAMBIOS = 300, MAX_CLAVES = 30000;
// El reloj no tiene la llave, solo la huella. Es una clase para que nadie pueda colarla desde fuera en un JSON.
class PorHuella { constructor(id) { this.id = id; } }
export const casaDe = (id) => new PorHuella(id);
const huella = (s) => (s instanceof PorHuella ? s.id : createHash("sha256").update(String(s)).digest("hex"));
const LLAVE = /^[a-f0-9]{32}$/, CODIGO = /^\d{6}$/;

// Atómico: aplica los cambios que ganan y devuelve lo que ha cambiado desde `desde`. Con la casa llena, lo nuevo que no entra vuelve vacío.
// Entre dos cosas generadas solas (t = 1) se queda la primera: un aparato recién llegado no cambia el menú de la semana.
// Upstash cobra cada redis.call de dentro: se leen y se escriben todos de una vez, sean 3 o 300. Y si quien escribe ya estaba al día, lo nuevo es solo lo suyo: no hace falta recorrer la casa entera.
export const LUA = `
local h, r = KEYS[1], KEYS[2]
local rev = tonumber(redis.call('GET', r) or '0')
local desde, n = tonumber(ARGV[1]), tonumber(ARGV[2])
local antes, uso, fuera = rev, {}, {}
if n > 0 then
  local ks, nueva, hay = {}, rev + 1, nil
  for i = 0, n - 1 do ks[i + 1] = ARGV[3 + i*3] end
  local as = redis.call('HMGET', h, unpack(ks))
  for i = 0, n - 1 do
    local t, v, a = tonumber(ARGV[4 + i*3]), ARGV[5 + i*3], as[i + 1]
    local gana = true
    if a then
      local at, _, av = string.match(a, '^(%d+)|(%d+)|(.*)$')
      at = tonumber(at)
      gana = t > at or (t == at and t > 1 and v > av)
    else
      hay = hay or redis.call('HLEN', h)
      if hay >= ${MAX_CLAVES} then gana = false; fuera[#fuera+1] = ks[i + 1]; fuera[#fuera+1] = '' else hay = hay + 1 end
    end
    if gana then uso[#uso+1] = ks[i + 1]; uso[#uso+1] = string.format('%.0f', t) .. '|' .. nueva .. '|' .. v end
  end
  if #uso > 0 then rev = nueva; redis.call('HSET', h, unpack(uso)); redis.call('SET', r, rev) end
end
local out = {tostring(rev)}
for i = 1, #fuera do out[#out+1] = fuera[i] end
if desde == antes then
  for i = 1, #uso do out[#out+1] = uso[i] end
elseif desde ~= rev then
  local all = redis.call('HGETALL', h)
  for i = 1, #all, 2 do
    local cr = tonumber(string.match(all[i+1], '^%d+|(%d+)|'))
    if cr > desde or desde > rev then out[#out+1] = all[i]; out[#out+1] = all[i+1] end
  end
end
return out`;

const vistas = new Set(); // ahorra una consulta por sincronización mientras la función sigue viva

// ¿Existe esta casa? Para quien solo necesita saber eso: no lee nada más.
export async function hayCasa(redis, c) {
  if (!(c instanceof PorHuella) && (typeof c !== "string" || !LLAVE.test(c))) return false;
  const h = huella(c);
  if (!vistas.has(h) && (await redis.sismember("casas", h))) vistas.add(h);
  return vistas.has(h);
}

const DURA = 600, PASE = 300;
// La red desde la que se pide, sin guardar la dirección. En IPv6 cada aparato tiene la suya: lo común de una casa son los cuatro primeros grupos.
export const lugar = (ip) => `cerca:${huella("red " + (ip.includes(":") ? grupos(ip) : ip))}`;
const grupos = (ip) => { const [a, b = ""] = ip.toLowerCase().split("::"), x = a.split(":").filter(Boolean), y = b.split(":").filter(Boolean); return [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill("0"), ...y].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":"); };
const par = (s) => { try { const a = JSON.parse(s); return a?.h ? a : null; } catch { return null; } };
async function esperando(redis, k, ahora) {
  const o = (await redis.hgetall(k)) || [], l = Array.isArray(o) ? o.flatMap((x, i) => (i % 2 ? [] : [[x, o[i + 1]]])) : Object.entries(o); // Upstash, sin traducir, da una lista seguida
  return l.map(([codigo, x]) => ({ codigo, ...JSON.parse(x) })).filter((x) => ahora - x.t < DURA * 1e3).sort((a, b) => b.t - a.t);
}
// El dibujo para la cámara, ya hecho: la tele solo tiene que pintarlo.
export function qr(texto) {
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { const de = x; while (x < n && q.isDark(y, x)) x++; d += `M${de} ${y}h${x - de}v1h${de - x}z`; }
  return { n, d };
}

// red: desde dónde llega (ip) y la dirección de la app (origen). Lo pone api/casa.js, nunca quien pregunta.
export async function atiende(redis, b, ahora = Date.now(), red = {}) {
  const mal = (error, status = 400) => ({ status, body: { error } });
  const existe = (c) => hayCasa(redis, c);

  switch (b?.accion) {
    case "hola": return { status: 200, body: { claude: !!process.env.ANTHROPIC_API_KEY, casas: await redis.scard("casas") } };
    case "crear": {
      if ((await redis.scard("casas")) >= MAX_CASAS) return mal("no-caben-mas-casas", 403);
      const casa = randomBytes(16).toString("hex");
      await redis.sadd("casas", huella(casa));
      return { status: 200, body: { casa } };
    }
    case "sync": {
      if (!(await existe(b.casa))) return mal("casa-no-existe", 404);
      const c = Object.entries(b.cambios || {});
      if (c.length > MAX_CAMBIOS) return mal("demasiados-cambios", 413);
      const args = [];
      for (const [k, r] of c) {
        if (!cabe(k, r)) return mal("cambio-no-valido");
        args.push(k, String(Math.min(r.t, ahora + 60000)), JSON.stringify(r.v ?? null)); // un reloj adelantado no gana para siempre
      }
      const id = huella(b.casa), desde = Number.isSafeInteger(b.desde) ? b.desde : 0;
      // Casi todas las vueltas son para nada: con mirar el número de la última escritura basta. Solo si es el mismo; con cualquier otro, decide el guion.
      if (!c.length && desde && +(await redis.get(`rev:${id}`)) === desde) return { status: 200, body: { rev: desde, hora: ahora, cambios: {} } };
      if (!c.length && !desde) { const a = await alDia(redis, id); return { status: 200, body: { rev: a.rev, hora: ahora, cambios: a.C } }; }
      const { rev, cambios, llena } = await guion(redis, id, desde, c.length, args);
      return { status: 200, body: { rev, hora: ahora, cambios, ...(llena.length && { llena }) } };
    }
    // Unir un aparato. El nuevo (tele o móvil) pide un código; el tuyo lo ve solo si están en la misma red, o lo abre con la cámara, y dice que sí.
    // Sin ese sí nadie entra: la llave solo la recoge quien guarda el secreto del código.
    case "codigo": {
      const secreto = randomBytes(16).toString("hex"), cerca = red.ip && lugar(red.ip), que = b.que === "movil" ? "movil" : "tele";
      if (cerca) { const l = await esperando(redis, cerca, ahora); if (l.length >= 12) return mal("prueba-otra-vez", 503); }
      const codigo = String(randomInt(0, 1e6)).padStart(6, "0");
      if (!(await redis.set(`par:${codigo}`, JSON.stringify({ h: huella(secreto), cerca: cerca || null }), { ex: DURA, nx: true }))) return mal("prueba-otra-vez", 503);
      if (cerca) { await redis.hset(cerca, { [codigo]: JSON.stringify({ que, t: ahora }) }); await redis.expire(cerca, DURA); }
      return { status: 200, body: { codigo, secreto, dura: DURA, ...(red.origen && { qr: qr(`${red.origen}/#unir-${codigo}${que === "movil" ? "-movil" : ""}`) }) } };
    }
    case "cerca": {
      if (!(await existe(b.casa))) return mal("casa-no-existe", 404);
      return { status: 200, body: { l: red.ip ? (await esperando(redis, lugar(red.ip), ahora)).slice(0, 3) : [] } };
    }
    case "unir": {
      if (!CODIGO.test(b.codigo) || !(await existe(b.casa))) return mal("casa-no-existe", 404);
      const a = par(await redis.get(`par:${b.codigo}`));
      if (!a || a.casa) return mal("codigo-caducado", 404);
      await redis.set(`par:${b.codigo}`, JSON.stringify({ ...a, casa: b.casa }), { ex: 120 });
      if (a.cerca) await redis.hdel(a.cerca, b.codigo);
      return { status: 200, body: { ok: true } };
    }
    case "esperar": {
      if (!CODIGO.test(b.codigo) || !LLAVE.test(b.secreto)) return mal("codigo-caducado", 404);
      const a = par(await redis.get(`par:${b.codigo}`));
      if (!a || !timingSafeEqual(Buffer.from(a.h), Buffer.from(huella(b.secreto)))) return mal("codigo-caducado", 404);
      if (a.casa) await redis.del(`par:${b.codigo}`);
      return { status: 200, body: { casa: a.casa || null } };
    }
    // El aparato nuevo ya no espera (ha entrado de otra forma o ha cerrado): su número deja de salir en el tuyo.
    case "olvida": {
      const k = `par:${b.codigo}`, a = CODIGO.test(b.codigo) && LLAVE.test(b.secreto) ? par(await redis.get(k)) : null;
      if (!a || !timingSafeEqual(Buffer.from(a.h), Buffer.from(huella(b.secreto)))) return mal("codigo-caducado", 404);
      await redis.del(k); if (a.cerca) await redis.hdel(a.cerca, b.codigo);
      return { status: 200, body: { ok: true } };
    }
    // Un pase para un móvil nuevo: vale una vez y cinco minutos. Una foto del dibujo no sirve después.
    case "pase": {
      if (!(await existe(b.casa))) return mal("casa-no-existe", 404);
      const pase = randomBytes(16).toString("hex");
      await redis.set(`pase:${huella(pase)}`, b.casa, { ex: PASE });
      const enlace = `${red.origen || ""}/#entra-${pase}`;
      return { status: 200, body: { dura: PASE, enlace, qr: qr(enlace) } };
    }
    case "entrar": {
      const casa = LLAVE.test(b.pase) ? await redis.getdel(`pase:${huella(b.pase)}`) : null;
      return casa ? { status: 200, body: { casa } } : mal("pase-caducado", 404);
    }
    default: return mal("accion");
  }
}

// ── La casa vista desde el servidor ─────────────────────────────────────────
// Se queda en memoria mientras la función sigue viva y solo pide lo nuevo: leerlo todo cada vez gastaría el plan gratis.
const vivas = new Map(); // id → { rev, C, R, g }: lo que había en la revisión `rev`, tal como está escrito (C) y con las series juntas (R), y la huella del calendario guardado (servidor-google.js)
export const huellaDe = huella;
async function guion(redis, id, desde, n, args) {
  const out = await redis.eval(LUA, [`casa:${id}`, `rev:${id}`], [String(desde), String(n), ...args]), cambios = {}, llena = [];
  for (let i = 1; i < out.length; i += 2) { if (!out[i + 1]) { llena.push(out[i]); continue; } const m = String(out[i + 1]).match(/^(\d+)\|\d+\|([\s\S]*)$/); cambios[out[i]] = { t: +m[1], v: JSON.parse(m[2]) }; }
  return { rev: +out[0], cambios, llena };
}
// Una función recién despierta no tiene nada en memoria. Parte de la base (la casa entera comprimida, con su revisión; la deja la copia de cada día) y pide solo lo de después.
// Da igual lo vieja que sea: lo que falta se pide siempre, y un borrado también es un cambio. Si no está o no se entiende, se lee todo.
function deBase(x) { try { const a = JSON.parse(gunzipSync(Buffer.from(x, "base64")).toString()); return a.rev > 0 && a.C ? { rev: a.rev, C: a.C, R: fusiona({}, a.C) } : null; } catch { return null; } }
export async function guardaBase(redis, casa) { const a = vivas.get(huella(casa)); if (a?.rev) await redis.set("base:" + huella(casa), gzipSync(JSON.stringify({ rev: a.rev, C: a.C })).toString("base64")); }
async function alDia(redis, id) {
  const ya = vivas.get(id), [rev, g, base] = await redis.mget("rev:" + id, "googv:" + id, ...(ya ? [] : ["base:" + id]));
  const a = ya || (base && deBase(base)) || { rev: 0, C: {}, R: {} }, n = { ...a, g };
  if (+rev !== a.rev) { const x = await guion(redis, id, a.rev, 0, []); const de = x.rev < a.rev ? { C: {}, R: {} } : a; n.rev = x.rev; n.C = { ...de.C, ...x.cambios }; n.R = fusiona(de.R, x.cambios); }
  vivas.set(id, n);
  if (vivas.size > MAX_CASAS) vivas.delete(vivas.keys().next().value);
  return n;
}
export const huellaCitas = (casa) => vivas.get(huella(casa))?.g;
export async function leeCasa(redis, casa) {
  if (!(await hayCasa(redis, casa))) return null;
  const { R } = await alDia(redis, huella(casa));
  process.env.TZ = val(R, "cfg/zona", "Europe/Madrid"); // «hoy» es el de tu casa, no el del servidor
  return R;
}
export async function escribeCasa(redis, casa, cambios, R, ahora = Date.now()) { // con ahora = 0, un cambio posterior tuyo siempre gana
  const id = huella(casa), a = vivas.get(id) || { rev: 0, C: {}, R: {} };
  const con = Object.fromEntries(Object.entries(reparte(R, cambios)).map(([k, v]) => [k, { v, t: Math.max(ahora, (R[k]?.t || 0) + 1) }]));
  const r = await atiende(redis, { accion: "sync", casa, desde: a.rev, cambios: con });
  if (r.status !== 200) throw new Error(r.body.error);
  vivas.set(id, { ...a, rev: r.body.rev, C: { ...a.C, ...r.body.cambios }, R: fusiona(a.R, r.body.cambios) });
  if (r.body.llena) throw new Error("casa-llena");
  return con;
}
