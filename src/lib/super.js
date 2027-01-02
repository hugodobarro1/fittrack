// El súper online: qué se busca por cada cosa de la lista, qué producto y cuántos envases salen a cuenta, y el total con envío.
// Sin red ni pantalla: lo usan la app, el servidor y las pruebas.
import { ALIMENTOS } from "../data/alimentos.js";
import { val } from "./registros.js";

// Envío y mínimo, leídos en la ayuda de cada tienda el 2 de enero de 2027. La cifra que manda es la de la tienda al pagar.
export const TIENDAS = {
  mercadona: { n: "Mercadona", envio: 8.2, gratis: null, minimo: 60, carrito: true },
  carrefour: { n: "Carrefour", envio: 7.99, gratis: 120, minimo: 50, carrito: false },
};
export const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const cpBueno = (cp) => /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(cp || "");

// q: lo que se escribe en el buscador · si: tiene que salir en el nombre · no: lo descarta · ud: gramos de una pieza si se vende por unidades
const SIEMPRE_NO = /\b(gato|perro|bebe|infantil|champu|gel|crema de manos|juguete|aroma|sabor a|potito|tarrito)\b/;
export const BUSCA = {
  avena: { q: "copos de avena", si: /avena/, no: /bebida|galleta|barrita|salvado|crujiente|chocolate|pan|harina|muesli/ },
  leche: { q: "leche entera", si: /leche.*entera|entera.*leche/, no: /polvo|condensada|evaporada|cabra|oveja|sin lactosa|fresca|yogur|queso|cacao/ },
  whey: { q: "proteina whey chocolate", si: /(whey|suero|proteina).*(chocolate|cacao)|(chocolate|cacao).*(whey|suero)/, no: /barrita|batido|pudding|natillas|yogur|bebida|mousse|leche|crema|helado|tortita/ },
  frutosRojos: { q: "frutos rojos congelados", si: /frutos (rojos|del bosque)|mezcla de frutas del bosque/, no: /yogur|mermelada|zumo|infusion|te |cereal|muesli|batido|smoothie|tarta|galleta|bebida|gelatina/ },
  platano: { q: "platano", si: /platano/, no: /macho|chips|yogur|batido|papilla|zumo|bebida|frito/, ud: 120 },
  manzana: { q: "manzana", si: /manzana/, no: /zumo|compota|pure|vinagre|sidra|infusion|tarta|deshidratada/, ud: 180 },
  naranja: { q: "naranjas", si: /naranja/, no: /zumo|refresco|mermelada|chocolate|bebida|nectar|galleta|infusion/, ud: 200 },
  fruta: { q: "naranjas", si: /naranja|mandarina|kiwi/, no: /zumo|refresco|mermelada|chocolate|bebida|nectar|galleta|infusion|yogur/, ud: 200 },
  almendras: { q: "almendra natural", si: /almendra/, no: /bebida|leche|turron|chocolate|helado|harina|molida|frita|salad|crema|laminada|marcona frita|galleta|garrapi|granillo|cubito/ },
  nueces: { q: "nueces peladas", si: /nuez|nueces/, no: /moscada|macadamia|brasil|pecan|queso|pan|crema|chocolate|yogur|cascara|caramel/ },
  miel: { q: "miel de flores", si: /^miel|miel de/, no: /cereal|galleta|jamon|mostaza|caramelo|yogur/ },
  curry: { q: "curry en polvo", si: /curry/, no: /salsa|pollo|arroz|noodle|pasta|fideos|lentejas|garbanzos/ },
  cacao: { q: "cacao puro en polvo", si: /cacao puro|cacao.*(0%|sin azucar|desgrasado)/, no: /tableta|crema|soluble|galleta/ },
  lentejas: { q: "lenteja pardina", si: /lenteja/, no: /cocida|guisad|bote|tarro|riojana|plato|chorizo|verdura|pasta|ensalada|estofad|chips|microondas|conserva|hervid/ },
  alubias: { q: "alubia blanca seca", si: /alubia|judia blanca|judion/, no: /cocida|tarro|bote|guisad|verde|tomate|conserva|hervid|fabada|estofad|lata/ },
  garbanzos: { q: "garbanzo cocido", si: /garbanzo.*(cocido|bote|tarro|hervid)|(cocido|conserva).*garbanzo/, no: /hummus|espinaca|callos|potaje/ },
  chorizo: { q: "chorizo para guisar", si: /chorizo/, no: /pavo|loncha|pizza|vegan|lenteja|pamplona|vela|dulce|cular|taquito|untar/ },
  zanahoria: { q: "zanahoria", si: /zanahoria/, no: /rallada|baby|zumo|crema|pure|ensalada|bote|cocida|congelada|mezcla|dip|pastel|tiras/, ud: 100 },
  tomate: { q: "tomate ensalada", si: /tomate/, no: /frito|triturado|salsa|ketchup|cherry|seco|zumo|lata|bote|rallado|concentrado|entero pelado|pelado|natural|untar|atun|crema|sopa|mermelada/, ud: 150 },
  morcillo: { q: "ternera para guisar", si: /(guisar|estofar|morcillo|ragout|jarrete).*|ternera.*(guis|estof)/, no: /caldo|pollo|cerdo|cordero|cocinad|plato|hueso|pavo/ },
  triturado: { q: "tomate triturado", si: /tomate.*triturado/, no: /ajo|cebolla|frito|albahaca/ },
  cherry: { q: "tomate cherry", si: /tomate.*(cherry|cereza)|cherry/, no: /seco|salsa|ensalada|mozzarella|queso|cola|licor/ },
  quesoBatido: { q: "queso fresco batido 0%", si: /queso.*batido/, no: /fresa|melocoton|frutas|vainilla|sabor|limon|chocolate/ },
  carrillera: { q: "carrillera de cerdo", si: /carrillera|carrillada|carrillo/, no: /salsa|cocinad|guisad|vino|plato|ternera|vacuno|anojo/ },
  filete: { q: "filetes de ternera", si: /(filete|bistec).*(ternera|vacuno|anojo|anoja)|(ternera|vacuno|anojo).*(filete|bistec)/, no: /empanad|pollo|cerdo|pavo|rellen|picada|ruso/ },
  cebolla: { q: "cebolla", si: /cebolla/, no: /frita|morada|polvo|caramelizada|crujiente|aros|roja|cebolleta|congelada|troceada|sopa|salsa|tortilla|patata|queso|picada|dulce|francesa|vinagre|encurtid|ajo/, ud: 180 },
  ajo: { q: "ajo cabezas", si: /\bajos?\b/, no: /polvo|aceite|salsa|pan|granulado|negro|pelado|tierno|picado|pate|perejil|mantequilla|queso|tomate|pimiento|patata|gamba|congelad|arana|chips|aceituna|alioli|frito/, ud: 50 },
  pimiento: { q: "pimiento verde", si: /pimiento/, no: /asado|piquillo|bote|lata|frasco|padron|congelado|relleno|tiras|molido|pimenton|salsa|paté|crema|tricolor cortado/, ud: 150 },
  lechuga: { q: "lechuga", si: /lechuga|cogollo/, no: /cortada|ensalada preparada|crema/, ud: 300 },
  brocoli: { q: "brocoli", si: /brocoli/, no: /congelad|crema|nugget|gratin/, ud: 400 },
  espinacas: { q: "espinacas congeladas", si: /espinaca/, no: /crema|pasta|garbanzo|canelon|tortilla|ravioli|queso|bote|pizza|empana|croqueta/ },
  calabacin: { q: "calabacin", si: /calabacin/, no: /crema|congelad|relleno|espiral|pisto|parrill|redondo/, ud: 320 },
  aceite: { q: "aceite de oliva virgen extra", si: /aceite.*oliva.*virgen extra/, no: /atun|sardina|spray|trufa|ajo|albahaca|guindilla|monodosis|caballa|anchoa|pan|aderezo/, den: 0.92 },
  bacalao: { q: "lomo de bacalao", si: /bacalao/, no: /ahumado|croqueta|bunuelo|rebozad|empanad|brandada|salsa|tortita|migas|carpaccio|pil|aceite|vizcaina|tomate|higado|ensalada|porcion.*queso/ },
  merluza: { q: "filetes de merluza congelados", si: /merluza/, no: /rebozad|empanad|romana|croqueta|varita|salsa|palito|surimi|rellen|cabeza/ },
  salmon: { q: "lomos de salmon", si: /salmon/, no: /ahumado|pate|salsa|lata|croqueta|hamburguesa|tartar|sushi|ensalada|marinado|surimi|mousse|crema|empanad|sashimi|gravlax|huevas|cabeza|ventresca|tortellini|espina/ },
  sardinas: { q: "sardinas en aceite de oliva", si: /sardin/, no: /fresca|congelad|ahumad|pate|picante|limon/ },
  patata: { q: "patata malla", si: /patata/, no: /frita|chips|congelad|tortilla|pure|gajo|bravas|deluxe|prefrita|ensaladilla|microondas|onduladas|paja|boniato|horno|copos|sabor|aperitivo|dulce|hash|rosti|cocida|corte|lisas|campera|jamon|churreria/ },
  arroz: { q: "arroz redondo", si: /arroz/, no: /leche|vinagre|tortita|bebida|harina|vasito|precocid|cocido|noodle|microondas|integral|salvaje|sushi|fideo|papel|galleta|brillante sabroz|paella prepar|plato|tres delicias|basmati|cereal|inflado/ },
  pasta: { q: "pasta macarron", si: /macarron|espagueti|spaghetti|helices|penne|pasta/, no: /integral|sin gluten|fresca|rellena|salsa|carbonara|bolonesa|queso|dientes|lenteja|garbanzo|gratin|tomate|ensalada|microondas|hojaldre|dulce|almendra|maiz|huevo|te |plato/ },
  harina: { q: "harina de fuerza", si: /harina.*fuerza|fuerza.*harina|harina.*(pan|pizza)/, no: /maiz|integral|rallado|repostera|bizcocho|avena|garbanzo/ },
  pan: { q: "pan integral", si: /pan.*integral|integral.*pan/, no: /rallado|tostado|molde.*hamburguesa|hamburguesa|pico|biscote|regan|palito|perrito|wasa|tostada|crujiente|sin gluten|pita|thins|mini/ },
  pollo: { q: "pechuga de pollo", si: /pechuga.*pollo|pollo.*pechuga/, no: /loncha|empanad|cocid|asad|braseada|pavo|adobad|rellen|marinad|nugget|fiambre|horno|plancha|tiras|perro|hamburguesa|salchicha|crujiente|ensalada|solomillo|sandwich|bocados|caldo|alita/ },
  muslo: { q: "contramuslo de pollo deshuesado", si: /(contra)?muslo.*pollo|pollo.*(contra)?muslo/, no: /asad|adobad|empanad|marinad|barbacoa|cocinad|pavo/ },
  atun: { q: "atun claro al natural", si: /atun.*natural/, no: /tomate|ensalada|escabeche|aceite|perro|gato/ },
  guisantes: { q: "guisantes congelados", si: /guisante/, no: /bote|tarro|lata|snack|jamon|crema|cocid|conserva|partidos/ },
  mozzarella: { q: "mozzarella rallada", si: /mozzarella/, no: /pizza (de|margarita|prosciutto)|palito|stick|finger|ensalada|empanad|bolas rellen|panini|piadina|tomate|light|perla|sandwich|tortellini|bocadillo|ravioli/ },
  pavo: { q: "filetes de pechuga de pavo", si: /pavo/, no: /loncha|fiambre|cocid|hamburguesa|salchicha|jamon|embut|asad|braseada|adobad|empanad|perro|chorizo|longaniza|albondiga|picada|bacon|salami|taco/ },
  ternera: { q: "carne picada ternera", si: /picad.*(vacuno|ternera|anojo)|(vacuno|ternera|anojo).*picad/, no: /cerdo|mixta|pollo|hamburguesa|albondiga|salsa|bolonesa|congelad/ },
  huevo: { q: "huevos", si: /huevo/, no: /chocolate|codorniz|cocido|liquido|clara|hilado|sorpresa|kinder|fideo|pasta|mayonesa|tortilla|ensalad|flan|salsa|relleno|frito|batido|plato/, ud: 55 },
  queso: { q: "queso tierno", si: /queso.*tierno|tierno.*queso/, no: /rallado|semi|light|untar|batido|curado/ },
  yogur: { q: "yogur griego natural", si: /yogur.*(griego)|griego/, no: /azucar|fresa|limon|stracciatella|miel|vainilla|coco|mango|frutas|0%|light|liquido|beber|helado|edulcor|chocolate|queso|proteina|caramelo|fruta|ensalada|salsa|lima|cereza|nueces|higo|melocoton|ligero/ },
  jamon: { q: "jamon serrano lonchas", si: /jamon.*(serrano|curado|reserva|bodega)/, no: /cocido|york|croqueta|taco|taquito|pieza|entero|iberico|deshuesado|hueso|sabor|pizza|patata|melon|virutas/ },
  coco: { q: "leche de coco para cocinar", si: /leche de coco|coco.*cocinar/, no: /gel|champu|yogur|bebida|corporal/ },
};
// Lo que apuntas tú y los suplementos se buscan por su nombre; todas las palabras de peso tienen que salir en el producto.
const VACIAS = new Set("de del la las el los un una unos unas para con sin en al y o a bote lata paquete bolsa caja kilo kilos litro litros botes latas paquetes".split(" "));
const raiz = (p) => p.replace(/(es|s)$/, "");
export const reglaDe = (x) => BUSCA[x.clave.startsWith("a:") ? x.id : ""] || (() => {
  const p = llano(x.n).replace(/\([^)]*\)|[^a-z0-9ñ% ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !VACIAS.has(w) && !/^\d+(g|kg|l|ml|uds?)?$/.test(w));
  return { q: p.join(" ") || llano(x.n), todas: p.map(raiz), no: SIEMPRE_NO };
})();
export const busquedas = (l) => l.map((x) => ({ k: x.clave, q: reglaDe(x).q.slice(0, 60) }));

export function vale(x, p) {
  const r = reglaDe(x), n = llano(p.n);
  if (!(p.precio > 0) || (r.no && r.no.test(n)) || SIEMPRE_NO.test(n)) return false;
  return r.si ? r.si.test(n) : r.todas.length > 0 && r.todas.every((w) => n.includes(w));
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
// Ordena los que valen: lo que cuesta cubrir lo que falta, dando algo de ventaja a lo que la tienda pone primero.
export function ordena(x, ps) {
  return ps.filter((p) => vale(x, p)).map((p, i) => { const n = cuantos(x, p); return { p, n, e: coste(p, n), nota: coste(p, n) * (1 + i * 0.03) * (x.falta && !gramos(x, p) ? 1.5 : 1) }; }).sort((a, b) => a.nota - b.nota);
}
// Tu elección manda siempre: se guarda por tienda y alimento.
export const claveEleccion = (t, x) => `super/${t}/${x.mano ? llano(x.n).replace(/[^a-z0-9]+/g, "-").slice(0, 60) : x.clave.slice(2)}`;
export function cesta(R, t, l, res, toques = {}) {
  const T = TIENDAS[t], lineas = [], faltan = [];
  for (const x of l) {
    const ps = res[x.clave] || [], ops = ordena(x, ps), mia = val(R, claveEleccion(t, x));
    const fijo = mia && ps.find((p) => p.id === mia.id), q = toques[x.clave];
    const o = fijo ? { p: fijo, n: cuantos(x, fijo) } : ops[0];
    if (!o) { faltan.push(x); continue; }
    const n = q ?? o.n;
    lineas.push({ x, p: o.p, n, e: coste(o.p, n), fijo: !!fijo, ops: ops.map((y) => y.p) });
  }
  const van = lineas.filter((y) => y.n > 0), productos = red(van.reduce((a, y) => a + y.e, 0));
  const envio = T.gratis && productos >= T.gratis ? 0 : T.envio;
  return { t, lineas, faltan, productos, envio, total: red(productos + envio), corto: T.minimo ? Math.max(0, red(T.minimo - productos)) : 0, peso: van.some((y) => y.p.peso) };
}

// ── De lo que contesta cada tienda a una forma común ────────────────────────
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? n : 0; };
const medida = (cant, u) => { const k = llano(u); return k === "kg" ? { g: cant * 1000 } : k === "g" ? { g: cant } : k === "l" ? { g: cant * 1000, ml: true } : k === "ml" ? { g: cant, ml: true } : k === "cl" ? { g: cant * 10, ml: true } : k === "docena" ? { ud: cant * 12 } : /^(ud|uds|unidad)/.test(k) ? { ud: cant } : {}; };
export function deMercadona(h) {
  const i = h?.price_instructions;
  if (!h?.id || !h.display_name || !i) return null;
  const u = { id: String(h.id), n: h.display_name, env: h.packaging || "", img: h.thumbnail || "", url: h.share_url || `https://tienda.mercadona.es/product/${h.id}` };
  if (i.selling_method === 1) { // a granel: el carrito cuenta en kilos y el «precio por unidad» no sirve
    const m = medida(1, i.size_format);
    return { ...u, precio: num(i.bulk_price), ...m, paso: num(i.increment_bunch_amount) || 0.1, min: num(i.min_bunch_amount) || 0.1, peso: true };
  }
  const m = medida(num(i.unit_size), i.size_format);
  if (!m.g && !m.ud && num(i.total_units)) m.ud = num(i.total_units);
  return { ...u, precio: num(i.unit_price), ...(m.g || m.ud ? m : {}), ...(i.approx_size ? { peso: true } : {}) };
}
export function deCarrefour(d) {
  if (!d?.product_id || !d.display_name) return null;
  const f = num(d.unit_conversion_factor), m = f > 0.002 ? medida(f, d.measure_unit) : {}, u = d.urls?.food;
  return { id: String(d.product_id), n: d.display_name, env: d.recipient || "", img: typeof d.image_path === "string" ? d.image_path : d.image_path?.food || "", url: u?.startsWith("/") ? "https://www.carrefour.es" + u : "https://www.carrefour.es/supermercado", precio: num(d.active_price), ...(m.g || m.ud ? m : {}), ...(f > 0 && f <= 0.002 ? { peso: true } : {}) };
}

// ── El paso a la tienda ─────────────────────────────────────────────────────
// La lista viaja en la dirección: solo números de producto y cantidades. El ayudante (public/hoy-carrito.user.js) la lee y la borra.
export const pase = (c) => c.lineas.filter((y) => y.n > 0).map((y) => `${y.p.id}*${y.n}`).join("_");
export const enlace = (c) => `https://tienda.mercadona.es/?hoy=${encodeURIComponent(pase(c))}`;
export const conFirefox = (u) => `intent://${u.replace(/^https:\/\//, "")}#Intent;scheme=https;package=org.mozilla.firefox;S.browser_fallback_url=${encodeURIComponent("https://play.google.com/store/apps/details?id=org.mozilla.firefox")};end`;

// ── El pedido hecho ─────────────────────────────────────────────────────────
export const pedidoDe = (c, fecha) => ({ "super/pedido": { t: c.t, fecha, total: c.total, l: c.lineas.filter((y) => y.n > 0).map((y) => ({ k: y.x.clave, n: y.x.n, g: Math.round((gramos(y.x, y.p) || 0) * y.n) })) } });
