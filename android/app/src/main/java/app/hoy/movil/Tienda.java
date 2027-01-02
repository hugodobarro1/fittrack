package app.hoy.movil;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.webkit.ScriptHandler;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;
import java.util.regex.Pattern;

/** La web del súper con tu sesión. Solo añade el ayudante que mete la lista en el carrito: no ve contraseñas ni paga. */
public class Tienda extends Activity {
    private enum Super {
        // Mercadona no deja comprar con su web de móvil, pero sí con la de ordenador: se pide esa.
        MERCADONA("Mercadona", "https://tienda.mercadona.es", "/", "hoy-carrito.user.js", true, "[0-9.]{1,12}\\*[0-9.]{1,6}(_[0-9.]{1,12}\\*[0-9.]{1,6}){0,99}"),
        CARREFOUR("Carrefour", "https://www.carrefour.es", "/supermercado", "hoy-carrefour.js", false, "[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}(_[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}){0,99}");
        final String nombre, web, entra, ayudante;
        final boolean ordenador;
        final Pattern lista; // productos y cantidades, y nada más: cualquier otra cosa que llegue de fuera se ignora
        Super(String nombre, String web, String entra, String ayudante, boolean ordenador, String lista) { this.nombre = nombre; this.web = web; this.entra = entra; this.ayudante = ayudante; this.ordenador = ordenador; this.lista = Pattern.compile(lista); }
    }
    private WebView web;
    private TextView titulo;
    private AlertDialog aviso;
    private Super tienda;
    private String ayudante, movil;
    private ScriptHandler puesto;
    private boolean alEmpezar;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout caja = new FrameLayout(this);
        web = Pantalla.monta(this, caja);
        Pantalla.color(this, caja, Color.BLACK);
        caja.removeView(web);
        LinearLayout todo = new LinearLayout(this);
        todo.setOrientation(LinearLayout.VERTICAL);
        todo.addView(barra());
        todo.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        caja.addView(todo);
        WebSettings s = web.getSettings();
        movil = s.getUserAgentString();
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true); // el pago pasa por el banco
        alEmpezar = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        web.setWebViewClient(new Pantalla.Cliente(this) {
            @Override public void onPageStarted(WebView w, String u, Bitmap i) { if (deGoogle(Uri.parse(u))) { w.stopLoading(); w.loadUrl(tienda.web + tienda.entra); sinGoogle(); return; } if (!alEmpezar && u.startsWith(tienda.web + "/")) w.evaluateJavascript(ayudante, null); }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                if (r.isForMainFrame() && deGoogle(r.getUrl())) { sinGoogle(); return true; }
                if ("https".equals(r.getUrl().getScheme())) return false;
                if (r.isForMainFrame() && !Pantalla.fuera(Tienda.this, r.getUrl()) && "mercadona".equals(r.getUrl().getScheme())) Pantalla.fuera(Tienda.this, Uri.parse("https://play.google.com/store/apps/details?id=es.mercadona.tienda"));
                return true;
            }
        });
        prepara(b == null ? getIntent().getData() : Uri.parse("hoy://carrito?t=" + b.getString("t")));
        if (b == null || web.restoreState(b) == null) abre(getIntent());
    }

    /** Deja claro que esto sigue siendo Hoy, aunque lo de debajo sea la web del súper, y cómo se vuelve. */
    private LinearLayout barra() {
        LinearLayout b = new LinearLayout(this);
        b.setGravity(Gravity.CENTER_VERTICAL);
        b.setPadding(dp(8), dp(4), dp(20), dp(4));
        TextView volver = new TextView(this);
        volver.setText("\u2039  Volver a Hoy");
        volver.setTextColor(Color.WHITE);
        volver.setTextSize(17);
        volver.setTypeface(null, Typeface.BOLD);
        volver.setGravity(Gravity.CENTER_VERTICAL);
        volver.setMinHeight(dp(48));
        volver.setPadding(dp(12), 0, dp(12), 0);
        volver.setOnClickListener(v -> vuelve());
        titulo = new TextView(this);
        titulo.setTextColor(0xFFBDBDBD);
        titulo.setTextSize(15);
        titulo.setGravity(Gravity.END);
        titulo.setMaxLines(1);
        b.addView(volver);
        b.addView(titulo, new LinearLayout.LayoutParams(0, -2, 1));
        return b;
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    /** La compra se queda abierta detrás: si se estaba llenando el carrito, sigue. */
    private void vuelve() { startActivity(new Intent(this, Inicio.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }

    private void prepara(Uri u) {
        Super t = u != null && u.isHierarchical() && "carrefour".equalsIgnoreCase(u.getQueryParameter("t")) ? Super.CARREFOUR : Super.MERCADONA;
        tienda = t;
        titulo.setText("Comprando en " + t.nombre);
        web.getSettings().setUserAgentString(t.ordenador ? movil.replaceFirst("\\([^)]*\\)", "(X11; Linux x86_64)").replace(" Version/4.0", "").replace(" Mobile", "") : movil);
        ayudante = "window.hoyEnApp=1;" + (t.ordenador ? Ayudantes.lee(this, "hoy-ordenador.js") : "") + Ayudantes.lee(this, t.ayudante);
        if (!alEmpezar) return;
        if (puesto != null) puesto.remove();
        puesto = WebViewCompat.addDocumentStartJavaScript(web, ayudante, Collections.singleton(t.web));
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); prepara(i.getData()); abre(i); }

    private static boolean deGoogle(Uri u) { return "accounts.google.com".equals(u.getHost()); }
    /** Google no deja iniciar sesión dentro de otra app. En vez de su pantalla de error, se explica y se sigue en la tienda. */
    private void sinGoogle() {
        if (isFinishing() || aviso != null && aviso.isShowing()) return;
        aviso = new AlertDialog.Builder(this).setTitle("Aquí no se puede entrar con Google")
            .setMessage("Google no lo permite dentro de otras apps. Entra en " + tienda.nombre + " con tu correo.\n\nSi siempre has entrado con Google, escribe ese mismo correo y prueba a recuperar la contraseña.")
            .setPositiveButton("Entendido", null).show();
    }

    private void abre(Intent i) {
        Uri u = i.getData();
        String l = u != null && u.isHierarchical() ? u.getQueryParameter("l") : null;
        web.loadUrl(tienda.web + tienda.entra + (l != null && tienda.lista.matcher(l).matches() ? "?hoy=" + Uri.encode(l) : ""));
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("t", tienda.name()); web.saveState(b); }
    @Override protected void onPause() { CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() { if (aviso != null) aviso.dismiss(); web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else { vuelve(); finish(); } }
}
