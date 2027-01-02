// El guion que Hugo pega una vez en su cuenta de Google (script.google.com). Lleva dentro una clave al azar: sin ella no contesta.
export const guion = (clave) => `// Une la app Hoy con tu calendario. Pégalo tal cual y publícalo como aplicación web.
var CLAVE = "${clave}";

function doPost(e) {
  var b = JSON.parse(e.postData.contents), r;
  if (b.clave !== CLAVE) r = { error: "clave" };
  else try { r = b.que === "lee" ? lee(b) : b.que === "guarda" ? guarda(b) : { ok: true }; } catch (x) { r = { error: "fallo", detalle: String(x) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function probar() { Logger.log("Funciona. Calendario: " + CalendarApp.getDefaultCalendar().getName()); }

function dia(f, zona) { return Utilities.parseDate(f + " 00:00", zona, "yyyy-MM-dd HH:mm"); }
function momento(f, h, zona) { return Utilities.parseDate(f + " " + h, zona, "yyyy-MM-dd HH:mm"); }
function local(d, f, zona) { return Utilities.formatDate(d, zona, f); }
function aqui() { return Session.getScriptTimeZone(); }

function lee(b) {
  var sal = [], mio = CalendarApp.getDefaultCalendar().getId();
  CalendarApp.getAllCalendars().forEach(function (c) {
    if (c.getId() !== mio && !c.isSelected()) return;
    c.getEvents(dia(b.desde, b.zona), dia(b.hasta, b.zona)).forEach(function (v) {
      var todo = v.isAllDayEvent(), a = todo ? v.getAllDayStartDate() : v.getStartTime(), z = todo ? new Date(v.getAllDayEndDate().getTime() - 43200000) : v.getEndTime(), zo = todo ? aqui() : b.zona;
      var x = { id: v.getId() + "|" + a.getTime(), g: v.getId(), cal: c.getId(), ini: a.getTime(), n: v.getTitle() || "(Sin título)", fecha: local(a, "yyyy-MM-dd", zo), hora: todo ? null : local(a, "HH:mm", zo), fin: todo ? null : local(z, "HH:mm", zo), finFecha: local(z, "yyyy-MM-dd", zo) };
      if (!todo && x.fin === "00:00" && x.finFecha > x.fecha) x.finFecha = x.fecha;
      if (v.getLocation()) x.lugar = v.getLocation().slice(0, 200);
      if (v.isRecurringEvent()) x.serie = true;
      if (!c.isOwnedByMe()) x.solo = true;
      var de = v.getTag("hoy"); if (de) x.de = de;
      sal.push(x);
    });
  });
  sal.sort(function (p, q) { return p.ini - q.ini; });
  return { eventos: sal };
}

function guarda(b) {
  var hechos = [], candado = LockService.getScriptLock();
  candado.waitLock(20000);
  try {
    b.cosas.forEach(function (x) { try { if (x.crea) crea(x, b.zona); else cambia(x, b.zona); hechos.push(x.k); } catch (e) { console.error(x.k + ": " + e); } });
  } finally { candado.releaseLock(); }
  return { hechos: hechos };
}
function horas(x, zona) {
  var a = momento(x.fecha, x.hora, zona), z = x.fin ? momento(x.fecha, x.fin, zona) : new Date(a.getTime() + 3600000);
  if (z <= a) z = new Date(z.getTime() + 86400000);
  return [a, z];
}
function crea(x, zona) {
  var c = CalendarApp.getDefaultCalendar(), id = x.k.split("/")[1], a = dia(x.fecha, zona), v, op = x.lugar ? { location: x.lugar } : {};
  // Si ya estaba, de un intento a medias o porque lo has cambiado después, se pone de nuevo con lo último.
  var lejos = x.otra ? 60 * 86400000 : 0, ya = c.getEvents(new Date(a.getTime() - lejos), new Date(a.getTime() + 86400000 + lejos)).filter(function (y) { return y.getTag("hoy") === id; });
  if (ya.length && ya[0].isRecurringEvent()) ya[0].getEventSeries().deleteEventSeries(); else ya.forEach(function (y) { y.deleteEvent(); });
  if (x.rep) {
    var r = CalendarApp.newRecurrence(), D = CalendarApp.Weekday, g = x.rep === "dia" ? r.addDailyRule() : x.rep === "mes" ? r.addMonthlyRule() : x.rep === "año" ? r.addYearlyRule() : r.addWeeklyRule();
    if (x.rep === "laborable") g.onlyOnWeekdays([D.MONDAY, D.TUESDAY, D.WEDNESDAY, D.THURSDAY, D.FRIDAY]);
    if (x.hasta) g.until(momento(x.hasta, "23:59", zona));
    (x.saltos || []).forEach(function (f) { r.addDateExclusion(x.hora ? momento(f, x.hora, zona) : dia(f, aqui())); });
    var h = x.hora && horas(x, zona);
    v = h ? c.createEventSeries(x.n, h[0], h[1], r, op) : c.createAllDayEventSeries(x.n, dia(x.fecha, aqui()), r, op);
  } else if (x.hora) { var t = horas(x, zona); v = c.createEvent(x.n, t[0], t[1], op); } else v = c.createAllDayEvent(x.n, dia(x.fecha, aqui()), op);
  v.setTag("hoy", id);
}
function cambia(x, zona) {
  var c = CalendarApp.getCalendarById(x.cal) || CalendarApp.getDefaultCalendar();
  if (x.todos) { var s = c.getEventSeriesById(x.g); if (!s) return; if (x.borrar) s.deleteEventSeries(); else s.setTitle(x.n); return; }
  var ev = c.getEvents(new Date(x.ini - 86400000), new Date(x.ini + 172800000)).filter(function (v) { return v.getId() === x.g && (v.isAllDayEvent() ? v.getAllDayStartDate() : v.getStartTime()).getTime() === x.ini; })[0];
  if (!ev) return; // ya no está, o ya se movió
  if (x.borrar) { ev.deleteEvent(); return; }
  if (x.n) ev.setTitle(x.n);
  if (x.hora) { var h = horas(x, zona); ev.setTime(h[0], h[1]); } else if (x.fecha) ev.setAllDayDate(dia(x.fecha, aqui()));
}
`;
