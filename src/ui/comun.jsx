import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Apple, CalendarDays, Check, ChefHat, CookingPot, Dumbbell, Moon, Pill, Refrigerator, Scale, ShoppingBasket, Snowflake, Square, Utensils, X } from "lucide-react";
import { ALIMENTOS } from "../data/alimentos.js";
import { deshaz, DEMO } from "../lib/store.js";

export const ICONOS = { compra: ShoppingBasket, olla: CookingPot, cocinar: CookingPot, nevera: Refrigerator, descongelar: Snowflake, preparar: Moon, calendario: CalendarDays, evento: CalendarDays, google: CalendarDays, supl: Pill, suplemento: Pill, entreno: Dumbbell, peso: Scale, comida: Utensils, tarea: Square, fruta: Apple, chef: ChefHat };
export const Icono = ({ de, ...p }) => { const I = ICONOS[de] || Square; return <I aria-hidden="true" size={20} strokeWidth={2} {...p} />; };

export function useAhora(ms = 20000) {
  const [d, pon] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => pon(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return d;
}

// ── El plato: se dibuja con los gramos reales de la receta ──────────────────
export function Plato({ ing, vaso, size = 64, apagado }) {
  const partes = Object.entries(ing).filter(([i]) => !["aceite", "ajo", "miel"].includes(i)).map(([i, g]) => ({ i, g: Math.sqrt(g), c: ALIMENTOS[i].color })).sort((a, b) => b.g - a.g);
  const total = partes.reduce((a, p) => a + p.g, 0) || 1;
  const est = { opacity: apagado ? 0.45 : 1, flex: "none" };
  if (vaso) {
    let y = 88;
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} style={est} aria-hidden="true">
        <path d="M24 10h52l-7 82a6 6 0 0 1-6 5H37a6 6 0 0 1-6-5z" fill="var(--loza)" stroke="var(--borde)" strokeWidth="2" />
        {partes.map((p) => { const h = (p.g / total) * 66; y -= h; const a = 30.5 - ((88 - y) / 82) * 5.6, b = 30.5 - ((88 - y - h) / 82) * 5.6; return <path key={p.i} d={`M${a} ${y}H${100 - a}L${100 - b} ${y + h + 0.4}H${b}z`} fill={p.c} />; })}
        <path d="M60 4 50 60" stroke="var(--tomate)" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }
  let ang = -Math.PI / 2;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={est} aria-hidden="true">
      <ellipse cx="50" cy="53" rx="48" ry="46" fill="#0002" />
      <circle cx="50" cy="50" r="47" fill="var(--loza)" stroke="var(--borde)" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="36" fill="var(--loza2)" />
      {partes.length === 1 ? <circle cx="50" cy="50" r="33" fill={partes[0].c} /> : partes.map((p) => {
        const a = ang, b = (ang += (p.g / total) * Math.PI * 2), q = (t, r) => `${50 + r * Math.cos(t)} ${50 + r * Math.sin(t)}`;
        return <path key={p.i} d={`M50 50L${q(a, 33)}A33 33 0 ${b - a > Math.PI ? 1 : 0} 1 ${q(b, 33)}z`} fill={p.c} stroke="var(--loza2)" strokeWidth="2.5" strokeLinejoin="round" />;
      })}
    </svg>
  );
}

export const Tic = ({ ok, onClick, label, className = "" }) => (
  <button type="button" className={`tic ${ok ? "ok" : ""} ${className}`} aria-pressed={!!ok} aria-label={label} onClick={(e) => { e.stopPropagation(); onClick(); }}><Check size={18} strokeWidth={3.2} /></button>
);

export function Barra({ v, max, texto, unidad }) {
  return (
    <div className="medida">
      <div><b>{Math.round(v).toLocaleString("es-ES")}</b><span> de {Math.round(max).toLocaleString("es-ES")} {unidad} {texto}</span></div>
      <div className="barra"><i style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></div>
    </div>
  );
}

// ── Hoja inferior ───────────────────────────────────────────────────────────
export function Hoja({ titulo, cerrar, children, pie }) {
  const ref = useRef(null);
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.focus();
    const f = (e) => { if (e.key === "Escape") cerrar(); };
    addEventListener("keydown", f);
    document.documentElement.classList.add("quieto");
    return () => { removeEventListener("keydown", f); document.documentElement.classList.remove("quieto"); antes?.focus?.(); };
  }, []);
  return (
    <div className="velo" onClick={cerrar}>
      <section className="hoja" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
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
export function di(texto, antes) {
  clearTimeout(tm);
  msg = { texto, antes, id: Date.now() };
  tm = setTimeout(() => { msg = null; suena(); }, antes ? 6000 : 2800);
  suena();
}
export function Mensaje() {
  const m = useSyncExternalStore((f) => (oy.add(f), () => oy.delete(f)), () => msg);
  return <div className="mensaje" role="status">{m && <div key={m.id}><span>{m.texto}</span>{m.antes && <button type="button" onClick={() => { deshaz(m.antes); clearTimeout(tm); msg = null; suena(); }}>Deshacer</button>}</div>}</div>;
}

export const ir = (r) => { location.hash = r; };
export const Demo = () => (DEMO ? <p className="nota">Datos de ejemplo para que la pruebes. Nada de esto es tuyo todavía.</p> : null);
export const Contador = ({ v, pon, min = 0, max = 99, label }) => (
  <div className="contador" role="group" aria-label={label}>
    <button type="button" aria-label={`Quitar, ${label}`} disabled={v <= min} onClick={() => pon(v - 1)}>−</button><b>{v}</b>
    <button type="button" aria-label={`Añadir, ${label}`} disabled={v >= max} onClick={() => pon(v + 1)}>+</button>
  </div>
);
export const Chips = ({ ops, v, pon, label }) => (
  <div className="chips" role="group" aria-label={label}>{ops.map(([id, n]) => { const on = Array.isArray(v) ? v.includes(id) : v === id; return <button type="button" key={id} aria-pressed={on} onClick={() => pon(id)}>{n}</button>; })}</div>
);
