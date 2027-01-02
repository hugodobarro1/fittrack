// Qué avisos tocan hoy y a qué hora. Función pura: el servidor la mira cada cuarto de hora y manda lo que falte.
import { agenda, bajo, compra, horario, repasada, sacarFresco } from "./motor.js";
import { enPausa, faltaVolver, vuelta } from "./pausa.js";
import { lista, val } from "./registros.js";
import { aHora, aMin, cuando, dow, iso, masDias, minDe } from "./fecha.js";

export const TIPOS = { manana: "Buenos días", comidas: "A la hora de comer y cenar", agenda: "Agenda y tareas", entreno: "Entreno", cocina: "Cocina y congelador", compra: "Si falta algo para mañana", noche: "Cómo ha ido el día", semana: "Repaso del domingo" };
export const quiere = (R) => ({ ...Object.fromEntries(Object.keys(TIPOS).map((k) => [k, true])), ...val(R, "cfg/avisos", {}) });

const varios = (l, max = 3) => l.slice(0, max).join(", ") + (l.length > max ? ` y ${l.length - max} más` : "");

const corto = (en) => (en.sub || "").replace(/^[^,]*, (?=\d+ min)/, "");
// Todos los del día: { k, tipo, min (minuto del día), titulo, texto, ir }
export function delDia(R, d, google = []) {
  const hoy = iso(d), h = horario(R), q = quiere(R), it = agenda(R, hoy, hoy, google), out = [], lst = compra(R, hoy).filter((x) => !x.mano), P = enPausa(R, hoy), faltan = faltaVolver(R, hoy);
  const pon = (tipo, k, min, titulo, texto, ir) => q[tipo] && out.push({ tipo, k, min: Math.max(0, min), titulo, texto, ir });

  const ev = it.filter((i) => ["evento", "google"].includes(i.tipo)), en = it.find((i) => i.tipo === "entreno" && !i.hecho), falta = lst.filter((x) => x.para === hoy);
  // En pausa solo quedan la agenda y, justo antes de volver, la compra y la cocina para empezar.
  if (faltan === 2 && lst.length) pon("compra", "vuelta", 10 * 60 + 30, `${cuando(vuelta(R), hoy).replace(/^./, (x) => x.toUpperCase())} empiezas`, `Toca hacer la compra de la primera semana: ${lst.length === 1 ? "una cosa" : `${lst.length} cosas`}.`, "compra");
  if (!P) pon("manana", "manana", aMin(h.despertar), en ? `Hoy, ${bajo(en.n)}` : "Buenos días", [en && `A las ${en.hora}, ${corto(en)}.`, `De comer, ${bajo(it.find((i) => i.slot === "Comida")?.n || "lo que quieras")}.`, ev.length && `En la agenda: ${varios(ev.map((e) => (e.hora ? `${e.hora} ` : "") + e.n))}.`, falta.length && `Te falta: ${varios(falta.map((x) => bajo(x.n)))}.`].filter(Boolean).join(" "), "hoy");
  for (const e of ev) if (e.hora) pon("agenda", e.k, aMin(e.hora) - 30, e.n, `A las ${e.hora}${e.lugar ? `, ${e.lugar}` : ""}`, "agenda");
  for (const t of it) if (t.tipo === "tarea" && t.hora && !t.hecho) pon("agenda", t.k, aMin(t.hora), t.n, "Tócalo cuando esté hecho", "hoy");
  for (const c of it) if (c.tipo === "comida" && ["Comida", "Cena"].includes(c.slot) && !c.hecho) pon("comidas", c.k, aMin(c.hora), `${c.slot}: ${bajo(c.n)}`, c.de === "cocinar" ? "Toca cocinarlo" : "Dale a Hecho cuando te lo comas", "hoy");
  // Si entrena nada más levantarse, el aviso de buenos días ya se lo ha dicho.
  if (en && aMin(en.hora) - aMin(h.despertar) > 90) pon("entreno", "entreno", aMin(en.hora) - 15, `En 15 minutos, ${bajo(en.n)}`, corto(en), "entreno");
  for (const c of it.filter((i) => i.tipo === "cocinar")) pon("cocina", c.k, aMin(c.hora) - 15, c.n, `${c.c.base ? "" : `${c.c.raciones} raciones, `}${c.min} min`, "comida");
  for (const c of it.filter((i) => ["descongelar", "preparar"].includes(i.tipo) && !i.hecho)) pon("cocina", c.k, aMin(c.hora), c.n, "Para mañana", "hoy");
  const saca = sacarFresco(R, hoy);
  if (saca.length) pon("cocina", "sacar", 21 * 60, `Saca del congelador: ${varios(saca)}`, "A la nevera esta noche, para mañana", "hoy");
  const man = lst.filter((x) => x.para === masDias(hoy, 1));
  if (man.length && !(faltan > 1)) pon("compra", "compra", 18 * 60, man.length === 1 ? `Te falta ${bajo(man[0].n)} para mañana` : `Te faltan ${man.length} cosas para mañana`, varios(man.map((x) => x.n), 5), "compra");
  const ch = lista(R, "charla/"), ya = (modo, desde) => ch.some((m) => m.modo === modo && m.de === "yo" && m.fecha >= desde);
  if (P) return out.sort((a, b) => a.min - b.min);
  if (dow(hoy) === 6 && !repasada(R, hoy)) pon("semana", "semana", 18 * 60 + 30, "Tu semana, repasada", "Cómo ha ido y qué cambiaría. Se lee en un momento", "repaso");
  if (!ya("noche", hoy) && !val(R, "diario/" + hoy)) pon("noche", "noche", aMin(h.dormir) - 75, "¿Cómo ha ido el día?", "Si has comido lo del plan, un toque y listo. Si no, tócame y me lo cuentas.", "charla-noche");
  return out.sort((a, b) => a.min - b.min);
}
// Los que tocan en este rato. El reloj de Vercel pasa cada 15 minutos con hasta 15 de retraso: se mira un poco hacia delante y se perdona lo reciente.
export const tocan = (R, d, google) => { const m = minDe(d); return delDia(R, d, google).filter((x) => x.min <= m + 7 && x.min > m - 40); };
export const cuandoAvisa = (x) => aHora(x.min);
