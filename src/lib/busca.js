// Buscar ejercicios: sin tildes, por nombre, músculo, material u otros nombres, y perdonando alguna letra.
import { EQUIPO } from "./catalogo.js";

export const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const NADA = new Set("a al con de del el en la las los para por sin un una y".split(" "));
const raiz = (w) => (w.length > 4 ? w.replace(/(?:es|s)$/, "") : w); // flexiones y flexion, curls y curl
const trozos = (s) => llano(s).split(" ").filter((w) => w && !NADA.has(w)).map(raiz);
// Letras de diferencia, contando como una las cambiadas de orden. Por encima de `max` ya da igual.
function lejos(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = [], q = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); }
    p = q; q = r;
  }
  return q[b.length];
}
// Lo mal que encaja una palabra buscada con una del ejercicio: 0 es igual; null, nada que ver.
function encaja(w, x) {
  if (x === w) return 0;
  if (x.startsWith(w)) return 1;
  if (w.length > 3 && x.includes(w)) return 2;
  const max = w.length > 7 ? 2 : w.length > 4 ? 1 : 0; if (!max || w[0] !== x[0] && w[1] !== x[1]) return null;
  const d = Math.min(lejos(w, x, max), x.length > w.length ? lejos(w, x.slice(0, w.length), max) : 99);
  return d <= max ? 3 + d : null;
}
const indice = new WeakMap();
const de = (e) => { let i = indice.get(e); if (!i) indice.set(e, i = { nombre: trozos(e.name), musculo: trozos(e.muscle), resto: trozos(`${e.y || ""} ${(e.eq || []).map((k) => EQUIPO[k]).join(" ")} ${e.alias || ""} ${e.bw && !(e.eq || []).length ? "sin material peso corporal" : ""}`), todo: llano(e.name) }); return i; };

// → la lista ordenada, lo mejor primero. usados: los que ya ha hecho, que salen antes. musculo: solo los de ese. tiene: el material de casa.
export function busca(lista, q = "", { musculo, tiene, usados = [], quita = [] } = {}) {
  const W = trozos(q), frase = llano(q), U = new Map(usados.map((n, i) => [n, i])), Q = new Set(quita);
  return lista.filter((e) => !Q.has(e.name) && (!musculo || e.muscle === musculo) && (!tiene || (e.eq || []).every((k) => tiene.includes(k)))).map((e, i) => {
    const I = de(e); let p = 0;
    for (const w of W) {
      let m = null;
      for (const x of I.nombre) { const d = encaja(w, x); if (d !== null && (m === null || d < m)) m = d; }
      for (const [l, mas] of [[I.musculo, 1.5], [I.resto, 2.5]]) for (const x of l) { const d = encaja(w, x); if (d !== null && (m === null || d + mas < m)) m = d + mas; }
      if (m === null) return null;
      p += m;
    }
    if (W.length) p += I.nombre.length * 0.15 - (I.todo === frase ? 20 : 0);
    return { e, p: p - (U.has(e.name) ? (W.length ? 1.2 : 1000 - U.get(e.name)) : 0) + i / 1e5 };
  }).filter(Boolean).sort((a, b) => a.p - b.p).map((x) => x.e);
}
// Para cuando alguien da un nombre que no existe: los que más se parecen.
export const parecidos = (lista, n, cuantos = 5) => { const l = busca(lista, n); if (l.length) return l.slice(0, cuantos); const v = new Set(); for (const w of trozos(n)) busca(lista, w).slice(0, 3).forEach((e) => v.add(e)); return [...v].slice(0, cuantos); };
