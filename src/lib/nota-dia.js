// Una frase con lo que hoy tiene de especial, si no lo dicen ya la cabecera ni los avisos. La calcula la app; si no hay nada, nada.
import { arranque, bajo, cintas, llevas, metaDia, planEntreno, raciones, sesiones, siguienteSesion, tocaCinta, tocaEntreno } from "./motor.js";
import { enPausa, finPausa } from "./pausa.js";
import { aMin, iso, lunes, masDias, minDe } from "./fecha.js";

export function notaDia(R, d, items, avisos = []) {
  const hoy = iso(d), man = masDias(hoy, 1), ayer = masDias(hoy, -1), toca = (f) => tocaEntreno(R, f) || tocaCinta(R, f), en = items.find((i) => i.tipo === "entreno" && !i.hecho);
  if (enPausa(R, hoy) || arranque(R, hoy)) return null;
  if (finPausa(R, hoy) === hoy) return "Hoy vuelves. Empieza suave.";
  if (en?.hora && aMin(en.hora) > minDe(d)) {
    const a = aMin(en.hora), b = a + (en.k === "entreno" ? planEntreno(R).F.min || 45 : 30), choca = items.find((i) => ["evento", "google"].includes(i.tipo) && i.hora && aMin(i.hora) < b && (i.fin ? aMin(i.fin) : aMin(i.hora) + 60) > a);
    if (choca) return `${choca.n} coincide con tu entreno.`;
  }
  // Por la tarde, con lo anterior marcado: lo que faltará de proteína aunque cene lo previsto.
  const com = items.filter((i) => i.tipo === "comida"), quedan = com.filter((i) => !i.hecho), m = minDe(d);
  if (com.length && m >= 17 * 60 && quedan.length && quedan.every((i) => i.hora && aMin(i.hora) > m)) {
    const rac = raciones(R, hoy), falta = metaDia(R, hoy).prot - llevas(R, hoy).p - quedan.reduce((s, i) => s + (rac[i.slot]?.m.p || 0), 0);
    if (falta >= 20) return `Hoy te quedarás a unos ${Math.round(falta / 5) * 5} g de tu proteína.`;
  }
  const marca = sesiones(R).filter((s) => s.fecha === ayer).flatMap((s) => s.marcas || []);
  if (marca.length) return marca.length > 1 ? `Ayer batiste ${marca.length} marcas.` : `Ayer, marca nueva en ${bajo(marca[0])}.`;
  if (avisos.some((a) => a.k === "entreno")) return null;
  const hecho = (f) => [...sesiones(R), ...cintas(R)].some((s) => s.fecha === f), sem = Array.from({ length: 7 }, (_, i) => masDias(lunes(hoy), i)), tocan = sem.filter(toca);
  if (en && tocan.length > 1 && tocan.at(-1) === hoy && tocan.slice(0, -1).every(hecho)) return "Con el entreno de hoy completas la semana.";
  if (!toca(hoy) && !hecho(hoy) && toca(man)) return `Hoy descansas. Mañana, ${tocaEntreno(R, man) ? bajo(siguienteSesion(R)) : "cinta"}.`;
  return null;
}

// Preguntas para empezar a hablar, según cómo vayas. Tocarlas solo las escribe.
export function ideas(R, d) {
  const hoy = iso(d), P = enPausa(R, hoy), ses = sesiones(R), toca = !P && tocaEntreno(R, hoy) && !ses.some((s) => s.fecha === hoy);
  return [
    P ? "¿Cómo vuelvo después de la pausa?" : toca ? "Estoy cansado, ¿entreno igual?" : ses.length > 3 ? "¿En qué ejercicios me estoy quedando parado?" : "¿Cómo debería empezar a entrenar?",
    "He comido una hamburguesa con patatas",
    !P && llevas(R, masDias(hoy, -1)).kcal ? "¿Estoy comiendo bastante proteína?" : "Me falta yogur griego y kiwis",
  ];
}
