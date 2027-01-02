// Lo que se puede hacer en la casa. Cada función recibe los registros y devuelve lo que cambia, con todo lo que arrastra.
// Las usan la app (acciones.js) y el servidor, que es donde trabaja Claude.
import { lista, nuevoId, val } from "./registros.js";
import { cajonLibre, compra, congelador, despensa, generaSemana, opciones, planEntreno, prever, quedan, tocaCinta, tocaEntreno, raciones, recetas, sacaRacion, sobra, suplementosActivos, tandas, menu } from "./motor.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { RECETAS, SLOTS } from "../data/recetas.js";
import { difDias, iso, lunes, masDias } from "./fecha.js";
import { cantidad, KCAL_MIN, perfil } from "./nutricion.js";
import { llano } from "./agentes.js";
import { alimentoDe, seAcaba } from "./despensa.js";

const hoy = () => iso(new Date());
const hay = (R, i, g) => ({ ["despensa/" + i]: { ...val(R, "despensa/" + i), g: Math.max(0, g) } }); // conserva el día que se compró
const gasta = (R, ing, por = 1) => Object.assign({}, ...Object.entries(ing).map(([i, g]) => hay(R, i, despensa(R, i) - g * por)));

// De qué táper sale esa comida. Un día pasado se mira con lo que ya había entonces.
function deTaper(R, f, slot) {
  const ya = hoy(), S = f < ya ? Object.fromEntries(Object.entries(R).filter(([k, x]) => !(k.startsWith("tanda/") && x.v?.fecha > f))) : R, d = f < ya ? f : ya;
  return prever(S, d, Math.max(10, difDias(d, f) + 1)).plan[f]?.[slot]?.tanda;
}
export const sobraMedia = (R, f, slot) => sobra(val(R, "tanda/" + deTaper(R, f, slot)), raciones(R, f)[slot]?.media);
export const dichoComer = (R, f, slot) => `${slot} ${slot === "Desayuno" ? "hecho" : "hecha"}${sobraMedia(R, f, slot) ? ". La otra mitad, al congelador" : ""}`;
export function comer(R, f, slot) {
  const k = `comido/${f}/${slot}`, x = raciones(R, f)[slot];
  if (val(R, k) || !x) return null; // un toque doble no gasta dos veces
  const id = x.r.tanda && deTaper(R, f, slot), t = id && val(R, "tanda/" + id), otra = sobra(t, x.media) && nuevoId();
  // Queda apuntado lo que de verdad se ha gastado: con eso se devuelve justo lo mismo.
  const c = { [k]: { r: x.id, m: x.m, gasto: Object.fromEntries(Object.entries(x.dia).map(([i, g]) => [i, Math.min(g, despensa(R, i))]).filter((y) => y[1] > 0)) }, ...gasta(R, x.dia) };
  if (t) { const v = otra ? { ...t, quedan: t.quedan - 1 } : sacaRacion(t, x.media); c["tanda/" + id] = v; c[k].saca = [id, mitades(t) - mitades(v)]; }
  if (otra) { c["tanda/" + otra] = { r: x.id, quedan: 1, de: 1, medio: true, fecha: t.fecha, ...alHielo(R) }; c[k].mitad = otra; }
  return c;
}
const mitades = (t) => t.quedan * 2 - (t.medio ? 1 : 0), deMitades = (n) => ({ quedan: Math.ceil(n / 2), medio: n % 2 ? true : undefined });
// Comer fuera: una estimación a ojo ocupa el sitio del plato previsto. El táper y la despensa no se tocan.
export const FUERA = {
  ligero: { n: "Ligero", dicho: "Ensalada, bocadillo pequeño", m: { kcal: 500, p: 28, c: 50, g: 21, fib: 4 } },
  normal: { n: "Normal", dicho: "Un plato, o menú sin pasarse", m: { kcal: 850, p: 38, c: 90, g: 37, fib: 6 } },
  grande: { n: "Grande", dicho: "Dos platos y postre, pizza, hamburguesa", m: { kcal: 1300, p: 50, c: 135, g: 62, fib: 8 } },
};
export const fuera = (R, f, slot, tam) => ({ [`comido/${f}/${slot}`]: { n: `${slot} fuera`, fuera: tam, m: FUERA[tam].m } });
// Algo que no estaba en el menú: suelto, o en el sitio de una comida si aún no está marcada. x: { n, kcal, p, c, g… }, solo con lo que se sabe.
export function otraCosa(R, f, { n, ...m }, slot) {
  if (!slot) return { [`extra/${f}/${nuevoId()}`]: { n, ...m } };
  return val(R, `comido/${f}/${slot}`) ? null : { [`comido/${f}/${slot}`]: { n, m } };
}
// Lo mismo para leer las dos formas: { k, f, slot?, n, kcal, p… }, o null si es un plato del menú o una comida fuera a ojo.
export function suelto(R, k) {
  const v = val(R, k), [que, f, x] = k.split("/");
  return !v || !["extra", "comido"].includes(que) || (que === "comido" && (v.r || v.fuera || !v.n || !v.m)) ? null : { ...(que === "extra" ? v : { ...v.m, n: v.n, slot: x }), k, f };
}
export const cambiaSuelto = (R, k, { n, ...m }) => ({ [k]: k.startsWith("extra/") ? { n, ...m } : { n, m } });
// Lo de siempre: lo último que comió fuera del menú, sin repetir. Los ceros de antes eran casillas vacías: no se copian.
export function deSiempre(R, max = 6) {
  const ya = new Set(), nada = (x) => !x.kcal && ["p", "c", "g", "fib"].every((m) => x[m] === 0);
  return Object.keys(R).filter((k) => /^(extra|comido)\//.test(k)).map((k) => suelto(R, k)).filter((x) => x && typeof x.n === "string" && Number.isFinite(x.kcal) && !nada(x))
    .sort((a, b) => b.f.localeCompare(a.f) || R[b.k].t - R[a.k].t)
    .filter((x) => { const n = llano(x.n.trim()).replace(/\s+/g, " "); return n && !ya.has(n) && ya.add(n); }).slice(0, max).map(({ k, f, slot, ...x }) => x);
}
export function descomer(R, f, slot) {
  const c = val(R, `comido/${f}/${slot}`);
  if (!c?.r) return { [`comido/${f}/${slot}`]: null }; // comió fuera u otra cosa: no hay nada que devolver
  const r = recetas(R)[c.r];
  const out = { [`comido/${f}/${slot}`]: null };
  if (c.gasto) {
    for (const [i, g] of Object.entries(c.gasto)) Object.assign(out, hay(R, i, Math.round((despensa(R, i) + g) * 1e6) / 1e6));
    const [id, n] = c.saca || [], t = id && (val(R, "tanda/" + id) ? { id, ...val(R, "tanda/" + id) } : lista(R, "tanda/").find((t) => t.r === c.r && t.id !== c.mitad)); // si esa pila se juntó con otra, a la otra
    const otra = c.mitad && val(R, "tanda/" + c.mitad), entera = otra?.quedan === 1 && otra.medio && otra.sitio === "congelador"; // la media que se congeló vuelve con ella
    if (t) { const { id: k, ...v } = t; out["tanda/" + k] = { ...v, ...deMitades(mitades(v) + (c.mitad && !entera ? n - 1 : n)) }; if (entera) out["tanda/" + c.mitad] = null; }
    return out;
  }
  // Lo marcado antes de apuntar el gasto: a ojo.
  const x = raciones(R, f)[slot];
  if (x?.id === c.r) for (const [i, g] of Object.entries(x.dia)) Object.assign(out, hay(R, i, despensa(R, i) + g));
  if (r?.tanda) { const t = lista(R, "tanda/").find((t) => t.r === c.r); if (t) { const { id, ...v } = t; out["tanda/" + id] = { ...v, ...deMitades(mitades(v) + (x?.media ? 1 : 2)) }; } }
  return out;
}
export function cocinar(R, rid, nevera, congela2) {
  const r = recetas(R)[rid], c = gasta(R, r.ing, nevera + congela2);
  if (r.base) return ({ ...c, ["despensa/" + r.base]: { g: despensa(R, r.base) + r.rinde * (nevera + congela2) } });
  if (!r.tanda) return ({});
  if (nevera) c["tanda/" + nuevoId()] = { r: rid, quedan: nevera, de: nevera, sitio: "nevera", fecha: hoy() };
  if (congela2) c["tanda/" + nuevoId()] = { r: rid, quedan: congela2, de: congela2, fecha: hoy(), ...alHielo(R) };
  return c;
}
export function descongela(R, id, n = 1, media = false) {
  const t = val(R, "tanda/" + id);
  if (!(t?.quedan > 0)) return null;
  n = Math.min(n, t.quedan);
  if (media) return { ["tanda/" + id]: sacaRacion(t, true), ["tanda/" + nuevoId()]: { r: t.r, quedan: 1, de: 1, medio: true, sitio: "nevera", fecha: hoy(), desc: true } };
  return ({ ["tanda/" + id]: { ...t, quedan: t.quedan - n, medio: n === t.quedan ? undefined : t.medio }, ["tanda/" + nuevoId()]: { r: t.r, quedan: n, de: n, sitio: "nevera", fecha: hoy(), desc: true, ...(t.medio && n === t.quedan ? { medio: true } : {}) } });
}
const alFinal = (R, nivel) => 1 + Math.max(0, ...congelador(R).filter((t) => t.nivel === nivel).map((t) => t.pos));
const alHielo = (R, nivel = cajonLibre(R)) => ({ sitio: "congelador", nivel, pos: alFinal(R, nivel) });
export const congela = (R, id) => ({ ["tanda/" + id]: { ...val(R, "tanda/" + id), ...alHielo(R) } });
export const meteTaper = (R, r, n, nivel) => ({ ["tanda/" + nuevoId()]: { r, quedan: n, de: n, fecha: hoy(), ...alHielo(R, nivel) } });
export const cuentaTaper = (R, id, n) => ({ ["tanda/" + id]: { ...val(R, "tanda/" + id), quedan: n } });
// Juntar pilas: dos medias hacen una entera.
// Lleva n táperes de una pila a otro cajón, detrás de otra pila (tras) o encima de una igual (junta).
export function mueveTaper(R, id, n, { nivel, tras, junta }) {
  const t = val(R, "tanda/" + id), c = {}, entera = n >= t.quedan;
  n = Math.min(n, t.quedan);
  if (junta) {
    const o = val(R, "tanda/" + junta);
    c["tanda/" + junta] = { ...o, ...deMitades(mitades(o) + (entera ? mitades(t) : 2 * n)), fecha: o.fecha < t.fecha ? o.fecha : t.fecha }; // manda la más vieja
    c["tanda/" + id] = entera ? null : { ...t, quedan: t.quedan - n };
    return c;
  }
  const l = congelador(R).filter((x) => x.nivel === nivel && !(entera && x.id === id)), i = tras === undefined ? l.length - 1 : l.findIndex((x) => x.id === tras);
  const a = l[i]?.pos, b = l[i + 1]?.pos;
  if (a !== undefined && a === b || i < 0 && b === 0) l.forEach((x, k) => { c["tanda/" + x.id] = { ...val(R, "tanda/" + x.id), pos: k + 1 + (k > i ? 1 : 0) }; });
  const pos = Object.keys(c).length ? i + 2 : a === undefined ? (b === undefined ? 1 : b / 2) : b === undefined ? a + 1 : (a + b) / 2;
  if (entera) c["tanda/" + id] = { ...t, nivel, pos };
  else { c["tanda/" + id] = { ...t, ...c["tanda/" + id], quedan: t.quedan - n }; c["tanda/" + nuevoId()] = { ...t, quedan: n, de: n, medio: undefined, nivel, pos }; }
  return c;
}
export function separaTaper(R, id) {
  const t = congelador(R).find((x) => x.id === id), { id: _, ...v } = t, c = { ["tanda/" + id]: { ...v, quedan: 1 } };
  for (let i = 1; i < t.quedan; i++) c["tanda/" + nuevoId()] = { ...v, quedan: 1, de: 1, medio: undefined, pos: t.pos + i / 1000 };
  return c;
}
export function juntaTaper(R, id) {
  const t = val(R, "tanda/" + id), l = congelador(R).filter((x) => x.r === t.r), c = {};
  l.forEach((x) => { c["tanda/" + x.id] = null; });
  c["tanda/" + id] = { ...t, ...deMitades(l.reduce((a, x) => a + mitades(x), 0)), fecha: l.map((x) => x.fecha).sort()[0] };
  return c;
}
export function ajustaTanda(R, rid, sitio, n) {
  if (n > 0) {
    const t = tandas(R).find((t) => t.r === rid && t.sitio === sitio);
    if (t) { const { id, ...v } = t; return ({ ["tanda/" + id]: { ...v, quedan: v.quedan + n } }); }
    return ({ ["tanda/" + nuevoId()]: { r: rid, quedan: n, de: n, sitio, fecha: hoy(), ...(sitio === "congelador" ? alHielo(R) : {}) } });
  }
  const t = tandas(R).find((t) => t.r === rid && t.sitio === sitio);
  if (t) { const { id, ...v } = t; return ({ ["tanda/" + id]: { ...v, quedan: v.quedan + n } }); }
}
// Lo marcado hoy en la compra se queda apuntado en `cesta`, para poder devolverlo a la lista. g: lo que sumó.
const enCesta = (R, x, g, texto) => { const c = val(R, "cesta"); return { cesta: { f: hoy(), l: [...(c?.f === hoy() ? c.l : []), { k: x.clave, id: x.id, n: x.n, g, ...(texto ? { texto } : {}), ...(x.mano ? { mano: true } : {}), ...(val(R, "despensa/" + x.id)?.f ? { f0: val(R, "despensa/" + x.id).f } : {}) }] } }; };
export const cesta = (R) => { const c = val(R, "cesta"); return c?.f === hoy() ? c.l : []; };
// `g`: lo que trae de verdad, si no es el envase de siempre.
export function comprado(R, x, g = x.env * ALIMENTOS[x.id]?.env.g) {
  if (x.mano) { const id = x.id, v = val(R, "compra/" + id); if (!v) return {}; return { ["compra/" + id]: { ...v, ok: hoy() }, ...enCesta(R, x, 0) }; }
  if (x.clave.startsWith("s:")) { const s = suplementosActivos(R).find((s) => s.id === x.id); return { "cfg/suplementos": { ...val(R, "cfg/suplementos", {}), [x.id]: { on: true, stock: (s.stock || 0) + s.env } }, ...enCesta(R, x, s.env) }; }
  return { ["despensa/" + x.id]: { g: despensa(R, x.id) + g, f: hoy() }, ...enCesta(R, x, g, cantidad(x.id, g)) };
}
// Ya lo había en casa: lo que pide el menú, en envases enteros, para que no vuelva a salir a los dos días.
export function yaTengo(R, x) {
  const e = ALIMENTOS[x.id].env.g, antes = despensa(R, x.id), g = Math.max(antes, Math.ceil(x.g / e) * e);
  return { ["despensa/" + x.id]: { g }, ...enCesta(R, x, g - antes, "ya lo tenías") };
}
export function devuelve(R, i) {
  const l = cesta(R), y = l[i], c = { cesta: { f: hoy(), l: l.filter((_, k) => k !== i) } };
  if (!y) return null;
  if (y.mano) { const v = val(R, "compra/" + y.id); if (v) c["compra/" + y.id] = { ...v, ok: undefined }; }
  else if (y.k.startsWith("s:")) { const o = val(R, "cfg/suplementos", {}); c["cfg/suplementos"] = { ...o, [y.id]: { on: true, stock: Math.max(0, (o[y.id]?.stock || 0) - y.g) } }; }
  else c["despensa/" + y.id] = { g: Math.max(0, despensa(R, y.id) - y.g), ...(y.f0 ? { f: y.f0 } : {}) };
  return c;
}
// Ha llegado el pedido del súper: cada cosa a la despensa con los gramos que se pidieron, y fuera de la lista.
export function llega(R) {
  const p = val(R, "super/pedido"), c = { "super/pedido": null };
  for (const { k, n, g } of p?.l || []) {
    const id = k.slice(2);
    if (k.startsWith("m:")) { const v = val(R, "compra/" + id); if (v) c["compra/" + id] = { ...v, ok: hoy() }; }
    else if (k.startsWith("s:")) { const s = suplementosActivos(R).find((s) => s.id === id); if (s) c["cfg/suplementos"] = { ...(c["cfg/suplementos"] || val(R, "cfg/suplementos", {})), [id]: { on: true, stock: (s.stock || 0) + s.env * (n || 1) } }; }
    else if (ALIMENTOS[id]) c["despensa/" + id] = { g: despensa(R, id) + (g || ALIMENTOS[id].env.g), f: hoy() };
  }
  return c;
}
// Apunta cosas en la lista. Lo que dice que se ha acabado pone a cero lo que hay en casa; lo que ya está en la lista no se repite.
export function apuntaCompra(R, cosas, acabado = false) {
  const c = {}, S = () => ({ ...R, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: Date.now() }])) });
  for (const t of cosas) for (const n of seAcaba(t) || [t]) {
    const id = alimentoDe(n);
    if (id && (acabado || seAcaba(t)) && despensa(R, id)) c["despensa/" + id] = { g: 0 };
    if (!compra(S(), hoy()).some((x) => llano(x.n) === llano(n) || (!x.mano && x.id === id && !/\d/.test(n)))) c["compra/" + nuevoId()] = { n };
  }
  return Object.keys(c).length ? c : null;
}
export function supl(R, f, id) {
  const k = `supl/${f}/${id}`, ya = val(R, k), s = suplementosActivos(R).find((s) => s.id === id), c = { [k]: ya ? null : { ok: 1, ...(s?.stock === 0 ? { sin: true } : {}) } }; // `sin`: el bote estaba a cero, no hay toma que devolver
  if (s?.stock !== null && s) c["cfg/suplementos"] = { ...val(R, "cfg/suplementos", {}), [id]: { on: true, stock: Math.max(0, s.stock + (ya ? (ya.sin ? 0 : 1) : -1)) } };
  return c;
}
export const preparado = (R, f, rid) => ({ [`prep/${f}/${rid}`]: val(R, `prep/${f}/${rid}`) ? null : { ok: 1 } });
export function tarea(R, id, f) {
  const { ...t } = val(R, "tarea/" + id), h = { ...(t.hechas || {}) };
  h[f] ? delete h[f] : (h[f] = 1);
  return ({ ["tarea/" + id]: { ...t, hechas: h } });
}
export const cambiaPlato = (R, f, slot, id) => ({ ["menu/" + f]: { ...(val(R, "menu/" + f) ? menu(R, f) : generaSemana(R, lunes(f))[f]), [slot]: id } }); // un día aún sin menú se rellena entero
// Lo de ese día pasa al otro y al revés.
export const intercambia = (R, f, g, slot) => ({ ...cambiaPlato(R, f, slot, menu(R, g)[slot]), ...cambiaPlato(R, g, slot, menu(R, f)[slot]) });
// Borrar un plato puesto a mano: los días que lo tenían pasan a otro. Los del plan no se borran: para eso está «No la quiero más».
export const esMio = (id) => !/^n-/.test(id) && !RECETAS[id];
export const borraPlato = (R, id) => { const g = { fav: [], vetadas: [], ...val(R, "cfg/gustos", {}) }, sin = { ...g, fav: g.fav.filter((x) => x !== id) }; return { ...sinPlato(R, id, { ...sin, vetadas: [...g.vetadas, id] }), ["receta/" + id]: null, ...(g.fav.includes(id) ? { "cfg/gustos": sin } : {}) }; };
export function gusta(R, id, que) { // que: fav | vetadas
  const g = { fav: [], vetadas: [], ...val(R, "cfg/gustos", {}) }, otro = que === "fav" ? "vetadas" : "fav", pone = !g[que].includes(id);
  const c = { "cfg/gustos": { ...g, [que]: pone ? [...g[que], id] : g[que].filter((x) => x !== id), [otro]: g[otro].filter((x) => x !== id) } };
  return que === "vetadas" && pone ? { ...c, ...sinPlato(R, id, c["cfg/gustos"]) } : c;
}
// Quita un plato de los días que quedan: en su sitio, lo que tocaría esa semana sin él. Hoy, lo que ya esté hecho o lo más rápido. Lo ya comido no cambia.
function sinPlato(R, id, gustos) {
  const S = { ...R, "cfg/gustos": { v: gustos, t: 1 } }, sem = {}, c = {}, rs = recetas(R), hay = (x) => quedan(R, x, hoy()) > 0;
  const pronto = (s) => opciones(S, s).sort((a, b) => hay(b) - hay(a) || rs[a].min - rs[b].min)[0] || null;
  for (const { id: f, ...m } of lista(R, "menu/").filter((x) => x.id >= hoy())) {
    const s = SLOTS.filter((s) => m[s] === id && !val(R, `comido/${f}/${s}`));
    if (s.length) c["menu/" + f] = { ...m, ...Object.fromEntries(s.map((x) => [x, f === hoy() ? pronto(x) : (sem[lunes(f)] ||= generaSemana(S, lunes(f)))[f][x]])) };
  }
  return c;
}
// Sin decir nada de la cintura se queda la que ya hubiera ese día; con `null` se quita. `de`: el día que tenía, si se cambia de día.
export function pesar(R, kg, cintura, f = hoy(), de = f) {
  const c = cintura === undefined ? val(R, "peso/" + f, {}).cintura : cintura;
  return { ...(de !== f ? { ["peso/" + de]: null } : {}), ["peso/" + f]: { kg, ...(c ? { cintura: c } : {}) } };
}
export const ajustar = (R, paso) => { const p = perfil(R), k = val(R, "cfg/nutricion", {}).kcal; return ({ "cfg/perfil": { ...p, ajuste: Math.max(p.ajuste, k ? KCAL_MIN - k : -Infinity) + paso, ajusteFecha: hoy() } }); };

const plan = (R, x) => ({ "cfg/entreno": { ...val(R, "cfg/entreno", {}), ...x } });
export const subeFase = (R, id) => plan(R, { oks: { ...val(R, "cfg/entreno", {}).oks, [id]: planEntreno(R).total } });
export const fasePronto = (R) => plan(R, { luego: planEntreno(R).total + 3 }); // vuelve a preguntar en 3 sesiones
// Hoy no puedo: pasa al primer día libre, sin tocar los días fijos.
export function mueveEntreno(R, f) {
  let d = masDias(f, 1), n = 0;
  while ((tocaEntreno(R, d) || val(R, "toca/" + d)?.on === false) && ++n < 14) d = masDias(d, 1); // ni encima de otro ni en un descanso puesto a propósito
  if (n > 13) return { d: masDias(f, 1), c: { ["toca/" + f]: { on: false } } }; // entrena todos los días: no hay hueco, sigue mañana
  return { d, cinta: tocaCinta(R, d) || undefined, c: ({ ["toca/" + f]: { on: false }, ["toca/" + d]: { on: true } }) };
}
