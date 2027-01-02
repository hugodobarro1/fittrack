package app.hoy.movil;

import android.Manifest;
import android.accounts.Account;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Instances;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Google Calendar sin pasar por Google: el móvil ya tiene una copia del calendario y la sincroniza él solo.
 * Aquí se lee y se escribe esa copia, con un único permiso de Android. El servidor de Hoy solo recibe los eventos, nunca la cuenta.
 */
final class Calendario {
    static final class Fallo extends Exception { Fallo(String codigo) { super(codigo); } }
    private static final String MIO = "app.hoy.movil";
    static String GOOGLE = "com.google"; // solo la cambia la prueba: Android borra los calendarios de cuentas que no existen
    private static final long DIA = 86_400_000L, HORA = 3_600_000L, REPASO = 6 * HORA;

    private Calendario() { }

    static final String[] PERMISOS = {Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR};
    static boolean permitido(Context c) { for (String p : PERMISOS) if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false; return true; }

    // La llave de tu casa vive en la memoria privada de la app, igual que la de la propia página. Con ella también va con la app cerrada.
    private static SharedPreferences caja(Context c) { return c.getSharedPreferences("calendario", Context.MODE_PRIVATE); }
    static boolean puesto(Context c) { return caja(c).contains("casa"); }
    static void pon(Context c, String casa) { if (!casa.equals(caja(c).getString("casa", null))) caja(c).edit().putString("casa", casa).remove("visto").commit(); }
    static void quita(Context c) { caja(c).edit().clear().commit(); }
    static void elige(Context c, long id) { caja(c).edit().putLong("en", id).commit(); }

    /** Una vuelta entera: recoge lo que Hoy quiere cambiar, lo apunta en el calendario y manda cómo ha quedado. Nunca en el hilo de la pantalla. */
    static void vuelta(Context c) throws Exception {
        String casa = caja(c).getString("casa", null);
        if (casa == null) throw new Fallo("sin-conectar");
        if (!permitido(c)) throw new Fallo("sin-permiso");
        if (cuentas(c).length() == 0) throw new Fallo("sin-calendarios");
        JSONObject p = Avisos.pide("google", new JSONObject().put("casa", casa).put("movil", "pide"));
        if (p.has("estado")) throw new Fallo("sin-servidor");
        if (!p.optBoolean("conectado")) { quita(c); throw new Fallo("sin-conectar"); } // lo has quitado desde otra pantalla
        String zona = p.getString("zona");
        JSONArray hechos = aplica(c, p.getJSONArray("cosas"), zona), eventos = lee(c, p.getString("desde"), p.getString("hasta"), zona);
        int visto = eventos.toString().hashCode();
        long ahora = System.currentTimeMillis();
        if (hechos.length() == 0 && caja(c).contains("visto") && caja(c).getInt("visto", 0) == visto && ahora - caja(c).getLong("cuando", 0) < REPASO) return;
        JSONObject r = Avisos.pide("google", new JSONObject().put("casa", casa).put("movil", "deja").put("hechos", hechos).put("eventos", eventos));
        if (r.has("estado")) throw new Fallo("sin-servidor");
        caja(c).edit().putInt("visto", visto).putLong("cuando", ahora).apply();
    }

    /** Los calendarios de Google donde se puede apuntar. El primero es donde va lo nuevo. */
    static JSONArray cuentas(Context c) throws JSONException {
        JSONArray l = new JSONArray();
        long en = caja(c).getLong("en", -1);
        String orden = Calendars._ID + "=" + en + " DESC, " + Calendars.IS_PRIMARY + " DESC, " + Calendars._ID;
        try (Cursor q = c.getContentResolver().query(Calendars.CONTENT_URI, new String[]{Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME},
            Calendars.ACCOUNT_TYPE + "=? AND " + Calendars.VISIBLE + "=1 AND " + Calendars.SYNC_EVENTS + "=1 AND " + Calendars.CALENDAR_ACCESS_LEVEL + ">=" + Calendars.CAL_ACCESS_CONTRIBUTOR, new String[]{GOOGLE}, orden)) {
            while (q != null && q.moveToNext()) l.put(new JSONObject().put("id", q.getLong(0)).put("n", q.isNull(1) ? q.getString(2) : q.getString(1)));
        }
        return l;
    }

    /** Pide a Android que se ponga al día con Google ahora, por si acabas de apuntar algo en otro aparato. */
    static void refresca(Context c) {
        try (Cursor q = c.getContentResolver().query(Calendars.CONTENT_URI, new String[]{Calendars.ACCOUNT_NAME}, Calendars.ACCOUNT_TYPE + "=?", new String[]{GOOGLE}, null)) {
            Bundle b = new Bundle();
            b.putBoolean(ContentResolver.SYNC_EXTRAS_MANUAL, true);
            b.putBoolean(ContentResolver.SYNC_EXTRAS_EXPEDITED, true);
            Set<String> ya = new HashSet<>();
            while (q != null && q.moveToNext()) if (ya.add(q.getString(0))) ContentResolver.requestSync(new Account(q.getString(0), GOOGLE), CalendarContract.AUTHORITY, b);
        } catch (RuntimeException e) { /* ya se pondrá al día él solo */ }
    }

    // ── Leer ───────────────────────────────────────────────────────────────

    private static Uri entre(long a, long z) { Uri.Builder u = Instances.CONTENT_URI.buildUpon(); ContentUris.appendId(u, a); ContentUris.appendId(u, z); return u.build(); }

    static JSONArray lee(Context c, String desde, String hasta, String zona) throws JSONException {
        ZoneId z = ZoneId.of(zona);
        Map<Long, String> mios = new HashMap<>();
        try (Cursor q = c.getContentResolver().query(Events.CONTENT_URI, new String[]{Events._ID, Events.CUSTOM_APP_URI}, Events.CUSTOM_APP_PACKAGE + "=? AND " + Events.DELETED + "=0", new String[]{MIO}, null)) {
            while (q != null && q.moveToNext()) if (q.getString(1) != null) mios.put(q.getLong(0), q.getString(1).replace("hoy:evento/", ""));
        }
        JSONArray l = new JSONArray();
        String[] que = {Instances.EVENT_ID, Instances.ORIGINAL_ID, Instances.CALENDAR_ID, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.TITLE, Instances.EVENT_LOCATION, Instances.RRULE, Instances.RDATE, Instances.CALENDAR_ACCESS_LEVEL};
        String cuales = Calendars.ACCOUNT_TYPE + "=? AND " + Instances.VISIBLE + "=1 AND IFNULL(" + Instances.STATUS + ",1)<>" + Instances.STATUS_CANCELED + " AND IFNULL(" + Instances.SELF_ATTENDEE_STATUS + ",0)<>" + CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED;
        try (Cursor q = c.getContentResolver().query(entre(dia(desde, z), dia(hasta, z)), que, cuales, new String[]{GOOGLE}, Instances.BEGIN)) {
            while (q != null && q.moveToNext() && l.length() < 1500) {
                boolean todo = q.getInt(5) == 1, suelto = !q.isNull(1);
                long g = suelto ? q.getLong(1) : q.getLong(0), ini = q.getLong(3), fin = q.getLong(4);
                ZoneId zo = todo ? ZoneOffset.UTC : z; // los de todo el día se guardan en hora universal
                ZonedDateTime a = Instant.ofEpochMilli(ini).atZone(zo), b = Instant.ofEpochMilli(todo ? Math.max(ini, fin - DIA) : fin).atZone(zo);
                String fecha = a.toLocalDate().toString(), finFecha = b.toLocalDate().toString();
                JSONObject x = new JSONObject().put("id", g + "|" + ini).put("g", String.valueOf(g)).put("cal", q.getString(2)).put("ini", ini).put("n", corta(q.getString(6), "(Sin título)"))
                    .put("fecha", fecha).put("hora", todo ? JSONObject.NULL : hora(a)).put("fin", todo ? JSONObject.NULL : hora(b));
                // Lo que acaba a medianoche no cuenta como del día siguiente.
                x.put("finFecha", !todo && fin > ini && hora(b).equals("00:00") ? b.toLocalDate().minusDays(1).toString() : finFecha);
                if (!corta(q.getString(7), "").isEmpty()) x.put("lugar", corta(q.getString(7), ""));
                if (suelto || !corta(q.getString(8), "").isEmpty() || !corta(q.getString(9), "").isEmpty()) x.put("serie", true);
                if (q.getInt(10) < Calendars.CAL_ACCESS_CONTRIBUTOR) x.put("solo", true);
                if (mios.containsKey(g)) x.put("de", mios.get(g));
                l.put(x);
            }
        }
        return l;
    }
    private static String corta(String t, String si) { return t == null || t.trim().isEmpty() ? si : t.length() > 200 ? t.substring(0, 200) : t; }
    private static String hora(ZonedDateTime d) { return d.format(DateTimeFormatter.ofPattern("HH:mm")); }
    private static long dia(String f, ZoneId z) { return LocalDate.parse(f).atStartOfDay(z).toInstant().toEpochMilli(); }

    // ── Escribir ───────────────────────────────────────────────────────────

    /** Repetir lo mismo dos veces no duplica nada: si se corta a medias, a la siguiente se termina. */
    static JSONArray aplica(Context c, JSONArray cosas, String zona) throws JSONException {
        JSONArray hechos = new JSONArray();
        for (int i = 0; i < cosas.length(); i++) {
            JSONObject x = cosas.getJSONObject(i);
            try { if (x.optBoolean("crea")) crea(c, x, zona); else cambia(c, x, zona); } catch (RuntimeException | JSONException e) { if (!permitido(c)) break; continue; }
            hechos.put(new JSONObject().put("k", x.getString("k")).put("t", x.getLong("t")));
        }
        return hechos;
    }

    private static String texto(JSONObject x, String k) { return x.isNull(k) ? "" : x.optString(k); }

    /** Día y horas, con la duración aparte: los que se repiten la quieren así. */
    private static long horas(JSONObject x, String zona, ContentValues v) throws JSONException {
        LocalDate f = LocalDate.parse(x.getString("fecha"));
        String h = texto(x, "hora"), fin = texto(x, "fin");
        long a, z;
        if (h.isEmpty()) { a = dia(f.toString(), ZoneOffset.UTC); z = a + DIA; }
        else {
            ZoneId zo = ZoneId.of(zona);
            a = f.atTime(LocalTime.parse(h)).atZone(zo).toInstant().toEpochMilli();
            z = fin.isEmpty() ? a + HORA : f.atTime(LocalTime.parse(fin)).atZone(zo).toInstant().toEpochMilli();
            if (z <= a) z = f.plusDays(1).atTime(LocalTime.parse(fin)).atZone(zo).toInstant().toEpochMilli();
        }
        v.put(Events.DTSTART, a);
        v.put(Events.ALL_DAY, h.isEmpty() ? 1 : 0);
        v.put(Events.EVENT_TIMEZONE, h.isEmpty() ? "UTC" : zona);
        return z - a;
    }
    private static String duracion(ContentValues v, long ms) { return v.getAsInteger(Events.ALL_DAY) == 1 ? "P" + ms / DIA + "D" : "P" + ms / 1000 + "S"; }

    private static void crea(Context c, JSONObject x, String zona) throws JSONException {
        ContentResolver r = c.getContentResolver();
        String marca = "hoy:" + x.getString("k"), rep = texto(x, "rep");
        JSONArray en = cuentas(c);
        if (en.length() == 0) throw new IllegalStateException("sin calendario");
        if (rep.equals("laborable")) { LocalDate f = LocalDate.parse(x.getString("fecha")); while (f.getDayOfWeek().getValue() > 5) f = f.plusDays(1); x.put("fecha", f.toString()); }
        ContentValues v = new ContentValues();
        long dura = horas(x, zona, v);
        v.put(Events.CALENDAR_ID, en.getJSONObject(0).getLong("id"));
        v.put(Events.TITLE, x.getString("n"));
        if (!texto(x, "lugar").isEmpty()) v.put(Events.EVENT_LOCATION, texto(x, "lugar"));
        v.put(Events.CUSTOM_APP_PACKAGE, MIO);
        v.put(Events.CUSTOM_APP_URI, marca);
        if (rep.isEmpty()) v.put(Events.DTEND, v.getAsLong(Events.DTSTART) + dura);
        else { v.put(Events.DURATION, duracion(v, dura)); v.put(Events.RRULE, regla(rep, x, zona)); String s = saltos(x, zona); if (!s.isEmpty()) v.put(Events.EXDATE, s); }
        // Si ya estaba de un intento a medias, se cambia por lo último que hayas puesto.
        r.delete(Events.CONTENT_URI, Events.CUSTOM_APP_PACKAGE + "=? AND " + Events.CUSTOM_APP_URI + "=?", new String[]{MIO, marca});
        if (r.insert(Events.CONTENT_URI, v) == null) throw new IllegalStateException("no se ha creado");
    }
    private static final DateTimeFormatter UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static String regla(String rep, JSONObject x, String zona) {
        String g = rep.equals("dia") ? "FREQ=DAILY" : rep.equals("mes") ? "FREQ=MONTHLY" : rep.equals("año") ? "FREQ=YEARLY" : rep.equals("laborable") ? "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" : "FREQ=WEEKLY", h = texto(x, "hasta");
        if (h.isEmpty()) return g;
        LocalDate f = LocalDate.parse(h);
        return g + ";UNTIL=" + (texto(x, "hora").isEmpty() ? f.format(DateTimeFormatter.BASIC_ISO_DATE) : f.atTime(23, 59).atZone(ZoneId.of(zona)).withZoneSameInstant(ZoneOffset.UTC).format(UTC));
    }
    private static String saltos(JSONObject x, String zona) throws JSONException {
        JSONArray l = x.optJSONArray("saltos");
        StringBuilder s = new StringBuilder();
        for (int i = 0; l != null && i < l.length(); i++) {
            LocalDate f = LocalDate.parse(l.getString(i));
            ZonedDateTime d = texto(x, "hora").isEmpty() ? f.atStartOfDay(ZoneOffset.UTC) : f.atTime(LocalTime.parse(texto(x, "hora"))).atZone(ZoneId.of(zona)).withZoneSameInstant(ZoneOffset.UTC);
            s.append(i == 0 ? "" : ",").append(d.format(UTC));
        }
        return s.toString();
    }

    private static void cambia(Context c, JSONObject x, String zona) throws JSONException {
        if (!x.getString("g").matches("\\d{1,18}")) return; // venía de la conexión de antes
        ContentResolver r = c.getContentResolver();
        long g = Long.parseLong(x.getString("g")), ini = x.getLong("ini");
        boolean borrar = x.optBoolean("borrar");
        String n = texto(x, "n");
        Uri serie = ContentUris.withAppendedId(Events.CONTENT_URI, g);
        ContentValues v = new ContentValues();
        if (x.optBoolean("todos")) {
            if (borrar) r.delete(serie, null, null);
            else if (!n.isEmpty()) { v.put(Events.TITLE, n); r.update(serie, v, null, null); }
            return;
        }
        long id = -1;
        boolean suelto = false, repite = false;
        try (Cursor q = r.query(entre(ini - DIA, ini + 2 * DIA), new String[]{Instances.EVENT_ID, Instances.ORIGINAL_ID, Instances.RRULE, Instances.RDATE},
            Instances.BEGIN + "=" + ini + " AND (" + Instances.EVENT_ID + "=" + g + " OR " + Instances.ORIGINAL_ID + "=" + g + ")", null, null)) {
            if (q != null && q.moveToFirst()) { id = q.getLong(0); suelto = !q.isNull(1); repite = !suelto && !(corta(q.getString(2), "") + corta(q.getString(3), "")).isEmpty(); }
        }
        if (id < 0) return; // ya no está, o ya se movió
        Uri este = ContentUris.withAppendedId(Events.CONTENT_URI, id);
        if (borrar) {
            if (!repite && !suelto) { r.delete(este, null, null); return; }
            v.put(Events.STATUS, Events.STATUS_CANCELED);
        } else {
            if (!n.isEmpty()) v.put(Events.TITLE, n);
            if (!texto(x, "fecha").isEmpty()) { long dura = horas(x, zona, v); if (repite) v.put(Events.DURATION, duracion(v, dura)); else v.put(Events.DTEND, v.getAsLong(Events.DTSTART) + dura); }
        }
        if (repite) { // un solo día de una serie: Android lo guarda aparte
            // Hasta que la serie no está en Google, Android se hace un lío y esconde los demás días: se deja para la siguiente vuelta.
            try (Cursor q = r.query(serie, new String[]{Events._SYNC_ID}, null, null, null)) { if (q == null || !q.moveToFirst() || q.isNull(0)) throw new IllegalStateException("aún sin subir"); }
            v.put(Events.ORIGINAL_INSTANCE_TIME, ini);
            if (r.insert(ContentUris.withAppendedId(Events.CONTENT_EXCEPTION_URI, g), v) == null) throw new IllegalStateException("no se ha cambiado");
        } else r.update(este, v, null, null);
    }
}
