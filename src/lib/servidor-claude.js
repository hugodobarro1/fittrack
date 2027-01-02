// El equipo por dentro. Lee la casa, elige quién contesta, usa las herramientas y va mandando a la app lo que dice y lo que cambia.
// Nada se escribe aquí: los cambios los guarda la app, que puede deshacerlos.
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import { AGENTES, ARCHIVO, elige, instrucciones, MODOS } from "./agentes.js";
import { aplicaOrden, contexto, HERRAMIENTAS, memoria, ORDENA, usa } from "./claude-casa.js";
import "../data/catalogo.js"; // la biblioteca grande de ejercicios
import { fusiona, val } from "./registros.js";
import { iso } from "./fecha.js";

const VUELTAS = 10, MENSAJES = 16, FOTOS = 4;
const FORMATO = readFileSync(new URL("../../docs/plan.md", import.meta.url), "utf8").split("\n").slice(12).join("\n");

// Dólares por millón de fichas: entrada, salida, guardar en caché, leer de caché. platform.claude.com/docs/en/about-claude/pricing, 29 dic 2026.
const PRECIOS = { opus: [4, 20, 5, 0.2], sonnet: [2, 10, 2.5, 0.1], haiku: [0.1, 0.5, 0.125, 0.01] };
export function cuesta(u, modelo) {
  const p = PRECIOS[Object.keys(PRECIOS).find((k) => modelo?.includes(k))] || PRECIOS.opus;
  return ["input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"].reduce((a, k, i) => a + ((u?.[k] || 0) * p[i]) / 1e6, 0);
}
const topes = () => ({ mes: +process.env.CLAUDE_TOPE_MES || 12, dia: +process.env.CLAUDE_TOPE_DIA || 2 });
const pares = (x) => (Array.isArray(x) ? Object.fromEntries(x.flatMap((k, i) => (i % 2 ? [] : [[k, x[i + 1]]]))) : x || {});
export async function gasto(redis, d = new Date()) {
  const f = iso(d), [dia, mes] = await Promise.all([redis.get("gasto:" + f), redis.get("gasto:" + f.slice(0, 7))]), t = topes();
  return { dia: +dia || 0, mes: +mes || 0, topeDia: t.dia, topeMes: t.mes };
}
// En qué se va: { agente: { usd, n } }
export async function reparto(redis, d = new Date()) {
  const o = {};
  for (const [k, v] of Object.entries(pares(await redis.hgetall("gasto:por:" + iso(d).slice(0, 7))))) { const [a, q] = k.split(":"); (o[a] ||= { usd: 0, n: 0 })[q] = +v; }
  return o;
}
async function anota(redis, d, usd, quien, nuevo) {
  const f = iso(d), m = f.slice(0, 7), por = "gasto:por:" + m;
  await Promise.all([redis.incrbyfloat("gasto:" + f, usd), redis.incrbyfloat("gasto:" + m, usd), redis.hincrbyfloat(por, quien + ":usd", usd), nuevo && redis.hincrby(por, quien + ":n", 1)]);
  await Promise.all([redis.expire("gasto:" + f, 3 * 86400), redis.expire("gasto:" + m, 400 * 86400), redis.expire(por, 400 * 86400)]);
}
// Antes de cada llamada se aparta lo que podría costar: dos a la vez se ven la una a la otra y no pasan juntas el tope.
// Lo apartado se devuelve al acabar. Si el servidor muere a medias, caduca solo: no deja el tope gastado para todo el día.
const VA = "gasto:va", CADUCA = 330; // algo más de lo que puede durar api/claude.js
async function aparta(redis, d, modelo, tope) {
  const usd = cuesta({ cache_creation_input_tokens: 30000, output_tokens: tope }, modelo), va = +(await redis.incrbyfloat(VA, usd)) || 0;
  await redis.expire(VA, CADUCA);
  const devuelve = () => redis.incrbyfloat(VA, -usd), otras = Math.max(0, va - usd), g = await gasto(redis, d);
  const e = g.mes >= g.topeMes ? "tope-mes" : g.dia >= g.topeDia ? "tope-dia" : g.mes + otras >= g.topeMes || g.dia + otras >= g.topeDia ? "claude-ocupado" : null;
  if (e) await devuelve();
  return { e, devuelve };
}
// Lo de una respuesta cortada también se cobra. El recuento de salida llega al final: hasta entonces, a ojo por lo escrito.
const aMedias = (m) => m?.usage && { ...m.usage, output_tokens: Math.max(m.usage.output_tokens || 0, Math.ceil(JSON.stringify(m.content || "").length / 3)) };

const FOTO = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
export function revisaCharla(b) {
  if (!Array.isArray(b.mensajes) || !b.mensajes.length || b.mensajes.length > 60) return false;
  if (!b.mensajes.every((m) => ["yo", "claude"].includes(m?.de) && typeof m.t === "string" && m.t.length <= 8000) || b.mensajes.at(-1).de !== "yo") return false;
  if (b.con !== undefined && !(b.con in AGENTES)) return false;
  return !b.fotos || (Array.isArray(b.fotos) && b.fotos.length <= FOTOS && b.fotos.every((f) => typeof f === "string" && FOTO.test(f)));
}

const firma = (m, id) => (m.de === "yo" || !m.con || m.con === id || !AGENTES[m.con] ? m.t : `[${AGENTES[m.con].n}] ${m.t}`);

// manda(x): { con } quién contesta · { t } texto que va llegando · { nuevo } empieza otro párrafo · { borra } lo escrito no vale · { c, dicho } cambios · { e } error · { fin, usd }
export async function conversa({ redis, R, google = [], b, manda, cliente, ahora = () => new Date(), senal }) {
  const d = ahora(), hoy = iso(d);
  let l = b.mensajes.slice(-MENSAJES), total = 0;
  while (l[0].de !== "yo") l = l.slice(1);
  const u = l.at(-1), hecho = [];
  let id = b.con || elige(u.t, { modo: b.modo, fotos: b.fotos?.length }), pases = 0, nota = "", messages, fijo;

  // Lo fijo (herramientas e instrucciones) va delante y se guarda en caché; lo que cambia, con el último mensaje.
  const entra = () => {
    const a = AGENTES[id], ve = b.modo === "semana" ? [...a.ve, "informe"] : a.ve;
    const datos = [`<datos_de_la_app>\n${contexto(R, d, google, { ve, de: id })}\n</datos_de_la_app>`, MODOS[b.modo] && `<situacion>${MODOS[b.modo]}</situacion>`, pases > 0 && `<te_lo_pasan>${[nota, hecho.length && `Ya está hecho, no lo repitas: ${hecho.join("; ")}`].filter(Boolean).join("\n") || "Te toca a ti."}</te_lo_pasan>`].filter(Boolean).join("\n");
    messages = l.map((m, i) => i < l.length - 1 ? { role: m.de === "yo" ? "user" : "assistant", content: firma(m, id) || "(foto)" }
      : { role: "user", content: [{ type: "text", text: datos }, ...(b.fotos || []).map((f) => { const [, media_type, data] = f.match(FOTO); return { type: "image", source: { type: "base64", media_type, data } }; }), { type: "text", text: m.t || "Mira la foto." }] });
    fijo = { model: a.modelo, max_tokens: 16000, output_config: { effort: a.esfuerzo }, system: [{ type: "text", text: instrucciones(id, FORMATO), cache_control: { type: "ephemeral" } }],
      tools: HERRAMIENTAS.filter((h) => a.usa.includes(h.name) && !(h.name === "pasa" && pases >= 2)), cache_control: { type: "ephemeral" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
    manda({ con: id });
  };
  entra();

  for (let v = 0, fallos = 0, nuevo = true; v < VUELTAS; v++) {
    if (senal?.aborted) return; // ya no hay nadie al otro lado: seguir solo gastaría
    const { e, devuelve } = await aparta(redis, d, fijo.model, fijo.max_tokens);
    if (e) return manda({ e });
    let abierto = false, m, s;
    try {
      s = cliente.beta.messages.stream({ ...fijo, messages }, { signal: senal });
      s.on("text", (t) => { if (!abierto) { abierto = true; manda({ nuevo: 1 }); } manda({ t }); });
      m = await s.finalMessage();
      const usd = cuesta(m.usage, m.model || fijo.model); total += usd;
      await anota(redis, d, usd, id, nuevo); nuevo = false;
    } catch (e) {
      const u = !m && aMedias(s?.currentMessage);
      if (u) { const usd = cuesta(u, fijo.model); total += usd; await anota(redis, d, usd, id, nuevo); nuevo = false; }
      if (e instanceof Anthropic.APIError || senal?.aborted || abierto || m || fallos++ > 1) throw e;
      continue;
    } finally { await devuelve(); }
    if (m.stop_reason === "refusal") return manda({ e: "negado" });
    if (m.stop_reason === "max_tokens") return manda({ e: "cortado" });
    if (m.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: m.content }); continue; }
    if (m.stop_reason !== "tool_use") return manda({ fin: 1, usd: total });
    messages.push({ role: "assistant", content: m.content });
    const salidas = []; let a = null;
    for (const x of m.content.filter((x) => x.type === "tool_use")) {
      const r = !fijo.tools.some((h) => h.name === x.name) ? { texto: "No tienes esa herramienta.", error: true } : x.name === "pasa" && x.input?.a === id ? { texto: "Ese eres tú: contéstale.", error: true } : usa(x.name, x.input, R, { hoy, google });
      if (r.cambios) {
        R = fusiona(R, Object.fromEntries(Object.entries(r.cambios).map(([k, w]) => [k, { v: w, t: Math.max(d.getTime(), (R[k]?.t || 0) + 1) }])));
        hecho.push(r.dicho); manda({ c: r.cambios, dicho: r.dicho });
      }
      if (x.name === "pasa" && !r.error) a = x.input;
      salidas.push({ type: "tool_result", tool_use_id: x.id, content: r.texto, ...(r.error ? { is_error: true } : {}) });
    }
    if (a) { id = a.a; nota = a.nota || ""; pases++; nuevo = true; manda({ borra: 1 }); entra(); continue; }
    messages.push({ role: "user", content: salidas });
  }
  manda({ e: "largo" });
}

// Al acabar una conversación: la resume y pone la memoria al día. Devuelve los cambios; los guarda la app.
export async function ordena({ redis, R, b, cliente, ahora = () => new Date() }) {
  const d = ahora(), hoy = iso(d);
  if ((val(R, "hilo/resumen")?.hasta || 0) >= b.hasta || !(await redis.set("ordena:" + b.hasta, "1", { nx: true, ex: 120 }))) return { c: null }; // otro aparato ya la ha ordenado, o está en ello: dos veces duplicaría recuerdos
  const { e, devuelve } = await aparta(redis, d, ARCHIVO.modelo, 8000);
  if (e) return { e };
  const notas = memoria(R).map((m) => `- [${m.id}] (${m.de}${m.fijo || m.mio ? ", no se toca" : ""}) ${m.t}`).join("\n") || "Nada todavía.";
  const texto = `<recuerdan>\n${notas}\n</recuerdan>\n<resumen_anterior>\n${val(R, "hilo/resumen")?.t || "No hay."}\n</resumen_anterior>\n<conversacion>\n${b.mensajes.map((m) => `${m.de === "yo" ? "ÉL" : AGENTES[m.con]?.n || "EQUIPO"}: ${m.t}`).join("\n")}\n</conversacion>`;
  let m;
  try {
    m = await cliente.messages.create({ model: ARCHIVO.modelo, max_tokens: 8000, output_config: { effort: ARCHIVO.esfuerzo }, system: ARCHIVO.papel, tools: [ORDENA], tool_choice: { type: "tool", name: "ordena" }, messages: [{ role: "user", content: texto }] });
    await anota(redis, d, cuesta(m.usage, m.model || ARCHIVO.modelo), "memoria", true);
  } finally { await devuelve(); }
  const x = m.stop_reason === "tool_use" && m.content.find((x) => x.type === "tool_use")?.input;
  return { c: x ? aplicaOrden(R, x, { hoy, hasta: b.hasta }) : null };
}
