// Productos por su código de barras, y lo que se apunta de ellos. Sin red ni pantalla: lo usan la app y el servidor.
export const MACROS = ["kcal", "p", "c", "g"];
const digito = (s) => (10 - [...s].reverse().reduce((a, d, i) => a + d * (i % 2 ? 1 : 3), 0) % 10) % 10;
// EAN-13, EAN-8 o UPC-A con su dígito de control bien. UPC-A es un EAN-13 con un cero delante, y así se guarda.
export function codigo(x) {
  const s = String(x ?? "").replace(/[\s-]/g, "");
  return /^(\d{8}|\d{12,13})$/.test(s) && digito(s.slice(0, -1)) === +s.at(-1) ? s.length === 12 ? "0" + s : s : null;
}

// Un número escrito a mano: "12,5" vale, "1.200" son mil doscientos, y vacío o raro es null, nunca cero.
export const numero = (x) => { const t = String(x ?? "").trim(), s = /^[1-9]\d{0,2}\.\d{3}$/.test(t) ? t.replace(".", "") : t.replace(",", "."); return /^(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null; };
const r1 = (x) => Math.round(x * 10) / 10;
export const redondea = (k, x) => (k === "kcal" ? Math.round(x) : r1(x));
export const faltan = (m) => MACROS.filter((k) => !Number.isFinite(m[k]));
// Las calorías tienen que salir más o menos de los macros. El margen cubre la fibra y los redondeos; el alcohol y los edulcorantes no, y por eso se pregunta en vez de corregir.
export function cuadra(m) {
  if (faltan(m).length) return true;
  const s = m.p * 4 + m.c * 4 + m.g * 9 + (m.fib || 0) * 2;
  return Math.abs(s - m.kcal) <= Math.max(20, 0.25 * Math.max(s, m.kcal));
}
export const posible = (m) => (m.kcal ?? 0) <= 950 && ["p", "c", "g", "fib"].every((k) => (m[k] ?? 0) <= 100) && (m.p || 0) + (m.c || 0) + (m.g || 0) <= 105;
export const deCantidad = (p, gr) => Object.fromEntries([...MACROS, "fib"].filter((k) => Number.isFinite(p[k])).map((k) => [k, redondea(k, p[k] * gr / 100)]));
export const nombreProducto = (p) => (p.marca && !p.n.toLowerCase().includes(p.marca.toLowerCase()) ? `${p.n} (${p.marca})` : p.n);

// Lo que llega de fuera lo ha escrito cualquiera: textos cortos y sin caracteres raros, y números dentro de lo posible.
const texto = (x, max) => (typeof x === "string" ? x.replace(/[\p{C}<>]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max).trim() : "");
const dato = (x, max) => { const n = typeof x === "number" ? x : typeof x === "string" && x.trim() ? +x.replace(",", ".") : NaN; return Number.isFinite(n) && n >= 0 && n <= max ? r1(n) : null; };
// Respuesta de Open Food Facts → { n, marca, kcal, p, c, g, fib, racion, ml }, solo con lo que se sabe. null si no está.
export function deOFF(d, ean) {
  const p = d?.product, u = p?.nutriments;
  if (d?.status !== 1 || !p || typeof p !== "object") return null;
  const cod = String(p.code ?? d.code ?? "").replace(/^0+/, "");
  if (cod && cod !== ean.replace(/^0+/, "")) return null;
  const N = u && typeof u === "object" ? u : {}, kj = dato(N["energy-kj_100g"], 4000) ?? dato(N.energy_100g, 4000);
  const m = { kcal: dato(N["energy-kcal_100g"], 950) ?? (kj === null ? null : dato(kj / 4.184, 950)), p: dato(N.proteins_100g, 100), c: dato(N.carbohydrates_100g, 100), g: dato(N.fat_100g, 100), fib: dato(N.fiber_100g, 100) };
  const r = dato(p.serving_quantity, 2000) || dato(texto(p.serving_size, 80).match(/(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/i)?.[1], 2000);
  const un = [p.serving_quantity_unit, p.product_quantity_unit].find((x) => x === "g" || x === "ml"), ml = un ? un === "ml" : /\d\s*(ml|cl|l)\b/i.test(`${texto(p.serving_size, 80)} ${texto(p.quantity, 80)}`);
  const marca = texto(typeof p.brands === "string" ? p.brands.split(",")[0] : "", 40);
  return { n: [p.product_name_es, p.product_name, p.generic_name_es, p.generic_name].map((x) => texto(x, 80)).find(Boolean) || "", ...(marca ? { marca } : {}), ...Object.fromEntries(Object.entries(m).filter(([, x]) => x !== null)), ...(r ? { racion: r } : {}), ...(ml ? { ml: true } : {}) };
}
