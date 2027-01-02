package app.hoy.movil;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Parcel;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Lo común a las dos pantallas: una web a pantalla completa que respeta las barras del móvil. */
final class Pantalla {
    private Pantalla() { }

    /** Si Android cierra la página por falta de memoria, sin esto se cierra la app entera: se vuelve a abrir donde estaba. */
    static class Cliente extends WebViewClient {
        private static final Map<Class<?>, Long> ULTIMA = new HashMap<>(); // por pantalla: Hoy y la tienda comparten proceso, y si cae avisan las dos a la vez
        private final Activity a;
        Cliente(Activity a) { this.a = a; }
        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
            if (a.isFinishing() || a.isDestroyed()) return true;
            long ahora = SystemClock.elapsedRealtime();
            Long antes = ULTIMA.put(a.getClass(), ahora);
            boolean seguida = antes != null && ahora - antes < 20_000;
            if (seguida) a.finish(); else a.recreate();
            return true;
        }
    }

    static WebView monta(Activity a, FrameLayout caja) {
        WebView web = new WebView(a);
        caja.addView(web);
        a.setContentView(caja);
        color(a, caja, Color.WHITE);
        ViewCompat.setOnApplyWindowInsetsListener(caja, (v, i) -> {
            Insets s = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        return web;
    }

    /** Guarda por dónde ibas. Va también lo escrito en la página, y con algo muy largo pegado Android cerraría la app al salir de ella: entonces, sin guardar. */
    static void guarda(WebView web, Bundle b) {
        Bundle x = new Bundle();
        web.saveState(x);
        Parcel p = Parcel.obtain();
        x.writeToParcel(p, 0);
        if (p.dataSize() < 300_000) b.putAll(x);
        p.recycle();
    }

    @SuppressWarnings("deprecation") static void color(Activity a, FrameLayout caja, int c) {
        boolean claro = Color.luminance(c) > 0.5;
        caja.setBackgroundColor(c);
        a.getWindow().setStatusBarColor(c);
        a.getWindow().setNavigationBarColor(c);
        WindowCompat.getInsetsController(a.getWindow(), caja).setAppearanceLightStatusBars(claro);
        WindowCompat.getInsetsController(a.getWindow(), caja).setAppearanceLightNavigationBars(claro);
    }

    /** La app del propio súper; si no está instalada, su ficha en la tienda de Android. */
    static void app(Activity a, String paquete) {
        Intent i = a.getPackageManager().getLaunchIntentForPackage(paquete);
        try { if (i != null) { a.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } } catch (ActivityNotFoundException | SecurityException e) { /* a su ficha */ }
        fuera(a, Uri.parse("https://play.google.com/store/apps/details?id=" + paquete));
    }

    /** Abre fuera lo que no es nuestro. Nunca un intent armado por la página. */
    static boolean fuera(Activity a, Uri u) {
        String e = u.getScheme();
        if (e == null || e.matches("(?i)intent|file|content|javascript|data|about|blob|hoy")) return false;
        try { a.startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); return true; } catch (ActivityNotFoundException | SecurityException x) { return false; }
    }

    static String lee(Context c, String fichero) {
        try (InputStream f = c.getAssets().open(fichero)) {
            byte[] x = new byte[f.available()];
            int n = 0, k;
            while (n < x.length && (k = f.read(x, n, x.length - n)) > 0) n += k;
            return new String(x, 0, n, StandardCharsets.UTF_8);
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
}
