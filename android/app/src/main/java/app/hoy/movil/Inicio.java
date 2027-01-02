package app.hoy.movil;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.core.content.FileProvider;
import java.io.File;

/** La app. Carga la web publicada, así que las mejoras llegan solas; lo que una web no puede hacer aquí lo hace el Puente. */
public class Inicio extends Activity {
    static final String CASA = "https://fittrack-puce-two.vercel.app";
    private static final int FOTO = 7, CAMARA = 24; // los permisos 21 a 23 son del Puente
    private WebView web;
    private Puente puente;
    private ValueCallback<Uri[]> elige;
    private Uri camara;
    private Runnable trasCamara;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout caja = new FrameLayout(this);
        web = Pantalla.monta(this, caja);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        puente = new Puente(this, caja, web);
        web.setWebViewClient(new Pantalla.Cliente(this) {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                if (!r.isForMainFrame() || nuestra(r.getUrl())) return false;
                Pantalla.fuera(Inicio.this, r.getUrl());
                return true;
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError e) {
                // Solo pasa la primera vez sin conexión: después la app se abre desde su copia.
                if (r.isForMainFrame()) w.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:18px system-ui;padding:40vh 28px 0;text-align:center'><p>No hay conexión.</p><a style='color:#0b0b0b' href='" + CASA + "/#hoy'>Probar otra vez</a>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> c, FileChooserParams p) { return elige(c, p); }
            // La cámara en directo, para los códigos de barras: solo a nuestra web y solo la imagen.
            @Override public void onPermissionRequest(PermissionRequest r) {
                if (!nuestra(r.getOrigin()) || r.getResources().length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r.getResources()[0])) { r.deny(); return; }
                conCamara(() -> { if (hayCamara()) r.grant(r.getResources()); else r.deny(); });
            }
        });
        web.setDownloadListener((u, agente, disposicion, tipo, n) -> Pantalla.fuera(this, Uri.parse(u)));
        if (b == null || web.restoreState(b) == null) web.loadUrl(destino(getIntent()));
        Avisos.programa(this);
    }

    private static boolean nuestra(Uri u) { return "https".equals(u.getScheme()) && CASA.equals("https://" + u.getAuthority()); }

    private static String destino(Intent i) {
        Uri u = i.getData();
        String ir = i.getStringExtra("ir");
        if (ir != null && ir.matches("[a-z0-9-]{1,60}")) return CASA + "/#" + ir;
        if (u == null || !u.isHierarchical()) return CASA + "/#hoy";
        if (nuestra(u)) return u.toString();
        if ("hoy".equals(u.getScheme()) && ("mercadona-2".equals(u.getQueryParameter("ir")) || "mercadona-e".equals(u.getQueryParameter("ir")))) return CASA + "/#" + u.getQueryParameter("ir"); // desde favorito.html y extension.html
        String casa = "hoy".equals(u.getScheme()) && "entra".equals(u.getHost()) ? u.getQueryParameter("casa") : null;
        return CASA + (casa != null && casa.matches("[a-f0-9]{32}") ? "/#acceso-" + casa : "/#hoy");
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (i.getData() != null || i.hasExtra("ir")) web.loadUrl(destino(i)); }

    private boolean hayCamara() { return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED; }
    /** Pide la cámara si hace falta y sigue, se diga que sí o que no. */
    private void conCamara(Runnable r) {
        if (hayCamara()) { r.run(); return; }
        Runnable antes = trasCamara;
        trasCamara = antes == null ? r : () -> { antes.run(); r.run(); }; // una sola pregunta aunque lo pidan dos
        if (antes == null) requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMARA);
    }

    private boolean elige(ValueCallback<Uri[]> c, WebChromeClient.FileChooserParams p) {
        if (elige != null) elige.onReceiveValue(null);
        elige = c;
        boolean varias = p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE, imagen = false;
        for (String t : p.getAcceptTypes()) imagen |= t.startsWith("image/");
        if (imagen) { conCamara(() -> { if (elige == c) foto(varias); }); return true; }
        camara = null;
        return abre(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, varias));
    }
    private boolean abre(Intent i) {
        try { startActivityForResult(i, FOTO); return true; } catch (Exception e) { elige.onReceiveValue(null); elige = null; return true; }
    }
    private void foto(boolean varias) {
        Intent galeria = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, varias);
        Intent todo = Intent.createChooser(galeria, "Añadir una foto");
        camara = null;
        if (hayCamara()) try { // con el permiso declarado, sin él Android no deja ni abrir su cámara
            File d = new File(getCacheDir(), "fotos");
            d.mkdirs();
            File[] viejas = d.listFiles();
            if (viejas != null) for (File f : viejas) f.delete();
            camara = FileProvider.getUriForFile(this, "app.hoy.movil.fotos", File.createTempFile("foto", ".jpg", d));
            Intent saca = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, camara).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            saca.setClipData(ClipData.newRawUri("", camara));
            todo.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{saca});
        } catch (Exception e) { camara = null; }
        abre(todo);
    }

    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d);
        if (q != FOTO || elige == null) return;
        Uri[] l = null;
        if (r == RESULT_OK) {
            if (d != null && d.getClipData() != null && d.getClipData().getItemCount() > 0 && d.getClipData().getItemAt(0).getUri() != null) {
                l = new Uri[d.getClipData().getItemCount()];
                for (int i = 0; i < l.length; i++) l[i] = d.getClipData().getItemAt(i).getUri();
            } else if (d != null && d.getData() != null) l = new Uri[]{d.getData()};
            else if (camara != null) l = new Uri[]{camara};
        }
        elige.onReceiveValue(l);
        elige = null;
    }

    @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { super.onRequestPermissionsResult(q, p, r); if (q == CAMARA) { Runnable x = trasCamara; trasCamara = null; if (x != null) x.run(); return; } puente.permiso(q, r.length > 0 && r[0] == 0); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); Pantalla.guarda(web, b); }
    @Override protected void onPause() { super.onPause(); puente.pausa(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); puente.vuelve(); Ayudantes.ponAlDia(this); Avisos.recoge(this, null); Renueva.siToca(this, () -> { if (!isDestroyed()) puente.cuenta(); }); }
    @Override protected void onDestroy() { puente.cierra(); web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
}
