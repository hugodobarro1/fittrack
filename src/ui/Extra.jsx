import { useState } from "react";
import { ScanBarcode, Trash2 } from "lucide-react";
import { Chips, di, Hoja, ir } from "./comun.jsx";
import Codigo from "./Codigo.jsx";
import { escribe, estado, useR } from "../lib/store.js";
import { comidos } from "../lib/motor.js";
import { deSiempre, suelto } from "../lib/hacer.js";
import { MACROS, numero, redondea } from "../lib/producto.js";
import { SLOTS } from "../data/recetas.js";
import * as A from "../lib/acciones.js";
import "../comida.css";

const miles = (x) => Math.round(x).toLocaleString("es-ES", { useGrouping: "always" }), conComa = (x) => (x === undefined ? "" : String(x).replace(".", ","));
export const Casilla = ({ id, n, v, pon }) => <label>{n}<input id={id} inputMode="decimal" autoComplete="off" value={v} onChange={(e) => pon(e.target.value)} /></label>;
// A qué comida del menú sustituye. Las que ya están marcadas no salen.
export function Donde({ f, v, pon }) {
  const ya = comidos(useR(), f), libres = SLOTS.filter((s) => !ya[s]);
  return libres.length ? <Chips label="En lugar de" v={v} pon={pon} ops={[[null, "Ninguna"], ...libres.map((s) => [s, s])]} /> : <p className="flojo chico">Ya están todas marcadas.</p>;
}
const cantidadDe = (x) => (x.gr ? `${conComa(x.gr)} ${x.ml ? "ml" : "g"}, ` : "");

// Algo fuera del menú: nuevo o, con `edita` (su clave), cambiar lo apuntado.
export function Extra({ f, edita, cerrar }) {
  const R = useR(), [de] = useState(() => (edita ? suelto(estado(), edita) : null)), [cod, ponCod] = useState(false), [slot, ponS] = useState(null), [por, ponPor] = useState(1), [gr, ponGr] = useState(conComa(de?.gr));
  const [v, pon] = useState({ n: de?.n || "", ...Object.fromEntries(MACROS.map((k) => [k, conComa(de?.[k])])) }), c = (k) => (x) => pon({ ...v, [k]: x });
  // Cambiar la cantidad cambia todo lo demás en proporción.
  const escala = (k) => pon({ ...v, ...Object.fromEntries(MACROS.filter((m) => Number.isFinite(de[m])).map((m) => [m, conComa(redondea(m, de[m] * k))])) });
  if (edita && !de) return null;
  if (cod) return <Codigo f={f} slot={slot} cerrar={cerrar} vuelve={() => ponCod(false)} />;
  const num = Object.fromEntries(MACROS.map((k) => [k, numero(v[k])]).filter(([, x]) => x !== null)), mal = MACROS.some((k) => v[k].trim() && numero(v[k]) === null) || num.kcal > 10000 || ["p", "c", "g"].some((k) => num[k] > 1000), g = numero(gr), vale = v.n.trim() && num.kcal !== undefined && !mal && (!de?.gr || g > 0);
  const siempre = de ? [] : deSiempre(R), texto = (x) => `${x.n}, ${miles(x.kcal)} kcal`;
  function apunta(x) {
    const antes = A.otraCosa(f, x, slot);
    if (!antes) return di(`${slot} ya está marcada`);
    di(texto(x), antes); cerrar();
  }
  function guarda() {
    const x = { n: v.n.trim(), ...num };
    if (!de) return apunta(x);
    const { k, f: _, slot: __, n, kcal, p, c, g: ___, ...resto } = de, fib = de.fib && de.kcal ? { fib: redondea("fib", de.fib * (de.gr ? g / de.gr : por)) } : {};
    di("Cambiado", A.cambiaSuelto(edita, { ...resto, ...x, ...fib, ...(de.gr ? { gr: g } : {}) })); cerrar();
  }
  return (
    <Hoja titulo={de ? "Cambiar lo apuntado" : "Has comido otra cosa"} cerrar={cerrar} pie={<>
      {de && <button type="button" className="sec peligro" onClick={() => { di("Quitado", escribe({ [edita]: null })); cerrar(); }}><Trash2 size={18} />Quitar</button>}
      <button type="button" className="pri" disabled={!vale} onClick={guarda}>{de ? "Guardar" : "Añadir"}</button></>}>
      {siempre.length > 0 && <section className="siempre"><h3>Lo de siempre</h3><ul>{siempre.map((x) => <li key={x.n}><button type="button" aria-label={`Apuntar ${texto(x)}`} onClick={() => apunta(x)}><span>{x.n}</span><small>{cantidadDe(x)}{miles(x.kcal)} kcal</small></button></li>)}</ul><h3>Algo nuevo</h3></section>}
      {!de && <button type="button" className="sec ancho codigo1" onClick={() => ponCod(true)}><ScanBarcode size={20} strokeWidth={1.5} />Código de barras</button>}
      <label>Qué<input id="ex-n" value={v.n} maxLength={120} onChange={(e) => c("n")(e.target.value)} placeholder="Menú del día" /></label>
      {de?.gr ? <Casilla id="ex-gr" n={`Cantidad (${de.ml ? "ml" : "g"})`} v={gr} pon={(x) => { ponGr(x); const y = numero(x); if (y > 0) escala(y / de.gr); }} />
        : de && <><p className="eti">Cuánto comiste</p><Chips label="Cuánto comiste" v={por} pon={(k) => { ponPor(k); escala(k); }} ops={[[0.5, "Mitad"], [1, "Igual"], [1.5, "Una y media"], [2, "Doble"]]} /></>}
      <div className="dos"><Casilla id="ex-k" n="kcal" v={v.kcal} pon={c("kcal")} /><Casilla id="ex-p" n="Proteína (g)" v={v.p} pon={c("p")} /></div>
      {mal ? <p className="ojo chico">Hay un número que no entiendo.</p> : v.n.trim() && num.kcal === undefined && <p className="flojo chico">Pon las calorías, aunque sea a ojo.</p>}
      <details className="mas3"><summary>{de ? "Hidratos y grasa" : "Hidratos, grasa y a qué comida sustituye"}</summary>
        <div className="dos"><Casilla id="ex-c" n="Hidratos (g)" v={v.c} pon={c("c")} /><Casilla id="ex-g" n="Grasa (g)" v={v.g} pon={c("g")} /></div>
        {!de && <><p className="eti">En lugar de una comida del menú</p><Donde f={f} v={slot} pon={ponS} /></>}</details>
      {!de && <button type="button" className="enlace" onClick={() => { cerrar(); ir("charla"); }}>No sé las calorías: que las calcule Claude</button>}
    </Hoja>
  );
}
