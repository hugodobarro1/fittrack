// Qué dibujo le toca a cada ejercicio. Los dibujos son de Everkinetic (CC BY-SA 4.0), recortados y alineados: src/figuras/LICENCIA.md
const DE = {
  Dominadas: "dominadas", "Dominadas fáciles": "dominadas", "Remo mancuerna": "remo-mancuerna", "Remo con barra": "remo-barra", "Press mancuernas": "press-mancuernas", "Press banca": "press-banca",
  "Press inclinado mancuernas": "press-inclinado", "Aperturas mancuerna": "aperturas", "Press militar": "press-militar", "Elevaciones laterales": "laterales", "Sentadilla mancuernas": "sentadilla-mancuernas",
  "Sentadilla copa": "sentadilla-copa", "Sentadilla búlgara": "bulgara", Zancadas: "zancadas", "Peso muerto rumano": "rumano", "Curl mancuernas": "curl", "Press francés": "frances", "Pullover mancuerna": "pullover", Plancha: "plancha",
};
export const cual = (n) => DE[n] || null;
// Donde el dibujo no es calcado a lo que haces, se dice.
export const MATIZ = { "Sentadilla búlgara": "En el dibujo lleva barra. Tú, una mancuerna en cada mano.", "Sentadilla copa": "En el dibujo la mancuerna cuelga. Tú, pegada al pecho.", Plancha: "El dibujo es la plancha lateral. La tuya puede ser boca abajo, sobre los antebrazos." };
