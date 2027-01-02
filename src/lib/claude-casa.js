// Lo que Claude sabe de la casa y lo que puede hacer en ella. Sin red y sin escribir nada:
// cada herramienta devuelve los cambios y es la app quien los guarda, así siempre se pueden deshacer.
import { enPausa, pausa, reanuda, vuelta } from "./pausa.js";
import * as H from "./hacer.js";
import { agenda, arranque, avisos, biblioteca, cae, cinta, comidos, compra, congelador, cajones, ejercicio, extras, gustos, horario, LIBRE, llevas, menu, metaDia, opciones, pauta, planEntreno, quedan, raciones, recetas, repasada, rutinas, sesiones, siguienteSesion, suplementosActivos, tandas, tocaEntreno } from "./motor.js";
import { repasoSemana } from "./semana.js";
import { catalogo as grande, delCatalogo, EQUIPO, guardable } from "./catalogo.js";
import { busca, parecidos } from "./busca.js";
import { macros, objetivos, perfil, pesos } from "./nutricion.js";
import { apartados, aplica, informe, resumen, revisa } from "./plan.js";
import { fusiona, lista, nuevoId, val } from "./registros.js";
import { mejor, records } from "./entreno.js";
import { ALIMENTOS, PASILLOS } from "../data/alimentos.js";
import { SUPLEMENTOS } from "../data/suplementos.js";
import { SLOTS } from "../data/recetas.js";
import { AGENTES, DUENOS, llano } from "./agentes.js";
import { aMin, cuando, iso, largo, masDias, minDe, aHora } from "./fecha.js";

const FECHA = { type: "string", pattern: "^\\d{4}-\\d\\d-\\d\\d$", description: "AAAA-MM-DD" }, HORA = { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$", description: "HH:MM" };
const T = (description, x = {}) => ({ type: "string", description, ...x }), N = (minimum, maximum, description) => ({ type: "number", minimum, maximum, ...(description ? { description } : {}) }), S = { type: "string", enum: SLOTS };
const h = (name, description, properties, required = []) => ({ name, description, input_schema: { type: "object", properties, required, additionalProperties: false } });

export const HERRAMIENTAS = [
  h("mira", "Lee datos que no estén ya en el contexto. dia: agenda y comidas de una fecha. plato: ingredientes, pasos y macros. alimentos: busca en la tabla de alimentos (devuelve sus id). platos: todos los platos con su id. compra: la lista entera. informe: peso, comidas, entrenos y cómo se ha encontrado en las últimas 4 semanas. entreno: el plan de entreno completo. ejercicios: busca en la biblioteca por nombre, músculo o material (devuelve nombres exactos).", { que: T("Qué mirar", { enum: ["dia", "plato", "platos", "alimentos", "compra", "informe", "entreno", "ejercicios"] }), fecha: FECHA, id: T("Id del plato"), busca: T("Texto a buscar") }, ["que"]),
  h("apunta_comida", "Apunta algo que ha comido o bebido fuera del menú, con tu estimación de calorías y macros. Si sustituye a una comida del menú, di cuál en en_lugar_de.", { fecha: FECHA, nombre: T("Corto y claro, sin calorías"), kcal: N(0, 5000), p: N(0, 400, "g de proteína"), c: N(0, 800, "g de hidratos"), g: N(0, 400, "g de grasa"), gramos: N(1, 5000, "Lo que calculas que pesa todo, en g, si lo puedes estimar"), en_lugar_de: S }, ["fecha", "nombre", "kcal", "p", "c", "g"]),
  h("marca", "Marca o desmarca algo del día. id: para comida, el momento (Desayuno, Comida, Merienda, Cena); para tarea y suplemento, su id.", { que: T("Qué es", { enum: ["comida", "tarea", "suplemento"] }), fecha: FECHA, id: T("Id"), hecho: { type: "boolean" } }, ["que", "fecha", "id", "hecho"]),
  h("cambia_plato", "Cambia el plato de un momento del menú en una fecha. El plato es un id del catálogo y tiene que ser de ese momento.", { fecha: FECHA, momento: S, plato: T("Id del plato") }, ["fecha", "momento", "plato"]),
  h("agenda", "Crea, cambia o borra un evento (con hora, va a Google Calendar) o una tarea. Al cambiar, manda solo lo que cambia. todos: en una serie de Google, afecta a todos los días (solo nombre o borrar).", { accion: T("Qué hacer", { enum: ["crea", "cambia", "borra"] }), tipo: T("Al crear", { enum: ["evento", "tarea"] }), id: T("Al cambiar o borrar"), n: T("Título"), fecha: FECHA, hora: HORA, fin: HORA, rep: T("Si se repite", { enum: ["dia", "laborable", "semana", "mes", "año"] }), todos: { type: "boolean" } }, ["accion"]),
  h("compra", "Lista de la compra. anade: nombres de cosas nuevas. comprado: claves de la lista que ya tiene. quita: claves m:… que sobran.", { anade: { type: "array", items: { type: "string" } }, comprado: { type: "array", items: { type: "string" } }, quita: { type: "array", items: { type: "string" } } }),
  h("tapers", "Mete o saca raciones hechas de un plato en el congelador o la nevera. cajon: 1 es el de arriba. Comer una ración del menú ya la descuenta con marca: no la saques además.", { accion: T("Qué hacer", { enum: ["mete", "saca"] }), plato: T("Id del plato"), raciones: { type: "integer", minimum: 1, maximum: 20 }, sitio: T("Dónde", { enum: ["congelador", "nevera"] }), cajon: { type: "integer", minimum: 1, maximum: 5 } }, ["accion", "plato", "raciones", "sitio"]),
  h("peso", "Guarda su peso de hoy y, si lo dice, la cintura.", { kg: N(35, 250), cintura: N(50, 200, "cm") }, ["kg"]),
  h("diario", "Guarda cómo ha ido un día. Úsala cuando cuente cómo ha comido, entrenado, dormido o cómo se encuentra. Solo lo que haya dicho; lo demás se queda como estaba.", { fecha: FECHA, comida: T("Cómo ha ido la comida, en una frase"), entreno: T("Cómo ha ido el entreno, en una frase"), animo: { type: "integer", minimum: 1, maximum: 5, description: "Energía: 1 fatal, 5 genial" }, sueno: N(0, 16, "Horas dormidas"), molestias: T("Dolor o molestias"), texto: T("Otras cosas que importen") }, ["fecha"]),
  h("entreno_hecho", "Apunta un entreno de fuerza ya hecho que no registró en la app. Nombres de ejercicio de su plan o de la biblioteca. kg 0 si es con su peso.", { fecha: FECHA, sesion: T("Nombre de la sesión, de su rutina o «Entreno libre»"), min: N(1, 300), ejercicios: { type: "array", minItems: 1, items: { type: "object", additionalProperties: false, required: ["n", "series"], properties: { n: T("Ejercicio"), series: { type: "array", minItems: 1, items: { type: "object", additionalProperties: false, required: ["kg", "reps"], properties: { kg: N(0, 500), reps: N(1, 300), fallo: { type: "boolean" } } } } } } } }, ["fecha", "sesion", "min", "ejercicios"]),
  h("cinta_hecha", "Apunta una sesión de cinta ya hecha.", { fecha: FECHA, min: N(1, 300), entera: { type: "boolean", description: "Si hizo lo previsto" } }, ["fecha", "min", "entera"]),
  h("mueve_entreno", "Hoy u otro día no puede hacer fuerza: pasa la sesión al primer día sin fuerza.", { fecha: FECHA }, ["fecha"]),
  h("pausa", "Para todo el plan (comidas, entrenos, compra y avisos) o lo pone en marcha hoy. La agenda sigue. vuelve: primer día activo, si lo dice.", { on: { type: "boolean", description: "true para parar" }, vuelve: FECHA }, ["on"]),
  h("etiqueta", "Guarda los valores de un producto leídos de su etiqueta, por 100 g o 100 ml. Si es un alimento de la tabla, usa su id para corregirlo; si es nuevo, no pongas id. Solo valores que se lean de verdad.", { id: T("Id de la tabla"), n: T("Nombre con marca"), kcal: N(0, 950), p: N(0, 100), c: N(0, 100), g: N(0, 100), fib: N(0, 100), envase_g: N(1, 20000, "Contenido del envase en g o ml"), pasillo: { type: "string", enum: PASILLOS } }, ["n", "kcal", "p", "c", "g"]),
  h("plan", "Cambia el plan de fondo: calorías, menú fijo, platos nuevos o modificados, gustos, horario, objetivo o entreno. Mismo formato que un plan (abajo, en las instrucciones). Incluye solo lo que cambia. Se comprueba antes de guardarlo; si hay errores, corrígelos y repite.", { plan: { type: "object", description: "El plan, con titulo" } }, ["plan"]),
  h("recuerda", "Guarda algo duradero sobre él que servirá en otras conversaciones, o borra algo que ya no vale. Para corregir un recuerdo, manda el texto nuevo y el id del viejo en olvida. No guardes lo que ya está en sus datos.", { texto: T("Una frase corta"), olvida: T("Id de lo que ya no vale"), para: T("Quién lo necesita. Por defecto, todos", { enum: Object.keys(DUENOS) }) }),
  h("peticion", "Apunta un cambio o un fallo de la app para quien la programa, o amplía uno que ya está si pones su id.", { id: T("Id, si ya existe"), n: T("Título corto"), detalle: T("Qué quiere, dónde y para qué. En un fallo: qué esperaba y qué pasó"), tipo: T("Qué es", { enum: ["idea", "fallo"] }) }, ["n", "detalle", "tipo"]),
  h("pasa", `Pasa este mensaje a otro del equipo, que contestará en tu lugar. Úsala antes de escribir nada, y solo si de verdad le toca a otro. ${Object.entries(AGENTES).map(([k, a]) => `${k}: ${a.para}`).join(". ")}.`, { a: T("A quién", { enum: Object.keys(AGENTES) }), nota: T("Lo que tiene que saber y no está en la conversación") }, ["a"]),
];

const hayDia = (f) => /^\d{4}-\d\d-\d\d$/.test(f) && masDias(f, 0) === f; // el 30 de febrero cumple el formato y guardaría algo en un día que nadie ve
// Comprobación mínima del esquema: lo que manda un modelo no se da por bueno.
export function comprueba(e, v, donde = "") {
  const mal = (t) => [`${donde || "entrada"}: ${t}`];
  if (e.type === "object") {
    if (!v || typeof v !== "object" || Array.isArray(v)) return mal("tiene que ser un objeto");
    if (!e.properties) return [];
    return [...(e.required || []).filter((k) => v[k] === undefined).map((k) => `falta ${k}`), ...Object.entries(v).flatMap(([k, x]) => (e.properties[k] ? comprueba(e.properties[k], x, k) : [`sobra ${k}`]))];
  }
  if (e.type === "array") return !Array.isArray(v) || v.length < (e.minItems || 0) || v.length > 60 ? mal("lista no válida") : v.flatMap((x) => comprueba(e.items, x, donde));
  if (e.type === "boolean") return typeof v === "boolean" ? [] : mal("tiene que ser true o false");
  if (e.type === "string") return typeof v !== "string" || v.length > 1500 ? mal("texto no válido") : e.enum && !e.enum.includes(v) ? mal(`tiene que ser uno de: ${e.enum.join(", ")}`) : e.pattern && !new RegExp(e.pattern).test(v) ? mal("formato no válido") : e === FECHA && !hayDia(v) ? mal("ese día no existe") : [];
  return typeof v !== "number" || !Number.isFinite(v) || (e.type === "integer" && !Number.isInteger(v)) || v < e.minimum || v > e.maximum ? mal(`tiene que ser un número entre ${e.minimum} y ${e.maximum}`) : [];
}

const r0 = (x) => Math.round(x), mac = (m) => `${r0(m.kcal)} kcal, ${m.p === undefined ? "proteína sin saber" : `${r0(m.p)} g de proteína`}`, may = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const no = (texto) => ({ texto, error: true });
const todos = (R) => [...grande(), ...biblioteca(R).filter((e) => !delCatalogo(e.name))]; // la biblioteca grande solo está cargada en el servidor
const vacio = (x) => typeof x === "string" && !x.trim();
// Lo que le pasa a un plan, o nada si se puede poner. Además de revisarlo lo prueba entero sobre una copia: uno que no se pueda abrir o deje la app sin arrancar no llega a salir.
export function pegas(p, R, hoy) {
  const conoce = Object.keys(recetas(R)), lista1 = (x, vale) => Array.isArray(x) && x.every((y) => typeof y === "string" && vale(y)), obj = (x) => x && typeof x === "object" && !Array.isArray(x), plato = (i) => conoce.includes(i) || !!p.recetas?.[i], m = [];
  try {
    m.push(...revisa(p, conoce));
    if (m.length) return m;
    if (JSON.stringify(p).length > 28000) return ["Es demasiado largo: manda solo lo que cambia."];
    for (const k of ["de", "porque", "nota"]) if (p[k] !== undefined && typeof p[k] !== "string") m.push(`"${k}" tiene que ser texto.`);
    for (const [k, v] of Object.entries(p.gustos || {})) if (!["no", "alergias", "fav", "vetadas"].includes(k) || !lista1(v, ["fav", "vetadas"].includes(k) ? plato : () => true)) m.push(`Gustos: "${k}" no vale. Son listas: no (alimentos), alergias, fav y vetadas (ids de platos que existan).`);
    for (const [k, v] of Object.entries(p.horario || {})) if (k.startsWith("dias") && (!v.every(Number.isInteger) || new Set(v).size < v.length)) m.push(`Horario: "${k}" lleva días enteros sin repetir, de 0 a 6.`);
    for (const [f, x] of Object.entries(p.menu || {})) { if (!hayDia(f)) m.push(`Menú: el día "${f}" no existe.`); for (const i of Object.values(x)) if (!plato(i)) m.push(`Menú, ${f}: no conozco el plato "${typeof i === "string" ? i : JSON.stringify(i)}".`); }
    for (const [i, x] of Object.entries(p.recetas || {})) { if (i.includes("/")) m.push(`El id "${i}" no puede llevar barras.`); if (x?.tipo !== undefined && !lista1(x.tipo, () => true)) m.push(`${x.n}: "tipo" es una lista de textos.`); if (x?.dia !== undefined && !obj(x.dia)) m.push(`${x.n}: "dia" son ingredientes con sus gramos.`); }
    for (const [i, x] of Object.entries(p.suplementos || {})) if (!SUPLEMENTOS[i] || typeof x?.on !== "boolean") m.push(`Suplemento "${i}": vale ${Object.keys(SUPLEMENTOS).join(", ")}, con on: true o false.`);
    for (const f of Object.keys(p.entreno?.dias || {})) if (!hayDia(f)) m.push(`Entreno: el día "${f}" no existe.`);
    if (m.length) return m;
    const hecho = aplica(p, R, hoy), Q = fusiona(R, Object.fromEntries(Object.entries(hecho).map(([k, v]) => [k, { v, t: (R[k]?.t || 0) + 1 }])));
    if (p.entreno?.fase && !planEntreno(Q).fases[p.entreno.fase]) return [`No existe la fase "${p.entreno.fase}".`];
    apartados(p); contexto(Q, new Date()); contexto(Q, new Date(), [], { ve: ["platos", "informe"] });
    return [];
  } catch (e) { console.error("plan", e.message); return [...m, "Algún apartado no tiene la forma que pide el formato. Repásalo entero: listas donde van listas y textos donde van textos."]; }
}
const cuantos = (n, s) => `${n} ${s}${n === 1 ? "" : "es"}`;

// Un evento de Google con lo que ya se ha cambiado aquí y aún no ha llegado allí: si no, el segundo cambio desharía el primero.
const conCambios = (R, g) => g && lista(R, "gcambio/").filter((y) => y.g === g.g && (y.todos || y.ini === g.ini)).reduce((x, y) => x && !y.borrar && (y.todos ? { ...x, n: y.n } : { ...x, n: y.n, fecha: y.fecha, finFecha: y.fecha, hora: y.hora, fin: y.fin }), g);

// → { texto: lo que lee Claude, cambios?, dicho?: lo que ve Hugo en la app, error? }
const HAZ = {
  mira(R, x, { hoy, google }) {
    if (x.que === "informe") return { texto: informe(R, hoy) };
    if (x.que === "entreno") return { texto: JSON.stringify({ ...val(R, "cfg/entreno", {}), sesiones: planEntreno(R).sesiones, fases: planEntreno(R).fases, rutinas: rutinas(R).map((r) => ({ n: r.n, l: r.l })), disponibles: biblioteca(R).map((e) => e.name), masEjercicios: "Hay más de 200: búscalos con que: ejercicios" }) };
    if (x.que === "ejercicios") return { texto: busca(todos(R), x.busca || "", {}).slice(0, x.busca ? 30 : 60).map((e) => `${e.name}: ${e.y || e.muscle}${e.eq?.length ? `; ${e.eq.map((k) => EQUIPO[k].toLowerCase()).join(", ")}` : ""}${e.lado ? "; cada lado por separado" : ""}`).join("\n") || "Nada con ese nombre." };
    if (x.que === "dia") return x.fecha ? { texto: textoDia(R, x.fecha, hoy, google) } : no("Falta la fecha.");
    if (x.que === "platos") return { texto: catalogo(R) };
    if (x.que === "compra") return { texto: textoCompra(R, hoy) || "Vacía." };
    if (x.que === "alimentos") {
      const q = llano(x.busca || "").split(/\s+/).filter(Boolean);
      const l = Object.entries(ALIMENTOS).filter(([i, a]) => q.length === 0 || q.some((w) => llano(i + " " + a.n).includes(w)));
      return { texto: l.slice(0, q.length ? 40 : 200).map(([i, a]) => `${i}: ${a.n}${q.length ? `, por 100 g ${a.kcal} kcal, P ${a.p}, H ${a.c}, G ${a.g}` : ""}`).join("\n") || "Nada con ese nombre." };
    }
    const r = recetas(R)[x.id];
    return r ? { texto: JSON.stringify({ id: x.id, n: r.n, slot: r.slot, min: r.min, tanda: r.tanda, ing: r.ing, dia: r.dia, pasos: r.pasos, tipo: r.tipo, porRacion: r.m || macros({ ...r.ing, ...r.dia }) }) } : no("No existe ese plato.");
  },
  apunta_comida(R, x, { hoy }) {
    if (x.fecha > hoy) return no("Esa fecha aún no ha llegado.");
    if (vacio(x.nombre)) return no("Falta el nombre.");
    const s = x.en_lugar_de, cambios = H.otraCosa(R, x.fecha, { n: x.nombre, kcal: x.kcal, p: x.p, c: x.c, g: x.g, fib: 0, ...(x.gramos ? { gr: x.gramos } : {}) }, s);
    if (!cambios) return no(`${s} ya está marcada como comida. Desmárcala antes o apúntalo aparte.`);
    return { cambios, dicho: `${x.nombre}, ${r0(x.kcal)} kcal${x.fecha === hoy ? "" : `, ${cuando(x.fecha, hoy)}`}`, texto: "Apuntado." };
  },
  marca(R, x, { hoy }) {
    if (x.que === "comida") {
      if (!SLOTS.includes(x.id)) return no("El id tiene que ser Desayuno, Comida, Merienda o Cena.");
      const ya = val(R, `comido/${x.fecha}/${x.id}`);
      if (!!ya === x.hecho) return { texto: "Ya estaba así." };
      if (x.hecho && (x.fecha > hoy || !raciones(R, x.fecha)[x.id])) return no("Esa comida no se puede marcar.");
      return { cambios: x.hecho ? H.comer(R, x.fecha, x.id) : H.descomer(R, x.fecha, x.id), dicho: `${x.id} ${x.hecho ? "hecha" : "sin marcar"}` };
    }
    if (x.que === "tarea") {
      const t = val(R, "tarea/" + x.id);
      if (!t) return no("No existe esa tarea.");
      if (t.rep && !cae(t, x.fecha)) return no("Esa tarea no toca ese día.");
      const f = (!t.rep && Object.keys(t.hechas || {})[0]) || x.fecha; // una suelta está hecha o no, fuera el día que fuera
      return !!t.hechas?.[f] === x.hecho ? { texto: "Ya estaba así." } : { cambios: H.tarea(R, x.id, f), dicho: `${t.n}: ${x.hecho ? "hecho" : "pendiente"}` };
    }
    if (!suplementosActivos(R).some((s) => s.id === x.id)) return no(`No toma ese suplemento. Los suyos: ${suplementosActivos(R).map((s) => s.id).join(", ") || "ninguno"}.`);
    if (x.hecho && x.fecha > hoy) return no("Esa fecha aún no ha llegado.");
    return !!val(R, `supl/${x.fecha}/${x.id}`) === x.hecho ? { texto: "Ya estaba así." } : { cambios: H.supl(R, x.fecha, x.id), dicho: `${may(x.id)} ${x.hecho ? "tomada" : "sin tomar"}` };
  },
  cambia_plato(R, x, { hoy }) {
    if (!opciones(R, x.momento).includes(x.plato)) return no(`Ese plato no vale para ${x.momento}. Valen: ${opciones(R, x.momento).join(", ")}`);
    if (val(R, `comido/${x.fecha}/${x.momento}`)) return no("Ya está marcada como comida.");
    return { cambios: H.cambiaPlato(R, x.fecha, x.momento, x.plato), dicho: `${x.momento} ${cuando(x.fecha, hoy)}: ${recetas(R)[x.plato].n}` };
  },
  agenda(R, x, { hoy, google }) {
    if (x.accion === "crea") {
      if (!x.n?.trim() || !x.fecha || !x.tipo) return no("Para crear hacen falta tipo, n y fecha.");
      if (x.tipo === "evento" && !x.hora) return no("Un evento necesita hora. Sin hora, créalo como tarea.");
      return { cambios: { [`${x.tipo}/${nuevoId()}`]: { n: x.n, fecha: x.fecha, hora: x.hora || null, ...(x.fin ? { fin: x.fin } : {}), rep: x.rep || null } }, dicho: `${x.n}, ${cuando(x.fecha, hoy)}${x.hora ? ` a las ${x.hora}` : ""}` };
    }
    const borra = x.accion === "borra", tipo = ["evento", "tarea"].find((t) => val(R, `${t}/${x.id}`)), g = conCambios(R, google.find((e) => "g" + e.id === x.id));
    if (!borra && x.n !== undefined && vacio(x.n)) return no("El título no puede quedarse vacío.");
    if (!borra && !["n", "fecha", "hora", "fin", "rep"].some((k) => x[k] !== undefined)) return no("No has dicho qué cambiar.");
    if (tipo) {
      const v = val(R, `${tipo}/${x.id}`), nuevo = { ...v, ...Object.fromEntries(["n", "fecha", "hora", "fin", "rep"].filter((k) => x[k] !== undefined).map((k) => [k, x[k]])) };
      if (x.hora && !x.fin && v.hora && v.fin) nuevo.fin = aHora((aMin(x.hora) + ((aMin(v.fin) - aMin(v.hora) + 1440) % 1440)) % 1440); // al moverlo dura lo mismo
      return { cambios: { [`${tipo}/${x.id}`]: borra ? null : nuevo }, dicho: borra ? `Borrado: ${v.n}` : `${nuevo.n}, ${cuando(nuevo.fecha, hoy)}${nuevo.hora ? ` a las ${nuevo.hora}` : ""}` };
    }
    if (!g) return no("No existe ese id.");
    if (g.solo || !g.g) return no("Ese evento es de un calendario que no puede cambiar.");
    if (x.rep && !borra) return no("Lo que se repite un evento de Google se cambia en Google Calendar.");
    if (x.todos && !borra && (x.fecha || x.hora || x.fin)) return no("Para toda la serie solo se puede cambiar el nombre o borrarla.");
    if (!borra && !x.todos && g.fecha !== g.finFecha) return no("De un evento de varios días solo se puede cambiar el nombre (con todos) o borrarlo.");
    const base = { g: g.g, cal: g.cal, ini: g.ini, n: x.n || g.n, ...(x.todos ? { todos: true } : {}) }, hora = x.hora || g.hora;
    const dura = g.hora && g.fin ? (aMin(g.fin) - aMin(g.hora) + 1440) % 1440 : 60, q = { ...base, fecha: x.fecha || g.fecha, hora: hora || null, fin: x.fin || (hora ? aHora((aMin(hora) + dura) % 1440) : null) };
    return { cambios: { ["gcambio/" + nuevoId()]: borra ? { ...base, borrar: true } : x.todos ? base : q }, dicho: borra ? `Borrado: ${g.n}` : `${base.n}, ${cuando(q.fecha, hoy)}${q.hora ? ` a las ${q.hora}` : ""}` };
  },
  compra(R, x, { hoy }) {
    x = { ...x, anade: x.anade?.map((s) => s.trim()).filter(Boolean), comprado: [...new Set(x.comprado)] }; // la misma cosa dos veces sumaba dos envases
    const c = {}, l = compra(R, hoy), d = [], mal = [];
    if (x.anade?.length) { Object.assign(c, H.apuntaCompra(R, x.anade.map((s) => s.slice(0, 80)))); d.push(`A la compra: ${x.anade.join(", ")}`); }
    let W = R; // varias cosas pueden tocar el mismo registro
    for (const k of x.comprado || []) { const i = l.find((y) => y.clave === k); if (!i) { mal.push(k); continue; } const e = H.comprado(W, i); Object.assign(c, e); W = { ...W, ...Object.fromEntries(Object.entries(e).map(([a, v]) => [a, { v, t: 1 }])) }; d.push(`Comprado: ${i.n}`); }
    for (const k of x.quita || []) { if (k.startsWith("m:") && l.some((y) => y.clave === k)) { c["compra/" + k.slice(2)] = null; d.push(`Quitado: ${l.find((y) => y.clave === k).n}`); } else mal.push(k); }
    if (!d.length) return no(mal.length ? `No están en la lista: ${mal.join(", ")}` : "No has dicho qué cambiar.");
    return { cambios: c, dicho: d.join(". "), texto: mal.length ? `Hecho, salvo: ${mal.join(", ")}` : "Hecho." };
  },
  tapers(R, x) {
    const r = recetas(R)[x.plato];
    if (!r) return no("No existe ese plato.");
    const donde = x.sitio === "nevera" ? "la nevera" : "el congelador", dicho = (v) => `${cuantos(x.raciones, "ración").replace("raciónes", "raciones")} de ${r.n.toLowerCase()} ${v} ${donde}`;
    if (x.accion === "mete") {
      if (x.sitio === "nevera") return { cambios: H.ajustaTanda(R, x.plato, "nevera", x.raciones), dicho: dicho("en") };
      return { cambios: H.meteTaper(R, x.plato, x.raciones, x.cajon ? Math.min(cajones(R), x.cajon) - 1 : undefined), dicho: dicho("en") };
    }
    let n = x.raciones; const c = {};
    for (const t of tandas(R).filter((t) => t.r === x.plato && t.sitio === x.sitio && (!x.cajon || x.sitio === "nevera" || (t.nivel || 0) === x.cajon - 1))) { const q = Math.min(n, t.quedan), { id, ...v } = t; if (q) c["tanda/" + id] = { ...v, quedan: v.quedan - q }; n -= q; }
    return n ? no(`No hay tantas: solo ${x.raciones - n}.`) : { cambios: c, dicho: dicho("fuera de") };
  },
  peso: (R, x) => ({ cambios: H.pesar(R, x.kg, x.cintura), dicho: `Peso: ${x.kg.toLocaleString("es-ES")} kg${x.cintura ? `, cintura ${x.cintura} cm` : ""}` }),
  diario(R, { fecha, ...x }, { hoy }) {
    for (const k in x) if (vacio(x[k])) delete x[k]; // un campo en blanco no borra lo que ya contó
    if (fecha > hoy || !Object.keys(x).length) return no("Falta qué guardar, o la fecha aún no ha llegado.");
    return { cambios: { ["diario/" + fecha]: { ...val(R, "diario/" + fecha, {}), ...x } }, dicho: `Guardado cómo te fue ${cuando(fecha, hoy)}` };
  },
  entreno_hecho(R, x, { hoy }) {
    const B = todos(R), igual = (n) => B.find((b) => b.name === n) || B.find((b) => llano(b.name) === llano(n)), mal = x.ejercicios.filter((e) => !igual(e.n)).map((e) => e.n), mias = rutinas(R), suya = x.sesion === LIBRE ? "libre" : mias.find((r) => r.n === x.sesion)?.id, S = [...Object.keys(planEntreno(R).sesiones), ...mias.map((r) => r.n), LIBRE];
    if (mal.length) return no(`No conozco: ${mal.map((n) => `${n} (se parece a ${parecidos(B, n).map((e) => e.name).join(", ") || "nada"})`).join("; ")}. Busca el nombre con mira, que: ejercicios.`);
    if (!S.includes(x.sesion)) return no(`Las sesiones son: ${S.join("; ")}`);
    if (x.fecha > hoy) return no("Esa fecha aún no ha llegado.");
    if (sesiones(R).some((s) => s.fecha === x.fecha && s.nombre === x.sesion)) return no("Esa sesión ya está apuntada ese día.");
    const rec = records(R), ejercicios = x.ejercicios.map((e) => ({ ...e, n: igual(e.n).name })).map((e) => ({ n: e.n, m: ejercicio(R, e.n).muscle, series: e.series.map((s) => ({ kg: s.kg, reps: s.reps, t: s.fallo ? "tope" : "normal" })) }));
    const marcas = ejercicios.filter((e) => rec[e.n] && e.series.some((s) => mejor(s, rec[e.n]))).map((e) => e.n);
    return { cambios: { ...Object.assign({}, ...ejercicios.filter((e) => !val(R, "ejercicio/" + e.n)).map((e) => guardable(e.n))), ["sesion/" + nuevoId()]: { nombre: x.sesion, ...(suya ? { rutina: suya } : {}), fecha: x.fecha, min: x.min, ejercicios, marcas } }, dicho: `Entreno apuntado: ${x.sesion}`, texto: marcas.length ? `Guardado. Marcas nuevas: ${marcas.join(", ")}` : "Guardado." };
  },
  cinta_hecha(R, x, { hoy }) {
    if (x.fecha > hoy) return no("Esa fecha aún no ha llegado.");
    if (lista(R, "cinta/").some((c) => c.fecha === x.fecha && c.min === x.min)) return no("Esa cinta ya está apuntada ese día.");
    const c = cinta(R);
    return { cambios: { ["cinta/" + nuevoId()]: { fecha: x.fecha, min: x.min, entera: x.entera, plan: `${c.rondas}×${c.tramos.find((t) => t.t === "corre").s / 60}` } }, dicho: `Cinta apuntada: ${x.min} min` };
  },
  pausa(R, x, { hoy }) {
    if (!x.on) { const c = reanuda(R, hoy); return c && enPausa(R, hoy) ? { cambios: c, dicho: "El plan, en marcha desde hoy" } : no("No está en pausa."); }
    if (x.vuelve && x.vuelve <= hoy) return no("La fecha de vuelta tiene que ser posterior a hoy.");
    return { cambios: pausa(R, hoy, x.vuelve || null), dicho: x.vuelve ? `En pausa. Vuelves ${cuando(x.vuelve, hoy)}` : "Todo en pausa, sin fecha" };
  },
  mueve_entreno(R, x, { hoy }) {
    if (!tocaEntreno(R, x.fecha)) return no("Ese día no tocaba fuerza.");
    if (sesiones(R).some((s) => s.fecha === x.fecha)) return no("El entreno de ese día ya está hecho.");
    if (new Set(horario(R).diasEntreno).size > 6) return no("Entrena todos los días: no queda ninguno libre al que pasarlo.");
    const { d, c } = H.mueveEntreno(R, x.fecha);
    return { cambios: c, dicho: `El entreno pasa ${cuando(d, hoy) === "hoy" ? "a hoy" : `a ${cuando(d, hoy)}`.replace("a el ", "al ")}`, texto: `Pasa al ${d}.` };
  },
  etiqueta(R, x) {
    if (x.id && !ALIMENTOS[x.id]) return no("Ese id no está en la tabla. Búscalo con mira, o deja id sin poner si es nuevo.");
    const suma = x.p * 4 + x.c * 4 + x.g * 9;
    if (Math.abs(suma - x.kcal) > Math.max(40, x.kcal * 0.3)) return no(`No cuadra: los macros dan unas ${r0(suma)} kcal y has puesto ${x.kcal}. Vuelve a leer la etiqueta; si está bien, pregúntale a él.`);
    if (vacio(x.n)) return no("Falta el nombre.");
    // Dos marcas del mismo producto pueden empezar igual: cada una en su sitio, y la misma otra vez, en el suyo.
    const base = "p_" + x.n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "").slice(0, 24), otra = (i) => val(R, "alimento/" + i) && llano(val(R, "alimento/" + i).n || "") !== llano(x.n);
    let id = x.id || base;
    for (let i = 2; !x.id && otra(id); i++) id = base + i;
    const { envase_g: e, id: _, ...v } = x;
    return { cambios: { ["alimento/" + id]: { ...val(R, "alimento/" + id, {}), ...v, fib: x.fib ?? ALIMENTOS[id]?.fib ?? 0, ...(e ? { env: { g: e, n: e >= 1000 ? `${e / 1000} kg`.replace(".", ",") : `${e} g` } } : {}) } }, dicho: `${x.n}: ${x.kcal} kcal por 100 g`, texto: `Guardado con id ${id}.` };
  },
  plan(R, { plan: p }, { hoy }) {
    const mal = pegas(p, R, hoy);
    if (mal.length) return no(`No se ha guardado. Corrige: ${mal.slice(0, 12).join(" ")}`);
    return { cambios: aplica(p, R, hoy), dicho: [p.titulo, ...resumen(p)].slice(0, 7).join("\n"), texto: "Aplicado." };
  },
  recuerda(R, x, { hoy }) {
    if (vacio(x.texto)) x = { ...x, texto: undefined };
    if (!x.texto && !x.olvida) return no("No has dicho qué.");
    if (x.texto?.length > LARGO_MEMORIA) return no(`Es muy largo: dilo en ${LARGO_MEMORIA} letras como mucho.`);
    const viejo = x.olvida && val(R, "memoria/" + x.olvida);
    if (x.olvida && !viejo) return no("No existe ese recuerdo.");
    const de = x.para || viejo?.de || "todos", c = {};
    if (x.texto && !viejo && memoria(R).length >= TOPE_MEMORIA) return no("La memoria está llena: sustituye un recuerdo que ya no haga falta.");
    if (viejo) c["memoria/" + x.olvida] = null;
    if (x.texto) c["memoria/" + (viejo && !viejo.fijo ? x.olvida : nuevoId())] = { t: x.texto, fecha: hoy, de, ...(viejo?.mio ? { mio: true } : {}) }; // lo que escribió él sigue siendo suyo; en el sitio de un asesor lo pisaría su próximo plan
    return { cambios: c, dicho: x.texto ? `Me lo apunto: ${x.texto}` : "Olvidado" };
  },
  peticion(R, x, { hoy }) {
    if (vacio(x.n) || vacio(x.detalle)) return no("Falta el título o el detalle.");
    if (x.id && !val(R, "peticion/" + x.id)) return no("No existe esa petición.");
    return { cambios: { ["peticion/" + (x.id || nuevoId())]: { ...val(R, "peticion/" + x.id, { fecha: hoy }), n: x.n, detalle: x.detalle, tipo: x.tipo } }, dicho: `Para mejorar la app: ${x.n}` };
  },
  pasa: () => ({ texto: "Pasado." }),
};

export function usa(nombre, entrada, R, ctx) {
  const e = HERRAMIENTAS.find((x) => x.name === nombre);
  if (!e) return no("No existe esa herramienta.");
  const mal = comprueba(e.input_schema, entrada);
  if (mal.length) return no("Entrada no válida: " + mal.slice(0, 6).join("; "));
  try { return { texto: "Hecho.", ...HAZ[nombre](R, entrada, { google: [], ...ctx }) }; } catch (err) { console.error(nombre, err); return no("No se ha podido hacer con esos datos."); }
}

// ── Lo que lee antes de contestar ───────────────────────────────────────────
function textoDia(R, f, hoy, google) {
  const m = llevas(R, f), ex = extras(R, f);
  return [`${largo(f)} (${f})`, ...agenda(R, f, hoy, google).map((i) => `- ${i.hora || "sin hora"} ${i.tipo === "comida" ? `${i.slot}: ${i.n} [${i.rid || "otra cosa"}], ${r0((comidos(R, f)[i.slot]?.m || i.rac.m).kcal)} kcal` : `${i.tipo}: ${i.n}`}${["evento", "google", "tarea"].includes(i.tipo) ? ` [id ${i.id}]` : i.sid ? ` [id ${i.sid}]` : ""}${i.fin ? ` hasta ${i.fin}` : ""}${i.rep ? `, se repite: ${i.rep}` : ""}${i.hecho ? " HECHO" : ""}`),
    ...ex.map((e) => `- Además: ${e.n}, ${mac(e)}`), `Lleva ${mac(m)}.`].join("\n");
}
export const TOPE_MEMORIA = 40, LARGO_MEMORIA = 300;
export const memoria = (R) => lista(R, "memoria/").map((m) => ({ ...m, de: m.de in DUENOS ? m.de : "todos" })).sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "") || a.id.localeCompare(b.id));
const textoCompra = (R, hoy) => compra(R, hoy).slice(0, 60).map((x) => `- ${x.n}${x.texto ? `, ${x.texto}` : ""} [${x.clave}]`).join("\n");
export const TODO = ["memoria", "cuerpo", "hoy", "ayer", "proximos", "casa", "compra", "avisos", "entreno", "diario", "peticiones"];
// Solo las partes que pide cada uno: lo que no lee no se paga.
export function contexto(R, d, google = [], { ve = TODO, de } = {}) {
  const hoy = iso(d), P = perfil(R), hr = horario(R), rs = recetas(R), L = [];
  const pon = (t, x) => { const y = [x].flat().filter(Boolean); if (y.length) L.push(`## ${t}\n${y.join("\n")}`); };
  const nota = (m) => `- ${m.t} [id ${m.id}${m.fijo ? ", de sus asesores" : ""}]`, resto = (f, tipos) => agenda(R, f, hoy, google).filter((i) => tipos(i.tipo)).map((i) => `${i.hora || ""} ${i.n}${i.id ? ` [id ${i.id}]` : ""}`.trim()).join("; ");
  const semana = Array.from({ length: 6 }, (_, i) => masDias(hoy, i + 1));
  const partes = {
    memoria() {
      pon("Lo que sabes de él", memoria(R).filter((m) => m.de === "todos" || !de || de === "plan" || m.de === de).map(nota));
      pon("De qué veníais hablando", val(R, "hilo/resumen")?.t);
      const c = val(R, "hilo/cuenta"); if (c) pon(`Lo último hablado con sus asesores en su cuenta de Claude (${c.fecha})`, c.t);
    },
    cuerpo() {
      const o = metaDia(R, hoy), AR = arranque(R, hoy), g = gustos(R), pe = pesos(R);
      pon("Cuerpo y objetivo", [`${P.edad} años, ${P.altura} cm. Empezó en ${P.peso} kg y quiere llegar a ${P.meta} en ${P.semanas} semanas. ${pe.length ? `Últimos pesos: ${pe.slice(-4).map((x) => `${x.fecha} ${x.kg}${x.cintura ? ` (cintura ${x.cintura})` : ""}`).join(", ")}` : "Aún no se ha pesado."}`, ...(AR ? [`Está en la semana ${AR.n} de su arranque: ${AR.dicho} El objetivo de hoy ya va reducido; a ración entera son ${objetivos(R).kcal} kcal.`] : []), `Objetivo diario: ${o.kcal} kcal, ${o.prot} g de proteína, ${o.carb} g de hidratos, ${o.grasa} g de grasa.`,
        `No come: ${[...g.no.map((i) => ALIMENTOS[i]?.n || i), ...g.vetadas.map((i) => rs[i]?.n || i)].join(", ") || "nada descartado"}. Alergias: ${g.alergias.join(", ") || "ninguna"}. Le encanta: ${g.fav.map((i) => rs[i]?.n || i).join(", ") || "nada marcado"}.`,
        ...repasoSemana(R, hoy).salud.map((a) => `Aviso de salud calculado por la app: ${a.n}. ${a.sub} Tenlo en cuenta en lo que aconsejes y no propongas comer menos.`)]);
    },
    hoy: () => pon("Hoy", textoDia(R, hoy, hoy, google)),
    ayer: () => pon("Ayer", `Comió ${mac(llevas(R, masDias(hoy, -1)))} (lo marcado).`),
    proximos: () => pon("Próximos días", semana.map((f) => { const m = menu(R, f), a = resto(f, (t) => !["comida", "suplemento", "preparar", "descongelar"].includes(t)); return `- ${largo(f)} (${f}): ${["Comida", "Cena"].map((s) => `${s.toLowerCase()} ${rs[m[s]]?.n || m[s]}`).join(", ")}${a ? `. ${a}` : ""}`; })),
    entrenos: () => pon("Próximos días", semana.map((f) => { const a = resto(f, (t) => ["entreno", "cinta", "evento", "google"].includes(t)); return `- ${largo(f)} (${f}): ${a || "libre"}`; })),
    casa: () => pon("Congelador y nevera", [...congelador(R).map((t) => `- cajón ${t.nivel + 1}: ${rs[t.r]?.n || t.r} [${t.r}] ×${t.quedan}, del ${t.fecha}`), ...tandas(R).filter((t) => t.sitio === "nevera").map((t) => `- nevera: ${rs[t.r]?.n || t.r} [${t.r}] ×${t.quedan}, del ${t.fecha}`)]),
    compra: () => pon("Compra", textoCompra(R, hoy)),
    avisos: () => pon("Avisos que está viendo", avisos(R, d, google).slice(0, 6).map((a) => `- ${a.n}: ${a.sub}`)),
    entreno() {
      const PL = planEntreno(R), sig = siguienteSesion(R);
      pon("Entreno", [`Fase: ${PL.F.n}. ${PL.F.lema}`, `Siguiente sesión, ${sig}: ${PL.sesiones[sig].map((e) => { const p = pauta(R, sig, e.n || e); return `${p.n} ${p.series.length}×${p.reps.join("-")}`; }).join("; ")}`, `Cinta: ${cinta(R).sub}.`,
        ...sesiones(R).slice(-3).map((s) => `- ${s.fecha} ${s.nombre}${s.rutina ? " (por su cuenta, aparte del plan)" : ""}: ${s.ejercicios.map((e) => `${e.n} ${e.series.map((x) => `${x.kg || ""}${x.kg ? "x" : ""}${x.reps}${{ aprox: " calentando", baja: " bajando peso", extra: " extra" }[x.t] || ""}`).join(", ")}${e.nota ? ` (apuntó: ${e.nota})` : ""}`).join("; ")}`)]);
    },
    diario: () => pon("Cómo se ha encontrado", lista(R, "diario/").sort((a, b) => a.id.localeCompare(b.id)).slice(-5).map(({ id, ...x }) => `- ${id}: ${JSON.stringify(x)}`)),
    platos: () => pon("Platos", catalogo(R)),
    informe: () => pon("Informe de 4 semanas", informe(R, hoy)),
    peticiones: () => pon("Peticiones apuntadas", lista(R, "peticion/").filter((p) => !p.hecha).map((p) => `- ${p.n}: ${p.detalle} [id ${p.id}]`)),
  };
  pon("Ahora", `${largo(hoy)} de ${hoy.slice(0, 4)} (${hoy}), ${aHora(minDe(d))}`);
  pon("Su horario", `Se levanta ${hr.despertar}, ${SLOTS.map((s) => `${s.toLowerCase()} ${hr[s]}`).join(", ")}, entrena ${hr.entreno}, se acuesta ${hr.dormir}. Fuerza los días ${hr.diasEntreno.join(",")}, cinta ${hr.diasCinta.join(",") || "ninguno"}, cocina ${hr.diasCocina.join(",")} (0 = lunes).`);
  if (enPausa(R, hoy)) pon("En pausa", `Ha parado el plan a propósito${vuelta(R) ? ` hasta el ${vuelta(R)}` : ", sin fecha de vuelta"}: hoy no hay comidas, entrenos ni compra que cumplir, y no ha fallado nada. No le preguntes por ellos; sí puedes afinar el plan con él.`);
  ve.forEach((k) => partes[k]());
  return L.join("\n\n");
}
export const catalogo = (R) => "id: nombre, momento, kcal y proteína por ración, tanda si sobra para congelar\n" + Object.entries(recetas(R)).filter(([, r]) => !r.base).map(([id, r]) => { const m = r.m || macros({ ...r.ing, ...r.dia }); return `${id}: ${r.n}, ${r.slot}, ${r0(m.kcal)} kcal, ${r0(m.p)} g${r.tanda ? `, tanda de ${r.tanda}` : ""}`; }).join("\n");

// Lo que ha pasado hoy, para que la pregunta de la noche no sea la misma para todos los días.
export function preguntaNoche(R, d) {
  if (enPausa(R, iso(d))) return "¿Cómo te has encontrado hoy y qué tal has dormido?";
  const hoy = iso(d), it = agenda(R, hoy, hoy), sin = it.filter((i) => i.tipo === "comida" && !i.hecho).map((i) => i.slot.toLowerCase()), en = it.filter((i) => i.tipo === "entreno"), ll = llevas(R, hoy), o = metaDia(R, hoy);
  const comida = sin.length === 0 ? `Has marcado todas las comidas: ${r0(ll.kcal).toLocaleString("es-ES")} kcal de ${r0(o.kcal).toLocaleString("es-ES")}.` : sin.length === SLOTS.length ? "Hoy no has marcado ninguna comida." : `Me falta saber qué tal ${sin.length === 1 ? `la ${sin[0]}` : sin.slice(0, -1).join(", ") + " y " + sin.at(-1)}.`.replace("la desayuno", "el desayuno");
  const entreno = en.some((e) => e.hecho) ? `El entreno está hecho.` : en.length ? "Tocaba entrenar y no lo veo apuntado." : "";
  return `${comida} ${entreno} ¿Qué has comido al final, cómo te has encontrado y qué tal has dormido?`.replace(/ +/g, " ");
}
export const quedaRepaso = (R, hoy) => !repasada(R, hoy);
export { quedan };

// ── Lo que ordena la memoria ────────────────────────────────────────────────
const NOTA = { type: "string", description: "Una frase corta" };
export const ORDENA = h("ordena", "Guarda la memoria ordenada.", { resumen: T("Para seguir otro día"), anade: { type: "array", items: { type: "object", additionalProperties: false, required: ["t", "de"], properties: { t: NOTA, de: T("Quién lo necesita", { enum: Object.keys(DUENOS) }) } } }, cambia: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "t"], properties: { id: T("Id"), t: NOTA } } }, borra: { type: "array", items: T("Id") } }, ["resumen", "anade", "cambia", "borra"]);
export function aplicaOrden(R, x, { hoy, hasta }) {
  if (comprueba(ORDENA.input_schema, x).length) return null;
  const toca = (id) => { const m = val(R, "memoria/" + id); return m && !m.fijo && !m.mio ? m : null; }, c = { "hilo/resumen": { t: x.resumen.slice(0, 900), hasta } }; // lo tuyo y lo de tus asesores no se toca
  const borra = [...new Set(x.borra)].filter(toca);
  if (borra.length <= 5) for (const id of borra) c["memoria/" + id] = null; // de golpe y sin que nadie lo vea, tantas es que se ha equivocado
  for (const { id, t } of x.cambia) if (toca(id) && t.trim()) c["memoria/" + id] = { ...toca(id), t: t.slice(0, LARGO_MEMORIA), fecha: hoy };
  const ya = new Set(memoria(R).map((m) => llano(m.t))), quedan = memoria(R).length - Object.values(c).filter((v) => v === null).length;
  x.anade.filter((n) => n.t.trim() && !ya.has(llano(n.t))).slice(0, Math.max(0, Math.min(5, TOPE_MEMORIA - quedan))).forEach((n) => { c["memoria/" + nuevoId()] = { t: n.t.slice(0, LARGO_MEMORIA), fecha: hoy, de: n.de }; });
  return c;
}

// ── Lo que la app contesta sola, sin llamar a nadie ─────────────────────────
// Solo frases que no dejan dudas. Ante cualquier matiz, null y contesta el equipo: de madrugada, «ya he cenado» es la cena de ayer.
const COMI = { desayunado: "Desayuno", comido: "Comida", merendado: "Merienda", cenado: "Cena" }, TOCA = { desayuno: "Desayuno", como: "Comida", comer: "Comida", meriendo: "Merienda", merendar: "Merienda", ceno: "Cena", cenar: "Cena", desayunar: "Desayuno" };
export function atajo(texto, R, d, google = []) {
  const crudo = texto.trim().replace(/^[¿¡]+|[.!?]+$/g, "").trim(), t = llano(crudo), hoy = iso(d); let m;
  const haz = (n, x, di) => { const r = usa(n, x, R, { hoy, google }); return r.error ? null : { cambios: r.cambios, dicho: r.dicho, t: typeof di === "function" ? di(fusiona(R, Object.fromEntries(Object.entries(r.cambios || {}).map(([k, v]) => [k, { v, t: Infinity }])))) : di }; };
  const lleva = (Q) => { const l = llevas(Q, hoy), o = metaDia(Q, hoy); return `Llevas ${r0(l.kcal).toLocaleString("es-ES")} de ${r0(o.kcal).toLocaleString("es-ES")} kcal y ${r0(l.p)} de ${r0(o.prot)} g de proteína.`; };
  if ((m = t.match(/^(?:hoy )?(?:peso|he pesado) (\d{2,3}(?:[.,]\d{1,2})?)(?: ?(?:kg|kilos))?$/))) return haz("peso", { kg: +m[1].replace(",", ".") }, "Apuntado.");
  if ((m = t.match(/^ya he (desayunado|comido|merendado|cenado)$|^he (desayunado|comido|merendado|cenado) lo (?:del menu|que tocaba)$/))) return minDe(d) < 300 ? null : haz("marca", { que: "comida", fecha: hoy, id: COMI[m[1] || m[2]], hecho: true }, lleva);
  if ((m = t.match(/^que (?:toca |hay para )?(desayuno|como|ceno|meriendo|desayunar|comer|cenar|merendar)(?: hoy)?$/))) { const s = TOCA[m[1]], x = raciones(R, hoy)[s], n = recetas(R)[menu(R, hoy)[s]]?.n; return x && n && !val(R, `comido/${hoy}/${s}`) ? { t: `${n}, ${r0(x.m.kcal)} kcal.` } : null; }
  if (/^(?:cuantas (?:kcal|calorias) llevo|cuanto llevo)(?: hoy)?$/.test(t)) return { t: lleva(R) };
  if (/^que (?:me )?toca entrenar(?: hoy)?$|^que entreno(?: hoy)?$/.test(t)) { const e = agenda(R, hoy, hoy, google).filter((i) => ["entreno", "cinta"].includes(i.tipo)); return { t: e.length ? e.map((i) => `${i.n}${i.sub ? `, ${i.sub.charAt(0).toLowerCase()}${i.sub.slice(1)}` : ""}${i.hecho ? ". Ya está hecho" : ""}.`).join(" ") : "Hoy descansas." }; }
  if ((m = crudo.match(/^(?:añade|anade|apunta|pon|mete)(?:me)? (.{2,120}?) (?:a|en) la (?:lista(?: de la compra)?|compra)$/i))) { const l = m[1].split(/\s*,\s*|\s+y\s+/).map((x) => may(x.trim())).filter(Boolean); return l.length <= 8 && l.every((x) => x.length <= 30) ? haz("compra", { anade: l }, "Hecho.") : null; }
  return null;
}
