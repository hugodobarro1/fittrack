// Lo que enseña una tele: datos ya masticados para que hasta una de 2015 pueda pintarlos (src/tele/pinta.js).
import { agenda, ahora, avisos, cinta, cintas, compra, ejercicio, eventos, horario, llevas, metaDia, pauta, planEntreno, recetas, sesiones, siguienteSesion, tareas, tocaCinta, tocaEntreno, tramoDe } from "./motor.js";
import { cantidad } from "./nutricion.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { cual, D } from "./dibujos.js";
import { cual as figura } from "./figuras.js";
import { enPausa, vuelta } from "./pausa.js";
import { teleOscura } from "./aspecto.js";
import { val } from "./registros.js";
import { dibujoDe } from "./objetos.js";
import { cocinar } from "./hacer.js";
import * as E from "./entreno.js";
import { aMin, cuando, deIso, DIAS, dow, iso, largo, masDias, minDe } from "./fecha.js";

const DIBUJO = { evento: "calendario", google: "calendario", cocinar: "olla", preparar: "remojo", descongelar: "taper", tarea: "lapiz" };
const peso = (s, bw) => (bw ? `${s.reps} repes` : s.kg === null ? `${s.reps} repes` : `${String(s.kg).replace(".", ",")} kg × ${s.reps}`);
const sub = (i) => (i.tipo === "comida" ? `${i.slot}, ${Math.round(i.rac.m.kcal)} kcal${{ congelador: ". Está en el congelador", nevera: ". Está en la nevera", cocinar: ". Hay que cocinarlo" }[i.de] || ""}` : i.tipo === "entreno" || i.tipo === "cocinar" ? i.sub || (i.min ? `${i.min} min` : "") : i.lugar || i.dosis || "");

export function datosTele(R, d, google = []) {
  const hoy = iso(d), base = { oscuro: teleOscura(R, d), fecha: largo(hoy), hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` };
  const v = val(R, "vivo"), c = val(R, "corriendo"), t = val(R, "tele/cocina"), rs = recetas(R);
  if (c) return { ...base, modo: "cinta", ...cintaVa(c, +d) };
  if (v) return { ...base, modo: "vivo", ...vivoVa(R, v, +d) };
  if (t && rs[t.r]) return { ...base, modo: "receta", ...recetaVa(rs[t.r], t, +d) };
  return { ...base, modo: "pases", pases: [paseHoy(R, d, hoy, google), paseCompra(R, hoy), paseCalendario(R, hoy, google), paseEntreno(R, hoy)].filter((p) => !enPausa(R, hoy) || p.t === "hoy" || p.t === "calendario" || (p.t === "compra" && p.total)) };
}

function paseHoy(R, d, hoy, google) {
  const items = agenda(R, hoy, hoy, google), y = ahora(items, d), m = minDe(d), l = llevas(R, hoy), o = metaDia(R, hoy), urge = avisos(R, d, google).filter((a) => a.p === 1)[0];
  const ej = y?.tipo === "entreno" && (y.n === "Cinta" ? null : planEntreno(R).sesiones[y.n]?.map((x) => x.n || x)[0]);
  return {
    t: "hoy", pausa: enPausa(R, hoy) ? (vuelta(R) ? `El plan empieza ${cuando(vuelta(R), hoy)}` : "El plan está parado. Sigue la agenda.") : null, y: y && { n: y.n, cuando: aMin(y.hora) > m ? `A las ${y.hora}` : "Ahora", sub: sub(y), dib: D[y.tipo === "comida" ? cual(y.rac.r) : y.n === "Cinta" ? "zapatilla" : DIBUJO[y.tipo]], fig: ej ? figura(ej) : null },
    luego: items.filter((i) => i !== y && !i.hecho && i.hora && i.tipo !== "suplemento" && aMin(i.hora) >= m - 30).slice(0, 5).map((i) => ({ hora: i.hora, n: i.n })),
    kcal: Math.round(l.kcal), meta: o.kcal, prot: Math.round(l.p), metaProt: Math.round(o.prot), aviso: urge ? { n: urge.n, sub: urge.sub } : null,
  };
}
function paseCompra(R, hoy) {
  const l = compra(R, hoy), urge = (x) => x.para && x.para <= masDias(hoy, 1), pocos = l.filter(urge).length <= 6;
  return { t: "compra", total: l.length, l: [...l].sort((a, b) => !!urge(b) - !!urge(a)).slice(0, 15).map((x) => ({ n: x.n, texto: x.texto || "", ya: !!(pocos && urge(x)), dib: dibujoDe(x) })) };
}
function paseCalendario(R, hoy, google) {
  return { t: "calendario", dias: Array.from({ length: 5 }, (_, i) => masDias(hoy, i)).map((f, i) => {
    const e = tocaEntreno(R, f) ? "Fuerza" : tocaCinta(R, f) ? "Cinta" : null, h = horario(R).entreno;
    const l = [...eventos(R, f, google).map((x) => ({ hora: x.hora || "", n: x.n, ev: true })), ...tareas(R, f, hoy).filter((x) => !x.hecho).map((x) => ({ hora: x.hora || "", n: x.n })), ...(e ? [{ hora: h, n: e }] : [])].sort((a, b) => a.hora.localeCompare(b.hora));
    return { n: i === 0 ? "Hoy" : i === 1 ? "Mañana" : DIAS[dow(f)], d: deIso(f).getDate(), l: l.slice(0, 7), mas: Math.max(0, l.length - 7) };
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
export function haceTele(R, h, ahora = Date.now()) {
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
