import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Apple, CalendarDays, ChefHat, CookingPot, Droplets, Dumbbell, Moon, Pill, Refrigerator, Scale, ShoppingBasket, Snowflake, Square, Utensils, X } from "lucide-react";
import { deshaz, DEMO } from "../lib/store.js";
import { gota, vida, vete } from "./vida.js";

export const ICONOS = { compra: ShoppingBasket, olla: CookingPot, cocinar: CookingPot, nevera: Refrigerator, descongelar: Snowflake, preparar: Moon, remojo: Droplets, calendario: CalendarDays, evento: CalendarDays, google: CalendarDays, supl: Pill, suplemento: Pill, entreno: Dumbbell, peso: Scale, comida: Utensils, noche: Moon, semana: CalendarDays, tarea: Square, fruta: Apple, chef: ChefHat };
export const Icono = ({ de, ...p }) => { const I = ICONOS[de] || Square; return <I aria-hidden="true" size={20} strokeWidth={1.7} {...p} />; };

export function useAhora(ms = 20000) {
  const [d, pon] = useState(() => new Date());
  // Con el móvil dormido el reloj se para: al volver se pone en hora sin esperar, o lo de hoy se apuntaría en ayer.
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") pon(new Date()); }, t = setInterval(() => pon(new Date()), ms); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, [ms]);
  return d;
}

export const Tic = ({ ok, onClick, label, className = "" }) => (
  <button type="button" className={`tic ${ok ? "ok" : ""} ${className}`} aria-pressed={!!ok} aria-label={label} onClick={(e) => { e.stopPropagation(); if (!ok) gota(e.currentTarget); onClick(e); }}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path pathLength="1" d="M4 12.5 9.5 18 20 6.5" /></svg></button>
);

export function Barra({ v, max, texto, unidad }) {
  return (
    <div className="medida">
      <div><b>{Math.round(v).toLocaleString("es-ES")}</b><span> de {Math.round(max).toLocaleString("es-ES")} {unidad} {texto}</span></div>
      <div className="barra"><i style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></div>
    </div>
  );
}

// Cambia algo y deja que lo que se mueve en la pantalla se deslice hasta su sitio.
let turno = 0;
export function fluido(f, clase = "lista", lado) {
  // Con una hoja abierta, lo que cambia detrás no se mueve: la foto de la transición taparía la hoja.
  if (!document.startViewTransition || ((clase === "lista" || clase === "paso") && document.querySelector(".velo")) || matchMedia("(prefers-reduced-motion:reduce)").matches) return f();
  const de = document.documentElement;
  const yo = ++turno;
  de.dataset.va = clase;
  if (lado) de.dataset.lado = lado; else delete de.dataset.lado;
  const t = document.startViewTransition(() => flushSync(f));
  t.finished.finally(() => { if (yo === turno) { delete de.dataset.va; delete de.dataset.lado; } });
  t.ready.catch(() => {});
}
// El nombre solo cuenta al cambiar una lista (vida.css): si no, al pasar de pantalla cada fila iría por su lado.
export const vt = (k) => ({ "--vt": "v-" + String(k).replace(/[^a-zA-Z0-9]/g, "-") });

// Un título con su trazo a pluma debajo, que se pinta al entrar
export const Titulo = ({ children, sub }) => <h1><span className="pluma">{children}</span>{sub && <small>{sub}</small>}</h1>;

// Un número que corre hasta su valor nuevo
export function Corre({ v }) {
  const [n, pon] = useState(v), de = useRef(v);
  useEffect(() => {
    const a = de.current, t0 = performance.now(); let id; de.current = v;
    if (a === v || matchMedia("(prefers-reduced-motion:reduce)").matches) { pon(v); return; }
    const f = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / 520)); pon(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [v]);
  return Math.round(n).toLocaleString("es-ES", { useGrouping: "always" });
}

// Una frase que entra palabra a palabra, cada una desde debajo de su línea
export const Frase = ({ de }) => <span key={de} className="frase">{String(de).split(" ").map((p, i) => <span key={i}><i style={{ "--i": i }}>{p}</i>{" "}</span>)}</span>;

// ── Hoja inferior ───────────────────────────────────────────────────────────
// Atrás, en el móvil, cierra la hoja de arriba en vez de cambiar la pantalla de debajo: mientras haya alguna abierta hay un paso de más en el historial.
// Las que tienen dirección propia (#plan-…) no lo necesitan: atrás ya las quita.
const abiertas = [], conSitio = /^#(plan|propuesta|unir|acceso|entra|claude|mercadona)(-|$)/, enPaso = () => !!history.state?.hoja;
let paso = null, alDia; // dónde se puso el paso
function cuadra() {
  clearTimeout(alDia);
  alDia = setTimeout(() => {
    const hace = abiertas.length > 0 && !conSitio.test(location.hash);
    if (hace && !enPaso()) { history.pushState({ hoja: true }, ""); paso = location.hash; }
    else if (!hace && enPaso()) { paso = null; history.back(); }
  });
}
if (typeof window !== "undefined") {
  addEventListener("popstate", () => { const aqui = paso === location.hash; if (!enPaso()) { paso = null; if (aqui) abiertas.at(-1)?.current(); } cuadra(); });
  addEventListener("click", (e) => { if (e.isTrusted && e.detail && e.timeStamp - ida < 300) { e.preventDefault(); e.stopPropagation(); } }, true); // por la hora del toque: con el móvil ahogado llega tarde
  cuadra(); // al recargar con una hoja abierta, el paso se queda sin hoja
}
// El segundo toque de un doble toque caía en lo que queda debajo al irse la hoja: guardar abría Apuntar, que está justo detrás.
let ida = -1e3;
const calma = () => { ida = performance.now(); };
// sal.current() cierra la hoja. Devuelve cómo darla de baja.
export function apila(sal) { abiertas.push(sal); cuadra(); return () => { abiertas.splice(abiertas.indexOf(sal), 1); cuadra(); }; }
// Lo escrito en una casilla de número: el número, null si está vacía y undefined si no puede ser.
export const leeNumero = (t, de, a) => { const s = t.trim(), x = parseFloat(s.replace(",", ".")); return !s ? null : x >= de && x <= a ? x : undefined; };
export function Hoja({ titulo, cerrar, children, pie, entera }) {
  const ref = useRef(null), velo = useRef(null), sal = useRef(cerrar), [antes] = useState(() => document.activeElement); // antes de que un campo se quede el foco
  sal.current = cerrar;
  useLayoutEffect(() => { const v = velo.current; return () => { calma(); vete(v); }; }, []);
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    const fin = vida(ref.current, 90, true);
    const f = (e) => { if (e.key === "Escape" && abiertas.at(-1) === sal) sal.current(); };
    addEventListener("keydown", f);
    const baja = apila(sal);
    document.documentElement.classList.add("quieto");
    return () => { fin(); removeEventListener("keydown", f); baja(); if (!abiertas.length) document.documentElement.classList.remove("quieto"); antes?.focus?.(); };
  }, []);
  return (
    <div className="velo" onClick={cerrar} ref={velo}>
      <section className={"hoja" + (entera ? " entera" : "")} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <header><h2>{titulo}</h2><button type="button" className="redondo" aria-label="Cerrar" onClick={cerrar}><X size={20} /></button></header>
        <div className="dentro">{children}</div>
        {pie && <footer>{pie}</footer>}
      </section>
    </div>
  );
}

// ── Mensajes con deshacer ───────────────────────────────────────────────────
let msg = null, tm;
const oy = new Set();
const suena = () => oy.forEach((f) => f());
// Se va en un suspiro, no de golpe
const quitaMsg = () => { clearTimeout(tm); if (!msg) return; msg = { ...msg, ido: true }; suena(); tm = setTimeout(() => { msg = null; suena(); }, 160); };
export function di(texto, antes) {
  clearTimeout(tm);
  msg = { texto, antes, id: Date.now() };
  tm = setTimeout(quitaMsg, antes ? 6000 : 2800);
  suena();
}
export function Mensaje() {
  const m = useSyncExternalStore((f) => (oy.add(f), () => oy.delete(f)), () => msg);
  return <div className="mensaje" role="status">{m && <div key={m.id} className={m.ido ? "ido" : undefined}><span>{m.texto}</span>{m.antes && <button type="button" onClick={() => { if (!m.ido) { deshaz(m.antes); quitaMsg(); } }}>Deshacer</button>}</div>}</div>;
}

// Desde una hoja, la pantalla nueva ocupa el paso de la hoja: atrás vuelve a la de antes.
export const ir = (r) => { if (enPaso() && location.hash !== "#" + r) location.replace("#" + r); else location.hash = r; };
// Cambiar de pestaña no es ir a otra pantalla: el botón de atrás del móvil sale de la página, no repasa las pestañas.
export const enSuSitio = (r) => location.replace("#" + r);
export const Pestanas = ({ ops, v, pon, label }) => (
  <div className="subs" role="group" aria-label={label}>{ops.map(([id, n, , punto]) => <button type="button" key={id} aria-pressed={v === id} onClick={() => pon(id)}>{n}{punto && <i aria-label="hay algo pendiente" />}</button>)}</div>
);
export const Demo = () => (DEMO ? <p className="nota">Datos de ejemplo para que la pruebes. Nada de esto es tuyo todavía.</p> : null);
export const Contador = ({ v, pon, min = 0, max = 99, label }) => (
  <div className="contador" role="group" aria-label={label}>
    <button type="button" aria-label={`Quitar, ${label}`} disabled={v <= min} onClick={() => pon(v - 1)}>−</button><b>{v}</b>
    <button type="button" aria-label={`Añadir, ${label}`} disabled={v >= max} onClick={() => pon(v + 1)}>+</button>
  </div>
);
export const LETRA = ["L", "M", "X", "J", "V", "S", "D"];
export const Chips = ({ ops, v, pon, label, clase = "" }) => (
  <div className={"chips " + clase} role="group" aria-label={label}>{ops.map(([id, n]) => { const on = Array.isArray(v) ? v.includes(id) : v === id; return <button type="button" key={id} aria-pressed={on} onClick={() => pon(id)}>{n}</button>; })}</div>
);
