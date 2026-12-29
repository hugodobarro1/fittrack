// Guarda la casa en Redis. Un hash por casa: clave -> "t|rev|json".
// La llave de la casa (128 bits) es la contraseña; en Redis solo queda su huella.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { fusiona, val } from "./registros.js";

// Una sola casa: cuando la tuya existe, nadie que encuentre la dirección puede crear otra ni gastar tu Claude.
const MAX_CASAS = +process.env.MAX_CASAS || 1, MAX_CAMBIOS = 300, MAX_VALOR = 30000, MAX_CLAVES = 30000;
// El reloj no tiene la llave, solo la huella. Es una clase para que nadie pueda colarla desde fuera en un JSON.
class PorHuella { constructor(id) { this.id = id; } }
export const casaDe = (id) => new PorHuella(id);
const huella = (s) => (s instanceof PorHuella ? s.id : createHash("sha256").update(String(s)).digest("hex"));
const LLAVE = /^[a-f0-9]{32}$/, CODIGO = /^\d{6}$/;

// Atómico: aplica los cambios que ganan y devuelve lo que ha cambiado desde `desde`.
export const LUA = `
local h, r = KEYS[1], KEYS[2]
local rev = tonumber(redis.call('GET', r) or '0')
local n = tonumber(ARGV[2])
if n > 0 then
  local nueva, uso = rev + 1, false
  for i = 0, n - 1 do
    local k, t, v = ARGV[3 + i*3], tonumber(ARGV[4 + i*3]), ARGV[5 + i*3]
    local a = redis.call('HGET', h, k)
    local gana = true
    if a then
      local at, _, av = string.match(a, '^(%d+)|(%d+)|(.*)$')
      at = tonumber(at)
      gana = t > at or (t == at and v > av)
    elseif redis.call('HLEN', h) >= ${MAX_CLAVES} then gana = false end
    if gana then redis.call('HSET', h, k, string.format('%.0f', t) .. '|' .. nueva .. '|' .. v); uso = true end
  end
  if uso then rev = nueva; redis.call('SET', r, rev) end
end
local out = {tostring(rev)}
if tonumber(ARGV[1]) ~= rev then
  local all = redis.call('HGETALL', h)
  for i = 1, #all, 2 do
    local cr = tonumber(string.match(all[i+1], '^%d+|(%d+)|'))
    if cr > tonumber(ARGV[1]) or tonumber(ARGV[1]) > rev then out[#out+1] = all[i]; out[#out+1] = all[i+1] end
  end
end
return out`;

const vistas = new Set(); // ahorra una consulta por sincronización mientras la función sigue viva

export async function atiende(redis, b, ahora = Date.now()) {
  const mal = (error, status = 400) => ({ status, body: { error } });
  const existe = async (c) => {
    if (!(c instanceof PorHuella) && (typeof c !== "string" || !LLAVE.test(c))) return false;
    const h = huella(c);
    if (!vistas.has(h) && (await redis.sismember("casas", h))) vistas.add(h);
    return vistas.has(h);
  };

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
        const v = JSON.stringify(r?.v ?? null);
        if (k.length > 200 || v.length > MAX_VALOR || !Number.isSafeInteger(r?.t) || r.t < 0) return mal("cambio-no-valido");
        args.push(k, String(Math.min(r.t, ahora + 60000)), v); // un reloj adelantado no gana para siempre
      }
      const id = huella(b.casa);
      const out = await redis.eval(LUA, [`casa:${id}`, `rev:${id}`], [String(Number.isSafeInteger(b.desde) ? b.desde : 0), String(c.length), ...args]);
      const cambios = {};
      for (let i = 1; i < out.length; i += 2) { const m = String(out[i + 1]).match(/^(\d+)\|\d+\|([\s\S]*)$/); cambios[out[i]] = { t: +m[1], v: JSON.parse(m[2]) }; }
      return { status: 200, body: { rev: +out[0], cambios } };
    }
    // Unir una tele: ella pide un código, tú lo confirmas en el móvil y ella recoge la llave.
    case "codigo": {
      const codigo = String(randomInt(0, 1e6)).padStart(6, "0"), secreto = randomBytes(16).toString("hex");
      const ok = await redis.set(`par:${codigo}`, `${huella(secreto)}|`, { ex: 600, nx: true });
      return ok ? { status: 200, body: { codigo, secreto } } : mal("prueba-otra-vez", 503);
    }
    case "unir": {
      if (!CODIGO.test(b.codigo) || !(await existe(b.casa))) return mal("casa-no-existe", 404);
      const a = await redis.get(`par:${b.codigo}`);
      if (!a || !String(a).endsWith("|")) return mal("codigo-caducado", 404);
      await redis.set(`par:${b.codigo}`, a + b.casa, { ex: 120 });
      return { status: 200, body: { ok: true } };
    }
    case "esperar": {
      if (!CODIGO.test(b.codigo) || !LLAVE.test(b.secreto)) return mal("codigo-caducado", 404);
      const a = await redis.get(`par:${b.codigo}`);
      if (!a) return mal("codigo-caducado", 404);
      const [h, casa] = String(a).split("|");
      if (!timingSafeEqual(Buffer.from(h), Buffer.from(huella(b.secreto)))) return mal("codigo-caducado", 404);
      if (casa) await redis.del(`par:${b.codigo}`);
      return { status: 200, body: { casa: casa || null } };
    }
    default: return mal("accion");
  }
}

// ── La casa vista desde el servidor ─────────────────────────────────────────
// Se queda en memoria mientras la función sigue viva y solo pide lo nuevo: leerlo todo cada vez gastaría el plan gratis.
const vivas = new Map();
export const huellaDe = huella;
export async function leeCasa(redis, casa) {
  const id = huella(casa), a = vivas.get(id) || { rev: 0, R: {} };
  const r = await atiende(redis, { accion: "sync", casa, desde: a.rev });
  if (r.status !== 200) return null;
  const R = r.body.rev < a.rev ? r.body.cambios : fusiona(a.R, r.body.cambios);
  vivas.set(id, { rev: r.body.rev, R });
  if (vivas.size > MAX_CASAS) vivas.delete(vivas.keys().next().value);
  process.env.TZ = val(R, "cfg/zona", "Europe/Madrid"); // «hoy» es el de tu casa, no el del servidor
  return R;
}
export async function escribeCasa(redis, casa, cambios, R, ahora = Date.now()) { // con ahora = 0, un cambio posterior tuyo siempre gana
  const id = huella(casa), a = vivas.get(id) || { rev: 0, R: {} };
  const con = Object.fromEntries(Object.entries(cambios).map(([k, v]) => [k, { v, t: Math.max(ahora, (R[k]?.t || 0) + 1) }]));
  const r = await atiende(redis, { accion: "sync", casa, desde: a.rev, cambios: con });
  if (r.status !== 200) throw new Error(r.body.error);
  vivas.set(id, { rev: r.body.rev, R: fusiona(a.R, r.body.cambios) });
  return con;
}
