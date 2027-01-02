// Qué avisos tocan hoy y a qué hora. Función pura: el servidor la mira cada cuarto de hora y manda lo que falte.
import { acostarse, agenda, bajo, compra, contada, horario, repasada, sacarFresco, tocaPeso } from "./motor.js";
import { enPausa, faltaVolver, vuelta } from "./pausa.js";
import { val } from "./registros.js";
import { aHora, aMin, cuando, dow, iso, masDias, minDe } from "./fecha.js";

export const TIPOS = { manana: "Buenos días", comidas: "A la hora de comer y cenar", agenda: "Agenda y tareas", entreno: "Entreno", cocina: "Cocina y congelador", compra: "Si falta algo para mañana", noche: "Cómo ha ido el día", semana: "Repaso del domingo" };
export const quiere = (R) => ({ ...Object.fromEntries(Object.keys(TIPOS).map((k) => [k, true])), ...val(R, "cfg/avisos", {}) });

const varios = (l, max = 3) => l.slice(0, max).join(", ") + (l.length > max ? ` y ${l.length - max} más` : "");

const RELOJ = [6 * 60, 23 * 60 + 30]; // el reloj (vercel.json) no pasa de madrugada: lo que caiga fuera no saldría nunca
const corto = (en) => (en.sub || "").replace(/^[^,]*, (?=\d+ min)/, "");
// Todos los del día: { k, tipo, min (minuto del día), titulo, texto, ir, botones? (si no son los de siempre) }
export function delDia(R, d, google = []) {
  const hoy = iso(d), h = horario(R), q = quiere(R), it = agenda(R, hoy, hoy, google), out = [], lst = compra(R, hoy).filter((x) => !x.mano), P = enPausa(R, hoy), faltan = faltaVolver(R, hoy);
  const pon = (tipo, k, min, titulo, texto, ir, botones) => q[tipo] && out.push({ tipo, k, min: Math.max(0, min), titulo, texto, ir, ...(botones ? { botones } : {}) });

  const ev = it.filter((i) => ["evento", "google"].includes(i.tipo)), en = it.find((i) => i.tipo === "entreno" && !i.hecho), falta = P ? [] : lst.filter((x) => x.para === hoy), pend = it.filter((i) => i.tipo === "tarea" && !i.hora && !i.hecho).map((t) => t.n);
  // En pausa solo quedan la agenda y, justo antes de volver, la compra y la cocina para empezar.
  if (faltan === 2 && lst.length) pon("compra", "vuelta", 10 * 60 + 30, `${cuando(vuelta(R), hoy).replace(/^./, (x) => x.toUpperCase())} empiezas`, `Toca hacer la compra de la primera semana: ${lst.length === 1 ? "una cosa" : `${lst.length} cosas`}.`, "compra");
  if (!P || ev.length || pend.length) pon("manana", "manana", Math.max(RELOJ[0], aMin(h.despertar)), en ? `Hoy, ${bajo(en.n)}` : "Buenos días", [en && `A las ${en.hora}, ${corto(en)}.`, !P && `De comer, ${bajo(it.find((i) => i.slot === "Comida")?.n || "lo que quieras")}.`, ev.length && `En la agenda: ${varios(ev.map((e) => (e.hora ? `${e.hora} ` : "") + e.n))}.`, falta.length && `Te falta: ${varios(falta.map((x) => bajo(x.n)))}.`, pend.length && `Pendiente: ${varios(pend)}.`, !P && tocaPeso(R, hoy) && "Pésate antes de desayunar."].filter(Boolean).join(" "), "hoy", en?.k === "entreno" ? [["paso", "Hoy no puedo"]] : null);
  for (const e of ev) if (e.hora) pon("agenda", e.k, aMin(e.hora) - 30, e.n, `A las ${e.hora}${e.lugar ? `, ${e.lugar}` : ""}`, "agenda");
  for (const t of it) if (t.tipo === "tarea" && t.hora && !t.hecho) pon("agenda", t.k, aMin(t.hora), t.n, "Tócalo cuando esté hecho", "hoy");
  for (const c of it) if (c.tipo === "comida" && ["Comida", "Cena"].includes(c.slot) && !c.hecho) {
    const tarda = c.de === "fresco" ? c.rac.r.min || 0 : 0; // lo que se hace al momento, con tiempo para hacerlo
    pon("comidas", c.k, aMin(c.hora) - tarda, `${c.slot}: ${bajo(c.n)}`, c.de === "cocinar" ? "Hay que cocinarlo. Dale a Hecho cuando esté cocinado y comido" : `${tarda ? `${tarda} min, para las ${c.hora}. ` : ""}Dale a Hecho cuando te lo comas`, "hoy");
  }
  // Si entrena nada más levantarse, el aviso de buenos días ya se lo ha dicho.
  if (en && aMin(en.hora) - aMin(h.despertar) > 90) pon("entreno", "entreno", aMin(en.hora) - 15, `En 15 minutos, ${bajo(en.n)}`, corto(en), "entreno", en.k === "entreno" ? null : [["luego", "Más tarde"]]);
  // Un aviso para todo lo que se cocina y otro para todo lo que se deja listo. La clave no cambia aunque quede menos: así no se repite.
  const saca = sacarFresco(R, hoy), co = it.filter((i) => i.tipo === "cocinar"), vis = it.filter((i) => ["descongelar", "preparar"].includes(i.tipo) && !i.hecho), c1 = co[0];
  if (c1) pon("cocina", "cocinar-hoy", aMin(c1.hora) - 15, co.length > 1 ? `Hoy cocinas ${co.length} cosas` : c1.n, co.length > 1 ? `${varios(co.map((c) => bajo(c.n.replace(/^Cocinar /, ""))), 5).replace(/^./, (x) => x.toUpperCase())}.` : `${c1.c.base ? "" : `${c1.c.raciones} raciones, `}${c1.min} min`, "comida-cocinar");
  const deja = [...vis.map((c) => c.n), ...(saca.length ? [`Saca del congelador: ${varios(saca)}`] : [])];
  if (deja.length) pon("cocina", "vispera", vis.length ? aMin(vis[0].hora) : 21 * 60, deja.length > 1 ? "Deja listo lo de mañana" : deja[0], deja.length > 1 ? `${deja.join(". ")}.` : "Para mañana", "hoy", vis.length ? null : []);
  const man = lst.filter((x) => x.para === masDias(hoy, 1));
  if (man.length && !(faltan > 1)) pon("compra", "compra", 18 * 60, man.length === 1 ? `Te falta ${bajo(man[0].n)} para mañana` : `Te faltan ${man.length} cosas para mañana`, varios(man.map((x) => x.n), 5), "compra");
  if (P) return out.sort((a, b) => a.min - b.min);
  if (dow(hoy) === 6 && !repasada(R, hoy)) pon("semana", "semana", 18 * 60 + 30, "Tu semana, repasada", "Cómo ha ido y qué cambiaría. Se lee en un momento", "repaso");
  if (!contada(R, hoy)) pon("noche", "noche", Math.min(RELOJ[1], acostarse(h) - 75), "¿Cómo ha ido el día?", "Si has comido lo del plan, un toque y listo. Si no, tócame y me lo cuentas.", "charla-noche");
  return out.sort((a, b) => a.min - b.min);
}
// Los que tocan en este rato. El reloj de Vercel pasa cada 15 minutos con hasta 15 de retraso: se mira un poco hacia delante y se perdona lo reciente.
export const tocan = (R, d, google) => { const m = minDe(d); return delDia(R, d, google).filter((x) => x.min <= m + 7 && x.min > m - 40); };
export const cuandoAvisa = (x) => aHora(x.min);
