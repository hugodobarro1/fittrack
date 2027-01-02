package app.hoy.movil;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Lo que la web le pide al móvil: avisos, dictado, voz y que no se apague la pantalla. Solo lo ve la página de Hoy. El otro lado está en src/lib/nativa.js. */
final class Puente {
    static final int VERSION = 8, MICRO = 21, AVISOS = 22, CALENDARIO = 23;
    private final Inicio a;
    private final FrameLayout caja;
    private final Actualiza nueva;
    private JavaScriptReplyProxy web;
    private SpeechRecognizer oido;
    private TextToSpeech voz;
    private boolean vozLista, fuera;
    private String pendiente, frase; // frase: el número de la que se está diciendo
    private int frases;

    Puente(Inicio a, FrameLayout caja, WebView w) {
        this.a = a;
        this.caja = caja;
        nueva = new Actualiza(a, (que, x) -> di("actualiza", que, x));
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(w, "hoyApp", Collections.singleton(Inicio.CASA), (v, m, origen, principal, r) -> {
                if (!principal || m.getData() == null) return;
                web = r;
                try { haz(new JSONObject(m.getData())); } catch (JSONException e) { /* no es nuestro */ }
            });
    }

    private void di(String ev, Object... x) {
        if (web == null) return;
        try {
            JSONObject o = new JSONObject().put("ev", ev);
            for (int i = 0; i < x.length; i += 2) o.put((String) x[i], x[i + 1]);
            web.postMessage(o.toString());
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    void cuenta() { di("cuenta", "sabe", Cuenta.sabe(a), "si", Cuenta.puesta(a), "caducada", Cuenta.caducada(a)); }

    private void haz(JSONObject o) {
        switch (o.optString("que")) {
            case "hola": di("hola", "version", VERSION); break;
            case "color": try { Pantalla.color(a, caja, Color.parseColor(o.optString("c"))); } catch (IllegalArgumentException e) { /* otro formato */ } break;
            case "despierta": if (o.optBoolean("si")) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); break;
            case "oye": if (fuera) { di("oido", "error", "aborted"); di("oido", "fin", true); } else if (pide(Manifest.permission.RECORD_AUDIO, MICRO)) escucha(); break;
            case "calla": if (oido != null) { if (o.optBoolean("ya")) { suelta(); di("oido", "fin", true); } else oido.stopListening(); } break;
            case "dice": habla(o.optString("t")); break;
            case "calladice": callate(); break;
            case "avisos": if (Build.VERSION.SDK_INT < 33 || pide(Manifest.permission.POST_NOTIFICATIONS, AVISOS)) permiso(AVISOS, true); break;
            case "actualiza": nueva.ya(); break;
            case "recoge": Avisos.recoge(a, null); break;
            case "app": Pantalla.app(a, Tienda.app(o.optString("t"))); break;
            case "cuenta": cuenta(); break;
            case "calendariopermiso": if (Calendario.permitido(a)) calendario(false, false); else a.requestPermissions(Calendario.PERMISOS, CALENDARIO); break; // Android los junta en una sola pregunta
            case "calendario": case "calendariolee": Calendario.pon(a, o.optString("casa")); calendario(true, "calendario".equals(o.optString("que"))); break;
            case "calendarioen": Calendario.elige(a, o.optLong("id")); calendario(true, false); break;
            case "calendarioquita": Calendario.quita(a); break;
            case "ajustes": a.startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", a.getPackageName(), null))); break;
            case "abrecalendario": Pantalla.app(a, "com.google.android.calendar"); break;
            case "navegador": Cuenta.espera(a); di("navegador", "si", Cuenta.navegador(a, o.optString("ir").matches("favorito|extension") ? Inicio.CASA + "/" + o.optString("ir") + ".html" : Cuenta.entra(a))); break;
            case "olvida": Tienda.sesion(a, ""); break;
            case "tienda": a.startActivity(new Intent(Intent.ACTION_VIEW, new Uri.Builder().scheme("hoy").authority("carrito").appendQueryParameter("t", o.optString("t")).appendQueryParameter("l", o.optString("l")).build(), a, Tienda.class)); break;
            default:
        }
    }

    private boolean pide(String p, int q) {
        if (a.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED) return true;
        a.requestPermissions(new String[]{p}, q);
        return false;
    }

    /** Mira el calendario, con una vuelta entera o no, y le cuenta a la página cómo ha ido. */
    private void calendario(boolean vuelta, boolean ya) {
        Avisos.HILO.execute(() -> {
            String error = "";
            org.json.JSONArray l = new org.json.JSONArray();
            try {
                if (ya) Calendario.refresca(a);
                if (vuelta) Calendario.vuelta(a);
                l = Calendario.cuentas(a);
                if (l.length() == 0) error = "sin-calendarios";
            } catch (Calendario.Fallo e) { error = e.getMessage(); } catch (Exception e) { error = "sin-red"; }
            String mal = error;
            org.json.JSONArray en = l;
            a.runOnUiThread(() -> { if (vuelta && mal.isEmpty()) Avisos.programa(a); di("calendario", "error", mal, "cuentas", en); });
        });
    }

    void permiso(int q, boolean si) {
        if (q == CALENDARIO) { if (si) calendario(false, false); else di("calendario", "error", a.shouldShowRequestPermissionRationale(Calendario.PERMISOS[0]) ? "sin-permiso" : "nunca"); }
        if (q == MICRO) { if (si) escucha(); else { di("oido", "error", "not-allowed"); di("oido", "fin", true); } }
        if (q == AVISOS) { si = si && a.getSystemService(android.app.NotificationManager.class).areNotificationsEnabled(); if (si) Avisos.programa(a); di("avisos", "si", si, "app", si ? Avisos.id(a) : ""); }
    }

    private void escucha() {
        suelta();
        if (!SpeechRecognizer.isRecognitionAvailable(a)) { di("oido", "error", "service-not-allowed"); di("oido", "fin", true); return; }
        oido = SpeechRecognizer.createSpeechRecognizer(a);
        oido.setRecognitionListener(new RecognitionListener() {
            private void texto(Bundle b, boolean ya) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (l != null && !l.isEmpty() && !l.get(0).isEmpty()) di("oido", "t", l.get(0), "ya", ya); }
            @Override public void onPartialResults(Bundle b) { texto(b, false); }
            @Override public void onResults(Bundle b) { texto(b, true); suelta(); di("oido", "fin", true); }
            @Override public void onError(int e) {
                String c = e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "no-speech" : e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "network" : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed" : "otro";
                suelta(); di("oido", "error", c); di("oido", "fin", true);
            }
            @Override public void onReadyForSpeech(Bundle b) { }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float v) { }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onEvent(int t, Bundle b) { }
        });
        oido.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES").putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true));
    }

    private void suelta() { if (oido != null) { oido.destroy(); oido = null; } }

    private void habla(String t) {
        frase = String.valueOf(++frases);
        if (vozLista) { suena(t); return; }
        pendiente = t;
        if (voz != null) return;
        voz = new TextToSpeech(a, e -> a.runOnUiThread(() -> {
            if (voz == null) return;
            if (e != TextToSpeech.SUCCESS) { sinVoz(); return; }
            voz.setLanguage(new Locale("es", "ES"));
            voz.setSpeechRate(1.05f);
            voz.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { a.runOnUiThread(() -> dicha(id)); }
                @Override public void onError(String id) { onDone(id); }
            });
            vozLista = true;
            if (pendiente != null) suena(pendiente);
        }));
    }
    private void suena(String t) { pendiente = null; if (voz.speak(t.length() > 3900 ? t.substring(0, 3900) : t, TextToSpeech.QUEUE_FLUSH, null, frase) != TextToSpeech.SUCCESS) sinVoz(); }
    private void dicha(String id) { if (id != null && id.equals(frase)) { frase = null; di("dicho"); } }
    private void sinVoz() { voz.shutdown(); voz = null; vozLista = false; pendiente = null; dicha(frase); } // la próxima vez se prueba desde el principio
    private void callate() { frase = null; pendiente = null; if (voz != null) voz.stop(); }

    void vuelve() { fuera = false; nueva.vuelve(); }
    void pausa() {
        fuera = true;
        String f = frase;
        callate();
        if (f != null) di("dicho"); // Android no avisa al cortarla, y la conversación se quedaría en «Contestando»
        if (oido != null) { suelta(); di("oido", "error", "aborted"); di("oido", "fin", true); }
    }
    void cierra() { suelta(); if (voz != null) { voz.shutdown(); voz = null; } }
}
