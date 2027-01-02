package app.hoy.movil;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.webkit.ScriptHandler;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.regex.Pattern;

/** La web del súper con tu sesión. Solo añade el ayudante que mete la lista en el carrito: no ve contraseñas ni paga. */
public class Tienda extends Activity {
    private enum Super {
        // Mercadona no deja comprar con su web de móvil, pero sí con la de ordenador: se pide esa.
        MERCADONA("Mercadona", "es.mercadona.tienda", "https://tienda.mercadona.es", "/", "hoy-carrito.user.js", true, "[0-9.]{1,12}\\*[0-9.]{1,6}(_[0-9.]{1,12}\\*[0-9.]{1,6}){0,99}"),
        CARREFOUR("Carrefour", "com.munrodev.crfmobile", "https://www.carrefour.es", "/supermercado", "hoy-carrefour.js", false, "[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}(_[a-z0-9-]{1,160}/R-[A-Za-z0-9-]{1,40}\\*[0-9]{1,2}){0,99}");
        final String nombre, app, web, entra, ayudante;
        final boolean ordenador;
        final Pattern lista; // productos y cantidades, y nada más: cualquier otra cosa que llegue de fuera se ignora
        Super(String nombre, String app, String web, String entra, String ayudante, boolean ordenador, String lista) { this.nombre = nombre; this.app = app; this.web = web; this.entra = entra; this.ayudante = ayudante; this.ordenador = ordenador; this.lista = Pattern.compile(lista); }
    }
    private WebView web;
    private TextView titulo;
    private AlertDialog aviso;
    private Super tienda;
    private String ayudante, movil;
    private ScriptHandler puesto;
    private boolean alEmpezar;
    private static Tienda viva;
    static boolean abierta() { return viva != null; } // mientras lo está, la sesión la renueva su propia web
    private static String llega; // sesión recién traída del navegador; vacía, hay que borrar la que haya. Solo en memoria: nunca en un intent nuestro

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        viva = this;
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
            @Override public void onPageFinished(WebView w, String u) { super.onPageFinished(w, u); if (llega != null) guarda(); else apunta(); }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                if (r.isForMainFrame() && deGoogle(r.getUrl())) { sinGoogle(); return true; }
                if ("https".equals(r.getUrl().getScheme())) return false;
                if ("hoy".equals(r.getUrl().getScheme())) { if (r.isForMainFrame() && "guia".equals(r.getUrl().getHost())) guia(Tienda.this); if (r.isForMainFrame() && "app".equals(r.getUrl().getHost())) Pantalla.app(Tienda.this, tienda.app); return true; }
                if (r.isForMainFrame() && !Pantalla.fuera(Tienda.this, r.getUrl()) && "mercadona".equals(r.getUrl().getScheme())) Pantalla.app(Tienda.this, tienda.app);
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
        AlertDialog.Builder d = new AlertDialog.Builder(this).setTitle("Aquí no se puede entrar con Google");
        if (tienda == Super.MERCADONA) d.setMessage("Google no lo permite dentro de otras apps. Puedes entrar en tu navegador y pasar la cuenta a Hoy.").setPositiveButton("Ver cómo", (x, n) -> guia(this)).setNegativeButton("Cerrar", null);
        else d.setMessage("Google no lo permite dentro de otras apps.").setPositiveButton("Entendido", null);
        aviso = d.show();
    }
    static String app(String t) { return ("carrefour".equals(t) ? Super.CARREFOUR : Super.MERCADONA).app; }
    static void guia(Activity a) { a.startActivity(new Intent(a, Inicio.class).putExtra("ir", "mercadona").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }

    /** Pone en la tienda la sesión que ha confirmado en Cuenta, o borra la que haya si llega vacía. */
    static void sesion(Activity a, String s) {
        llega = s;
        a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("hoy://carrito?t=mercadona"), a, Tienda.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
    /** Apunta si hay una cuenta abierta, para que Hoy lo diga. El dato no se lee, solo si está. */
    private void apunta() {
        if (tienda != Super.MERCADONA || llega != null) return;
        web.evaluateJavascript("(()=>{try{return location.origin!=='" + tienda.web + "'?2:(JSON.parse(localStorage.getItem('MO-user'))||{}).token?1:0}catch(e){return 2}})()", r -> { if ("0".equals(r) || "1".equals(r)) Cuenta.puesta(getApplicationContext(), "1".equals(r), false); });
    }
    private void guarda() {
        String s = llega;
        if (s == null || tienda != Super.MERCADONA) return;
        String pon = s.isEmpty() ? "localStorage.clear();" : "for(const k of Object.keys(localStorage))if(!k.startsWith('hoy:'))localStorage.removeItem(k);localStorage.setItem('hoy:nueva','1');localStorage.setItem('MO-user',atob('" + Base64.encodeToString(s.getBytes(StandardCharsets.US_ASCII), Base64.NO_WRAP) + "'));";
        web.evaluateJavascript("(()=>{if(location.origin!=='" + tienda.web + "')return 0;" + pon + "return 1})()", r -> {
            if (!"1".equals(r) || llega == null) return; // todavía no era su página: al acabar de cargar la siguiente
            llega = null;
            if (s.isEmpty()) Cuenta.borrada(getApplicationContext()); else Cuenta.puesta(getApplicationContext(), true, true);
            CookieManager c = CookieManager.getInstance();
            String l = s.isEmpty() ? c.getCookie(tienda.web) : null;
            if (l != null) for (String x : l.split(";")) for (String de : new String[]{"", "; domain=.mercadona.es", "; domain=tienda.mercadona.es"}) c.setCookie(tienda.web, x.split("=")[0].trim() + "=; path=/; max-age=0" + de);
            if (s.isEmpty()) Toast.makeText(this, "Cuenta borrada de Hoy", Toast.LENGTH_LONG).show(); // si es nueva, lo dice el ayudante cuando la ha comprobado
            web.loadUrl(tienda.web + tienda.entra);
        });
    }

    private void abre(Intent i) {
        Uri u = i.getData();
        String l = u != null && u.isHierarchical() ? u.getQueryParameter("l") : null;
        // Una página vacía de la tienda: la sesión se cambia sin que su web esté funcionando a la vez.
        if (llega != null) { web.stopLoading(); web.loadDataWithBaseURL(tienda.web + "/hoy", "<title>Hoy</title>", "text/html", "utf-8", null); return; }
        web.loadUrl(tienda.web + tienda.entra + (l != null && tienda.lista.matcher(l).matches() ? "?hoy=" + Uri.encode(l) : ""));
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("t", tienda.name()); Pantalla.guarda(web, b); }
    @Override protected void onPause() { apunta(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() { if (viva == this) viva = null; if (aviso != null) aviso.dismiss(); web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else { vuelve(); finish(); } }
}
