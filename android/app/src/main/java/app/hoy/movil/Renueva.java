package app.hoy.movil;

import android.annotation.SuppressLint;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Mantiene viva tu sesión de Mercadona para no tener que traerla otra vez: cada dos días, al abrir Hoy, le pide a la tienda que la renueve, como hace su propia web. */
final class Renueva {
    private static final long CADA = 2 * 24 * 3600_000L;
    // Todo pasa dentro de la página: aquí solo llega si ha ido bien (1), si ha caducado (0), si no hay ninguna (3) o si no se ha podido saber (2).
    static final String PIDE = "(async()=>{window.hoyR='';let s=null,de=null;try{s=JSON.parse(de=localStorage.getItem('MO-user'))}catch(e){}if(!s||!s.token){window.hoyR='3';return}if(!s.refreshToken){window.hoyR='2';return}"
        + "try{const r=await fetch('/api/auth/tokens/',{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({refresh_token:s.refreshToken})});"
        + "if(r.status===401||r.status===400){window.hoyR='0';return}if(!r.ok){window.hoyR='2';return}const j=await r.json();if(!j.access_token){window.hoyR='2';return}"
        + "if(localStorage.getItem('MO-user')!==de){window.hoyR='2';return}" // mientras tanto la has borrado o has puesto otra: no se pisa
        + "localStorage.setItem('MO-user',JSON.stringify({...s,uuid:j.customer_id||s.uuid,userUuid:j.customer_id||s.uuid,token:j.access_token,refreshToken:j.refresh_token||s.refreshToken}));window.hoyR='1'}catch(e){window.hoyR='2'}})();1";
    private static WebView web;
    private static Runnable alAcabar;
    private Renueva() { }

    @SuppressLint("SetJavaScriptEnabled") static void siToca(Context x, Runnable fin) {
        Context c = x.getApplicationContext();
        if (web != null || Tienda.abierta() || Cuenta.sabe(c) && !Cuenta.puesta(c) || Math.abs(System.currentTimeMillis() - Cuenta.renovada(c)) < CADA) return;
        alAcabar = fin;
        web = new WebView(c);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        Handler h = new Handler(Looper.getMainLooper());
        web.setWebViewClient(new WebViewClient() {
            private boolean ya;
            @Override public void onPageFinished(WebView w, String u) { if (ya || w != web) return; ya = true; w.evaluateJavascript(PIDE, null); h.postDelayed(() -> mira(c, h, 20), 1000); }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { if (w == web) cierra(); return true; }
        });
        web.loadDataWithBaseURL("https://tienda.mercadona.es/hoy", "<title>Hoy</title>", "text/html", "utf-8", null);
        WebView este = web;
        h.postDelayed(() -> { if (web == este) cierra(); }, 60_000);
    }
    private static void mira(Context c, Handler h, int quedan) {
        if (web == null) return;
        web.evaluateJavascript("window.hoyR||''", r -> {
            if (web == null) return;
            if ("\"\"".equals(r) && quedan > 0) { h.postDelayed(() -> mira(c, h, quedan - 1), 1000); return; }
            if ("\"1\"".equals(r)) Cuenta.puesta(c, true, true); else if ("\"0\"".equals(r)) Cuenta.puesta(c, false, false); else if ("\"3\"".equals(r)) Cuenta.borrada(c);
            Runnable f = alAcabar;
            cierra();
            if (f != null) f.run();
        });
    }
    private static void cierra() { WebView w = web; web = null; alAcabar = null; if (w != null) w.destroy(); }
}
