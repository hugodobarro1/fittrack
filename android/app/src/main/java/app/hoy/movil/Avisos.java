package app.hoy.movil;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Scanner;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Los avisos sin navegador: el servidor los deja en un buzón con un número secreto de este móvil y aquí se recogen cada cuarto de hora. */
public class Avisos extends BroadcastReceiver {
    private static final String CANAL = "avisos", RECOGE = "app.hoy.movil.RECOGE", CONTESTA = "app.hoy.movil.CONTESTA";
    static final ExecutorService HILO = Executors.newSingleThreadExecutor();

    private static SharedPreferences caja(Context c) { return c.getSharedPreferences("avisos", Context.MODE_PRIVATE); }

    static String id(Context c) {
        String v = caja(c).getString("id", null);
        if (v != null) return v;
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        caja(c).edit().putString("id", s.toString()).commit();
        return s.toString();
    }

    /** El reloj del servidor pasa a y cuarto, y media, menos cuarto y en punto, de 6 a 24. Aquí, dos minutos después. */
    static void programa(Context c) {
        if (caja(c).getString("id", null) == null && !Calendario.puesto(c)) return; // ni avisos ni calendario
        Calendar t = Calendar.getInstance();
        t.add(Calendar.MINUTE, 15 - Math.floorMod(t.get(Calendar.MINUTE) - 2, 15));
        t.set(Calendar.SECOND, 0);
        if (t.get(Calendar.HOUR_OF_DAY) < 6) { t.set(Calendar.HOUR_OF_DAY, 6); t.set(Calendar.MINUTE, 2); }
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Avisos.class).setAction(RECOGE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), p);
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), p);
    }

    @Override public void onReceive(Context c, Intent i) {
        PendingResult r = goAsync();
        if (CONTESTA.equals(i.getAction())) { HILO.execute(() -> { try { contesta(c, i); } finally { r.finish(); } }); return; }
        programa(c);
        recoge(c, r::finish);
    }

    static void recoge(Context contexto, Runnable luego) {
        Context c = contexto.getApplicationContext();
        HILO.execute(() -> {
            try {
                // Primero los avisos: con el móvil dormido Android solo deja unos segundos de red.
                if (caja(c).getString("id", null) != null) try { buzon(c); } catch (Exception e) { /* sin conexión: siguen en el buzón */ }
                if (Calendario.puesto(c)) try { Calendario.vuelta(c); } catch (Exception e) { /* a la siguiente */ }
            } finally { if (luego != null) luego.run(); }
        });
    }

    /** El servidor no borra un aviso hasta que aquí se dice que ha llegado, en la visita siguiente. Así no se pierde si se corta la conexión. */
    private static void buzon(Context c) throws Exception {
        JSONArray antes = new JSONArray(caja(c).getString("vistos", "[]")), ya = new JSONArray();
        JSONArray l = pide("avisos", new JSONObject().put("que", "recoge").put("app", id(c)).put("vistos", antes)).getJSONArray("l");
        for (JSONObject a : nuevos(l, antes, ya)) ensena(c, a);
        caja(c).edit().putString("vistos", ya.toString()).commit();
    }
    /** Los que no se han enseñado ya. En ya quedan apuntados todos los que han llegado. */
    static List<JSONObject> nuevos(JSONArray l, JSONArray antes, JSONArray ya) throws JSONException {
        Set<String> v = new HashSet<>();
        for (int n = 0; n < antes.length(); n++) v.add(antes.getString(n));
        List<JSONObject> s = new ArrayList<>();
        for (int n = 0; n < l.length(); n++) {
            JSONObject a = l.getJSONObject(n);
            String m = a.optString("visto"); // vacío si el servidor es el de antes, que los borra al darlos
            if (!m.isEmpty()) ya.put(m);
            if (m.isEmpty() || !v.contains(m)) s.add(a);
        }
        return s;
    }

    static JSONObject pide(String a, JSONObject b) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(Inicio.CASA + "/api/" + a).openConnection();
        try {
            h.setConnectTimeout(4000); h.setReadTimeout(10_000); h.setDoOutput(true); h.setRequestMethod("POST"); h.setRequestProperty("content-type", "application/json");
            try (OutputStream o = h.getOutputStream()) { o.write(b.toString().getBytes(StandardCharsets.UTF_8)); }
            int s = h.getResponseCode();
            if (s != 200) return new JSONObject().put("estado", s);
            try (InputStream f = h.getInputStream(); Scanner t = new Scanner(f, "UTF-8").useDelimiter("\\A")) { return new JSONObject(t.hasNext() ? t.next() : "{}"); }
        } finally { h.disconnect(); }
    }

    private static Notification.Builder base(Context c, String titulo, String texto, String ir) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(CANAL, "Avisos de Hoy", NotificationManager.IMPORTANCE_HIGH));
        Intent abre = new Intent(c, Inicio.class).putExtra("ir", ir).setData(Uri.parse("hoy://aviso/" + Uri.encode(ir))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return new Notification.Builder(c, CANAL).setSmallIcon(R.drawable.insignia).setColor(0xFFEC2422).setContentTitle(titulo).setContentText(texto).setStyle(new Notification.BigTextStyle().bigText(texto)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, abre, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }

    private static Notification.Action boton(Context c, JSONObject a, String que, String nombre) {
        String k = a.optString("k", "hoy");
        Intent i = new Intent(c, Avisos.class).setAction(CONTESTA).setData(Uri.parse("hoy://contesta/" + Uri.encode(k) + "/" + Uri.encode(que))).putExtra("aviso", a.toString()).putExtra("que", que);
        return new Notification.Action.Builder(null, nombre, PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build();
    }

    private static void ensena(Context c, JSONObject a) {
        Notification.Builder n = base(c, a.optString("titulo", "Hoy"), a.optString("texto"), a.optString("ir", "hoy"));
        JSONArray b = a.optJSONArray("botones");
        if (a.has("vale") && b != null) for (int i = 0; i < b.length(); i++) n.addAction(boton(c, a, b.optJSONArray(i).optString(0), b.optJSONArray(i).optString(1)));
        pon(c, a, n);
    }

    private static void pon(Context c, JSONObject a, Notification.Builder n) { try { c.getSystemService(NotificationManager.class).notify(a.optString("k", "hoy"), 1, n.build()); } catch (SecurityException e) { /* los ha apagado */ } }

    private static void contesta(Context c, Intent i) {
        JSONObject a = new JSONObject();
        try {
            a = new JSONObject(i.getStringExtra("aviso"));
            JSONObject x = pide("avisos", new JSONObject().put("vale", a.getString("vale")).put("que", i.getStringExtra("que")));
            if (x.optInt("estado") == 404) { pon(c, a, base(c, "Ese aviso ya ha caducado", "Tócalo y lo marcas en la app.", a.optString("ir", "hoy")).setOnlyAlertOnce(true)); return; }
            boolean d = x.optBoolean("deshacer");
            Notification.Builder n = base(c, x.getString("dicho"), d ? "Si ha sido sin querer, deshazlo." : "", a.optString("ir", "hoy")).setOnlyAlertOnce(true).setTimeoutAfter(d ? 7000 : 3500);
            if (d) n.addAction(boton(c, a, "deshaz", "Deshacer"));
            pon(c, a, n);
        } catch (Exception e) {
            Notification.Builder n = base(c, "No se ha guardado", a.optString("titulo") + ". Prueba otra vez cuando tengas conexión.", a.optString("ir", "hoy")).setOnlyAlertOnce(true);
            JSONArray b = a.optJSONArray("botones");
            if (b != null) for (int k = 0; k < b.length(); k++) n.addAction(boton(c, a, b.optJSONArray(k).optString(0), b.optJSONArray(k).optString(1)));
            pon(c, a, n);
        }
    }
}
