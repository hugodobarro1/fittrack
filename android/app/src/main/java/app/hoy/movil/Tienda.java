package app.hoy.movil;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.regex.Pattern;

/** La web de Mercadona con tu sesión. Solo añade el ayudante que mete la lista en el carrito: no ve contraseñas ni paga. */
public class Tienda extends Activity {
    private static final String TIENDA = "https://tienda.mercadona.es";
    // Números de producto y cantidades, y nada más: cualquier otra cosa que llegue de fuera se ignora.
    private static final Pattern LISTA = Pattern.compile("[0-9.]{1,12}\\*[0-9.]{1,6}(_[0-9.]{1,12}\\*[0-9.]{1,6}){0,99}");
    private WebView web;
    private String ayudante;
    private boolean alEmpezar;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout caja = new FrameLayout(this);
        caja.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        caja.addView(web);
        setContentView(caja);
        WindowCompat.getInsetsController(getWindow(), caja).setAppearanceLightStatusBars(true);
        ViewCompat.setOnApplyWindowInsetsListener(caja, (v, i) -> {
            Insets s = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        WebSettings a = web.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true); // el pago pasa por el banco

        ayudante = lee();
        alEmpezar = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        if (alEmpezar) WebViewCompat.addDocumentStartJavaScript(web, ayudante, Collections.singleton(TIENDA));
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView w, String u, Bitmap i) { if (!alEmpezar && u.startsWith(TIENDA + "/")) w.evaluateJavascript(ayudante, null); }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                String e = r.getUrl().getScheme();
                if ("https".equals(e)) return false;
                if (!r.isForMainFrame()) return true;
                // Solo para teléfono, correo y Bizum o la app del banco; nunca un intent armado por la página.
                if (e != null && !e.matches("http|intent|file|content|javascript|data")) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException x) { /* no está instalada */ }
                return true;
            }
        });
        if (b == null || web.restoreState(b) == null) abre(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); abre(i); }

    private void abre(Intent i) {
        Uri u = i.getData();
        String l = u != null && u.isHierarchical() ? u.getQueryParameter("l") : null;
        web.loadUrl(TIENDA + "/" + (l != null && LISTA.matcher(l).matches() ? "?hoy=" + Uri.encode(l) : ""));
    }

    private String lee() {
        try (InputStream f = getAssets().open("hoy-carrito.user.js")) {
            byte[] x = new byte[f.available()];
            int n = 0, k;
            while (n < x.length && (k = f.read(x, n, x.length - n)) > 0) n += k;
            return new String(x, 0, n, StandardCharsets.UTF_8);
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onPause() { CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
