import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Chips, Contador, di, Hoja } from "./comun.jsx";
import { Macros } from "./hojas.jsx";
import { macros, suma } from "../lib/nutricion.js";
import { recetas } from "../lib/motor.js";
import { numero } from "../lib/producto.js";
import { nuevoId } from "../lib/registros.js";
import { llano } from "../lib/busca.js";
import { ALIMENTOS } from "../data/alimentos.js";
import { SLOTS } from "../data/recetas.js";
import { escribe, useR } from "../lib/store.js";
import { borraPlato } from "../lib/acciones.js";
import { esMio } from "../lib/hacer.js";

const por = (ing, k) => Object.fromEntries(Object.entries(ing).map(([i, g]) => [i, Math.round(g * k * 10) / 10]));

const MAC = [["kcal", "Calorías (kcal)"], ["p", "Proteína (g)"], ["c", "Hidratos (g)"], ["g", "Grasa (g)"]];

// Un plato nuevo, o las medidas reales de uno que ya existe (id).
export default function MiPlato({ id, cerrar }) {
  const R = useR(), o = id && recetas(R)[id];
  const [v, pon] = useState(() => o ? { ...o, id: undefined, tanda: o.tanda || 1, m: o.m, ing: por(o.ing, o.tanda || 1), pasos: o.pasos.join("\n") } : { n: "", slot: "Comida", min: 25, tanda: 1, tipo: [], ing: {}, pasos: "" }), [q, ponQ] = useState(""), [modo, ponM] = useState(o?.m || !o ? "kcal" : "ing"), [k, ponK] = useState(() => Object.fromEntries(MAC.map(([i]) => [i, o?.m ? (Number.isFinite(o.m[i]) ? String(Math.round(o.m[i])) : "") : ""])));
  const num = (x) => numero(x) ?? Math.max(0, parseFloat(String(x).replace(",", ".")) || 0), mano = !v.base && modo === "kcal";
  const hay = Object.entries(ALIMENTOS).filter(([i, a]) => !(i in v.ing) && llano(q) && llano(a.n).includes(llano(q))).slice(0, 5);
  const dia = v.dia || {};
  const gramos = (q) => <ul className="ings">{Object.entries(v[q]).map(([i, g]) => <li key={i}><span>{ALIMENTOS[i].n}</span><input id={`mp-${q === "dia" ? "dia-" : ""}${i}`} aria-label={`Gramos de ${ALIMENTOS[i].n}`} inputMode="decimal" defaultValue={String(g).replace(".", ",")} onChange={(e) => pon({ ...v, [q]: { ...v[q], [i]: num(e.target.value) } })} />g<button type="button" className="redondo" aria-label={`Quitar ${ALIMENTOS[i].n}`} onClick={() => { const { [i]: _, ...queda } = v[q]; pon({ ...v, [q]: queda }); }}><Trash2 size={16} /></button></li>)}</ul>;
  const listo = v.n.trim() && (mano ? num(k.kcal) > 0 : Object.keys(v.ing).length) && (!v.base || v.rinde > 0);
  return (
    <Hoja titulo={o ? `Tus medidas: ${o.n}` : "Un plato tuyo"} cerrar={cerrar} pie={<button type="button" className="pri" disabled={!listo} onClick={() => {
      const { pasos, tanda, id: _, propia, ...x } = v;
      di(o ? "Medidas guardadas" : "Plato añadido", escribe({ ["receta/" + (id || nuevoId())]: { ...x, m: mano ? Object.fromEntries(MAC.filter(([i]) => k[i].trim()).map(([i]) => [i, num(k[i])])) : undefined, ing: tanda > 1 ? por(v.ing, 1 / tanda) : { ...v.ing, ...Object.fromEntries(Object.entries(dia).map(([i, g]) => [i, (v.ing[i] || 0) + g])) }, ...(v.dia ? { dia: tanda > 1 ? dia : {} } : {}), n: v.n.trim(), pasos: pasos.split("\n").filter((p) => p.trim()), tanda: tanda > 1 ? tanda : null } })); cerrar();
    }}>Guardar plato</button>}>
      <label>Nombre<input id="mp-n" value={v.n} onChange={(e) => pon({ ...v, n: e.target.value })} placeholder="Arroz con pollo de mi madre" /></label>
      {!v.base && <Chips label="Cuándo" v={v.slot} pon={(slot) => pon({ ...v, slot })} ops={SLOTS.map((s) => [s, s])} />}
      {!v.base && <><h3>Sus calorías</h3><Chips label="Cómo pones las calorías" v={modo} pon={ponM} ops={[["kcal", "Las pongo yo"], ["ing", "Calcúlalas por ingredientes"]]} /></>}
      {mano ? <><div className="dos">{MAC.map(([i, n]) => <label key={i}>{n}<input id={"mp-m-" + i} inputMode="decimal" value={k[i]} onChange={(e) => ponK({ ...k, [i]: e.target.value })} /></label>)}</div><p className="flojo chico">Por ración. Con las calorías basta; lo demás, si lo sabes.{Object.keys(v.ing).length > 0 && " Los ingredientes se quedan como están."}</p></> : <>
      <label>{v.tanda > 1 || v.base ? "Lo que echas a la olla entera, en crudo" : "Ingredientes de una ración, en crudo"}<input id="mp-q" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Busca: arroz, pollo, tomate" autoComplete="off" /></label>
      {hay.length > 0 && <div className="chips">{hay.map(([i, a]) => <button type="button" key={i} onClick={() => { pon({ ...v, ing: { ...v.ing, [i]: a.u ? a.u[2] : 100 } }); ponQ(""); }}>{a.n}</button>)}</div>}
      {gramos("ing")}{Object.keys(dia).length > 0 && <><p className="eti">Lo que haces ese día, para una ración</p>{gramos("dia")}</>}
      {Object.keys(v.ing).length > 0 && <><p className="flojo chico">{v.base ? "Por cada 100 g" : "Por ración"}</p><Macros m={suma([macros(por(v.ing, v.base ? 100 / v.rinde : 1 / v.tanda)), macros(dia)])} /></>}</>}
      {v.base ? <label>Cuánto sale en total (g)<input id="mp-r" inputMode="numeric" value={v.rinde} onChange={(e) => pon({ ...v, rinde: +e.target.value.replace(/\D/g, "") || 0 })} /></label> : <div className="fila"><span><b>Raciones por tanda</b><small>Más de una: se puede congelar</small></span><Contador label="raciones por tanda" v={v.tanda} min={1} max={10} pon={(tanda) => pon({ ...v, tanda })} /></div>}
      {!v.base && <><h3>Lleva</h3><Chips label="Lleva" v={v.tipo} pon={(t) => pon({ ...v, tipo: v.tipo.includes(t) ? v.tipo.filter((x) => x !== t) : [...v.tipo, t] })} ops={[["legumbre", "Legumbre"], ["pescado", "Pescado"], ["azul", "Pescado azul"], ["carne", "Carne"], ["roja", "Carne roja"], ["huevo", "Huevo"], ["ensalada", "Ensalada"]]} /></>}
      <label>Pasos, uno por línea<textarea id="mp-p" rows={4} value={v.pasos} onChange={(e) => pon({ ...v, pasos: e.target.value })} /></label>
      {o && !v.base && esMio(id) && <button type="button" className="enlace" onClick={() => { di(`${o.n}, borrado`, borraPlato(id)); cerrar(); }}><Trash2 size={18} />Borrar este plato</button>}
    </Hoja>
  );
}

