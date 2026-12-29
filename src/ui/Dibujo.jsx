// Dibujos a trazo de la comida y las tareas. Lienzo 64 x 64, una sola línea negra.
const D = {
  cuenco: "M7 32H57M9 32C9 46 19 54 32 54S55 46 55 32M24 54V57H40V54M23 24C20 20 26 17 23 12M32 24C29 20 35 17 32 12M41 24C38 20 44 17 41 12",
  crema: "M7 32H57M9 32C9 46 19 54 32 54S55 46 55 32M24 54V57H40V54M41 32 54 11M22 24C19 20 25 17 22 12M31 24C28 20 34 17 31 12",
  arroz: "M7 34H57M9 34C9 47 19 54 32 54S55 47 55 34M24 54V57H40V54M13 34C14 20 23 14 32 14S50 20 51 34M25 24l3 2M35 20l3-1M39 28l3 1M20 30l2-2M31 30h3",
  pasta: "M5 40H59M9 40C12 50 21 54 32 54S52 50 55 40M14 40C12 28 26 26 28 34M22 40C20 24 38 22 40 34M32 40C32 28 50 27 50 40M34 27V7M29 7V14C29 20 39 20 39 14V7",
  pescado: "M8 32C16 18 36 16 47 32 36 48 16 46 8 32ZM47 32 57 22V42ZM17 30h.1M26 25C29 29 29 35 26 39M34 28v8",
  carne: "M12 36C8 22 22 10 36 13 52 16 58 30 50 42 43 53 30 47 24 48 17 49 14 44 12 36ZM36 24a5 5 0 1 0 .1 0M20 36C22 41 27 40 32 40",
  huevo: "M30 10C44 8 48 18 54 26 60 36 50 44 44 50 34 58 24 50 16 48 4 42 10 32 14 24 17 16 22 11 30 10ZM33 24a9 9 0 1 0 .1 0",
  pizza: "M32 57 9 17C24 7 40 7 55 17ZM13 24C26 16 38 16 51 24M27 32a3.5 3.5 0 1 0 .1 0M39 29a3.5 3.5 0 1 0 .1 0M32 43a3 3 0 1 0 .1 0",
  ensalada: "M7 34H57M9 34C9 47 19 54 32 54S55 47 55 34M14 34C8 24 18 18 23 23 22 12 38 10 39 20 47 13 57 24 50 34M23 23C25 27 26 30 26 34M39 20C37 25 37 29 38 34",
  bocata: "M8 30C8 18 20 14 32 14S56 18 56 30ZM8 42H56C56 49 52 51 46 51H18C12 51 8 49 8 42ZM7 36C12 32 16 40 21 36S30 32 34 36 43 40 47 36 54 33 57 36M24 21h.1M34 20h.1M43 23h.1",
  tarro: "M18 8H46V15H18ZM20 15C15 19 14 22 14 27V50C14 54 16 56 20 56H44C48 56 50 54 50 50V27C50 22 49 19 44 15M14 32C22 28 28 36 36 32S46 30 50 32M23 42h.1M32 46h.1M41 41h.1M30 39h.1",
  bol: "M7 34H57M9 34C9 47 19 54 32 54S55 47 55 34M24 54V57H40V54M20 34a8 8 0 0 1 16 0M36 29a7 7 0 0 1 13 5M27 26C27 20 31 17 35 17",
  plato: "M32 10a22 22 0 1 0 .1 0M32 19a13 13 0 1 0 .1 0",
  olla: "M11 26H53V46C53 51 50 54 45 54H19C14 54 11 51 11 46ZM5 31H11M53 31H59M8 26H56M27 20H37V26M24 14C21 10 27 8 24 4M40 14C37 10 43 8 40 4",
  remojo: "M7 28H57M9 28C9 45 19 54 32 54S55 45 55 28M14 36C20 32 24 40 30 36S41 32 50 36M32 6C27 13 27 14 27 16A5 5 0 0 0 37 16C37 14 37 13 32 6ZM22 45C22 41 28 41 28 45S22 49 22 45M35 46C35 42 41 42 41 46S35 50 35 46",
  taper: "M8 22H56V30H8ZM12 30 15 54H49L52 30M32 34V50M25 38 39 46M39 38 25 46",
  lapiz: "M12 52 15 40 42 13 51 22 24 49ZM37 18 46 27",
};
export function cual(r) {
  if (!r) return "plato";
  const i = r.ing || {}, t = r.tipo || [], n = r.n.toLowerCase(), d = r.dia || {};
  if (t.includes("pizza") || n.includes("pizza")) return "pizza";
  if (r.vaso) return "tarro";
  if (i.pan >= 60 && r.slot !== "Cena" && r.slot !== "Comida") return "bocata";
  if (/crema|sopa|puré/.test(n)) return "crema";
  if (i.pasta || d.pasta) return "pasta";
  if (t.includes("legumbre")) return "cuenco";
  if (/revuelto|tortilla|huevo/.test(n)) return "huevo";
  if (t.includes("pescado") || t.includes("azul")) return "pescado";
  if (i.arroz || d.arroz) return "arroz";
  if (t.includes("carne")) return "carne";
  if (t.includes("ensalada")) return "ensalada";
  if (r.slot === "Merienda" || r.slot === "Desayuno") return "bol";
  return "plato";
}
export default function Dibujo({ de, size = 64, grueso = 2 }) {
  return <svg className="dibujo" viewBox="0 0 64 64" width={size} height={size} strokeWidth={grueso} aria-hidden="true"><path pathLength="1" d={D[de] || D.plato} /></svg>;
}
