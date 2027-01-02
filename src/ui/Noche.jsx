// «Todo según el plan» de un toque y, si algo no fue así, otro para quitarlo.
import { useState } from "react";
import { Chips, di, fluido } from "./comun.jsx";
import { Extra, Fuera } from "./hojas.jsx";
import { escribe } from "../lib/store.js";
import { bajo, comidos, contada } from "../lib/motor.js";
import { quitaDelPlan, responde } from "../lib/responde.js";
import { val } from "../lib/registros.js";

export const hecha = (slot) => `${slot} ${slot === "Desayuno" ? "hecho" : "hecha"}`;
// Devuelve { f, l }: las comidas que ha marcado, para AlgoNo.
export function segunPlan(R, f, google) {
  const x = responde(R, "noche", "hecho", f, google || []);
  if (!x.cambios) { di(x.dicho); return null; }
  di(x.dicho, escribe(x.cambios));
  return { f, hizo: x.hizo, l: Object.keys(x.cambios).filter((k) => k.startsWith("comido/")).map((k) => k.split("/")[2]) };
}
export function AlgoNo({ R, f, l, hizo }) {
  const ya = comidos(R, f), quedan = l.filter((s) => ya[s]);
  if (!quedan.length) return null;
  const quita = (s) => fluido(() => {
    const D = val(R, "diario/" + f), no = l.filter((x) => x === s || !ya[x]).map(bajo);
    di(`Sin ${bajo(s)}`, escribe({ ...quitaDelPlan(R, f, s, hizo?.[s]), ...(D?.comida?.startsWith("Según el plan") ? { ["diario/" + f]: { ...D, comida: `Según el plan, sin ${no.join(" ni ")}` } } : {}) }));
  });
  return <div className="algono"><p className="flojo">¿Algo no? Tócalo y lo quito.</p><Chips label="Quitar una comida" v={null} pon={quita} ops={quedan.map((s) => [s, s])} /></div>;
}
// Bajo la pregunta de la noche: contestar sin escribir y sin gastar.
export function SinEscribir({ R, f, google }) {
  const [x, pon] = useState(null), [hoja, ponH] = useState(null), ya = comidos(R, f);
  return <>
    {x && <AlgoNo R={R} {...x} />}
    {!contada(R, f) && <div className="saluda otra1"><button type="button" onClick={() => pon(segunPlan(R, f, google))}>Todo según el plan</button>
      {!ya.Cena && <button type="button" onClick={() => ponH("fuera")}>Cené fuera</button>}<button type="button" onClick={() => ponH("extra")}>Comí otra cosa</button></div>}
    {hoja === "fuera" && <Fuera f={f} slots={["Cena"]} cerrar={() => ponH(null)} />}{hoja === "extra" && <Extra f={f} cerrar={() => ponH(null)} />}
  </>;
}
