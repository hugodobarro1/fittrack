package app.hoy.movil;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Los ayudantes del carrito. Vienen dentro de la app y se ponen al día solos desde la web de Hoy: si una tienda cambia, no hay que reinstalar nada. */
final class Ayudantes {
    static final String[] TODOS = {"hoy-carrito.user.js", "hoy-carrefour.js", "hoy-ordenador.js"};
    private static final String MARCA = "// hoy:ayudante"; // sin ella no es uno de los nuestros (una página de error, por ejemplo)
    private static final int TOPE = 200_000;
    private static long ultima = -600_000;
    private Ayudantes() { }

    // Una carpeta por versión: al instalar una app nueva no se usan los bajados para la vieja.
    private static File sitio(Context c) { return new File(c.getFilesDir(), "ayudantes-" + Puente.VERSION); }

    static String lee(Context c, String nombre) {
        try (InputStream i = new FileInputStream(new File(sitio(c), nombre))) { return texto(i); } catch (IOException e) { return Pantalla.lee(c, nombre); }
    }

    static void ponAlDia(Context x) {
        long ahora = android.os.SystemClock.elapsedRealtime();
        if (ahora - ultima < 300_000) return;
        ultima = ahora;
        Context c = x.getApplicationContext();
        new Thread(() -> { for (String n : TODOS) try { baja(c, n); } catch (IOException e) { /* se queda el que había */ } }).start();
    }

    private static void baja(Context c, String nombre) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(Inicio.CASA + "/" + nombre).openConnection();
        u.setConnectTimeout(15_000);
        u.setReadTimeout(20_000);
        u.setInstanceFollowRedirects(false);
        try {
            if (u.getResponseCode() != 200) return;
            String t;
            try (InputStream i = u.getInputStream()) { t = texto(i); }
            if (!t.trim().endsWith(MARCA)) return;
            File d = sitio(c), f = new File(d, nombre), nuevo = new File(d, nombre + ".nuevo");
            d.mkdirs();
            try (FileOutputStream o = new FileOutputStream(nuevo)) { o.write(t.getBytes(StandardCharsets.UTF_8)); }
            if (!nuevo.renameTo(f)) throw new IOException();
        } finally { u.disconnect(); }
    }

    private static String texto(InputStream i) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = i.read(b)) > 0;) { o.write(b, 0, n); if (o.size() > TOPE) throw new IOException(); }
        return new String(o.toByteArray(), StandardCharsets.UTF_8);
    }
}
