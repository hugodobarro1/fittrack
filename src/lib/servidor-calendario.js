import ICAL from "ical.js";

export const urlValida = (u) => {
  try { const x = new URL(u); return x.protocol === "https:" && x.hostname === "calendar.google.com" && !x.port && x.pathname.startsWith("/calendar/ical/") && x.pathname.endsWith(".ics"); } catch { return false; }
};

// Expande un .ics entre dos fechas, en la zona horaria del móvil.
export function lee(texto, desde, hasta, zona) {
  const cal = new ICAL.Component(ICAL.parse(texto));
  cal.getAllSubcomponents("vtimezone").forEach((z) => ICAL.TimezoneService.register(z));
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: zona, dateStyle: "short", timeStyle: "short" });
  const parte = (t) => t.isDate ? [t.toString(), null] : fmt.format(t.toJSDate()).split(" ");
  const out = [];
  const mete = (id, n, a, b, lugar) => {
    const [fecha, hora] = parte(a);
    let [finFecha, fin] = b ? parte(b) : [fecha, null];
    if (a.isDate && b) { const c = b.clone(); c.adjust(-1, 0, 0, 0); finFecha = c.toString(); if (finFecha < fecha) finFecha = fecha; }
    if (fin === "00:00" && finFecha > fecha) finFecha = fecha; // acaba a medianoche: no cuenta como otro día
    if (finFecha < desde || fecha > hasta) return;
    out.push({ id, n: String(n || "(Sin título)").slice(0, 200), fecha, hora, fin, finFecha, ...(lugar ? { lugar: String(lugar).slice(0, 200) } : {}) });
  };
  const vevs = cal.getAllSubcomponents("vevent").filter((v) => v.getFirstPropertyValue("status") !== "CANCELLED" || v.hasProperty("recurrence-id"));
  const maestros = vevs.filter((v) => !v.hasProperty("recurrence-id"));
  const cambios = {};
  vevs.filter((v) => v.hasProperty("recurrence-id")).forEach((v) => (cambios[v.getFirstPropertyValue("uid")] ||= []).push(v));
  for (const v of maestros) {
    const e = new ICAL.Event(v);
    if (!e.startDate) continue;
    if (!e.isRecurring()) { mete(e.uid, e.summary, e.startDate, e.endDate, e.location); continue; }
    (cambios[e.uid] || []).forEach((c) => e.relateException(c));
    const it = e.iterator(), tope = hasta + "~";
    for (let i = 0, t; i < 20000 && (t = it.next()); i++) {
      if (t.toString() > tope) break;
      const o = e.getOccurrenceDetails(t);
      if (o.item.component.getFirstPropertyValue("status") === "CANCELLED") continue;
      mete(e.uid + "/" + t.toString(), o.item.summary, o.startDate, o.endDate, o.item.location);
    }
  }
  return out.sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || ""))).slice(0, 1500);
}
