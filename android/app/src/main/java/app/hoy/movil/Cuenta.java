package app.hoy.movil;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import java.security.SecureRandom;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Recibe la sesión de Mercadona desde tu navegador. No la guarda ni la escribe en ningún sitio: se la pasa a Tienda, que la deja en la web del súper de este móvil. */
public class Cuenta extends Activity {
    private static final String ENTRA = "https://tienda.mercadona.es/?authenticate-user=&hoy-traer=";
    private static final long PLAZO = 45 * 60_000L;
    private static SharedPreferences notas(Context c) { return c.getSharedPreferences("cuenta", MODE_PRIVATE); }
    /** Lo has empezado tú en Hoy: durante un rato se admite una sesión. Así ninguna página puede colar la cuenta de otro. */
    static void espera(Context c) { notas(c).edit().putLong("hasta", System.currentTimeMillis() + PLAZO).apply(); }
    /** La dirección lleva un código de un solo uso. Si la extensión lo devuelve, es la respuesta a lo que has pedido tú y no hace falta preguntar. */
    static String entra(Context c) {
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format(Locale.ROOT, "%02x", x));
        notas(c).edit().putString("codigo", s.toString()).apply();
        return ENTRA + s;
    }

    /** Si hay una cuenta abierta en la web de Mercadona de la app. Lo apunta Tienda cada vez que la ve: solo sí o no. */
    static boolean puesta(Context c) { return notas(c).getBoolean("puesta", false); }
    /** Falso hasta que se ha mirado una vez: quien viene de la versión 5 puede tenerla ya puesta. */
    static boolean sabe(Context c) { return notas(c).contains("puesta"); }
    /** Ha dejado de valer sin que la borres tú. */
    static boolean caducada(Context c) { return notas(c).getBoolean("caducada", false); }
    static long renovada(Context c) { return notas(c).getLong("renovada", 0); }
    static void puesta(Context c, boolean si, boolean nueva) {
        SharedPreferences.Editor e = notas(c).edit().putBoolean("puesta", si);
        if (si) { e.remove("caducada"); if (nueva) e.putLong("renovada", System.currentTimeMillis()); } else if (puesta(c)) e.putBoolean("caducada", true);
        e.apply();
    }
    static void borrada(Context c) { notas(c).edit().putBoolean("puesta", false).remove("caducada").remove("renovada").apply(); }

    static boolean navegador(Activity a, String u) {
        // Con nombre: sin él se abriría la app de Mercadona.
        for (String p : new String[]{"com.brave.browser", "com.android.chrome"})
            try { a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)).setPackage(p).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (ActivityNotFoundException | SecurityException e) { /* el siguiente */ }
        return false;
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent i = getIntent();
        String s = sesion(i.getStringExtra("u"), i.getStringExtra("t"), i.getStringExtra("r"));
        String c = i.getStringExtra("c"), espera = notas(this).getString("codigo", null);
        setIntent(new Intent());
        long queda = notas(this).getLong("hasta", 0) - System.currentTimeMillis();
        if (queda > 0 && queda <= PLAZO && s != null && c != null && c.equals(espera)) { usa(s); finish(); return; }
        AlertDialog.Builder d = new AlertDialog.Builder(this).setOnDismissListener(x -> finish());
        if (queda <= 0 || queda > PLAZO) d.setTitle("Empieza desde Hoy").setMessage("Por seguridad, solo traigo tu cuenta si lo pides antes en Hoy. Pulsa allí «Abrir Mercadona» y vuelve a tocar el favorito.").setPositiveButton("Ir a Hoy", (x, n) -> Tienda.guia(this)).setNegativeButton("Cancelar", null);
        else if (s == null) d.setTitle("No ha llegado bien tu cuenta").setMessage("Entra en Mercadona en tu navegador y vuelve a tocar el favorito.").setPositiveButton("Entendido", null);
        else d.setTitle("¿Usar tu cuenta de Mercadona en Hoy?").setMessage("Se queda guardada solo en este móvil. Puedes borrarla cuando quieras en Ajustes, Tu cuenta de Mercadona.")
            .setPositiveButton("Sí, usarla", (x, n) -> usa(s)).setNegativeButton("Cancelar", null);
        d.show();
    }

    private void usa(String s) { notas(this).edit().remove("hasta").remove("codigo").apply(); Tienda.sesion(this, s); }

    private static String sesion(String u, String t, String r) {
        if (u == null || t == null || !u.matches("[A-Za-z0-9-]{1,64}") || !t.matches("[A-Za-z0-9_-]+(\\.[A-Za-z0-9_-]+){2}") || t.length() > 8000) return null;
        if (r != null && !r.matches("[\\x21-\\x7e]{0,8000}")) return null;
        try { return new JSONObject().put("uuid", u).put("token", t).put("refreshToken", r == null ? "" : r).put("userUuid", u).toString(); } catch (JSONException e) { return null; }
    }
}
