import { expect, it } from "vitest";
import { lee, urlValida } from "../src/lib/servidor-calendario.js";

const ics = (ev) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nBEGIN:VTIMEZONE\r\nTZID:Europe/Madrid\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nTZNAME:CEST\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nTZNAME:CET\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n${ev.map((e) => "BEGIN:VEVENT\r\n" + e.join("\r\n") + "\r\nEND:VEVENT\r\n").join("")}END:VCALENDAR`;
const L = (ev, a = "2026-12-28", b = "2027-01-20") => lee(ics(ev), a, b, "Europe/Madrid").map((e) => [e.n, e.fecha, e.hora, e.fin, e.finFecha]);

it("lee eventos sueltos en UTC y los pasa a hora local", () => {
  expect(L([["UID:1", "SUMMARY:Dentista", "DTSTART:20261230T160000Z", "DTEND:20261230T170000Z"]])).toEqual([["Dentista", "2026-12-30", "17:00", "18:00", "2026-12-30"]]);
});
it("expande repeticiones creadas en verano, con días saltados, movidos y cancelados", () => {
  expect(L([
    ["UID:2", "SUMMARY:Fisio", "DTSTART;TZID=Europe/Madrid:20260701T190000", "DTEND;TZID=Europe/Madrid:20260701T200000", "RRULE:FREQ=WEEKLY;BYDAY=WE", "EXDATE;TZID=Europe/Madrid:20270106T190000"],
    ["UID:2", "SUMMARY:Fisio", "RECURRENCE-ID;TZID=Europe/Madrid:20270113T190000", "DTSTART;TZID=Europe/Madrid:20270114T100000", "DTEND;TZID=Europe/Madrid:20270114T110000"],
    ["UID:2", "SUMMARY:Fisio", "STATUS:CANCELLED", "RECURRENCE-ID;TZID=Europe/Madrid:20270120T190000", "DTSTART;TZID=Europe/Madrid:20270120T190000", "DTEND;TZID=Europe/Madrid:20270120T200000"],
  ])).toEqual([["Fisio", "2026-12-30", "19:00", "20:00", "2026-12-30"], ["Fisio", "2027-01-14", "10:00", "11:00", "2027-01-14"]]);
});
it("los de todo el día acaban el último día, no el siguiente", () => {
  expect(L([["UID:3", "SUMMARY:Viaje", "DTSTART;VALUE=DATE:20270102", "DTEND;VALUE=DATE:20270105"]])).toEqual([["Viaje", "2027-01-02", null, null, "2027-01-04"]]);
});
it("solo acepta direcciones iCal de Google", () => {
  expect(urlValida("https://calendar.google.com/calendar/ical/a%40gmail.com/private-1/basic.ics")).toBe(true);
  for (const u of ["http://calendar.google.com/calendar/ical/a/basic.ics", "https://evil.com/calendar/ical/a.ics", "https://calendar.google.com.evil.com/calendar/ical/a.ics", "https://calendar.google.com/calendar/../x", "x"]) expect(urlValida(u)).toBe(false);
});
