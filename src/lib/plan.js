// Cambios que mandan la nutricionista y el entrenador. Viajan en el propio enlace
// (#plan-...), que el navegador nunca envía al servidor. Formato en docs/plan.md.
import { enPausa, inicio, vuelta } from "./pausa.js";
import { ALERGENOS, ALIMENTOS } from "../data/alimentos.js";
import { DUENOS } from "./agentes.js";
import { RECETAS, SLOTS } from "../data/recetas.js";
import { comoSePesa, EXERCISE_LIBRARY, TIPO_SERIE } from "../data/ejercicios.js";
import { delCatalogo, guardable } from "./catalogo.js";
import { lineasInforme } from "./progreso.js";
import { cintas, comidos, extras, generaSemana, menu, recetas, sesiones, gustos, horario } from "./motor.js";
import { KCAL_MIN, macros, objetivos, perfil, pesos } from "./nutricion.js";
import { fusiona, lista, nuevoId, val } from "./registros.js";
import { masDias, DIAS, largo, lunes } from "./fecha.js";

export function cierra(p) {
  const b = new TextEncoder().encode(JSON.stringify(p));
  let s = ""; b.forEach((x) => { s += String.fromCharCode(x); });
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export const abre = (c) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replaceAll("-", "+").replaceAll("_", "/")), (x) => x.charCodeAt(0))));

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/, obj = (x) => x && typeof x === "object" && !Array.isArray(x), txt = (x) => typeof x === "string" && x.trim().length > 0;
const entre = (x, a, b) => typeof x === "number" && x >= a && x <= b;
const CLAVES = ["de", "titulo", "porque", "perfil", "horario", "gustos", "nutricion", "recetas", "menu", "entreno", "suplementos", "memoria", "nota"];

// Devuelve la lista de problemas; vacía = se puede aplicar.
const hay = (n) => EXERCISE_LIBRARY.some((y) => y.name === n) || !!delCatalogo(n);
export function revisa(p, conoce) { try { return problemas(p, conoce); } catch { return ["No tiene la forma correcta: hay una lista o un dato donde no toca."]; } } // un plan mal hecho se rechaza, no revienta la pantalla
function problemas(p, conoce = []) { // conoce: platos propios que ya están en la casa
  const e = [], mal = (c, t) => { if (!c) e.push(t); };
  if (!obj(p)) return ["No es un plan."];
  mal(txt(p.titulo), "Falta el título.");
  Object.keys(p).forEach((k) => mal(CLAVES.includes(k), `No conozco el apartado "${k}".`));
  for (const k of ["perfil", "horario", "gustos", "nutricion", "recetas", "menu", "entreno", "suplementos"]) if (p[k] !== undefined && !obj(p[k])) return [...e, `"${k}" no tiene la forma correcta.`];
  const P = p.perfil || {};
  for (const [k, a, b] of [["edad", 14, 100], ["altura", 120, 230], ["peso", 35, 250], ["meta", 35, 250], ["semanas", 1, 104], ["actividad", 1.1, 2.4]]) if (k in P) mal(entre(P[k], a, b), `Perfil: "${k}" fuera de rango.`);
  for (const [k, v] of Object.entries(p.horario || {})) mal(k.startsWith("dias") ? Array.isArray(v) && v.every((d) => entre(d, 0, 6)) : HORA.test(v), `Horario: "${k}" no vale.`);
  const G = p.gustos || {};
  (G.no || []).forEach((i) => mal(ALIMENTOS[i], `No conozco el alimento "${i}".`));
  (G.alergias || []).forEach((i) => mal(ALERGENOS.includes(i), `No conozco la alergia "${i}".`));
  const N = p.nutricion || {};
  if ("kcal" in N) mal(entre(N.kcal, KCAL_MIN, 5000), `Las kcal deben estar entre ${KCAL_MIN} y 5000.`);
  if ("prot" in N) mal(entre(N.prot, 40, 350), "La proteína está fuera de rango.");
  if ("semanasSinAjuste" in N) mal(entre(N.semanasSinAjuste, 0, 12), "Las semanas sin ajuste están fuera de rango.");
  if ("cinturaMax" in N) mal(entre(N.cinturaMax, 50, 200), "La cintura máxima está fuera de rango.");
  if ("ritmo" in N) mal(obj(N.ritmo) && Object.keys(N.ritmo).every((k) => ["min", "max", "paso"].includes(k)) && entre(N.ritmo.min, 0, 2) && entre(N.ritmo.max, 0.05, 2) && N.ritmo.min <= N.ritmo.max && Number.isInteger(N.ritmo.paso) && entre(N.ritmo.paso, 25, 400), "El ritmo de subida no vale: lleva min y max en kg por semana (hasta 2) y paso en kcal (de 25 a 400).");
  if ("cinturaSube" in N) mal(obj(N.cinturaSube) && Object.keys(N.cinturaSube).every((k) => ["cm", "dias"].includes(k)) && entre(N.cinturaSube.cm, 0.5, 20) && Number.isInteger(N.cinturaSube.dias) && entre(N.cinturaSube.dias, 14, 365), "La subida de cintura no vale: lleva cm (de 0,5 a 20) y dias (de 14 a 365).");
  if (N.arranque) mal(Array.isArray(N.arranque) && N.arranque.length < 9 && N.arranque.every((s) => obj(s) && txt(s.dicho) && [...(s.media || []), ...(s.salvo || []), ...Object.keys(s.sin || {})].every((id) => id in RECETAS || p.recetas?.[id] || conoce.includes(id)) && Object.values(s.sin || {}).every((l) => Array.isArray(l) && l.every((i) => ALIMENTOS[i]))), "Las semanas de arranque no valen.");
  if (N.antesFuerza) mal(txt(N.antesFuerza) && N.antesFuerza.length <= 60, "Lo de antes de entrenar no vale.");
  if (N.metas) mal(Array.isArray(N.metas) && N.metas.every((m) => txt(m.id) && txt(m.n) && (entre(m.min, 0, 14) || entre(m.max, 0, 14))), "Las metas de la semana no valen.");
  if (N.semana) for (const [d, m] of Object.entries(N.semana)) mal(/^[0-6]$/.test(d) && obj(m) && Object.entries(m).every(([s, x]) => SLOTS.includes(s) && [x].flat().every((id) => id in RECETAS || p.recetas?.[id] || conoce.includes(id))), `Semana: el día "${d}" tiene un momento o un plato que no conozco.`);
  for (const [id, r] of Object.entries(p.recetas || {})) {
    if (r === null) continue;
    if (!obj(r) || !txt(r.n) || !obj(r.ing)) { e.push(`La receta "${id}" está incompleta.`); continue; }
    mal(SLOTS.includes(r.slot) || r.base, `${r.n}: el momento del día no vale.`);
    mal(entre(r.min, 1, 600) || (r.min === undefined && id in RECETAS), `${r.n}: faltan los minutos (min).`);
    mal(r.tipo === undefined || (Array.isArray(r.tipo) && r.tipo.every(txt)), `${r.n}: "tipo" es una lista.`);
    mal(r.dia === undefined || r.dia === null || obj(r.dia), `${r.n}: "dia" no vale.`);
    if (r.base) mal(ALIMENTOS[r.base] && entre(r.rinde, 1, 20000), `${r.n}: una base lleva el alimento que hace (base) y los gramos que salen (rinde).`);
    mal(Array.isArray(r.pasos) && r.pasos.every((x) => typeof x === "string"), `${r.n}: faltan los pasos.`);
    for (const [i, g] of Object.entries({ ...r.ing, ...r.dia })) { mal(ALIMENTOS[i], `${r.n}: no conozco "${i}".`); mal(entre(g, 0.1, 5000), `${r.n}: cantidad rara de "${i}".`); }
    if (r.tanda !== undefined) mal(entre(r.tanda, 1, 20), `${r.n}: tanda fuera de rango.`);
  }
  for (const [f, m] of Object.entries(p.menu || {})) mal(/^\d{4}-\d\d-\d\d$/.test(f) && obj(m) && Object.entries(m).every(([s, id]) => SLOTS.includes(s) && (id in RECETAS || p.recetas?.[id] || conoce.includes(id))), `Menú: "${f}" tiene un momento o un plato que no conozco.`);
  const T = p.entreno || {}, nuevos = T.ejercicios || {};
  const serie = (s) => Array.isArray(s) && s.length > 0 && s.length <= 10 && s.every((x) => x in TIPO_SERIE), reps = (r) => Array.isArray(r) && r.length === 2 && r.every((x) => entre(x, 1, 300)) && r[0] <= r[1];
  for (const [n, x] of Object.entries(nuevos)) mal(obj(x) && txt(x.muscle) && Array.isArray(x.cues), `Ejercicio "${n}": falta el músculo o la técnica.`);
  if (T.sesiones) mal(Object.keys(T.sesiones).length > 0, "No hay ninguna sesión.");
  for (const [s, l] of Object.entries(T.sesiones || {})) {
    if (!Array.isArray(l) || !l.length) { e.push(`La sesión "${s}" está vacía.`); continue; }
    for (const x of l) {
      const n = x?.n || x;
      mal(n in nuevos || hay(n), `${s}: no conozco el ejercicio "${n}".`);
      if (x?.series) mal(serie(x.series), `${s}, ${n}: series no válidas.`);
      for (const [k, y] of Object.entries(x?.en || {})) mal(obj(y) && (!y.series || serie(y.series)) && (!y.reps || reps(y.reps)), `${s}, ${n}: el ajuste de la fase "${k}" no vale.`);
      mal(x?.junto === undefined || typeof x.junto === "boolean", `${s}, ${n}: "junto" es sí o no.`);
      if (x?.reps) mal(reps(x.reps), `${s}, ${n}: repeticiones no válidas.`);
    }
  }
  for (const f of Object.values(T.fases || {})) mal(obj(f) && txt(f.n) && serie(f.series) && reps(f.reps) && entre(f.pausa, 10, 600) && entre(f.min, 5, 180) && txt(f.lema) && (!f.puestos || (Array.isArray(f.puestos) && f.puestos.length > 0 && f.puestos.every((x) => Number.isInteger(x) && entre(x, 1, 10)))) && (!f.ultimo?.series || serie(f.ultimo.series)), "Hay una fase incompleta.");
  for (const [f, y] of Object.entries(T.dias || {})) mal(/^\d{4}-\d\d-\d\d$/.test(f) && typeof y === "boolean", `Día de entreno "${f}" no válido.`);
  if (T.arranque) mal(obj(T.arranque) && Object.entries(T.arranque).every(([n, kg]) => (n in nuevos || hay(n)) && entre(kg, 0, 300)), "Los pesos para empezar no valen.");
  if (T.metas) mal(Array.isArray(T.metas) && T.metas.every((m) => txt(m?.n) && [m.peso, m.cinta, m.semana, m.ejercicio && (m.reps || m.kg)].filter((x) => entre(x, 1, 500)).length === 1), "Las metas de entreno no valen.");
  if (T.cinta) mal(obj(T.cinta) && (!T.cinta.pasos || (Array.isArray(T.cinta.pasos) && T.cinta.pasos.length > 0 && T.cinta.pasos.every((x) => entre(x.rondas, 1, 30) && entre(x.corre, 0.25, 180) && entre(x.anda, 0, 30)))) && ["trotar", "andar"].every((k) => !(k in T.cinta) || entre(T.cinta[k], 1, 20)) && ["calienta", "suave"].every((k) => !(k in T.cinta) || entre(T.cinta[k], 0, 30)), "El plan de cinta no vale.");
  if (p.memoria !== undefined) mal(obj(p.memoria) && Object.entries(p.memoria).every(([k, l]) => k in DUENOS && Array.isArray(l) && l.length <= 12 && l.every((x) => txt(x) && x.length <= 300)), "Lo que hay que recordar no vale.");
  if (T.fases) mal(Object.keys(T.fases).length > 0, "No hay ninguna fase.");
  return e;
}

// Lo que trae un plan, por apartados y en frases: [título, líneas].
export function apartados(p) {
  const P = p.perfil, N = p.nutricion, T = p.entreno, plato = (id) => p.recetas?.[id]?.n || RECETAS[id]?.n || id, G = { menu: [], metas: [], datos: [], entreno: [], platos: [], memoria: [] };
  if (N?.semana) G.menu.push(...Object.entries(N.semana).map(([d, m]) => `${DIAS[d]}: ${["Comida", "Cena"].filter((s) => m[s]).map((s) => [m[s]].flat().map(plato).join(" o ")).join(". Cena: ")}`));
  if (p.menu) G.menu.push(`Menú cerrado para ${Object.keys(p.menu).length} días`);
  if (p.gustos) G.menu.push("Cambia tus gustos y descartes");
  if (N?.kcal) G.metas.push(`${N.kcal} kcal al día`);
  if (N?.prot) G.metas.push(`${N.prot} g de proteína al día`);
  (N?.arranque || []).forEach((s, i) => G.metas.push(`Semana ${i + 1}: ${s.dicho}`));
  if (N?.antesFuerza) G.metas.push(`Los días de fuerza: ${N.antesFuerza}`);
  if (N?.semanasSinAjuste) G.metas.push(`Las calorías no se tocan en ${N.semanasSinAjuste} semanas, mientras te adaptas`);
  if (N?.ritmo) { const { min, max, paso } = N.ritmo, k = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 2 }); G.metas.push(`Subir ${min === max ? k(min) : `entre ${k(min)} y ${k(max)}`} kg por semana. Si vas por debajo, te propongo ${paso} kcal más al día; si vas por encima, ${paso} menos`); }
  if (N?.cinturaMax) G.metas.push(`Si tu cintura llega a ${N.cinturaMax} cm, no se suben las calorías`);
  if (N?.cinturaSube) G.metas.push(`Si tu cintura crece ${N.cinturaSube.cm.toLocaleString("es-ES")} cm en ${N.cinturaSube.dias} días, no se suben las calorías`);
  (N?.metas || []).forEach((m) => G.metas.push(`${m.n}: ${m.min !== undefined ? `${m.min} o más` : `${m.max} como mucho`} a la semana`));
  for (const [id, s] of Object.entries(p.suplementos || {})) G.metas.push(`${s.on ? "Tomar" : "Dejar"} ${id}`);
  if (P) G.datos.push("Tus datos: " + Object.entries(P).map(([k, v]) => `${{ meta: "objetivo", altura: "altura", peso: "peso de partida" }[k] || k} ${v}`).join(", "));
  if (p.horario) G.datos.push("Tu horario: " + Object.entries(p.horario).map(([k, v]) => `${{ despertar: "te levantas", dormir: "te acuestas", entreno: "entrenas", cocina: "cocinas", cocinaFinde: "cocinas en fin de semana", diasEntreno: "días de fuerza", diasCinta: "días de cinta", diasCocina: "días de cocina" }[k] || k.toLowerCase()} ${Array.isArray(v) ? v.map((d) => DIAS[d].toLowerCase()).join(", ") : v}`).join(", "));
  for (const [s, l] of Object.entries(T?.sesiones || {})) G.entreno.push(`${s}: ${l.map((x, i) => (x.n || x) + (l[i + 1] ? (x.junto ? " seguido de " : ", ") : "")).join("")}`);
  for (const f of Object.values(T?.fases || {})) G.entreno.push(`Fase ${f.n}${f.dura ? `, ${f.dura} sesiones` : ""}: ${f.lema}`);
  for (const [f, y] of Object.entries(T?.dias || {})) G.entreno.push(`${y ? "Entrenas" : "No entrenas"} el ${largo(f).toLowerCase()}`);
  if (T?.cinta?.pasos) G.entreno.push("Cinta: " + T.cinta.pasos.map((x) => `${x.rondas} × ${x.corre} min de trote${x.anda ? ` y ${x.anda} andando` : ""}`).join(", luego "));
  if (T?.metas) G.entreno.push("Metas: " + T.metas.map((m) => m.n).join(", "));
  if (T?.arranque) G.entreno.push(`Pesos para el primer día: ${Object.entries(T.arranque).map(([n, kg]) => `${n.toLowerCase()} ${kg ? `${String(kg).replace(".", ",")} kg ${comoSePesa(n)}` : "sin peso"}`.trimEnd()).join("; ")}`);
  if (T?.fase) G.entreno.push("Te cambia de fase");
  for (const [id, r] of Object.entries(p.recetas || {})) { if (!r) { G.platos.push(`Quita ${plato(id) === id ? "un plato que ya no usas" : plato(id)}`); continue; } const m = macros({ ...r.ing, ...r.dia }); G.platos.push(r.base ? `Base: ${r.n}` : `${r.n} (${Math.round(m.kcal)} kcal, ${Math.round(m.p)} g de proteína)`); }
  for (const [k, l] of Object.entries(p.memoria || {})) G.memoria.push(...l.map((x) => `${DUENOS[k]}: ${x}`));
  return [["Tu semana", G.menu, "menu"], ["Tus metas", G.metas], ["Tus datos y tu horario", G.datos], ["Tu entreno", G.entreno], ["Los platos", G.platos], ["Lo que recordará tu equipo", G.memoria]].filter((x) => x[1].length);
}
export const resumen = (p) => apartados(p).flatMap((x) => x[1]);

export function aRegistros(p, R, hoy) {
  const c = {}, mezcla = (k, x) => { c[k] = { ...val(R, k, {}), ...x }; };
  if (p.perfil) mezcla("cfg/perfil", { ...perfil(R), ...p.perfil, ajuste: 0 });
  if (p.horario) mezcla("cfg/horario", p.horario);
  if (p.gustos) mezcla("cfg/gustos", p.gustos);
  if (p.nutricion) {
    const { semanasSinAjuste: w, ...N } = p.nutricion;
    if (N.arranque) N.arranqueDesde = val(R, "cfg/nutricion", {}).arranqueDesde || hoy; // corregirlo a mitad no lo empieza de nuevo
    mezcla("cfg/nutricion", w === undefined ? N : { ...N, ajusteDesde: masDias(hoy, 7 * w) });
    if (p.nutricion.kcal && !p.perfil) mezcla("cfg/perfil", { ...perfil(R), ajuste: 0 }); }
  if (p.suplementos) for (const [id, s] of Object.entries(p.suplementos)) mezcla("cfg/suplementos", { ...c["cfg/suplementos"], [id]: { stock: null, ...val(R, "cfg/suplementos", {})[id], ...s } });
  if (p.entreno) {
    const { dias, ...T } = p.entreno;
    if (Object.keys(T).length) mezcla("cfg/entreno", { ...(T.fases ? { desde: hoy, fase: undefined, oks: undefined, luego: undefined } : {}), ...T });
    for (const n of new Set([...Object.values(T.sesiones || {}).flat().map((x) => x.n || x), ...Object.keys(T.arranque || {})])) if (!T.ejercicios?.[n] && !val(R, "ejercicio/" + n)) Object.assign(c, guardable(n)); // los de la biblioteca grande
    if (T.cinta?.pasos) c["cfg/entreno"].cinta = { ...T.cinta, desde: hoy };
    for (const f in dias) c["toca/" + f] = { on: dias[f] };
  }
  for (const k in p.memoria || {}) { // sustituye lo que ese asesor mandó antes
    lista(R, "memoria/").filter((m) => m.fijo && m.de === k).forEach((m) => { c["memoria/" + m.id] = null; });
    p.memoria[k].forEach((t, i) => { c[`memoria/asesor-${k}-${i}`] = { t, fecha: hoy, de: k, fijo: true }; });
  }
  for (const [id, r] of Object.entries(p.recetas || {})) c["receta/" + id] = r;
  for (const [f, m] of Object.entries(p.menu || {})) mezcla("menu/" + f, m);
  if (p.nota) c["nota/" + nuevoId()] = { de: p.de, titulo: p.titulo, texto: p.nota, fecha: hoy };
  return c;
}

// Lo que un plan trae de nuevo para esta casa: se quita lo que ya está puesto igual, para leer (y tocar) solo la diferencia.
const orden = (x) => (Array.isArray(x) ? x.map(orden) : obj(x) ? Object.fromEntries(Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => [k, orden(x[k])])) : x);
const mismo = (a, b) => JSON.stringify(orden(a)) === JSON.stringify(orden(b));
export function soloNuevo(p, R) {
  const q = { ...p }, deja = (k, l) => { const s = Object.fromEntries(Object.entries(p[k] || {}).filter(l)); if (Object.keys(s).length) q[k] = s; else delete q[k]; };
  const N = val(R, "cfg/nutricion", {}), T = val(R, "cfg/entreno", {}), H = val(R, "cfg/horario", {}), P = val(R, "cfg/perfil", {}), S = val(R, "cfg/suplementos", {}), G = val(R, "cfg/gustos", {});
  deja("perfil", ([k, v]) => !mismo(v, P[k])); deja("horario", ([k, v]) => !mismo(v, H[k])); deja("gustos", ([k, v]) => !mismo(v, G[k]));
  deja("nutricion", ([k, v]) => (k === "semanasSinAjuste" ? !N.ajusteDesde : k === "kcal" && P.ajuste ? true : !mismo(v, N[k])));
  deja("recetas", ([id, r]) => { const y = val(R, "receta/" + id); return r === null ? !!y : !mismo(r, y); });
  deja("suplementos", ([id, s]) => Object.keys(s).some((k) => !(k === "stock" && S[id] && (S[id].stock ?? null) !== null) && !mismo(s[k], S[id]?.[k])));
  deja("entreno", ([k, v]) => k === "dias" || !mismo(v, k === "cinta" && T.cinta ? { ...T.cinta, desde: v?.desde } : T[k]));
  deja("memoria", ([k, l]) => !mismo([...l].sort(), lista(R, "memoria/").filter((m) => m.fijo && m.de === k).map((m) => m.t).sort()));
  return q;
}

// Todo lo que cambia al aplicar un plan. Los días que quedan se rehacen con lo nuevo, salvo lo ya comido y los que traiga el plan.
export function aplica(p, R, hoy) {
  const c = aRegistros(p, R, hoy), rehace = p.nutricion || p.recetas || p.gustos;
  if (!rehace && !p.menu) return c;
  const R2 = fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: (R[k]?.t || 0) + 1 }])));
  for (const f in p.menu) if (!val(R, "menu/" + f)) c["menu/" + f] = { ...generaSemana(R2, lunes(f))[f], ...p.menu[f] }; // lo que el plan no dice de ese día, con lo de siempre
  if (!rehace) return c;
  for (let w = 0; w < 3; w++) {
    const s = generaSemana(R2, masDias(lunes(hoy), 7 * w));
    for (const f in s) if (f >= hoy) { const ya = comidos(R, f), v = menu(R, f); c["menu/" + f] = Object.fromEntries(SLOTS.map((x) => [x, ya[x] ? v[x] : p.menu?.[f]?.[x] || s[f][x]])); }
  }
  return c;
}

// Lo que un asesor necesita saber, en texto para pegar en su hilo.
export function informe(R, hoy) {
  const d0 = masDias(hoy, -27), P = perfil(R), o = objetivos(R), g = gustos(R), h = horario(R), rs = recetas(R), n = (x) => Math.round(x * 10) / 10, L = [];
  L.push(`Informe del ${d0} al ${hoy}`, `Datos: ${P.edad} años, ${P.altura} cm, de ${P.peso} a ${P.meta} kg en ${P.semanas} semanas. Objetivo: ${o.kcal} kcal y ${o.prot} g de proteína (ajuste ${P.ajuste}).`);
  L.push("Peso: " + (pesos(R).filter((x) => x.fecha >= d0).map((x) => `${x.fecha} ${x.kg}${x.cintura ? ` (cintura ${x.cintura} cm)` : ""}`).join("; ") || "sin datos"));
  const paus = Array.from({ length: 28 }, (_, i) => masDias(d0, i)).filter((f) => enPausa(R, f)).length;
  const dias = Array.from({ length: 28 }, (_, i) => masDias(d0, i)).map((f) => ({ f, c: comidos(R, f), e: extras(R, f) })).filter((x) => Object.keys(x.c).length || x.e.length);
  L.push(`Días con comidas marcadas: ${dias.length} de 28.`);
  const pr = lineasInforme(R, hoy, d0);
  L.splice(3, 0, ...pr.L);
  if (dias.length) L.push(pr.comida);
  if (paus) L.push(`En pausa ${paus} de esos 28 días${enPausa(R, hoy) ? `, y sigue en pausa${vuelta(R) ? ` hasta el ${vuelta(R)}` : ", sin fecha"}` : ""}: no cuentan como fallados.`);
  if (inicio(R)) L.push(`El plan cuenta desde el ${inicio(R)}.`);
  SLOTS.forEach((s) => L.push(`${s}: marcado ${dias.filter((x) => x.c[s]).length} días.`));
  const pl = {}; dias.forEach((x) => Object.values(x.c).forEach((c) => { const k = c.n || rs[c.r]?.n || c.r; pl[k] = (pl[k] || 0) + 1; }));
  if (dias.length) L.push("Platos: " + Object.entries(pl).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join(", "));
  const ex = dias.flatMap((x) => x.e.map((y) => `${x.f} ${y.n} (${y.kcal} kcal)`)); if (ex.length) L.push("Fuera del menú: " + ex.join("; "));
  L.push("Le encanta: " + (g.fav.map((i) => rs[i]?.n || i).join(", ") || "nada marcado"), "Descartado: " + ([...g.vetadas.map((i) => rs[i]?.n || i), ...g.no.map((i) => ALIMENTOS[i].n)].join(", ") || "nada"));
  L.push(`Entreno previsto: ${h.diasEntreno.length} días de fuerza y ${h.diasCinta.length} de cinta por semana a las ${h.entreno}.`);
  const ci = cintas(R).filter((x) => x.fecha >= d0);
  L.push(`Cintas hechas: ${ci.length}. ` + ci.map((x) => `${x.fecha} ${x.plan} min, ${x.min} min${x.entera ? "" : " (cortada)"}`).join("; "));
  const di = lista(R, "diario/").filter((x) => x.id >= d0).sort((a, b) => a.id.localeCompare(b.id));
  if (di.length) L.push("Cómo se ha encontrado: " + di.map((x) => `${x.id}: ${["animo", "sueno", "comida", "entreno", "molestias", "texto"].filter((k) => x[k]).map((k) => `${{ animo: "energía de 1 a 5", sueno: "horas de sueño" }[k] || k} ${x[k]}`).join(", ")}`).join("; "));
  const ses = sesiones(R).filter((s) => s.fecha >= d0);
  L.push(`Sesiones hechas: ${ses.length}.`, ...ses.map((s) => `${s.fecha} ${s.nombre}, ${s.min} min: ${s.ejercicios.map((e) => `${e.n} ${e.series.map((x) => `${x.kg ? n(x.kg) + "x" : ""}${x.reps}${x.t === "tope" ? "F" : x.t === "aprox" ? "a" : x.t === "baja" ? " bajando peso" : x.t === "extra" ? " extra" : ""}${x.rir === undefined ? "" : `(quedaban ${x.rir}${x.rir === 4 ? "+" : ""})`}`).join(" ")}${e.nota ? ` (apuntó: ${e.nota})` : ""}`).join("; ")}`));
  return L.join("\n");
}
