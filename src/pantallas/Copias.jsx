import { useEffect, useState } from "react";
import { ChevronRight, CircleCheck, Copy, History } from "lucide-react";
import { di, Hoja } from "../ui/comun.jsx";
import { DEMO, escribe, estado, useLocal } from "../lib/store.js";
import { api } from "../lib/sync.js";
import { porRestaurar } from "../lib/registros.js";
import { enlaces } from "../lib/copia-github.js";
import { cuando, iso, largo, masDias } from "../lib/fecha.js";

const aPapel = (f, t) => Promise.resolve().then(f).then((x) => navigator.clipboard.writeText(x)).then(() => di(t), () => di("No se ha podido copiar"));
const esCopia = (x) => !!x && typeof x === "object" && Object.keys(x).length > 0 && Object.values(x).every((r) => r && typeof r.t === "number" && "v" in r);
const datos = (n) => (n === 1 ? "1 dato" : `${n} datos`);

// Las copias se hacen solas (servidor-copias.js). Aquí solo se ve cómo van y se vuelve atrás.
export function Copias() {
  const L = useLocal(), hoy = iso(new Date()), [e, pon] = useState(null), [ve, ponV] = useState(false), [dia, ponD] = useState(null), [pega, ponP] = useState(null);
  useEffect(() => { if (DEMO) pon({ dias: [0, 1, 2, 3].map((n) => masDias(hoy, -n)), ultima: Date.now() }); else if (L.casa) api("copia", { casa: L.casa }).then(pon, () => pon({ error: true })); }, [L.casa]);
  if (!DEMO && !L.casa) return <p className="flojo">Empiezan solas cuando crees tu casa.</p>;
  const G = enlaces(location.origin);
  const vuelve = (x) => { const c = porRestaurar(estado(), x), n = Object.keys(c).length; ponD(null); ponP(null); ponV(false); n ? di(n === 1 ? "Un dato recuperado" : `${n} datos recuperados`, escribe(c)) : di("Ya lo tienes todo igual que en esa copia"); };
  const abre = (d) => { ponD({ d }); (DEMO ? Promise.resolve({ datos: estado() }) : api("copia", { casa: L.casa, que: "dia", dia: d })).then((x) => ponD({ d, x: x.datos }), () => { ponD(null); di("No se ha podido abrir. Prueba otra vez."); }); };
  const dePega = () => { try { const x = JSON.parse(pega); if (esCopia(x)) return vuelve(x); } catch { /* no es una copia */ } di("Ese texto no es una copia de esta app"); };
  const n = dia?.x ? Object.keys(porRestaurar(estado(), dia.x)).length : 0;
  return <>
    {!e ? <p className="flojo">Mirando tus copias…</p> : e.error ? <p className="ojo">Ahora no se puede mirar. Tus copias siguen haciéndose solas.</p> : <>
      <p className="bien"><CircleCheck size={18} /> {e.dias[0] ? `Se hace sola cada día. La última, ${cuando(e.dias[0], hoy)}` : "Se hará sola hoy"}</p>
      {e.ultima ? <p className="flojo chico">También se guarda fuera de la app, en tu GitHub privado: la última, {cuando(iso(new Date(e.ultima)), hoy)}.</p>
        : <details><summary>Guardarla también en mi GitHub privado</summary><ol className="pasos"><li><a href={G.crear} target="_blank" rel="noreferrer">Crea el repositorio</a>: marca "Add README" y pulsa Create.</li><li><a href={G.tarea} target="_blank" rel="noreferrer">Pon la tarea diaria</a>: ya viene escrita, pulsa Commit changes.</li></ol></details>}
      {e.dias.length > 0 && <button type="button" className="sec" style={{ marginTop: 12 }} onClick={() => ponV(true)}><History size={18} />Volver a como estaba un día</button>}</>}
    <div className="dos"><button type="button" className="sec" onClick={() => aPapel(() => JSON.stringify(estado()), "Copiado. Pégalo en un sitio seguro")}><Copy size={18} />Copiar mis datos</button><button type="button" className="sec" onClick={() => ponP("")}>Restaurar</button></div>
    {L.casa && <><button type="button" className="enlace" onClick={() => aPapel(() => `${location.origin}/#acceso-${L.casa}`, "Copiado. Guárdalo donde tengas tus contraseñas")}><Copy size={18} />Copiar mi enlace de acceso</button>
      <p className="flojo chico">Ese enlace abre tu casa en un móvil nuevo. Quien lo tenga puede verlo todo.</p></>}
    {ve && !dia && <Hoja titulo="¿A qué día quieres volver?" cerrar={() => ponV(false)}><ul className="dias-copia">{e.dias.map((d) => <li key={d}><button type="button" onClick={() => abre(d)}><b>{largo(d)}</b><ChevronRight size={18} /></button></li>)}</ul></Hoja>}
    {dia && <Hoja titulo={largo(dia.d)} cerrar={() => ponD(null)} pie={<button type="button" className="pri" disabled={!n} onClick={() => vuelve(dia.x)}>{!dia.x ? "Abriendo…" : n ? `Recuperar ${datos(n)}` : "No ha cambiado nada"}</button>}><p>Lo que había ese día vuelve a como estaba. Lo que has apuntado nuevo después se queda. Si no te convence, podrás deshacerlo.</p></Hoja>}
    {pega !== null && <Hoja titulo="Restaurar copia" cerrar={() => ponP(null)} pie={<button type="button" className="pri" disabled={!pega.trim()} onClick={dePega}>Restaurar</button>}><p className="flojo">Todo lo que haya en la copia vuelve a como estaba. Lo que hayas apuntado después se queda.</p><textarea id="copia" rows={8} value={pega} onChange={(x) => ponP(x.target.value)} aria-label="Pega aquí tu copia" placeholder="Pega aquí el texto copiado" /></Hoja>}</>;
}
