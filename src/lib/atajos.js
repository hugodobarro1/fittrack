// Preguntas y recados que la app contesta con lo que ya sabe, sin gastar. Solo frases enteras que no dejan dudas: con cualquier matiz, null, y contesta el equipo.
import { agenda, bajo, compra, congelador, eventos, horario, llevas, menu, metaDia, raciones, recetas, tandas, tareas, tocaCinta, tocaEntreno } from "./motor.js";
import { enPausa, vuelta } from "./pausa.js";
import { pesos, perfil } from "./nutricion.js";
import { val } from "./registros.js";
import { cuandoCae, esSuper, guardados, interpreta } from "./captura.js";
import { alimentoDe, seAcaba } from "./despensa.js";
import { llano } from "./agentes.js";
import { aMin, cuando, DIAS, dow, iso, masDias, minDe } from "./fecha.js";

const COMER = { desayuno: "Desayuno", desayunar: "Desayuno", como: "Comida", comer: "Comida", comida: "Comida", meriendo: "Merienda", merendar: "Merienda", merienda: "Merienda", ceno: "Cena", cenar: "Cena", cena: "Cena", desayunado: "Desayuno", comido: "Comida", merendado: "Merienda", cenado: "Cena" };
const HORAS = { desayuno: "Desayuno", como: "Comida", meriendo: "Merienda", ceno: "Cena", entreno: "entreno", "me levanto": "despertar", "me acuesto": "dormir" };
const QUE = "(desayuno|desayunar|como|comer|comida|meriendo|merendar|merienda|ceno|cenar|cena)", DIA = "(?: (?:para )?(hoy|esta noche|manana|pasado manana|el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)))?";
const MAY = (s) => s.charAt(0).toUpperCase() + s.slice(1), n0 = (x) => Math.round(x).toLocaleString("es-ES"), y = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} y ${l.at(-1)}` : l[0]), corta = (l, max = 12) => (l.length > max ? `${l.slice(0, max).join(", ")} y ${l.length - max} más` : y(l));
const raciones1 = (ts, rs) => { const g = {}; for (const t of ts) if (rs[t.r]) g[t.r] = (g[t.r] || 0) + t.quedan; return Object.entries(g).map(([id, n]) => `${bajo(rs[id].n)} (${n})`); };

// → { t } con la respuesta, { usa: [herramienta, datos], t } o { cambios, dicho, t } si además hay algo que guardar. google: null si aún no se ha podido leer el calendario.
export function contesta(crudo, R, d, google) {
  const frase = crudo.replace(/[¿¡]/g, "").replace(/^(?:oye|hola|dime|a ver)[, ]+/i, "").replace(/[?.! ]+$/, "").replace(/[, ]+por favor$/i, "").trim(), t = llano(frase), hoy = iso(d), P = enPausa(R, hoy), rs = recetas(R), h = horario(R), G = google || [], pregunta = /\?\s*$|(?:^|\s)qué\s|¿/i.test(crudo);
  const dia = (x) => { if (!x || x === "hoy" || x === "esta noche") return hoy; if (x === "manana") return masDias(hoy, 1); if (x === "pasado manana") return masDias(hoy, 2); const i = DIAS.findIndex((y) => llano(y) === x.slice(3)); return i === dow(hoy) ? null : masDias(hoy, (i - dow(hoy) + 7) % 7); };
  const parado = (f) => { const v = vuelta(R); return { t: `${f === hoy ? "El plan está en pausa" : "Ese día el plan sigue en pausa"}${v ? `, hasta ${cuando(v, hoy)}` : ""}.`}; }; let m, f;

  // Qué toca comer
  if ((m = t.match(new RegExp(`^(?:que|y que) (?:me toca |toca |hay (?:de |para )?|tengo (?:de |para )|voy a )?${QUE}${DIA}$`))) && (f = dia(m[2]))) {
    if (enPausa(R, f)) return parado(f);
    const s = COMER[m[1]], x = raciones(R, f)[s], ya = val(R, `comido/${f}/${s}`);
    if (ya) return { t: `Ya ${s === "Desayuno" ? "lo" : "la"} tienes apuntad${s === "Desayuno" ? "o" : "a"}: ${bajo(ya.n || rs[ya.r]?.n || s)}.` };
    return x && rs[menu(R, f)[s]] ? { t: `${rs[menu(R, f)[s]].n}, ${n0(x.m.kcal)} kcal.` } : null;
  }
  // Entreno
  const entrenos = (f) => agenda(R, f, hoy, G).filter((i) => i.tipo === "entreno"), sesion = (i) => `${i.n}${i.k === "cinta" ? `, ${i.sub}` : (i.sub || "").replace(/^.*?(\d+ min).*$/, ", $1")}`;
  if ((m = t.match(new RegExp(`^(?:que (?:me )?toca entrenar|que entreno(?: (?:me )?toca| tengo)?|(?:me )?toca entrenar|entreno)${DIA}$|^(?:hoy|manana) (?:me )?(?:toca entrenar|entreno)$`))) && t !== "entreno" && (f = /^manana/.test(t) ? masDias(hoy, 1) : dia(m[1]))) {
    if (enPausa(R, f)) return parado(f);
    const e = entrenos(f);
    return { t: e.length ? e.map((i) => (i.hecho ? `${i.n}. Ya está hecho.` : `${sesion(i)}.`)).join(" ") : `${f === hoy ? "Hoy" : MAY(cuando(f, hoy))} descansas.` };
  }
  if (/^cuando (?:(?:me )?toca entrenar|(?:me )?toca el (?:proximo )?entreno|entreno|es el proximo entreno)$/.test(t)) {
    for (let i = 0; i < 14; i++) { const f = masDias(hoy, i), e = tocaEntreno(R, f) || tocaCinta(R, f) ? entrenos(f).find((x) => !x.hecho) : null; if (e && !entrenos(f).some((x) => x.hecho)) return { t: `${MAY(cuando(f, hoy))}${f === hoy && aMin(e.hora) < minDe(d) ? "" : ` a las ${e.hora}`}: ${bajo(e.n)}.` }; }
    return P ? parado(hoy) : null;
  }
  if ((m = t.match(/^(?:(hoy|manana) no (?:puedo entrenar|voy a entrenar)|no (?:puedo entrenar|voy a entrenar) (hoy|manana))$/)) && !pregunta) {
    const f = dia(m[1] || m[2]), e = enPausa(R, f) ? [] : entrenos(f);
    if (enPausa(R, f)) return parado(f);
    if (e.some((i) => i.hecho)) return null;
    return tocaEntreno(R, f) ? { usa: ["mueve_entreno", { fecha: f }], t: "Hecho." } : e.length ? null : { t: `${MAY(cuando(f, hoy))} no te tocaba.` };
  }
  // Agenda
  if (google && (m = t.match(new RegExp(`^que (?:tengo(?: que hacer)?|hay|toca)(?: en la agenda)?${DIA}$`))) && (m[1] || /agenda|que hacer|^que toca$/.test(t)) && m[1] !== "esta noche" && (f = dia(m[1]))) {
    const ev = eventos(R, f, G).sort((a, b) => (a.hora || "").localeCompare(b.hora || "")).filter((e) => f !== hoy || !e.hora || aMin(e.fin && e.fin > e.hora ? e.fin : e.hora) + (e.fin ? 0 : 60) > minDe(d)), ta = tareas(R, f, hoy).filter((x) => !x.hecho), en = enPausa(R, f) ? [] : entrenos(f).filter((i) => !i.hecho);
    const L = [ev.length && `${y(ev.map((e) => (e.hora ? `${e.n} a las ${e.hora}` : e.n)))}.`, ta.length && `${ta.length > 1 ? "Tareas" : "Una tarea"}: ${corta(ta.map((x) => bajo(x.n) + (x.hora ? ` a las ${x.hora}` : "")))}.`, en.length && `Entreno: ${en.map((i) => bajo(i.n)).join(" y ")}.`, ...(/^que toca/.test(t) && !enPausa(R, f) ? agenda(R, f, hoy, G).filter((i) => ["Comida", "Cena"].includes(i.slot) && !i.hecho && (f !== hoy || aMin(i.hora) > minDe(d) - 60)).map((i) => `${i.slot}: ${bajo(i.n)}.`) : [])].filter(Boolean);
    return { t: L.length ? L.join(" ") : `${MAY(cuando(f, hoy))} no tienes nada${f === hoy ? " más" : ""} en la agenda.` };
  }
  if (google && (m = t.match(/^(?:cuando|a que hora|que dia) (?:tengo|es|toca) (?:el |la |lo del? |mi )?([a-z ]{4,30})$/))) {
    for (let i = 0; i < 90; i++) { const f = masDias(hoy, i), e = eventos(R, f, G).find((x) => ` ${llano(x.n)} `.includes(` ${m[1]} `) && (i || !x.hora || aMin(x.hora) > minDe(d))); if (e) return { t: `${e.n}, ${cuandoCae({ fecha: f, hora: e.hora, fin: e.fin }, hoy)}.` }; }
    return null;
  }
  // Compra y casa
  if (/^(?:que (?:tengo que|hay que|me falta (?:por|para)|me toca) comprar|que (?:me )?falta(?: (?:en|de) la compra)?|que hay en la (?:lista|compra|lista de la compra)|(?:dime )?la lista de la compra)$/.test(t)) {
    const l = compra(R, hoy).map((x) => bajo(x.n));
    return { t: l.length ? `${MAY(corta(l))}.` : "Nada. La lista está vacía." };
  }
  if ((m = t.match(/^que (?:tengo|hay|queda|me queda)(?: hecho)? en (el congelador|la nevera)$/))) {
    const hielo = m[1] === "el congelador", l = raciones1(hielo ? congelador(R) : tandas(R).filter((x) => x.sitio === "nevera"), rs);
    return { t: l.length ? `${hielo ? "Raciones hechas" : "Hecho, para calentar"}: ${corta(l)}.` : `No tengo apuntado nada hecho en ${m[1]}.` };
  }
  // Números
  if (/^(?:cuantas? (?:proteinas?|calorias|kcal) (?:me )?(?:faltan?|quedan?)|cuanto me (?:falta|queda))(?: (?:hoy|para hoy|por comer))?$/.test(t)) {
    if (P) return parado(hoy);
    const l = llevas(R, hoy), o = metaDia(R, hoy); if (!l.kcal) return { t: `Hoy no has marcado nada todavía. El día son ${n0(o.kcal)} kcal y ${n0(o.prot)} g de proteína.` };
    const k = o.kcal - l.kcal, p = o.prot - l.p;
    return { t: k <= 0 && p <= 0 ? "Nada, ya has llegado." : `Te faltan ${[k > 0 && `${n0(k)} kcal`, p > 0 && `${n0(p)} g de proteína`].filter(Boolean).join(" y ")}, contando solo lo que has marcado.` };
  }
  if (/^cuanto peso(?: ahora| hoy)?$/.test(t)) { const u = pesos(R).at(-1); return { t: u ? `${u.kg.toLocaleString("es-ES")} kg, ${cuando(u.fecha, hoy)}.` : `Aún no te has pesado aquí. En tus datos pone ${perfil(R).peso.toLocaleString("es-ES")} kg.` }; }
  if ((m = t.match(/^a que hora (?:me toca )?(desayuno|como|meriendo|ceno|entreno|me levanto|me acuesto)(?: hoy| manana)?$/))) {
    const f = / hoy$/.test(t) ? hoy : / manana$/.test(t) ? masDias(hoy, 1) : null;
    return f && m[1] === "entreno" && !entrenos(f).length ? { t: `${MAY(cuando(f, hoy))} ${enPausa(R, f) ? "el plan está en pausa" : "descansas"}.` } : { t: `A las ${h[HORAS[m[1]]]}.` };
  }
  // Recados
  if (/^(?:pausa(?:lo)?(?: todo| el plan)?|pon(?:lo)?(?: todo| el plan)? en pausa(?: todo| el plan)?|pausar(?: todo| el plan)?)$/.test(t)) return P ? { t: "Ya está en pausa." } : { usa: ["pausa", { on: true }], t: "Hecho. La agenda sigue." };
  if (/^(?:muchas |mil )?gracias$/.test(t)) return { t: "De nada." };
  const cuenta = /\b(he|has|hemos|habia|comi|cene|desayune|entrene|dormi|peso|kcal|calorias|proteinas?|duele|gusta|alergi\w*|siento)\b/.test(t);
  if (pregunta || cuenta) { if (pregunta || !/^se (?:me )?ha(?:n)? acabado /.test(t)) return null; }
  const pide = /^(?:apunta(?:me)?|anota(?:me)?|recuerdame|acuerdate de|recordarme) /.test(t), falta = /^(?:me |nos )?(?:faltan?|hacen? falta) |^(?:ya )?se (?:me |nos )?(?:ha|han) acabado |^(?:ya )?no (?:me |nos )?quedan? |^necesito |^no tengo |^comprar? /.test(t);
  if (!pide && !falta) return null;
  const x = interpreta(frase, d), fin = seAcaba(frase)?.every((c) => alimentoDe(c) || esSuper(c));
  const suelto = /^(?:apunta|anota)/.test(t); // «apunta un yogur» puede ser que se lo ha comido
  if (x.destino === "compra") return (!suelto || /^\S+ compr/.test(t)) && x.cosas.every((c) => c.length <= 40) && x.cosas.length <= 12 && (fin || /compr/.test(t.slice(0, 20)) || x.cosas.every((c) => alimentoDe(c) || esSuper(c))) ? { usa: ["compra", { anade: fin ? [frase] : x.cosas }], t: "Hecho." } : null;
  return pide && x.claro && (suelto ? x.dicha && x.fecha > hoy : x.dicha || x.hora) ? { cambios: guardados(x), dicho: `${x.n}, ${cuandoCae(x, hoy)}`, t: "Apuntado." } : null;
}
// «Ya he cenado» a las siete de la mañana habla de anoche: solo vale si es su hora.
export const esHora = (R, d, slot) => minDe(d) >= aMin(horario(R)[slot]) - 90;
export const queCome = (t) => COMER[t];
