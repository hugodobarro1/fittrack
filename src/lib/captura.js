// "dentista el jueves a las 5" -> evento · "leche y huevos" -> compra · "llamar a mamá" -> tarea
// Lo que no se entiende se deja escrito tal cual: mejor un título largo que uno roto.
import { ALIMENTOS } from "../data/alimentos.js";
import { nuevoId } from "./registros.js";
import { aHora, aMin, cuando, masDias, dow, iso, deIso, lunes, MESES, minDe } from "./fecha.js";

export const llano = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const may = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const SEM = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
const SUPER = "leche pan huevo huevos fruta verdura pollo pavo carne pescado arroz pasta aceite sal azucar cafe te agua cerveza vino queso jamon yogur yogures papel higienico servilletas detergente lavavajillas suavizante champu gel jabon desodorante bolsas cepillo dientes tomate patata cebolla ajo limon platano manzana naranja pera uva fresa kiwi melon sandia atun mantequilla harina galleta chocolate cereal miel especia pimienta oregano comino curry pimenton vinagre mayonesa ketchup mostaza papel estropajo bayeta fregona lejia amoniaco maquinilla cuchilla creatina proteina whey hielo aguacate pepino lechuga zanahoria pila bombilla pañuelo toallita colonia crema aluminio film refresco zumo pizza helado salchicha chorizo bacon gamba hamburguesa tortita pipa aceituna levadura nata".split(" ").map(llano);
const palabras = new Set([...SUPER, ...Object.values(ALIMENTOS).flatMap((x) => llano(x.n).split(" "))].filter((w) => w.length > 1 && !["para", "casero", "casera", "cocidos", "secas", "entera", "lata", "tiempo", "de", "del", "al", "en", "guisar"].includes(w)));
const esDeCasa = (w) => [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w + "s", w + "es"].some((x) => palabras.has(x));

const CUANTOS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30 };
const num = (x) => (/^\d/.test(x) ? +x : CUANTOS[x]);
const N = `(\\d{1,3}|${Object.keys(CUANTOS).join("|")})`, H = "(\\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)", D = `(${SEM.join("|")})`, DS = `(${SEM.map((x) => x.replace(/s$/, "")).join("|")})s?`, M = `(${MESES.join("|")})`;
const PARTE = { mediodia: "14:00", manana: "10:00", tarde: "18:00", noche: "21:00" };
// Una cita es un rato del día, no algo que se tacha. Solo si es lo primero que se dice: «llamar al dentista» es una tarea.
const CITA = /^(?:(?:el|la|un|una|mi|tengo|voy|hay) )*(?:al? |de )?(?:cumple(?:anos)?|aniversario|cita|reunion|videollamada|cena|ceno|cenamos|como fuera|comemos|comida|boda|bautizo|comunion|entierro|funeral|viaje|viajo|me voy|nos vamos|estoy fuera|vuelo|tren|avion|partido|concierto|cine|teatro|festival|fiesta|examen|clase|dentista|medico|fisio|peluqueria|quedo|quedar con|quedada|vacaciones|puente|festivo|entrevista|revision|analitica|cafe con|canas con|copas con)\b/;
const TEMPRANO = /\b(desayun\w*|levant\w*|despert\w*|madrug\w*|vuelo|avion|tren|ave|bus|autobus)\b/, TARDE = /\b(cen(?:a|ar|o|amos)|copas|cine|teatro|concierto|discoteca|fiesta)\b/;
const COLA = /(?:^| )(?:de|del|el|la|las|los|un|una|a|al|en|y|e|o|para|por|con|cada|antes|hasta|desde|que|entre|sobre|todos|todas|es|sera|hay|tengo)$/, CABEZA = /^(?:y|e|o|que|al|del|en|los|las|temprano) /;

// ¿Es algo que se compra? Por la primera palabra.
export const esSuper = (x) => { const w = llano(x).replace(/^(?:mas|otro|otra) /, "").split(" ").filter((y) => y.length > 1 && !/^\d|^(?:kg|kilos?|litros?|docena|medi[oa]|botes?|latas?|paquetes?|cajas?|del?|el|la|los|las|un|una|unos|unas|dos|tres|mas)$/.test(y)); return w.length > 0 && w.length <= 5 && esDeCasa(w[0]) && !/ con (?:[A-ZÁÉÍÓÚÑ]|mi |mis |el |la |los |las )/.test(x); };
// dia: el que se está mirando, si no es hoy. → { destino, n, fecha, hora, fin, rep, … } o { destino: "compra", cosas }.
// dicha: si ha dicho el día. claro: si se ha entendido todo. Solo si hacen falta: `hasta` (último día), `cada` (cada 2 días o semanas) y `dias` (uno por cada fecha).
export function interpreta(texto, d = new Date(), dia) {
  const hoy = iso(d), base = dia || hoy;
  let limpio = texto.trim().replace(/\s+/g, " ").replace(/[.!¡]+$|^¡/g, ""), antes;
  // «Recuérdame que…» no es parte de lo que hay que recordar.
  const pide = () => { do { antes = limpio; const m = llano(limpio).match(/^(?:(?:recuerda(?:me)?|recordar(?:me)?|apuntar?(?:me)?|anotar?(?:me)?|ponme|avisa(?:me)?|acuerdate|acordarme|no olvidar(?:me)?|que no se me olvide|no te olvides)(?: de)?(?: que)?|tengo que|hay que|tengo(?= (?:una? )?(?:cita|reunion|dentista|medico|fisio|examen|clase|cena|boda|partido|entrevista|revision)\b)) /); if (m) limpio = limpio.slice(m[0].length); } while (antes !== limpio); };
  pide();
  let s = " " + limpio.replace(/([,;])(?= )/g, " $1") + " ", fecha = null, hora = null, fin = null, rep = null, hasta = null, cada = null, dias = null, parte = null, luego = false, entero = false;
  const sin = () => [...s].map((c) => llano(c) || c).join("");
  // Busca sobre el texto sin tildes (misma longitud) y recorta del original.
  const quita = (re, fn) => {
    const m = sin().match(re);
    if (!m || fn(m) === false) return;
    s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length);
  };
  const prox = (i) => masDias(hoy, (i - dow(hoy) + 7) % 7 || 7), cual = (x) => SEM.findIndex((y) => y.startsWith(x.slice(0, 4)));
  const fut = (n, mes, y = +hoy.slice(0, 4)) => { for (const a of [y, y + 1, y + 2, y + 3, y + 4]) { const x = new Date(a, mes, n, 12); if (x.getMonth() !== mes) continue; if (iso(x) >= hoy) return iso(x); } return null; };
  const delMes = (n) => { const h = deIso(hoy); for (let i = h.getDate() > n ? 1 : 0; i < 4; i++) { const x = new Date(h.getFullYear(), h.getMonth() + i, n, 12); if (x.getDate() === n) return iso(x); } return null; };
  // Con un plazo («antes del viernes») el texto se queda entero, porque quitar el día le cambiaría el sentido.
  const plazo = sin().match(/ (antes|hasta|desde|despues|a partir) (?:de )?(?:del? |el |la |las |los )?/);
  if (plazo) entero = true;

  // ── Si se repite ──
  quita(/ (?:cada|todos los) (ano|anos)(?= )/, () => { rep = "año"; });
  quita(new RegExp(` (?:el )?(?:dia )?(\\d{1,2}|uno|primero) de cada mes(?= )| (?:cada|todos los) (?:mes(?:es)? el )?dias? (\\d{1,2})(?= )`), (m) => { const n = m[1] === "uno" || m[1] === "primero" ? 1 : +(m[1] || m[2]); fecha = delMes(n); if (!fecha) return false; rep = "mes"; });
  quita(/ (?:cada mes|todos los meses)(?= )/, () => { rep = "mes"; });
  quita(new RegExp(` cada ${N} (dias|semanas)(?= )`), (m) => { rep = m[2] === "dias" ? "dia" : "semana"; if (num(m[1]) > 1) cada = num(m[1]); });
  quita(/ (?:un dia si y (?:otro|uno) no|dia si dia no|en dias alternos)(?= )/, () => { rep = "dia"; cada = 2; });
  quita(/ (?:cada dia|todos los dias|a diario)(?= )/, () => { rep = "dia"; });
  quita(/ (?:cada|todas las|todos los) (manana|tarde|noche|mediodia)s?(?= )/, (m) => { rep = "dia"; parte = m[1]; });
  quita(/ (?:de lunes a viernes|entre semana)(?= )/, () => { rep = "laborable"; });
  quita(/ (?:(?:todos |cada )?los |cada )(?:findes|fines de semana|finde|fin de semana)(?= )/, () => { rep = "semana"; dias = [5, 6]; });
  if (!rep) quita(new RegExp(` (?:cada|todos los|los) ${DS}((?: ,| y|, y)? (?:los |cada )?${DS})*(?= )`), (m) => { rep = "semana"; dias = [...m[0].matchAll(new RegExp(DS, "g"))].map((x) => cual(x[1])); });

  // ── De un día a otro ──
  if (!plazo || / desde /.test(plazo[0])) {
    const tramo = (a, z) => { if (!a || !z || z <= a) return false; fecha = a; hasta = z; entero = false; };
    quita(new RegExp(` (del?|desde el) (?:dia )?(\\d{1,2})(?: de ${M})? (al?|hasta el) (?:dia )?(\\d{1,2})(?: de ${M})?(?= )`), (m) => {
      if (!m[3] && !m[6] && !/l$/.test(m[1] + m[4])) return false; // «de 4 a 6» son horas
      const mz = m[6] && MESES.indexOf(m[6]), ma = m[3] ? MESES.indexOf(m[3]) : m[6] && +m[2] < +m[5] ? mz : null, enMes = (n, mes) => (mes === null || mes === undefined ? null : fut(n, mes));
      let z = enMes(+m[5], m[6] ? mz : m[3] ? (+m[2] < +m[5] ? ma : (ma + 1) % 12) : null), a = enMes(+m[2], ma);
      if (!z) { z = delMes(+m[5]); if (!z) return false; }
      if (!a || a > z) { a = z.slice(0, 8) + String(m[2]).padStart(2, "0"); if (a >= z) { const x = deIso(z); a = iso(new Date(x.getFullYear(), x.getMonth() - 1, +m[2], 12)); } }
      return tramo(a, z);
    });
    if (!hasta) quita(new RegExp(` (?:del?|desde el) ${D} (?:al?|hasta el) ${D}(?= )`), (m) => { const a = prox(cual(m[1])); return tramo(a, masDias(a, (cual(m[2]) - cual(m[1]) + 7) % 7)); });
  }

  // ── La hora ──
  s = s.replace(/(?<! (?:las?|a|y|menos|hasta)) (\d{1,2}(?::\d{2})?) de la (mañana|manana|tarde|noche)(?= )/i, " a las $1 de la $2");
  quita(/(?<=(?:\d|media|cuarto|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|h)) (?:de|por) la (manana|tarde|noche|madrugada)(?= )| (?:por|a) la (tarde|noche)(?= )| por la (manana)(?= )| (?:a|al|del) (mediodia)(?= )/, (m) => { parte = m[1] || m[2] || m[3] || m[4]; });
  quita(/ esta (manana|tarde|noche)(?= )/, (m) => { parte = m[1]; fecha = hoy; });
  const primero = llano(s), noc = /tarde|noche/.test(parte || "");
  // «A las 5» casi nunca es de madrugada, ni una cena por la mañana.
  const pon = (h, min) => {
    if (h > 23 || min > 59) return null;
    if (parte === "noche" && (h === 12 || h < 5)) { luego = true; h %= 12; }
    else if ((noc && h < 12) || (parte === "mediodia" && h < 5)) h += 12;
    else if (!parte && ((h >= 1 && h <= 7 && !TEMPRANO.test(primero)) || (h >= 8 && h < 12 && TARDE.test(primero)))) h += 12;
    return h * 60 + min;
  };
  const MIN = "(?:[:.](\\d{2})| y (media|cuarto|diez|veinte)| menos (cuarto|diez|veinte))?", resto = (h, a, b, c) => { h = num(h); if (c) { h = h === 1 ? 12 : h - 1; return [h, { cuarto: 45, diez: 50, veinte: 40 }[c]]; } return [h, a ? +a : b ? { media: 30, cuarto: 15, diez: 10, veinte: 20 }[b] : 0]; };
  quita(new RegExp(` (?:de|desde)(?: las?)? ${H}${MIN}(?: ?h)? (?:a|hasta)(?: las?)? ${H}${MIN}(?: ?h)?(?= )(?! (?:anos|euros|kilos|kg|personas|veces|minutos|min|series|reps|repeticiones|dias|semanas|meses|horas|de ${M}))`), (m) => {
    const [h, a] = resto(m[1], m[2], m[3], m[4]), [k, b] = resto(m[5], m[6], m[7], m[8]); let i, z;
    if (h > 23 || k > 24 || a > 59 || b > 59) return false;
    if (parte) { z = (k % 24) * 60 + b + ((noc || parte === "mediodia") && k < 12 ? 720 : 0); if (parte === "noche" && k === 12) z = 1440; i = h * 60 + a; if (i + 720 < z && h < 12 && parte !== "manana") i += 720; }
    else { i = pon(h, a); z = (k % 24) * 60 + b; while (z <= i && k < 12) z += 720; }
    hora = aHora(i); fin = aHora(z % 1440); if (/ hasta /.test(m[0])) entero = false;
  });
  const exacta = (h, a, b, c) => { const t = pon(...resto(h, a, b, c)); if (t === null) return false; hora = aHora(t); };
  if (!hora) quita(new RegExp(` (?:a|sobre|hacia|para|desde|tipo)(?: eso de)? las? ${H}${MIN}(?: en punto)?(?: ?h(?:oras)?)?(?= )`), (m) => exacta(m[1], m[2], m[3], m[4]));
  if (!hora) quita(/ (?:a )?(?:las? )?(\d{1,2}):(\d{2})(?: ?h)?(?= )/, (m) => exacta(m[1], m[2]));
  if (!hora) quita(/ (?:a )?(?:las? )?(\d{1,2})(?:\.(\d{2}))? ?h(?= )/, (m) => exacta(m[1], m[2]));
  if (hora && new RegExp(` a las? ${H}(?= )`).test(sin())) entero = true; // dos horas distintas
  let ratito = false;
  if (!hora) quita(new RegExp(` (?:en|dentro de) (?:(media)|${N}) (?:(horas?)( y media)?|minutos|min)(?= )`), (m) => {
    const t = new Date(d.getTime() + (m[1] ? 30 : num(m[2]) * (m[3] ? 60 : 1) + (m[4] ? 30 : 0)) * 6e4);
    fecha = iso(t); hora = aHora(minDe(t)); ratito = true;
  });

  // ── El día ──
  const ya = () => fecha || dias;
  if (!ya()) quita(/ pasado manana(?= )/, () => { fecha = masDias(hoy, 2); });
  if (!ya()) quita(/ (?:para )?hoy(?= )/, () => { fecha = hoy; });
  if (!ya()) quita(/ (?:para )?(?<!(?:la|una|cada) )manana(?= )/, () => { fecha = masDias(hoy, 1); });
  if (!ya()) quita(new RegExp(` (?:en|dentro de) ${N} (dias?|semanas?|mes(?:es)?)(?= )`), (m) => { const n = num(m[1]); if (/^mes/.test(m[2])) { const x = deIso(hoy); fecha = iso(new Date(x.getFullYear(), x.getMonth() + n, Math.min(x.getDate(), 28), 12)); } else fecha = masDias(hoy, /^sem/.test(m[2]) ? n * 7 : n); });
  const cita = (x = s) => CITA.test(llano(x).replace(/^[\s,;]+/, ""));
  if (!ya()) quita(/ (?:(?:para )?(?:el |este |el proximo )?(?:finde|fin de semana)(?: que viene)?)(?= )/, (m) => { const i = dow(hoy), este = i === 6 ? masDias(hoy, -1) : prox(5); fecha = i > 4 && !/ este /.test(m[0]) ? masDias(lunes(hoy), 12) : i === 5 ? hoy : este; if (cita(s.replace(s.slice(m.index, m.index + m[0].length), ""))) hasta = masDias(fecha, 1); if (fecha < hoy) { fecha = hoy; hasta = null; } });
  if (!ya()) quita(/ (?:para )?la (?:semana que viene|proxima semana)(?= )/, () => { fecha = masDias(lunes(hoy), 7); });
  if (!ya()) quita(/ (?:para )?el (?:mes que viene|proximo mes)(?= )/, () => { const x = deIso(hoy); fecha = iso(new Date(x.getFullYear(), x.getMonth() + 1, 1, 12)); });
  // Un día de la semana con su número: manda el número si cuadran.
  if (!ya()) quita(new RegExp(` (?:para )?(?:el )?${D} (?:dia )?(\\d{1,2})(?: de ${M})?(?= )`), (m) => { const f = m[3] ? fut(+m[2], MESES.indexOf(m[3])) : delMes(+m[2]); if (!f || (!m[3] && dow(f) !== cual(m[1]))) { if (!m[3]) { entero = true; fecha = prox(cual(m[1])); } return false; } fecha = f; });
  if (!ya()) quita(new RegExp(` (?:para )?(?:el )?${D}(?:(?: ,| y| , y) (?:el )?${D})+(?= )`), (m) => { dias = [...m[0].matchAll(new RegExp(D, "g"))].map((x) => cual(x[1])); });
  if (!ya()) quita(new RegExp(` (?:para )?(?:el |este )?(?:proximo )?${D}(?: que viene| proximo)?(?= )`), (m) => { fecha = prox(cual(m[1])); });
  if (!ya()) quita(new RegExp(` (?:para )?(?:el )?(?:dia )?(\\d{1,2}) de ${M}(?: (?:de|del) (\\d{4}))?(?= )`), (m) => { fecha = fut(+m[1], MESES.indexOf(m[2]), m[3] ? +m[3] : undefined); if (!fecha) return false; });
  if (!ya()) quita(/ (?:para )?(?:el )?(?:dia )?(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d{2}))?(?= )/, (m) => { fecha = +m[2] >= 1 && +m[2] <= 12 && +m[1] > 0 ? fut(+m[1], +m[2] - 1, m[3] ? 2000 + +m[3] : undefined) : null; if (!fecha) return false; });
  if (!ya()) quita(new RegExp(` (?:para )?el (?:dia )?(\\d{1,2})(?= )(?! de ${M} )`), (m) => { fecha = +m[1] ? delMes(+m[1]) : null; if (!fecha) return false; });
  if (!ya()) { const m = sin().match(new RegExp(` en ${M}(?= )`)); if (m) { const i = MESES.indexOf(m[1]); fecha = i === deIso(hoy).getMonth() ? hoy : fut(1, i); } } // «en marzo» se queda en el título: el día 1 es solo para que aparezca
  if (fecha && / y el (?:dia )?\d{1,2}(?= )/.test(sin())) entero = true; // «el 4 y el 5»
  const dicha = !!ya();
  if (plazo && fecha && !hasta && / antes /.test(plazo[0]) && fecha > hoy && !hora) fecha = masDias(fecha, -1);

  // ── Qué es ──
  let n = s.replace(/\s+/g, " ").replace(/ ([,;])/g, "$1").replace(/^[\s,;]+|[\s,;]+$/g, "").replace(/,,+/g, ","), destino;
  const limpia = () => { limpio = n; pide(); n = limpio.trim(); };
  limpia();
  const cosas = () => n.replace(/[¿?]/g, "").split(/(?<!\d),|,(?!\d)| y | e /).map((x) => x.trim().replace(/^(?:el|la|los|las|más) /i, "")).filter(Boolean), todas = () => cosas().length > 0 && cosas().every(esSuper);
  const verbo = /^(?!azucar)\S+(?:ar|er|ir)(?:me|te|se|lo|la|los|las|le|nos)?(?: |$)|^(?:que|tiempo|ganas|dinero|nada|ayuda|sueno|hambre|prisa|idea|un rato|descans\w+) ?/;
  const pre = llano(n).match(/^(?:comprar?|(?:me |nos )?faltan?|(?:ya )?se (?:me |nos )?(?:ha|han) acabado|(?:ya )?no (?:me |nos )?quedan?|(?:me |nos )?quedan? poc[oa]s?|necesito|necesitamos|(?:me |nos )?hacen? falta|no (?:tengo|tenemos|hay)) /);
  if (pre) {
    const todo = n; n = n.slice(pre[0].length);
    const firme = /^compr|acabado|quedan?/.test(pre[0]), raro = (x) => !esSuper(x) && (/\d|\b(?:poc|much|para)/.test(llano(x)) || x.split(" ").length > 3), flojo = /^no (tengo|tenemos|hay)/.test(pre[0]);
    if (!todas() && (hora || flojo || dicha || (!firme && (verbo.test(llano(n)) || cosas().some(raro))))) n = todo;
    else if (hora && !/acabado/.test(pre[0])) n = todo; // con hora es un recado
    else destino = "compra";
  } else if (!hora && !dicha && !rep && todas()) destino = "compra";
  if (destino === "compra") return { destino, cosas: cosas().map(may) };
  const anual = /^(?:el |la )?(?:cumple(?:anos)?|aniversario)\b/.test(llano(n)) && dicha;
  if (anual) rep = "año";
  destino = cada ? "tarea" : hasta || (hora && !ratito) || (cita() && dicha) || anual ? "evento" : "tarea";
  if (!cada && /^(?:dia|laborable)$/.test(rep) && !hasta && /^\S+(?:ar|er|ir)(?:me|se|lo|la)?(?: |$)/.test(llano(n))) destino = "tarea"; // lo de todos los días se tacha
  // «Por la tarde» sin decir hora: una a mano, para que avise. Si ya ha pasado, sin hora.
  if (!hora && parte && PARTE[parte] && !(fecha === hoy && aMin(PARTE[parte]) <= minDe(d))) hora = PARTE[parte];
  // Dicho sin día y con la hora pasada: esta tarde si puede ser, y si no, mañana.
  if (hora && !fecha && !dias && !rep && base === hoy && !luego && aMin(hora) <= minDe(d)) {
    const t = aMin(hora) + 720, cabe = !parte && !TEMPRANO.test(primero) && aMin(hora) < 600 && t > minDe(d) && (!fin || aMin(fin) + 720 <= 1440);
    if (cabe) { if (fin) fin = aHora((aMin(fin) + 720) % 1440); hora = aHora(t); } else fecha = masDias(hoy, 1);
  }
  if (luego) fecha = rep ? fecha : masDias(fecha || base, 1);
  if (dias) { const l = [...new Set(dias)].map((i) => (rep && i === dow(hoy) ? hoy : prox(i))).sort(); fecha = l[0]; dias = l.length > 1 ? l : null; }
  const tal = texto.trim(); limpio = tal; pide();
  if (entero || !n || COLA.test(llano(n)) || CABEZA.test(llano(n))) n = limpio || tal;
  if (hasta) rep = "dia";
  return { destino, n: may(n), fecha: fecha || base, hora, fin, rep, dicha, claro: !entero, ...(hasta ? { hasta } : {}), ...(cada ? { cada } : {}), ...(dias ? { dias } : {}) };
}
const REPITE = { dia: "cada día", laborable: "de lunes a viernes", semana: "cada semana", mes: "cada mes", "año": "cada año" };
const SEMANAL = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábados", "domingos"], corto = (f) => `${deIso(f).getDate()} de ${MESES[deIso(f).getMonth()]}`;
export const guardados = ({ destino, dias, dicha, claro, fin, ...v }) => Object.fromEntries((dias || [v.fecha]).map((fecha) => [`${destino}/${nuevoId()}`, { ...v, ...(fin ? { fin } : {}), fecha }]));
export const repite = (x) => (!x.rep || x.hasta ? "" : x.cada ? `cada ${x.cada} ${x.rep === "dia" ? "días" : "semanas"}` : REPITE[x.rep]);
// Cuándo cae lo que se guarda: días, hora y si se repite. «los martes y los jueves, de 19:00 a 20:00»
export function cuandoCae(x, hoy) {
  const dia = (f) => (x.hasta || x.cada ? cuando(f, hoy) : x.rep === "semana" ? `los ${SEMANAL[dow(f)]}` : x.rep === "mes" ? `el ${deIso(f).getDate()} de cada mes` : x.rep === "año" ? `el ${corto(f)}` : cuando(f, hoy));
  const l = [...(x.dias || [x.fecha])].sort((a, b) => (x.rep === "semana" ? dow(a) - dow(b) : a < b ? -1 : 1)).map(dia), un = l.length > 1 ? `${l.slice(0, -1).join(", ")} y ${l.at(-1)}` : l[0];
  const va = x.hasta ? (x.fecha.slice(0, 7) === x.hasta.slice(0, 7) ? `del ${deIso(x.fecha).getDate()} al ${corto(x.hasta)}` : `del ${corto(x.fecha)} al ${corto(x.hasta)}`) : !x.cada && /^(dia|laborable)$/.test(x.rep) ? repite(x) : un + (x.cada || x.rep === "año" ? `, ${repite(x)}` : "");
  return va + (x.hora ? (x.fin ? `, de ${x.hora} a ${x.fin}` : ` a las ${x.hora}`) : "");
}
