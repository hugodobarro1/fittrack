package app.hoy.movil;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Baja la versión publicada y se la pasa al instalador de Android, que es quien pregunta. Si no lleva nuestra firma, Android no la deja pasar: aquí se mira que sea Hoy y que esté entera. */
final class Actualiza {
    interface Cuenta { void di(String que, Object valor); }
    private final Activity a;
    private final Cuenta cuenta;
    private boolean bajando, falta;

    Actualiza(Activity a, Cuenta c) { this.a = a; cuenta = c; }

    void ya() {
        if (bajando) return;
        if (!a.getPackageManager().canRequestPackageInstalls()) {
            falta = true;
            cuenta.di("permiso", true);
            try { a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); } catch (RuntimeException e) { falta = false; cuenta.di("error", true); }
            return;
        }
        bajando = true;
        new Thread(() -> {
            File f = null;
            try { f = baja(); } catch (IOException e) { /* se cuenta abajo */ }
            final File listo = f;
            a.runOnUiThread(() -> {
                bajando = false;
                if (a.isDestroyed()) return;
                try {
                    if (listo == null) throw new IllegalStateException();
                    a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(FileProvider.getUriForFile(a, "app.hoy.movil.fotos", listo), "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                    cuenta.di("listo", true);
                } catch (RuntimeException e) { cuenta.di("error", true); }
            });
        }).start();
    }

    /** De vuelta del ajuste de Android: si ha dado permiso, sigue sola. */
    void vuelve() {
        if (!falta) return;
        falta = false;
        if (a.getPackageManager().canRequestPackageInstalls()) ya(); else cuenta.di("sinPermiso", true);
    }

    private File baja() throws IOException {
        File d = new File(a.getCacheDir(), "version"), f = new File(d, "hoy.apk");
        d.mkdirs();
        HttpURLConnection c = (HttpURLConnection) new URL(Inicio.CASA + "/hoy.apk").openConnection();
        c.setUseCaches(false);
        c.setConnectTimeout(15_000);
        c.setReadTimeout(30_000);
        try {
            if (c.getResponseCode() != 200) throw new IOException();
            long total = c.getContentLengthLong(), va = 0;
            try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(f)) {
                byte[] b = new byte[16_384];
                for (int n; (n = i.read(b)) > 0; va += n) o.write(b, 0, n);
            }
            if (total > 0 && va != total) throw new IOException(); // a medias
            PackageInfo p = a.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
            if (p == null || !a.getPackageName().equals(p.packageName)) throw new IOException();
            return f;
        } finally { c.disconnect(); }
    }
}
