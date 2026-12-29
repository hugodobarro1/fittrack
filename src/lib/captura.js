// "dentista el jueves a las 5" -> evento · "leche y huevos" -> compra · "llamar a mamá" -> tarea
import { ALIMENTOS } from "../data/alimentos.js";
import { masDias, dow, iso, deIso, MESES } from "./fecha.js";

const llano = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const DOW = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
const SUPER = "leche pan huevo huevos fruta verdura pollo pavo carne pescado arroz pasta aceite sal azucar cafe te agua cerveza vino queso jamon yogur yogures papel higienico servilletas detergente lavavajillas suavizante champu gel jabon desodorante bolsas basura cepillo pasta dientes tomate tomates patata patatas cebolla cebollas ajo ajos limon limones platanos manzanas naranjas atun mantequilla harina galletas chocolate cereales miel especias pimienta oregano comino curry pimenton vinagre mayonesa mostaza papel cocina estropajo lejia maquinillas cuchillas creatina proteina whey hielo aguacate aguacates pepino lechuga zanahorias".split(" ");
const palabras = new Set([...SUPER, ...Object.values(ALIMENTOS).flatMap((x) => llano(x.n).split(" "))].filter((w) => w.length > 2 && !["para", "casero", "cocidos", "secas", "entera", "lata"].includes(w)));

export function interpreta(texto, d = new Date()) {
  const hoy = iso(d);
  let s = " " + texto.trim().replace(/\s+/g, " ") + " ", fecha = null, hora = null, rep = null;
  // Busca sobre el texto sin tildes (misma longitud) y recorta del original.
  const quita = (re, fn) => {
    const base = [...s].map((c) => llano(c) || c).join("");
    const m = base.match(re);
    if (!m || fn(m) === false) return;
    s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length);
  };
  const prox = (i) => masDias(hoy, (i - dow(hoy) + 7) % 7 || 7);

  quita(/ (?:todos los dias|cada dia|a diario)(?= )/, () => { rep = "dia"; fecha = hoy; });
  quita(/ (?:de lunes a viernes|entre semana)(?= )/, () => { rep = "laborable"; fecha = hoy; });
  quita(/ cada mes(?= )/, () => { rep = "mes"; });
  quita(new RegExp(` (?:cada|todos los|los) (${DOW.map((x) => x.replace(/s$/, "s?")).join("|")})s?(?= )`), (m) => { rep = "semana"; const i = DOW.findIndex((x) => m[1].startsWith(x.slice(0, 4))); fecha = i === dow(hoy) ? hoy : prox(i); });

  const pon = (h, min, tramo) => {
    if (h > 23 || min > 59) return false;
    if (/tarde|noche/.test(tramo || "") && h < 12) h += 12;
    else if (!tramo && h >= 1 && h <= 7) h += 12; // "a las 5" casi nunca es de madrugada
    hora = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  };
  quita(/ (?:a |sobre )?(?:las? )?(\d{1,2})[:.](\d{2})(?: ?h)?(?: de la (manana|tarde|noche))?(?= )/, (m) => {
    const h = +m[1]; if (h > 23 || +m[2] > 59) return false;
    hora = `${String(/tarde|noche/.test(m[3] || "") && h < 12 ? h + 12 : h).padStart(2, "0")}:${m[2]}`;
  });
  if (!hora) quita(/ (?:a|sobre) las? (\d{1,2})( y media| y cuarto| menos cuarto)?(?: de la (manana|tarde|noche))?(?= )/, (m) => {
    const q = (m[2] || "").trim();
    return pon(q === "menos cuarto" ? +m[1] - 1 : +m[1], q === "y media" ? 30 : q === "y cuarto" ? 15 : q ? 45 : 0, m[3]);
  });
  if (!hora) quita(/ (\d{1,2}) ?h(?= )/, (m) => pon(+m[1], 0, "manana"));

  if (!fecha) quita(/ pasado manana(?= )/, () => { fecha = masDias(hoy, 2); });
  if (!fecha) quita(/ (?:para )?hoy(?= )/, () => { fecha = hoy; });
  if (!fecha) quita(/ (?:para )?(?<!la )manana(?= )/, () => { fecha = masDias(hoy, 1); });
  if (!fecha) quita(/ (?:en|dentro de) (\d{1,2}) dias?(?= )/, (m) => { fecha = masDias(hoy, +m[1]); });
  if (!fecha) quita(new RegExp(` (?:para )?(?:el )?(?:proximo )?(${DOW.join("|")})(?: que viene)?(?= )`), (m) => { fecha = prox(DOW.indexOf(m[1])); });
  if (!fecha) quita(new RegExp(` (?:el )?(?:dia )?(\\d{1,2}) de (${MESES.join("|")})(?= )`), (m) => { fecha = fut(+m[1], MESES.indexOf(m[2])); if (!fecha) return false; });
  if (!fecha) quita(/ (?:el )?(\d{1,2})\/(\d{1,2})(?= )/, (m) => { fecha = fut(+m[1], +m[2] - 1); if (!fecha) return false; });
  if (!fecha) quita(/ el (?:dia )?(\d{1,2})(?= )/, (m) => { const h = deIso(hoy); fecha = fut(+m[1], h.getDate() > +m[1] ? (h.getMonth() + 1) % 12 : h.getMonth()); if (!fecha) return false; });
  function fut(dia, mes) {
    const y = +hoy.slice(0, 4);
    for (const a of [y, y + 1]) { const x = new Date(a, mes, dia, 12); if (x.getMonth() !== mes) return null; if (iso(x) >= hoy) return iso(x); }
    return null;
  }

  let n = s.replace(/\s+/g, " ").trim(), destino;
  const pre = llano(n).match(/^(?:comprar?|compra|falta|faltan|se ha acabado (?:el|la|los|las)?) /);
  const cosas = () => n.split(/,| y | e /).map((x) => x.trim()).filter(Boolean);
  const esSuper = (x) => { const w = llano(x).split(" ").filter((y) => y.length > 2); return w.length > 0 && w.length <= 5 && palabras.has(w.find((y) => !/^\d|^(kg|litros?|docena|media|botes?|latas?|paquetes?|del?|los|las|una?)$/.test(y))); };
  if (pre) { n = n.slice(pre[0].length); destino = "compra"; }
  else if (!hora && !fecha && cosas().length && cosas().every(esSuper)) destino = "compra";
  else destino = hora ? "evento" : "tarea";
  if (destino === "compra") return { destino, cosas: cosas().map(may) };
  return { destino, n: may(n || texto.trim()), fecha: fecha || (rep === "mes" ? hoy : hoy), hora, rep };
}
const may = (s) => s.charAt(0).toUpperCase() + s.slice(1);
