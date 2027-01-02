// Todo en hora local: nunca toISOString, que en España cambia de día a la 1 o las 2.
const p2 = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const masDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const difDias = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5); // b - a
export const dow = (s) => (deIso(s).getDay() + 6) % 7; // lunes = 0
export const lunes = (s) => masDias(s, -dow(s));
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const aMin = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };
export const aHora = (m) => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
export const minDe = (d) => d.getHours() * 60 + d.getMinutes();
export const cuando = (s, hoy) => {
  const n = difDias(hoy, s);
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  if (n > 1 && n < 7) return `el ${DIAS[dow(s)].toLowerCase()}`;
  return `el ${deIso(s).getDate()} de ${MESES[deIso(s).getMonth()]}${Math.abs(n) > 330 ? ` de ${s.slice(0, 4)}` : ""}`; // con casi un año de por medio, sin el año engaña
};
export const largo = (s) => `${DIAS[dow(s)]}, ${deIso(s).getDate()} de ${MESES[deIso(s).getMonth()]}`;
