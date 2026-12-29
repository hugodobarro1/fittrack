// Cada ejercicio, dibujado con un esqueleto de líneas. Lienzo de 200 x 200, suelo en y = 180.
// Una postura: c = cadera, t = grados del tronco (0 derecha, 90 arriba), m = mano, p = pie. m2 y p2, los del otro lado.
// b = [grados del brazo, grados del antebrazo] cuando el codo traza un arco; si no, el codo sale solo de la mano.
// codo y rodilla: hacia qué lado se doblan (1 o -1). `frente`: visto de frente; se da un lado y el otro es su espejo.
// pesa: lo que lleva en las manos. banco: [x, y, largo, grados]. marca: lo que trabaja.
export const FIGURAS = {
  "Press mancuernas": { a: { c: [122, 122], t: 180, m: [80, 72], p: [161, 180] }, z: { c: [122, 122], t: 180, m: [84, 106], p: [161, 180] }, codo: 1, rodilla: 1, pesa: "disco", banco: [44, 132, 92, 0], marca: ["pecho", "brazo"] },
  "Press banca": { a: { c: [122, 122], t: 180, m: [80, 72], p: [161, 180] }, z: { c: [122, 122], t: 180, m: [84, 108], p: [161, 180] }, codo: 1, rodilla: 1, pesa: "barra", banco: [44, 132, 92, 0], marca: ["pecho", "brazo"] },
  "Press inclinado mancuernas": { a: { c: [120, 132], t: 146, m: [90, 56], p: [163, 180] }, z: { c: [120, 132], t: 146, m: [94, 93], p: [163, 180] }, codo: 1, rodilla: 1, pesa: "disco", banco: [114, 144, 74, 146], asiento: [108, 144, 30], marca: ["pecho", "brazo"] },
  "Aperturas mancuerna": { frente: true, tumbado: true, a: { c: [100, 128], t: 90, m: [108, 68], p: [122, 178] }, z: { c: [100, 128], t: 90, m: [163, 108], p: [122, 178] }, codo: 1, rodilla: 1, pesa: "disco", marca: ["pecho"] },
  "Dominadas": { frente: true, a: { c: [100, 118], t: 90, m: [128, 24], p: [106, 172] }, z: { c: [100, 84], t: 90, m: [128, 24], p: [106, 136] }, codo: -1, rodilla: 1, corta: 15, techo: 24, marca: ["torso", "brazo"] },
  "Dominadas fáciles": { frente: true, a: { c: [100, 118], t: 90, m: [128, 24], p: [106, 172] }, z: { c: [100, 84], t: 90, m: [128, 24], p: [106, 136] }, codo: -1, rodilla: 1, corta: 15, techo: 24, marca: ["torso", "brazo"] },
  "Remo con barra": { a: { c: [78, 110], t: 28, m: [119, 138], p: [92, 178] }, z: { c: [78, 110], t: 28, m: [98, 112], p: [92, 178] }, codo: 1, rodilla: 1, pesa: "barra", marca: ["torso", "brazo"] },
  "Remo mancuerna": { a: { c: [76, 106], t: 12, m: [120, 146], p: [70, 180], m2: [130, 144], p2: [44, 142] }, z: { c: [76, 106], t: 12, m: [98, 108], p: [70, 180], m2: [130, 144], p2: [44, 142] }, codo: 1, rodilla: 1, codo2: -1, pesa: "disco", solo: true, banco: [36, 150, 112, 0], marca: ["torso", "brazo"] },
  "Press militar": { frente: true, a: { c: [100, 103], t: 90, m: [130, 56], p: [112, 180] }, z: { c: [100, 103], t: 90, m: [117, 12], p: [112, 180] }, codo: -1, rodilla: 1, pesa: "mancuerna", marca: ["hombro", "brazo"] },
  "Elevaciones laterales": { frente: true, a: { c: [100, 103], t: 90, b: [-80, -78], p: [112, 180] }, z: { c: [100, 103], t: 90, b: [-4, -10], p: [112, 180] }, codo: 1, rodilla: 1, pesa: "mancuerna", marca: ["hombro", "brazo"] },
  "Sentadilla mancuernas": { a: { c: [92, 105], t: 86, b: [-90, -88], p: [96, 180] }, z: { c: [66, 146], t: 56, b: [-90, -88], p: [96, 180] }, codo: 1, rodilla: 1, pesa: "disco", marca: ["muslo"] },
  "Sentadilla copa": { a: { c: [92, 105], t: 88, m: [111, 70], p: [96, 180] }, z: { c: [68, 146], t: 62, m: [107, 112], p: [96, 180] }, codo: -1, rodilla: 1, pesa: "copa", marca: ["muslo"] },
  "Sentadilla búlgara": { a: { c: [92, 106], t: 84, b: [-90, -88], p: [112, 180], p2: [44, 140] }, z: { c: [82, 138], t: 72, b: [-90, -88], p: [112, 180], p2: [44, 140] }, codo: 1, rodilla: 1, pesa: "disco", banco: [18, 146, 36, 0], marca: ["muslo"] },
  "Zancadas": { a: { c: [92, 108], t: 88, b: [-90, -88], p: [122, 180], p2: [58, 176] }, z: { c: [90, 140], t: 86, b: [-90, -88], p: [122, 180], p2: [48, 176] }, codo: 1, rodilla: 1, pesa: "disco", marca: ["muslo"] },
  "Peso muerto rumano": { a: { c: [94, 106], t: 88, b: [-88, -88], p: [100, 180] }, z: { c: [72, 109], t: 12, b: [-96, -94], p: [100, 180] }, codo: 1, rodilla: 1, pesa: "barra", marca: ["muslo", "gluteo"] },
  "Hip Thrust": { a: { c: [97, 156], t: 143, m: [104, 146], p: [146, 180] }, z: { c: [108, 122], t: 184, m: [106, 112], p: [146, 180] }, codo: -1, rodilla: 1, pesa: "barra", banco: [28, 134, 36, 0], marca: ["gluteo"] },
  "Plancha": { a: { c: [94, 160], t: 8, b: [-90, 0], p: [18, 178] }, z: { c: [94, 156], t: 10, b: [-90, 0], p: [18, 178] }, codo: 1, rodilla: -1, apoya: true, marca: ["torso"] },
  "Dead Bug": { a: { c: [104, 168], t: 180, b: [90, 90], p: [150, 130], b2: [90, 90], p2: [150, 130] }, z: { c: [104, 168], t: 180, b: [168, 172], p: [150, 130], b2: [90, 90], p2: [178, 160] }, codo: 1, rodilla: 1, marca: ["torso"] },
  "Curl mancuernas": { a: { c: [94, 106], t: 90, b: [-94, -82], p: [98, 180] }, z: { c: [94, 106], t: 90, b: [-86, 62], p: [98, 180] }, codo: 1, rodilla: 1, pesa: "disco", marca: ["brazo"] },
  "Press francés": { a: { c: [122, 122], t: 180, b: [98, 92], p: [161, 180] }, z: { c: [122, 122], t: 180, b: [104, 214], p: [161, 180] }, codo: 1, rodilla: 1, pesa: "disco", banco: [44, 132, 92, 0], marca: ["brazo"] },
  "Pullover mancuerna": { a: { c: [122, 122], t: 180, b: [84, 96], p: [161, 180] }, z: { c: [122, 122], t: 180, b: [158, 176], p: [161, 180] }, codo: 1, rodilla: 1, pesa: "disco", banco: [66, 132, 70, 0], marca: ["torso", "brazo"] },
};
// Correr y andar: cuatro posturas en bucle.
const P = (m, p, m2, p2, y = 104) => ({ c: [98, y], t: 82, m, p, m2, p2 });
export const TROTE = [P([128, 84], [124, 172], [82, 96], [62, 150]), P([116, 92], [98, 180], [98, 96], [70, 146], 108), P([82, 96], [62, 150], [128, 84], [124, 172]), P([98, 96], [70, 146], [116, 92], [98, 180], 108)];
export const PASEO = [P([118, 100], [122, 178], [84, 104], [74, 174], 107), P([104, 108], [98, 180], [100, 108], [84, 166], 105), P([84, 104], [74, 174], [118, 100], [122, 178], 107), P([100, 108], [84, 166], [104, 108], [98, 180], 105)];
