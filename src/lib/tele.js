// Lo que enseña una tele: datos ya masticados para que hasta una de 2015 pueda pintarlos (src/tele/pinta.js).
import { agenda, ahora, avisos, bajo, cinta, cintas, compra, ejercicio, eventos, horario, llevas, metaDia, pauta, planEntreno, raciones, recetas, sesiones, siguienteSesion, suplementosActivos, tareas, tocaCinta, tocaEntreno, tramoDe } from "./motor.js";
import { cantidad } from "./nutricion.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { otroPeso } from "./discos.js";
import { puntua } from "./tipos.js";
import { ASALTO, comoSePesa, enSegundos, TIPO_SERIE, WARMUP_STEPS } from "../data/ejercicios.js";
import { cual, D } from "./dibujos.js";
import { cual as deSerie } from "./figuras.js";
import { enPausa, vuelta } from "./pausa.js";
import { teleOscura } from "./aspecto.js";
import { val } from "./registros.js";
import { dibujoDe } from "./objetos.js";
import { cocinar, comer, comprado, descomer, descongela, preparado, supl, tarea } from "./hacer.js";
import * as E from "./entreno.js";
import { aMin, cuando, deIso, DIAS, dow, iso, largo, masDias, minDe } from "./fecha.js";

// Los de la biblioteca grande llevan su dibujo apuntado; están en la carpeta mas/.
const figura = (n, R) => deSerie(n) || (R && ejercicio(R, n).f ? "mas/" + ejercicio(R, n).f : null);
const DIBUJO = { evento: "calendario", google: "calendario", cocinar: "olla", preparar: "remojo", descongelar: "taper", tarea: "lapiz" };
const peso = (s, bw) => (bw ? `${s.reps} repes` : !s.kg ? `${s.reps} repes` : `${String(s.kg).replace(".", ",")} kg × ${s.reps}`);
const sub = (i) => (i.tipo === "comida" ? `${i.slot}, ${Math.round(i.rac.m.kcal)} kcal${{ congelador: ". Está en el congelador", nevera: ". Está en la nevera", cocinar: ". Hay que cocinarlo" }[i.de] || ""}` : i.tipo === "entreno" || i.tipo === "cocinar" ? i.sub || (i.min ? `${i.min} min` : "") : i.lugar || i.dosis || "");

export function datosTele(R0, d, google = []) {
  const hoy = iso(d), parado = enPausa(R0, hoy), R = parado ? { ...R0, "cfg/pausa": { ...R0["cfg/pausa"], v: null } } : R0;
  const base = { oscuro: teleOscura(R, d), fecha: largo(hoy), hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` };
  const v = val(R, "vivo"), c = val(R, "corriendo"), t = cocinando(R, +d), rs = recetas(R);
  // Un entreno a medias no se cuela en la pantalla: la tele avisa de que está en curso y se abre si se quiere.
  const curso = c ? { modo: "cinta", ...cintaVa(c, +d) } : v ? { modo: "vivo", ...vivoVa(R, v, +d) } : null;
  if (t) return { ...base, curso, modo: "receta", ...recetaVa(R, rs[t.r], t, +d) };
  // En pausa se enseña cómo sería el día, avisando, y sin nada que marcar: así no se apunta comida que no toca.
  const pases = [paseHoy(R, d, hoy, google), paseDia(R, d, hoy, google), ...paseCompra(R, hoy), paseCalendario(R, hoy, google), curso ? paseCurso(curso) : paseEntreno(R, hoy)], u = val(R, "tele/ultimo");
  if (curso && pases[0].y?.hacer && /^(cinta|empezar)$/.test(pases[0].y.hacer.que)) Object.assign(pases[0].y, { hacer: { que: "abre" }, boton: "Seguir" });
  if (parado) for (const p of pases) { delete p.hacer; if (p.aviso) p.aviso = null; (p.l || []).forEach((x) => delete x.hacer); if (p.y) { delete p.y.hacer; delete p.y.ver; } }
  return { ...base, curso, modo: "pases", pausa: parado ? (vuelta(R0) ? `En pausa. Empiezas ${cuando(vuelta(R0), hoy)}` : "En pausa. Así sería un día normal") : null, ultimo: u && +d - u.t < 15000 ? u.n : null, pases };
}

// La receta que está puesta. Si nadie la toca en tres horas, ni le queda tiempo, es que se ha quedado olvidada.
const cocinando = (R, ahora) => { const t = val(R, "tele/cocina"); return t && recetas(R)[t.r] && ahora - Math.max(R["tele/cocina"].t, t.fin || 0) < 3 * 36e5 ? t : null; };
// Lo que se puede dar por hecho desde el mando
// `f` y `ya`: el día y cómo estaba cuando se pintó. Si entre medias lo ha marcado el móvil o ha pasado la medianoche, pulsar no hace nada.
const hacerDe = (i, f) => { const h = i.tipo === "comida" ? { que: "comer", slot: i.slot } : i.tipo === "tarea" ? { que: "tarea", id: i.id } : i.tipo === "suplemento" ? { que: "supl", id: i.sid } : i.tipo === "preparar" ? { que: "prep", id: i.rid } : null; return h ? { ...h, f, ya: !!i.hecho } : i.tipo === "descongelar" ? { que: "baja", k: i.k } : i.tipo === "cocinar" ? { que: "receta", r: i.rid, n: i.c.raciones } : i.tipo === "entreno" ? (i.n === "Cinta" ? { que: "cinta" } : { que: "empezar", n: i.n }) : null; };
// Cómo se hace una comida: la tanda entera si aún hay que cocinarla; el plato del día, con sus cantidades de hoy.
const verDe = (i, f) => (i.tipo !== "comida" ? null : i.de === "cocinar" ? { que: "receta", r: i.rid, n: i.rac.r.tanda } : !i.rac.r.tanda && i.rac.r.pasos?.length ? { que: "receta", r: i.rid, n: 1, f, slot: i.slot } : null);
const BOTON = { comida: "Me lo he comido", entreno: "Empezar", cocinar: "Ver receta", descongelar: "Ya está en la nevera" };
const dibDe = (i) => D[i.tipo === "comida" ? cual(i.rac.r) : i.n === "Cinta" ? "zapatilla" : i.tipo === "entreno" ? "mancuerna" : DIBUJO[i.tipo] || "pastilla"] || D.lapiz;
function faltan(hora, d) { const m = aMin(hora) - minDe(d); return m <= 0 ? "Ahora" : m < 60 ? `En ${m} min` : `A las ${hora}`; }

function paseHoy(R, d, hoy, google) {
  const items = agenda(R, hoy, hoy, google), y = ahora(items, d), m = minDe(d), urge = avisos(R, d, google).filter((a) => a.p === 1)[0];
  const ej = y?.tipo === "entreno" && (y.n === "Cinta" ? null : planEntreno(R).sesiones[y.n]?.map((x) => x.n || x)[0]);
  return {
    t: "hoy", y: y && { n: y.n, cuando: faltan(y.hora, d), sub: sub(y), dib: dibDe(y), humo: y.tipo === "comida" && ["Comida", "Cena"].includes(y.slot), fig: ej ? figura(ej) : null, hacer: hacerDe(y, hoy), boton: BOTON[y.tipo] || "Hecho", ver: verDe(y, hoy) },
    luego: items.filter((i) => i !== y && !i.hecho && i.hora && i.tipo !== "suplemento" && aMin(i.hora) >= m - 30).map((i) => ({ hora: i.hora, n: i.n })),
    aviso: urge ? { n: urge.n, sub: urge.sub } : null,
  };
}
// El día como un camino: cada comida es un escalón. Coordenadas ya hechas, sobre 1000 x 300.
function paseDia(R, d, hoy, google) {
  const items = agenda(R, hoy, hoy, google), l = llevas(R, hoy), o = metaDia(R, hoy), com = items.filter((i) => i.tipo === "comida"), X = (min) => Math.round(Math.max(0, Math.min(1000, ((min - 420) / 960) * 1000)));
  const tot = Math.max(1, com.reduce((a, i) => a + i.rac.m.kcal, 0)); let k = 0;
  const esc = com.map((i) => { const de = k; k += i.rac.m.kcal; return { x: X(aMin(i.hora)), de: Math.round(285 - (de / tot) * 215), a: Math.round(285 - (k / tot) * 215), dib: dibDe(i), hecho: !!i.hecho }; });
  return { t: "dia", kcal: Math.round(l.kcal), meta: o.kcal, prot: Math.round(l.p), metaProt: Math.round(o.prot), ahora: X(minDe(d)), esc,
    l: items.filter((i) => i.hora && i.tipo !== "google").map((i) => ({ hora: i.hora, n: i.n, ok: !!i.hecho, hacer: i.tipo === "entreno" ? null : hacerDe(i, hoy) })).sort((a, b) => a.ok - b.ok) };
}
function paseCompra(R, hoy) {
  const l = compra(R, hoy), urge = (x) => x.para && x.para <= masDias(hoy, 1), pocos = l.filter(urge).length <= 6;
  const o = [...l].sort((a, b) => !!urge(b) - !!urge(a)).map((x) => ({ n: x.n, texto: x.texto || "", ya: !!(pocos && urge(x)), dib: dibujoDe(x), hacer: { que: "comprado", clave: x.clave } }));
  return [{ t: "compra", total: l.length, l: o }];
}
function paseCalendario(R, hoy, google) {
  return { t: "calendario", dias: Array.from({ length: 5 }, (_, i) => masDias(hoy, i)).map((f, i) => {
    const e = tocaEntreno(R, f) ? "Fuerza" : tocaCinta(R, f) ? "Cinta" : null, h = horario(R).entreno;
    const l = [...eventos(R, f, google).map((x) => ({ hora: x.hora || "", n: x.n, ev: true })), ...tareas(R, f, hoy).filter((x) => !x.hecho).map((x) => ({ hora: x.hora || "", n: x.n })), ...(e ? [{ hora: h, n: e }] : [])].sort((a, b) => a.hora.localeCompare(b.hora));
    return { n: i === 0 ? "Hoy" : i === 1 ? "Mañana" : DIAS[dow(f)], d: deIso(f).getDate(), l };
  }) };
}
function paseEntreno(R, hoy) {
  const hecho = sesiones(R).some((s) => s.fecha === hoy) || cintas(R).some((c) => c.fecha === hoy), S = siguienteSesion(R), P = planEntreno(R);
  if (!hecho && tocaCinta(R, hoy)) { const c = cinta(R); return { t: "entreno", cuando: "Hoy", n: "Cinta", sub: `${c.sub}. Unos ${c.min} min`, fig: null, dib: D.zapatilla, l: [], hacer: { que: "cinta" } }; }
  let f = hoy; if (hecho) f = masDias(f, 1);
  for (let i = 0; i < 14 && !tocaEntreno(R, f); i++) f = masDias(f, 1);
  const l = P.sesiones[S].map((x) => x.n || x);
  return { t: "entreno", cuando: cuando(f, hoy).replace(/^./, (x) => x.toUpperCase()), hecho, n: S, sub: `Unos ${P.F.min} min. ${P.F.lema}`, fig: figura(l[0], R), hacer: f === hoy ? { que: "empezar", n: S } : null, l: l.map((n) => ({ n, texto: `${pauta(R, S, n).series.length} series, ${peso(E.sugiere(R, n, 1, S), ejercicio(R, n).bw)}` })) };
}
const paseCurso = (c) => ({ t: "entreno", cuando: "Entreno en curso", n: c.modo === "cinta" ? "Cinta" : c.sesion, sub: c.modo === "cinta" ? `${c.n}. ${c.total}` : c.voy, fig: c.fig || null, dib: c.dib, l: [], hacer: { que: "abre" }, boton: "Abrir" });
function actual(R, v) {
  const ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok);
  if (si < 0) return { ej, e, si };
  const s = e.series[si], g = E.sugiere(R, e.n, si), bw = ejercicio(R, e.n).bw;
  return { ej, e, si, bw, kg: bw ? 0 : s.kg ?? g.kg ?? 0, reps: s.reps ?? g.reps };
}
const hechas = (e) => e.series.filter((s) => s.ok).length, breve = (s, bw) => (bw && !s.kg ? `${s.reps}` : `${String(s.kg).replace(".", ",")} kg × ${s.reps}`);
const segs = (hasta, ahora) => Math.max(0, Math.ceil((hasta - ahora) / 1000)), mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
// Lo mismo que enseña el móvil en cada paso del entreno: calentar, serie, descanso y victoria.
function vivoVa(R, v, ahora) {
  const a = actual(R, v), e = a.e, L = ejercicio(R, e.n), P = pauta(R, v.nombre, e.n), g = a.si < 0 ? {} : E.sugiere(R, e.n, a.si), alguna = v.ejercicios.some(hechas), fin = v.ejercicios.every((x) => hechas(x) === x.series.length);
  const veci = (i) => (v.ejercicios[i] ? { n: v.ejercicios[i].n, hacer: { que: "ej", a: i } } : null), nueva = ahora - v.ini < 5000 && !alguna && !v.cal;
  const o = { sesion: v.nombre, nueva, avance: v.ejercicios.map((x, i) => ({ s: x.series.length, h: hechas(x), va: i === a.ej })), n: e.n, fig: figura(e.n, R), voy: a.si < 0 ? e.n : `${e.n}, serie ${a.si + 1} de ${e.series.length}` };
  if (fin) {
    const kg = v.ejercicios.reduce((t, x) => t + x.series.reduce((b, s) => b + (s.kg || 0) * s.reps, 0), 0);
    return { ...o, paso: "fin", voy: "Terminado, falta guardarlo", cifras: [[E.minutosDe(v, ahora), "min"], [v.ejercicios.reduce((t, x) => t + hechas(x), 0), "series"], ...(kg > 0 ? [[Math.round(kg), "kg movidos"]] : [])], l: v.ejercicios.map((x) => ({ n: x.n, fig: figura(x.n, R), texto: x.series.map((s) => breve(s, ejercicio(R, x.n).bw)).join(", ") })) };
  }
  if (!v.cal && !alguna) {
    const i = v.asalto?.i ?? 0, p = WARMUP_STEPS[i], s = WARMUP_STEPS[i + 1];
    return { ...o, paso: "calienta", voy: "Calentando", i, de: WARMUP_STEPS.length, que: p.name, dura: p.duration, truco: p.cues[0], quedan: v.asalto ? segs(v.asalto.fin, ahora) : ASALTO[0], quieto: !v.asalto, luego: s ? `Luego, ${s.name.toLowerCase()}` : `Empiezas con ${v.ejercicios[0].n.toLowerCase()}`, ultimo: !s };
  }
  if (v.descanso > ahora && a.si >= 0) {
    const h = v.hecha && v.ejercicios[v.hecha[0]]?.series[v.hecha[1]], pide = h && puntua(h) && !pauta(R, v.nombre, v.ejercicios[v.hecha[0]].n).fijo, kg = e.series[a.si].kg ?? g.kg;
    return { ...o, paso: "descansa", descansa: segs(v.descanso, ahora), total: Math.round((v.total || 90000) / 1000), pide, rir: h?.rir ?? null, corrige: !!h, luego: `Serie ${a.si + 1} de ${e.series.length}${kg ? `, ${String(kg).replace(".", ",")} kg` : ""}${e.series[a.si].reps ?? g.reps ? ` × ${e.series[a.si].reps ?? g.reps}` : ""}`, por: (h?.rir !== undefined && v.hecha[0] === a.ej && g.por) || "" };
  }
  if (a.si < 0) return { ...o, paso: "hecho", sub: `Hecho: ${e.series.map((s) => breve(s, L.bw)).join(", ")}`, antes: veci(a.ej - 1), despues: veci(a.ej + 1), falta: v.ejercicios.findIndex((x) => hechas(x) < x.series.length) };
  const u = E.laAnterior(R, e, a.si), tipo = TIPO_SERIE[e.series[a.si].t] === "Serie" ? "" : `, ${TIPO_SERIE[e.series[a.si].t].toLowerCase()}`, s = e.series[a.si];
  return { ...o, paso: "serie", num: a.ej + 1, si: a.si, sub: `Serie ${a.si + 1} de ${e.series.length}${tipo}. ${u ? `La última vez, ${breve(u, L.bw)}${L.bw ? (enSegundos(e.n) ? " segundos" : " repeticiones") : ""}` : E.queBusca(e.series[a.si].t, P, e.n)}`, por: g.por && s.kg === null && s.reps === null ? g.por : "", sube: !!g.sube, kg: a.bw ? null : a.kg, reps: a.reps, pesa: `kg ${comoSePesa(e.n)}`.trim(), unidad: enSegundos(e.n) ? "segundos" : "repes", truco: P.nota || L.cues[a.si % (L.cues.length || 1)] || "", antes: veci(a.ej - 1), despues: veci(a.ej + 1) };
}
function cintaVa(c, ahora) {
  const x = tramoDe(c, ahora), T = c.tramos[x.i], s = c.tramos[x.i + 1], corre = T.t === "corre";
  return { fin: x.fin, parado: !!c.parado, corre, nueva: ahora - c.ini < 5000, arriba: x.fin ? "Has terminado" : c.parado ? "En pausa" : corre ? `Trote ${T.vuelta} de ${c.rondas}` : T.t === "anda" ? "Recupera" : T.t === "calienta" ? "Calienta" : "Baja el ritmo", n: corre ? "Trota" : "Anda", quedan: x.quedan, sub: x.fin ? `${Math.round(x.total / 60)} minutos${c.extra ? `. Ahora, ${c.extra}` : ""}` : `Pon la cinta a ${String(T.kmh).replace(".", ",")} km/h.${corre ? " Tienes que poder hablar." : ""}`,
    luego: !x.fin && s ? `Después: ${s.t === "corre" ? "trota" : "anda"} ${mmss(s.s)}` : "", total: `Quedan ${Math.ceil((x.total - x.van) / 60)} min en total`, tramos: c.tramos.map((t, i) => ({ s: t.s, corre: t.t === "corre", va: i === x.i && !x.fin, ya: x.fin || i < x.i })), suma: x.total, fig: figura("Trote"), dib: D.zapatilla };
}
function recetaVa(R, r, t, ahora) {
  const n = t.n || 1, x = t.slot && raciones(R, t.f)[t.slot], paso = Math.max(0, Math.min(t.paso, r.pasos.length - 1)), ing = x?.id === t.r ? x.dia : r.tanda ? r.ing : { ...r.ing, ...r.dia }, q = r.pasos[paso]?.match(/(?:\d+-)?(\d+) minutos?/);
  return { n: r.n, dib: D[cual(r)], cuantas: r.base ? `Salen ${cantidad(r.base, r.rinde * n)}` : `${n} ${n > 1 ? "raciones" : "ración"}`, min: r.min, paso, de: Math.max(1, r.pasos.length), texto: r.pasos[paso] || "Sin pasos apuntados.", crono: q ? +q[1] : 0, quedan: t.fin ? Math.ceil((t.fin - ahora) / 1000) : null, ing: Object.entries(ing).sort((a, b) => b[1] - a[1]).map(([i, g]) => ({ n: ALIMENTOS[i].n, c: cantidad(i, g * n) })) };
}

// Los pocos botones de la tele. Devuelve lo que cambia, o null si ya no toca.
const YA = { comer: (R, h, f) => val(R, `comido/${f}/${h.slot}`), tarea: (R, h, f) => val(R, "tarea/" + h.id)?.hechas?.[f], supl: (R, h, f) => val(R, `supl/${f}/${h.id}`), prep: (R, h, f) => val(R, `prep/${f}/${h.id}`) };
const MARCA = { comer: (R, h, f) => { const i = agenda(R, f, f).find((x) => x.tipo === "comida" && x.slot === h.slot); return i && [i.hecho ? descomer(R, f, h.slot) : comer(R, f, h.slot), i.n]; },
  tarea: (R, h, f) => val(R, "tarea/" + h.id) && [tarea(R, h.id, f), val(R, "tarea/" + h.id).n],
  supl: (R, h, f) => { const s = suplementosActivos(R).find((x) => x.id === h.id); return s && [supl(R, f, h.id), s.n]; },
  baja: (R, h, f) => { const i = agenda(R, f, f).find((x) => x.tipo === "descongelar" && x.k === h.k); return i && [descongela(R, i.tanda, 1, i.media), "A la nevera"]; },
  prep: (R, h, f) => { const r = recetas(R)[h.id]; return r?.vispera || r?.remojo ? [preparado(R, f, h.id), r.vispera || r.remojo] : null; },
  comprado: (R, h, f) => { const x = compra(R, f).find((y) => y.clave === h.clave); return x && [comprado(R, x), x.n]; } };
// Un cambio que se puede deshacer: la tele lo dice arriba, con su botón
const conVuelta = (R, c, n, ahora) => ({ ...c, "tele/ultimo": { n, t: ahora, antes: Object.fromEntries(Object.keys(c).map((k) => [k, val(R, k) ?? null])) } });
export function haceTele(R, h, ahora = Date.now()) {
  if (Object.hasOwn(MARCA, h.que)) {
    const f = iso(new Date(ahora)); if ((h.f && h.f !== f) || (h.ya !== undefined && YA[h.que] && !!YA[h.que](R, h, f) !== !!h.ya)) return null;
    const m = !enPausa(R, f) && MARCA[h.que](R, h, f); if (!m) return null;
    return conVuelta(R, m[0], m[1], ahora);
  }
  if (h.que === "deshaz") { // lo que otro aparato haya cambiado después se queda como está
    const u = val(R, "tele/ultimo"), t = R["tele/ultimo"]?.t; return u && ahora - u.t < 90000 ? { ...Object.fromEntries(Object.entries(u.antes).filter(([k]) => !(R[k]?.t > t))), "tele/ultimo": null } : null;
  }
  const v = val(R, "vivo"), t = val(R, "tele/cocina"), c = val(R, "corriendo"), P = planEntreno(R);
  if (h.que === "receta") return !enPausa(R, iso(new Date(ahora))) && recetas(R)[h.r] ? { "tele/cocina": { r: h.r, paso: 0, n: h.n || 1, ...(h.slot ? { f: h.f, slot: h.slot } : {}) } } : null;
  if (h.que === "empezar") return !v && P.sesiones[h.n] ? E.empieza(R, h.n) : null;
  if (v && h.que === "asalto") { // pasar al siguiente ejercicio de calentar; si el móvil ya lo ha pasado, nada
    const i = v.asalto?.i ?? 0; if (v.cal || h.i !== i) return null;
    return { vivo: h.i + 1 < ASALTO.length ? { ...v, asalto: { i: i + 1, fin: ahora + ASALTO[i + 1] * 1000 } } : { ...v, cal: true } };
  }
  if (v && h.que === "asaltos") return v.cal || v.asalto ? null : { vivo: { ...v, asalto: { i: 0, fin: ahora + ASALTO[0] * 1000 } } };
  if (v && h.que === "calentado") return v.cal ? null : { vivo: { ...v, cal: true } };
  if (v && h.que === "descarta") return conVuelta(R, { vivo: null }, "Entreno descartado", ahora);
  if (v && h.que === "ej") return v.ejercicios[h.a] ? { vivo: { ...v, ej: h.a, descanso: null, cal: true } } : null;
  if (v && h.que === "mas") return v.descanso > ahora ? { vivo: { ...v, descanso: v.descanso + 30000, total: (v.total || 90000) + 30000 } } : null;
  if (v && h.que === "corrige") return E.corrige(R);
  if (v?.hecha && h.que === "rir") {
    const x = structuredClone(v), [a, b] = x.hecha, s = x.ejercicios[a]?.series[b]; if (!s) return null;
    s.rir = Math.max(0, Math.min(4, +h.n || 0));
    return { vivo: x };
  }
  if (h.que === "cinta") return c ? null : E.empiezaCinta(R);
  if (v && ["kg", "reps", "hecha", "sigue", "terminar"].includes(h.que)) {
    if (h.que === "sigue") return { vivo: { ...v, descanso: null } };
    if (h.que === "terminar") return conVuelta(R, E.termina(R), "Entreno guardado", ahora);
    const a = actual(R, v);
    if (a.si < 0 || (h.si !== undefined && (h.si !== a.si || h.ej !== a.ej + 1))) return null; // otro aparato ya la marcó
    if (h.que === "hecha") return E.serie(R, a.ej, a.si, { ok: true, kg: a.kg, reps: a.reps });
    const paso = h.que === "reps" && enSegundos(a.e.n) ? 5 : 1, x = h.que === "kg" ? otroPeso(R, a.e.n, a.kg, h.mas > 0) : Math.max(0, a.reps + (h.mas > 0 ? paso : -paso));
    return E.serie(R, a.ej, a.si, { [h.que]: x });
  }
  if (c && h.que === "pausa") return h.ya !== undefined && h.ya !== !!c.parado ? null : E.pausaCinta(R);
  if (c && h.que === "salta") return E.saltaTramo(R);
  if (c && h.que === "acabar") { const x = tramoDe(c, ahora); return x.fin || x.van > 300 ? E.acabaCinta(R) : conVuelta(R, { corriendo: null }, "Cinta descartada", ahora); } // menos de cinco minutos no cuentan, como en el móvil
  if (t && h.que === "paso") return { "tele/cocina": { ...t, paso: Math.max(0, t.paso + (h.mas > 0 ? 1 : -1)), fin: t.fin > ahora ? t.fin : null } };
  if (t && h.que === "crono") return t.fin > ahora || (h.ya !== undefined && h.ya !== !!t.fin) ? null : { "tele/cocina": { ...t, fin: ahora + h.min * 6e4 } };
  if (t && h.que === "quita") return { "tele/cocina": { ...t, fin: null } };
  if (t && h.que === "salir") return conVuelta(R, { "tele/cocina": null }, "Receta cerrada", ahora);
  if (t && h.que === "cocinado") return conVuelta(R, { ...cocinar(R, t.r, recetas(R)[t.r].base ? 0 : 1, (t.n || 1) - (recetas(R)[t.r].base ? 0 : 1)), "tele/cocina": null }, recetas(R)[t.r].base || recetas(R)[t.r].tanda ? `Guardado: ${bajo(recetas(R)[t.r].n)}` : "Receta cerrada", ahora);
  return null;
}
