// El permiso para que tu cuenta de Claude entre en la casa (OAuth 2.1 con PKCE). Se da desde la app, escribiendo un código:
// quien llegue a la página sin estar en tu móvil no puede pasar de ahí. Las fichas se guardan solo como huella.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { huellaDe, leeCasa } from "./servidor-casa.js";

const VUELTAS = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"], CLIENTE = "claude", AMBITO = "casa";
const HORA = 3600, MES = 30 * 86400, CODIGO = /^\d{6}$/, SECRETO = /^[a-f0-9]{64}$/;
const h = (x) => createHash("sha256").update(String(x)).digest("hex"), nuevo = () => randomBytes(32).toString("hex"), lee = async (r, k) => JSON.parse((await r.get(k)) || "null");
const j = (x, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store", "access-control-allow-origin": "*" } });
const mal = (error, status = 400) => j({ error }, status);

export const RUTA = "/api/mcp";
export const recurso = (o) => ({ resource: o + RUTA, authorization_servers: [o], scopes_supported: [AMBITO], bearer_methods_supported: ["header"], resource_name: "Hoy" });
export const servidor = (o) => ({ issuer: o, authorization_endpoint: o + "/api/permiso/entra", token_endpoint: o + "/api/permiso/ficha", registration_endpoint: o + "/api/permiso/alta", response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], scopes_supported: [AMBITO], authorization_response_iss_parameter_supported: true });

// Solo Claude puede apuntarse: cualquier otra dirección de vuelta se rechaza.
export function alta(b) {
  if (!Array.isArray(b?.redirect_uris) || !b.redirect_uris.length || !b.redirect_uris.every((u) => VUELTAS.includes(u))) return mal("invalid_redirect_uri");
  return j({ client_id: CLIENTE, client_name: String(b.client_name || "Claude").slice(0, 60), redirect_uris: b.redirect_uris, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: AMBITO }, 201);
}

export async function entra(redis, q, o) {
  const x = (k) => q.get(k) || "", red = x("redirect_uri");
  if (x("client_id") !== CLIENTE || !VUELTAS.includes(red)) return pagina("<h1>Este enlace no vale</h1><p>Vuelve a Claude y pulsa Conectar otra vez.</p>", 400);
  if (x("response_type") !== "code" || x("code_challenge_method") !== "S256" || !/^[\w-]{43}$/.test(x("code_challenge")) || (x("resource") && x("resource") !== o + RUTA)) return vuelve(red, { error: "invalid_request", state: x("state"), iss: o });
  // Si el móvil recarga la página al volver de la app, sigue valiendo el mismo código. Con él no basta: hace falta el verificador, que solo tiene Claude.
  const kr = "permiso-r:" + h(x("code_challenge") + "|" + x("state")), ya = await lee(redis, kr);
  if (ya && (await redis.get("permiso:" + ya.c))) return pagina(cuerpo(ya.c, ya.secreto), 200, true);
  const secreto = nuevo(), datos = JSON.stringify({ s: h(secreto), red, est: x("state").slice(0, 8000), reto: x("code_challenge") });
  for (let i = 0; i < 5; i++) {
    const c = String(randomInt(0, 1e6)).padStart(6, "0");
    if (await redis.set("permiso:" + c, datos, { ex: 900, nx: true })) { await redis.set(kr, JSON.stringify({ c, secreto }), { ex: 900 }); return pagina(cuerpo(c, secreto), 200, true); }
  }
  return pagina("<h1>Prueba otra vez</h1><p>No se ha podido crear el código.</p>", 503);
}
const vuelve = (red, x) => { const u = new URL(red); for (const k in x) if (x[k]) u.searchParams.set(k, x[k]); return new Response(null, { status: 302, headers: { location: u.href, "cache-control": "no-store" } }); };

// Desde la app: tú dices que sí.
export async function acepta(redis, b) {
  if (!CODIGO.test(b.codigo) || !b.casa || !(await leeCasa(redis, b.casa))) return mal("casa-no-existe", 404);
  const k = "permiso:" + b.codigo, a = await lee(redis, k);
  if (!a || a.id) return mal("codigo-caducado", 404);
  const id = huellaDe(b.casa);
  await redis.set("mcp:" + id, JSON.stringify({ g: nuevo().slice(0, 16), desde: Date.now() }), { nx: true });
  await redis.set(k, JSON.stringify({ ...a, id }), { ex: 900 });
  return j({ ok: true });
}
export async function conexion(redis, b) {
  if (!b.casa || !(await leeCasa(redis, b.casa))) return mal("casa-no-existe", 404);
  const k = "mcp:" + huellaDe(b.casa);
  if (b.corta) await redis.del(k); // sin ella, ninguna ficha sirve
  const m = await lee(redis, k);
  return j({ desde: m?.desde || null, lista: !!m?.lista, vuelto: !!m?.vuelto });
}
// La página pregunta si ya has dicho que sí, y entonces vuelve a Claude con un código de un solo uso.
export async function mira(redis, b, o) {
  if (!CODIGO.test(b.codigo) || !SECRETO.test(b.secreto)) return mal("codigo-caducado", 404);
  const a = await lee(redis, "permiso:" + b.codigo);
  if (!a || !timingSafeEqual(Buffer.from(a.s), Buffer.from(h(b.secreto)))) return mal("codigo-caducado", 404);
  if (!a.id) return j({});
  const c = nuevo();
  await redis.set("permiso-c:" + h(c), JSON.stringify({ id: a.id, red: a.red, reto: a.reto }), { ex: 600 });
  await redis.del("permiso:" + b.codigo);
  const kc = "mcp:" + a.id, con = await lee(redis, kc);
  if (con && !con.lista) await redis.set(kc, JSON.stringify({ ...con, vuelto: Date.now() })); // ya está de vuelta en Claude: lo que falle desde aquí es de allí
  return j({ ir: vuelve(a.red, { code: c, state: a.est, iss: o }).headers.get("location") });
}

async function reparte(redis, id, g) {
  const a = nuevo(), r = nuevo();
  await redis.set("ficha:" + h(a), JSON.stringify({ id, g, t: "a" }), { ex: HORA });
  await redis.set("ficha:" + h(r), JSON.stringify({ id, g, t: "r" }), { ex: 6 * MES });
  return j({ access_token: a, token_type: "Bearer", expires_in: HORA, refresh_token: r, scope: AMBITO });
}
export async function ficha(redis, q, o) {
  if (q.get("client_id") && q.get("client_id") !== CLIENTE) return mal("invalid_client", 401);
  if (q.get("resource") && q.get("resource") !== o + RUTA) return mal("invalid_target");
  if (q.get("grant_type") === "authorization_code") {
    const k = "permiso-c:" + h(q.get("code") || ""), a = await lee(redis, k);
    if (!a || !(await redis.del(k))) return mal("invalid_grant"); // de un solo uso: solo pasa quien lo borra
    const reto = createHash("sha256").update(q.get("code_verifier") || "").digest("base64url"), m = await lee(redis, "mcp:" + a.id);
    if (reto !== a.reto || q.get("redirect_uri") !== a.red || !m) return mal("invalid_grant");
    await redis.set("mcp:" + a.id, JSON.stringify({ ...m, lista: Date.now() })); // Claude ya tiene su ficha: ahora sí está conectada
    return reparte(redis, a.id, m.g);
  }
  if (q.get("grant_type") === "refresh_token") {
    const k = "ficha:" + h(q.get("refresh_token") || ""), a = await lee(redis, k), m = a?.t === "r" && (await lee(redis, "mcp:" + a.id));
    if (!m || m.g !== a.g) return mal("invalid_grant");
    await redis.expire(k, 300); // se renueva; la vieja vale un rato por si la respuesta se pierde
    return reparte(redis, a.id, a.g);
  }
  return mal("unsupported_grant_type");
}
// → la huella de la casa a la que da paso, o null
export async function deQuien(redis, req) {
  const t = (req.headers.get("authorization") || "").match(/^Bearer ([a-f0-9]{64})$/i)?.[1], a = t && (await lee(redis, "ficha:" + h(t)));
  if (a?.t !== "a") return null;
  return (await lee(redis, "mcp:" + a.id))?.g === a.g ? a.id : null;
}

// ── La página del código ────────────────────────────────────────────────────
// Android puede abrir esta página dentro de la app instalada. Ahí está la llave de la casa: basta un botón, y se termina en el navegador donde se empezó.
const cuerpo = (c, secreto) => `<h1>Conectar con Claude</h1><div id="n"><p>Abre tu app Hoy, entra en Ajustes, busca «Tu cuenta de Claude» y escribe este código:</p><p class="c">${c.slice(0, 3)} ${c.slice(3)}</p></div>
<div id="d" hidden><p>Tu cuenta de Claude quiere entrar en tu app. Autorízalo solo si acabas de pulsar Conectar.</p><button id="s">Autorizar</button></div>
<div id="v" hidden><p>Autorizado. Falta terminar en el navegador donde pulsaste Conectar:</p><a class="b" id="vb">Terminar en Brave</a><a class="b o" id="vc">Terminar en Chrome</a></div>
<p id="e"><b>Después vuelve a esta página</b>: termina sola en cuanto la mires.</p><p class="f">Podrá ver y cambiar tus comidas, entrenos, agenda y compra. Lo que cambie se puede deshacer, y puedes cortarlo cuando quieras. Si no lo has pedido tú, cierra esta página.</p>
<script nonce="@@">(${guion})("${c}","${secreto}")</script>`;
const guion = `function(c,secreto){
var fin=false,casa=null,$=function(i){return document.getElementById(i)},e=$("e");
try{casa=JSON.parse(localStorage.getItem("hoy:casa:este-aparato")||"{}").casa}catch(x){}
function pide(r,b){return fetch("/api/permiso/"+r,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)}).then(function(r){return r.json()})}
function caduca(){fin=true;$("d").hidden=true;e.textContent="El código ha caducado. Vuelve a Claude y pulsa Conectar otra vez."}
function en(u,p){return "intent://"+u.replace(/^https:[/][/]/,"")+"#Intent;scheme=https;package="+p+";S.browser_fallback_url="+encodeURIComponent(u)+";end"}
function acaba(u){fin=true;
if(/Android/.test(navigator.userAgent)&&matchMedia("(display-mode: standalone)").matches){$("n").hidden=$("d").hidden=e.hidden=true;$("vb").href=en(u,"com.brave.browser");$("vc").href=en(u,"com.android.chrome");$("v").hidden=false}
else{e.textContent="Hecho. Volviendo a Claude…";location.replace(u)}}
function m(){if(fin||document.hidden)return;pide("mira",{codigo:c,secreto:secreto}).then(function(x){if(fin)return;if(x.ir)acaba(x.ir);else if(x.error==="codigo-caducado")caduca()}).catch(function(){})}
if(casa){$("n").hidden=true;$("d").hidden=false;e.textContent="";$("s").onclick=function(){var b=this;b.disabled=true;e.textContent="Un momento…";
pide("acepta",{codigo:c,casa:casa}).then(function(x){if(x.ok)m();else if(x.error==="codigo-caducado")caduca();else{$("d").hidden=true;$("n").hidden=false;e.textContent="Escribe el código en la app."}}).catch(function(){b.disabled=false;e.textContent="No hay conexión. Prueba otra vez."})}}
m();setInterval(m,2500);document.addEventListener("visibilitychange",m)}`;
function pagina(html, status = 200, guion = false) {
  const n = randomBytes(12).toString("base64");
  return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hoy, conectar con Claude</title><style nonce="${n}">body{font:17px/1.5 system-ui,sans-serif;color:#0b0b0b;background:#fff;max-width:440px;margin:0 auto;padding:48px 24px}h1{font-weight:400;font-size:38px;line-height:1.05;letter-spacing:-.04em}.c{font-size:58px;font-weight:300;letter-spacing:.02em;margin:26px 0;border-top:1px solid;border-bottom:1px solid;padding:16px 0}.f{color:#666;font-size:15px}[hidden]{display:none!important}button,.b{display:block;box-sizing:border-box;width:100%;font:inherit;text-align:center;text-decoration:none;color:#fff;background:#0b0b0b;border:1px solid #0b0b0b;border-radius:99px;padding:14px;margin:14px 0}.o{color:#0b0b0b;background:#fff}button:disabled{opacity:.5}</style>${html.replace("@@", n)}</html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "content-security-policy": `default-src 'none'; style-src 'nonce-${n}'; script-src ${guion ? `'nonce-${n}'` : "'none'"}; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'` } });
}
