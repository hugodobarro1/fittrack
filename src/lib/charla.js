// La conversación en el móvil: manda lo que dices, enseña lo que va llegando y guarda los cambios que haga Claude.
import { useSyncExternalStore } from "react";
import { DEMO, escribe, estado, estadoLocal } from "./store.js";
import { sincroniza } from "./sync.js";
import { preguntaNoche, usa } from "./claude-casa.js";
import { lista, nuevoId } from "./registros.js";
import { iso, lunes } from "./fecha.js";

export const FALLOS_CLAUDE = {
  "tope-mes": "Has llegado al tope de gasto de este mes. Vuelvo el día 1, o sube el tope en Vercel.", "tope-dia": "Has llegado al tope de gasto de hoy. Mañana seguimos.",
  "falta-claude": "Aún falta conectar a Claude. Se hace una sola vez, en Vercel.", "clave-claude": "La clave de Claude no funciona. Revísala en Vercel.", "sin-saldo": "Se ha acabado el saldo de Claude. Recárgalo en su consola.",
  "claude-ocupado": "Claude está saturado ahora mismo. Prueba en un minuto.", negado: "A eso no puedo contestar.", cortado: "Me he quedado a medias. Pídemelo en partes más pequeñas.", largo: "Era demasiado de una vez. Pídemelo por partes.",
  "casa-no-existe": "Primero crea tu casa en Ajustes.", "sin-casa": "Primero crea tu casa en Ajustes.",
};
export const mensajes = (R) => lista(R, "charla/").sort((a, b) => a.m - b.m);

let vivo = null; // lo que está llegando: { t, hecho, modo } o { error, otra }
const oy = new Set(), pinta = (x) => { vivo = x; oy.forEach((f) => f()); };
export const useVivo = () => useSyncExternalStore((f) => (oy.add(f), () => oy.delete(f)), () => vivo);
const vuelta = new Map(); // cómo deshacer lo que hizo cada respuesta, mientras la app siga abierta
export const puedeDeshacer = (id) => vuelta.has(id);
export function deshazRespuesta(id) {
  const a = vuelta.get(id), { ...v } = estado()["charla/" + id].v;
  vuelta.delete(id);
  escribe({ ...a, ["charla/" + id]: { ...v, deshecho: true } });
}

let ultimoM = 0;
const guarda = (x) => { const id = nuevoId(); ultimoM = Math.max(Date.now(), ultimoM + 1); escribe({ ["charla/" + id]: { fecha: iso(new Date()), m: ultimoM, ...x } }); return id; };

// La pregunta de la noche sale sola, sin gastar nada; Claude entra cuando contestas.
export function abreNoche() {
  const hoy = iso(new Date());
  if (!mensajes(estado()).some((m) => m.modo === "noche" && m.fecha === hoy)) guarda({ de: "claude", modo: "noche", t: preguntaNoche(estado(), new Date()) });
}
export function abreSemana() {
  if (!vivo && !mensajes(estado()).some((m) => m.modo === "semana" && m.fecha >= lunes(iso(new Date())))) habla("Vamos a repasar mi semana.", { modo: "semana" });
}
const modoDe = (l) => { const u = l.at(-1); return u?.modo && Date.now() - u.m < 2 * 3600e3 ? u.modo : undefined; };

export async function habla(t, { fotos = [], mini, modo } = {}) {
  if (vivo && !vivo.error) return null;
  modo ||= modoDe(mensajes(estado()));
  guarda({ de: "yo", t, ...(modo ? { modo } : {}), ...(mini ? { mini } : {}) });
  return responde({ fotos, modo });
}
export const reintenta = () => vivo?.otra && responde(vivo.otra);

async function responde(otra) {
  const { fotos, modo } = otra, antes = {}, hecho = []; let t = "", error = null;
  const va = () => pinta({ t, hecho: [...hecho], modo });
  va();
  const llega = (x) => {
    if (x.nuevo && t) t += "\n\n";
    if (x.t) t += x.t;
    if (x.c) { const a = escribe(x.c); for (const k in a) if (!(k in antes)) antes[k] = a[k]; if (x.dicho) hecho.push(x.dicho); }
    if (x.e) error = x.e;
    if (x.fin) fin = true;
    va();
  };
  let fin = false;
  try {
    if (DEMO) await ensaya(llega);
    else {
      const { casa } = estadoLocal();
      if (!casa) throw { codigo: "sin-casa" };
      await sincroniza();
      const l = mensajes(estado()).filter((m) => Date.now() - m.m < 3 * 86400e3).slice(-24).map(({ de, t }) => ({ de, t: t.slice(0, 8000) }));
      const r = await fetch("/api/claude", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ casa, mensajes: l, fotos, modo }) });
      if (!r.ok) throw { codigo: (await r.json().catch(() => null))?.error };
      const lee = r.body.pipeThrough(new TextDecoderStream()).getReader(); let resto = "";
      for (;;) {
        const { value, done } = await lee.read();
        if (done) break;
        const p = (resto + value).split("\n"); resto = p.pop();
        p.forEach((s) => s && llega(JSON.parse(s)));
      }
      if (!fin && !error) error = "corte";
    }
  } catch (e) { error = e?.codigo || "corte"; }
  // Si no quedó nada dicho ni hecho se puede repetir; si ya cambió algo, repetir lo haría dos veces.
  if (error && !hecho.length) { pinta({ error: FALLOS_CLAUDE[error] || "Se ha cortado la conexión.", otra }); return null; }
  if (error) t = (t ? t + "\n\n" : "") + (FALLOS_CLAUDE[error] || "Se ha cortado la conexión, pero lo de abajo sí está guardado.");
  const id = guarda({ de: "claude", t: (t.trim() || "Hecho.").slice(0, 8000), ...(hecho.length ? { hecho } : {}), ...(modo ? { modo } : {}) });
  if (Object.keys(antes).length) vuelta.set(id, antes);
  pinta(null);
  return t.trim() || "Hecho.";
}

// En la demo no hay Claude detrás: respuestas de ejemplo, pero los cambios se hacen de verdad en los datos de ejemplo.
async function ensaya(llega) {
  const R = estado(), hoy = iso(new Date()), l = mensajes(R), u = l.at(-1), dice = u.t.toLowerCase(), pausa = (ms) => new Promise((f) => setTimeout(f, ms));
  const haz = (n, x) => { const r = usa(n, x, estado(), { hoy }); if (r.cambios) llega({ c: r.cambios, dicho: r.dicho }); };
  const di = async (t) => { llega({ nuevo: 1 }); for (const p of t.split(/(?<= )/)) { llega({ t: p }); await pausa(28); } };
  await pausa(1100);
  if (u.mini) { haz("apunta_comida", { fecha: hoy, nombre: "Plato de la foto (ejemplo)", kcal: 640, p: 34, c: 70, g: 22 }); await di("En tu app miraré la foto de verdad. Aquí hago como si fuera un plato de unas 640 kcal."); }
  else if (u.modo === "noche") { haz("diario", { fecha: hoy, animo: 4, texto: u.t.slice(0, 200) }); await di("Guardado. Buen día en general. Mañana lo primero es el desayuno, así que deja la avena en la nevera antes de acostarte."); }
  else if (u.modo === "semana") await di("Esta semana has cumplido con los entrenos y el peso sube a buen ritmo. Lo flojo son las meriendas: te saltas alguna y ahí se van unas 400 kcal. Yo la dejaría hecha la noche anterior. ¿Te encaja o prefieres algo que puedas llevarte?");
  else if (/menú del día|menu del dia|hamburguesa|he comido/.test(dice)) { haz("apunta_comida", { fecha: hoy, nombre: "Hamburguesa con patatas", kcal: 950, p: 42, c: 85, g: 48 }); await di("Unas 950 kcal, contando una hamburguesa normal con patatas medianas. Vas bien: con la cena que tenías prevista llegas a tu cifra."); }
  else if (/entren/.test(dice)) await di("Si es cansancio normal, haz solo los tres primeros ejercicios y quita una serie a cada uno: en 25 minutos lo tienes. Si has dormido mal o te duele algo, lo paso a mañana. ¿Cuál de las dos?");
  else if (/compra|falta/.test(dice)) { haz("compra", { anade: ["Yogur griego", "Kiwis"] }); await di("Te los he puesto en la compra."); }
  else await di("Esto es la demo y aquí no estoy conectado. En tu app te contesto de verdad, con tus datos delante, y puedo cambiar lo que me pidas.");
  llega({ fin: 1 });
}
