import { useState, useEffect, useRef } from "react";

// ── Storage adapter ─────────────────────────────────────────────────────────
// En Claude usa window.storage; fuera de Claude (Vercel/local) usa localStorage.
const _store = {
  async get(key) {
    if (typeof window !== "undefined" && window.storage) {
      try { return await window.storage.get(key, false); } catch { return null; }
    }
    try {
      const v = localStorage.getItem(key);
      return v !== null ? { value: v } : null;
    } catch { return null; }
  },
  async set(key, value) {
    if (typeof window !== "undefined" && window.storage) {
      try { return await window.storage.set(key, value, false); } catch { return null; }
    }
    try { localStorage.setItem(key, value); return { value }; } catch { return null; }
  },
};
// ────────────────────────────────────────────────────────────────────────────

// ─── FONT IMPORT ───────────────────────────────────────────────────────────────
const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,300;0,400;0,600;0,700;0,800;0,900;1,400;1,700&family=Barlow:wght@300;400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0d1629; }
    input[type=number]::-webkit-inner-spin-button,
    input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; }
    input[type=number] { -moz-appearance: textfield; }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: #111; }
    ::-webkit-scrollbar-thumb { background: #2563eb; border-radius: 2px; }
    @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
    @keyframes slideUp { from { transform:translateY(100%); } to { transform:translateY(0); } }
    .fade-in { animation: fadeIn 0.3s ease forwards; }
    .slide-up { animation: slideUp 0.25s ease; }
    button { transition: transform 0.06s ease, opacity 0.06s ease, background 0.15s ease; border-radius: 12px; }
    button:active { transform: scale(0.96); opacity: 0.9; }
    input, textarea, select { border-radius: 10px; }
    div[style*="solid #253859"], div[style*="solid #2563eb"], div[style*="solid #059669"],
    div[style*="solid #7c3aed"], div[style*="solid #0891b2"], div[style*="solid #f59e0b"],
    div[style*="solid #dc2626"], div[style*="solid #65a30d"], div[style*="solid #2c3d60"] {
      border-radius: 24px; overflow: hidden;
    }
    @keyframes toastIn { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .toast { animation: toastIn 0.2s ease; }
  `}</style>
);

// ─── DATA ──────────────────────────────────────────────────────────────────────
const MUSCLE_GROUPS = ["Espalda", "Pecho", "Hombros", "Pierna", "Cadera", "Core", "Bíceps", "Tríceps"];

const EXERCISE_LIBRARY = [
  { name: "Dominadas", muscle: "Espalda", bw: true, ytId: "eGo4IYlbE5g",
    cues: ["Agarra a anchura de hombros, palmas hacia fuera", "Escápulas abajo y atrás antes de tirar", "Codos hacia los bolsillos al subir", "Barbilla por encima de la barra"] },
  { name: "Remo mancuerna", muscle: "Espalda", ytId: "roCP2fFP8ys",
    cues: ["Rodilla y mano apoyadas, columna neutral", "Codo roza el costado al subir", "No rotar el tronco", "Baja lentamente en 2-3 segundos"] },
  { name: "Press mancuernas", muscle: "Pecho", ytId: "VmB1G1K7v94",
    cues: ["Omóplatos apretados contra el banco", "Codos a 45° del torso", "Toca el pecho al bajar (rango completo)", "Empuja hasta extensión sin bloquear codos"] },
  { name: "Aperturas mancuerna", muscle: "Pecho", ytId: "eozdVDA78K0",
    cues: ["Ligera flexión de codo durante todo el movimiento", "Abre hasta notar estiramiento en pecho", "Junta arriba sin chocar las mancuernas"] },
  { name: "Press militar", muscle: "Hombros", ytId: "M2rwvNhTj_8",
    cues: ["Core activo, sin hiperextender la lumbar", "Codos ligeramente adelante al inicio", "Empuja recto arriba, bloquea sin encogerte"] },
  { name: "Elevaciones laterales", muscle: "Hombros", ytId: "3VcKaXpzqRo",
    cues: ["Codo ligeramente flexionado y más alto que la muñeca", "Sube hasta paralelo, no más", "Baja en 3 segundos (excéntrico lento)"] },
  { name: "Sentadilla mancuernas", muscle: "Pierna", ytId: "MxsFDzltyl0",
    cues: ["Rodillas siguen dirección de los pies", "Muslos paralelos al suelo o más abajo", "Empuja el suelo con los talones al subir"] },
  { name: "Sentadilla búlgara", muscle: "Pierna", ytId: "2C-uNgKwPLE",
    cues: ["Pie trasero sobre banco o superficie elevada", "Torso ligeramente inclinado hacia delante", "Rodilla delantera no sobrepasa el pie", "Desciende lento y controlado"] },
  { name: "Zancadas", muscle: "Pierna", ytId: "D7KaRcUTQeE",
    cues: ["Paso largo para 90°/90° en ambas rodillas", "Rodilla trasera casi toca el suelo", "Torso recto, core activo"] },
  { name: "Romanian Deadlift", muscle: "Pierna", ytId: "JCXZVBhdBKs",
    cues: ["Bisagra de cadera: empuja la cadera atrás", "Rodillas ligeramente flexionadas", "Columna neutral, sientes estiramiento en isquios"] },
  { name: "Hip Thrust", muscle: "Cadera", ytId: "LM8XHLYJoYs",
    cues: ["Talones empujando el suelo", "Aprieta glúteos arriba, pelvis neutra", "Baja lentamente controlando el descenso"] },
  { name: "Plancha", muscle: "Core", bw: true, ytId: "pSHjTRCQxIw",
    cues: ["Cuerpo en línea recta de cabeza a talones", "Core apretado, no hundas la cadera", "Empuja el suelo con los antebrazos, respira"] },
  { name: "Dead Bug", muscle: "Core", bw: true, ytId: "4XLEnwUr1d8",
    cues: ["Lumbar pegada al suelo durante todo el movimiento", "Extiende brazo y pierna opuestos a la vez", "Movimiento lento, exhala al bajar"] },
  { name: "Curl mancuernas", muscle: "Bíceps", ytId: "ykJmrZ5v0Oo",
    cues: ["Codos fijos pegados al cuerpo", "Supinación completa al subir (gira la muñeca)", "Baja lentamente en 2-3 segundos"] },
  { name: "Press francés", muscle: "Tríceps", ytId: "d_KZxkY_0cM",
    cues: ["Codos apuntando al techo, no hacia fuera", "Solo se mueve el antebrazo", "Extiende completamente arriba"] },
];

const isBodyweight = (name) => {
  const ex = EXERCISE_LIBRARY.find(e => e.name === name);
  return ex ? !!ex.bw : false;
};

const WARMUP_STEPS = [
  { name: "Cardio suave", duration: "2 minutos",
    desc: "Trota en el sitio o haz saltos suaves. El objetivo es subir la temperatura muscular y la frecuencia cardíaca de forma gradual.",
    ytQuery: "cardio suave calentamiento en casa",
    cues: ["Ritmo cómodo — deberías poder hablar", "Mueve también los brazos al trotar", "Respira por la nariz si puedes"] },
  { name: "Rotaciones de hombro", duration: "10 reps × 2 sentidos",
    desc: "De pie, brazos extendidos. Dibuja círculos amplios primero hacia delante y luego hacia atrás.",
    ytQuery: "rotaciones de hombro calentamiento",
    cues: ["Amplitud máxima en cada círculo", "Cuello relajado", "Ambos brazos a la vez"] },
  { name: "Sentadillas de aire", duration: "10 repeticiones",
    desc: "Sentadilla sin peso. Pies a anchura de hombros, baja hasta paralelo o más con los talones en el suelo.",
    ytQuery: "sentadilla de aire técnica correcta",
    cues: ["Rodillas siguen la dirección de los pies", "Talones pegados al suelo", "Columna neutral, pecho arriba"] },
  { name: "Rotaciones de cadera", duration: "10 reps × 2 sentidos",
    desc: "Manos en caderas, pies a anchura de hombros. Dibuja círculos amplios con la cadera en ambas direcciones.",
    ytQuery: "rotaciones de cadera movilidad",
    cues: ["Amplitud máxima, tronco relativamente quieto", "Rodillas ligeramente flexionadas", "Acelera gradualmente"] },
  { name: "Círculos de muñeca", duration: "10 reps × 2 sentidos",
    desc: "Brazos extendidos al frente, dedos extendidos. Importante si vas a hacer press. Rota ambas muñecas en ambos sentidos.",
    ytQuery: "movilidad muñecas calentamiento",
    cues: ["Dedos extendidos y activos", "Amplitud máxima", "Ambas muñecas a la vez"] },
];

const COOLDOWN_STEPS = [
  { name: "Estiramiento de pecho", duration: "30 seg × 2 lados",
    desc: "Apoya el antebrazo en vertical contra una pared con el codo a altura de hombro. Gira el torso en sentido contrario hasta notar tensión en el pecho.",
    ytQuery: "estiramiento pecho pared",
    cues: ["Sin dolor, solo tensión suave y sostenida", "Respira profundo y suéltate al exhalar", "Core activo para no compensar con la lumbar"] },
  { name: "Estiramiento de isquiotibiales", duration: "30 seg × 2 piernas",
    desc: "Siéntate con una pierna extendida y la otra doblada. Inclina el tronco hacia la pierna extendida con la espalda recta, no redondeada.",
    ytQuery: "estiramiento isquiotibiales sentado",
    cues: ["La inclinación viene desde la cadera, no la espalda", "Pie en flexión (punta hacia arriba)", "No fuerces — deja que la musculatura se relaje"] },
  { name: "Estiramiento de cuádriceps", duration: "30 seg × 2 piernas",
    desc: "De pie, agarra el tobillo y lleva el talón hacia el glúteo. Usa la pared para equilibrio si lo necesitas.",
    ytQuery: "estiramiento cuadriceps de pie",
    cues: ["Rodillas juntas (no separes la rodilla)", "Pelvis neutra, sin arquear la lumbar", "Muslos paralelos entre sí"] },
  { name: "Rotaciones de cadera", duration: "10 reps × 2 sentidos",
    desc: "Igual que en el calentamiento, pero más lento. Relaja la zona lumbar y los flexores de cadera tras el entrenamiento.",
    ytQuery: "rotaciones cadera enfriamiento movilidad",
    cues: ["Movimiento lento y fluido", "Respira profundo con cada rotación", "Deja caer el peso del cuerpo"] },
  { name: "Respiración diafragmática", duration: "10 respiraciones",
    desc: "Tumbado boca arriba o sentado. Inhala 4 segundos por la nariz, retén 1 segundo, exhala lentamente 6 segundos por la boca.",
    ytQuery: "respiracion diafragmatica relajacion",
    cues: ["El abdomen sube al inhalar, no el pecho", "Exhalación más larga que inhalación", "Cierra los ojos si puedes"] },
];

const blankSet = () => ({ weight: "", reps: "", done: false });

// Tres sesiones full body con el mismo esqueleto pero ENFASIS distinto,
// para que la rotacion A/B/C tenga sentido (no repetir el mismo entreno).
const WORKOUT_TEMPLATES = {
  // A: énfasis pecho/empuje — añade aperturas (pecho), laterales y tríceps
  "Foco empuje": ["Dominadas", "Press mancuernas", "Aperturas mancuerna", "Remo mancuerna", "Sentadilla mancuernas", "Romanian Deadlift", "Elevaciones laterales", "Press francés"],
  // B: énfasis pierna/unilateral — búlgaras (tope de mancuernas), laterales, bíceps y tríceps
  "Foco piernas": ["Sentadilla búlgara", "Romanian Deadlift", "Zancadas", "Dominadas", "Press militar", "Elevaciones laterales", "Curl mancuernas", "Press francés"],
  // C: énfasis tirón/hombro — recupera pecho, laterales y core
  "Foco tirón": ["Dominadas", "Remo mancuerna", "Press mancuernas", "Press militar", "Hip Thrust", "Sentadilla mancuernas", "Elevaciones laterales", "Plancha"],
};

function buildExercises(name) {
  const names = WORKOUT_TEMPLATES[name] || WORKOUT_TEMPLATES["Foco empuje"];
  return names.map(n => {
    const lib = EXERCISE_LIBRARY.find(e => e.name === n) || { name: n, muscle: "Core" };
    return { name: lib.name, muscle: lib.muscle, sets: [blankSet(), blankSet(), blankSet(), blankSet()] };
  });
}

const MUSCLE_COLORS = {
  "Espalda": "#2563eb", "Pecho": "#7c3aed", "Hombros": "#0891b2", "Pierna": "#059669",
  "Cadera": "#d97706", "Core": "#dc2626", "Bíceps": "#c026d3", "Tríceps": "#65a30d",
};
const SLOT_COLORS = { "Desayuno": "#f59e0b", "Media Mañana": "#f97316", "Comida": "#2563eb", "Merienda": "#059669", "Cena": "#0891b2" };

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

const SAMPLE_HISTORY = [
  {
    id: 1, name: "Foco empuje", date: daysAgo(9), duration: 52,
    exercises: [
      { name: "Dominadas", muscle: "Espalda", sets: [{weight:0,reps:5,done:true},{weight:0,reps:4,done:true},{weight:0,reps:4,done:true}] },
      { name: "Press mancuernas", muscle: "Pecho", sets: [{weight:15,reps:10,done:true},{weight:15,reps:9,done:true},{weight:15,reps:8,done:true}] },
      { name: "Remo mancuerna", muscle: "Espalda", sets: [{weight:20,reps:10,done:true},{weight:20,reps:10,done:true},{weight:20,reps:9,done:true}] },
      { name: "Sentadilla mancuernas", muscle: "Pierna", sets: [{weight:16,reps:10,done:true},{weight:16,reps:10,done:true}] },
    ], prs: [],
  },
  {
    id: 2, name: "Foco piernas", date: daysAgo(6), duration: 58,
    exercises: [
      { name: "Dominadas", muscle: "Espalda", sets: [{weight:0,reps:5,done:true},{weight:0,reps:5,done:true},{weight:0,reps:5,done:true}] },
      { name: "Press mancuernas", muscle: "Pecho", sets: [{weight:17,reps:10,done:true},{weight:17,reps:10,done:true},{weight:17,reps:8,done:true}] },
      { name: "Remo mancuerna", muscle: "Espalda", sets: [{weight:20,reps:12,done:true},{weight:20,reps:12,done:true},{weight:20,reps:10,done:true}] },
      { name: "Romanian Deadlift", muscle: "Pierna", sets: [{weight:24,reps:10,done:true},{weight:24,reps:10,done:true}] },
    ], prs: ["Press mancuernas"],
  },
  {
    id: 3, name: "Foco tirón", date: daysAgo(2), duration: 61,
    exercises: [
      { name: "Dominadas", muscle: "Espalda", sets: [{weight:0,reps:6,done:true},{weight:0,reps:5,done:true},{weight:0,reps:5,done:true}] },
      { name: "Press mancuernas", muscle: "Pecho", sets: [{weight:18,reps:10,done:true},{weight:18,reps:9,done:true},{weight:17,reps:9,done:true}] },
      { name: "Remo mancuerna", muscle: "Espalda", sets: [{weight:22,reps:10,done:true},{weight:22,reps:10,done:true},{weight:20,reps:10,done:true}] },
      { name: "Sentadilla mancuernas", muscle: "Pierna", sets: [{weight:18,reps:12,done:true},{weight:18,reps:12,done:true},{weight:18,reps:10,done:true}] },
    ], prs: ["Dominadas", "Remo mancuerna", "Press mancuernas"],
  },
];

// ─── NUTRITION DATA ──────────────────────────────────────────────────────────
// Targets derived from profile: M, 27, 175cm, 76kg, oficina + 3x fuerza.
// BMR (Mifflin) ≈ 1724 · TDEE (×1.45) ≈ 2500 · superávit lean bulk +300 → ~2800.
// Proteína para hipertrofia ≈ 1.9 g/kg → ~150 g.
// Objetivo por defecto (se recalcula desde Configuración: peso actual, objetivo y plazo).
const NUTRITION_TARGETS = {
  kcal: 2800,
  kcalRange: [2750, 2850],
  protein: 150,
  fat: 75,
  carbs: 375,
};

// Peso de partida y objetivo por defecto (editables en Configuración).
const START_WEIGHT = 76;
const GOAL_WEIGHT = 80;

// Perfil por defecto — editable desde Configuración.
const DEFAULT_PROFILE = { age: 27, height: 175, activity: 1.45 };

// Cálculo de objetivos: Mifflin-St Jeor -> TDEE -> ajuste por ritmo (≈7700 kcal/kg),
// con límites de seguridad. Devuelve kcal y macros que GUÍAN toda la dieta.
function computeTargets(currentW, goalW, weeks, profile = DEFAULT_PROFILE) {
  const cw = Number(currentW) || START_WEIGHT;
  const gw = Number(goalW) || cw;
  const wk = Math.max(1, Number(weeks) || 1);
  const { age = 27, height = 175, activity = 1.45 } = profile || {};
  const bmr = 10 * cw + 6.25 * height - 5 * age + 5;
  const tdee = bmr * activity;
  let daily = ((gw - cw) * 7700) / (wk * 7);
  const capped = daily > 600 || daily < -750;
  daily = Math.max(-750, Math.min(600, daily));
  let kcal = Math.round((tdee + daily) / 10) * 10;
  kcal = Math.max(1500, kcal);
  const cut = gw < cw - 0.3;
  const protein = Math.round(cw * (cut ? 2.2 : 2.0));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const dir = gw > cw + 0.3 ? "bulk" : cut ? "cut" : "recomp";
  return { kcal, kcalRange: [kcal - 50, kcal + 50], protein, fat, carbs, tdee: Math.round(tdee), bmr: Math.round(bmr), daily: Math.round(daily), capped, ratePerWeek: (gw - cw) / wk, dir };
}
const GOAL_LABEL = { bulk: "Ganar músculo", cut: "Perder grasa", recomp: "Recomposición" };

// Comidas con ingredientes reales del usuario. Las kcal/proteina de cada plato
// se CALCULAN sumando los ingredientes (ver mealKcal/mealProtein) -> cuadran solas.
// Perfil: poco apetito -> densidad calorica (leche entera, batido ganador) > volumen.
const MEALS = {
  // Desayuno FIJO (sin platano; aparte si apetece). Leche entera.
  avena: { name: "Avena proteica", slot: "Desayuno", tip: "Dejable preparado · platano aparte · o crema de arroz", ing: [
    { n: "80 g avena", k: 310, p: 10 },
    { n: "250 ml leche entera", k: 160, p: 8 },
    { n: "1 cazo whey (30 g)", k: 120, p: 24 },
  ]},
  // Media manana: BATIDO GANADOR (la palanca de calorias, liquido y facil)
  gainer: { name: "Batido ganador", slot: "Media Mañana", tip: "Calorías líquidas sin llenar · ideal en el trabajo", ing: [
    { n: "300 ml leche entera", k: 190, p: 10 },
    { n: "50 g avena", k: 190, p: 6 },
    { n: "30 g almendras", k: 175, p: 6 },
    { n: "15 g miel", k: 45, p: 0 },
  ]},
  // Comidas (plato principal)
  lentejas: { name: "Lentejas con chorizo", slot: "Comida", tip: "Con tu tomate frito casero", ing: [
    { n: "100 g lentejas (secas)", k: 340, p: 24 },
    { n: "40 g chorizo", k: 180, p: 10 },
    { n: "1 zanahoria (~60 g)", k: 25, p: 1 },
    { n: "2 cdas tomate casero (~35 g)", k: 14, p: 0 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  alubias: { name: "Alubias con chorizo", slot: "Comida", tip: "Solo entre semana · con tu tomate casero", ing: [
    { n: "100 g alubias (secas)", k: 330, p: 21 },
    { n: "40 g chorizo", k: 180, p: 10 },
    { n: "1 zanahoria (~60 g)", k: 25, p: 1 },
    { n: "2 cdas tomate casero (~35 g)", k: 14, p: 0 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  pescadoPat: { name: "Bacalao con patatas y tomate", slot: "Comida", tip: "Tu tomate casero + 2 ajos", ing: [
    { n: "175 g bacalao", k: 160, p: 32 },
    { n: "300 g patata", k: 240, p: 6 },
    { n: "50 g tomate casero", k: 20, p: 0 },
    { n: "2 dientes de ajo", k: 10, p: 0 },
    { n: "15 g aceite oliva", k: 135, p: 0 },
  ]},
  curry: { name: "Pollo al curry con coco, garbanzos y arroz", slot: "Comida", tip: "Racion = 1/6 de tu receta de 1 kg de pollo + arroz", ing: [
    { n: "167 g pechuga pollo (1/6)", k: 183, p: 38 },
    { n: "70 g arroz (seco)", k: 250, p: 5 },
    { n: "65 ml leche de coco (1/6 lata)", k: 115, p: 1 },
    { n: "40 g garbanzos (1/6 bote)", k: 56, p: 3 },
    { n: "1/6 cebolla + tomate + especias", k: 18, p: 1 },
    { n: "5 g aceite oliva", k: 45, p: 0 },
  ]},
  bolo: { name: "Bolonesa de ternera", slot: "Comida", tip: "Con 100 g de pasta (tu cantidad habitual)", ing: [
    { n: "100 g carne de ternera", k: 200, p: 18 },
    { n: "80 g tomate casero/sofrito", k: 32, p: 0 },
    { n: "100 g pasta (seca)", k: 355, p: 12 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  // Merienda unificada
  batido: { name: "Batido proteico + nueces", slot: "Merienda", tip: "Leche entera · agitar bien", ing: [
    { n: "1 cazo whey (30 g)", k: 120, p: 24 },
    { n: "250 ml leche entera", k: 160, p: 8 },
    { n: "25 g nueces", k: 165, p: 4 },
  ]},
  // Cenas
  polloArroz: { name: "Pollo plancha + arroz", slot: "Cena", tip: "", ing: [
    { n: "200 g pechuga pollo", k: 220, p: 46 },
    { n: "80 g arroz (seco)", k: 285, p: 5 },
    { n: "Tomate picado", k: 15, p: 1 },
    { n: "5 g aceite oliva", k: 45, p: 0 },
  ]},
  tortillaEns: { name: "Tortilla francesa + ensalada", slot: "Cena", tip: "Sin patata · con queso", ing: [
    { n: "4 huevos", k: 280, p: 24 },
    { n: "40 g queso", k: 115, p: 8 },
    { n: "Ensalada (tomate, lechuga, cebolla)", k: 30, p: 1 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  pavoPat: { name: "Pavo + patata + verdura", slot: "Cena", tip: "", ing: [
    { n: "200 g filetes de pavo", k: 220, p: 48 },
    { n: "250 g patata", k: 200, p: 5 },
    { n: "Verdura salteada (pimiento, cebolla)", k: 40, p: 1 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  revueltoPavo: { name: "Revuelto de huevos con pavo", slot: "Cena", tip: "Sustituto del atun", ing: [
    { n: "3 huevos", k: 210, p: 18 },
    { n: "80 g pavo", k: 90, p: 17 },
    { n: "200 g patata", k: 160, p: 4 },
    { n: "10 g aceite oliva", k: 90, p: 0 },
  ]},
  pizza: { name: "Pizza casera (1 porcion)", slot: "Cena", tip: "1/6 de masa (650 g harina) · 1 vez/semana", ing: [
    { n: "108 g harina de fuerza (1/6)", k: 367, p: 12 },
    { n: "60 g queso", k: 170, p: 12 },
    { n: "30 g jamon", k: 50, p: 7 },
    { n: "Tomate casero + 5 g aceite", k: 57, p: 0 },
  ]},
  // Cenas extra para el sugeridor dinamico (salmon, pavo...)
  salmonArroz: { name: "Salmón + arroz + ensalada", slot: "Cena", tip: "Cena completa", ing: [
    { n: "180 g salmón", k: 375, p: 37 },
    { n: "70 g arroz (seco)", k: 250, p: 5 },
    { n: "Ensalada picada", k: 30, p: 1 },
    { n: "5 g aceite oliva", k: 45, p: 0 },
  ]},
  pavoPlancha: { name: "Pavo a la plancha + ensalada", slot: "Cena", tip: "Muy ligera, mucha proteína", ing: [
    { n: "200 g filetes de pavo", k: 220, p: 48 },
    { n: "Ensalada picada", k: 30, p: 1 },
    { n: "5 g aceite oliva", k: 45, p: 0 },
  ]},
};

// Pool de cenas = TODAS las cenas (slot Cena) menos la pizza (capricho fijo).
const dinnerPool = () => Object.keys(MEALS).filter(k => MEALS[k].slot === "Cena" && k !== "pizza");

// Escala la cantidad (g/ml/unidades) de un ingrediente manteniendo proporción.
function scaleAmount(n, f) {
  const m = n.match(/^(\d+(?:\.\d+)?)\s*(g|ml)?(\b.*)$/);
  if (!m) return n;
  let val = parseFloat(m[1]) * f;
  const unit = m[2];
  const rest = m[3];
  if (unit) { val = val >= 20 ? Math.round(val / 5) * 5 : Math.max(1, Math.round(val)); return val + " " + unit + rest; }
  return Math.max(1, Math.round(val)) + " " + rest.trim();
}
// Cena escalada por factor f: ingredientes + macros recalculadas.
function scaledMeal(key, f) {
  const ing = MEALS[key].ing.map(i => ({ n: scaleAmount(i.n, f), k: Math.round(i.k * f), p: Math.round(i.p * f) }));
  return { ing, kcal: ing.reduce((a, i) => a + i.k, 0), protein: ing.reduce((a, i) => a + i.p, 0) };
}

// Macros derivadas (suman los ingredientes -> siempre cuadran).
const mealKcal = (key) => MEALS[key].ing.reduce((a, i) => a + i.k, 0);
const mealProtein = (key) => MEALS[key].ing.reduce((a, i) => a + i.p, 0);

// Plan ENTRE SEMANA (5 comidas). Comidas fijas (5 opciones rotan). Merienda: batido siempre.
const WEEKLY_PLAN = [
  { day: "Lunes",     entreno: "Full Body A", meals: ["avena", "gainer", "lentejas",  "batido", "polloArroz"] },
  { day: "Martes",    entreno: "Descanso",    meals: ["avena", "gainer", "pescadoPat","batido", "tortillaEns"] },
  { day: "Miercoles", entreno: "Full Body B", meals: ["avena", "gainer", "bolo",      "batido", "pavoPat"] },
  { day: "Jueves",    entreno: "Descanso",    meals: ["avena", "gainer", "alubias",   "batido", "revueltoPavo"] },
  { day: "Viernes",   entreno: "Full Body C", meals: ["avena", "gainer", "curry",     "batido", "salmonArroz"] },
  { day: "Sabado",    entreno: "Flexible",    meals: ["avena", "gainer", "bolo",      "batido", "pizza"] },
  { day: "Domingo",   entreno: "Flexible",    meals: ["avena", "gainer", "lentejas",  "batido", "pavoPlancha"] },
];

const TOMATO_NOTE = "Los platos con tomate usan tu tomate frito casero (~40 kcal/100g, de tu receta).";

// Suplementos prioritarios del perfil.
const SUPPLEMENTS = [
  { name: "Creatina monohidrato", dose: "3-5 g/dia (cualquier momento, a diario)", note: "Constante, tambien en dias de descanso." },
  { name: "Proteina whey", dose: "1-2 cazos/dia segun huecos", note: "En desayuno y/o merienda." },
  { name: "Vitamina D3", dose: "1000-2000 UI/dia", note: "Con una comida con grasa. Util por trabajar en oficina." },
  { name: "Omega-3 (EPA+DHA)", dose: "1-2 g/dia", note: "Con una comida. Recuperacion y salud general." },
];

// Lista de la compra semanal (precios aprox. en EUR - supermercado Espana).
const SHOPPING_LIST = [
  { cat: "Proteina", items: [
    { name: "Huevos (docena x 2.5)", price: 4.0 },
    { name: "Pechuga de pollo (~1.5 kg)", price: 8.5 },
    { name: "Filetes de pavo (~0.6 kg)", price: 4.0 },
    { name: "Bacalao (~0.4 kg)", price: 5.0 },
    { name: "Salmón (~0.4 kg)", price: 6.0 },
    { name: "Carne de ternera picada (~0.4 kg)", price: 4.0 },
  ]},
  { cat: "Lacteos", items: [
    { name: "Leche entera (7 L)", price: 7.0 },
    { name: "Yogur griego (pack)", price: 3.5 },
    { name: "Queso fresco batido", price: 2.0 },
  ]},
  { cat: "Carbohidratos", items: [
    { name: "Avena (1.5 kg)", price: 2.0 },
    { name: "Arroz (1 kg)", price: 1.2 },
    { name: "Pasta (1 kg)", price: 1.2 },
    { name: "Patatas (3 kg)", price: 3.0 },
    { name: "Lentejas / alubias / garbanzos", price: 4.0 },
  ]},
  { cat: "Verdura y fruta", items: [
    { name: "Tomate, cebolla, ajo, pimiento", price: 5.0 },
    { name: "Zanahorias + lechuga", price: 2.5 },
    { name: "Fruta de temporada", price: 4.0 },
  ]},
  { cat: "Densidad calorica", items: [
    { name: "Almendras", price: 3.5 },
    { name: "Nueces", price: 4.0 },
    { name: "Miel", price: 3.0 },
    { name: "Leche de coco + garbanzos (bote)", price: 3.0 },
    { name: "Chorizo, aceite, especias, curry", price: 5.0 },
  ]},
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────
function formatDate(d) {
  if (!d) return "";
  const date = new Date(d + "T12:00:00");
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}
function todayStr() { return new Date().toISOString().split("T")[0]; }

function getWeekStart(offsetWeeks = 0) {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1) - offsetWeeks * 7;
  const d = new Date(now);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

// A PR is a heavier top weight, or — at equal/zero weight — more reps (covers bodyweight).
function isBetter(candidate, current) {
  if (!current) return true;
  if (candidate.weight > current.weight) return true;
  if (candidate.weight === current.weight && candidate.reps > current.reps) return true;
  return false;
}

// Monday=0 … Sunday=6, to index WEEKLY_PLAN.
function planDayIndex(dateStr) {
  const d = dateStr ? new Date(dateStr + "T12:00:00") : new Date();
  return (d.getDay() + 6) % 7;
}

function computePRs(history) {
  const prs = {};
  history.forEach(session => {
    session.exercises.forEach(ex => {
      ex.sets.forEach(set => {
        const cand = { weight: Number(set.weight) || 0, reps: Number(set.reps) || 0, date: session.date };
        if (cand.reps > 0 && isBetter(cand, prs[ex.name])) prs[ex.name] = cand;
      });
    });
  });
  return prs;
}

function computeWeeklyVolume(history) {
  const weekStart = getWeekStart();
  const vol = {};
  MUSCLE_GROUPS.forEach(m => vol[m] = 0);
  history.filter(s => s.date >= weekStart).forEach(session => {
    session.exercises.forEach(ex => {
      vol[ex.muscle] = (vol[ex.muscle] || 0) + ex.sets.filter(s => s.done).length;
    });
  });
  return vol;
}

// Weekly streak: consecutive weeks (ending this week or last) with >=1 session.
function getWeekStreak(history) {
  if (!history.length) return 0;
  const weeksWith = new Set();
  history.forEach(s => {
    for (let w = 0; w < 104; w++) {
      if (s.date >= getWeekStart(w) && (w === 0 || s.date < getWeekStart(w - 1))) {
        weeksWith.add(w); break;
      }
    }
  });
  let streak = 0;
  let w = weeksWith.has(0) ? 0 : (weeksWith.has(1) ? 1 : -1);
  if (w === -1) return 0;
  while (weeksWith.has(w)) { streak++; w++; }
  return streak;
}

function getWeekCount(history) {
  const weekStart = getWeekStart();
  return history.filter(s => s.date >= weekStart).length;
}

function daysSinceLast(history) {
  if (!history.length) return null;
  const last = [...history].map(s => s.date).sort().reverse()[0];
  const diff = Math.round((new Date(todayStr()) - new Date(last)) / 86400000);
  return diff;
}

// Track weight for loaded exercises, reps for bodyweight ones.
function getExerciseTrend(history, exerciseName) {
  const bw = isBodyweight(exerciseName);
  const points = [];
  history.forEach(session => {
    const ex = session.exercises.find(e => e.name === exerciseName);
    if (ex && ex.sets.length) {
      const metric = bw
        ? Math.max(...ex.sets.map(s => Number(s.reps) || 0))
        : Math.max(...ex.sets.map(s => Number(s.weight) || 0));
      points.push({ date: session.date, value: metric });
    }
  });
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

// ─── SPARKLINE ─────────────────────────────────────────────────────────────────
function Sparkline({ data, color = "#2563eb" }) {
  if (!data || data.length < 2) return <div style={{ color: "#555", fontSize: 11, padding: "8px 0", fontFamily: "'Barlow', sans-serif" }}>Necesitas 2+ sesiones con este ejercicio</div>;
  const w = 200, h = 44;
  const vals = data.map(d => d.value);
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((d.value - min) / range) * (h - 6) - 3;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {data.map((d, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - ((d.value - min) / range) * (h - 6) - 3;
        return <circle key={i} cx={x} cy={y} r="3" fill={color} />;
      })}
    </svg>
  );
}

// ─── SHARED UI ─────────────────────────────────────────────────────────────────
function StatBox({ label, value, sub, accent }) {
  const ac = accent || "#2563eb";
  return (
    <div style={{ background: ac + "22", border: `1px solid ${ac}55`, borderLeft: `4px solid ${ac}`, padding: "14px 16px", flex: 1 }}>
      <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 34, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{value}</div>
      <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: ac + "cc", textTransform: "uppercase", letterSpacing: 1, marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: ac, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}
function SectionHeader({ children, accent }) {
  return (
    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, color: accent || "#2563eb", textTransform: "uppercase", letterSpacing: 2, marginBottom: 10, borderBottom: "1px solid #253859", paddingBottom: 6 }}>{children}</div>
  );
}
function MusclePill({ muscle }) {
  const c = MUSCLE_COLORS[muscle] || "#333";
  return (
    <span style={{ background: c + "22", color: c, border: `1px solid ${c}44`, padding: "2px 8px", fontSize: 10, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, whiteSpace: "nowrap" }}>{muscle}</span>
  );
}

// ─── DASHBOARD ─────────────────────────────────────────────────────────────────
function Dashboard({ history, onStartWorkout, resumeName, currentWeight, goalWeight, goalLabel }) {
  const prs = computePRs(history);
  const topPRs = Object.entries(prs).sort((a, b) => new Date(b[1].date) - new Date(a[1].date)).slice(0, 3);
  const streak = getWeekStreak(history);
  const weekCount = getWeekCount(history);
  const since = daysSinceLast(history);

  return (
    <div className="fade-in" style={{ padding: "0 16px 24px" }}>
      <div style={{ background: "linear-gradient(90deg, #1e3a8a22 0%, #2563eb11 100%)", border: "1px solid #2563eb33", borderLeft: "3px solid #2563eb", padding: "10px 14px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Objetivo</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>{goalLabel}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Objetivo de peso</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 800, color: "#2563eb" }}>{currentWeight} → {goalWeight} kg</div>
        </div>
      </div>

      {resumeName && (
        <button onClick={() => onStartWorkout(resumeName, true)} style={{ width: "100%", background: "#f59e0b", border: "none", color: "#0d1629", padding: "12px 14px", marginBottom: 16, cursor: "pointer", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>▶ Reanudar sesión en curso</span><span style={{ fontSize: 13 }}>{resumeName}</span>
        </button>
      )}

      <SectionHeader>Estadísticas</SectionHeader>
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <StatBox label="Racha semanal" value={`${streak}`} sub={streak === 1 ? "semana" : "semanas"} accent="#f59e0b" />
        <StatBox label="Esta semana" value={weekCount} sub="sesiones" accent="#2563eb" />
        <StatBox label="Total" value={history.length} sub={since === null ? "—" : since === 0 ? "hoy" : `hace ${since}d`} accent="#7c3aed" />
      </div>

      <SectionHeader>Inicio rápido</SectionHeader>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {["Foco empuje", "Foco piernas", "Foco tirón"].map((name, i) => (
          <button key={i} onClick={() => onStartWorkout(name, false)} style={{ background: `linear-gradient(135deg, ${["#2563eb","#7c3aed","#059669"][i]}25 0%, #1b2a48 60%)`, border: `1px solid ${["#2563eb","#7c3aed","#059669"][i]}55`, borderLeft: `4px solid ${["#2563eb","#7c3aed","#059669"][i]}`, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", color: "#fff", width: "100%" }}>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>{name}</div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280" }}>Full Body · ~60 min</div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={["#2563eb","#7c3aed","#059669"][i]} strokeWidth="2.5"><polygon points="5,3 19,12 5,21" /></svg>
          </button>
        ))}
      </div>

      <SectionHeader>Récords personales</SectionHeader>
      {topPRs.length === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 13 }}>Completa tu primer entrenamiento para ver tus PRs.</div>}
      {topPRs.map(([name, pr]) => (
        <div key={name} style={{ background: "#1b2a48", border: "1px solid #253859", padding: "12px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 700, color: "#fff" }}>{name}</div>
            <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280" }}>{formatDate(pr.date)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: "#f59e0b" }}>{pr.weight > 0 ? `${pr.weight}kg` : "PC"}</div>
            <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280" }}>{pr.reps} reps</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── WORKOUT ───────────────────────────────────────────────────────────────────
function WorkoutScreen({ workout, setWorkout, history, onFinish, onDiscard }) {
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [closedExs, setClosedExs] = useState(new Set());
  const toggleEx = (ei) => setClosedExs(prev => { const s = new Set(prev); s.has(ei) ? s.delete(ei) : s.add(ei); return s; });
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeExIdx, setActiveExIdx] = useState(null);
  const [activeRoutine, setActiveRoutine] = useState(null); // "warmup" | "cooldown" | null
  const [routineStep, setRoutineStep] = useState(0);

  // Timer: manual start/pause/reset — only ticks when timerRunning
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const today = todayStr();
  const { name, exercises } = workout;

  const prevData = (exName) => {
    for (let i = history.length - 1; i >= 0; i--) {
      const ex = history[i].exercises.find(e => e.name === exName);
      if (ex) return ex.sets;
    }
    return null;
  };

  const update = (fn) => setWorkout(w => ({ ...w, exercises: fn(w.exercises) }));
  const updateSet = (ei, si, field, val) => update(exs => exs.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((s, j) => j !== si ? s : { ...s, [field]: val }) }));
  const toggleDone = (ei, si) => update(exs => exs.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((s, j) => j !== si ? s : { ...s, done: !s.done }) }));
  const addSet = (ei) => update(exs => exs.map((e, i) => i !== ei ? e : { ...e, sets: [...e.sets, blankSet()] }));
  const removeExercise = (ei) => update(exs => exs.filter((_, i) => i !== ei));
  const addExercise = (ex) => { update(exs => [...exs, { ...ex, sets: [blankSet(), blankSet()] }]); setShowPicker(false); setPickerSearch(""); };

  const completedCount = exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);

  const handleFinish = () => {
    if (completedCount === 0) { setConfirmDiscard(true); return; }
    const prs = computePRs(history);
    const newPRs = [];
    exercises.forEach(ex => {
      ex.sets.filter(s => s.done).forEach(set => {
        const cand = { weight: Number(set.weight) || 0, reps: Number(set.reps) || 0 };
        if (cand.reps > 0 && isBetter(cand, prs[ex.name])) newPRs.push(ex.name);
      });
    });
    onFinish({
      id: Date.now(), name, date: today,
      duration: Math.max(1, Math.round(elapsed / 60)),
      exercises: exercises.map(e => ({ name: e.name, muscle: e.muscle, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length > 0),
      prs: [...new Set(newPRs)],
    });
  };

  const filteredLib = EXERCISE_LIBRARY.filter(e => e.name.toLowerCase().includes(pickerSearch.toLowerCase()) || e.muscle.toLowerCase().includes(pickerSearch.toLowerCase()));

  return (
    <div className="fade-in" style={{ padding: "0 16px 100px" }}>

      {/* ── ROUTINE DETAIL (calentamiento / enfriamiento) ──── */}
      {activeRoutine !== null && (() => {
        const steps = activeRoutine === "warmup" ? WARMUP_STEPS : COOLDOWN_STEPS;
        const step = steps[routineStep];
        const accent = activeRoutine === "warmup" ? "#f59e0b" : "#059669";
        const title = activeRoutine === "warmup" ? "🔥 Calentamiento" : "🧊 Enfriamiento";
        const isLast = routineStep === steps.length - 1;
        return (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, paddingBottom: 12, borderBottom: `1px solid ${accent}44` }}>
              <button onClick={() => setActiveRoutine(null)} style={{ background: "transparent", border: `1px solid ${accent}66`, color: accent, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "7px 12px", cursor: "pointer", flexShrink: 0 }}>← Sesión</button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff" }}>{title}</div>
                <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280" }}>Paso {routineStep + 1} de {steps.length}</div>
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {steps.map((_, si) => (
                  <button key={si} onClick={() => setRoutineStep(si)} style={{ width: si === routineStep ? 20 : 8, height: 8, background: si === routineStep ? accent : si < routineStep ? accent + "88" : "#253859", border: "none", cursor: "pointer", transition: "all 0.2s" }} />
                ))}
              </div>
            </div>

            <div style={{ background: accent + "18", border: `1px solid ${accent}44`, borderLeft: `4px solid ${accent}`, padding: "16px 14px", marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: "#fff" }}>{step.name}</div>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, color: accent, background: accent + "22", border: `1px solid ${accent}44`, padding: "4px 8px", flexShrink: 0, marginLeft: 8 }}>{step.duration}</span>
              </div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 13, color: "#d1d5db", lineHeight: 1.5, marginBottom: 12 }}>{step.desc}</div>
              <div style={{ borderTop: `1px solid ${accent}22`, paddingTop: 10 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Cómo hacerlo</div>
                {step.cues.map((cue, ci) => (
                  <div key={ci} style={{ display: "flex", gap: 8, marginBottom: 5, alignItems: "flex-start" }}>
                    <span style={{ color: accent, fontWeight: 700, fontSize: 13, flexShrink: 0, lineHeight: 1.4 }}>✓</span>
                    <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#d1d5db", lineHeight: 1.4 }}>{cue}</span>
                  </div>
                ))}
              </div>
            </div>

            <button onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(step.ytQuery)}`, "_blank")} style={{ width: "100%", background: "transparent", border: `1px solid ${accent}33`, color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, padding: "9px", cursor: "pointer", marginBottom: 16 }}>
              ▷ Ver tutorial en YouTube
            </button>

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setRoutineStep(s => Math.max(0, s - 1))} disabled={routineStep === 0} style={{ flex: 1, padding: "12px", background: "transparent", border: `1px solid ${routineStep === 0 ? "#253859" : accent + "55"}`, color: routineStep === 0 ? "#2c3d60" : accent, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: routineStep === 0 ? "default" : "pointer" }}>← Anterior</button>
              {isLast ? (
                <button onClick={() => setActiveRoutine(null)} style={{ flex: 2, padding: "12px", background: accent, border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>
                  {activeRoutine === "warmup" ? "¡A entrenar! →" : "Completado ✓"}
                </button>
              ) : (
                <button onClick={() => setRoutineStep(s => s + 1)} style={{ flex: 2, padding: "12px", background: accent + "22", border: `1px solid ${accent}55`, color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Siguiente →</button>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── EXERCISE DETAIL VIEW ─────────────────────────────── */}
      {activeRoutine === null && activeExIdx !== null && exercises[activeExIdx] && (() => {
        const ex = exercises[activeExIdx];
        const lib = EXERCISE_LIBRARY.find(e => e.name === ex.name);
        const bw = isBodyweight(ex.name);
        const mc = MUSCLE_COLORS[ex.muscle] || "#2563eb";
        const prev = prevData(ex.name);
        const doneCount = ex.sets.filter(s => s.done).length;
        return (
          <div>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, paddingBottom: 12, borderBottom: `1px solid ${mc}44` }}>
              <button onClick={() => setActiveExIdx(null)} style={{ background: "transparent", border: `1px solid ${mc}66`, color: mc, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "7px 12px", cursor: "pointer", flexShrink: 0 }}>← Sesión</button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{ex.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3 }}><MusclePill muscle={ex.muscle} /><span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280" }}>{doneCount}/{ex.sets.length} series</span></div>
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                <button onClick={() => setActiveExIdx(i => Math.max(0, i - 1))} disabled={activeExIdx === 0} style={{ background: "transparent", border: "1px solid #2c3d60", color: activeExIdx === 0 ? "#2c3d60" : "#9ca3af", width: 34, height: 34, cursor: activeExIdx === 0 ? "default" : "pointer", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700 }}>‹</button>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, color: "#6b7280", lineHeight: "34px", minWidth: 36, textAlign: "center" }}>{activeExIdx + 1}/{exercises.length}</span>
                <button onClick={() => setActiveExIdx(i => Math.min(exercises.length - 1, i + 1))} disabled={activeExIdx === exercises.length - 1} style={{ background: "transparent", border: "1px solid #2c3d60", color: activeExIdx === exercises.length - 1 ? "#2c3d60" : "#9ca3af", width: 34, height: 34, cursor: activeExIdx === exercises.length - 1 ? "default" : "pointer", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700 }}>›</button>
              </div>
            </div>

            <button onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + " ejercicio técnica correcta")}`, "_blank")} style={{ width: "100%", background: mc + "14", border: `1px solid ${mc}44`, color: mc, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "11px", cursor: "pointer", marginBottom: 14 }}>
              ▷ Ver tutorial en YouTube →
            </button>

            {/* Form cues */}
            {lib && lib.cues && (
              <div style={{ background: mc + "14", border: `1px solid ${mc}33`, borderLeft: `4px solid ${mc}`, padding: "10px 14px", marginBottom: 14 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 700, color: mc, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Técnica clave</div>
                {lib.cues.map((cue, ci) => (
                  <div key={ci} style={{ display: "flex", gap: 8, marginBottom: 4, alignItems: "flex-start" }}>
                    <span style={{ color: mc, fontWeight: 700, fontSize: 13, flexShrink: 0, lineHeight: 1.4 }}>✓</span>
                    <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#d1d5db", lineHeight: 1.4 }}>{cue}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Sets table */}
            <div style={{ background: mc + "14", border: `1px solid ${mc}44`, borderLeft: `4px solid ${mc}` }}>
              <div style={{ display: "grid", gridTemplateColumns: "30px 1fr 64px 64px 34px", gap: 6, padding: "8px 14px 4px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#4b5563", textTransform: "uppercase", letterSpacing: 1 }}>
                <span>SET</span><span style={{ fontSize: 10 }}>ANTERIOR</span><span style={{ textAlign: "center" }}>{bw ? "—" : "KG"}</span><span style={{ textAlign: "center" }}>REPS</span><span>✓</span>
              </div>
              {ex.sets.map((set, si) => (
                <div key={si} style={{ display: "grid", gridTemplateColumns: "30px 1fr 64px 64px 34px", gap: 6, padding: "6px 14px", background: set.done ? "rgba(37,99,235,0.10)" : "transparent", alignItems: "center", borderTop: "1px solid #1c2a44" }}>
                  <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, color: set.done ? "#2563eb" : "#4b5563" }}>{si + 1}</span>
                  <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#4b5563" }}>{prev && prev[si] ? `${bw ? "PC" : (prev[si].weight || 0) + "kg"} × ${prev[si].reps}` : "—"}</span>
                  <input type="number" inputMode="decimal" value={set.weight} onChange={e => updateSet(activeExIdx, si, "weight", e.target.value)} placeholder={bw ? "—" : "0"} disabled={bw} style={{ background: bw ? "#0d1629" : "#131d38", border: "1px solid #2c3d60", color: bw ? "#3a3d4e" : "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, textAlign: "center", padding: "6px 4px", width: "100%" }} />
                  <input type="number" inputMode="numeric" value={set.reps} onChange={e => updateSet(activeExIdx, si, "reps", e.target.value)} placeholder="0" style={{ background: "#131d38", border: "1px solid #2c3d60", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, textAlign: "center", padding: "6px 4px", width: "100%" }} />
                  <button onClick={() => toggleDone(activeExIdx, si)} style={{ width: 28, height: 28, border: `2px solid ${set.done ? "#2563eb" : "#2c3d60"}`, background: set.done ? "#2563eb" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {set.done && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20,6 9,17 4,12" /></svg>}
                  </button>
                </div>
              ))}
              <button onClick={() => addSet(activeExIdx)} style={{ width: "100%", padding: "8px", background: "transparent", border: "none", borderTop: "1px dashed #253859", color: "#2563eb", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>+ Agregar serie</button>
            </div>
          </div>
        );
      })()}

      {/* ── MAIN SESSION VIEW ────────────────────────────────── */}
      {activeRoutine === null && activeExIdx === null && (
        <>
          {/* Header with timer controls */}
          <div style={{ marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid #253859" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: "#fff" }}>{name}</div>
                <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#6b7280" }}>{formatDate(today)} · {completedCount} series hechas</div>
              </div>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 32, fontWeight: 800, color: timerRunning ? "#2563eb" : "#4b5563", background: timerRunning ? "#2563eb11" : "#1b2a48", padding: "4px 14px", border: `1px solid ${timerRunning ? "#2563eb44" : "#253859"}`, minWidth: 80, textAlign: "center" }}>{fmt(elapsed)}</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => setTimerRunning(r => !r)} style={{ flex: 2, padding: "10px", background: timerRunning ? "#2563eb22" : "#2563eb", border: `1px solid ${timerRunning ? "#2563eb66" : "#2563eb"}`, color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>
                {timerRunning ? "⏸ Pausar" : elapsed === 0 ? "▶ Iniciar" : "▶ Continuar"}
              </button>
              <button onClick={() => { setElapsed(0); setTimerRunning(false); }} style={{ flex: 1, padding: "10px", background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>↺ Reset</button>
            </div>
          </div>

          <button onClick={() => { setActiveRoutine("warmup"); setRoutineStep(0); }} style={{ width: "100%", background: "#f59e0b18", border: "1px solid #f59e0b44", borderLeft: "4px solid #f59e0b", padding: "12px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", textAlign: "left" }}>
            <div>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, color: "#f59e0b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>🔥 Calentamiento — 5 min</div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af" }}>Cardio suave · Rotaciones · Sentadillas de aire · Círculos muñeca</div>
            </div>
            <span style={{ color: "#f59e0b", fontSize: 20, flexShrink: 0, marginLeft: 8 }}>›</span>
          </button>

          {/* Exercise summary cards — tap to enter detail view */}
          {exercises.map((ex, ei) => {
            const mc = MUSCLE_COLORS[ex.muscle] || "#2563eb";
            const doneCount = ex.sets.filter(s => s.done).length;
            const totalSets = ex.sets.length;
            const complete = doneCount === totalSets && totalSets > 0;
            return (
              <button key={ei} onClick={() => setActiveExIdx(ei)} style={{ width: "100%", background: complete ? mc + "22" : mc + "12", border: `1px solid ${mc}${complete ? "66" : "33"}`, borderLeft: `4px solid ${mc}`, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12, cursor: "pointer", textAlign: "left" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>{ex.name}</div>
                  <div style={{ display: "flex", gap: 6, marginTop: 3, alignItems: "center" }}>
                    <MusclePill muscle={ex.muscle} />
                    <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: complete ? mc : "#6b7280" }}>{doneCount}/{totalSets} series {complete ? "✓" : ""}</span>
                  </div>
                </div>
                <span style={{ color: mc, fontSize: 20, flexShrink: 0 }}>›</span>
              </button>
            );
          })}

          <button onClick={() => setShowPicker(true)} style={{ width: "100%", padding: "14px", background: "#1b2a48", border: "1px dashed #2563eb66", color: "#2563eb", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, cursor: "pointer", marginBottom: 16 }}>+ Agregar ejercicio</button>

          <button onClick={() => { setActiveRoutine("cooldown"); setRoutineStep(0); }} style={{ width: "100%", background: "#05966918", border: "1px solid #05966944", borderLeft: "4px solid #059669", padding: "12px 14px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", textAlign: "left" }}>
            <div>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, color: "#059669", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>🧊 Enfriamiento — 5 min</div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af" }}>Estiramiento pecho · Isquios · Cuádriceps · Rotaciones · Respiración</div>
            </div>
            <span style={{ color: "#059669", fontSize: 20, flexShrink: 0, marginLeft: 8 }}>›</span>
          </button>

          {confirmDiscard ? (
            <div style={{ background: "#1a0e0e", border: "1px solid #dc262644", padding: "14px", marginBottom: 8 }}>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 13, color: "#fca5a5", marginBottom: 10 }}>
                {completedCount === 0 ? "No has completado ninguna serie. ¿Descartar la sesión?" : "¿Seguro que quieres descartar? Perderás las series registradas."}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => { setConfirmDiscard(false); onDiscard(); }} style={{ flex: 1, padding: "12px", background: "#dc2626", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Sí, descartar</button>
                <button onClick={() => setConfirmDiscard(false)} style={{ flex: 1, padding: "12px", background: "transparent", border: "1px solid #2c3d60", color: "#9ca3af", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Seguir</button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDiscard(true)} style={{ flex: 1, padding: "14px", background: "transparent", border: "1px solid #dc2626", color: "#dc2626", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Descartar</button>
              <button onClick={handleFinish} style={{ flex: 2, padding: "14px", background: "#2563eb", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2, cursor: "pointer" }}>Finalizar sesión</button>
            </div>
          )}

          {showPicker && (
            <div style={{ position: "fixed", inset: 0, background: "#00000099", zIndex: 50, display: "flex", alignItems: "flex-end" }} onClick={() => setShowPicker(false)}>
              <div className="slide-up" style={{ background: "#1b2a48", width: "100%", maxWidth: 480, margin: "0 auto", maxHeight: "60vh", overflow: "hidden", display: "flex", flexDirection: "column", border: "1px solid #253859" }} onClick={e => e.stopPropagation()}>
                <div style={{ padding: "14px 16px", borderBottom: "1px solid #253859", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, color: "#fff", textTransform: "uppercase", letterSpacing: 1 }}>Agregar ejercicio</span>
                  <button onClick={() => setShowPicker(false)} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 20 }}>✕</button>
                </div>
                <div style={{ padding: "10px 16px", borderBottom: "1px solid #253859" }}>
                  <input value={pickerSearch} onChange={e => setPickerSearch(e.target.value)} placeholder="Buscar ejercicio..." style={{ width: "100%", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "8px 12px", fontFamily: "'Barlow', sans-serif", fontSize: 14 }} />
                </div>
                <div style={{ overflowY: "auto", flex: 1 }}>
                  {filteredLib.map((ex, i) => {
                    const mc = MUSCLE_COLORS[ex.muscle] || "#2563eb";
                    return (
                      <button key={i} onClick={() => addExercise(ex)} style={{ width: "100%", padding: "12px 16px", background: mc + "0e", border: "none", borderBottom: `1px solid ${mc}22`, borderLeft: `3px solid ${mc}66`, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                        <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 600, color: "#fff" }}>{ex.name}</span>
                        <MusclePill muscle={ex.muscle} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── HISTORY ───────────────────────────────────────────────────────────────────
function HistoryScreen({ history, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);
  const sessionVol = (s) => s.exercises.reduce((a, ex) => a + ex.sets.reduce((b, set) => b + (Number(set.weight) || 0) * (Number(set.reps) || 0), 0), 0);
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="fade-in" style={{ padding: "0 16px 24px" }}>
      <SectionHeader>Historial de sesiones</SectionHeader>
      {history.length === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 13, padding: "20px 0" }}>No hay sesiones registradas aún.</div>}
      {sorted.map((session) => {
        const totalSets = session.exercises.reduce((acc, e) => acc + e.sets.length, 0);
        const vol = sessionVol(session);
        const prevSame = sorted.find(h => h.id !== session.id && h.name === session.name && h.date < session.date);
        const prevVol = prevSame ? sessionVol(prevSame) : 0;
        const volDelta = prevVol > 0 ? Math.round((vol - prevVol) / prevVol * 100) : null;
        const isConfirming = confirmId === session.id;
        const accent = session.name.includes("empuje") ? "#7c3aed" : session.name.includes("piernas") ? "#059669" : session.name.includes("tirón") ? "#2563eb" : "#f59e0b";
        return (
          <div key={session.id} style={{ background: accent + "12", border: `1px solid ${accent}${isConfirming ? "88" : "44"}`, borderLeft: `4px solid ${accent}`, marginBottom: 12 }}>
            <div style={{ padding: "12px 14px", borderBottom: `1px solid ${accent}22`, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 19, fontWeight: 700, color: "#fff" }}>
                  {session.name}{session.prs && session.prs.length > 0 && <span style={{ marginLeft: 8, fontSize: 14 }}>🏆</span>}
                </div>
                <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280", marginTop: 2 }}>{formatDate(session.date)} · {session.duration} min · {totalSets} series</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                {isConfirming ? (
                  <>
                    <button onClick={() => { onDelete(session.id); setConfirmId(null); }} style={{ background: "#dc2626", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "6px 10px", cursor: "pointer" }}>Borrar</button>
                    <button onClick={() => setConfirmId(null)} style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "6px 10px", cursor: "pointer" }}>No</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmId(session.id)} title="Eliminar sesión" style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  </button>
                )}
              </div>
            </div>
            {vol > 0 && (
              <div style={{ padding: "8px 14px", borderBottom: `1px solid ${accent}22`, display: "flex", gap: 18, alignItems: "center" }}>
                <div>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Volumen</div>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff" }}>{vol.toLocaleString()} <span style={{ fontSize: 11, color: "#6b7280" }}>kg</span></div>
                </div>
                {volDelta !== null && (
                  <div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>vs anterior</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: volDelta >= 0 ? "#059669" : "#dc2626" }}>{volDelta >= 0 ? "+" : ""}{volDelta}%</div>
                  </div>
                )}
                {session.prs && session.prs.length > 0 && (
                  <div style={{ marginLeft: "auto" }}>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>PRs nuevos</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#f59e0b" }}>{session.prs.length}</div>
                  </div>
                )}
              </div>
            )}
            <div style={{ padding: "8px 14px", display: "flex", flexWrap: "wrap", gap: 5 }}>
              {session.exercises.map((ex, ei) => {
                const isPR = session.prs && session.prs.includes(ex.name);
                const topSet = ex.sets.length ? ex.sets.reduce((b, s) => (Number(s.weight) * Number(s.reps) > Number(b.weight) * Number(b.reps) ? s : b), ex.sets[0]) : null;
                return (
                  <span key={ei} style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 600, color: isPR ? "#f59e0b" : "#9ca3af", background: isPR ? "#f59e0b11" : "#1c2a44", border: `1px solid ${isPR ? "#f59e0b44" : "#2c3d60"}`, padding: "3px 8px" }}>
                    {isPR ? "⭐ " : ""}{ex.name}{topSet && Number(topSet.weight) > 0 ? ` ${topSet.weight}×${topSet.reps}` : ""}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
// ─── PROGRESS ──────────────────────────────────────────────────────────────────
function ProgressScreen({ history, weightLog, onLogWeight, currentWeight, goalWeight }) {
  const [w, setW] = useState("");
  const weeklyVol = computeWeeklyVolume(history);
  const maxVol = Math.max(...Object.values(weeklyVol), 1);
  const totalWeekVol = Object.values(weeklyVol).reduce((a, b) => a + b, 0);
  const prs = computePRs(history);
  const exercisesWithHistory = EXERCISE_LIBRARY.filter(ex => history.some(s => s.exercises.find(e => e.name === ex.name)));

  const weightData = (weightLog || []).map(x => ({ date: x.date, value: x.kg }));
  const firstW = weightLog && weightLog.length ? weightLog[0].kg : START_WEIGHT;
  const delta = Math.round((currentWeight - firstW) * 10) / 10;
  const submitWeight = () => { onLogWeight(w); setW(""); };

  return (
    <div className="fade-in" style={{ padding: "0 16px 24px" }}>
      {/* Bodyweight */}
      <SectionHeader>Peso corporal</SectionHeader>
      <div style={{ background: "#1b2a48", border: "1px solid #253859", borderLeft: "3px solid #2563eb", padding: "14px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Actual → Objetivo</div>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 26, fontWeight: 800, color: "#fff" }}>{currentWeight} → {goalWeight} <span style={{ fontSize: 14, color: "#9ca3af" }}>kg</span></div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Variación</div>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: delta > 0 ? "#059669" : delta < 0 ? "#dc2626" : "#9ca3af" }}>{delta > 0 ? "+" : ""}{delta} kg</div>
          </div>
        </div>
        {weightData.length >= 2
          ? <Sparkline data={weightData} color="#2563eb" />
          : <div style={{ color: "#555", fontSize: 11, fontFamily: "'Barlow', sans-serif", padding: "4px 0 8px" }}>Registra tu peso unos días para ver la tendencia (mira la línea, no el dato diario).</div>}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input type="number" inputMode="decimal" value={w} onChange={e => setW(e.target.value)} placeholder={`${currentWeight} kg hoy`} style={{ flex: 1, minWidth: 0, width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "10px 12px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700 }} />
          <button onClick={submitWeight} style={{ flexShrink: 0, background: "#2563eb", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, padding: "0 18px", cursor: "pointer" }}>Registrar</button>
        </div>
        <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 6 }}>Pésate en ayunas y mira la tendencia semanal, no el número de un día suelto.</div>
      </div>

      <SectionHeader>Volumen semanal por músculo</SectionHeader>
      <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "14px", marginBottom: 20 }}>
        {totalWeekVol === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 12, marginBottom: 10 }}>Sin series esta semana todavía.</div>}
        {MUSCLE_GROUPS.map(muscle => {
          const val = weeklyVol[muscle] || 0;
          const pct = (val / maxVol) * 100;
          return (
            <div key={muscle} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 600, color: "#d1d5db", textTransform: "uppercase", letterSpacing: 0.5 }}>{muscle}</span>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, color: MUSCLE_COLORS[muscle] }}>{val} series</span>
              </div>
              <div style={{ height: 8, background: "#1c2a44", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: MUSCLE_COLORS[muscle], transition: "width 0.5s ease" }} />
              </div>
            </div>
          );
        })}
      </div>

      <SectionHeader>Progresión por ejercicio</SectionHeader>
      {exercisesWithHistory.length === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 13 }}>Completa sesiones para ver la progresión.</div>}
      {exercisesWithHistory.map(ex => {
        const trend = getExerciseTrend(history, ex.name);
        const pr = prs[ex.name];
        const bw = isBodyweight(ex.name);
        const mc = MUSCLE_COLORS[ex.muscle] || "#2563eb";
        // Proyección: regresión lineal simple sobre las últimas sesiones
        const projection = (() => {
          if (trend.length < 3) return null;
          const pts = trend.slice(-8);
          const n = pts.length;
          const xs = pts.map((_, i) => i);
          const ys = pts.map(p => p.value);
          const mx = xs.reduce((a, b) => a + b, 0) / n;
          const my = ys.reduce((a, b) => a + b, 0) / n;
          const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0.001);
          const sessionsIn3m = Math.round(3 * 4.3 * (3 / 7)); // ~3 sesiones/semana
          const sessionsIn6m = sessionsIn3m * 2;
          const proj3 = Math.round((my + slope * (n - 1 + sessionsIn3m)) * 10) / 10;
          const proj6 = Math.round((my + slope * (n - 1 + sessionsIn6m)) * 10) / 10;
          const trend3 = proj3 > ys[ys.length - 1] ? "↑" : proj3 < ys[ys.length - 1] ? "↓" : "→";
          return { proj3, proj6, trend3, slope: Math.round(slope * 10) / 10 };
        })();
        return (
          <div key={ex.name} style={{ background: mc + "14", border: `1px solid ${mc}44`, borderLeft: `4px solid ${mc}`, padding: "14px", marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>{ex.name}</div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>
                  <MusclePill muscle={ex.muscle} />
                  <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#4b5563" }}>{bw ? "tendencia: reps" : "tendencia: peso"}</span>
                </div>
              </div>
              {pr && (
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>PR actual</div>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, color: "#f59e0b" }}>{pr.weight > 0 ? `${pr.weight}kg` : `${pr.reps} reps`}</div>
                  {pr.weight > 0 && <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280" }}>{pr.reps} reps</div>}
                </div>
              )}
            </div>
            <Sparkline data={trend} color={mc} />
            {projection ? (
              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <div style={{ flex: 1, background: mc + "15", border: `1px solid ${mc}33`, padding: "7px 10px" }}>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>En 3 meses</div>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 800, color: projection.proj3 > (pr ? (bw ? pr.reps : pr.weight) : 0) ? "#059669" : "#9ca3af" }}>{projection.trend3} {bw ? projection.proj3 + " reps" : projection.proj3 + " kg"}</div>
                </div>
                <div style={{ flex: 1, background: mc + "15", border: `1px solid ${mc}33`, padding: "7px 10px" }}>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>En 6 meses</div>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 800, color: projection.proj6 > (pr ? (bw ? pr.reps : pr.weight) : 0) ? "#2563eb" : "#9ca3af" }}>{bw ? projection.proj6 + " reps" : projection.proj6 + " kg"}</div>
                </div>
              </div>
            ) : trend.length > 0 ? (
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#4b5563", marginTop: 8 }}>Necesitas al menos 3 sesiones para proyectar la evolución.</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// ─── NUTRITION ─────────────────────────────────────────────────────────────────
function ProgressBar({ value, max, color }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ height: 10, background: "#1c2a44", overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, transition: "width 0.4s ease" }} />
    </div>
  );
}

// Consumo real de un dia: comidas programadas marcadas + entradas de comida libre.
// Factor de escalado del día: ajusta las raciones del plan para cuadrar con el objetivo de kcal.
function planDayKcalBase(dayMeals) { return dayMeals.reduce((a, k) => a + (MEALS[k] ? mealKcal(k) : 0), 0); }
function dayFactor(dayMeals, targetKcal) {
  const base = planDayKcalBase(dayMeals);
  return base > 0 ? Math.min(1.8, Math.max(0.55, targetKcal / base)) : 1;
}

function dayConsumed(date, foodLog, targetKcal) {
  const entry = (foodLog && foodLog[date]) || { planned: [], custom: [], overrides: {} };
  const dayMeals = WEEKLY_PLAN[planDayIndex(date)].meals;
  const ov = entry.overrides || {};
  const f = targetKcal ? dayFactor(dayMeals, targetKcal) : 1; // raciones del plan escaladas al objetivo
  let kcal = 0, protein = 0;
  (entry.planned || []).forEach(i => { const k = ov[i] || dayMeals[i]; if (k && MEALS[k]) { kcal += Math.round(mealKcal(k) * f); protein += Math.round(mealProtein(k) * f); } });
  (entry.custom || []).forEach(c => { kcal += Number(c.kcal) || 0; protein += Number(c.protein) || 0; }); // comida libre: valores absolutos
  return { kcal, protein };
}

function Ingredients({ mealKey, factor = 1 }) {
  const ing = factor === 1 ? MEALS[mealKey].ing : scaledMeal(mealKey, factor).ing;
  return (
    <div style={{ borderTop: "1px solid #1c2a44", padding: "8px 14px 10px", background: "#131d38" }}>
      {MEALS[mealKey].tip && <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#7c8aa5", marginBottom: 6, fontStyle: "italic" }}>{MEALS[mealKey].tip}</div>}
      {ing.map((ig, k) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: k < ing.length - 1 ? "1px solid #16213a" : "none" }}>
          <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#d1d5db" }}>{ig.n}</span>
          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, color: "#6b7280", flexShrink: 0, marginLeft: 10 }}>{ig.k} kcal{ig.p ? " · " + ig.p + "g P" : ""}</span>
        </div>
      ))}
    </div>
  );
}

function TargetsCard({ targets, label }) {
  return (
    <div style={{ background: "linear-gradient(90deg, #1e3a8a22 0%, #2563eb11 100%)", border: "1px solid #2563eb33", borderLeft: "3px solid #2563eb", padding: "12px 14px", marginBottom: 16 }}>
      <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Objetivos diarios · {label}</div>
      <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
        <div><span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 30, fontWeight: 800, color: "#fff" }}>{targets.kcal}</span><span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#9ca3af" }}> kcal</span></div>
        <div><span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 30, fontWeight: 800, color: "#f59e0b" }}>{targets.protein}</span><span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#9ca3af" }}> g proteína</span></div>
      </div>
      <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 4 }}>Rango {targets.kcalRange[0]}–{targets.kcalRange[1]} kcal · ~{targets.fat}g grasa · ~{targets.carbs}g carbos</div>
    </div>
  );
}

function NutritionScreen({ tab, foodLog, targets, goalLabel, suppLog, onToggleSupp, shopPrices, onSetShopPrice, onTogglePlanned, onAddCustom, onRemoveCustom, onDeleteDay, onSwapMeal }) {
  const [expanded, setExpanded] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [planView, setPlanView] = useState("semana");
  const [editPrices, setEditPrices] = useState(false);
  const [expandedDays, setExpandedDays] = useState(() => new Set([planDayIndex(todayStr())]));
  const [cName, setCName] = useState("");
  const [cKcal, setCKcal] = useState("");
  const [cProt, setCProt] = useState("");
  const [showDinners, setShowDinners] = useState(false);
  const [swapOpen, setSwapOpen] = useState(null);
  const [toast, setToast] = useState("");
  const toastRef = useRef(null);

  const flash = (msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(""), 1600);
  };

  const today = todayStr();
  const todayIdx = planDayIndex(today);
  const todayPlan = WEEKLY_PLAN[todayIdx];
  const entry = foodLog[today] || { planned: [], custom: [], overrides: {} };
  const planned = entry.planned || [];
  const custom = entry.custom || [];
  const overrides = entry.overrides || {};
  const effKey = (i) => overrides[i] || todayPlan.meals[i];
  const todayF = dayFactor(todayPlan.meals, targets.kcal); // raciones de hoy escaladas al objetivo
  const consumed = dayConsumed(today, foodLog, targets.kcal);
  const remainingKcal = targets.kcal - consumed.kcal;
  // Cena escalada (proporcional) para acercarse a lo que queda; factor acotado a raciones realistas.
  const targetForDinner = Math.max(300, remainingKcal);
  const dinnerSuggestions = dinnerPool()
    .map(k => {
      const base = mealKcal(k);
      const factor = Math.min(1.4, Math.max(0.6, targetForDinner / base));
      const sc = scaledMeal(k, factor);
      return { key: k, factor, ...sc, fit: Math.abs(1 - factor) };
    })
    .sort((a, b) => a.fit - b.fit);
  // Totales de un día del plan, escalados a su factor (≈ objetivo).
  const planTotalsScaled = (meals) => { const f = dayFactor(meals, targets.kcal); return meals.reduce((a, k) => ({ kcal: a.kcal + Math.round(mealKcal(k) * f), protein: a.protein + Math.round(mealProtein(k) * f) }), { kcal: 0, protein: 0 }); };
  const toggleExpand = (id) => setExpanded(p => p === id ? null : id);
  const effPrice = (it) => shopPrices && shopPrices[it.name] !== undefined ? Number(shopPrices[it.name]) : it.price;
  const weeklyCost = SHOPPING_LIST.reduce((a, c) => a + c.items.reduce((s, it) => s + effPrice(it), 0), 0);
  // Opciones para intercambiar una comida (mismo slot, excepto cenas que tienen su propio sugeridor).
  const swapOptions = (slot) => slot === "Cena" ? [] : Object.keys(MEALS).filter(k => MEALS[k].slot === slot);

  const submitCustom = () => {
    if (!cName.trim()) return;
    onAddCustom(today, { name: cName.trim(), kcal: Math.round(Number(cKcal) || 0), protein: Math.round(Number(cProt) || 0) });
    setCName(""); setCKcal(""); setCProt("");
    flash("✓ Añadido a hoy");
  };

  return (
    <div className="fade-in" style={{ padding: "0 16px 24px" }}>

      {/* ════ HOY ════ */}
      {tab === "hoy" && (
        <>
          <TargetsCard targets={targets} label={goalLabel} />
          <SectionHeader>{todayPlan.day} · {todayPlan.entreno}</SectionHeader>

          {/* Totales consumidos */}
          <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "14px", marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 600, color: "#d1d5db", textTransform: "uppercase", letterSpacing: 1 }}>Calorías consumidas</span>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, color: "#2563eb" }}>{consumed.kcal} / {targets.kcal} kcal</span>
            </div>
            <ProgressBar value={consumed.kcal} max={targets.kcal} color="#2563eb" />
            <div style={{ display: "flex", justifyContent: "space-between", margin: "12px 0 4px" }}>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 600, color: "#d1d5db", textTransform: "uppercase", letterSpacing: 1 }}>Proteína</span>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, color: "#f59e0b" }}>{consumed.protein} / {targets.protein} g</span>
            </div>
            <ProgressBar value={consumed.protein} max={targets.protein} color="#f59e0b" />
          </div>

          {/* Programado: marca lo que has comido */}
          <SectionHeader>Programado hoy</SectionHeader>
          {todayPlan.meals.map((planKey, i) => {
            const key = effKey(i);
            const m = MEALS[key];
            const done = planned.includes(i);
            const isOpen = expanded === "hoy-" + i;
            const opts = swapOptions(m.slot);
            const canSwap = opts.length > 1;
            const swapping = swapOpen === i;
            const sc = SLOT_COLORS[m.slot] || "#2563eb";
            return (
              <div key={i} style={{ background: sc + (done ? "22" : "10"), border: `1px solid ${sc}${done ? "66" : "33"}`, borderLeft: `4px solid ${sc}`, marginBottom: 10 }}>
                <div onClick={() => toggleExpand("hoy-" + i)} style={{ padding: "12px 14px", cursor: "pointer", display: "flex", gap: 12, alignItems: "center" }}>
                  <div onClick={(e) => { e.stopPropagation(); onTogglePlanned(today, i); }} style={{ width: 26, height: 26, flexShrink: 0, border: `2px solid ${sc}${done ? "" : "88"}`, background: done ? sc : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {done && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20,6 9,17 4,12" /></svg>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: sc, textTransform: "uppercase", letterSpacing: 1 }}>{m.slot}{overrides[i] && <span style={{ color: "#0891b2" }}> · cambiada</span>}</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>{m.name}</div>
                    <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#2563eb", marginTop: 2 }}>{isOpen ? "▲ ocultar ingredientes" : "▼ ver ingredientes"}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0, display: "flex", alignItems: "center", gap: 8 }}>
                    {canSwap && <button onClick={(e) => { e.stopPropagation(); setSwapOpen(swapping ? null : i); }} title="Cambiar comida" style={{ background: swapping ? "#0891b2" : "transparent", border: "1px solid #0891b266", color: swapping ? "#fff" : "#0891b2", width: 30, height: 30, cursor: "pointer", fontSize: 15, flexShrink: 0 }}>⇄</button>}
                    <div>
                      <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 800, color: "#fff" }}>{Math.round(mealKcal(key) * todayF)}</div>
                      <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280" }}>kcal</div>
                      <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, color: "#f59e0b" }}>{Math.round(mealProtein(key) * todayF)}g P</div>
                    </div>
                  </div>
                </div>
                {swapping && (
                  <div style={{ borderTop: "1px solid #1c2a44", padding: "8px 10px", background: "#131d38" }}>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, padding: "2px 4px 6px" }}>Cambiar {m.slot.toLowerCase()} por:</div>
                    {opts.map(ok => (
                      <button key={ok} onClick={() => { onSwapMeal(today, i, ok); setSwapOpen(null); flash("✓ " + MEALS[ok].name); }} style={{ width: "100%", textAlign: "left", background: ok === key ? "#0891b21c" : "transparent", border: "none", borderBottom: "1px solid #16213a", padding: "9px 6px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 600, color: ok === key ? "#0891b2" : "#e5e7eb" }}>{MEALS[ok].name}{ok === key ? " ✓" : ""}</span>
                        <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280", flexShrink: 0, marginLeft: 8 }}>{Math.round(mealKcal(ok) * todayF)} kcal · {Math.round(mealProtein(ok) * todayF)}g P</span>
                      </button>
                    ))}
                  </div>
                )}
                {isOpen && <Ingredients mealKey={key} factor={todayF} />}
              </div>
            );
          })}

          {/* Comida libre */}
          <SectionHeader accent="#059669">Comida libre</SectionHeader>
          {custom.map((c) => (
            <div key={c.id} style={{ background: "#1b2a48", border: "1px solid #253859", borderLeft: "3px solid #059669", padding: "10px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>{c.name}</div>
                <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af" }}>{c.kcal} kcal · {c.protein}g P</div>
              </div>
              <button onClick={() => onRemoveCustom(today, c.id)} title="Eliminar" style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", width: 28, height: 28, cursor: "pointer", flexShrink: 0 }}>✕</button>
            </div>
          ))}
          <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "12px 14px", marginBottom: 8 }}>
            <input value={cName} onChange={e => setCName(e.target.value)} placeholder="Qué has comido (ej. 2 tostadas con aceite)" style={{ width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "9px 12px", fontFamily: "'Barlow', sans-serif", fontSize: 14, marginBottom: 8 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <input type="number" inputMode="numeric" value={cKcal} onChange={e => setCKcal(e.target.value)} placeholder="kcal" style={{ flex: 1, minWidth: 0, width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "9px 4px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, textAlign: "center" }} />
              <input type="number" inputMode="numeric" value={cProt} onChange={e => setCProt(e.target.value)} placeholder="prot. g" style={{ flex: 1, minWidth: 0, width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "9px 4px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, textAlign: "center" }} />
              <button onClick={submitCustom} style={{ flexShrink: 0, background: "#059669", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, padding: "0 14px", cursor: "pointer" }}>Añadir</button>
            </div>
          </div>

          {/* Cena dinámica */}
          <SectionHeader accent="#0891b2">Cena dinámica</SectionHeader>
          {!showDinners ? (
            <button onClick={() => setShowDinners(true)} style={{ width: "100%", background: "#0891b21c", border: "1px solid #0891b266", color: "#0891b2", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "13px", cursor: "pointer", marginBottom: 8 }}>
              Sugerir cena según mi día →
            </button>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af", lineHeight: 1.4, flex: 1 }}>
                  {remainingKcal > 350 ? `Te quedan ~${remainingKcal} kcal. Cantidades ajustadas a tu día:` : "Ya vas servido. Cenas ligeras ajustadas:"}
                </span>
                <button onClick={() => setShowDinners(false)} style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "5px 9px", cursor: "pointer", flexShrink: 0, marginLeft: 8 }}>Ocultar</button>
              </div>
              {dinnerSuggestions.map((s, i) => {
                const proj = consumed.kcal + s.kcal;
                const open = expanded === "dinner-" + s.key;
                return (
                  <div key={s.key} style={{ background: "#1b2a48", border: "1px solid #253859", borderLeft: `3px solid ${i === 0 ? "#0891b2" : "#2c3d60"}`, marginBottom: 8 }}>
                    <div onClick={() => toggleExpand("dinner-" + s.key)} style={{ padding: "12px 14px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 700, color: "#fff" }}>{MEALS[s.key].name}{i === 0 && <span style={{ marginLeft: 8, fontSize: 9, color: "#0891b2", border: "1px solid #0891b266", padding: "1px 6px", letterSpacing: 1 }}>MEJOR ENCAJE</span>}</div>
                        <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af" }}>{s.kcal} kcal · {s.protein}g P · <span style={{ color: "#2563eb" }}>{open ? "▲ ocultar" : "▼ ver cantidades"}</span></div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); onAddCustom(today, { name: MEALS[s.key].name, kcal: s.kcal, protein: s.protein }); flash("✓ Cena añadida"); }} style={{ flexShrink: 0, background: "#0891b2", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, padding: "8px 12px", cursor: "pointer" }}>Cenar</button>
                    </div>
                    {open && (
                      <div style={{ borderTop: "1px solid #1c2a44", padding: "8px 14px 10px", background: "#131d38" }}>
                        {s.ing.map((ig, k) => (
                          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: k < s.ing.length - 1 ? "1px solid #16213a" : "none" }}>
                            <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#d1d5db" }}>{ig.n}</span>
                            <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, color: "#6b7280", flexShrink: 0, marginLeft: 10 }}>{ig.k} kcal{ig.p ? " · " + ig.p + "g P" : ""}</span>
                          </div>
                        ))}
                        <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 6 }}>Con esta cena el día quedaría en ~{proj} kcal.</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
          <SectionHeader accent="#7c3aed">Suplementos</SectionHeader>
          {(() => {
            const takenToday = suppLog[today] || [];
            const allTaken = SUPPLEMENTS.every(s => takenToday.includes(s.name));
            const pendingCount = SUPPLEMENTS.filter(s => !takenToday.includes(s.name)).length;
            return (
              <>
                {!allTaken && (
                  <div style={{ background: "#f59e0b18", border: "1px solid #f59e0b44", borderLeft: "4px solid #f59e0b", padding: "10px 14px", marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 16 }}>💊</span>
                    <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#fcd34d" }}>
                      {pendingCount === SUPPLEMENTS.length ? "No has tomado ningún suplemento hoy." : `Te faltan ${pendingCount} suplemento${pendingCount > 1 ? "s" : ""} por tomar hoy.`}
                    </span>
                  </div>
                )}
                {SUPPLEMENTS.map((s, i) => {
                  const done = takenToday.includes(s.name);
                  return (
                    <div key={i} onClick={() => onToggleSupp(today, s.name)} style={{ background: done ? "#7c3aed25" : "#7c3aed10", border: `1px solid ${done ? "#7c3aed66" : "#7c3aed33"}`, borderLeft: `4px solid #7c3aed`, padding: "10px 14px", marginBottom: 8, cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 24, height: 24, flexShrink: 0, border: `2px solid ${done ? "#7c3aed" : "#7c3aed66"}`, background: done ? "#7c3aed" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {done && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20,6 9,17 4,12" /></svg>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>{s.name}</div>
                        <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#c4b5fd" }}>{s.dose}</div>
                        <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280" }}>{s.note}</div>
                      </div>
                      {done && <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#7c3aed", flexShrink: 0 }}>✓ Tomado</span>}
                    </div>
                  );
                })}
              </>
            );
          })()}
        </>
      )}

      {/* ════ PLAN ════ */}
      {tab === "plan" && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            <button onClick={() => setPlanView("semana")} style={{ flex: 1, padding: "8px 4px", background: planView === "semana" ? "#2563eb" : "transparent", border: "1px solid #253859", color: planView === "semana" ? "#fff" : "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Semana</button>
            <button onClick={() => setPlanView("compra")} style={{ flex: 1, padding: "8px 4px", background: planView === "compra" ? "#2563eb" : "transparent", border: "1px solid #253859", color: planView === "compra" ? "#fff" : "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Compra</button>
          </div>

          {planView === "semana" && (
            <>
              {WEEKLY_PLAN.map((d, di) => {
                const t = planTotalsScaled(d.meals);
                const dF = dayFactor(d.meals, targets.kcal);
                const isToday = di === todayIdx;
                const isTrain = d.entreno.includes("Full Body");
                const isFlex = d.entreno === "Flexible";
                const accent = isTrain ? "#2563eb" : isFlex ? "#f59e0b" : "#0891b2";
                const badge = isTrain ? "ENTRENO" : isFlex ? "FLEXIBLE" : "DESCANSO";
                const isDayOpen = expandedDays.has(di);
                const toggleDay = () => setExpandedDays(prev => {
                  const s = new Set(prev);
                  s.has(di) ? s.delete(di) : s.add(di);
                  return s;
                });
                return (
                  <div key={di} style={{ background: "#1b2a48", border: "1px solid " + (isToday ? accent : "#253859"), borderLeft: "4px solid " + accent, marginBottom: 10, boxShadow: isToday ? "0 0 0 1px " + accent + "55" : "none" }}>
                    <div onClick={toggleDay} style={{ padding: "10px 14px", background: accent + (isToday ? "33" : "1c"), display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff", textTransform: "uppercase", letterSpacing: 0.5 }}>{d.day}</span>
                        <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 9, fontWeight: 700, color: accent, background: "#0d1629", border: "1px solid " + accent + "66", padding: "2px 6px", letterSpacing: 1, whiteSpace: "nowrap" }}>{badge}</span>
                        {isToday && <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 9, fontWeight: 700, color: "#0d1629", background: accent, padding: "2px 6px", letterSpacing: 1 }}>HOY</span>}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, color: "#fff", textAlign: "right" }}>{t.kcal}<span style={{ fontSize: 9, color: "#9ca3af" }}> kcal</span> · <span style={{ color: "#f59e0b" }}>{t.protein}g</span></div>
                        <span style={{ color: accent, fontSize: 12 }}>{isDayOpen ? "▲" : "▼"}</span>
                      </div>
                    </div>
                    {isDayOpen && d.meals.map((key, i) => {
                      const m = MEALS[key];
                      const sc = SLOT_COLORS[m.slot] || "#2563eb";
                      const id = "sem-" + di + "-" + i;
                      const isOpen = expanded === id;
                      return (
                        <div key={i} style={{ borderTop: "1px solid " + sc + "22" }}>
                          <div onClick={() => toggleExpand(id)} style={{ padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, cursor: "pointer" }}>
                            <div style={{ minWidth: 0 }}>
                              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: sc, textTransform: "uppercase", letterSpacing: 1 }}>{m.slot}</span>
                              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 600, color: "#e5e7eb" }}>{m.name} <span style={{ color: sc, fontSize: 11 }}>{isOpen ? "▲" : "▼"}</span></div>
                            </div>
                            <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#6b7280", flexShrink: 0, textAlign: "right" }}>{Math.round(mealKcal(key) * dF)} kcal<br />{Math.round(mealProtein(key) * dF)}g P</div>
                          </div>
                          {isOpen && <Ingredients mealKey={key} factor={dF} />}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              <div style={{ background: "#1b2a48", border: "1px solid #253859", borderLeft: "3px solid #f59e0b", padding: "10px 14px", marginTop: 4 }}>
                <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#9ca3af", lineHeight: 1.6 }}>✅ Raciones ajustadas a tu objetivo de {targets.kcal} kcal (toca un día para ver los platos). {TOMATO_NOTE}</div>
              </div>
            </>
          )}

          {planView === "compra" && (
            <>
              <div style={{ background: "#1b2a48", border: "1px solid #253859", borderLeft: "3px solid #059669", padding: "12px 14px", marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Compra semanal aprox.</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 28, fontWeight: 800, color: "#fff" }}>{weeklyCost.toFixed(0)} €</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>≈ Mensual</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#059669" }}>{(weeklyCost * 4.3).toFixed(0)} €</div>
                    <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280" }}>de 400 € (hogar)</div>
                  </div>
                </div>
              </div>
              <button onClick={() => setEditPrices(p => !p)} style={{ width: "100%", background: editPrices ? "#2563eb22" : "transparent", border: `1px solid ${editPrices ? "#2563eb" : "#253859"}`, color: editPrices ? "#fff" : "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "9px", cursor: "pointer", marginBottom: 14 }}>
                {editPrices ? "✓ Guardar precios" : "✏ Editar precios"}
              </button>
              {SHOPPING_LIST.map((cat, ci) => {
                const subtotal = cat.items.reduce((s, it) => s + effPrice(it), 0);
                return (
                  <div key={ci} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, color: MUSCLE_COLORS[Object.keys(MUSCLE_COLORS)[ci]] || "#2563eb", textTransform: "uppercase", letterSpacing: 1 }}>{cat.cat}</span>
                      <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, color: "#6b7280" }}>{subtotal.toFixed(2)} €</span>
                    </div>
                    {cat.items.map((it, ii) => (
                      <div key={ii} style={{ background: "#1b2a48", border: "1px solid #253859", padding: "8px 12px", marginBottom: 4, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 13, color: "#d1d5db", flex: 1, minWidth: 0 }}>{it.name}</span>
                        {editPrices ? (
                          <input type="number" inputMode="decimal" step="0.1" value={effPrice(it).toFixed(2)} onChange={e => onSetShopPrice(it.name, parseFloat(e.target.value) || 0)} style={{ width: 64, background: "#131d38", border: "1px solid #2563eb55", color: "#fff", padding: "4px 6px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textAlign: "right" }} />
                        ) : (
                          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 600, color: shopPrices[it.name] !== undefined ? "#2563eb" : "#9ca3af", flexShrink: 0 }}>{effPrice(it).toFixed(2)} €</span>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </>
          )}
        </>
      )}

      {/* ════ HISTORIAL ════ */}
      {tab === "history" && (() => {
        const dates = Object.keys(foodLog).filter(d => { const e = foodLog[d]; return (e && ((e.planned && e.planned.length) || (e.custom && e.custom.length))); }).sort().reverse();
        return (
          <>
            <SectionHeader>Historial de comidas</SectionHeader>
            {dates.length === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 13, padding: "20px 0" }}>Marca comidas o añade comida libre y aparecerán aquí.</div>}
            {dates.map(d => {
              const c = dayConsumed(d, foodLog, targets.kcal);
              const e = foodLog[d];
              const plannedNames = (e.planned || []).map(i => { const k = (e.overrides && e.overrides[i]) || WEEKLY_PLAN[planDayIndex(d)].meals[i]; return k && MEALS[k] ? MEALS[k].name : null; }).filter(Boolean);
              const hit = c.kcal >= targets.kcal * 0.9;
              return (
                <div key={d} style={{ background: "#1b2a48", border: "1px solid " + (confirmDel === d ? "#dc262666" : "#253859"), borderLeft: "3px solid " + (hit ? "#059669" : "#2563eb"), marginBottom: 12 }}>
                  <div style={{ padding: "12px 14px", borderBottom: "1px solid #253859", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, fontWeight: 700, color: "#fff", flex: 1, minWidth: 0 }}>{formatDate(d)}</div>
                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", flexShrink: 0 }}>{c.kcal}<span style={{ fontSize: 10, color: "#9ca3af" }}> kcal</span> · <span style={{ color: "#f59e0b" }}>{c.protein}g</span></div>
                    {confirmDel === d ? (
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button onClick={() => { onDeleteDay(d); setConfirmDel(null); }} style={{ background: "#dc2626", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "6px 9px", cursor: "pointer" }}>Borrar</button>
                        <button onClick={() => setConfirmDel(null)} style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "6px 9px", cursor: "pointer" }}>No</button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmDel(d)} title="Eliminar día" style={{ background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                      </button>
                    )}
                  </div>
                  <div style={{ padding: "10px 14px", display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {plannedNames.map((n, i) => <span key={"p" + i} style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 600, color: "#9ca3af", background: "#1c2a44", border: "1px solid #2c3d60", padding: "2px 8px" }}>{n}</span>)}
                    {(e.custom || []).map((c2) => <span key={c2.id} style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 600, color: "#6ee7b7", background: "#05966911", border: "1px solid #05966944", padding: "2px 8px" }}>{c2.name}</span>)}
                  </div>
                </div>
              );
            })}
          </>
        );
      })()}

      {/* ════ PROGRESO ════ */}
      {tab === "progress" && (() => {
        const days = [];
        for (let i = 13; i >= 0; i--) { const dt = new Date(); dt.setDate(dt.getDate() - i); days.push(dt.toISOString().split("T")[0]); }
        const series = days.map(d => ({ date: d, ...dayConsumed(d, foodLog, targets.kcal) }));
        const logged = series.filter(s => s.kcal > 0);
        const avgK = logged.length ? Math.round(logged.reduce((a, s) => a + s.kcal, 0) / logged.length) : 0;
        const avgP = logged.length ? Math.round(logged.reduce((a, s) => a + s.protein, 0) / logged.length) : 0;
        const maxBar = Math.max(targets.kcal, ...series.map(s => s.kcal)) * 1.05;
        const targetPct = (targets.kcal / maxBar) * 100;
        return (
          <>
            <SectionHeader>Media (días registrados)</SectionHeader>
            <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              <StatBox label="kcal / dia" value={avgK || "—"} sub={"objetivo " + targets.kcal} accent="#2563eb" />
              <StatBox label="proteina / dia" value={avgP ? avgP + "g" : "—"} sub={"objetivo " + targets.protein + "g"} accent="#f59e0b" />
              <StatBox label="dias log" value={logged.length} sub={"de 14"} accent="#7c3aed" />
            </div>

            <SectionHeader>Calorías · últimos 14 días</SectionHeader>
            <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "14px 12px 8px" }}>
              <div style={{ position: "relative", height: 130, display: "flex", alignItems: "flex-end", gap: 3 }}>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: targetPct + "%", borderTop: "1px dashed #f59e0b88", zIndex: 1 }}>
                  <span style={{ position: "absolute", right: 0, top: -14, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 9, color: "#f59e0b" }}>obj {targets.kcal}</span>
                </div>
                {series.map((s, i) => {
                  const h = maxBar ? (s.kcal / maxBar) * 100 : 0;
                  const hit = s.kcal >= targets.kcal * 0.9;
                  return <div key={i} title={formatDate(s.date) + ": " + s.kcal + " kcal"} style={{ flex: 1, height: h + "%", minHeight: s.kcal > 0 ? 3 : 0, background: hit ? "#059669" : s.kcal > 0 ? "#2563eb" : "#1c2a44", borderRadius: "1px 1px 0 0" }} />;
                })}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563" }}>
                <span>hace 14d</span><span>hoy</span>
              </div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563", marginTop: 4 }}>
                <span style={{ color: "#059669" }}>■</span> en objetivo &nbsp;<span style={{ color: "#2563eb" }}>■</span> por debajo &nbsp;<span style={{ color: "#1c2a44" }}>■</span> sin registro
              </div>
            </div>
            {logged.length === 0 && <div style={{ color: "#555", fontFamily: "'Barlow', sans-serif", fontSize: 12, marginTop: 10 }}>Registra tus comidas unos días para ver la tendencia.</div>}

            <SectionHeader>Proteína · últimos 14 días</SectionHeader>
            <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "14px 12px 8px" }}>
              <div style={{ position: "relative", height: 110, display: "flex", alignItems: "flex-end", gap: 3 }}>
                {(() => {
                  const maxP = Math.max(targets.protein, ...series.map(s => s.protein)) * 1.05;
                  const tPct = (targets.protein / maxP) * 100;
                  return (<>
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: tPct + "%", borderTop: "1px dashed #f59e0b88", zIndex: 1 }}>
                      <span style={{ position: "absolute", right: 0, top: -14, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 9, color: "#f59e0b" }}>obj {targets.protein}g</span>
                    </div>
                    {series.map((s, i) => {
                      const h = maxP ? (s.protein / maxP) * 100 : 0;
                      const hit = s.protein >= targets.protein * 0.9;
                      return <div key={i} title={formatDate(s.date) + ": " + s.protein + "g P"} style={{ flex: 1, height: h + "%", minHeight: s.protein > 0 ? 3 : 0, background: hit ? "#f59e0b" : s.protein > 0 ? "#7c3aed" : "#1c2a44", borderRadius: "1px 1px 0 0" }} />;
                    })}
                  </>);
                })()}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563" }}>
                <span>hace 14d</span><span>hoy</span>
              </div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563", marginTop: 4 }}>
                <span style={{ color: "#f59e0b" }}>■</span> en objetivo &nbsp;<span style={{ color: "#7c3aed" }}>■</span> por debajo
              </div>
            </div>
          </>
        );
      })()}

      {toast && (
        <div className="toast" style={{ position: "fixed", bottom: 92, left: "50%", transform: "translateX(-50%)", background: "#059669", color: "#fff", padding: "10px 20px", borderRadius: 2, zIndex: 60, fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, letterSpacing: 0.5, boxShadow: "0 4px 16px rgba(0,0,0,0.5)", pointerEvents: "none", whiteSpace: "nowrap" }}>{toast}</div>
      )}

    </div>
  );
}


// ─── NAV + HUB ───────────────────────────────────────────────────────────────
function NavIcon({ icon, label, active, alert, onClick }) {
  return (
    <button onClick={onClick} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "8px 2px", background: "none", border: "none", cursor: "pointer", gap: 3, borderTop: active ? "2px solid #2563eb" : "2px solid transparent", position: "relative" }}>
      <span style={{ fontSize: 19, opacity: active ? 1 : 0.6 }}>{icon}</span>
      {alert && <span style={{ position: "absolute", top: 6, right: "calc(50% - 14px)", width: 7, height: 7, borderRadius: "50%", background: "#f59e0b", border: "1px solid #0d1629" }} />}
      <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 9.5, fontWeight: active ? 700 : 400, color: active ? "#2563eb" : "#4b5563", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</span>
    </button>
  );
}

function Hub({ history, currentWeight, goalWeight, goalLabel, targets, foodLog, suppLog, storageOk, onConfig, onData, onPick }) {
  const today = todayStr();
  const consumed = dayConsumed(today, foodLog || {}, (targets && targets.kcal) || 2700);
  const takenSupps = ((suppLog && suppLog[today]) || []).length;
  const sortedH = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const lastSession = sortedH[0] || null;
  const daysSince = lastSession ? Math.max(0, Math.floor((Date.now() - new Date(lastSession.date + "T12:00:00").getTime()) / 86400000)) : null;
  const mondayDate = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0,0,0,0); return d; };
  const sessionsThisWeek = history.filter(s => new Date(s.date + "T12:00:00") >= mondayDate()).length;
  const streak = getWeekStreak(history);
  const todayPlan = WEEKLY_PLAN[planDayIndex(today)];
  const isTrain = todayPlan.entreno.includes("Full Body");
  const isFlex = todayPlan.entreno === "Flexible";
  const dayAccent = isTrain ? "#2563eb" : isFlex ? "#f59e0b" : "#0891b2";
  const kcalPct = targets ? Math.min(100, Math.round(consumed.kcal / targets.kcal * 100)) : 0;
  const protPct = targets ? Math.min(100, Math.round(consumed.protein / targets.protein * 100)) : 0;
  const MiniBar = ({ pct, accent }) => (
    <div style={{ height: 3, background: "#1c2a44", marginTop: 4, borderRadius: 2 }}>
      <div style={{ width: pct + "%", height: "100%", background: accent, borderRadius: 2, transition: "width 0.4s" }} />
    </div>
  );
  const Big = ({ title, accent, onClick }) => (
    <button onClick={onClick} style={{ flex: 1, background: "linear-gradient(135deg, " + accent + "30 0%, #1b2a48 65%)", border: "1px solid " + accent + "66", borderLeft: "5px solid " + accent, padding: "32px 22px", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, color: "#fff" }}>
      <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 28, fontWeight: 900, color: "#fff", textTransform: "uppercase", letterSpacing: 1, minWidth: 0 }}>{title}</span>
      <span style={{ flexShrink: 0, fontSize: 26, fontWeight: 800, color: accent, lineHeight: 1 }}>→</span>
    </button>
  );
  return (
    <div className="fade-in" style={{ padding: "12px 16px 24px" }}>
      <div style={{ background: "linear-gradient(90deg, #1e3a8a22, #2563eb11)", border: "1px solid #2563eb33", borderLeft: "3px solid #2563eb", padding: "12px 16px", marginBottom: 10 }}>
        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Objetivo</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 2 }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff" }}>{goalLabel}</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 800, color: "#2563eb" }}>{currentWeight} → {goalWeight} kg</div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
        <div style={{ background: dayAccent + "20", border: "1px solid " + dayAccent + "44", borderLeft: "4px solid " + dayAccent, padding: "12px 12px 10px" }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: dayAccent, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Hoy · {todayPlan.day}</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>{todayPlan.entreno}</div>
          <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 3 }}>
            {daysSince === null ? "Sin sesiones aún" : daysSince === 0 ? "Entrenaste hoy ✓" : "Última hace " + daysSince + "d"} · {sessionsThisWeek} esta sem.
          </div>
        </div>
        <div style={{ background: "#f59e0b20", border: "1px solid #f59e0b44", borderLeft: "4px solid #f59e0b", padding: "12px 12px 10px" }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#f59e0b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Peso actual</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 24, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{currentWeight} <span style={{ fontSize: 12, color: "#6b7280" }}>kg</span></div>
          <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 3 }}>Meta {goalWeight} kg · racha {streak} {streak === 1 ? "sem" : "sems"}</div>
        </div>
        <div style={{ background: "#2563eb20", border: "1px solid #2563eb44", borderLeft: "4px solid #2563eb", padding: "12px 12px 8px" }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#2563eb", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Kcal hoy</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{consumed.kcal} <span style={{ fontSize: 11, color: "#6b7280" }}>/ {targets ? targets.kcal : "—"}</span></div>
          <MiniBar pct={kcalPct} accent="#2563eb" />
          <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 3 }}>{kcalPct}% del objetivo</div>
        </div>
        <div style={{ background: "#05966920", border: "1px solid #05966944", borderLeft: "4px solid #059669", padding: "12px 12px 8px" }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 10, color: "#059669", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Proteína hoy</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{consumed.protein}g <span style={{ fontSize: 11, color: "#6b7280" }}>/ {targets ? targets.protein : "—"}g</span></div>
          <MiniBar pct={protPct} accent="#059669" />
          <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginTop: 3 }}>{takenSupps}/{SUPPLEMENTS.length} suplementos tomados</div>
        </div>
      </div>
      <button onClick={onConfig} style={{ width: "100%", background: "transparent", border: "1px solid #2c3d60", color: "#9ca3af", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "11px", cursor: "pointer", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        Configurar objetivo y calorías
      </button>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={onData} style={{ flex: 1, background: "transparent", border: "1px solid #2c3d60", color: "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, padding: "9px 4px", cursor: "pointer" }}>Backup / Restaurar</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Big title="Entrenamiento" accent="#2563eb" onClick={() => onPick("training")} />
        <Big title="Nutrición" accent="#059669" onClick={() => onPick("nutrition")} />
      </div>
      <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 8, fontFamily: "'Barlow', sans-serif", fontSize: 11 }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: storageOk === null ? "#6b7280" : storageOk ? "#059669" : "#dc2626", flexShrink: 0 }} />
        <span style={{ color: storageOk === false ? "#fca5a5" : "#9ca3af" }}>
          {storageOk === null ? "Comprobando guardado…" : storageOk ? "Guardado automático activo" : "Sin guardado (modo previa). Abre la app publicada en el navegador."}
        </span>
      </div>
    </div>
  );
}

function DataModal({ exportJson, onImport, onClose }) {
  const [view, setView] = useState("export");
  const [importText, setImportText] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(exportJson).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => {});
    }
    const ta = document.getElementById("fittrack-export-ta");
    if (ta) { ta.select(); document.execCommand("copy"); setCopied(true); setTimeout(() => setCopied(false), 1800); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000bb", zIndex: 70, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div className="slide-up" style={{ background: "#131d38", width: "100%", maxWidth: 480, maxHeight: "88vh", display: "flex", flexDirection: "column", border: "1px solid #253859", borderBottom: "none" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid #253859", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", textTransform: "uppercase", letterSpacing: 1 }}>Backup / Restaurar</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 22 }}>✕</button>
        </div>
        <div style={{ display: "flex", borderBottom: "1px solid #253859" }}>
          {["export", "import"].map(v => (
            <button key={v} onClick={() => setView(v)} style={{ flex: 1, padding: "10px", background: view === v ? "#253859" : "transparent", border: "none", color: view === v ? "#fff" : "#6b7280", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer", borderBottom: view === v ? "2px solid #2563eb" : "2px solid transparent" }}>
              {v === "export" ? "Exportar (copiar)" : "Importar (pegar)"}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, padding: "14px 16px", overflowY: "auto" }}>
          {view === "export" ? (
            <>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#9ca3af", marginBottom: 10, lineHeight: 1.5 }}>Copia este texto y guárdalo en un lugar seguro (notas, email, etc). Para restaurar, pégalo en la pestaña "Importar".</div>
              <textarea id="fittrack-export-ta" readOnly value={exportJson} style={{ width: "100%", boxSizing: "border-box", height: 160, background: "#1b2a48", border: "1px solid #2c3d60", color: "#6ee7b7", fontFamily: "monospace", fontSize: 10, padding: 10, resize: "none" }} onClick={e => e.target.select()} />
              <button onClick={handleCopy} style={{ width: "100%", marginTop: 10, padding: "13px", background: copied ? "#059669" : "#2563eb", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2, cursor: "pointer" }}>
                {copied ? "✓ Copiado" : "Copiar todo"}
              </button>
            </>
          ) : (
            <>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#9ca3af", marginBottom: 10, lineHeight: 1.5 }}>Pega aquí el texto que copiaste antes con "Exportar". Se restaurarán todos tus entrenos, comidas, peso y configuración.</div>
              <textarea value={importText} onChange={e => setImportText(e.target.value)} placeholder='Pega aquí el JSON exportado...' style={{ width: "100%", boxSizing: "border-box", height: 160, background: "#1b2a48", border: "1px solid #2c3d60", color: "#fff", fontFamily: "monospace", fontSize: 10, padding: 10, resize: "none" }} />
              <button onClick={() => onImport(importText)} disabled={!importText.trim()} style={{ width: "100%", marginTop: 10, padding: "13px", background: importText.trim() ? "#2563eb" : "#253859", border: "none", color: importText.trim() ? "#fff" : "#4b5563", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2, cursor: importText.trim() ? "pointer" : "default" }}>
                Restaurar datos
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfigModal({ currentWeight, config, onSave, onClose }) {
  const [gw, setGw] = useState(String(config.goalWeight));
  const [months, setMonths] = useState(Math.max(1, Math.round(config.weeks / 4.345)));
  const [age, setAge] = useState(config.age || 27);
  const [height, setHeight] = useState(config.height || 175);
  const [activity, setActivity] = useState(config.activity || 1.45);
  const weeks = Math.max(1, Math.round(months * 4.345));
  const goalNum = parseFloat(String(gw).replace(",", ".")) || currentWeight;
  const t = computeTargets(currentWeight, goalNum, weeks, { age, height, activity });
  const rate = t.ratePerWeek;
  const aggressive = (t.dir === "bulk" && rate > 0.55) || (t.dir === "cut" && rate < -0.95);
  const ACTIVITIES = [
    { label: "Sedentario", sub: "Sin ejercicio habitual", val: 1.30 },
    { label: "Ligero", sub: "Oficina + 2-4 días/sem", val: 1.45 },
    { label: "Moderado", sub: "Trabajo activo o 5 días/sem", val: 1.55 },
    { label: "Muy activo", sub: "Entreno diario", val: 1.72 },
  ];
  const row = { display: "flex", justifyContent: "space-between", padding: "4px 0", fontFamily: "'Barlow', sans-serif", fontSize: 13, color: "#d1d5db" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000bb", zIndex: 70, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div className="slide-up" style={{ background: "#131d38", width: "100%", maxWidth: 480, maxHeight: "92vh", overflowY: "auto", border: "1px solid #253859", borderBottom: "none" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "16px", borderBottom: "1px solid #253859", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#131d38" }}>
          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#fff", textTransform: "uppercase", letterSpacing: 1 }}>Configurar objetivo</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 22 }}>✕</button>
        </div>

        <div style={{ padding: "16px" }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Peso actual</div>
              <div style={{ background: "#1b2a48", border: "1px solid #253859", padding: "10px 12px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, color: "#9ca3af" }}>{currentWeight} kg</div>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563", marginTop: 3 }}>Se actualiza al pesarte en Progreso</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Peso objetivo</div>
              <input type="number" inputMode="decimal" value={gw} onChange={e => setGw(e.target.value)} style={{ width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2563eb66", color: "#fff", padding: "10px 12px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800 }} />
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 9, color: "#4b5563", marginTop: 3 }}>En kg</div>
            </div>
          </div>

          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Perfil</div>
          <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginBottom: 3 }}>Edad (años)</div>
              <input type="number" inputMode="numeric" value={age} onChange={e => setAge(Number(e.target.value) || 27)} style={{ width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "9px 10px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, textAlign: "center" }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginBottom: 3 }}>Altura (cm)</div>
              <input type="number" inputMode="numeric" value={height} onChange={e => setHeight(Number(e.target.value) || 175)} style={{ width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "9px 10px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 18, fontWeight: 700, textAlign: "center" }} />
            </div>
          </div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Nivel de actividad</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 18 }}>
            {ACTIVITIES.map(a => (
              <button key={a.val} onClick={() => setActivity(a.val)} style={{ background: activity === a.val ? "#2563eb22" : "transparent", border: `1px solid ${activity === a.val ? "#2563eb" : "#2c3d60"}`, borderLeft: `3px solid ${activity === a.val ? "#2563eb" : "#2c3d60"}`, padding: "9px 12px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, color: activity === a.val ? "#fff" : "#9ca3af" }}>{a.label}</div>
                  <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280" }}>{a.sub}</div>
                </div>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, color: activity === a.val ? "#2563eb" : "#4b5563" }}>×{a.val}</span>
              </button>
            ))}
          </div>

          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Plazo</div>
          <select value={months} onChange={e => setMonths(Number(e.target.value))} style={{ width: "100%", boxSizing: "border-box", background: "#131d38", border: "1px solid #2c3d60", color: "#fff", padding: "12px 14px", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 700, cursor: "pointer", marginBottom: 18 }}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m} style={{ background: "#131d38" }}>{m} {m === 1 ? "mes" : "meses"}</option>
            ))}
          </select>

          {/* Previsualización del cálculo */}
          <div style={{ background: "linear-gradient(90deg, #1e3a8a22 0%, #2563eb11 100%)", border: "1px solid #2563eb33", borderLeft: "3px solid #2563eb", padding: "14px", marginBottom: 14 }}>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 }}>Objetivo calculado · {GOAL_LABEL[t.dir]}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4, marginBottom: 8 }}>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 38, fontWeight: 900, color: "#fff" }}>{t.kcal}</span>
              <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: 13, color: "#9ca3af" }}>kcal / día</span>
            </div>
            <div style={row}><span>Proteína</span><span style={{ color: "#f59e0b", fontWeight: 700 }}>{t.protein} g</span></div>
            <div style={row}><span>Grasa</span><span style={{ color: "#fff" }}>{t.fat} g</span></div>
            <div style={row}><span>Carbohidratos</span><span style={{ color: "#fff" }}>{t.carbs} g</span></div>
            <div style={{ borderTop: "1px solid #253859", margin: "8px 0" }} />
            <div style={row}><span>Mantenimiento (TDEE)</span><span>{t.tdee} kcal</span></div>
            <div style={row}><span>{t.daily >= 0 ? "Superávit" : "Déficit"}</span><span style={{ color: t.daily >= 0 ? "#059669" : "#f59e0b" }}>{t.daily >= 0 ? "+" : ""}{t.daily} kcal/día</span></div>
            <div style={row}><span>Ritmo</span><span>{rate >= 0 ? "+" : ""}{rate.toFixed(2)} kg/sem</span></div>
          </div>

          {aggressive && <div style={{ background: "#2a1a0e", border: "1px solid #f59e0b55", padding: "10px 12px", marginBottom: 10, fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#fcd34d", lineHeight: 1.5 }}>⚠ Ritmo agresivo. {t.dir === "bulk" ? "Ganar tan rápido suele añadir bastante grasa; considera más plazo para un volumen limpio." : "Un déficit tan alto puede costarte músculo; considera alargar el plazo."}</div>}
          {t.capped && <div style={{ background: "#1a0e0e", border: "1px solid #dc262655", padding: "10px 12px", marginBottom: 10, fontFamily: "'Barlow', sans-serif", fontSize: 12, color: "#fca5a5", lineHeight: 1.5 }}>El ajuste diario se ha limitado por seguridad, así que el ritmo real será algo más lento que el objetivo marcado.</div>}

          <div style={{ fontFamily: "'Barlow', sans-serif", fontSize: 10, color: "#6b7280", marginBottom: 14, lineHeight: 1.5 }}>Cálculo: Mifflin-St Jeor → gasto diario (×1,45) → ajuste por ritmo (~7700 kcal/kg). Todo el plan de comidas se reescala a estas calorías. Revisa la tendencia de peso cada 1-2 semanas y ajusta.</div>

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={onClose} style={{ flex: 1, padding: "14px", background: "transparent", border: "1px solid #2c3d60", color: "#9ca3af", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, cursor: "pointer" }}>Cancelar</button>
            <button onClick={() => onSave({ goalWeight: Math.round(goalNum * 10) / 10, weeks, age, height, activity })} style={{ flex: 2, padding: "14px", background: "#2563eb", border: "none", color: "#fff", fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 800, textTransform: "uppercase", letterSpacing: 2, cursor: "pointer" }}>Guardar y recalcular</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// APP ROOT
// ══════════════════════════════════════════════════════════════════════════════
const STORAGE_KEY = "fittrack:history:v1";
const MEALS_KEY = "fittrack:meals:v1";       // legado (formato antiguo)
const FOOD_KEY = "fittrack:foodlog:v2";       // legado v2 (claves separadas)
const WEIGHT_KEY = "fittrack:weight:v1";       // legado
const DATA_KEY = "fittrack:data:v2";           // actual: todo junto en una clave

export default function App() {
  const [section, setSection] = useState("hub");       // hub | training | nutrition
  const [trainingTab, setTrainingTab] = useState("dashboard"); // dashboard|workout|history|progress
  const [nutritionTab, setNutritionTab] = useState("hoy");     // hoy|plan|history|progress

  // Scroll al inicio al cambiar de sección o pestaña
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [section, trainingTab, nutritionTab]);
  const [history, setHistory] = useState(SAMPLE_HISTORY);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [foodLog, setFoodLog] = useState({});
  const [suppLog, setSuppLog] = useState({});
  const [shopPrices, setShopPrices] = useState({}); // { itemName: priceOverride }          // { date: { planned:[idx], custom:[{id,name,kcal,protein}] } }
  const [weightLog, setWeightLog] = useState([]);
  const [config, setConfig] = useState({ goalWeight: GOAL_WEIGHT, weeks: 17, age: 27, height: 175, activity: 1.45 });
  const [showConfig, setShowConfig] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(null); // null=comprobando, true/false

  // Carga: 1) prueba real de escritura/lectura, 2) carga datos (clave única + migración).
  useEffect(() => {
    (async () => {
      // 1) Probe: comprueba que window.storage existe y hace ida y vuelta.
      let ok = false;
      try {
        if (typeof window !== "undefined" && window.storage) {
          await _store.set("fittrack:__probe", "ok");
          const p = await _store.get("fittrack:__probe");
          ok = !!(p && p.value === "ok");
        }
      } catch (e) { ok = false; }
      setStorageOk(ok);

      // 2) Cargar datos (solo si el almacenamiento responde).
      if (ok) {
        let got = false;
        try {
          const r = await _store.get(DATA_KEY, false);
          if (r && r.value) {
            const d = JSON.parse(r.value);
            if (Array.isArray(d.history)) setHistory(d.history);
            if (d.foodLog && typeof d.foodLog === "object") setFoodLog(d.foodLog);
            if (Array.isArray(d.weightLog)) setWeightLog(d.weightLog);
            if (d.suppLog && typeof d.suppLog === "object") setSuppLog(d.suppLog);
            if (d.shopPrices && typeof d.shopPrices === "object") setShopPrices(d.shopPrices);
            if (d.config && d.config.goalWeight) setConfig({ goalWeight: d.config.goalWeight, weeks: d.config.weeks || 17, age: d.config.age || 27, height: d.config.height || 175, activity: d.config.activity || 1.45 });
            got = true;
          }
        } catch (e) { /* clave nueva aún no existe */ }
        if (!got) {
          try { const r = await _store.get(STORAGE_KEY); if (r && r.value) setHistory(JSON.parse(r.value)); } catch (e) {}
          try { const r = await _store.get(FOOD_KEY); if (r && r.value) setFoodLog(JSON.parse(r.value)); } catch (e) {}
          try { const r = await _store.get(WEIGHT_KEY); if (r && r.value) setWeightLog(JSON.parse(r.value)); } catch (e) {}
        }
      }
      setLoaded(true);
    })();
  }, []);

  // Guardado: todo en una sola clave, en cada cambio (si el almacenamiento responde).
  useEffect(() => {
    if (!loaded || !storageOk) return;
    (async () => {
      try { await _store.set(DATA_KEY, JSON.stringify({ history, foodLog, weightLog, config, suppLog, shopPrices }), false); } catch (e) { /* ignore */ }
    })();
  }, [history, foodLog, weightLog, config, suppLog, shopPrices, loaded, storageOk]);

  const setShopPrice = (name, val) => setShopPrices(prev => ({ ...prev, [name]: val }));

  // Food handlers
  const togglePlanned = (date, idx) => setFoodLog(prev => {
    const e = prev[date] || { planned: [], custom: [] };
    const planned = e.planned.includes(idx) ? e.planned.filter(i => i !== idx) : [...e.planned, idx];
    return { ...prev, [date]: { ...e, planned } };
  });
  const addCustom = (date, item) => setFoodLog(prev => {
    const e = prev[date] || { planned: [], custom: [] };
    return { ...prev, [date]: { ...e, custom: [...e.custom, { id: Date.now(), ...item }] } };
  });
  const removeCustom = (date, id) => setFoodLog(prev => {
    const e = prev[date] || { planned: [], custom: [] };
    return { ...prev, [date]: { ...e, custom: e.custom.filter(c => c.id !== id) } };
  });
  const removeFoodDay = (date) => setFoodLog(prev => { const n = { ...prev }; delete n[date]; return n; });
  const toggleSupp = (date, name) => setSuppLog(prev => {
    const taken = prev[date] || [];
    return { ...prev, [date]: taken.includes(name) ? taken.filter(n => n !== name) : [...taken, name] };
  });

  const [showDataModal, setShowDataModal] = useState(false);
  const getExportJson = () => JSON.stringify({ history, foodLog, weightLog, config, suppLog, shopPrices }, null, 2);
  const importData = (jsonText) => {
    try {
      const d = JSON.parse(jsonText);
      if (Array.isArray(d.history)) setHistory(d.history);
      if (d.foodLog) setFoodLog(d.foodLog);
      if (Array.isArray(d.weightLog)) setWeightLog(d.weightLog);
      if (d.config && d.config.goalWeight) setConfig(d.config);
      if (d.suppLog) setSuppLog(d.suppLog);
      if (d.shopPrices) setShopPrices(d.shopPrices);
      setShowDataModal(false);
    } catch (err) { alert("JSON inválido — revisa que has pegado el texto completo."); }
  };
  const swapMeal = (date, index, key) => setFoodLog(prev => {
    const e = prev[date] || { planned: [], custom: [], overrides: {} };
    return { ...prev, [date]: { ...e, overrides: { ...(e.overrides || {}), [index]: key } } };
  });

  // Weight
  const logWeight = (kg) => {
    const v = parseFloat(String(kg).replace(",", ".")); if (!v || v <= 0) return;
    const today = todayStr();
    setWeightLog(prev => [...prev.filter(w => w.date !== today), { date: today, kg: Math.round(v * 10) / 10 }].sort((a, b) => a.date.localeCompare(b.date)));
  };
  const currentWeight = weightLog.length ? weightLog[weightLog.length - 1].kg : START_WEIGHT;
  const targets = computeTargets(currentWeight, config.goalWeight, config.weeks, { age: config.age, height: config.height, activity: config.activity });
  const goalLabel = GOAL_LABEL[targets.dir];

  // Workout
  const startWorkout = (name, resume) => {
    if (resume && activeWorkout) { setTrainingTab("workout"); return; }
    if (!activeWorkout || activeWorkout.name !== name) {
      setActiveWorkout({ name, startTime: Date.now(), exercises: buildExercises(name) });
    }
    setTrainingTab("workout");
  };
  const goWorkoutTab = () => { if (!activeWorkout) startWorkout("Foco empuje", false); else setTrainingTab("workout"); };
  const handleFinish = (s) => { setHistory(prev => [...prev, s]); setActiveWorkout(null); setTrainingTab("history"); };
  const handleDiscard = () => { setActiveWorkout(null); setTrainingTab("dashboard"); };
  const handleDelete = (id) => setHistory(prev => prev.filter(s => s.id !== id));

  const titles = {
    hub: "FitTrack",
    training: { dashboard: "Resumen", workout: "Entrenamiento", history: "Historial", progress: "Progreso" },
    nutrition: { hoy: "Hoy", plan: "Plan", history: "Historial", progress: "Progreso" },
  };
  const headerTitle = section === "hub" ? titles.hub : (section === "training" ? "Entreno · " + titles.training[trainingTab] : "Nutrición · " + titles.nutrition[nutritionTab]);

  if (!loaded) {
    return (<><FontLink /><div style={{ minHeight: "100vh", background: "#0d1629", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Barlow Condensed', sans-serif", color: "#2563eb", fontSize: 22, letterSpacing: 3, textTransform: "uppercase" }}>Cargando…</div></>);
  }

  return (
    <>
      <FontLink />
      <div style={{ minHeight: "100vh", background: "#0d1629", fontFamily: "'Barlow', sans-serif", maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", position: "relative" }}>
        {/* Header */}
        <div style={{ background: "#131d38", borderBottom: "1px solid #253859", padding: "14px 16px 10px", position: "sticky", top: 0, zIndex: 10 }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 24, fontWeight: 900, color: "#fff", textTransform: "uppercase", letterSpacing: 2, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ color: section === "nutrition" ? "#059669" : "#2563eb" }}>●</span>{headerTitle}
            <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              {section === "training" && activeWorkout && trainingTab !== "workout" && <span style={{ fontSize: 11, color: "#f59e0b", letterSpacing: 1 }}>● EN CURSO</span>}
              <span title={storageOk === null ? "Comprobando guardado…" : storageOk ? "Guardado activo" : "Sin guardado en este entorno"} style={{ width: 9, height: 9, borderRadius: "50%", background: storageOk === null ? "#6b7280" : storageOk ? "#059669" : "#dc2626" }} />
            </span>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", paddingTop: 16, paddingBottom: section === "hub" ? 24 : 80 }}>
          {section === "hub" && <Hub history={history} currentWeight={currentWeight} goalWeight={config.goalWeight} goalLabel={goalLabel} targets={targets} foodLog={foodLog} suppLog={suppLog} storageOk={storageOk} onConfig={() => setShowConfig(true)} onData={() => setShowDataModal(true)} onPick={(s) => { if (s === "training") setTrainingTab("dashboard"); else setNutritionTab("hoy"); setSection(s); }} />}

          {section === "training" && (
            <>
              {trainingTab === "dashboard" && <Dashboard history={history} onStartWorkout={startWorkout} resumeName={activeWorkout ? activeWorkout.name : null} currentWeight={currentWeight} goalWeight={config.goalWeight} goalLabel={goalLabel} />}
              {trainingTab === "history" && <HistoryScreen history={history} onDelete={handleDelete} />}
              {trainingTab === "progress" && <ProgressScreen history={history} weightLog={weightLog} onLogWeight={logWeight} currentWeight={currentWeight} goalWeight={config.goalWeight} />}
              {activeWorkout && (
                <div style={{ display: trainingTab === "workout" ? "block" : "none" }}>
                  <WorkoutScreen workout={activeWorkout} setWorkout={setActiveWorkout} history={history} onFinish={handleFinish} onDiscard={handleDiscard} />
                </div>
              )}
              {trainingTab === "workout" && !activeWorkout && (
                <div style={{ padding: "40px 16px", textAlign: "center", color: "#6b7280", fontFamily: "'Barlow', sans-serif" }}>No hay sesión activa. Elige una en Resumen.</div>
              )}
            </>
          )}

          {section === "nutrition" && (
            <NutritionScreen tab={nutritionTab} foodLog={foodLog} targets={targets} goalLabel={goalLabel} suppLog={suppLog} onToggleSupp={toggleSupp} shopPrices={shopPrices} onSetShopPrice={setShopPrice} onTogglePlanned={togglePlanned} onAddCustom={addCustom} onRemoveCustom={removeCustom} onDeleteDay={removeFoodDay} onSwapMeal={swapMeal} />
          )}
        </div>

        {/* Bottom nav (contextual) */}
        {section !== "hub" && (
          <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: "#131d38", borderTop: "1px solid #253859", display: "flex", zIndex: 20 }}>
            <NavIcon icon="🏠" label="Inicio" active={false} onClick={() => setSection("hub")} />
            {section === "training" ? (
              <>
                <NavIcon icon="📊" label="Resumen" active={trainingTab === "dashboard"} onClick={() => setTrainingTab("dashboard")} />
                <NavIcon icon="💪" label="Entreno" active={trainingTab === "workout"} onClick={goWorkoutTab} />
                <NavIcon icon="📋" label="Historial" active={trainingTab === "history"} onClick={() => setTrainingTab("history")} />
                <NavIcon icon="📈" label="Progreso" active={trainingTab === "progress"} onClick={() => setTrainingTab("progress")} />
              </>
            ) : (() => {
                const todaySupps = suppLog[todayStr()] || [];
                const suppAlert = SUPPLEMENTS.some(s => !todaySupps.includes(s.name));
                return (
                  <>
                    <NavIcon icon="🍽️" label="Hoy" active={nutritionTab === "hoy"} alert={suppAlert} onClick={() => setNutritionTab("hoy")} />
                    <NavIcon icon="🗓️" label="Plan" active={nutritionTab === "plan"} onClick={() => setNutritionTab("plan")} />
                    <NavIcon icon="📋" label="Historial" active={nutritionTab === "history"} onClick={() => setNutritionTab("history")} />
                    <NavIcon icon="📈" label="Progreso" active={nutritionTab === "progress"} onClick={() => setNutritionTab("progress")} />
                  </>
                );
              })()
            }
          </div>
        )}
      </div>
      {showConfig && <ConfigModal currentWeight={currentWeight} config={config} onClose={() => setShowConfig(false)} onSave={(c) => { setConfig(c); setShowConfig(false); }} />}
      {showDataModal && <DataModal exportJson={getExportJson()} onImport={importData} onClose={() => setShowDataModal(false)} />}
    </>
  );
}