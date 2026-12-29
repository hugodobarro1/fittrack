// Datos inventados para probar la app. Solo se cargan en la versión de ejemplo.
import { dow, iso, lunes, masDias } from "../lib/fecha.js";
import { estado, escribe, recibe, ponLocal, estadoLocal } from "../lib/store.js";
import { menu, menuQueFalta, raciones, necesidades } from "../lib/motor.js";
import { WORKOUT_TEMPLATES, EXERCISE_LIBRARY } from "./ejercicios.js";

export function demo(siembra) {
  const hoy = iso(new Date());
  siembra(menuQueFalta(estado(), hoy, 3));
  if (estadoLocal().demo === hoy) return;
  const c = {}, pon = (k, v) => { c[k] = { v, t: 2 }; };
  [[28, 74], [21, 74.2], [14, 74.3], [8, 74.6], [2, 74.8]].forEach(([d, kg]) => pon("peso/" + masDias(hoy, -d), { kg }));
  pon("tanda/d1", { r: "lentejas", quedan: 3, de: 4, sitio: "congelador", nivel: 0, pos: 1, fecha: masDias(hoy, -12) });
  pon("tanda/d2", { r: "curry", quedan: 4, de: 6, sitio: "congelador", nivel: 1, pos: 1, fecha: masDias(hoy, -6) });
  pon("tanda/d3", { r: "bolo", quedan: 1, de: 4, sitio: "congelador", nivel: 0, pos: 2, fecha: masDias(hoy, -20) });
  pon("tanda/d4", { r: "carrilleras", quedan: 2, de: 4, sitio: "nevera", fecha: masDias(hoy, -1) });
  pon("tanda/d5", { r: "lentejas", quedan: 1, de: 4, sitio: "congelador", nivel: 2, pos: 1, fecha: masDias(hoy, -30) });
  pon("cfg/perfil", { edad: 30, altura: 178, peso: 74, meta: 78, semanas: 20, actividad: 1.45, ajuste: 0 });
  pon("nota/d1", { de: "entrenador", titulo: "Tu entrenador: esta semana, sin prisa", texto: "Deja 2 o 3 repeticiones en la recámara. La semana que viene subimos.", fecha: hoy });
  pon("cfg/horario", { diasCinta: [1, 3, 5], diasCocina: [dow(hoy), dow(masDias(hoy, 1)), 6] });
  pon("receta/d1", { n: "Arroz al horno de mi madre", slot: "Comida", min: 70, tipo: [], ing: {}, pasos: [], m: { kcal: 720, p: 34, c: 82, g: 26 } });
  for (const [d, s, id] of [[0, "Comida", "bolo"], [1, "Comida", "lentejas"], [2, "Comida", "alubias"]]) { const f = masDias(hoy, d); pon("menu/" + f, { ...menu(estado(), f), [s]: id }); }
  pon("cfg/entreno", { metas: [{ n: "12 dominadas seguidas", ejercicio: "Dominadas", reps: 12 }, { n: "Llegar a 78 kg", peso: 78 }, { n: "5 sesiones por semana", semana: 5 }] });
  pon("cinta/d1", { fecha: masDias(hoy, -3), min: 27, entera: true, plan: "6×1" });
  pon("evento/d1", { n: "Dentista", fecha: masDias(hoy, 1), hora: "17:00", rep: null });
  pon("evento/d2", { n: "Fisio", fecha: masDias(hoy, 3), hora: "19:00", rep: "semana" });
  pon("tarea/d1", { n: "Poner la lavadora", fecha: hoy, hora: "19:00", rep: null });
  pon("tarea/d2", { n: "Sacar la basura", fecha: lunes(hoy), rep: "dia", hora: "22:30" });
  pon("compra/d1", { n: "Papel higiénico" }); pon("compra/d2", { n: "Café" });
  pon("cfg/suplementos", { creatina: { on: true, stock: 6 } });
  const base = { Dominadas: [0, 8], "Press banca": [30, 9], "Remo con barra": [30, 9], "Sentadilla copa": [16, 12], "Press inclinado mancuernas": [16, 9], "Pullover mancuerna": [12, 12], "Dominadas fáciles": [0, 3], "Remo mancuerna": [20, 10], "Press mancuernas": [18, 9], "Sentadilla mancuernas": [18, 10], "Peso muerto rumano": [24, 10], "Elevaciones laterales": [7, 11], "Press francés": [12, 10], "Aperturas mancuerna": [10, 11], "Sentadilla búlgara": [12, 9], Zancadas: [12, 10], "Press militar": [14, 9], "Curl mancuernas": [10, 10], "Hip Thrust": [30, 11], Plancha: [0, 45] };
  const N = Object.keys(WORKOUT_TEMPLATES);
  [18, 15, 13, 11, 8, 6, 4, 1].forEach((d, i) => pon("sesion/d" + String(i).padStart(2, "0"), { nombre: N[i % 2], fecha: masDias(hoy, -d), min: 31 + ((i * 7) % 9), marcas: i % 4 === 3 ? ["Remo con barra"] : [], ejercicios: WORKOUT_TEMPLATES[N[i % 2]].map(({ n }) => { const [k, r] = base[n]; return { n, m: EXERCISE_LIBRARY.find((e) => e.name === n).muscle, series: [0, 1].map((s) => ({ t: "normal", kg: k ? k + Math.floor(i / 3) * 1 : 0, reps: n === "Dominadas fáciles" ? 3 : r + (k ? 0 : Math.floor(i / 3)) - s })) }; }) }));
  recibe(c);
  // Despensa medio llena: falta lo justo para que la lista tenga sentido.
  const need = necesidades(estado(), hoy), faltan = ["pollo", "huevo", "leche", "tomate", "salmon", "bacalao", "platano", "manzana", "triturado", "lechuga"];
  const d = {}; Object.values(need).forEach((x) => { d["despensa/" + x.id] = { v: { g: faltan.includes(x.id) ? Math.round(x.g * 0.3) : Math.round(x.g * 1.2) }, t: 2 }; });
  recibe(d);
  const m = new Date().getHours() * 60 + new Date().getMinutes(), y = {}, rac = raciones(estado(), hoy);
  for (const [t, x] of [[570, "Desayuno"], [870, "Comida"], [1110, "Merienda"]]) if (m > t && rac[x]) y[`comido/${hoy}/${x}`] = { r: rac[x].id, m: rac[x].m };
  if (Object.keys(y).length) escribe(y);
  ponLocal({ demo: hoy, google: [
    { id: "x1", n: "Reunión de equipo", fecha: hoy, finFecha: hoy, hora: "12:30", fin: "13:30" },
    { id: "x2", n: "Comida con mis padres", fecha: masDias(hoy, 4), finFecha: masDias(hoy, 4), hora: "14:00", fin: "17:00" },
    { id: "x3", n: "Cumpleaños de Ana", fecha: masDias(hoy, 6), finFecha: masDias(hoy, 6), hora: null, fin: null },
  ] });
}
