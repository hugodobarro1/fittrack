// Qué discos van en cada lado, con los que hay de verdad en casa (cfg/discos: d, y lo que pesan vacías `barra` y `mancuerna`).
// Los kg se apuntan contando la barra entera o una mancuerna entera, así que antes de repartir se quita lo que pesa vacía.
import { comoSePesa } from "../data/ejercicios.js";
import { val } from "./registros.js";

const n1 = (x) => String(x).replace(".", ","), red = (x) => Math.round(x * 100) / 100, hechos = new Map();

// Todo lo que se puede montar en un lado, { peso: discos }, siempre con los menos discos posibles. Prueba todas las cuentas, no va cogiendo el mayor.
function montajes(d, hacen) {
  const k = hacen + JSON.stringify(d); if (hechos.has(k)) return hechos.get(k);
  let M = new Map([[0, []]]);
  for (const p of Object.keys(d).map(Number).sort((a, b) => b - a)) {
    const n = Math.floor((d[p] || 0) / hacen), N = new Map(M);
    for (const [s, l] of M) for (let i = 1; i <= n; i++) { const t = red(s + p * i), ya = N.get(t); if (!ya || ya.length > l.length + i) N.set(t, [...l, ...Array(i).fill(p)]); }
    M = N;
  }
  if (hechos.size > 8) hechos.clear();
  hechos.set(k, M); return M;
}
// Lo que se puede cargar en un ejercicio, de menos a más, o null si falta algún dato.
function cargas(R, ej) {
  const c = val(R, "cfg/discos", {}), como = comoSePesa(ej), barra = como === "contando la barra", vacia = barra ? c.barra : ["por mano", "la mancuerna"].includes(como) ? c.mancuerna : null;
  if (typeof vacia !== "number") return null;
  const l = [...montajes(c.d || {}, como === "por mano" ? 4 : 2)].map(([s, lado]) => ({ kg: red(vacia + 2 * s), lado })).sort((a, b) => a.kg - b.kg);
  return l.length > 1 ? { l, vacia, barra } : null;
}
// El montaje exacto o, si no sale, el más cercano por debajo. Si ni vacía baja tanto, `lado` es null.
export function reparte(R, ej, kg) {
  const C = cargas(R, ej); if (!C || !(kg > 0)) return null;
  const x = C.l.filter((y) => y.kg <= kg + 1e-9).at(-1);
  return x ? { ...x, exacto: Math.abs(x.kg - kg) < 1e-9, barra: C.barra } : { kg: C.vacia, lado: null, exacto: false, barra: C.barra };
}
export function cadaLado(R, ej, kg) {
  const x = reparte(R, ej, kg); if (!x) return "";
  const l = x.lado?.map(n1).join(" + "), sola = x.barra ? "la barra sola" : "la mancuerna vacía";
  if (!x.lado) return `${sola[0].toUpperCase()}${sola.slice(1)} ya pesa ${n1(x.kg)} kg`;
  if (x.exacto) return l ? `En cada lado: ${l}` : `Con ${sola}`;
  return `Con tus discos, ${n1(x.kg)} kg. ${l ? `En cada lado: ${l}` : `Es ${sola}`}`;
}
// Los botones de más y menos: al siguiente peso que se puede montar y que cambie al menos 1 kg. Sin datos, de 1 en 1.
export function otroPeso(R, ej, kg, mas) {
  const l = cargas(R, ej)?.l.map((x) => x.kg) || [], x = mas ? l.find((y) => y >= kg + 1 - 1e-9) : l.filter((y) => y <= kg - 1 + 1e-9).at(-1);
  return x ?? Math.max(0, red(kg + (mas ? 1 : -1)));
}
// Una parte del peso, que se pueda montar y sin pasarse.
export function parteDe(R, ej, kg, p) {
  const C = cargas(R, ej); if (!C) return Math.round(kg * p);
  const x = reparte(R, ej, kg * p); return x?.lado ? x.kg : Math.min(C.vacia, kg);
}
// Entrar en calor poco a poco: la barra sola y luego 40, 60 y 80 %. Se salta lo que no suba.
export function rampa(R, ej, kg) {
  const C = cargas(R, ej), o = [], pon = (x, reps) => { if (x > (o.at(-1)?.kg || 0) && x < kg) o.push({ kg: x, reps }); };
  if (!kg) return o;
  if (C?.barra) pon(C.vacia, 10);
  for (const [p, reps] of [[0.4, 5], [0.6, 3], [0.8, 1]]) { const x = C ? reparte(R, ej, kg * p) : null; pon(C ? (x?.lado ? x.kg : 0) : 2 * Math.floor((kg * p) / 2 + 1e-9), reps); }
  return o;
}
