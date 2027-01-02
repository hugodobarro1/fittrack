package app.hoy.movil;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import org.json.JSONArray;
import org.json.JSONObject;

/** Calendario contra el calendario de verdad de Android, con una cuenta de mentira. En el README, cómo se lanza. */
public class PruebaCalendario extends Instrumentation {
    private static final String Z = "Europe/Madrid";
    private final StringBuilder sal = new StringBuilder();
    private int mal;
    private Context c;
    private LocalDate l; // un lunes

    @Override public void onCreate(Bundle b) { super.onCreate(b); start(); }

    private void es(String que, Object a, Object b) { boolean si = String.valueOf(a).equals(String.valueOf(b)); if (!si) mal++; sal.append(si ? "bien  " : "MAL   ").append(que).append(si ? "" : ": sale " + b + ", tenía que ser " + a).append('\n'); }
    private JSONArray lee() throws Exception { return Calendario.lee(c, l.toString(), l.plusDays(28).toString(), Z); }
    private JSONObject busca(String n, LocalDate f) throws Exception { JSONArray e = lee(); for (int i = 0; i < e.length(); i++) if (e.getJSONObject(i).getString("n").equals(n) && e.getJSONObject(i).getString("fecha").equals(f.toString())) return e.getJSONObject(i); return null; }
    private int cuantos(String n) throws Exception { int k = 0; JSONArray e = lee(); for (int i = 0; i < e.length(); i++) if (e.getJSONObject(i).getString("n").equals(n)) k++; return k; }
    private int aplica(JSONObject... x) throws Exception { JSONArray a = new JSONArray(); for (JSONObject o : x) a.put(o.put("t", 1)); return Calendario.aplica(c, a, Z).length(); }
    private JSONObject nuevo(String id, String n, LocalDate f, String hora, String fin, String rep) throws Exception { return new JSONObject().put("k", "evento/" + id).put("crea", true).put("n", n).put("fecha", f.toString()).put("hora", hora == null ? JSONObject.NULL : hora).put("fin", fin).put("rep", rep == null ? JSONObject.NULL : rep); }
    private JSONObject cambio(JSONObject e) throws Exception { return new JSONObject().put("k", "gcambio/x").put("crea", false).put("g", e.getString("g")).put("cal", e.getString("cal")).put("ini", e.getLong("ini")).put("n", e.getString("n")); }

    private static Uri comoGoogle(Uri u) { return u.buildUpon().appendQueryParameter(CalendarContract.CALLER_IS_SYNCADAPTER, "true").appendQueryParameter(Calendars.ACCOUNT_NAME, "yo@ejemplo.es").appendQueryParameter(Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL).build(); }
    private long calendario(String n, int nivel, int principal) {
        ContentValues v = new ContentValues();
        v.put(Calendars.ACCOUNT_NAME, "yo@ejemplo.es"); v.put(Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL); v.put(Calendars.NAME, n); v.put(Calendars.CALENDAR_DISPLAY_NAME, n); v.put(Calendars.CALENDAR_COLOR, 0xFF0000);
        v.put(Calendars.CALENDAR_ACCESS_LEVEL, nivel); v.put(Calendars.OWNER_ACCOUNT, n); v.put(Calendars.IS_PRIMARY, principal); v.put(Calendars.VISIBLE, 1); v.put(Calendars.SYNC_EVENTS, 1);
        return ContentUris.parseId(c.getContentResolver().insert(comoGoogle(Calendars.CONTENT_URI), v));
    }

    @Override public void onStart() {
        c = getTargetContext();
        try { prueba(); } catch (Throwable e) { mal++; sal.append("MAL   ").append(android.util.Log.getStackTraceString(e)); }
        Bundle b = new Bundle();
        b.putString(REPORT_KEY_STREAMRESULT, "\n" + sal + (mal == 0 ? "TODO BIEN\n" : mal + " MAL\n"));
        finish(mal == 0 ? Activity.RESULT_OK : 1, b);
    }

    private void prueba() throws Exception {
        Calendario.GOOGLE = CalendarContract.ACCOUNT_TYPE_LOCAL;
        for (String p : Calendario.PERMISOS) getUiAutomation().grantRuntimePermission(c.getPackageName(), p);
        c.getContentResolver().delete(comoGoogle(Calendars.CONTENT_URI), Calendars.ACCOUNT_TYPE + "=?", new String[]{CalendarContract.ACCOUNT_TYPE_LOCAL});
        l = LocalDate.now().plusDays(7).with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        es("sin calendarios de Google", 0, Calendario.cuentas(c).length());
        long fest = calendario("Festivos", Calendars.CAL_ACCESS_READ, 0), otro = calendario("Familia", Calendars.CAL_ACCESS_OWNER, 0), mio = calendario("yo@ejemplo.es", Calendars.CAL_ACCESS_OWNER, 1);
        es("dos donde apuntar", 2, Calendario.cuentas(c).length());
        es("el principal, primero", mio, Calendario.cuentas(c).getJSONObject(0).getLong("id"));
        Calendario.elige(c, otro); es("el elegido, primero", otro, Calendario.cuentas(c).getJSONObject(0).getLong("id")); Calendario.quita(c);
        Calendario.refresca(c);

        es("se crean siete", 7, aplica(nuevo("a", "Dentista", l, "10:30", "11:15", null), nuevo("b", "Cumple", l, null, null, null), nuevo("c", "Inglés", l, "18:00", null, "semana"), nuevo("d", "Diario", l.plusDays(5), "09:00", "09:30", "laborable"),
            nuevo("e", "Fiesta", l, "22:00", "01:00", null), nuevo("f", "Riego", l, null, null, "dia").put("hasta", l.plusDays(4).toString()).put("saltos", new JSONArray().put(l.plusDays(2).toString())), nuevo("g", "Curso", l, "12:00", "13:00", "dia").put("hasta", l.plusDays(4).toString()).put("saltos", new JSONArray().put(l.plusDays(2).toString())).put("lugar", "Aula 3")));
        JSONObject e = busca("Dentista", l);
        es("hora", "10:30", e.getString("hora")); es("fin", "11:15", e.getString("fin")); es("sabe de cuál viene", "a", e.optString("de")); es("en el principal", String.valueOf(mio), e.getString("cal")); es("no es serie", false, e.optBoolean("serie"));
        es("todo el día sin hora", true, busca("Cumple", l).isNull("hora")); es("todo el día acaba ese día", l, busca("Cumple", l).getString("finFecha"));
        es("semanal", 4, cuantos("Inglés")); es("sin fin, una hora", "19:00", busca("Inglés", l).getString("fin"));
        es("lunes a viernes, empieza en lunes", 15, cuantos("Diario"));
        es("pasa de medianoche", l.plusDays(1), busca("Fiesta", l).getString("finFecha"));
        es("todo el día con tope y salto", 4, cuantos("Riego")); es("con hora, tope y salto", 4, cuantos("Curso")); es("lugar", "Aula 3", busca("Curso", l).getString("lugar"));

        aplica(nuevo("a", "Dentista", l, "10:45", "11:30", null));
        es("repetir no duplica", 1, cuantos("Dentista")); es("y se queda lo último", "10:45", busca("Dentista", l).getString("hora"));

        aplica(cambio(busca("Dentista", l)).put("n", "Dentista Ana").put("fecha", l.plusDays(1).toString()).put("hora", "12:00").put("fin", "12:30"));
        es("se mueve de día", "12:00", busca("Dentista Ana", l.plusDays(1)).getString("hora")); es("y no queda el viejo", 0, cuantos("Dentista"));
        aplica(cambio(busca("Dentista Ana", l.plusDays(1))).put("fecha", l.toString()).put("hora", JSONObject.NULL).put("fin", JSONObject.NULL));
        es("pasa a todo el día", true, busca("Dentista Ana", l).isNull("hora"));
        aplica(cambio(busca("Dentista Ana", l)).put("fecha", l.toString()).put("hora", "08:00").put("fin", "09:00"));
        es("y vuelve a tener hora", "09:00", busca("Dentista Ana", l).getString("fin"));

        LocalDate s2 = l.plusDays(7), s3 = l.plusDays(14);
        JSONObject ing = cambio(busca("Inglés", s2)).put("fecha", s2.plusDays(1).toString()).put("hora", "17:00").put("fin", "18:30");
        es("sin subir a Google, espera", 0, aplica(ing)); es("y no se pierde nada", 4, cuantos("Inglés"));
        for (String n : new String[]{"Inglés", "Riego"}) { ContentValues g = new ContentValues(); g.put(Events._SYNC_ID, "g-" + n); c.getContentResolver().update(comoGoogle(ContentUris.withAppendedId(Events.CONTENT_URI, Long.parseLong(busca(n, l).getString("g")))), g, null, null); }
        es("ya en Google, se aplica", 1, aplica(ing));
        es("un día de la serie se mueve", "18:30", busca("Inglés", s2.plusDays(1)).getString("fin")); es("sigue siendo serie", true, busca("Inglés", s2.plusDays(1)).optBoolean("serie")); es("siguen cuatro", 4, cuantos("Inglés"));
        aplica(ing); es("repetirlo no lo duplica", 4, cuantos("Inglés"));
        aplica(cambio(busca("Inglés", s2.plusDays(1))).put("fecha", s2.plusDays(2).toString()).put("hora", "17:00").put("fin", "18:00"));
        es("el día movido se vuelve a mover", 1, busca("Inglés", s2.plusDays(2)) == null ? 0 : 1); es("y siguen cuatro", 4, cuantos("Inglés"));
        aplica(cambio(busca("Inglés", s2.plusDays(2))).put("borrar", true)); es("se borra el movido", 3, cuantos("Inglés"));
        aplica(cambio(busca("Inglés", s3)).put("borrar", true)); es("se borra un día normal", 2, cuantos("Inglés"));
        aplica(cambio(busca("Inglés", l)).put("todos", true).put("n", "Francés")); es("toda la serie cambia de nombre", 2, cuantos("Francés"));
        aplica(cambio(busca("Francés", l)).put("todos", true).put("borrar", true)); es("se borra la serie", 0, cuantos("Francés"));
        aplica(cambio(busca("Cumple", l)).put("borrar", true)); es("se borra uno suelto", 0, cuantos("Cumple"));
        aplica(cambio(busca("Riego", l)).put("fecha", l.toString()).put("hora", "07:00").put("fin", "07:30")); es("un día entero de una serie pasa a tener hora", "07:00", busca("Riego", l).getString("hora")); es("y siguen cuatro", 4, cuantos("Riego"));
        es("lo de la conexión vieja no molesta", 1, aplica(new JSONObject().put("k", "gcambio/v").put("g", "abc@google.com").put("ini", 1).put("borrar", true)));

        ContentValues v = new ContentValues();
        v.put(Events.CALENDAR_ID, fest); v.put(Events.TITLE, "Festivo"); v.put(Events.ALL_DAY, 1); v.put(Events.EVENT_TIMEZONE, "UTC"); v.put(Events.DTSTART, l.toEpochDay() * 86_400_000L); v.put(Events.DTEND, (l.toEpochDay() + 2) * 86_400_000L);
        c.getContentResolver().insert(comoGoogle(Events.CONTENT_URI), v);
        es("festivo de solo lectura", true, busca("Festivo", l).optBoolean("solo")); es("dura dos días", l.plusDays(1), busca("Festivo", l).getString("finFecha"));
        c.getContentResolver().delete(comoGoogle(Calendars.CONTENT_URI), Calendars.ACCOUNT_TYPE + "=?", new String[]{CalendarContract.ACCOUNT_TYPE_LOCAL});
    }
}
