// La conversación en el móvil: manda lo que dices, enseña lo que va llegando y guarda los cambios que haga Claude.
import { useSyncExternalStore } from "react";
import { DEMO, escribe, estado, estadoLocal, pendientes } from "./store.js";
import { api, sincroniza, sinSitio } from "./sync.js";
import { AGENTES, elige, SIGUE } from "./agentes.js";
import { atajo, preguntaNoche, usa } from "./claude-casa.js";
import { lista, nuevoId, val } from "./registros.js";
import { suelto } from "./hacer.js";
import { quedaAyer } from "./motor.js";
import { deIso, iso, lunes } from "./fecha.js";
import { conCuenta, enlaceCuenta, mensajeCuenta } from "./cuenta.js";

export const FALLOS_CLAUDE = {
  "tope-mes": "Has llegado al tope de gasto de este mes. Vuelvo el día 1, o sube el tope en Vercel.", "tope-dia": "Has llegado al tope de gasto de hoy. Mañana seguimos.",
  "falta-claude": "Aún falta conectar a Claude. Se hace una sola vez, en Vercel.", "clave-claude": "La clave de Claude no funciona. Revísala en Vercel.", "sin-saldo": "Se ha acabado el saldo de Claude. Recárgalo en su consola.",
  "claude-ocupado": "Claude está saturado ahora mismo. Prueba en un minuto.", "claude-no-responde": "Claude no responde ahora mismo. Prueba en un minuto.", vacia: "No me ha llegado ninguna respuesta. Prueba otra vez.", negado: "A eso no puedo contestar.", cortado: "Me he quedado a medias. Pídemelo en partes más pequeñas.", largo: "Era demasiado de una vez. Pídemelo por partes.",
  "casa-no-existe": "Primero crea tu casa en Ajustes.", "sin-casa": "Primero crea tu casa en Ajustes.",
};
export const mensajes = (R) => lista(R, "charla/").sort((a, b) => a.m - b.m);

let vivo = null; // lo que está llegando: { t, hecho, modo } o { error, otra }
const oy = new Set(), pinta = (x) => { vivo = x; oy.forEach((f) => f()); };
export const useVivo = () => useSyncExternalStore((f) => (oy.add(f), () => oy.delete(f)), () => vivo);
const vuelta = new Map(); // cómo deshacer lo que hizo cada respuesta, mientras la app siga abierta: { antes, t: la hora de cada cambio }
const apunta = (id, antes, t) => vuelta.set(id, { antes, t });
const horas = (c) => Object.fromEntries(Object.keys(c).map((k) => [k, estado()[k]?.t]));
export const puedeDeshacer = (id) => vuelta.has(id);
// Solo vuelve atrás lo que nadie ha tocado después. La comida que apuntó se quita aunque le hayas ajustado la ración. → si queda algo sin deshacer
export function deshazRespuesta(id) {
  const { antes, t } = vuelta.get(id), R = estado(), c = Object.fromEntries(Object.entries(antes).filter(([k, v]) => R[k]?.t === t[k] || (v === null && suelto(R, k)))), n = Object.keys(c).length;
  vuelta.delete(id);
  if (n) escribe({ ...c, ["charla/" + id]: { ...R["charla/" + id].v, deshecho: true } });
  return n < Object.keys(antes).length;
}

let ultimoM = 0;
// Lo que se habla de la noche lleva el día por el que se preguntó, aunque ya sea el siguiente.
const guarda = (x) => { const id = nuevoId(), dia = x.modo === "noche" && !x.dia && mensajes(estado()).findLast((m) => m.modo === "noche" && m.dia)?.dia; if (dia) x = { ...x, dia }; ultimoM = Math.max(Date.now(), ultimoM + 1); escribe({ ["charla/" + id]: { fecha: iso(new Date()), m: ultimoM, ...x } }); return id; };

// La pregunta de la noche sale sola, sin gastar nada; Claude entra cuando contestas.
export function abreNoche() {
  // Hasta mediodía, la noche que queda por contar es la de ayer.
  const R = estado(), d = new Date(), hoy = iso(d), pronto = d.getHours() < 12, f = pronto ? quedaAyer(R, hoy) : hoy;
  if (f && !mensajes(R).some((m) => m.modo === "noche" && (m.dia || m.fecha) === f)) guarda({ de: "claude", con: "dia", modo: "noche", dia: f, t: preguntaNoche(R, pronto ? deIso(f) : d, pronto) });
}
// El repaso lo hace la app (semana.js). Hablarlo es aparte y solo con un toque: es lo que gasta.
export const hablada = (R) => mensajes(R).some((m) => m.modo === "semana" && m.fecha >= lunes(iso(new Date())));
export const hablaSemana = () => { if (!hablada(estado())) habla("Vamos a repasar mi semana.", { modo: "semana" }); };
const modoDe = (l) => { const u = l.at(-1); return u?.modo && Date.now() - u.m < 2 * 3600e3 ? u.modo : undefined; };

// Con tu cuenta: queda apuntado lo que has dicho y se abre Claude. Tiene que ir dentro del toque, o el navegador no lo deja abrir.
const trozo = (d, i) => { const [, tipo, b] = d.match(/^data:([^;]+);base64,(.*)$/); return new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], `foto-${i + 1}.${tipo.split("/")[1].replace("jpeg", "jpg")}`, { type: tipo }); };
function conMiCuenta(t, { fotos, modo, con, pregunta }) {
  const texto = mensajeCuenta(t, { con, modo, pregunta }), { url, entero } = enlaceCuenta(texto), files = fotos.map(trozo);
  navigator.clipboard?.writeText(texto).catch(() => {});
  if (files.length && navigator.canShare?.({ files, text: texto })) { navigator.share({ files, text: texto }).catch(() => {}); return "Elige Claude para mandarle la foto. Si el mensaje no sale escrito, pégalo: va copiado."; }
  window.open(url, "_blank", "noopener");
  return files.length ? "Sigue en Claude y añade allí la foto." : entero ? "Sigue en Claude: tu mensaje va escrito, solo tienes que enviarlo. Si no sale, pégalo: va copiado." : "Sigue en Claude y pega el mensaje: va copiado.";
}
// con: a quién se lo dices tú. Si no, lo decide la app.
export async function habla(t, { fotos = [], mini, modo, con } = {}) {
  if (vivo && !vivo.error) return null;
  const l = mensajes(estado()), u = l.at(-1), reciente = u?.de === "claude" && Date.now() - u.m < SIGUE ? u : null;
  modo ||= modoDe(l);
  t = t.slice(0, 8000); // algo enorme pegado no cabría en el servidor y dejaría sin guardar todo lo demás
  // Lo que la app sabe hacer sola no gasta nada. Si le habían preguntado algo, puede ser la respuesta: eso va al equipo.
  const a = !DEMO && !fotos.length && !modo && !con && !reciente?.t.trim().endsWith("?") ? atajo(t, estado(), new Date(), estadoLocal().google || (val(estado(), "cfg/google") ? null : [])) : null;
  const cuenta = !a && !DEMO && conCuenta(estado());
  const mio = guarda({ de: "yo", t, ...(modo ? { modo } : {}), ...(mini ? { mini } : {}), ...(a || cuenta ? { solo: true } : {}) });
  if (a) {
    const antes = a.cambios && escribe(a.cambios), t = antes && horas(antes), id = guarda({ de: "claude", con: "app", t: a.t, solo: true, ...(a.dicho ? { hecho: [a.dicho] } : {}) });
    if (antes) apunta(id, antes, t);
    return a.t;
  }
  const quien = con || elige(t, { modo, fotos: fotos.length, ultimo: reciente });
  if (cuenta) { guarda({ de: "claude", con: "app", solo: true, t: conMiCuenta(t, { fotos, modo, con: quien, pregunta: modo === "noche" && u?.de === "claude" ? u.t : "" }) }); return null; }
  return responde({ fotos, modo, con: quien, id: mio });
}
export const reintenta = () => vivo?.otra && responde(vivo.otra);

// Lo que se manda: lo de esta conversación. Lo anterior va resumido.
// Acaba en lo que se pregunta: al repetirlo, o con otro aparato hablando a la vez, puede haber algo detrás.
function paraMandar(id) {
  const todos = mensajes(estado()), hasta = val(estado(), "hilo/resumen")?.hasta || 0, l = todos.slice(0, todos.findIndex((m) => m.id === id) + 1).filter((m) => m.id === id || Date.now() - m.m < 3 * 86400e3);
  return l.filter((m, i) => m.m > hasta || i >= l.length - 3).slice(-16).map(({ de, t, con }) => ({ de, t: t.slice(0, 8000), ...(con ? { con } : {}) }));
}
// Cuando una conversación lleva un rato parada, se resume y la memoria se pone al día. Lo hace el modelo pequeño, una vez.
let ordenando = false;
export async function ordenaMemoria() {
  const R = estado(), { casa } = estadoLocal(), hasta = val(R, "hilo/resumen")?.hasta || 0, l = mensajes(R), nuevos = l.filter((m) => m.m > hasta && !m.solo && !m.deshecho), van = nuevos.slice(0, 40), u = l.at(-1);
  if (DEMO || !casa || ordenando || (vivo && !vivo.error) || !nuevos.some((m) => m.de === "yo") || Date.now() - u.m < SIGUE) return;
  ordenando = true;
  try {
    await sincroniza();
    // Si son muchos, de 40 en 40: el resto, la próxima vez.
    const R = estado(), x = await api("claude", { casa, que: "memoria", hasta: van.length < nuevos.length ? van.at(-1).m : u.m, mensajes: van.map(({ de, t, con }) => ({ de, t: t.slice(0, 2000), ...(con ? { con } : {}) })) });
    // Un recuerdo que hayas tocado mientras tanto se queda como lo has dejado.
    const c = x.c && Object.fromEntries(Object.entries(x.c).filter(([k]) => estado()[k]?.t === R[k]?.t && !(k in pendientes())));
    if (c?.["hilo/resumen"]) escribe(c);
  } catch { /* se intentará la próxima vez que abras la app */ }
  ordenando = false;
}

let corta = null;
export const para = () => corta?.abort();
async function responde(otra) {
  const { fotos, modo } = otra, antes = {}, cuando = {}, hecho = [], comida = []; let t = "", error = null, con = otra.con, usd = 0;
  const va = () => pinta({ t, hecho: [...hecho], modo, con });
  va();
  const llega = (x) => {
    if (x.con) con = x.con;
    if (x.borra) t = "";
    if (x.nuevo && t) t += "\n\n";
    if (x.t) t += x.t;
    if (x.c) { const a = escribe(x.c); for (const k in a) if (!(k in antes)) antes[k] = a[k]; Object.assign(cuando, horas(a)); comida.push(...Object.keys(x.c).filter((k) => suelto(estado(), k) && !comida.includes(k))); if (x.dicho) hecho.push(x.dicho); }
    if (x.e) error = x.e;
    if (x.fin) { fin = true; usd = x.usd || 0; }
    va();
  };
  let fin = false, parado = false, mudo = false, perro;
  const esta = corta = new AbortController(), sigue = () => { clearTimeout(perro); perro = setTimeout(() => { mudo = true; esta.abort(); }, 45e3); }; // el servidor da señales cada 5 s: si calla, se ha perdido la conexión
  try {
    if (DEMO) await ensaya(llega);
    else {
      const { casa } = estadoLocal();
      if (!casa) throw { codigo: "sin-casa" };
      await sincroniza();
      // Si había otra vuelta en marcha, lo último puede no haber salido: Claude contestaría sin saberlo y lo pisaría.
      for (let i = 0; i < 10 && Object.keys(pendientes()).length > sinSitio() && !estadoLocal().falla && !esta.signal.aborted; i++) { await new Promise((f) => setTimeout(f, 200)); await sincroniza(); }
      sigue();
      const r = await fetch("/api/claude", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ casa, mensajes: paraMandar(otra.id), fotos, modo, con }), signal: esta.signal });
      if (!r.ok) throw { codigo: (await r.json().catch(() => null))?.error };
      const lee = r.body.pipeThrough(new TextDecoderStream()).getReader(); let resto = "";
      for (;;) {
        const { value, done } = await lee.read();
        if (done) break;
        sigue();
        const p = (resto + value).split("\n"); resto = p.pop();
        p.forEach((s) => s && llega(JSON.parse(s)));
      }
      if (!fin && !error) error = "corte";
    }
  } catch (e) { if (esta.signal.aborted && !mudo) parado = true; else error = e?.codigo || "corte"; }
  clearTimeout(perro);
  if (!error && !parado && !t.trim() && !hecho.length) error = "vacia"; // decir «Hecho» sería mentira
  if (parado && !t.trim() && !hecho.length) { pinta(null); return null; }
  // Si no quedó nada dicho ni hecho se puede repetir; si ya cambió algo, repetir lo haría dos veces.
  if (error && !hecho.length) { pinta({ error: FALLOS_CLAUDE[error] || "Se ha cortado la conexión.", otra }); return null; }
  if (error) t = (t ? t + "\n\n" : "") + (FALLOS_CLAUDE[error] || "Se ha cortado la conexión, pero lo de abajo sí está guardado.");
  const id = guarda({ de: "claude", con, t: (t.trim() || (parado ? "Parado. Lo de abajo sí está hecho." : "Hecho.")).slice(0, 8000), ...(usd ? { usd } : {}), ...(hecho.length ? { hecho } : {}), ...(comida.length ? { comida } : {}), ...(modo ? { modo } : {}) });
  if (Object.keys(antes).length) apunta(id, antes, cuando);
  pinta(null);
  return parado ? null : t.trim() || "Hecho.";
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
