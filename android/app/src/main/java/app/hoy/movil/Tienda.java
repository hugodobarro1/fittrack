package app.hoy.movil;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.webkit.ScriptHandler;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;
import java.util.regex.Pattern;

/** La web del súper con tu sesión. Solo añade el ayudante que mete la lista en el carrito: no ve contraseñas ni paga. */
public class Tienda extends Activity {
    private enum Super {
        // Mercadona no deja comprar con su web de móvil, pero sí con la de ordenador: se pide esa.
        MERCADONA("https://tienda.mercadona.es", "/", "hoy-carrito.user.js", true, "[0-9.]{1,12}\\*[0-9.]{1,6}(_[0-9.]{1,12}\\*[0-9.]{1,6}){0,99}"),
        CARREFOUR("https://www.carrefour.es", "/supermercado", "hoy-carrefour.js", false, "[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}(_[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}){0,99}");
        final String web, entra, ayudante;
        final boolean ordenador;
        final Pattern lista; // productos y cantidades, y nada más: cualquier otra cosa que llegue de fuera se ignora
        Super(String web, String entra, String ayudante, boolean ordenador, String lista) { this.web = web; this.entra = entra; this.ayudante = ayudante; this.ordenador = ordenador; this.lista = Pattern.compile(lista); }
    }
    private WebView web;
    private Super tienda;
    private String ayudante, movil;
    private ScriptHandler puesto;
    private boolean alEmpezar;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = Pantalla.monta(this, new FrameLayout(this));
        WebSettings s = web.getSettings();
        movil = s.getUserAgentString();
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true); // el pago pasa por el banco
        alEmpezar = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView w, String u, Bitmap i) { if (!alEmpezar && u.startsWith(tienda.web + "/")) w.evaluateJavascript(ayudante, null); }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                if ("https".equals(r.getUrl().getScheme())) return false;
                if (r.isForMainFrame() && !Pantalla.fuera(Tienda.this, r.getUrl()) && "mercadona".equals(r.getUrl().getScheme())) Pantalla.fuera(Tienda.this, Uri.parse("https://play.google.com/store/apps/details?id=es.mercadona.tienda"));
                return true;
            }
        });
        prepara(b == null ? getIntent().getData() : Uri.parse("hoy://carrito?t=" + b.getString("t")));
        if (b == null || web.restoreState(b) == null) abre(getIntent());
    }

    private void prepara(Uri u) {
        Super t = u != null && u.isHierarchical() && "carrefour".equalsIgnoreCase(u.getQueryParameter("t")) ? Super.CARREFOUR : Super.MERCADONA;
        if (t == tienda) return;
        tienda = t;
        web.getSettings().setUserAgentString(t.ordenador ? movil.replaceFirst("\\([^)]*\\)", "(X11; Linux x86_64)").replace(" Version/4.0", "").replace(" Mobile", "") : movil);
        ayudante = "window.hoyEnApp=1;" + (t.ordenador ? Pantalla.lee(this, "ordenador.js") : "") + Pantalla.lee(this, t.ayudante);
        if (!alEmpezar) return;
        if (puesto != null) puesto.remove();
        puesto = WebViewCompat.addDocumentStartJavaScript(web, ayudante, Collections.singleton(t.web));
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); prepara(i.getData()); abre(i); }

    private void abre(Intent i) {
        Uri u = i.getData();
        String l = u != null && u.isHierarchical() ? u.getQueryParameter("l") : null;
        web.loadUrl(tienda.web + tienda.entra + (l != null && tienda.lista.matcher(l).matches() ? "?hoy=" + Uri.encode(l) : ""));
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("t", tienda.name()); web.saveState(b); }
    @Override protected void onPause() { CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
