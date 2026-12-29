// Lo que enseña una tele: datos ya masticados para que hasta una de 2015 pueda pintarlos (src/tele/pinta.js).
import { agenda, ahora, avisos, cinta, cintas, compra, ejercicio, eventos, horario, llevas, metaDia, pauta, planEntreno, recetas, sesiones, siguienteSesion, suplementosActivos, tareas, tocaCinta, tocaEntreno, tramoDe } from "./motor.js";
import { cantidad } from "./nutricion.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { cual, D } from "./dibujos.js";
import { cual as figura } from "./figuras.js";
import { enPausa, vuelta } from "./pausa.js";
import { teleOscura } from "./aspecto.js";
import { val } from "./registros.js";
import { dibujoDe } from "./objetos.js";
import { cocinar, comer, comprado, descomer, preparado, supl, tarea } from "./hacer.js";
import * as E from "./entreno.js";
import { aMin, cuando, deIso, DIAS, dow, iso, largo, masDias, minDe } from "./fecha.js";

const DIBUJO = { evento: "calendario", google: "calendario", cocinar: "olla", preparar: "remojo", descongelar: "taper", tarea: "lapiz" };
const peso = (s, bw) => (bw ? `${s.reps} repes` : s.kg === null ? `${s.reps} repes` : `${String(s.kg).replace(".", ",")} kg × ${s.reps}`);
const sub = (i) => (i.tipo === "comida" ? `${i.slot}, ${Math.round(i.rac.m.kcal)} kcal${{ congelador: ". Está en el congelador", nevera: ". Está en la nevera", cocinar: ". Hay que cocinarlo" }[i.de] || ""}` : i.tipo === "entreno" || i.tipo === "cocinar" ? i.sub || (i.min ? `${i.min} min` : "") : i.lugar || i.dosis || "");

export function datosTele(R0, d, google = []) {
  const hoy = iso(d), parado = enPausa(R0, hoy), R = parado ? { ...R0, "cfg/pausa": { ...R0["cfg/pausa"], v: null } } : R0;
  const base = { oscuro: teleOscura(R, d), fecha: largo(hoy), hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` };
  const v = val(R, "vivo"), c = val(R, "corriendo"), t = val(R, "tele/cocina"), rs = recetas(R);
  if (c) return { ...base, modo: "cinta", ...cintaVa(c, +d) };
  if (v) return { ...base, modo: "vivo", ...vivoVa(R, v, +d) };
  if (t && rs[t.r]) return { ...base, modo: "receta", ...recetaVa(rs[t.r], t, +d) };
  // En pausa se enseña cómo sería el día, avisando, y sin nada que marcar: así no se apunta comida que no toca.
  const pases = [paseHoy(R, d, hoy, google), paseDia(R, d, hoy, google), ...paseCompra(R, hoy), paseCalendario(R, hoy, google), paseEntreno(R, hoy)], u = val(R, "tele/ultimo");
  if (parado) for (const p of pases) { delete p.hacer; (p.l || []).forEach((x) => delete x.hacer); if (p.y) delete p.y.hacer; }
  return { ...base, modo: "pases", pausa: parado ? (vuelta(R0) ? `En pausa. Empiezas ${cuando(vuelta(R0), hoy)}` : "En pausa. Así sería un día normal") : null, ultimo: u && +d - u.t < 15000 ? u.n : null, pases };
}

// Lo que se puede dar por hecho desde el mando
const hacerDe = (i) => (i.tipo === "comida" ? { que: "comer", slot: i.slot } : i.tipo === "tarea" ? { que: "tarea", id: i.id } : i.tipo === "suplemento" ? { que: "supl", id: i.sid } : i.tipo === "preparar" ? { que: "prep", id: i.rid } : i.tipo === "entreno" ? (i.n === "Cinta" ? { que: "cinta" } : { que: "empezar", n: i.n }) : null);
const dibDe = (i) => D[i.tipo === "comida" ? cual(i.rac.r) : i.n === "Cinta" ? "zapatilla" : i.tipo === "entreno" ? "mancuerna" : DIBUJO[i.tipo] || "pastilla"] || D.lapiz;
function faltan(hora, d) { const m = aMin(hora) - minDe(d); return m <= 0 ? "Ahora" : m < 60 ? `En ${m} min` : `A las ${hora}`; }

function paseHoy(R, d, hoy, google) {
  const items = agenda(R, hoy, hoy, google), y = ahora(items, d), m = minDe(d), urge = avisos(R, d, google).filter((a) => a.p === 1)[0];
  const ej = y?.tipo === "entreno" && (y.n === "Cinta" ? null : planEntreno(R).sesiones[y.n]?.map((x) => x.n || x)[0]);
  return {
    t: "hoy", y: y && { n: y.n, cuando: faltan(y.hora, d), sub: sub(y), dib: dibDe(y), humo: y.tipo === "comida" && ["Comida", "Cena"].includes(y.slot), fig: ej ? figura(ej) : null, hacer: hacerDe(y), boton: y.tipo === "comida" ? "Me lo he comido" : y.tipo === "entreno" ? "Empezar" : "Hecho" },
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
    l: items.filter((i) => i.hora && i.tipo !== "google").map((i) => ({ hora: i.hora, n: i.n, ok: !!i.hecho, hacer: i.tipo === "entreno" ? null : hacerDe(i) })).sort((a, b) => a.ok - b.ok) };
}
const POR = 8;
function paseCompra(R, hoy) {
  const l = compra(R, hoy), urge = (x) => x.para && x.para <= masDias(hoy, 1), pocos = l.filter(urge).length <= 6;
  const o = [...l].sort((a, b) => !!urge(b) - !!urge(a)).map((x) => ({ n: x.n, texto: x.texto || "", ya: !!(pocos && urge(x)), dib: dibujoDe(x), hacer: { que: "comprado", clave: x.clave } })), de = Math.max(1, Math.ceil(o.length / POR));
  return Array.from({ length: de }, (_, i) => ({ t: "compra", total: l.length, pag: i + 1, de, l: o.slice(i * POR, (i + 1) * POR) }));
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
  return { t: "entreno", cuando: cuando(f, hoy).replace(/^./, (x) => x.toUpperCase()), hecho, n: S, sub: `Unos ${P.F.min} min. ${P.F.lema}`, fig: figura(l[0]), hacer: f === hoy ? { que: "empezar", n: S } : null, l: l.map((n) => ({ n, texto: `${pauta(R, S, n).series.length} series, ${peso(E.sugiere(R, n, 1, S), ejercicio(R, n).bw)}` })) };
}
function actual(R, v) {
  const ej = Math.min(v.ej, v.ejercicios.length - 1), e = v.ejercicios[ej], si = e.series.findIndex((s) => !s.ok);
  if (si < 0) return { ej, e, si };
  const s = e.series[si], g = E.sugiere(R, e.n, si), bw = ejercicio(R, e.n).bw;
  return { ej, e, si, bw, kg: bw ? 0 : s.kg ?? g.kg ?? 0, reps: s.reps ?? g.reps };
}
function vivoVa(R, v, ahora) {
  const a = actual(R, v), L = ejercicio(R, a.e.n), fin = v.ejercicios.every((e) => e.series.every((s) => s.ok)), sig = v.ejercicios[a.ej + 1];
  return { sesion: v.nombre, n: a.e.n, num: a.ej + 1, de: v.ejercicios.length, series: a.e.series.map((s, i) => ({ ok: s.ok, va: i === a.si, texto: s.ok ? peso(s, a.bw ?? L.bw) : "" })), si: a.si, kg: a.bw ? null : a.kg, reps: a.reps, unidad: a.e.n === "Plancha" ? "segundos" : "repes",
    descansa: v.descanso > ahora ? Math.ceil((v.descanso - ahora) / 1000) : 0, total: Math.round((v.total || 90000) / 1000), fin, sig: sig?.n || null, truco: pauta(R, v.nombre, a.e.n).nota || L.cues[Math.max(0, a.si) % (L.cues.length || 1)] || "", fig: figura(a.e.n) };
}
function cintaVa(c, ahora) {
  const x = tramoDe(c, ahora), T = c.tramos[x.i], s = c.tramos[x.i + 1], corre = T.t === "corre";
  return { fin: x.fin, parado: !!c.parado, corre, n: x.fin ? "Bien hecho" : corre ? "Trota" : "Anda", quedan: x.quedan, sub: x.fin ? `${Math.round(x.total / 60)} minutos` : `Pon la cinta a ${String(T.kmh).replace(".", ",")} km/h`, luego: !x.fin && s ? `Después, ${s.t === "corre" ? "trota" : "anda"}` : "", total: x.total, van: x.van, tramos: c.tramos.map((t) => ({ s: t.s, corre: t.t === "corre" })), dib: x.fin ? null : D.zapatilla };
}
function recetaVa(r, t, ahora) {
  const n = t.n || 1, paso = Math.max(0, Math.min(t.paso, r.pasos.length - 1)), ing = r.tanda ? r.ing : { ...r.ing, ...r.dia }, q = r.pasos[paso]?.match(/(?:\d+-)?(\d+) minutos?/);
  return { n: r.n, dib: D[cual(r)], cuantas: r.base ? `Salen ${cantidad(r.base, r.rinde * n)}` : `${n} ${n > 1 ? "raciones" : "ración"}`, min: r.min, paso, de: Math.max(1, r.pasos.length), texto: r.pasos[paso] || "Sin pasos apuntados.", crono: q ? +q[1] : 0, quedan: t.fin ? Math.ceil((t.fin - ahora) / 1000) : null, ing: Object.entries(ing).sort((a, b) => b[1] - a[1]).map(([i, g]) => ({ n: ALIMENTOS[i].n, c: cantidad(i, g * n) })) };
}

// Los pocos botones de la tele. Devuelve lo que cambia, o null si ya no toca.
const MARCA = { comer: (R, h, f) => { const i = agenda(R, f, f).find((x) => x.tipo === "comida" && x.slot === h.slot); return i && [i.hecho ? descomer(R, f, h.slot) : comer(R, f, h.slot), i.n]; },
  tarea: (R, h, f) => val(R, "tarea/" + h.id) && [tarea(R, h.id, f), val(R, "tarea/" + h.id).n],
  supl: (R, h, f) => { const s = suplementosActivos(R).find((x) => x.id === h.id); return s && [supl(R, f, h.id), s.n]; },
  prep: (R, h, f) => { const r = recetas(R)[h.id]; return r?.vispera || r?.remojo ? [preparado(R, f, h.id), r.vispera || r.remojo] : null; },
  comprado: (R, h, f) => { const x = compra(R, f).find((y) => y.clave === h.clave); return x && [comprado(R, x), x.n]; } };
export function haceTele(R, h, ahora = Date.now()) {
  if (Object.hasOwn(MARCA, h.que)) {
    const f = iso(new Date(ahora)), m = !enPausa(R, f) && MARCA[h.que](R, h, f); if (!m) return null;
    return { ...m[0], "tele/ultimo": { n: m[1], t: ahora, antes: Object.fromEntries(Object.keys(m[0]).map((k) => [k, val(R, k) ?? null])) } };
  }
  if (h.que === "deshaz") { const u = val(R, "tele/ultimo"); return u && ahora - u.t < 90000 ? { ...u.antes, "tele/ultimo": null } : null; }
  const v = val(R, "vivo"), t = val(R, "tele/cocina"), c = val(R, "corriendo"), P = planEntreno(R);
  if (h.que === "empezar") return !v && P.sesiones[h.n] ? E.empieza(R, h.n) : null;
  if (h.que === "cinta") return c ? null : E.empiezaCinta(R);
  if (v && ["kg", "reps", "hecha", "sigue", "terminar"].includes(h.que)) {
    if (h.que === "sigue") return { vivo: { ...v, descanso: null } };
    if (h.que === "terminar") return E.termina(R);
    const a = actual(R, v);
    if (a.si < 0 || (h.si !== undefined && (h.si !== a.si || h.ej !== a.ej + 1))) return null; // otro aparato ya la marcó
    if (h.que === "hecha") return E.serie(R, a.ej, a.si, { ok: true, kg: a.kg, reps: a.reps });
    const x = Math.max(0, a[h.que] + (h.mas > 0 ? 1 : -1));
    return E.serie(R, a.ej, a.si, { [h.que]: x });
  }
  if (c && h.que === "pausa") return E.pausaCinta(R);
  if (c && h.que === "salta") return E.saltaTramo(R);
  if (c && h.que === "acabar") return E.acabaCinta(R);
  if (t && h.que === "paso") return { "tele/cocina": { ...t, paso: Math.max(0, t.paso + (h.mas > 0 ? 1 : -1)), fin: null } };
  if (t && h.que === "crono") return { "tele/cocina": { ...t, fin: t.fin ? null : ahora + h.min * 6e4 } };
  if (t && h.que === "salir") return { "tele/cocina": null };
  if (t && h.que === "cocinado") return { ...cocinar(R, t.r, recetas(R)[t.r].base ? 0 : 1, (t.n || 1) - (recetas(R)[t.r].base ? 0 : 1)), "tele/cocina": null };
  return null;
}
