// Valores por 100 g en crudo (kcal, proteína, carbohidrato, grasa, fibra).
// Son valores medios de tablas de composición (USDA / BEDCA) redondeados: la
// etiqueta de tu marca manda. `test/motor.test.js` comprueba que las kcal
// cuadran con los macros.
//   pasillo: zona del súper · env: envase que se compra · u: unidad natural
const a = (n, kcal, p, c, g, fib, pasillo, env, precio, color, extra = {}) =>
  ({ n, kcal, p, c, g, fib, pasillo, env: { g: env[0], n: env[1] }, precio, color, ...extra });

export const PASILLOS = ["Fruta y verdura", "Carne y pescado", "Lácteos y huevos", "Despensa", "Congelados", "Suplementos", "Otros"];

export const ALIMENTOS = {
  avena: a("Avena", 379, 13.2, 67.7, 6.5, 10, "Despensa", [1000, "1 kg"], 1.6, "#d9b27c", { al: ["gluten"] }),
  leche: a("Leche entera", 62, 3.2, 4.8, 3.3, 0, "Lácteos y huevos", [1000, "1 L"], 1, "#f4efe4", { al: ["lactosa"], ml: true }),
  whey: a("Proteína de suero de chocolate", 400, 80, 8, 6, 0, "Suplementos", [1000, "1 kg"], 25, "#e9d3b0", { al: ["lactosa"] }),
  frutosRojos: a("Frutos rojos", 50, 0.8, 11, 0.4, 3, "Congelados", [400, "bolsa 400 g"], 2.6, "#a92e5c"),
  platano: a("Plátano", 89, 1.1, 22.8, 0.3, 2.6, "Fruta y verdura", [720, "6 uds"], 1.6, "#f2cd4a", { u: ["plátano", "plátanos", 120] }),
  manzana: a("Manzana", 52, 0.3, 13.8, 0.2, 2.4, "Fruta y verdura", [1080, "6 uds"], 2.2, "#d9483b", { u: ["manzana", "manzanas", 180] }),
  naranja: a("Naranja", 47, 0.9, 11.8, 0.1, 2.4, "Fruta y verdura", [1200, "6 uds"], 2, "#f0912c", { u: ["naranja", "naranjas", 200] }),
  almendras: a("Almendras", 579, 21.2, 21.6, 49.9, 12.5, "Despensa", [200, "200 g"], 3.2, "#b9794a", { al: ["frutos secos"] }),
  nueces: a("Nueces", 654, 15.2, 13.7, 65.2, 6.7, "Despensa", [200, "200 g"], 3, "#a06a42", { al: ["frutos secos"] }),
  miel: a("Miel", 304, 0.3, 82.4, 0, 0, "Despensa", [500, "500 g"], 4, "#e8a21e"),
  curry: a("Curry en polvo", 325, 14.3, 55.8, 14, 53, "Despensa", [40, "bote 40 g"], 1.2, "#d9a01f"),
  cacao: a("Cacao puro en polvo", 295, 20, 14, 11, 30, "Despensa", [250, "250 g"], 4, "#6b4226"),
  lentejas: a("Lentejas secas", 352, 24.6, 63.4, 1.1, 10.7, "Despensa", [1000, "1 kg"], 2, "#8a5a34"),
  alubias: a("Alubias secas", 333, 23.4, 60.3, 0.9, 15.2, "Despensa", [1000, "1 kg"], 2.6, "#e6d3b1"),
  garbanzos: a("Garbanzos cocidos", 120, 6.5, 17, 2.3, 5.5, "Despensa", [400, "bote 400 g"], 0.9, "#e2b667"),
  chorizo: a("Chorizo", 455, 24, 2, 39, 0, "Carne y pescado", [250, "250 g"], 2.8, "#b5321f"),
  zanahoria: a("Zanahoria", 41, 0.9, 9.6, 0.2, 2.8, "Fruta y verdura", [1000, "1 kg"], 1.1, "#ef8230"),
  tomate: a("Tomate", 18, 0.9, 3.9, 0.2, 1.2, "Fruta y verdura", [1000, "1 kg"], 2, "#e2412f"),
  tomateFrito: a("Tomate frito casero", 64, 1.6, 7.3, 3.2, 1.5, "Despensa", [400, "400 g"], 1.2, "#cf3423", { casero: true }),
  cremaVerduras: a("Crema de verduras casera", 50, 1.2, 7.2, 2.1, 1.4, "Despensa", [400, "400 g"], 1, "#b9c46a", { casero: true }),
  morcillo: a("Ternera para guisar", 131, 21, 0, 5, 0, "Carne y pescado", [500, "500 g"], 7, "#96382c"),
  triturado: a("Tomate triturado", 24, 1.2, 4.3, 0.2, 1, "Despensa", [800, "bote 800 g"], 1.1, "#dd4a35"),
  cherry: a("Tomate cherry", 20, 0.9, 3.9, 0.2, 1.2, "Fruta y verdura", [500, "500 g"], 2, "#ee4b34"),
  quesoBatido: a("Queso fresco batido 0%", 46, 8, 3.5, 0, 0, "Lácteos y huevos", [500, "500 g"], 1.4, "#fbf8f1", { al: ["lactosa"] }),
  carrillera: a("Carrillera de cerdo", 125, 20, 0, 5, 0, "Carne y pescado", [800, "800 g"], 9, "#8e3b30"),
  filete: a("Filetes de ternera", 131, 21.5, 0, 5, 0, "Carne y pescado", [300, "300 g"], 5, "#a34436"),
  cebolla: a("Cebolla", 40, 1.1, 9.3, 0.1, 1.7, "Fruta y verdura", [1000, "1 kg"], 1.4, "#e9dcc3"),
  ajo: a("Ajo", 149, 6.4, 33, 0.5, 2.1, "Fruta y verdura", [150, "3 cabezas"], 1, "#f2ead7"),
  pimiento: a("Pimiento", 31, 1, 6, 0.3, 2.1, "Fruta y verdura", [500, "500 g"], 1.4, "#d23a2c"),
  lechuga: a("Lechuga", 15, 1.4, 2.9, 0.2, 1.3, "Fruta y verdura", [300, "1 ud"], 1.1, "#86b84c"),
  brocoli: a("Brócoli", 34, 2.8, 6.6, 0.4, 2.6, "Fruta y verdura", [500, "1 ud"], 1.5, "#4d8f3c"),
  espinacas: a("Espinacas", 23, 2.9, 3.6, 0.4, 2.2, "Congelados", [450, "450 g"], 1.3, "#3d7a3a"),
  calabacin: a("Calabacín", 17, 1.2, 3.1, 0.3, 1, "Fruta y verdura", [700, "2 uds"], 1.4, "#7aa84f"),
  aceite: a("Aceite de oliva", 884, 0, 0, 100, 0, "Despensa", [920, "1 L"], 6, "#d6b93a"),
  bacalao: a("Bacalao", 82, 17.8, 0, 0.7, 0, "Carne y pescado", [400, "400 g"], 6, "#f0ece6", { al: ["pescado"] }),
  merluza: a("Merluza", 78, 16.5, 0, 1.3, 0, "Congelados", [400, "400 g"], 4.5, "#eee6dd", { al: ["pescado"] }),
  salmon: a("Salmón", 208, 20.4, 0, 13.4, 0, "Carne y pescado", [360, "2 lomos"], 6.5, "#f58a63", { al: ["pescado"] }),
  sardinas: a("Sardinas en lata", 208, 24.6, 0, 11.5, 0, "Despensa", [180, "2 latas"], 2.4, "#8fa3b0", { al: ["pescado"] }),
  patata: a("Patata", 77, 2, 17.5, 0.1, 2.1, "Fruta y verdura", [3000, "3 kg"], 3.2, "#e8c66a"),
  arroz: a("Arroz", 360, 6.8, 79, 0.6, 1.3, "Despensa", [1000, "1 kg"], 1.3, "#f6f1e6"),
  pasta: a("Pasta", 371, 13, 74.7, 1.5, 3.2, "Despensa", [500, "500 g"], 0.9, "#efc868", { al: ["gluten"] }),
  harina: a("Harina de fuerza", 361, 12, 72.5, 1.7, 2.4, "Despensa", [1000, "1 kg"], 1.1, "#eadbbd", { al: ["gluten"] }),
  pan: a("Pan integral", 247, 12.5, 41, 3.4, 7, "Despensa", [500, "1 barra"], 1.5, "#b98049", { al: ["gluten"] }),
  pollo: a("Pechuga de pollo", 120, 22.5, 0, 2.6, 0, "Carne y pescado", [1000, "1 kg"], 7, "#f0c49a"),
  muslo: a("Contramuslo de pollo", 121, 19.7, 0, 4.1, 0, "Carne y pescado", [600, "600 g"], 4.5, "#e3ab7c"),
  atun: a("Atún al natural", 116, 25.5, 0, 0.8, 0, "Despensa", [168, "3 latas"], 3, "#d8a48f", { al: ["pescado"] }),
  guisantes: a("Guisantes", 81, 5.4, 14.5, 0.4, 5.7, "Congelados", [450, "450 g"], 1.4, "#6fae45"),
  mozzarella: a("Mozzarella", 280, 22, 2.2, 21, 0, "Lácteos y huevos", [200, "200 g"], 2, "#faf4e4", { al: ["lactosa"] }),
  fruta: a("Fruta del tiempo", 55, 0.6, 13.5, 0.2, 2.3, "Fruta y verdura", [1000, "1 kg"], 2.2, "#f0a63c"),
  pavo: a("Filetes de pavo", 111, 23.7, 0.1, 1.5, 0, "Carne y pescado", [600, "600 g"], 5, "#eab994"),
  ternera: a("Ternera picada", 172, 20, 0, 10, 0, "Carne y pescado", [400, "400 g"], 4.8, "#9d3a2a"),
  huevo: a("Huevos", 143, 12.6, 0.7, 9.5, 0, "Lácteos y huevos", [660, "docena"], 2.6, "#f7c948", { al: ["huevo"], u: ["huevo", "huevos", 55] }),
  queso: a("Queso tierno", 282, 22, 2.2, 20.5, 0, "Lácteos y huevos", [200, "200 g"], 2.2, "#f6dd8b", { al: ["lactosa"] }),
  yogur: a("Yogur griego", 120, 4, 4.5, 9.5, 0, "Lácteos y huevos", [500, "4 uds"], 1.7, "#f7f3ec", { al: ["lactosa"] }),
  jamon: a("Jamón serrano", 241, 31, 0, 13, 0, "Carne y pescado", [100, "100 g"], 2.2, "#b8402f"),
  coco: a("Leche de coco", 189, 1.8, 2.7, 19, 0, "Despensa", [400, "lata 400 ml"], 1.7, "#f3eee6", { ml: true }),
};

export const ALERGENOS = ["gluten", "lactosa", "huevo", "pescado", "frutos secos"];

// Lo que sale de tus etiquetas (alimento/ID en la casa): corrige un alimento de la tabla o añade uno nuevo.
const DE_SERIE = { ...ALIMENTOS };
export function ponAlimento(id, v) {
  if (v) ALIMENTOS[id] = { fib: 0, pasillo: "Otros", env: { g: 500, n: "1 envase" }, precio: 0, color: "#cfd6dd", ...DE_SERIE[id], ...v };
  else if (DE_SERIE[id]) ALIMENTOS[id] = DE_SERIE[id];
}
