// El circuito: menú -> congelador -> cocina -> compra -> despensa -> menú.
// Funciones puras sobre los registros R. Las pantallas solo pintan lo que sale de aquí.
import { ALIMENTOS } from "../data/alimentos.js";
import { RECETAS, SLOTS } from "../data/recetas.js";
import { SUPLEMENTOS } from "../data/suplementos.js";
import { CINTA, enSegundos, EXERCISE_LIBRARY, FASES, WORKOUT_TEMPLATES } from "../data/ejercicios.js";
import { puntua } from "./tipos.js";
import { delCatalogo } from "./catalogo.js";
import { val, lista, recuerda, suya } from "./registros.js";
import { aSacar, congelar, envases, pasilloDe } from "./despensa.js";
import { dichoQuiere, dichoReal, macros, suma, objetivos, tendencia, pesos } from "./nutricion.js";
import { enPausa, faltaVolver, finPausa, inicio, mayor, vuelta } from "./pausa.js";
import { masDias, difDias, dow, lunes, aMin, minDe, iso, cuando, deIso } from "./fecha.js";

export const HORARIO = {
  despertar: "07:30", dormir: "23:30",
  Desayuno: "08:30", Comida: "14:00", Merienda: "17:30", Cena: "21:00",
  entreno: "19:00", diasEntreno: [0, 2, 4], diasCinta: [], diasCocina: [2, 6], cocina: "19:00", cocinaFinde: "11:30",
};
export const horario = (R) => ({ ...HORARIO, ...val(R, "cfg/horario", {}) });
export const gustos = (R) => ({ no: [], alergias: [], fav: [], vetadas: [], ...val(R, "cfg/gustos", {}) });

// ── Recetas ─────────────────────────────────────────────────────────────────
export const recetas = recuerda((R) => {
  const out = { ...RECETAS };
  for (const r of lista(R, "receta/")) {
    const b = out[r.id] || {};
    out[r.id] = { ...b, ...r, min: r.min || b.min || 30, tipo: [r.tipo || []].flat(), propia: true }; // tus medidas mandan
  }
  return out;
});
// Si uno tuyo se llama igual que uno de serie, en las listas basta con el tuyo, salvo que quede hecho del otro.
export const sinRepetir = (R, ids) => { const rs = recetas(R), n = (id) => rs[id].n.trim().toLowerCase(), mios = new Set(ids.filter((id) => rs[id].propia).map(n)); return ids.filter((id) => rs[id].propia || !mios.has(n(id)) || quedan(R, id)); };
const ingTodos = (r) => [...Object.keys(r.ing), ...Object.keys(r.dia || {})];
export function permitida(r, g) {
  return ingTodos(r).every((i) => !g.no.includes(i) && !(ALIMENTOS[i]?.al || []).some((x) => g.alergias.includes(x)));
}
export const opciones = (R, slot) => {
  const g = gustos(R);
  return Object.entries(recetas(R)).filter(([id, r]) => r.slot === slot && !g.vetadas.includes(id) && permitida(r, g)).map(([id]) => id);
};

// ── Menú de la semana ───────────────────────────────────────────────────────
// Metas de comidas y cenas. Parten de una semana normal en casa; `ideal` es lo que aconseja la AESAN
// (2022) y se enseña al lado, para ir acercándose poco a poco. Un plan puede traer las suyas.
export const METAS = [
  { id: "legumbre", n: "Legumbre", min: 2, ideal: "4 o más" },
  { id: "pescado", n: "Pescado", min: 2, ideal: "3 o más" },
  { id: "azul", n: "Pescado azul", min: 1 },
  { id: "ensalada", n: "Ensalada", min: 3, ideal: "cada día" },
  { id: "carne", n: "Carne", max: 6, ideal: "3 como mucho" },
  { id: "roja", n: "Carne roja", max: 3 },
];
export const metas = (R) => val(R, "cfg/nutricion", {}).metas || METAS;
const FUERTES = ["Comida", "Cena"];

// `libre` se salta los platos fijos del plan: es lo que hace falta para proponer algo distinto.
export function generaSemana(R, lun, previas = [], libre = false) {
  const rs = recetas(R), g = gustos(R), sem = {}, usos = {}, tipos = {}, usosPrev = {}, MT = metas(R), fija = libre ? {} : val(R, "cfg/nutricion", {}).semana || {};
  previas.forEach((x) => { usosPrev[x] = (usosPrev[x] || 0) + 1; });
  const semilla = Math.floor(difDias("2024-01-01", lun) / 7);
  const ultimos = [...previas];
  for (let d = 0; d < 7; d++) {
    const f = masDias(lun, d);
    sem[f] = {};
    for (const slot of SLOTS) {
      const ops = opciones(R, slot);
      if (!ops.length) { sem[f][slot] = null; continue; }
      const puntua = (id, i) => {
        const r = rs[id], u = usos[id] || 0;
        let s = ((i * 7 + semilla * 3 + d * 5) % 11) / 10; // variedad estable entre dispositivos
        if (g.fav.includes(id)) s += 2.5;
        if (r.rara && !g.fav.includes(id)) s -= 10;
        if (!FUERTES.includes(slot)) return s - (ultimos.slice(-SLOTS.length * 2).includes(id) ? 1.5 : 0);
        if (u) s -= 7 * u; // una vez por semana; el resto de la tanda, al congelador
        if (r.ancla && !u) s += 5;
        if (!u && usosPrev[id]) s -= 2 * usosPrev[id];
        if (r.tanda && quedan(R, id)) s += 1.5;
        if (r.entreSemana && d > 4) s -= 8;
        if (r.tipo.includes("pizza")) s += d === 5 && !u ? 30 : -30;
        for (const m of MT) {
          if (!r.tipo.includes(m.id)) continue;
          const n = tipos[m.id] || 0;
          if (m.min) s += n < m.min ? 3 : -0.5;
          if (m.max && n >= m.max) s -= 9;
        }
        if (r.tipo.includes("huevo") && (tipos.huevo || 0) >= 2) s -= 4;
        if (r.tipo.includes("carne") && slot === "Cena" && r.tipo.some((t) => t === "carne") && rs[sem[f].Comida]?.tipo.includes("carne")) s -= 2.5;
        if (r.tipo.includes("legumbre") && ultimos.slice(-5).some((x) => rs[x]?.tipo.includes("legumbre"))) s -= 6;
        if (r.tipo.includes("pescado") && ultimos.slice(-5).some((x) => rs[x]?.tipo.includes("pescado"))) s -= 5;
        return s;
      };
      const quiere = [fija[d]?.[slot] || []].flat().filter((x) => rs[x] && !rs[x].base && !g.vetadas.includes(x) && permitida(rs[x], g)); // varios platos: uno cada semana; vale una cena a mediodía
      const id = quiere[semilla % quiere.length] || ops.map((o, i) => [o, puntua(o, i)]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
      sem[f][slot] = id;
      ultimos.push(id);
      usos[id] = (usos[id] || 0) + 1;
      if (FUERTES.includes(slot)) rs[id].tipo.forEach((t) => { tipos[t] = (tipos[t] || 0) + 1; });
    }
  }
  return sem;
}

// Rellena solo los días sin menú. Se guardan con t = 1 para que nunca pisen un cambio tuyo.
export function menuQueFalta(R, hoy, semanas = 2) {
  const out = {}, l0 = lunes(hoy), hay = (f) => val(R, "menu/" + f); // uno borrado al deshacer también falta
  if (Array.from({ length: semanas * 7 }, (_, i) => masDias(l0, i)).every(hay)) return out; // lo de siempre: no falta nada
  let previas = [];
  for (let w = 0; w < semanas; w++) {
    const l = masDias(l0, w * 7);
    const dias = Array.from({ length: 7 }, (_, i) => masDias(l, i));
    const s = generaSemana(R, l, previas);
    previas = Object.values(s).flatMap((d) => FUERTES.map((x) => d[x])).filter(Boolean);
    if (dias.every(hay)) continue;
    dias.forEach((f) => { if (!hay(f)) out["menu/" + f] = { v: s[f], t: (R["menu/" + f]?.t || 0) + 1 }; });
  }
  return out;
}
// Un plato que ya no existe o que has vetado se cae del menú.
export const menu = (R, f) => {
  const m = val(R, "menu/" + f, {}), rs = recetas(R), g = gustos(R), out = {};
  for (const s of SLOTS) out[s] = m[s] && rs[m[s]] && permitida(rs[m[s]], g) ? m[s] : opciones(R, s)[0] || null;
  return out;
};
export function repaso(R, lun) {
  const rs = recetas(R), n = {};
  for (let d = 0; d < 7; d++) {
    const m = menu(R, masDias(lun, d));
    FUERTES.forEach((s) => m[s] && rs[m[s]].tipo.forEach((t) => { n[t] = (n[t] || 0) + 1; }));
  }
  return metas(R).map((m) => ({ ...m, van: n[m.id] || 0, ok: m.min ? (n[m.id] || 0) >= m.min : (n[m.id] || 0) <= m.max }));
}

// ── Raciones del día ────────────────────────────────────────────────────────
// La parte de tanda es fija (ya está en el táper). El resto se ajusta a tus calorías.
const redondea = (id, g) => {
  const a = ALIMENTOS[id];
  if (a.u) return Math.max(a.u[2] / (id === "huevo" ? 1 : 2), Math.round(g / a.u[2]) * a.u[2]);
  return g >= 20 ? Math.round(g / 5) * 5 : Math.round(g);
};
// Los primeros días, menos cantidad: `cfg/nutricion.arranque` es una lista de semanas { dicho, media: [platos], sin: { plato: [alimentos] }, salvo: [platos] }.
// En los platos de tanda la media ración es del táper; lo que se hace ese día (pan, fruta) va entero. `salvo`: los días que toca uno de esos, no se quita nada.
// Cuentan desde el día que se empieza de verdad y saltándose las pausas; al acabarse la lista, raciones enteras.
export function arranque(R, f) {
  const N = val(R, "cfg/nutricion", {}), A = N.arranque, ini = mayor(inicio(R), N.arranqueDesde);
  if (!A?.length || !ini || f < ini || difDias(ini, f) > 180) return null;
  let n = 0;
  for (let d = ini; d < f; d = masDias(d, 1)) if (!enPausa(R, d)) n++;
  const i = Math.floor(n / 7);
  return i < A.length ? { ...A[i], n: i + 1 } : null;
}
// Lo que toca comer ese día: tus calorías de siempre o, durante el arranque, lo que suma el plato.
export function metaDia(R, f) {
  const o = objetivos(R);
  if (!arranque(R, f)) return o;
  const m = suma(Object.values(raciones(R, f)).filter(Boolean).map((x) => x.m));
  return { ...o, kcal: Math.round(m.kcal / 10) * 10, prot: Math.round(m.p), carb: Math.round(m.c), grasa: Math.round(m.g) };
}
// Un táper del que se come la mitad sigue contando como uno, `medio`, hasta que cae la otra mitad.
export const sacaRacion = (t, media) => (media && !t.medio ? { ...t, medio: true } : { ...t, quedan: t.quedan - 1, medio: undefined });

export const raciones = recuerda((R, f) => {
  const rs = recetas(R), m = menu(R, f), obj = objetivos(R);
  let fijo = 0, libre = 0;
  for (const s of SLOTS) {
    const r = rs[m[s]];
    if (!r) continue;
    if (r.m) fijo += r.m.kcal; // un plato tuyo con las calorías puestas a mano
    else if (r.tanda) { fijo += macros(r.ing).kcal; libre += macros(r.dia || {}).kcal; } else libre += macros(r.ing).kcal;
  }
  const k = libre ? Math.max(0.7, Math.min(1.4, (obj.kcal - fijo) / libre)) : 1;
  const out = {}, A = arranque(R, f), entero = SLOTS.some((s) => A?.salvo?.includes(m[s]));
  for (const s of SLOTS) {
    const r = rs[m[s]];
    if (!r) { out[s] = null; continue; }
    const media = !!A?.media?.includes(m[s]), x = media ? 0.5 : 1, van = (o) => Object.entries(o || {}).filter(([i]) => entero || !A?.sin?.[m[s]]?.includes(i));
    const esc = (o) => Object.fromEntries(van(o).map(([i, g]) => [i, redondea(i, g * (r.m ? 1 : k) * (r.tanda ? 1 : x))]));
    const tanda = r.tanda ? Object.fromEntries(van(r.ing).map(([i, g]) => [i, g * x])) : {}, dia = esc(r.tanda ? r.dia : r.ing);
    const todo = { ...tanda };
    for (const i in dia) todo[i] = (todo[i] || 0) + dia[i];
    out[s] = { id: m[s], r, tanda, dia, todo, media, m: r.m ? Object.fromEntries(Object.entries(r.m).map(([i, g]) => [i, g * x])) : macros(todo) };
  }
  return out;
});
export const comidos = (R, f) => Object.fromEntries(SLOTS.map((s) => [s, val(R, `comido/${f}/${s}`)]).filter((x) => x[1]));
export const extras = (R, f) => lista(R, `extra/${f}/`);
export const llevas = (R, f) => suma([...Object.values(comidos(R, f)).map((c) => c.m), ...extras(R, f)]);

// ── Congelador y nevera ─────────────────────────────────────────────────────
export const tandas = (R) => lista(R, "tanda/").filter((t) => t.quedan > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
// Lo que lleva demasiado en la nevera: se tira, y el plan no cuenta con ello. Lo descongelado aguanta un día menos.
export const pasado = (t, hoy) => t.sitio === "nevera" && difDias(t.fecha, hoy) >= (t.desc ? 4 : 5);
// Media ración de un táper entero de la nevera: la otra mitad se congela. Lo que ya estuvo congelado, no.
export const sobra = (t, media) => !!(media && t && t.sitio === "nevera" && !t.medio && !t.desc);
export const mitad = (t) => !!t.medio && t.quedan === 1; // un táper con solo media ración
// Con `hoy`, sin contar lo pasado.
export const quedan = (R, rid, hoy) => tandas(R).filter((t) => t.r === rid && !(hoy && pasado(t, hoy))).reduce((a, t) => a + t.quedan, 0);

// El congelador por cajones: cada tanda es una pila con su cajón (nivel) y su sitio dentro (pos).
export const cajones = (R) => Math.max(1, Math.min(5, val(R, "cfg/congelador", {}).niveles || 3));
export const congelador = (R) => tandas(R).filter((t) => t.sitio === "congelador").map((t) => ({ ...t, nivel: Math.min(cajones(R) - 1, t.nivel || 0), pos: t.pos ?? 0 })).sort((a, b) => a.pos - b.pos || a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
export const cajonLibre = (R) => { const n = Array(cajones(R)).fill(0); congelador(R).forEach((t) => { n[t.nivel]++; }); return n.indexOf(Math.min(...n)); };

const diaDeCocina = (R, hoy, para) => {
  const dias = horario(R).diasCocina;
  for (let f = para; f >= hoy; f = masDias(f, -1)) if (dias.includes(dow(f))) return f;
  return para === hoy ? hoy : masDias(para, -1);
};

// Mira hacia delante gastando los táperes en orden y anota qué hay que cocinar y cuándo.
export const prever = (R, hoy, n = 10) => previsto(R, hoy, n);
const previsto = recuerda((R, hoy, n) => {
  const rs = recetas(R), stock = tandas(R).map((t) => ({ ...t })), cocinar = [], plan = {};
  for (let d = 0; d < n; d++) {
    const f = masDias(hoy, d), m = menu(R, f), ya = comidos(R, f), A = arranque(R, f);
    plan[f] = {};
    if (enPausa(R, f)) continue;
    for (const s of SLOTS) {
      const id = m[s], r = rs[id];
      if (!r) continue;
      if (ya[s]) { plan[f][s] = { de: "comido" }; continue; }
      if (!r.tanda) { plan[f][s] = { de: "fresco" }; continue; }
      const media = !!A?.media?.includes(id), va = (t) => (mitad(t) === media ? 0 : 1); // cada ración, de un táper de su tamaño si lo hay
      const mio = stock.filter((t) => t.r === id && t.quedan > 0 && !pasado(t, f)).sort((a, b) => (a.sitio === "nevera" ? 0 : 1) - (b.sitio === "nevera" ? 0 : 1) || va(a) - va(b) || a.fecha.localeCompare(b.fecha))[0];
      if (mio) {
        if (sobra(mio, media)) { mio.quedan--; stock.push({ r: id, quedan: 1, medio: true, sitio: "congelador", fecha: mio.fecha, virtual: true }); } else Object.assign(mio, sacaRacion(mio, media));
        plan[f][s] = mio.virtual ? { de: "tanda", para: mio.fecha } : { de: mio.sitio, tanda: mio.id };
        continue;
      }
      const dia = diaDeCocina(R, hoy, f);
      cocinar.push({ r: id, para: f, slot: s, dia, raciones: r.tanda });
      stock.push({ ...sacaRacion({ quedan: r.tanda }, media), r: id, sitio: "congelador", fecha: dia, virtual: true });
      plan[f][s] = { de: "cocinar", dia };
    }
  }
  return { plan, cocinar };
});

// ── Compra ──────────────────────────────────────────────────────────────────
export const despensa = (R, id) => val(R, "despensa/" + id, { g: 0 }).g;

export const necesidades = recuerda((R, hoy, n = 7) => {
  // En pausa no se compra nada; al acercarse la vuelta, lo de la primera semana entera.
  if (enPausa(R, hoy)) { const d = faltaVolver(R, hoy); if (d === null || d > 3) return { [BASES]: [] }; n += d; }
  const rs = recetas(R), { plan, cocinar } = prever(R, hoy, n + 3), need = {};
  const pide = (id, g, para, uso) => {
    const x = (need[id] ||= { id, g: 0, para, usos: [], l: [] });
    x.g += g;
    x.l.push([para, g, uso]);
    if (para < x.para) x.para = para;
    if (!x.usos.includes(uso)) x.usos.push(uso);
  };
  for (let d = 0; d < n; d++) {
    const f = masDias(hoy, d), rac = raciones(R, f);
    for (const s of SLOTS) {
      if (!plan[f][s] || plan[f][s].de === "comido") continue;
      for (const [i, g] of Object.entries(rac[s].dia)) pide(i, g, f, rac[s].r.n);
    }
  }
  const fin = masDias(hoy, n - 1);
  for (const c of cocinar) if (c.dia <= fin) for (const [i, g] of Object.entries(rs[c.r].ing)) pide(i, g * c.raciones, c.dia, rs[c.r].n);
  // Lo casero no se compra: se hace, y lo que se compra son sus ingredientes.
  const bases = [];
  for (const [id, r] of Object.entries(rs)) {
    const x = r.base && need[r.base], falta = x ? x.g - despensa(R, r.base) : 0;
    if (!x) continue;
    delete need[r.base];
    if (falta < x.g * 0.06) continue;
    const veces = Math.ceil(falta / r.rinde - 0.05) || 1;
    bases.push({ r: id, para: x.para, dia: x.para > hoy ? diaDeCocina(R, hoy, x.para) : hoy, raciones: veces, base: true });
    for (const [i, g] of Object.entries(r.ing)) pide(i, g * veces, bases.at(-1).dia, r.n);
  }
  return Object.assign(need, { [BASES]: bases });
});
const BASES = Symbol("bases");
// Todo lo que toca cocinar: tandas que faltan y las bases caseras que necesitan.
export const porCocinar = (R, hoy, prev = prever(R, hoy)) => [...necesidades(R, hoy)[BASES], ...prev.cocinar].sort((a, b) => a.dia.localeCompare(b.dia));

// Lo pedido en el súper online cuenta como si ya estuviera: ni sale en la lista ni se avisa de que falta.
export function compra(R, hoy) {
  const pedido = new Map((val(R, "super/pedido")?.l || []).map((y) => [y.k, y.g || Infinity]));
  const auto = Object.values(necesidades(R, hoy)).map((x) => {
    const a = ALIMENTOS[x.id], clave = "a:" + x.id, viene = pedido.get(clave) || 0, hay = despensa(R, x.id) + viene, falta = x.g - hay;
    if (falta < Math.max(Math.min(8, x.g / 2), x.g * (viene ? 0.1 : 0.06))) return null; // unos gramos no son un viaje al súper, salvo una especia que se ha acabado
    // `para` es el día en que lo que hay deja de llegar, no el primero en que se usa.
    const l = [...x.l].sort((m, n) => m[0].localeCompare(n[0])), env = Math.ceil(falta / a.env.g);
    let q = hay * 1.06, i = l.findIndex(([, g]) => (q -= g) < 0);
    if (i < 0) i = l.length - 1;
    const usos = [...new Set([...l.slice(i), ...l].map((y) => y[2]))], frio = congelar(x.id, [...new Set(l.slice(i).map((y) => y[0]))], hoy);
    return { ...x, l, usos, para: l[i][0], clave, n: a.n, pasillo: a.pasillo, falta, env, frio, texto: envases(x.id, env), euros: env * val(R, "precio/" + x.id, a.precio), color: a.color };
  }).filter(Boolean);
  const P = enPausa(R, hoy), sup = P && !auto.length ? [] : suplementosActivos(R).filter((s) => s.stock !== null && s.stock <= 7 && !pedido.has("s:" + s.id)).map((s) => ({ clave: "s:" + s.id, id: s.id, n: s.n, pasillo: "Suplementos", texto: s.stock ? `queda${s.stock > 1 ? "n" : ""} ${s.stock} toma${s.stock > 1 ? "s" : ""}` : "se ha acabado", para: masDias(P ? vuelta(R) || hoy : hoy, Math.max(0, s.stock)), usos: [], euros: 0, color: "#cfd6dd" }));
  const mano = lista(R, "compra/").filter((x) => !x.ok && !pedido.has("m:" + x.id)).map((x) => ({ ...x, clave: "m:" + x.id, pasillo: x.pasillo || pasilloDe(x.n), texto: x.cant || "", usos: [], euros: 0, color: "#c9cdd3", mano: true }));
  return [...mano, ...auto, ...sup];
}
// Lo que esta noche hay que pasar del congelador a la nevera para mañana, de lo que se compró fresco.
export const sacarFresco = (R, hoy) => (enPausa(R, masDias(hoy, 1)) ? [] : aSacar(R, necesidades(R, hoy, 2), masDias(hoy, 1)));

// ── Suplementos ─────────────────────────────────────────────────────────────
export function suplementosActivos(R) {
  const c = val(R, "cfg/suplementos", {});
  return Object.entries(SUPLEMENTOS).map(([id, s]) => ({ id, ...s, on: s.defecto, stock: null, ...(c[id] || {}) })).filter((s) => s.on);
}

// ── Entreno ─────────────────────────────────────────────────────────────────
const porFecha = recuerda((R) => lista(R, "sesion/").sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id)));
export const sesiones = (R) => porFecha(R).slice();
// El plan de entreno: el de serie o el que haya mandado el entrenador (cfg/entreno).
//   sesiones: { "Pecho, dominadas y pierna": ["Dominadas", { n, series: ["aprox","tope"], reps: [6, 10], pausa, nota, fallo, en: { fase: {...} } }] }
//   fases:    { id: { n, series, reps, pausa, min, lema, dura? } }  (dura = nº de sesiones; ultimo = cambios para el último ejercicio;
//             puestos = series según el orden del ejercicio; confirma = pregunta antes de empezar)
export function planEntreno(R) {
  const c = val(R, "cfg/entreno", {}), fases = c.fases || FASES, ids = Object.keys(fases);
  const total = sesiones(R).filter((s) => delPlan(s) && s.fecha >= mayor(c.desde, inicio(R))).length;
  let quedan = total, fase = ids.at(-1), pide = null, antes = null;
  for (const i of ids) {
    // Una fase con `confirma` espera tu sí; hasta entonces sigues en la anterior y esas sesiones no cuentan para ella.
    if (fases[i].confirma && antes) { const ok = c.oks?.[i]; if (ok === undefined) { pide = total >= (c.luego || 0) ? i : null; fase = antes; break; } quedan = total - ok; }
    antes = i;
    if (!fases[i].dura || quedan < fases[i].dura) { fase = i; break; }
    quedan -= fases[i].dura;
  }
  if (c.fase && fases[c.fase]) { fase = c.fase; pide = null; }
  return { sesiones: c.sesiones || WORKOUT_TEMPLATES, fases, fase, F: fases[fase], notas: c.notas, pide, total };
}
export const ejercicio = (R, n) => { const x = val(R, "cfg/entreno", {}).ejercicios?.[n] || EXERCISE_LIBRARY.find((e) => e.name === n) || val(R, "ejercicio/" + n) || delCatalogo(n); return { muscle: "Core", cues: [], ...x, name: n }; };
export const biblioteca = (R) => [...new Set([...EXERCISE_LIBRARY.map((e) => e.name), ...Object.keys(val(R, "cfg/entreno", {}).ejercicios || {}), ...lista(R, "ejercicio/").map((e) => e.id)])].map((n) => ejercicio(R, n));
// Tus rutinas: rutina/ID = { n, l } con los ejercicios como en una sesión del plan. Van aparte: ni lo cambian ni cuentan para sus fases ni para qué sesión toca.
export const LIBRE = "Entreno libre";
export const rutinas = (R) => lista(R, "rutina/").sort((a, b) => a.id.localeCompare(b.id));
const delPlan = (s) => suya(s) && !s.rutina;
function deSesion(R, S, sesion) {
  const v = val(R, "vivo"), mia = v?.rutina && v.nombre === sesion ? val(R, "rutina/" + v.rutina)?.l || [] : null;
  return mia || S[sesion] || rutinas(R).find((r) => r.n === sesion)?.l || [];
}
export const SIN_FALLO = ["Press francés", "Pullover mancuerna"];
// Lo que toca hacer en un ejercicio: lo propio de la sesión y, si no dice nada, lo de la fase.
export function pauta(R, sesion, n) {
  const { sesiones: S, F, fase } = planEntreno(R), l = deSesion(R, S, sesion), i = l.findIndex((x) => (x.n || x) === n), e = typeof l[i] === "object" ? l[i] : {};
  const cuantas = F.puestos && F.puestos[Math.min(Math.max(i, 0), F.puestos.length - 1)];
  const suyo = i < 0 && Object.values(S).flat().find((x) => x.n === n); // si hoy va fuera de su sesión, sus repeticiones siguen siendo las suyas
  const p = { series: cuantas ? Array(cuantas).fill(F.series[0]) : F.series, reps: enSegundos(n) ? [20, 45] : F.reps, pausa: F.pausa, ...(ejercicio(R, n).lado ? { nota: "Las repeticiones son por cada lado." } : {}), ...(i >= 0 && i === l.length - 1 ? F.ultimo : {}), ...(suyo ? { reps: suyo.reps || F.reps, ...(suyo.fijo ? { fijo: true } : {}) } : {}), ...e, ...e.en?.[fase], n, fase };
  return p.fallo && !SIN_FALLO.includes(n) ? { ...p, series: p.series.map((t) => (t === "dura" ? "tope" : t)) } : p;
}
// En cuántos ejercicios has mejorado entre la primera y la última vez de las últimas n sesiones.
export function subidas(R, n = 9) {
  const v = {};
  for (const s of sesiones(R).filter(suya).slice(-n)) for (const e of s.ejercicios) if (e.n !== "Dominadas fáciles") {
    const b = e.series.filter(puntua).sort((a, c) => c.kg - a.kg || c.reps - a.reps)[0];
    if (b) (v[e.n] ||= []).push(b);
  }
  const l = Object.values(v).filter((x) => x.length > 1);
  return { de: l.length, suben: l.filter((x) => { const a = x[0], b = x.at(-1); return b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps); }).length };
}
// Metas a largo plazo que trae el plan (cfg/entreno.metas), con lo que llevas de cada una.
export function metasEntreno(R, hoy) {
  const l = lunes(hoy), cs = cintas(R), ses = sesiones(R);
  return (val(R, "cfg/entreno", {}).metas || []).map((m) => {
    let va = 0, de = 0, u = "";
    if (m.ejercicio) { va = Math.max(0, ...ses.filter(suya).flatMap((s) => s.ejercicios.filter((e) => e.n === m.ejercicio).flatMap((e) => e.series.map((x) => (m.kg ? x.kg : x.reps))))); u = m.kg ? "kg" : "repes"; }
    if (m.peso) { const p = pesos(R).filter((x) => !x.antes); va = p.length ? p.at(-1).kg : val(R, "cfg/perfil", {}).peso || 0; de = val(R, "cfg/perfil", {}).peso || 0; u = "kg"; }
    if (m.cinta) { va = Math.max(0, ...cs.filter((c) => c.entera).map((c) => +c.plan.split("×")[1])); u = "min"; }
    if (m.semana) { va = [...ses, ...cs].filter((s) => s.fecha >= l).length; u = "esta semana"; }
    const fin = m.kg || m.reps || m.peso || m.cinta || m.semana;
    return { n: m.n, va, fin, u, parte: Math.max(0, Math.min(1, fin === de ? 1 : (va - de) / (fin - de))) };
  });
}
export function siguienteSesion(R) {
  const O = Object.keys(planEntreno(R).sesiones), h = sesiones(R).filter((s) => delPlan(s) && O.includes(s.nombre) && s.fecha >= inicio(R));
  return O[h.length ? (O.indexOf(h.at(-1).nombre) + 1) % O.length : 0];
}
// ── Cinta ───────────────────────────────────────────────────────────────────
export const cintas = (R) => lista(R, "cinta/").sort((a, b) => a.fecha.localeCompare(b.fecha));
export const tocaCinta = (R, f) => !enPausa(R, f) && val(R, "toca/" + f)?.on === undefined && !tocaEntreno(R, f) && horario(R).diasCinta.includes(dow(f));
export function cinta(R) {
  const c = val(R, "cfg/entreno", {}), C = { ...CINTA, ...c.cinta };
  let van = cintas(R).filter((x) => x.fecha >= mayor(C.desde, inicio(R))).length;
  const p = C.pasos.find((x) => { if (!x.dura || van < x.dura) return true; van -= x.dura; return false; }) || C.pasos.at(-1);
  const tramos = [{ t: "calienta", s: C.calienta * 60, kmh: C.andar }];
  for (let i = 1; i <= p.rondas; i++) {
    tramos.push({ t: "corre", s: p.corre * 60, kmh: C.trotar, vuelta: i });
    if (p.anda && i < p.rondas) tramos.push({ t: "anda", s: p.anda * 60, kmh: C.andar });
  }
  tramos.push({ t: "suave", s: C.suave * 60, kmh: C.andar });
  return { tramos, rondas: p.rondas, extra: C.extra?.[planEntreno(R).fase], min: Math.round(tramos.reduce((a, t) => a + t.s, 0) / 60),
    sub: p.rondas > 1 ? `${p.rondas} veces ${p.corre} min de trote y ${p.anda} andando` : `${p.corre} min de trote seguidos` };
}
// En qué tramo va: todo sale de la hora de inicio.
export function tramoDe(v, ahora) {
  const total = v.tramos.reduce((a, t) => a + t.s, 0), van = Math.min(total, Math.max(0, Math.floor(((v.parado || ahora) - v.ini) / 1000)));
  let q = van;
  for (let i = 0; i < v.tramos.length; i++) { if (q < v.tramos[i].s) return { i, quedan: v.tramos[i].s - q, van, total, fin: false }; q -= v.tramos[i].s; }
  return { i: v.tramos.length - 1, quedan: 0, van, total, fin: true };
}
// Qué sesión caerá en un día futuro, contando los entrenos que hay de por medio.
function sesionDe(R, f, hoy) {
  const O = Object.keys(planEntreno(R).sesiones), ya = sesiones(R).some((s) => s.fecha === hoy);
  let i = O.indexOf(siguienteSesion(R));
  for (let d = hoy; d < f; d = masDias(d, 1)) if (tocaEntreno(R, d) && !(d === hoy && ya)) i++;
  return O[i % O.length];
}
// Los días fijos de la semana, salvo los que se hayan movido a mano (toca/FECHA).
export const tocaEntreno = (R, f) => !enPausa(R, f) && (val(R, "toca/" + f)?.on ?? horario(R).diasEntreno.includes(dow(f)));

// ── Agenda ──────────────────────────────────────────────────────────────────
export function cae(x, f) {
  if (!x.fecha || f < x.fecha || (x.hasta && f > x.hasta)) return false;
  if (x.saltos?.includes(f)) return false;
  if (x.cada && difDias(x.fecha, f) % (x.cada * (x.rep === "semana" ? 7 : 1))) return false; // cada 2 días, cada 3 semanas
  switch (x.rep) {
    case "dia": return true;
    case "laborable": return dow(f) < 5;
    case "semana": return dow(f) === dow(x.fecha);
    // El día 31 (o el 29 de febrero) cae en el último día de los meses más cortos.
    case "mes": return +f.slice(8) === Math.min(+x.fecha.slice(8), new Date(+f.slice(0, 4), +f.slice(5, 7), 0).getDate());
    case "año": return f.slice(5, 7) === x.fecha.slice(5, 7) && +f.slice(8) === Math.min(+x.fecha.slice(8), new Date(+f.slice(0, 4), +f.slice(5, 7), 0).getDate());
    default: return f === x.fecha;
  }
}
// Los de Google, con lo que hayas cambiado aquí y aún no haya llegado allí.
function deGoogle(R, google) {
  const c = lista(R, "gcambio/");
  return google.filter((e) => !(e.de && val(R, "evento/" + e.de))).flatMap((e) => {
    let x = e;
    for (const y of c) if (y.g === e.g && (y.todos || y.ini === e.ini)) { if (y.borrar) return []; x = y.todos ? { ...x, n: y.n } : { ...x, n: y.n, fecha: y.fecha, finFecha: y.fecha, hora: y.hora, fin: y.fin }; }
    return [x];
  });
}
export const eventos = (R, f, google = []) => [
  ...lista(R, "evento/").filter((e) => cae(e, f)).map((e) => ({ ...e, tipo: "evento", dia: f })),
  ...deGoogle(R, google || []).filter((e) => e.fecha <= f && (e.finFecha || e.fecha) >= f).map((e) => ({ ...e, id: "g" + e.id, tipo: "google", hora: e.fecha === f ? e.hora : null })),
];
export const tareas = (R, f, hoy) => lista(R, "tarea/").filter((t) => {
  if (t.rep) return cae(t, f);
  const fin = Object.keys(t.hechas || {})[0];
  if (fin) return fin === f;
  return t.fecha === f || (f === hoy && t.fecha < hoy); // lo atrasado pasa a hoy
}).map((t) => ({ ...t, dia: f, hecho: !!t.hechas?.[f], atrasada: !t.rep && t.fecha < f && !t.hechas?.[f] }));

export function agenda(R, f, hoy, google = [], prev = prever(R, hoy, Math.max(10, difDias(hoy, f) + 2))) {
  const h = horario(R), rac = raciones(R, f), ya = comidos(R, f), out = [], rs = recetas(R), P = enPausa(R, f);
  for (const s of SLOTS) {
    if (!rac[s] || (P && !ya[s])) continue;
    const c = ya[s], id = c ? c.r : rac[s].id;
    out.push({ k: "comida-" + s, tipo: "comida", slot: s, hora: h[s], n: c?.n || rs[id]?.n || "Comida", rid: id, rac: c ? { ...rac[s], ...(rs[c.r] ? { id: c.r, r: rs[c.r] } : {}), m: c.m } : rac[s], de: prev.plan[f]?.[s]?.de, hecho: !!c });
  }
  const hechas = sesiones(R).filter((s) => s.fecha === f);
  if (hechas.length) out.push({ k: "entreno", tipo: "entreno", hora: h.entreno, n: hechas[0].nombre, hecho: true });
  else if (tocaEntreno(R, f)) out.push({ k: "entreno", tipo: "entreno", hora: h.entreno, n: sesionDe(R, f, hoy), sub: `${planEntreno(R).F.n}, ${planEntreno(R).F.min} min${val(R, "cfg/nutricion", {}).antesFuerza ? ". " + val(R, "cfg/nutricion", {}).antesFuerza : ""}`, hecho: false });
  const co = cintas(R).some((c) => c.fecha === f);
  if (co || tocaCinta(R, f)) { const c = cinta(R); out.push({ k: "cinta", tipo: "entreno", hora: h.entreno, n: "Cinta", sub: `${c.sub}, ${c.min} min`, hecho: co }); }
  const cocina = f >= hoy ? porCocinar(R, hoy, prev) : [];
  cocina.filter((c) => c.dia === f).forEach((c) => out.push({ k: "cocinar-" + c.r, tipo: "cocinar", hora: horaCocina(h, f, c, rs[c.r]), n: "Cocinar " + bajo(rs[c.r].n), rid: c.r, min: rs[c.r].min, c, hecho: false }));
  // Lo que comes mañana del congelador, a la nevera esta noche.
  const man = prev.plan[masDias(f, 1)] || {};
  for (const s of SLOTS) if (man[s]?.de === "congelador") out.push({ k: "descongelar-" + s, tipo: "descongelar", hora: "21:00", media: raciones(R, masDias(f, 1))[s]?.media, n: `Pasar a la nevera${raciones(R, masDias(f, 1))[s]?.media ? ", media ración" : ""}: ` + bajo(rs[menu(R, masDias(f, 1))[s]].n), tanda: man[s].tanda, hecho: false });
  // La víspera: avena a la nevera, legumbre en remojo.
  const vis = (rid, n) => out.push({ k: "prep" + rid, tipo: "preparar", hora: "21:30", n, rid, hecho: !!val(R, `prep/${f}/${rid}`) });
  if (f >= hoy) {
    const mm = menu(R, masDias(f, 1));
    if (!enPausa(R, masDias(f, 1))) for (const s of SLOTS) if (rs[mm[s]]?.vispera) vis(mm[s], rs[mm[s]].vispera);
    cocina.filter((c) => c.dia === masDias(f, 1) && rs[c.r].remojo).forEach((c) => vis(c.r, rs[c.r].remojo));
  }
  eventos(R, f, google).forEach((e) => out.push({ k: e.tipo + e.id, ...e, hecho: false }));
  tareas(R, f, hoy).forEach((t) => out.push({ k: "tarea" + t.id, tipo: "tarea", ...t }));
  if (f >= hoy && !P) suplementosActivos(R).forEach((s) => out.push({ k: "supl" + s.id, tipo: "suplemento", hora: h[s.con || "Comida"], n: s.n, sid: s.id, dosis: s.dosis, hecho: !!val(R, `supl/${f}/${s.id}`) }));
  return out.sort((a, b) => (a.hora ? aMin(a.hora) : -1) - (b.hora ? aMin(b.hora) : -1) || ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo]);
}
const ORDEN_TIPO = { google: 0, evento: 0, tarea: 1, cocinar: 2, comida: 3, suplemento: 4, entreno: 5, descongelar: 6, preparar: 7 };
function horaCocina(h, f, c, r) {
  const base = dow(f) < 5 ? h.cocina : h.cocinaFinde;
  if (f !== c.para || !c.slot) return base;
  const tope = restaHora(h[c.slot], r.min + 10); // que esté a tiempo para comer
  return aMin(tope) < aMin(base) ? tope : base;
}
const restaHora = (h, m) => { const t = Math.max(0, aMin(h) - m); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
export const bajo = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export const finDe = (i) => (i.fin ? aMin(i.fin) + (aMin(i.fin) <= aMin(i.hora) ? 1440 : 0) : aMin(i.hora) + 60); // el que acaba pasada la medianoche sigue vivo
export const acostarse = (h) => aMin(h.dormir) + (aMin(h.dormir) < aMin(h.despertar) ? 1440 : 0); // las 00:30 son de este día, no de la madrugada anterior
// Una sola cosa: lo último que ya toca (entre lo de la misma hora, lo primero) y, si no hay nada, lo siguiente.
// Lo pendiente de hace más de 3 h no te persigue. Un evento que ya ha empezado no tapa lo que se puede marcar.
export function ahora(items, d) {
  const m = minDe(d);
  const vivo = items.filter((i) => !i.hecho && i.hora && i.tipo !== "suplemento" && (["evento", "google"].includes(i.tipo) ? finDe(i) > m : aMin(i.hora) > m - 180));
  const ya = vivo.filter((i) => aMin(i.hora) <= m), mio = ya.filter((i) => !["evento", "google"].includes(i.tipo)), l = mio.length ? mio : ya;
  return l.find((i) => i.hora === l.at(-1).hora) || vivo[0] || null;
}
// Lo que se ha quedado atrás y aún se puede hacer: el entreno, todo el día; lo demás, 3 h.
export const atras = (items, d, y) => { const m = minDe(d); return items.filter((i) => !i.hecho && i.hora && i !== y && aMin(i.hora) <= m && !(y && i.hora === y.hora) && (i.tipo === "entreno" || (["comida", "tarea", "cocinar", "descongelar", "preparar"].includes(i.tipo) && aMin(i.hora) > m - 180))); };
// Un evento que pisa el entreno de ese día. en: { k, hora }.
export function choca(R, en, e) {
  if (!en?.hora || !e.hora) return false;
  const a = aMin(en.hora), b = a + (en.k === "entreno" ? planEntreno(R).F.min || 45 : 30);
  return aMin(e.hora) < b && finDe(e) > a;
}
// La pregunta de la noche está contestada si hay diario de ese día o si se ha hablado. `dia`: el día por el que se preguntaba.
export const contada = (R, f) => !!val(R, "diario/" + f) || lista(R, "charla/").some((m) => m.modo === "noche" && m.de === "yo" && (m.dia || m.fecha) === f);
// Ayer, si había plan y se quedó a medias sin contestar. Nada más: lo de antes no se reclama.
export function quedaAyer(R, hoy) {
  const f = masDias(hoy, -1), ya = comidos(R, f);
  return val(R, "menu/" + f) && !enPausa(R, f) && !contada(R, f) && SLOTS.some((s) => !ya[s]) && (finPausa(R, hoy) || Object.keys(R).some((k) => /^(comido|sesion)\//.test(k))) ? f : null;
}
export const tocaPeso = (R, hoy) => { const u = pesos(R).at(-1); return !!val(R, "cfg/perfil") && (!u || difDias(u.fecha, hoy) >= 7); };

// El repaso de la semana está hecho si lo has visto en su pantalla o si lo has hablado.
export const repasada = (R, hoy) => !!val(R, "repaso/" + lunes(hoy)) || lista(R, "charla/").some((m) => m.modo === "semana" && m.de === "yo" && m.fecha >= lunes(hoy));

// ── Avisos: que no se te pase nada ──────────────────────────────────────────
export function avisos(R, d, google = []) {
  const hoy = iso(d), man = masDias(hoy, 1), rs = recetas(R), out = [], P = enPausa(R, hoy), faltan = faltaVolver(R, hoy);
  const prev = prever(R, hoy), pc = porCocinar(R, hoy, prev), lst = compra(R, hoy).filter((x) => !x.mano);
  const pon = (p, k, icono, n, sub, accion) => out.push({ p, k, icono, n, sub, accion });

  for (const x of lista(R, "propuesta/")) pon(0, "propuesta-" + x.id, /^entrenador/.test(x.plan.de || "") ? "entreno" : "chef", x.plan.titulo, "Tu plan nuevo. Míralo y dime si lo pongo", { ir: "propuesta-" + x.id });
  for (const n of lista(R, "nota/").filter((n) => !n.vista)) pon(2, "nota-" + n.id, n.de === "entrenador" ? "entreno" : "chef", n.titulo, n.texto, { nota: n.id });
  if (faltan > 1 && lst.length) pon(1, "vuelta", "compra", `Compra para empezar ${cuando(vuelta(R), hoy)}`, lst.length === 1 ? "Falta una cosa para la primera semana" : `Faltan ${lst.length} cosas para la primera semana`, { ir: "compra" });
  if (!val(R, "cfg/perfil")) pon(1, "perfil", "peso", "Pon tus datos", "Sin tu peso y tu altura, las raciones son genéricas", { ir: "ajustes-comida" });
  // Al acabar el día, un minuto para contar cómo ha ido. El domingo, la semana entera.
  const ayer = minDe(d) < 720 && quedaAyer(R, hoy), h = horario(R);
  if (ayer) pon(1, "ayer", "noche", "¿Cómo fue ayer?", "Un toque y listo, o me lo cuentas", { ir: "charla-noche" });
  if (!P && minDe(d) >= acostarse(h) - 120 && !contada(R, hoy)) pon(1, "noche", "noche", "¿Cómo ha ido el día?", "Un toque y listo, o me lo cuentas", { ir: "charla-noche" });
  if (!P && dow(hoy) === 6 && minDe(d) >= 600 && !repasada(R, hoy)) pon(2, "semana", "semana", "Tu semana, repasada", "Cómo ha ido y qué cambiaría", { ir: "repaso" });
  const urge = faltan > 1 ? [] : lst.filter((x) => x.para <= man);
  if (urge.length) {
    const usos = [...new Set(urge.flatMap((x) => x.usos))];
    pon(1, "falta", "compra", urge.length === 1 ? `Te falta ${bajo(urge[0].n)}` : `Te faltan ${urge.length} cosas para ${urge.some((x) => x.para === hoy) ? "hoy" : "mañana"}`,
      urge.length === 1 ? `Para ${bajo(usos[0] || "tu rutina")}` : urge.slice(0, 3).map((x) => x.n).join(", ") + (urge.length > 3 ? "…" : ""), { ir: "compra" });
  }
  if (minDe(d) >= 19 * 60) for (const n of sacarFresco(R, hoy)) pon(1, "sacar-" + n, "descongelar", `Saca del congelador: ${n}`, "A la nevera esta noche, para mañana", { ir: "comida" });
  for (const c of pc.filter((c) => c.dia === man && rs[c.r].remojo && !val(R, `prep/${hoy}/${c.r}`)))
    pon(1, "remojo-" + c.r, "remojo", `Esta noche: ${bajo(rs[c.r].remojo)}`, `Mañana cocinas ${bajo(rs[c.r].n)}. Tócalo cuando estén en agua`, { remojo: c.r });
  for (const c of pc.filter((c) => difDias(hoy, c.dia) <= 2)) {
    const falta = Object.entries(rs[c.r].ing).filter(([i, g]) => despensa(R, i) < g * c.raciones * 0.94).length;
    pon(c.dia === hoy ? 1 : 2, "cocina-" + c.r, "olla", `Cocina ${bajo(rs[c.r].n)} ${cuando(c.dia, hoy)}`,
      `${c.base ? "" : `${c.raciones} raciones, `}${rs[c.r].min} min. ${falta ? (falta === 1 ? "Falta 1 ingrediente" : `Faltan ${falta} ingredientes`) : "Tienes todo"}`, { cocinar: c.r });
  }
  for (const t of P ? [] : tandas(R).filter((t) => t.sitio === "nevera")) {
    const e = difDias(t.fecha, hoy), max = t.desc ? 2 : 3;
    if (e >= max && rs[t.r]) pon(1, "nevera-" + t.id, "nevera", `${rs[t.r].n}: ${e >= max + 2 ? "mejor tíralo" : "cómelo hoy"}`, `Lleva ${e} días en la nevera`, { ir: "comida-casa" });
  }
  if (!P) for (const t of tandas(R).filter((t) => t.sitio === "congelador" && difDias(t.fecha, hoy) > 75)) if (rs[t.r]) pon(3, "viejo-" + t.id, "nevera", `Gasta pronto: ${bajo(rs[t.r].n)}`, "Lleva más de dos meses y medio congelado", { ir: "comida-casa" });
  const en = tocaEntreno(R, man) ? { k: "entreno", hora: h.entreno } : tocaCinta(R, man) ? { k: "cinta", hora: h.entreno } : null;
  for (const e of eventos(R, man, google)) {
    const c = choca(R, en, e);
    pon(c ? 1 : 2, "man-" + e.id, "calendario", `Mañana: ${e.n}`, (e.hora ? `A las ${e.hora}` : "Todo el día") + (c ? ". Coincide con tu entreno" : ""), { ir: "agenda" });
    if (c) out.unshift({ ...out.pop(), ...(en.k === "entreno" ? { pasa: man } : {}) }); // lo primero, y las pesas se pasan a otro día de un toque
  }
  if (!P) for (const s of suplementosActivos(R)) if (s.stock !== null && s.stock <= 7) pon(3, "sup-" + s.id, "supl", s.stock ? `Te queda${s.stock > 1 ? "n" : ""} ${s.stock} día${s.stock > 1 ? "s" : ""} de ${bajo(s.n)}` : `Se ha acabado: ${bajo(s.n)}`, "Ya está en la lista de la compra", { ir: "compra" });
  if (P) return out.sort((a, b) => a.p - b.p);
  const ses = sesiones(R), sin = ses.some(suya) && difDias(mayor(ses.at(-1).fecha, finPausa(R, hoy)), hoy);
  if (sin >= 5) pon(2, "entreno", "entreno", `${sin} días sin entrenar`, `Te toca ${bajo(siguienteSesion(R))}`, { ir: "entreno" });
  const PL = planEntreno(R);
  if (PL.pide) pon(2, "fase-" + PL.pide, "entreno", `¿Pasamos a "${PL.fases[PL.pide].n}"?`, "Has completado la fase. Mira si te conviene subir", { fase: PL.pide });
  const pe = pesos(R);
  if (tocaPeso(R, hoy) && minDe(d) <= aMin(h.Desayuno) && !comidos(R, hoy).Desayuno) pon(3, "peso", "peso", "Toca pesarse", pe.length ? "Con un dato a la semana ajusto tus calorías" : "Con tu peso real cuadro las raciones", { pesar: true });
  const t = tendencia(R, hoy);
  if (t?.paso) pon(2, "ajuste", "peso", `${t.paso > 0 ? "Sube" : "Baja"} ${Math.abs(t.paso)} kcal al día`, `Vas a ${dichoReal(t)} kg por semana y buscas ${dichoQuiere(t)}`, { ajustar: t.paso });
  return out.sort((a, b) => a.p - b.p);
}
