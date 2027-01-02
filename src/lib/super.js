// El súper online: qué se busca por cada cosa de la lista, qué producto y cuántos envases salen a cuenta, y el total con envío.
// Sin red ni pantalla: lo usan la app, el servidor y las pruebas.
import { ALIMENTOS } from "../data/alimentos.js";
import { val } from "./registros.js";

// Envío y mínimo a 2 de enero de 2027. Los de Mercadona, de su ayuda oficial; los de Carrefour son de terceros y no cuadran entre sí, así que se enseñan como aproximados.
export const TIENDAS = {
  mercadona: { n: "Mercadona", envio: 8.2, gratis: null, minimo: 60, carrito: true, seguro: true },
  carrefour: { n: "Carrefour", envio: 7.99, gratis: 120, minimo: 50, carrito: true, soloApp: true },
};
export const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const cpBueno = (cp) => /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(cp || "");

// q: lo que se escribe en el buscador · mas: otros nombres de lo mismo, que también se buscan · si: tiene que salir en el nombre · no: lo descarta · ud: gramos de una pieza si se vende por unidades
const SIEMPRE_NO = /\b(gato|perro|bebe|infantil|champu|gel|crema de manos|juguete|aroma|sabor a|potito|tarrito|corporal|facial|cabellos?|ducha|deliplus|papilla|\d+ meses|adulto|mascarilla|ambientador|limpiador)\b/;
export const BUSCA = {
  avena: { q: "copos de avena", si: /avena/, no: /bebida|galleta|barrita|salvado|crujiente|chocolate|pan|harina|muesli/ },
  leche: { q: "leche entera", si: /leche.*entera|entera.*leche/, no: /desnatada|proteina|bebe|crecimiento|fruta|arroz|merengada|polvo|condensada|evaporada|cabra|oveja|sin lactosa|fresca|yogur|queso|cacao/ },
  whey: { q: "whey chocolate", si: /(whey|suero|proteina).*(chocolate|cacao)|(chocolate|cacao).*(whey|suero)/, no: /galleta|creatina|barrita|batido|pudding|natillas|yogur|bebida|mousse|leche|crema|helado|tortita/ },
  frutosRojos: { q: "frutos rojos congelados", mas: ["frutas del bosque"], si: /(frutos|frutas) (rojos|del bosque)/, no: /bombon|ginger|bifidus|leche|desnatad|yogur|mermelada|zumo|infusion|te |cereal|muesli|batido|smoothie|tarta|galleta|bebida|gelatina/ },
  platano: { q: "platano", mas: ["banana"], si: /platano|banana/, no: /barrita|tropical|langostino|desecad|caramelo|snack|congelad|petit|bolsita|pure|smoothie|freir|fresa|tarta|galleta|macho|chips|yogur|batido|papilla|zumo|bebida|frito/, ud: 120 },
  manzana: { q: "manzana", si: /manzana/, no: /bolsita|smoothie|vinagre|pastel|hojaldre|galleta|yogur|cereal|te |zumo|compota|pure|vinagre|sidra|infusion|tarta|deshidratada/, ud: 180 },
  naranja: { q: "naranjas", si: /naranja/, no: /smoothie|pasta|te |gelatina|zumo|refresco|mermelada|chocolate|bebida|nectar|galleta|infusion/, ud: 200 },
  fruta: { q: "naranjas", mas: ["mandarinas", "kiwi"], si: /naranja|mandarina|clementina|kiwi/, no: /soja|almibar|pina|bifidus|leche|petit|bolsita|pure|smoothie|fresa|piel de|gelatina|te |zumo|refresco|mermelada|chocolate|bebida|nectar|galleta|infusion|yogur/, ud: 200 },
  almendras: { q: "almendra natural", si: /almendra/, no: /corporal|granulada|aceite|bebida|leche|turron|chocolate|helado|harina|molida|frita|salad|crema|laminada|marcona frita|galleta|garrapi|granillo|cubito/ },
  nueces: { q: "nueces peladas", si: /nuez|nueces/, no: /moscada|macadamia|brasil|pecan|queso|pan|crema|chocolate|yogur|cascara|caramel/ },
  miel: { q: "miel de flores", si: /^miel|miel de/, no: /cereal|galleta|jamon|mostaza|caramelo|yogur/ },
  curry: { q: "curry", si: /curry/, no: /salsa|pollo|arroz|noodle|pasta|fideos|lentejas|garbanzos/ },
  cacao: { q: "cacao puro en polvo", si: /cacao puro|cacao.*(0%|sin azucar|desgrasado)/, no: /tableta|crema|soluble|galleta/ },
  lentejas: { q: "lenteja pardina", si: /lenteja/, no: /hamburguesa|hummus|sopa|cocida|guisad|bote|tarro|riojana|plato|chorizo|verdura|pasta|ensalada|estofad|chips|microondas|conserva|hervid/ },
  alubias: { q: "alubias", mas: ["judias blancas", "alubia pinta", "judion"], si: /alubia|judia blanca|judion/, no: /pinta|roja|negr|morada|frijol|jardinera|garrofon|cocid|tarro|bote|guisad|verde|tomate|conserva|hervid|fabada|estofad|lata/ },
  garbanzos: { q: "garbanzo cocido", si: /garbanzo.*(cocido|bote|tarro|hervid)|(cocido|conserva).*garbanzo/, no: /hummus|espinaca|callos|potaje/ },
  chorizo: { q: "chorizo", mas: ["chorizo sarta", "chorizo fresco", "chorizo iberico", "chorizo asturiano"], si: /chorizo/, no: /cortado|maquina|jamon|picante|picad|salchichon|jamon|lomo|morcilla|queso|pate|sarta iberic|aperitivo|pavo|loncha|pizza|vegan|lenteja|pamplona|vela|dulce|cular|taquito|untar/ },
  zanahoria: { q: "zanahoria", si: /zanahoria/, no: /mix|mini|papilla|pollo|burger|dados|rallada|baby|zumo|crema|pure|ensalada|bote|cocida|congelada|mezcla|dip|pastel|tiras/, ud: 100 },
  tomate: { q: "tomate ensalada", si: /tomate/, no: /pasta|plumas|espinaca|helices|ravioli|pizza|focaccia|frito|triturado|salsa|ketchup|cherry|seco|zumo|lata|bote|rallado|concentrado|entero pelado|pelado|natural|untar|atun|crema|sopa|mermelada/, ud: 150 },
  morcillo: { q: "vacuno guisar", mas: ["morcillo"], si: /(guisar|estofar|estofado de vacuno|morcillo|ragout|jarrete).*|ternera.*(guis|estof)/, no: /guisada|filete|listo para|salsa|estofado de ternera con|verduras|caldo|pollo|cerdo|cordero|cocinad|plato|hueso|pavo/ },
  triturado: { q: "tomate triturado", si: /tomate.*triturado/, no: /ajo|cebolla|frito|albahaca/ },
  cherry: { q: "tomate cherry", mas: ["tomate cereza"], si: /tomate.*(cherry|cereza)|cherry/, no: /focaccia|pasta|pizza|seco|salsa|ensalada|mozzarella|queso|cola|licor/ },
  quesoBatido: { q: "queso fresco batido 0%", si: /queso.*batido/, no: /fresa|melocoton|frutas|vainilla|sabor|limon|chocolate/ },
  carrillera: { q: "carrillera de cerdo", mas: ["carrillada de cerdo"], si: /carrillera|carrillada|carrillo/, no: /salsa|cocinad|guisad|vino|plato|ternera|vacuno|anojo/ },
  filete: { q: "filetes de ternera", mas: ["filetes de añojo"], si: /(filete|bistec).*(ternera|vacuno|anojo|anoja)|(ternera|vacuno|anojo).*(filete|bistec)/, no: /higado|marinad|carrillad|empanad|pollo|cerdo|pavo|rellen|picada|ruso/ },
  cebolla: { q: "cebolla", si: /cebolla/, no: /pasta|ravioli|morcilla|salteado|pimiento|empanad|bocaditos|sofrito|tomate|blanca frita|eco|frita|morada|polvo|caramelizada|crujiente|aros|roja|cebolleta|congelada|troceada|sopa|salsa|tortilla|patata|queso|picada|dulce|francesa|vinagre|encurtid|ajo/, ud: 180 },
  ajo: { q: "ajos", si: /\bajos?\b/, no: /alinad|sal de|sazonador|sopa|picada|tarrina|espinaca|tallo|colorante|marinad|champinon|polvo|aceite|salsa|pan|granulado|negro|pelado|tierno|picado|pate|perejil|mantequilla|queso|tomate|pimiento|patata|gamba|congelad|arana|chips|aceituna|alioli|frito/, ud: 50 },
  pimiento: { q: "pimiento verde", si: /pimiento/, no: /asado|piquillo|bote|lata|frasco|padron|congelado|relleno|tiras|molido|pimenton|salsa|paté|crema|tricolor cortado/, ud: 150 },
  lechuga: { q: "lechuga", si: /lechuga|cogollo/, no: /bolsa mezcla|cortada|ensalada preparada|crema/, ud: 300 },
  brocoli: { q: "brocoli", si: /brocoli/, no: /mix|congelad|crema|nugget|gratin/, ud: 400 },
  espinacas: { q: "espinacas congeladas", si: /espinaca/, no: /burger|ajillo|lasana|smoothie|lavadas|hamburguesa|guis|crema|pasta|garbanzo|canelon|tortilla|ravioli|queso|bote|pizza|empana|croqueta/ },
  calabacin: { q: "calabacin", si: /calabacin/, no: /cracker|pate|fiambre|ratatouille|tiras|tortilla|dados|provenzal|media|crema|congelad|relleno|espiral|pisto|parrill|redondo/, ud: 320 },
  aceite: { q: "aceite de oliva virgen extra", si: /aceite.*oliva.*virgen extra/, no: /atun|sardina|spray|trufa|ajo|albahaca|guindilla|monodosis|caballa|anchoa|pan|aderezo/, den: 0.92 },
  bacalao: { q: "lomo de bacalao", si: /bacalao/, no: /ahumado|croqueta|bunuelo|rebozad|empanad|brandada|salsa|tortita|migas|carpaccio|pil|aceite|vizcaina|tomate|higado|ensalada|porcion.*queso/ },
  merluza: { q: "filetes de merluza congelados", si: /merluza/, no: /huevo|bacalao|medallon|lomos con|rebozad|empanad|romana|croqueta|varita|salsa|palito|surimi|rellen|cabeza/ },
  salmon: { q: "salmon", si: /salmon/, no: /perro|con verduras|poke|natural|taquito|medallon|hamburg|rosado salvaje|caldo|aceite|lonchas|gato|galleta|snack|al eneldo|ahumado|pate|salsa|lata|croqueta|hamburguesa|tartar|sushi|ensalada|marinado|surimi|mousse|crema|empanad|sashimi|gravlax|huevas|cabeza|ventresca|tortellini|espina/ },
  sardinas: { q: "sardinas en aceite de oliva", si: /sardin/, no: /fresca|congelad|ahumad|pate|picante|limon/ },
  patata: { q: "patatas", si: /patata/, no: /guarnicion|ajo|aros|croqueta|calabacin|pollo|gnocchi|ñoquis|nugget|mayonesa|lay|ruffles|pringles|light|al punto|onduladas|batata|fecula|frita|chips|congelad|tortilla|pure|gajo|bravas|deluxe|prefrita|ensaladilla|microondas|onduladas|paja|boniato|horno|copos|sabor|aperitivo|dulce|hash|rosti|cocida|corte|lisas|campera|jamon|churreria/ },
  arroz: { q: "arroz redondo", si: /arroz/, no: /leche|vinagre|tortita|bebida|harina|vasito|precocid|cocido|noodle|microondas|integral|salvaje|sushi|fideo|papel|galleta|brillante sabroz|paella prepar|plato|tres delicias|basmati|cereal|inflado/ },
  pasta: { q: "pasta macarron", si: /macarr|espagueti|spaghetti|helices|penne|pluma|tallarin/, no: /espinaca|ensalada|integral|sin gluten|fresca|rellena|salsa|carbonara|bolonesa|queso|dientes|lenteja|garbanzo|gratin|tomate|ensalada|microondas|hojaldre|dulce|almendra|maiz|huevo|te |plato/ },
  harina: { q: "harina de fuerza", si: /harina.*fuerza|fuerza.*harina|harina.*(pan|pizza)/, no: /maiz|integral|rallado|repostera|bizcocho|avena|garbanzo/ },
  pan: { q: "pan integral", si: /pan.*integral|integral.*pan/, no: /molde|tostado|molletes?|panecillo|bijoux|dextrin|pipas|cristalino|rallado|tostado|molde.*hamburguesa|hamburguesa|pico|biscote|regan|palito|perrito|wasa|tostada|crujiente|sin gluten|pita|thins|mini/ },
  pollo: { q: "pechuga de pollo", si: /pechuga.*pollo|pollo.*pechuga/, no: /congelad|ecologic|troceado|fiambre|hierbas|finas hierbas|sin pechuga|certificado en|cortezas|loncha|empanad|cocid|asad|braseada|pavo|adobad|rellen|marinad|nugget|fiambre|horno|plancha|tiras|perro|hamburguesa|salchicha|crujiente|ensalada|solomillo|sandwich|bocados|caldo|alita/ },
  muslo: { q: "contramuslo pollo", si: /(contra)?muslo.*pollo|pollo.*(contra)?muslo/, no: /asad|adobad|empanad|marinad|barbacoa|cocinad|pavo/ },
  atun: { q: "atun claro al natural", si: /atun.*natural/, no: /tomate|ensalada|escabeche|aceite|perro|gato/ },
  guisantes: { q: "guisantes congelados", si: /guisante/, no: /bote|tarro|lata|snack|jamon|crema|cocid|conserva|partidos/ },
  mozzarella: { q: "mozzarella rallada", si: /mozzarella/, no: /pizza (de|margarita|prosciutto)|palito|stick|finger|ensalada|empanad|bolas rellen|panini|piadina|tomate|light|perla|sandwich|tortellini|bocadillo|ravioli/ },
  pavo: { q: "filetes de pechuga de pavo", si: /pavo/, no: /marinad|guis|solomillo rell|loncha|fiambre|cocid|hamburguesa|salchicha|jamon|embut|asad|braseada|adobad|empanad|perro|chorizo|longaniza|albondiga|picada|bacon|salami|taco/ },
  ternera: { q: "carne picada ternera", mas: ["carne picada vacuno"], si: /picad.*(vacuno|ternera|anojo)|(vacuno|ternera|anojo).*picad/, no: /cerdo|mixta|pollo|hamburguesa|albondiga|salsa|bolonesa|congelad/ },
  huevo: { q: "huevos", si: /huevo/, no: /macarron|lasana|ravioli|spaghetti|bizcocho|sandwich|nido|tallarin|magdalena|salad|chocolate|codorniz|cocido|liquido|clara|hilado|sorpresa|kinder|fideo|pasta|mayonesa|tortilla|ensalad|flan|salsa|relleno|frito|batido|plato/, ud: 55 },
  queso: { q: "queso tierno", si: /queso.*tierno|tierno.*queso/, no: /rallado|semi|light|untar|batido|curado/ },
  yogur: { q: "yogur griego natural", si: /yogur.*(griego)|griego/, no: /azucar|fresa|limon|stracciatella|miel|vainilla|coco|mango|frutas|0%|light|liquido|beber|helado|edulcor|chocolate|queso|proteina|caramelo|fruta|ensalada|salsa|lima|cereza|nueces|higo|melocoton|ligero/ },
  jamon: { q: "jamon serrano lonchas", si: /jamon.*(serrano|curado|reserva|bodega)/, no: /cocido|york|croqueta|taco|taquito|pieza|entero|iberico|deshuesado|hueso|sabor|pizza|patata|melon|virutas/ },
  coco: { q: "leche coco", si: /(leche|preparado) de coco|coco.*cocinar/, no: /ducha|cabello|locion|chocolate|flan|bolsita|barrita|bio|yogur|arroz|rosquilla|fruta|helado|desnatada|cereal|gel|champu|yogur|bebida|corporal/ },
};
// Nombres distintos de lo mismo. El primero es el que más usan las tiendas.
const IGUALES = [["platano", "banana"], ["patata", "papa"], ["judias verdes", "vainas", "habichuelas verdes"], ["alubias", "judias blancas", "habichuelas"], ["mandarina", "clementina"], ["cacahuete", "mani"], ["aguacate", "palta"], ["melocoton", "durazno"], ["boniato", "batata"], ["fresa", "freson"], ["guisantes", "arvejas", "chicharos"], ["calabacin", "zucchini"], ["maiz", "choclo"], ["ternera", "vacuno", "añojo"], ["bacon", "beicon"], ["salchichas", "frankfurt"], ["zumo", "jugo"], ["nata", "crema de leche"], ["yogur", "yogurt"], ["papel higienico", "papel de baño", "papel del vater"], ["papel de cocina", "rollo de cocina"], ["lavavajillas", "friegaplatos", "fregaplatos"], ["detergente", "jabon de lavadora"], ["pasta de dientes", "dentifrico", "pasta dental"], ["cuchillas de afeitar", "maquinillas de afeitar"]].map((g) => g.map(llano));
// Lo que apuntas tú y los suplementos se buscan por su nombre; todas las palabras de peso tienen que salir en el producto.
const VACIAS = new Set("de del la las el los un una unos unas para con sin en al y o a bote lata paquete bolsa caja kilo kilos litro litros botes latas paquetes".split(" "));
const raiz = (p) => p.replace(/(es|s)$/, ""), junta = (s) => s.split(" ").map(raiz).join(" ");
const palabras = (s) => llano(s).replace(/\([^)]*\)|[^a-z0-9% ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !/^\d+(g|kg|l|ml|uds?)?$/.test(w));
export function nombres(n) {
  const t = palabras(n), en = ` ${t.map(raiz).join(" ")} `, g = IGUALES.map((l) => [l, l.filter((w) => en.includes(` ${junta(w)} `)).sort((a, b) => b.length - a.length)[0]]).filter(([, w]) => w).sort((a, b) => b[1].length - a[1].length)[0];
  const de = g ? [en.trim(), ...g[0].filter((w) => w !== g[1]).map((w) => en.replace(` ${junta(g[1])} `, ` ${w} `).trim())] : [en.trim()];
  return de.map((x, i) => (i ? x.split(" ") : t).filter((w) => !VACIAS.has(w)).join(" ")).filter(Boolean);
}
// Si lo apuntado a mano es un alimento de los nuestros, vale su regla, que es más fina.
const NUESTROS = new Map(Object.entries(ALIMENTOS).filter(([id]) => BUSCA[id]).map(([id, a]) => [junta(nombres(a.n)[0] || id), id]));
export const reglaDe = (x) => BUSCA[x.clave.startsWith("a:") ? x.id : ""] || (() => {
  const v = nombres(x.n), id = v.map((y) => NUESTROS.get(junta(y))).find(Boolean);
  if (id) return BUSCA[id];
  return { q: v[0] || llano(x.n), mas: v.slice(1, 3), todas: v.map((y) => y.split(" ").map(raiz)), no: SIEMPRE_NO };
})();
// Si elegiste algo buscándolo tú, se vuelve a buscar igual para encontrarlo la próxima vez.
export const busquedas = (l, R = {}, t) => l.flatMap((x) => { const r = reglaDe(x), mia = t && val(R, claveEleccion(t, x))?.q; return [r.q, ...(r.mas || []), ...(mia ? [mia] : [])].map((q) => ({ k: x.clave, q: q.slice(0, 60) })); });

export function vale(x, p) {
  const r = reglaDe(x), n = llano(p.n);
  if (!(p.precio > 0) || (r.no && r.no.test(n)) || SIEMPRE_NO.test(n)) return false;
  return r.si ? r.si.test(n) : r.todas.some((t) => t.length > 0 && t.every((w) => n.includes(w)));
}
// Lo que no se elige solo pero puede gustarte: otro tipo, otra forma, otra marca.
export function parecidos(x, ps) {
  const r = reglaDe(x), raro = (p) => (/pizza|lasana|canelon|croqueta|galleta|helado|refresco|bebida|zumo|yogur|snack|chips|barrita|smoothie|infusion|gelatina|flan/.test(llano(p.n)) ? 1 : 0);
  return ps.filter((p) => { const n = llano(p.n); return p.precio > 0 && !vale(x, p) && !SIEMPRE_NO.test(n) && (r.si ? r.si.test(n) : r.todas.some((t) => t.some((w) => n.includes(w)))); }).sort((a, b) => raro(a) - raro(b)).slice(0, 40);
}
// Gramos que trae una unidad del carrito. null si la tienda no lo dice.
export function gramos(x, p) {
  const r = reglaDe(x), a = ALIMENTOS[x.id];
  if (p.g) return p.g * (p.ml && r.den ? r.den : 1);
  if (p.ud && (r.ud || a?.u)) return p.ud * (r.ud || a.u[2]);
  return null;
}
const red = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
// Cuántas unidades hacen falta: se perdona quedarse un 8 % corto, que es el margen de los envases.
export function cuantos(x, p) {
  if (x.mano || !x.falta) return p.paso && p.paso < 1 ? p.min || p.paso : 1;
  const g = gramos(x, p), paso = p.paso || 1;
  if (!g) return Math.min(x.env || 1, 6);
  return red(Math.max(p.min || paso, Math.ceil((x.falta * 0.92) / g / paso - 1e-9) * paso), 3);
}
export const coste = (p, n) => red(p.precio * n);
// Ordena los que valen por su precio de siempre (una oferta se propone, no se cuela): lo que cuesta cubrir lo que falta, dando algo de ventaja a lo que la tienda pone primero.
export function ordena(x, ps) {
  return ps.filter((p) => vale(x, p)).map((p, i) => { const n = cuantos(x, p); return { p, n, e: coste(p, n), nota: !x.falta ? i : red((p.antes || p.precio) * n) * (1 + i * 0.03) * (gramos(x, p) ? 1 : 1.5) }; }).sort((a, b) => a.nota - b.nota);
}
// Tu elección manda siempre: se guarda por tienda y alimento.
const cola = (x) => (x.mano ? llano(x.n).replace(/[^a-z0-9]+/g, "-").slice(0, 60) : x.clave.slice(2));
export const claveEleccion = (t, x) => `super/${t}/${cola(x)}`;
// Lo que contestas a una oferta dura lo que dure ese precio; después vuelve lo tuyo.
export const claveOferta = (t, x) => `super/oferta/${t}/${cola(x)}`;
export const contesta = (t, o, si) => ({ [claveOferta(t, o.x)]: { id: o.p.id, precio: o.p.precio, si: si ? 1 : 0 } });
// Una oferta del mismo alimento que cubre lo mismo por menos dinero. Sin saber cuánto trae cada envase no se compara.
function oferta(x, o, ops, dicho) {
  const g = gramos(x, o.p); if (!g) return null;
  return ops.filter((y) => y.p.antes && y.p.id !== o.p.id && !(dicho && dicho.id === y.p.id && dicho.precio === y.p.precio) && gramos(x, y.p) && (x.falta || y.p.precio / gramos(x, y.p) <= o.p.precio / g))
    .map((y) => ({ x, de: o.p, p: y.p, n: y.n, ahorro: red(o.e - y.e) })).filter((y) => y.ahorro >= 0.1).sort((a, b) => b.ahorro - a.ahorro)[0] || null;
}
export function cesta(R, t, l, res, toques = {}) {
  const T = TIENDAS[t], lineas = [], faltan = [], ofertas = [];
  for (const x of l) {
    const ps = res[x.clave] || [], ops = ordena(x, ps), mia = val(R, claveEleccion(t, x));
    const fijo = mia && ps.find((p) => p.id === mia.id && p.precio > 0), q = toques[x.clave];
    const suyo = fijo ? { p: fijo, n: cuantos(x, fijo), e: coste(fijo, cuantos(x, fijo)) } : ops[0], dicho = val(R, claveOferta(t, x));
    if (!suyo) { faltan.push(x); continue; }
    const o = (dicho?.si && ops.find((y) => y.p.id === dicho.id && y.p.precio === dicho.precio)) || suyo, n = q ?? o.n, of = n > 0 && oferta(x, o, ops, dicho);
    if (of) ofertas.push(of);
    lineas.push({ x, p: o.p, n, e: coste(o.p, n), fijo: !!fijo, sin: mia && !fijo ? mia.n : undefined, ops: ops.map((y) => y.p), otros: parecidos(x, ps) });
  }
  const van = lineas.filter((y) => y.n > 0), productos = red(van.reduce((a, y) => a + y.e, 0));
  const envio = T.gratis && productos >= T.gratis ? 0 : T.envio;
  return { t, lineas, faltan, ofertas: ofertas.sort((a, b) => b.ahorro - a.ahorro), productos, envio, total: red(productos + envio), corto: T.minimo ? Math.max(0, red(T.minimo - productos)) : 0, peso: van.some((y) => y.p.peso) };
}

// ── De lo que contesta cada tienda a una forma común ────────────────────────
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? n : 0; };
const medida = (cant, u) => { const k = llano(u); return k === "kg" ? { g: cant * 1000 } : k === "g" ? { g: cant } : k === "l" ? { g: cant * 1000, ml: true } : k === "ml" ? { g: cant, ml: true } : k === "cl" ? { g: cant * 10, ml: true } : k === "docena" ? { ud: cant * 12 } : /^(ud|uds|unidad)/.test(k) ? { ud: cant } : {}; };
// El precio de antes, solo si de verdad era más alto.
const rebaja = (antes, ahora) => (num(antes) > ahora && ahora > 0 ? { antes: num(antes) } : {});
export function deMercadona(h) {
  const i = h?.price_instructions;
  if (!h?.id || !h.display_name || !i || h.published === false || h.status === "temporarily_unavailable") return null; // agotado: el buscador lo sigue enseñando
  const u = { id: String(h.id), n: h.display_name, env: h.packaging || "", img: h.thumbnail || "", url: h.share_url || `https://tienda.mercadona.es/product/${h.id}` };
  if (i.selling_method === 1) { // a granel: el carrito cuenta en kilos y el «precio por unidad» no sirve
    const m = medida(1, i.size_format);
    return { ...u, precio: num(i.bulk_price), ...m, paso: num(i.increment_bunch_amount) || 0.1, min: num(i.min_bunch_amount) || 0.1, peso: true };
  }
  const m = medida(num(i.unit_size) || num(i.drained_weight), i.size_format); // en algún congelado solo viene el peso escurrido
  if (!m.g && !m.ud && num(i.total_units)) m.ud = num(i.total_units);
  return { ...u, precio: num(i.unit_price), ...rebaja(i.previous_unit_price, num(i.unit_price)), ...(m.g || m.ud ? m : {}), ...(i.approx_size ? { peso: true } : {}) };
}
export function deCarrefour(d) {
  if (!d?.product_id || !d.display_name) return null;
  // Lo que va «aprox.» trae el peso medio aparte; y a veces solo está escrito en el nombre.
  const f = num(d.unit_conversion_factor), va = f > 0 && f <= 0.002, w = llano(d.display_name).replace(/,/g, ".").match(/(\d+(?:\.\d+)?) ?(kg|gr|g|ml|cl|l)\b/), u = d.urls?.food;
  const m = f > 0.002 ? (d.measure_unit === "100ml" ? { g: f * 100, ml: true } : medida(f, d.measure_unit)) : w ? medida(+w[1], w[2].replace("gr", "g")) : num(d.average_weight) ? { g: num(d.average_weight) } : {};
  return { id: String(d.product_id), n: d.display_name, env: d.recipient || "", img: typeof d.image_path === "string" ? d.image_path : d.image_path?.food || "", url: u?.startsWith("/") ? "https://www.carrefour.es" + u : "https://www.carrefour.es/supermercado", precio: num(d.active_price), ...rebaja(d.list_price, num(d.active_price)), ...(m.g || m.ud ? m : {}), ...(va ? { peso: true } : {}) };
}

// ── El paso a la tienda ─────────────────────────────────────────────────────
// La lista viaja en la dirección: solo números de producto y cantidades. El ayudante (public/hoy-carrito.user.js) la lee y la borra.
// Carrefour se abre producto a producto, así que va su dirección; Mercadona entiende los números.
const rutaDe = (p) => p.url?.match(/\/supermercado\/([a-z0-9-]{1,160}\/R-[A-Za-z0-9-]{1,40})\/p/)?.[1];
// Dos cosas de la lista pueden ser el mismo producto (naranjas y fruta del tiempo): van juntas, porque la tienda pone hasta la cantidad pedida.
export function pase(c) {
  const m = new Map();
  for (const y of c.lineas) { const p = y.n > 0 && (c.t === "carrefour" ? rutaDe(y.p) : y.p.id); if (p) m.set(p, red((m.get(p) || 0) + y.n, 3)); }
  return [...m].map((x) => x.join("*")).join("_");
}
export const WEB = { mercadona: "https://tienda.mercadona.es/", carrefour: "https://www.carrefour.es/supermercado" };
export const enlace = (c) => `https://tienda.mercadona.es/?hoy=${encodeURIComponent(pase(c))}`;
// En Android la abre la app instalada (android/), que lleva el ayudante dentro. Si no está puesta, el navegador va a «si no».
export const conApp = (c, sino) => `intent://carrito?t=${c.t}&l=${encodeURIComponent(pase(c))}#Intent;scheme=hoy;package=app.hoy.movil;S.browser_fallback_url=${encodeURIComponent(sino)};end`;

// ── El pedido hecho ─────────────────────────────────────────────────────────
export const pedidoDe = (c, fecha) => ({ "super/pedido": { t: c.t, fecha, total: c.total, l: c.lineas.filter((y) => y.n > 0).map((y) => ({ k: y.x.clave, n: y.x.n, g: Math.round((gramos(y.x, y.p) || ALIMENTOS[y.x.id]?.env.g || 0) * y.n) })) } });
