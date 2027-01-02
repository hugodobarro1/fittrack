// Dentro de la app de Android no hay navegador: lo que le falta a la página (dictado, voz, pantalla encendida, avisos) se le pide al móvil.
// El otro lado es android/app/src/main/java/app/hoy/movil/Puente.java. Se carga lo primero: las pantallas miran si se puede dictar al cargarse.
const P = typeof window !== "undefined" ? window.hoyApp : null;
export const EN_APP = !!P, ULTIMA = 8; // ULTIMA: la versión de public/hoy.apk (versionCode)
const oyen = {}, esperan = {};
let version = null, turno = Promise.resolve();
export const manda = (que, x = {}) => P.postMessage(JSON.stringify({ que, ...x }));
// Dos pantallas pueden esperar lo mismo a la vez: la respuesta es para todas.
export const cuando1 = (ev) => new Promise((f) => { (esperan[ev] ||= []).push(f); });
export const pideVersion = async () => { if (!P) return null; if (!version) { const v = cuando1("hola"); manda("hola"); version = (await v).version; } return version; };
// Desde la versión 4 la app se actualiza sola. f recibe cómo va: listo, permiso, sinPermiso o error.
export const TRAE = 6; // desde la 6 se puede traer, paso a paso, la cuenta de Mercadona
// Desde la 7, Google Calendar va por el propio móvil: un toque y el permiso de Android.
export const CALENDARIO = 7, calendario = (que, x) => (turno = turno.then(() => { const v = cuando1("calendario"); manda(que, x); return v; })); // de una en una
export const EXTENSION = 7; // desde la 7, la extensión del navegador puede devolver la cuenta
export const ARCHIVOS = 8, CAMARA = 8; // desde la 8 se eligen archivos que no son fotos y la página puede usar la cámara en directo
export const ACTUALIZA = 4, actualiza = (f) => { oyen.actualiza = f; manda("actualiza"); };

if (P) {
  P.onmessage = (e) => { const x = JSON.parse(e.data), l = esperan[x.ev] || []; delete esperan[x.ev]; oyen[x.ev]?.(x); l.forEach((f) => f(x)); };

  let oido = null;
  oyen.oido = (x) => {
    const o = oido; if (!o) return;
    if (x.t) o.onresult?.({ results: [Object.assign([{ transcript: x.t }], { isFinal: x.ya })] });
    if (x.error) o.onerror?.({ error: x.error });
    if (x.fin) { oido = null; o.onend?.(); }
  };
  window.SpeechRecognition = class {
    start() { oido = this; manda("oye"); }
    stop() { if (oido === this) manda("calla"); }
    abort() { if (oido === this) manda("calla", { ya: true }); }
  };

  let frase = null;
  oyen.dicho = () => { const u = frase; frase = null; u?.onend?.(); };
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak(u) { frase = u; manda("dice", { t: u.text }); }, cancel() { frase = null; manda("calladice"); } } });

  Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { async request() { manda("despierta", { si: true }); return { release: async () => manda("despierta", { si: false }), addEventListener() {} }; } } });

  const m = document.querySelector("meta[name=theme-color]"), color = () => manda("color", { c: m.content });
  if (m) { new MutationObserver(color).observe(m, { attributes: true }); color(); }
}
