// Traer datos de otra app: MyFitnessPal, Strong, Hevy, la Salud de Apple y cualquier tabla con fechas y pesos.
// Aquí no se guarda nada: se lee el archivo (que puede traer cualquier cosa) y se dice qué habría que escribir.
// Lo que ya hay en Hoy manda siempre, y el mismo archivo da siempre las mismas claves: traerlo dos veces no añade nada.
import { lista, suya, val } from "./registros.js";
import { ejercicio } from "./motor.js";
import { deIso, iso, masDias, MESES } from "./fecha.js";

const LB = 0.45359237, MB = 1e6;
// La casa entera tiene que caber en el móvil (5 MB), en una respuesta del servidor (4,5 MB) y en sus 30.000 claves; un lote de 300 cambios, en los 3 MB que acepta.
export const TOPE = { texto: 25 * MB, filas: 200000, casa: 2.5 * MB, claves: 15000, sesion: 9000 };
export const APPS = { mfp: "MyFitnessPal", strong: "Strong", hevy: "Hevy", apple: "Salud de Apple", pesos: "una lista de pesos" };
const falla = (codigo) => { throw Object.assign(new Error(codigo), { codigo }); };

// ── La tabla ────────────────────────────────────────────────────────────────
// Comillas, saltos de línea dentro de ellas, BOM y separador , ; o tabulador. Una comilla que no se cierra no se traga el resto.
export function csv(texto) {
  const t = texto.replace(/^\ufeff/, ""), cab = t.slice(0, 4000).replace(/"[^"]*"/g, "").split(/[\r\n]+/).find((l) => /[,;\t]/.test(l)) || ""; // manda la primera línea: debajo, 1,5 lleva una coma que no separa
  const sep = [",", ";", "\t"].map((c) => [c, cab.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const filas = []; let fila = [], i = 0, comillas = true;
  const cierra = () => { if (fila.some((x) => x.trim())) filas.push(fila); if (filas.length > TOPE.filas) falla("grande"); fila = []; };
  while (i < t.length) {
    let x = "";
    if (comillas && t[i] === '"') {
      let j = i + 1;
      for (;;) { const k = t.indexOf('"', j); if (k < 0) { j = -1; break; } x += t.slice(j, k); if (t[k + 1] !== '"') { j = k + 1; break; } x += '"'; j = k + 2; }
      if (j < 0) { comillas = false; continue; }
      i = j;
    }
    let j = i; while (j < t.length && t[j] !== sep && t[j] !== "\n" && t[j] !== "\r") j++;
    fila.push(x + t.slice(i, j)); i = j;
    if (t[i] === sep) { i++; if (i >= t.length) fila.push(""); continue; }
    if (t[i] === "\r" && t[i + 1] === "\n") i++;
    i++; cierra();
  }
  if (fila.length) cierra();
  return filas;
}
// "1.234,5", "1,234.5", "82,3 kg". `miles`: en unas calorías, "1,234" son mil y pico.
export function num(s, miles) {
  let x = String(s ?? "").trim().replace(/[\s\u00a0]/g, "").replace(/(kgs?|lbs?|kcal|g)$/i, "");
  if (miles && /^[1-9]\d?[.,]\d{3}$/.test(x)) x = x.replace(/[.,]/, "");
  const c = x.lastIndexOf(","), p = x.lastIndexOf(".");
  if (c >= 0 && p >= 0) x = c > p ? x.replace(/\./g, "").replace(",", ".") : x.replace(/,/g, ""); else x = x.replace(",", ".");
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(x) ? +x : NaN;
}
const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const UNIDAD = { kg: "kg", kgs: "kg", kilos: "kg", kilogramos: "kg", kilograms: "kg", lb: "lb", lbs: "lb", libras: "lb", pounds: "lb", sec: "s", seconds: "s", segundos: "s", min: "min", g: "g" };
function titulo(h) { // "Weight (kg)", "weight_kg" y "Peso(kg)" son la misma columna
  const x = llano(h).replace(/[#"]/g, "").replace(/_/g, " ").trim().replace(/^.*\.(?=\w)/, ""), m = x.match(/^(.+?)\s*[([]\s*([a-z]+)\s*[)\]]$/) || x.match(/^(.+) (kgs?|lbs?|seconds)$/);
  return m && UNIDAD[m[2]] ? { n: m[1].trim(), u: UNIDAD[m[2]] } : { n: x };
}

// ── Las fechas ──────────────────────────────────────────────────────────────
const MES = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 }, p2 = (n) => String(n).padStart(2, "0");
const BARRAS = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/;
// → { f: "2025-01-15", h: "07:30" }. `mes`: en 01/02/2025, el mes va primero.
export function fecha(s, mes) {
  const t = llano(s ?? "").trim(); let y, m, d, x;
  if (/^1\d{9}(\d{3})?$/.test(t)) { const q = new Date(+t * (t.length === 10 ? 1000 : 1)); return { f: iso(q), h: `${p2(q.getHours())}:${p2(q.getMinutes())}` }; }
  if ((x = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/))) {
    [, y, m, d] = x.map(Number);
    const u = t.match(/[t ](\d{1,2}):(\d\d)(?::\d\d(?:\.\d+)?)? ?(?:z|[+-]00:?00)$/); // viene en hora universal: al día de aquí
    if (u) { const q = new Date(Date.UTC(y, m - 1, d, +u[1], +u[2])); return Number.isNaN(+q) || q.getUTCDate() !== d ? null : { f: iso(q), h: `${p2(q.getHours())}:${p2(q.getMinutes())}` }; }
  } else if ((x = t.match(/^(?:[a-z]+\.?,? )?(\d{1,2})[ -](?:de )?([a-z]{3})[a-z]*\.?,?[ -](?:de )?(\d{4})/))) { d = +x[1]; m = MES[x[2]]; y = +x[3]; }
  else if ((x = t.match(/^(?:[a-z]+\.?, )?([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/))) { m = MES[x[1]]; d = +x[2]; y = +x[3]; }
  else if ((x = t.match(BARRAS))) { [d, m] = mes ? [+x[2], +x[1]] : [+x[1], +x[2]]; y = +x[3] < 100 ? 2000 + +x[3] : +x[3]; }
  if (!m || y < 1990 || y > 2100) return null;
  const q = new Date(y, m - 1, d, 12); if (q.getMonth() !== m - 1 || q.getDate() !== d) return null;
  const h = t.slice(x[0].length).match(/(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap])?/);
  return { f: iso(q), h: h ? `${p2(h[3] ? (+h[1] % 12) + (h[3] === "p" ? 12 : 0) : +h[1] % 24)}:${h[2]}` : "" };
}
// 03/04/2025 no dice si es marzo o abril: se mira en todo el archivo. Si nada lo aclara, como en España (o como escribe esa app).
function mesPrimero(l, hoy, duda) {
  const X = l.map((s) => String(s ?? "").trim().match(BARRAS)).filter(Boolean);
  if (X.some((x) => +x[1] > 12)) return false;
  if (X.some((x) => +x[2] > 12)) return true;
  const futuras = (mes) => X.filter((x) => (fecha(x[0], mes)?.f || "") > hoy).length, a = futuras(false), b = futuras(true);
  return a === b ? duda : b < a;
}

// ── Los ejercicios ──────────────────────────────────────────────────────────
// Solo los que son el mismo y se pesan igual que aquí (por mano, con la barra…). El resto conserva su nombre: confundirlos estropearía tus marcas.
const clave = (n) => llano(n).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((x) => !["de", "con", "en", "the", "a", "la", "el"].includes(x)).map((x) => (x.length > 3 ? x.replace(/s$/, "") : x)).sort().join(" ");
const IGUAL = new Map(Object.entries({
  Dominadas: "Pull Up|Pull Up (Weighted)|Pull Up (Bodyweight)|Weighted Pull Up|Dominada|Dominada (con peso)|Dominada (lastrada)",
  "Remo mancuerna": "Dumbbell Row|One Arm Dumbbell Row|Bent Over One Arm Row (Dumbbell)|Remo a una mano con mancuerna",
  "Press mancuernas": "Bench Press (Dumbbell)|Press de banca (mancuerna)|Press banca mancuernas",
  "Aperturas mancuerna": "Chest Fly (Dumbbell)|Dumbbell Fly|Apertura de pecho (mancuerna)",
  "Press militar": "Shoulder Press (Dumbbell)|Overhead Press (Dumbbell)|Press de hombros (mancuerna)|Press militar (mancuerna)",
  "Elevaciones laterales": "Lateral Raise (Dumbbell)|Elevación lateral (mancuerna)",
  "Sentadilla mancuernas": "Squat (Dumbbell)|Sentadilla (mancuerna)",
  "Sentadilla búlgara": "Bulgarian Split Squat|Bulgarian Split Squat (Dumbbell)|Sentadilla búlgara (mancuerna)",
  Zancadas: "Lunge (Dumbbell)|Zancada (mancuerna)",
  "Peso muerto rumano": "Romanian Deadlift (Barbell)|Peso muerto rumano (barra)",
  "Hip Thrust": "Hip Thrust (Barbell)|Hip Thrust (barra)",
  Plancha: "Plank", "Dead Bug": "Dead Bug (Bodyweight)",
  "Curl mancuernas": "Bicep Curl (Dumbbell)|Curl de bíceps (mancuerna)",
  "Press francés": "Skullcrusher (Dumbbell)|Press francés (mancuerna)",
  "Press banca": "Bench Press (Barbell)|Press de banca (barra)",
  "Press inclinado mancuernas": "Incline Bench Press (Dumbbell)|Press de banca inclinado (mancuerna)",
  "Pullover mancuerna": "Pullover (Dumbbell)|Pullover (mancuerna)",
  "Remo con barra": "Bent Over Row (Barbell)|Remo inclinado (barra)",
  "Sentadilla copa": "Goblet Squat|Goblet Squat (Dumbbell)|Goblet Squat (Kettlebell)|Sentadilla goblet|Sentadilla goblet (mancuerna)",
}).flatMap(([n, l]) => [n, ...l.split("|")].map((x) => [clave(x), n])));
const limpio = (s, max = 60) => { const x = String(s ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim(); return x in {} ? x + "." : x; };
export const nombreAqui = (n) => IGUAL.get(clave(n)) || limpio(n);

// ── Cada app ────────────────────────────────────────────────────────────────
// Lo leído, sea de donde sea. malas: filas que no se entienden; sinReps: series de correr o de tiempo; duda: no dice si va en kilos o en libras.
const vacia = (de) => ({ de: [de], pesos: new Map(), comidas: new Map(), sesiones: new Map(), malas: 0, sinReps: 0, duda: false });
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
function pesaje(L, q, kg) { // si hay varios el mismo día, el primero: recién levantado
  if (!q || !(kg >= 25 && kg <= 350)) return void L.malas++;
  const ya = L.pesos.get(q.f); if (!ya || q.h < ya.h) L.pesos.set(q.f, { kg: r1(kg), h: q.h });
}
const SITIO = { breakfast: "Desayuno", desayuno: "Desayuno", lunch: "Comida", almuerzo: "Comida", comida: "Comida", dinner: "Cena", cena: "Cena" };
const COL = {
  fecha: ["date", "fecha", "start time", "datetime", "date time", "fecha y hora", "time of measurement", "measurement date", "timestamp", "time", "day", "dia", "hora de inicio"],
  peso: ["weight", "peso", "body weight", "bodyweight", "peso corporal", "average weight", "peso medio"],
  kcal: ["calories", "calorias", "energy", "energia"], prot: ["protein", "proteins", "proteina", "proteinas"], grasa: ["fat", "fats", "grasa", "grasas"],
  carb: ["carbohydrates", "carbs", "carbohidratos", "hidratos", "hidratos de carbono"], fibra: ["fiber", "fibre", "fibra"], sitio: ["meal", "comida"],
  ejs: ["exercise name", "nombre del ejercicio", "ejercicio"], orden: ["set order", "orden de la serie", "orden de serie"], nombre: ["workout name", "nombre del entrenamiento", "nombre del entreno"],
  dura: ["duration", "duracion", "workout duration"], reps: ["reps", "repeticiones"], nota: ["notes", "notas"], segs: ["seconds", "segundos", "duration seconds"], rpe: ["rpe"], unidad: ["weight unit", "unidad de peso"],
};
const TIPOS = { d: "baja", dropset: "baja", "drop set": "baja", w: "aprox", warmup: "aprox", "warm up": "aprox", f: "tope", failure: "tope" };
function dura(s, u) { // "1h 5m", "45m", "3900" o "3900s" → minutos
  const t = llano(s ?? "").trim(), m = t.match(/^(?:(\d+) ?h[a-z]*)? ?(?:(\d+) ?m[a-z]*)? ?(?:(\d+) ?s[a-z]*)?$/);
  const x = /^\d+$/.test(t) ? (u === "min" ? +t : t / 60) : m && t ? (+m[1] || 0) * 60 + (+m[2] || 0) + (+m[3] || 0) / 60 : 0;
  return x > 0 && x <= 720 ? Math.max(1, Math.round(x)) : 0;
}
function serie(L, k, S, nom, d) {
  const n = nombreAqui(nom), kg = Number.isNaN(d.kg) ? 0 : d.kg, reps = d.reps > 0 ? d.reps : n === "Plancha" && d.segs > 0 ? d.segs : 0;
  if (kg < 0 || kg > 1000 || reps > 2000) return void L.malas++;
  if (reps < 0.5) return void L.sinReps++;
  const s = L.sesiones.get(k) || { ...S, ejercicios: new Map(), notas: new Map() }, e = s.ejercicios.get(n) || [];
  if (d.nota && !s.notas.has(n)) s.notas.set(n, d.nota);
  e.push({ kg: r2(kg), reps: Math.round(reps), t: d.t || "normal", ...(d.rpe >= 6 && d.rpe <= 10 ? { rir: Math.round(10 - d.rpe) } : {}) });
  s.ejercicios.set(n, e); L.sesiones.set(k, s);
}
// Un texto → lo leído. `libras`: lo que dice la persona cuando el archivo no lo aclara.
export function lee(texto, { libras, hoy = iso(new Date()) } = {}) {
  if (/^\s*[{[]/.test(texto.slice(0, 200).replace(/^\ufeff/, ""))) falla("copia");
  const filas = csv(texto); let cab, i = -1, app, c;
  // Algunas ponen un par de líneas suyas antes de los títulos.
  while (!app && ++i < Math.min(12, filas.length)) {
    cab = filas[i].map(titulo); const de = (l) => { for (const n of l) { const k = cab.findIndex((x) => x.n === n); if (k >= 0) return k; } return -1; };
    c = Object.fromEntries(Object.entries(COL).map(([k, l]) => [k, de(l)]));
    if (de(["exercise title"]) >= 0 && c.fecha >= 0) { app = "hevy"; c = { ...c, ejs: de(["exercise title"]), orden: de(["set type"]), nombre: de(["title"]), fin: de(["end time"]), fecha: de(["start time"]), segs: de(["duration"]), nota: de(["exercise notes"]), dura: -1 }; }
    else if (c.ejs >= 0 && c.reps >= 0 && c.fecha >= 0) app = "strong";
    else if (c.fecha >= 0 && c.kcal >= 0 && (c.prot >= 0 || c.sitio >= 0)) app = "mfp";
    else if (c.fecha >= 0 && c.peso >= 0 && c.reps < 0 && c.ejs < 0 && de(["exercise", "sets", "series"]) < 0) app = "pesos"; // con ejercicios, esos kilos son los de la barra, no los suyos
  }
  if (!app) falla("no-conozco");
  const L = vacia(app), D = filas.slice(i + 1), v = (r, k) => (c[k] >= 0 ? (r[c[k]] ?? "").trim() : ""), mes = mesPrimero(D.map((r) => r[c.fecha]), hoy, app === "mfp" && cab[c.fecha].n === "date"), F = (s) => { const q = fecha(s, mes); return q && q.f <= hoy ? q : null; };
  // La unidad: del título, de su columna o del propio número. Si no, lo que diga la persona; y para adivinarlo, un peso corporal medio de más de 130 son libras.
  const fija = cab[c.peso]?.u, dice = (r) => fija || UNIDAD[llano(v(r, "unidad"))] || UNIDAD[llano(v(r, "peso")).match(/[a-z]+$/)?.[0]];
  const med = app === "pesos" ? D.map((r) => num(v(r, "peso"))).filter((x) => x > 0).sort((a, b) => a - b) : [], lb = libras ?? med[med.length >> 1] > 130;
  const kilos = (r) => { const x = num(v(r, "peso")), u = dice(r); if (!u && x > 0) L.duda = true; return (u ? u === "lb" : lb) ? r1(x * LB) : x; };
  L.libras = lb;
  for (const r of D) {
    if (app === "pesos") { if (v(r, "fecha").startsWith("#") || !v(r, "peso")) continue; pesaje(L, F(v(r, "fecha")), kilos(r)); continue; }
    const q = F(v(r, "fecha"));
    if (app === "mfp") {
      const kcal = num(v(r, "kcal"), true), x = (k) => { const n = num(v(r, k)); return n > 0 && n < 2000 ? n : 0; };
      if (!q || !(kcal >= 0 && kcal <= 15000)) { L.malas++; continue; }
      if (!kcal) continue;
      const k = `${q.f}/${SITIO[llano(v(r, "sitio"))] || (c.sitio < 0 ? "Comida" : "Merienda")}`, a = L.comidas.get(k) || { kcal: 0, p: 0, c: 0, g: 0, fib: 0 };
      L.comidas.set(k, { kcal: a.kcal + kcal, p: a.p + x("prot"), c: a.c + x("carb"), g: a.g + x("grasa"), fib: a.fib + x("fibra") });
      continue;
    }
    const orden = llano(v(r, "orden")), fin = app === "hevy" && q ? F(v(r, "fin")) : null;
    if (/^(rest timer|note)/.test(orden)) continue;
    if (!q || !limpio(v(r, "ejs"))) { L.malas++; continue; }
    const nombre = limpio(v(r, "nombre")) || `Entreno de ${APPS[app]}`, min = (h) => +h.slice(0, 2) * 60 + +h.slice(3);
    const m = fin && q.h && fin.h ? (min(fin.h) - min(q.h) + 1440) % 1440 : dura(v(r, "dura"), cab[c.dura]?.u);
    serie(L, `${app}|${q.f} ${q.h}|${nombre}`, { app, nombre, fecha: q.f, min: m <= 720 ? m : 0 }, v(r, "ejs"), { kg: kilos(r), reps: num(v(r, "reps")), segs: num(v(r, "segs")), rpe: num(v(r, "rpe")), nota: limpio(v(r, "nota"), 200), t: TIPOS[orden.replace(/_/g, " ")] });
  }
  return L;
}
// Varios archivos de un mismo zip, en uno.
export function une(l) {
  const A = { ...vacia(""), de: [] };
  for (const x of l) { A.de = [...new Set([...A.de, ...x.de])]; for (const k of ["comidas", "sesiones"]) x[k].forEach((v, i) => { if (!A[k].has(i)) A[k].set(i, v); }); x.pesos.forEach((v, f) => { const y = A.pesos.get(f); if (!y || v.h < y.h) A.pesos.set(f, v); }); A.malas += x.malas; A.sinReps += x.sinReps; A.duda ||= x.duda; A.libras ||= x.libras; }
  return A;
}

// ── El archivo ──────────────────────────────────────────────────────────────
// La Salud de Apple puede pasar de un giga: se lee a trozos y solo se guardan los pesajes.
async function apple(flujo, hoy, va) {
  const L = vacia("apple"), lee1 = flujo.getReader(), D = new TextDecoder(), BUSCA = 'HKQuantityTypeIdentifierBodyMass"'; let t = "", van = 0;
  for (;;) {
    const { done, value } = await lee1.read();
    if (value) { van += value.length; if (van > 6000 * MB) falla("grande"); t += D.decode(value, { stream: true }); va?.(van); }
    let i = 0;
    for (;;) {
      const k = t.indexOf(BUSCA, i); if (k < 0) break;
      const a = t.lastIndexOf("<", k), b = t.indexOf(">", k); if (b < 0) { i = Math.max(a, 0); break; }
      if (t.startsWith("<Record ", a)) { const x = t.slice(a, b), de = (n) => x.match(new RegExp(` ${n}="([^"]*)"`))?.[1], q = fecha(de("startDate")); pesaje(L, q && q.f <= hoy ? q : null, num(de("value")) * ({ lb: LB, g: 0.001, st: 6.35029318 }[de("unit")] || 1)); }
      i = b;
    }
    t = t.slice(Math.max(i, t.length - 20000)); // por si una etiqueta quedó a medias
    if (done) return L;
  }
}
async function junta(flujo) { // todo a memoria, con tope aunque el zip mienta sobre su tamaño
  const r = flujo.getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > TOPE.texto) { r.cancel(); falla("grande"); } l.push(value); }
  const b = new Uint8Array(n); let i = 0; for (const x of l) { b.set(x, i); i += x.length; }
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); }
}
const bytes = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer());
async function dentroDe(f) { // los archivos de un zip que pueden servir
  const cola = Math.max(0, f.size - 66000), z = await bytes(f, cola, f.size); let e = z.byteLength - 22;
  while (e >= 0 && z.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) falla("zip");
  const n = z.getUint16(e + 10, true), tam = z.getUint32(e + 12, true), ini = z.getUint32(e + 16, true); if (ini === 0xffffffff || ini + tam > f.size || tam > 20 * MB) falla("zip");
  const d = await bytes(f, ini, ini + tam), l = [];
  for (let i = 0, p = 0; i < n && p + 46 <= d.byteLength; i++) {
    if (d.getUint32(p, true) !== 0x02014b50) falla("zip");
    const nl = d.getUint16(p + 28, true), nombre = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, Math.min(nl, d.byteLength - p - 46)));
    if (/\.(csv|txt|xml)$/i.test(nombre) && !/__MACOSX|_cda\.xml$/i.test(nombre)) l.push({ nombre, como: d.getUint16(p + 10, true), tam: d.getUint32(p + 20, true), ini: d.getUint32(p + 42, true) });
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return l.slice(0, 60);
}
// Un File → lo leído. `va` recibe cuánto lleva, de 0 a 1.
export async function leeArchivo(f, op = {}, va) {
  const hoy = op.hoy || iso(new Date()), cab = new Uint8Array(await f.slice(0, 400).arrayBuffer()), esXml = (b) => /<\?xml|<HealthData/.test(new TextDecoder().decode(b));
  if (!f.size) falla("vacio");
  if (cab[0] === 0x50 && cab[1] === 0x4b) {
    const l = [], dentro = await dentroDe(f); let error = "no-conozco";
    for (const x of dentro) {
      const h = await bytes(f, x.ini, x.ini + 30), a = x.ini + 30 + h.getUint16(26, true) + h.getUint16(28, true), trozo = f.slice(a, a + x.tam);
      let s; if (x.como === 0) s = trozo.stream(); else if (x.como === 8) try { s = trozo.stream().pipeThrough(new DecompressionStream("deflate-raw")); } catch { falla("zip"); } else continue;
      try { l.push(/\.xml$/i.test(x.nombre) ? await apple(s, hoy, (n) => va?.(Math.min(0.99, n / (x.tam * 15)))) : lee(await junta(s), { ...op, hoy })); } catch (e) { if (e.codigo !== "no-conozco") error = e.codigo || "zip"; }
    }
    return l.length ? une(l) : falla(error);
  }
  if (esXml(cab)) { const L = await apple(f.stream(), hoy, (n) => va?.(n / f.size)); return L.pesos.size || L.malas ? L : falla("no-conozco"); }
  if (f.size > TOPE.texto) falla("grande");
  return lee(await junta(f.stream()), { ...op, hoy });
}

// ── Qué se escribiría ───────────────────────────────────────────────────────
function huella(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
// Desde cuándo se usa Hoy de verdad: lo primero que se apuntó aquí.
export function comienzo(R, hoy) {
  let f = hoy;
  for (const k in R) { const v = R[k].v, x = !v || v.imp ? null : /^(peso|comido|extra|diario)\//.test(k) ? k.split("/")[1] : /^(sesion\/(?!imp-)|cinta\/)/.test(k) ? v.fecha : null; if (x && x < f) f = x; }
  return f;
}
// Nunca pisa: el día que ya tiene peso, comidas o entreno tuyos se salta entero.
export function prepara(R, L, hoy = iso(new Date()), tope = TOPE) {
  const todo = [], salta = { pesos: 0, comidas: new Set(), sesiones: 0 }, ini = comienzo(R, hoy), reciente = masDias(hoy, -13); let largas = 0;
  for (const [f, { kg }] of L.pesos) val(R, "peso/" + f) ? salta.pesos++
    // `antes`: de antes de usar Hoy. Sale en la curva, pero no decide cuánto comes ni cuenta como tu peso de hoy.
    : todo.push({ f, q: "pesos", k: "peso/" + f, v: { kg, imp: 1, ...(f < ini && f < reciente ? { antes: 1 } : {}) } });
  const mias = new Set(); for (const k in R) if (R[k].v && !R[k].v.imp && /^(comido|extra)\//.test(k)) mias.add(k.split("/")[1]);
  for (const [c, m] of L.comidas) {
    const [f, slot] = c.split("/"), k = "comido/" + c;
    if (mias.has(f) || val(R, k)) salta.comidas.add(f); else todo.push({ f, q: "comidas", k, v: { n: `${slot} de MyFitnessPal`, m: Object.fromEntries(Object.entries(m).map(([i, x]) => [i, i === "kcal" ? Math.round(x) : r1(x)])), imp: 1 } });
  }
  const S = lista(R, "sesion/"), dias = new Map(); S.forEach((s) => dias.set(s.fecha, [...(dias.get(s.fecha) || []), s.id]));
  for (const [c, s] of L.sesiones) {
    const id = `imp-${s.app}-${huella(c)}`, ya = dias.get(s.fecha) || [];
    if (ya.some((x) => x === id || !x.startsWith(`imp-${s.app}-`))) { salta.sesiones++; continue; }
    const v = { nombre: s.nombre, fecha: s.fecha, min: s.min, ejercicios: [...s.ejercicios].map(([n, series]) => ({ n, m: ejercicio(R, n).muscle, series, ...(s.notas.has(n) ? { nota: s.notas.get(n) } : {}) })), marcas: [] };
    if (JSON.stringify(v).length > tope.sesion) largas++; else todo.push({ f: s.fecha, q: "sesiones", k: "sesion/" + id, v });
  }
  // Si no cabe todo, lo más reciente.
  todo.sort((a, b) => b.f.localeCompare(a.f) || a.k.localeCompare(b.k));
  let sitio = tope.casa - JSON.stringify(R).length, claves = tope.claves - Object.keys(R).length, n = 0;
  while (n < todo.length && claves > 0) { const p = todo[n], pesa = R[p.k] ? 0 : 1; sitio -= JSON.stringify(p.v).length + p.k.length + 30; if (sitio < 0) break; claves -= pesa; n++; }
  while (n > 0 && n < todo.length && todo[n - 1].f === todo[n].f) n--; // ningún día a medias
  const van = todo.slice(0, n), cuenta = (q) => van.filter((x) => x.q === q).length;
  return { cambios: Object.fromEntries(van.map((x) => [x.k, x.v])), total: n, pesos: cuenta("pesos"), comidas: new Set(van.filter((x) => x.q === "comidas").map((x) => x.f)).size, sesiones: cuenta("sesiones"),
    salta: { ...salta, comidas: salta.comidas.size }, desde: van.at(-1)?.f, hasta: van[0]?.f, noCaben: todo.length - n, malas: L.malas + largas, sinReps: L.sinReps, duda: L.duda, libras: L.libras, de: L.de };
}
// Todo lo que se haya traído, para quitarlo de una vez aunque hayan pasado días.
export const traido = (R) => Object.fromEntries(Object.entries(R).filter(([k, r]) => r.v && (k.startsWith("sesion/") ? !suya({ id: k.slice(7) }) : r.v.imp && /^(peso|comido)\//.test(k))).map(([k]) => [k, null]));

// ── Contarlo ────────────────────────────────────────────────────────────────
const y = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} y ${l.at(-1)}` : l[0] || ""), cifra = (n) => (n < 10000 ? String(n) : n.toLocaleString("es-ES")), cu = (n, uno, varios) => `${cifra(n)} ${n === 1 ? uno : varios}`;
const mesDe = (f) => `${MESES[deIso(f).getMonth()]} de ${f.slice(0, 4)}`;
export const cosas = (x) => y([x.pesos && cu(x.pesos, "pesaje", "pesajes"), x.sesiones && cu(x.sesiones, "entreno", "entrenos"), x.comidas && cu(x.comidas, "día de comidas", "días de comidas")].filter(Boolean));
export function resumen(p, hoy) {
  if (!p.total) return "";
  const a = mesDe(p.desde), b = mesDe(p.hasta), t = a === b && p.hasta !== hoy ? `de ${a}` : `${a === b ? "de este mes" : `de ${a}`}${p.hasta === hoy ? (a === b ? "" : " a hoy") : ` a ${b}`}`.replace(/ de (\d{4}) a (?=.* de \1$)/, " a ");
  return `${cosas(p)}, ${t}`;
}
export function detalles(p) {
  const s = p.salta, n = s.pesos + s.comidas + s.sesiones;
  return [
    n > 0 && p.total > 0 && `${n === 1 ? "Se salta" : "Se saltan"} ${cosas(s)} de días que ya tienes apuntados aquí.`,
    p.noCaben > 0 && p.total > 0 && "No cabe todo: traigo lo más reciente.",
    p.noCaben > 0 && !p.total && "Ya no cabe nada más en Hoy.",
    p.sinReps > 0 && `${cu(p.sinReps, "serie", "series")} sin repeticiones, como correr, se ${p.sinReps === 1 ? "queda" : "quedan"} fuera.`,
    p.malas > 0 && `${cu(p.malas, "línea no se entiende y se queda", "líneas no se entienden y se quedan")} fuera.`,
  ].filter(Boolean);
}
export const FALLO = {
  "no-conozco": "No reconozco ese archivo. Tiene que ser el que exporta la otra app, sin abrirlo ni cambiarlo antes.",
  copia: "Ese archivo parece una copia de seguridad. Si es de Hoy, vuelve atrás y pulsa Restaurar.",
  grande: "Ese archivo es demasiado grande. Exporta solo los últimos años.", vacio: "Ese archivo está vacío.", zip: "No he podido abrir ese zip. Descomprímelo y elige el archivo de dentro.",
};
