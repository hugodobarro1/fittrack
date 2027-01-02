// Lo que se apunta con palabras y lo que hay en casa: reconocer el alimento, decir su cantidad como una persona y saber cuánto aguanta.
import { ALIMENTOS, PASILLOS } from "../data/alimentos.js";
import { deIso, DIAS, difDias, dow, masDias } from "./fecha.js";
import { val } from "./registros.js";

const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VACIAS = new Set("de del la las el los un una unos unas mi para con sin en al y o a kg kilo kilos g gramos l litro litros media medio docena bote botes lata latas paquete paquetes bolsa bolsas caja cajas botella botellas barra barras brick bricks".split(" "));
const raiz = (p) => p.replace(/(es|s|e)$/, "");
const raices = (s) => llano(s).replace(/[^a-z0-9%]+/g, " ").trim().split(" ").filter((w) => w && !/^\d/.test(w) && !VACIAS.has(w)).map(raiz);
// Como se dicen de verdad, cuando no basta con el nombre de la tabla.
const DICHOS = { leche: "leche", pollo: "pollo", pavo: "pavo", "carne picada": "ternera", "queso batido": "quesoBatido", nata: null, queso: null, ternera: null, filetes: null, salsa: null };

// El alimento de la casa del que habla un texto («2 kg de tomates», «el aceite»), o null si no está claro.
export function alimentoDe(n) {
  const p = raices(n), t = p.join(" "), d = Object.keys(DICHOS).find((k) => raices(k).join(" ") === t);
  if (!t) return null;
  if (d) return DICHOS[d];
  const l = Object.entries(ALIMENTOS).filter(([, a]) => !a.casero).map(([id, a]) => [id, raices(a.n)]);
  const igual = l.find(([, r]) => r.join(" ") === t) || l.find(([, r]) => r.length > 1 && r.every((w) => p.includes(w)));
  if (igual) return igual[0];
  const uno = p.length === 1 ? l.filter(([, r]) => r[0] === t) : [];
  return uno.length === 1 ? uno[0][0] : null;
}
const SITIOS = Object.entries({
  "Fruta y verdura": "limon aguacate pepino pera uva fresa kiwi mandarina melon sandia pina puerro apio champiñon seta berenjena perejil ensalada verdura fruta boniato",
  "Carne y pescado": "carne pescado cerdo lomo pavo ternera salchicha hamburguesa bacon salchichon mortadela gamba filete cordero",
  "Lácteos y huevos": "yogur mantequilla queso nata kefir requeson natillas batido",
  Despensa: "cafe te infusion sal azucar galleta chocolate cereal vinagre especia pimienta oregano comino pimenton canela mayonesa mostaza ketchup salsa pan caldo fideo cerveza vino agua refresco zumo patata frita aceituna mermelada levadura palomita atun maiz",
  Congelados: "helado hielo congelado congelada",
}).map(([p, l]) => [p, new Set(l.split(" ").map((w) => raiz(llano(w))))]);
// En qué pasillo se busca lo que apuntas tú.
export function pasilloDe(n) {
  const id = alimentoDe(n), p = raices(n);
  return id ? ALIMENTOS[id].pasillo : SITIOS.find(([, l]) => l.has(p[0]))?.[0] || PASILLOS.at(-1);
}

// «Se ha acabado el aceite», «no queda leche ni pan» → ["Aceite"]… o null si la frase no dice eso.
export function seAcaba(t) {
  const m = llano(t).match(/^\s*(?:ya )?(?:se (?:me |nos )?(?:ha|han) (?:acabado|terminado|gastado)|no (?:me |nos )?quedan?|me he quedado sin|nos hemos quedado sin) (?:ya )?/);
  if (!m) return null;
  const l = t.normalize("NFC").slice(m[0].length).split(/,| y | e | ni /).map((x) => x.trim().replace(/^(?:nada de|más|mas|el|la|los|las) /i, "").replace(/[.!]+$/, "")).filter(Boolean);
  return l.length ? l.map((x) => x[0].toUpperCase() + x.slice(1)) : null;
}

// Días de nevera en crudo: la picada, el ave y el pescado, 2; la carne en pieza, 4.
const AGUANTA = { pollo: 2, muslo: 2, pavo: 2, ternera: 2, bacalao: 2, salmon: 2, filete: 4, carrillera: 4, morcillo: 4 };
export const aguanta = (id) => AGUANTA[id] || 0;
// Si se compra hoy, qué hay que congelar. `l`: los días que hace falta, [fecha, …].
export function congelar(id, l, hoy) {
  const tope = aguanta(id) && masDias(hoy, aguanta(id)), tarde = tope ? l.filter((f) => f > tope) : [];
  if (!tarde.length) return "";
  const dia = DIAS[dow(tarde[0])].toLowerCase() + (difDias(hoy, tarde[0]) > 6 ? " " + deIso(tarde[0]).getDate() : "");
  return tarde.length === l.length ? `lo usas el ${dia}: congélalo` : `congela lo del ${dia}`;
}
// Lo fresco que se usa mañana y se compró hace más días de los que aguanta: estará en el congelador.
export const aSacar = (R, need, man) => Object.values(need).filter((x) => { const d = val(R, "despensa/" + x.id); return aguanta(x.id) && d?.g > 0 && d.f && difDias(d.f, man) > aguanta(x.id) && x.l.some(([f, g]) => f === man && d.g >= g / 2); }).map((x) => ALIMENTOS[x.id].n.toLowerCase());

// «2 × 2 uds» no lo dice nadie: 4 unidades, 2 botes de 800 g, 2 kg. El nombre va siempre al lado.
export function envases(id, n) {
  const a = ALIMENTOS[id], t = a.env.n, x = t.match(/^(\d+) (\S+)$/);
  const uds = a.u ? a.env.g / a.u[2] : x && /^uds?$/.test(x[2]) ? +x[1] : 0;
  if (uds && uds % 1 === 0) return `${n * uds} ${n * uds > 1 ? "unidades" : "unidad"}`;
  if (x && !/^(g|ml)$/.test(x[2])) { const k = n * x[1]; return `${k} ${k > 1 && !/^(kg|L)$/.test(x[2]) && !/s$/.test(x[2]) ? x[2] + "s" : x[2]}`; }
  const e = t.match(/^(bote|bolsa|lata) (.+)$/);
  if (e) return `${n > 1 ? `${n} ${e[1]}s` : e[1]} de ${e[2]}`;
  return n > 1 ? `${n} × ${t}` : t;
}
