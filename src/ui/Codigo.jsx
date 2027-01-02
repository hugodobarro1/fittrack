import { useEffect, useRef, useState } from "react";
import { Camera, Flashlight } from "lucide-react";
import { Chips, di, Hoja } from "./comun.jsx";
import { Casilla, Donde } from "./Extra.jsx";
import { DEMO, escribe, estado, estadoLocal } from "../lib/store.js";
import { api } from "../lib/sync.js";
import { val } from "../lib/registros.js";
import { CAMARA } from "../lib/nativa.js";
import { useDesde } from "./app.js";
import { codigo, cuadra, deCantidad, faltan, MACROS, nombreProducto, numero, posible } from "../lib/producto.js";
import { leeFoto, leeVideo } from "../lib/lector.js";
import { otraCosa } from "../lib/hacer.js";

// En la app de Android, la cámara en directo es desde la versión 8 (Inicio.java); antes, foto o números.
const DIRECTO = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
const SIN_CAMARA = { NotAllowedError: "Sin permiso para la cámara.", NotFoundError: "Este aparato no tiene cámara.", NotReadableError: "La cámara la está usando otra aplicación." };
const FALLO = { "sin-casa": "Para buscar productos hace falta tu casa, en Ajustes.", "casa-no-existe": "Para buscar productos hace falta tu casa, en Ajustes." };
const EJEMPLO = { n: "Galletas de avena (ejemplo)", kcal: 450, p: 8, c: 62, g: 18, fib: 7, racion: 30 };

// La cámara en directo. Se apaga al cerrar, al leer un código y al salir de la app, y vuelve al volver.
function Camara({ alLeer, alFallar }) {
  const ref = useRef(null), pista = useRef(null), [listo, ponL] = useState(false), [luz, ponLuz] = useState(null), fin = useRef({});
  fin.current = { alLeer, alFallar };
  useEffect(() => {
    let turno = 0, flujo = null, t = 0;
    const apaga = () => { turno++; clearTimeout(t); flujo?.getTracks().forEach((x) => x.stop()); flujo = pista.current = null; if (ref.current) ref.current.srcObject = null; ponL(false); ponLuz(null); };
    async function enciende() {
      apaga();
      const yo = turno;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (yo !== turno) return s.getTracks().forEach((x) => x.stop()); // se cerró mientras se abría
        flujo = s; pista.current = s.getVideoTracks()[0];
        pista.current.onended = () => { if (yo === turno) { apaga(); fin.current.alFallar("La cámara se ha parado."); } };
        ref.current.srcObject = s;
        await ref.current.play();
        if (yo !== turno) return;
        ponL(true); if (pista.current.getCapabilities?.().torch) ponLuz(false);
      } catch (e) { if (yo === turno) { apaga(); fin.current.alFallar(SIN_CAMARA[e.name] || "No he podido abrir la cámara."); } return; }
      let antes = null;
      const mira = async () => {
        let x = null;
        try { x = await leeVideo(ref.current); } catch { if (yo === turno) { apaga(); fin.current.alFallar("Aquí no puedo leer en directo."); } return; }
        if (yo !== turno) return;
        if (x && x === antes) { navigator.vibrate?.(60); apaga(); return fin.current.alLeer(x); } // dos lecturas iguales: así no cuela una a medias
        antes = x || antes;
        t = setTimeout(mira, 120);
      };
      mira();
    }
    const ve = () => (document.hidden ? apaga() : !flujo && enciende());
    if (!document.hidden) enciende();
    document.addEventListener("visibilitychange", ve); addEventListener("pagehide", apaga);
    return () => { document.removeEventListener("visibilitychange", ve); removeEventListener("pagehide", apaga); apaga(); };
  }, []);
  const alumbra = async () => { try { await pista.current.applyConstraints({ advanced: [{ torch: !luz }] }); ponLuz(!luz); } catch { ponLuz(null); } };
  return <div className="visor"><video ref={ref} muted playsInline aria-label="Cámara" /><i aria-hidden="true" /><p>{listo ? "Pon el código dentro del marco" : "Abriendo la cámara"}</p>
    {luz !== null && <button type="button" className="redondo" aria-pressed={luz} aria-label="Linterna" onClick={alumbra}><Flashlight size={20} /></button>}</div>;
}

export default function Codigo({ f, slot, cerrar, vuelve }) {
  const [p, ponP] = useState(null), [quiere, ponC] = useState(DIRECTO), puede = useDesde(CAMARA) && DIRECTO, camara = quiere && puede, [aviso, ponA] = useState(""), [d, ponD] = useState(""), [busca, ponB] = useState(null), [lee, ponLee] = useState(false), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  async function abre(ean) {
    ponC(false); ponA(""); ponD(ean);
    const mio = val(estado(), "producto/" + ean);
    if (mio) return ponP({ ean, ...mio });
    if (DEMO) return ponP({ ean, ...EJEMPLO });
    ponB(ean);
    try {
      const { casa } = estadoLocal();
      if (!casa) throw { codigo: "sin-casa" };
      const { producto } = await api("super", { casa, que: "producto", codigo: ean });
      if (vivo.current) ponP({ ean, ...producto });
    } catch (e) {
      if (!vivo.current) return;
      if (e.codigo === "producto-no-esta") ponP({ ean, n: "", nuevo: true });
      else ponA({ t: FALLO[e.codigo] || (navigator.onLine === false ? "Sin conexión no puedo buscarlo." : "No he podido buscarlo ahora."), ean });
    }
    if (vivo.current) ponB(null);
  }
  async function foto(e) {
    const x = e.target.files?.[0]; e.target.value = "";
    if (!x) return;
    ponLee(true); ponA("");
    let ean = null;
    try { ean = await leeFoto(x); } catch { /* ni siquiera es una imagen */ }
    if (!vivo.current) return;
    ponLee(false);
    ean ? abre(ean) : ponA({ t: "No veo el código en esa foto. Hazla más de cerca, con luz, o escribe los números." });
  }
  if (p) return <Producto de={p} f={f} slot={slot} cerrar={cerrar} vuelve={() => { ponP(null); ponD(""); ponC(DIRECTO); }} />;
  const ean = codigo(d), largo = d.replace(/\D/g, "").length;
  return (
    <Hoja titulo="Código de barras" cerrar={vuelve}>
      {camara && !busca && <Camara alLeer={abre} alFallar={(t) => { ponC(false); ponA({ t: t + " Haz una foto o escribe los números." }); }} />}
      {busca && <p className="grande" role="status">Buscando el producto…</p>}
      {aviso && <div className="avisop" role="status"><p>{aviso.t}</p>{aviso.ean && <p><button type="button" className="enlace" onClick={() => abre(aviso.ean)}>Probar otra vez</button><button type="button" className="enlace" onClick={() => ponP({ ean: aviso.ean, n: "", nuevo: true, aMano: true })}>Poner yo los valores</button></p>}</div>}
      {!busca && <><label className={(camara ? "sec" : "pri") + " ancho saca"}><Camera size={18} strokeWidth={1.6} />{lee ? "Leyendo la foto…" : "Hacer una foto al código"}<input type="file" accept="image/*" capture="environment" className="oculto" disabled={lee} onChange={foto} /></label>
        <form className="numeros2" onSubmit={(e) => { e.preventDefault(); if (ean) abre(ean); }}><label>O escribe los números<input id="ean" inputMode="numeric" autoComplete="off" value={d} onChange={(e) => ponD(e.target.value.replace(/[^\d\s-]/g, "").slice(0, 20))} placeholder="Los de debajo de las barras" /></label><button type="submit" className="sec" disabled={!ean}>Buscar</button></form>
        {puede && !camara && <button type="button" className="enlace" onClick={() => { ponA(""); ponC(true); }}>Abrir la cámara</button>}
        {!ean && largo >= 12 && <p className="ojo chico">Hay algún número mal: repásalos.</p>}</>}
      <Credito />
    </Hoja>
  );
}

const Credito = () => <p className="flojo chico">Datos: <a href="https://es.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a></p>;
const ETI = { kcal: "kcal", p: "Proteína (g)", c: "Hidratos (g)", g: "Grasa (g)" };
// Cuánto has comido de un producto. Si falta algo o no cuadra, primero lo miras en la etiqueta.
function Producto({ de, f, slot: s0, cerrar, vuelve }) {
  const falla = faltan(de).length > 0 || !cuadra(de) || !de.n, [toca, ponT] = useState(falla), [n, ponN] = useState(nombreProducto(de)), [ml, ponMl] = useState(!!de.ml), [slot, ponS] = useState(s0 || null);
  const [v, pon] = useState(Object.fromEntries(MACROS.map((k) => [k, de[k] === undefined ? "" : String(de[k]).replace(".", ",")]))), [gr, ponG] = useState(String(de.racion || 100).replace(".", ","));
  const sabe = Object.fromEntries(MACROS.map((k) => [k, numero(v[k])]).filter(([, x]) => x !== null)), mal = MACROS.some((k) => v[k].trim() && numero(v[k]) === null) || !posible(sabe);
  const u = ml ? "ml" : "g", g = numero(gr), m = { ...sabe, ...(de.fib !== undefined ? { fib: de.fib } : {}) }, x = deCantidad(m, g || 0), vale = n.trim() && sabe.kcal !== undefined && !mal && g > 0 && g <= 5000;
  function guarda() {
    const nombre = n.trim(), c = otraCosa(estado(), f, { n: nombre, ...x, gr: g, ean: de.ean, ...(ml ? { ml: true } : {}) }, slot);
    if (!c) return di(`${slot} ya está marcada`);
    di(`${nombre}, ${x.kcal} kcal`, escribe({ ...c, ["producto/" + de.ean]: { n: nombre, ...m, ...(de.racion ? { racion: de.racion } : {}), ...(ml ? { ml: true } : {}) } }));
    cerrar();
  }
  return (
    <Hoja titulo={de.n ? nombreProducto(de) : "Producto nuevo"} cerrar={vuelve} pie={<button type="button" className="pri" disabled={!vale} onClick={guarda}>{vale ? `Añadir, ${x.kcal.toLocaleString("es-ES")} kcal` : "Añadir"}</button>}>
      {falla && <p className="avisop">{de.aMano ? "Copia los valores de la etiqueta y la próxima vez ya lo sabré." : de.nuevo ? "No está en la lista. Copia los valores de la etiqueta y la próxima vez ya lo sabré." : faltan(de).length ? "A este producto le faltan datos. Complétalos con la etiqueta." : !de.n ? "Falta el nombre." : "Estas calorías no cuadran con lo demás. Compáralas con la etiqueta; si pone lo mismo, sigue."}</p>}
      {toca && <><label>Qué<input id="pr-n" value={n} maxLength={80} onChange={(e) => ponN(e.target.value)} /></label>
        <Chips label="Cómo se mide" v={ml} pon={ponMl} ops={[[false, "Por 100 g"], [true, "Por 100 ml"]]} />
        <div className="dos">{MACROS.map((k) => <Casilla key={k} id={"pr-" + k} n={ETI[k]} v={v[k]} pon={(y) => pon({ ...v, [k]: y })} />)}</div>
        {mal ? <p className="ojo chico">Hay un valor imposible para 100 {u}.</p> : sabe.kcal === undefined ? <p className="flojo chico">Hacen falta al menos las calorías.</p> : !cuadra(m) ? <p className="ojo chico">Por lo demás saldrían unas {Math.round((m.p * 4) + (m.c * 4) + (m.g * 9) + (m.fib || 0) * 2)} kcal. Si la etiqueta pone {sabe.kcal}, déjalo.</p> : faltan(sabe).length > 0 && <p className="flojo chico">Lo que dejes en blanco no cuenta como cero: queda sin saber.</p>}</>}
      <label className="peso cuanto"><input id="pr-gr" inputMode="decimal" value={gr} aria-label={`Cantidad en ${ml ? "mililitros" : "gramos"}`} onFocus={(e) => e.target.select()} onChange={(e) => ponG(e.target.value)} />{u}</label>
      {(de.racion && de.racion !== 100) && <Chips label="Cantidad" v={g} pon={(y) => ponG(String(y).replace(".", ","))} ops={[[de.racion, `1 ración, ${String(de.racion).replace(".", ",")} ${u}`], [de.racion * 2, "2 raciones"], [100, `100 ${u}`]]} />}
      {sabe.kcal !== undefined && !mal && g > 0 && <p className="sale" aria-live="polite"><b>{x.kcal.toLocaleString("es-ES")}</b> kcal<small>{[["p", "de proteína"], ["c", "de hidratos"], ["g", "de grasa"]].filter(([k]) => x[k] !== undefined).map(([k, t]) => `${Math.round(x[k])} g ${t}`).join(", ")}</small></p>}
      {!toca && <button type="button" className="enlace" onClick={() => ponT(true)}>Cambiar los valores</button>}
      <details className="mas3"><summary>En lugar de una comida del menú</summary><Donde f={f} v={slot} pon={ponS} /></details>
      <Credito />
    </Hoja>
  );
}
