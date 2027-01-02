export const EXERCISE_LIBRARY = [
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
  { name: "Peso muerto rumano", muscle: "Pierna", ytId: "JCXZVBhdBKs",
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
  { name: "Dominadas fáciles", muscle: "Espalda", bw: true,
    cues: ["Las mismas dominadas, muy lejos del límite", "Cada repetición limpia y sin impulso", "Si molestan los codos o los hombros, sáltatelas"] },
  { name: "Press banca", muscle: "Pecho",
    cues: ["Pies firmes y omóplatos apretados contra el banco", "Baja la barra al centro del pecho, codos a unos 45°", "Sin compañía ni topes, nunca al fallo", "Si el banco no tiene soportes, hazlo con mancuernas"] },
  { name: "Press inclinado mancuernas", muscle: "Pecho",
    cues: ["Banco a unos 30 grados", "Omóplatos apretados contra el banco", "Baja hasta notar estirado el pecho, codos a 45°"] },
  { name: "Pullover mancuerna", muscle: "Espalda",
    cues: ["Tumbado, mancuerna sobre el pecho con las dos manos", "Llévala detrás de la cabeza con los codos casi fijos", "Vuelve tirando con el dorsal, sin arquear la lumbar"] },
  { name: "Remo con barra", muscle: "Espalda",
    cues: ["Cadera atrás y espalda recta, tronco casi paralelo al suelo", "Tira de la barra hacia el ombligo", "Baja controlando, sin dar tirones"] },
  { name: "Sentadilla copa", muscle: "Pierna",
    cues: ["Una mancuerna en vertical, pegada al pecho", "Codos por dentro de las rodillas al bajar", "Pecho alto y talones en el suelo"] },
];

export const WARMUP_STEPS = [
  { name: "Cardio suave", duration: "2 minutos",
    desc: "Trota en el sitio o haz saltos suaves. El objetivo es subir la temperatura muscular y la frecuencia cardíaca de forma gradual.",
    ytQuery: "cardio suave calentamiento en casa",
    cues: ["Ritmo cómodo, tienes que poder hablar", "Mueve también los brazos al trotar", "Respira por la nariz si puedes"] },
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

// Segundos de cada paso del calentamiento
export const ASALTO = WARMUP_STEPS.map((_, i) => (i ? 45 : 120));

export const COOLDOWN_STEPS = [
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

// Dos sesiones de cuerpo entero que se alternan. `fallo`: ejercicios que se pueden llevar al límite a solas sin peligro.
const CORTO = { en: { heavy: { series: ["dura", "dura"] } } }; // los ejercicios pequeños no necesitan aproximación
export const WORKOUT_TEMPLATES = {
  "Pecho, dominadas y pierna": [{ n: "Press mancuernas", reps: [8, 12], fallo: true }, { n: "Dominadas", reps: [3, 8], fallo: true }, { n: "Sentadilla búlgara", reps: [8, 12], nota: "Las repeticiones son por pierna." }, { n: "Peso muerto rumano", reps: [8, 15] }, { n: "Elevaciones laterales", reps: [12, 20], pausa: 90, fallo: true, ...CORTO }, { n: "Press francés", reps: [10, 15], nota: "Con mancuernas ligeras. Este nunca al fallo.", ...CORTO }],
  "Remo, hombro y pierna": [{ n: "Remo con barra", reps: [8, 12] }, { n: "Press inclinado mancuernas", reps: [8, 15], fallo: true }, { n: "Sentadilla copa", reps: [10, 20] }, { n: "Press militar", reps: [8, 12], fallo: true }, { n: "Dominadas fáciles", series: ["normal", "normal"], reps: [3, 3], fijo: true, nota: "Sin esfuerzo: son práctica, no trabajo." }, { n: "Pullover mancuerna", reps: [10, 15], nota: "Este nunca al fallo.", ...CORTO }, { n: "Curl mancuernas", reps: [10, 15], fallo: true, ...CORTO }],
};

// La vuelta va antes que el fallo: los tendones necesitan unas semanas. `ultimo` cambia el último ejercicio de la sesión.
export const FASES = {
  vuelta: { n: "Volver", series: ["normal", "normal"], reps: [8, 12], pausa: 120, min: 35, ultimo: { pausa: 90 }, dura: 9,
    lema: "2 series por ejercicio. Para cuando aún te saldrían 3 repeticiones más." },
  construir: { n: "Construir", series: ["normal"], puestos: [3, 3, 3, 3, 2], reps: [8, 12], pausa: 120, min: 40, ultimo: { pausa: 90 }, dura: 9,
    lema: "3 series en los ejercicios grandes. Para cuando te salgan 1 o 2 más." },
  construir2: { n: "Construir más", series: ["normal"], puestos: [4, 4, 3, 3, 2], reps: [8, 12], pausa: 120, min: 50, ultimo: { pausa: 90 }, dura: 9,
    confirma: "Añade una serie a los dos primeros ejercicios. Solo compensa si tus marcas suben y no te molesta nada.",
    lema: "4 series en los dos primeros ejercicios. Para cuando te salga solo 1 más." },
  heavy: { n: "Heavy duty", series: ["aprox", "dura", "dura"], reps: [8, 12], pausa: 120, min: 40, ultimo: { pausa: 90 },
    lema: "Una serie de aproximación y dos duras. En las que ponga al fallo, hasta que no salga otra. En el resto, guárdate una." },
};
export const TIPO_SERIE = { normal: "Serie", aprox: "Aproximación", dura: "Dura", tope: "Al fallo", baja: "Bajando peso", extra: "Extra" };

// Cinta: de trotar y andar a ratos a trotar seguido. `dura` = sesiones de cada escalón; tiempos en minutos.
const MAS = "2 series de 3 dominadas fáciles y 2 planchas de 30 a 60 segundos";
// Qué peso se apunta en cada ejercicio, para que un número nunca sea ambiguo.
const MANO = ["Press mancuernas", "Press inclinado mancuernas", "Aperturas mancuerna", "Press militar", "Elevaciones laterales", "Curl mancuernas", "Press francés", "Sentadilla mancuernas", "Sentadilla búlgara", "Zancadas"];
const BARRA = ["Press banca", "Remo con barra", "Peso muerto rumano", "Hip Thrust"], UNA = ["Sentadilla copa", "Pullover mancuerna", "Remo mancuerna"];
// Los de la biblioteca lo dicen en el nombre: «con mancuernas», «con mancuerna» o «con barra».
export const comoSePesa = (n) => (MANO.includes(n) || / con mancuernas$/.test(n) ? "por mano" : BARRA.includes(n) || / con barra$/.test(n) ? "contando la barra" : UNA.includes(n) || / con mancuerna$/.test(n) ? "la mancuerna" : "");
// Lo que se aguanta un tiempo: su número son segundos, no repeticiones.
const SEGUNDOS = ["Plancha", "Plancha lateral", "Plancha de oso", "Posición hueca", "Colgarse de la barra", "Pino contra la pared", "Sentadilla en la pared", "Saltos de tijera", "Rodillas arriba", "Paseo del granjero con mancuernas"];
export const enSegundos = (n) => SEGUNDOS.includes(n);

export const CINTA = {
  calienta: 5, suave: 4, andar: 5.2, trotar: 7,
  pasos: [{ dura: 6, rondas: 6, corre: 1, anda: 2 }, { dura: 6, rondas: 6, corre: 2, anda: 2 }, { dura: 6, rondas: 5, corre: 3, anda: 2 }, { dura: 6, rondas: 4, corre: 5, anda: 2 }, { dura: 6, rondas: 2, corre: 10, anda: 2 }, { rondas: 1, corre: 20, anda: 0 }],
  extra: { vuelta: "2 planchas de 20 a 40 segundos", construir: MAS, construir2: MAS, heavy: MAS }, // según la fase de fuerza
};

