// La biblioteca grande de ejercicios se carga aparte (src/data/catalogo.js) y se apunta aquí: así el motor la conoce sin que engorde la app.
let C = [], por = {};
export const ponCatalogo = (l) => { C = l; por = Object.fromEntries(l.map((e) => [e.name, e])); };
export const catalogo = () => C;
export const delCatalogo = (n) => por[n] || null;
// Lo que se guarda de un ejercicio al usarlo: con esto lo entienden también el servidor y la tele, sin la biblioteca.
export const guardable = (n) => { const e = por[n]; return e && !e.serie ? { ["ejercicio/" + n]: Object.fromEntries(["muscle", "y", "cues", "eq", "f", "bw", "lado"].filter((k) => e[k] !== undefined).map((k) => [k, e[k]])) } : {}; };
export const carga = () => import("../data/catalogo.js");

export const EQUIPO = { mancuernas: "Mancuernas", barra: "Barra y discos", banco: "Banco", dominadas: "Barra de dominadas", bandas: "Bandas elásticas", paralelas: "Paralelas" };
export const DE_CASA = ["mancuernas", "barra", "banco", "dominadas"];
export const MUSCULOS = ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps", "Pierna", "Cadera", "Core"];
