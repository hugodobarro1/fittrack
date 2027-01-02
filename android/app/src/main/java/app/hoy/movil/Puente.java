package app.hoy.movil;

import android.Manifest;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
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
    static final int VERSION = 5, MICRO = 21, AVISOS = 22;
    private final Inicio a;
    private final FrameLayout caja;
    private final Actualiza nueva;
    private JavaScriptReplyProxy web;
    private SpeechRecognizer oido;
    private TextToSpeech voz;
    private boolean vozLista;
    private String pendiente;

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

    private void haz(JSONObject o) {
        switch (o.optString("que")) {
            case "hola": di("hola", "version", VERSION); break;
            case "color": try { Pantalla.color(a, caja, Color.parseColor(o.optString("c"))); } catch (IllegalArgumentException e) { /* otro formato */ } break;
            case "despierta": if (o.optBoolean("si")) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); break;
            case "oye": if (pide(Manifest.permission.RECORD_AUDIO, MICRO)) escucha(); break;
            case "calla": if (oido != null) { if (o.optBoolean("ya")) { suelta(); di("oido", "fin", true); } else oido.stopListening(); } break;
            case "dice": habla(o.optString("t")); break;
            case "calladice": if (voz != null) voz.stop(); break;
            case "avisos": if (Build.VERSION.SDK_INT < 33 || pide(Manifest.permission.POST_NOTIFICATIONS, AVISOS)) permiso(AVISOS, true); break;
            case "actualiza": nueva.ya(); break;
            case "recoge": Avisos.recoge(a, null); break;
            case "app": Pantalla.app(a, Tienda.app(o.optString("t"))); break;
            case "copia": Cuenta.espera(a); ((ClipboardManager) a.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Hoy", o.optString("t"))); di("copiado"); break;
            case "navegador": Cuenta.espera(a); di("navegador", "si", Cuenta.navegador(a)); break;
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

    void permiso(int q, boolean si) {
        if (q == MICRO) { if (si) escucha(); else { di("oido", "error", "not-allowed"); di("oido", "fin", true); } }
        if (q == AVISOS) { if (si) Avisos.programa(a); di("avisos", "si", si, "app", si ? Avisos.id(a) : ""); }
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
        if (vozLista) { suena(t); return; }
        pendiente = t;
        if (voz != null) return;
        voz = new TextToSpeech(a, e -> a.runOnUiThread(() -> {
            if (voz == null) return;
            if (e != TextToSpeech.SUCCESS) { voz = null; di("dicho"); return; }
            voz.setLanguage(new Locale("es", "ES"));
            voz.setSpeechRate(1.05f);
            voz.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { a.runOnUiThread(() -> di("dicho")); }
                @Override public void onError(String id) { onDone(id); }
            });
            vozLista = true;
            suena(pendiente);
        }));
    }
    private void suena(String t) { if (voz.speak(t.length() > 3900 ? t.substring(0, 3900) : t, TextToSpeech.QUEUE_FLUSH, null, "hoy") != TextToSpeech.SUCCESS) di("dicho"); }

    void vuelve() { nueva.vuelve(); }
    void pausa() { if (voz != null) voz.stop(); if (oido != null) { suelta(); di("oido", "error", "aborted"); di("oido", "fin", true); } }
    void cierra() { suelta(); if (voz != null) { voz.shutdown(); voz = null; } }
}
