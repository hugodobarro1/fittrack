package app.hoy.movil;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import org.json.JSONException;
import org.json.JSONObject;

/** Recibe la sesión de Mercadona desde tu navegador. No la guarda ni la escribe en ningún sitio: se la pasa a Tienda, que la deja en la web del súper de este móvil. */
public class Cuenta extends Activity {
    private static final long PLAZO = 45 * 60_000L;
    private static SharedPreferences notas(Context c) { return c.getSharedPreferences("cuenta", MODE_PRIVATE); }
    /** Lo has empezado tú en Hoy: durante un rato se admite una sesión. Así ninguna página puede colar la cuenta de otro. */
    static void espera(Context c) { notas(c).edit().putLong("hasta", System.currentTimeMillis() + PLAZO).apply(); }

    static boolean navegador(Activity a) {
        // Con nombre: sin él se abriría la app de Mercadona.
        for (String p : new String[]{"com.brave.browser", "com.android.chrome"})
            try { a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://tienda.mercadona.es/?authenticate-user=")).setPackage(p).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (ActivityNotFoundException | SecurityException e) { /* el siguiente */ }
        return false;
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent i = getIntent();
        String s = sesion(i.getStringExtra("u"), i.getStringExtra("t"), i.getStringExtra("r"));
        setIntent(new Intent());
        long queda = notas(this).getLong("hasta", 0) - System.currentTimeMillis();
        AlertDialog.Builder d = new AlertDialog.Builder(this).setOnDismissListener(x -> finish());
        if (queda <= 0 || queda > PLAZO) d.setTitle("Empieza desde Hoy").setMessage("Por seguridad, solo traigo tu cuenta si lo pides antes en Hoy. Pulsa allí «Abrir Mercadona» y vuelve a tocar el marcador.").setPositiveButton("Ir a Hoy", (x, n) -> Tienda.guia(this)).setNegativeButton("Cancelar", null);
        else if (s == null) d.setTitle("No ha llegado bien tu cuenta").setMessage("Entra en Mercadona en tu navegador y vuelve a tocar el marcador.").setPositiveButton("Entendido", null);
        else d.setTitle("¿Usar tu cuenta de Mercadona en Hoy?").setMessage("Se queda guardada solo en este móvil. Puedes borrarla cuando quieras en Ajustes, Tu cuenta de Mercadona.")
            .setPositiveButton("Sí, usarla", (x, n) -> { notas(this).edit().remove("hasta").apply(); Tienda.sesion(this, s); }).setNegativeButton("Cancelar", null);
        d.show();
    }

    private static String sesion(String u, String t, String r) {
        if (u == null || t == null || !u.matches("[A-Za-z0-9-]{1,64}") || !t.matches("[A-Za-z0-9_-]+(\\.[A-Za-z0-9_-]+){2}") || t.length() > 8000) return null;
        if (r != null && !r.matches("[\\x21-\\x7e]{0,8000}")) return null;
        try { return new JSONObject().put("uuid", u).put("token", t).put("refreshToken", r == null ? "" : r).put("userUuid", u).toString(); } catch (JSONException e) { return null; }
    }
}
