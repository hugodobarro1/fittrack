import { useEffect, useState } from "react";
import { Contador, di, Hoja } from "../ui/comun.jsx";
import { busquedas, cesta, claveEleccion, conApp, cpBueno, enlace, pedidoDe, TIENDAS } from "../lib/super.js";
import { escribe, useLocal } from "../lib/store.js";
import { api } from "../lib/sync.js";
import { val } from "../lib/registros.js";
import { cuando } from "../lib/fecha.js";
import * as A from "../lib/acciones.js";

const eur = (n) => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "\u00a0€";
const talla = (p) => (p.paso ? "" : p.g ? (p.g >= 1000 ? `${(p.g / 1000).toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${p.ml ? "l" : "kg"}` : `${Math.round(p.g)} ${p.ml ? "ml" : "g"}`) : p.ud > 1 ? `${p.ud} uds` : "");
const FALLO = { "tienda-no-deja": "ahora no deja ver sus precios", "tienda-no-responde": "no contesta", "sin-reparto": "no reparte en tu código postal", "falta-almacen": "necesita el almacén de la app", "sin-servidor": "no tiene precios en la versión de ejemplo" };
const ANDROID = /android/i.test(navigator.userAgent), AYUDANTE = location.origin + "/hoy-carrito.user.js", GESTOR = "https://addons.mozilla.org/firefox/addon/violentmonkey/";
const APK = "/hoy.apk";

// Lo que ya está pedido: un botón cuando llega y todo pasa a la despensa.
export function Pedido({ R, hoy }) {
  const p = val(R, "super/pedido");
  return <section className="junto pedido"><p><b>Pedido en {TIENDAS[p.t]?.n}</b><small>{p.l.length} cosas, unos {eur(p.total)}. Lo apuntaste {cuando(p.fecha, hoy)}.</small></p>
    <button type="button" className="pri" onClick={() => di("Todo guardado en casa", A.llega())}>Ya ha llegado</button>
    <button type="button" className="enlace" onClick={() => di("Pedido quitado", escribe({ "super/pedido": null }))}>Al final no lo he pedido</button></section>;
}

function Producto({ y, t, cerrar }) {
  const otros = [y.p, ...y.ops.filter((p) => p.id !== y.p.id)].slice(0, 12);
  return <Hoja titulo={y.x.n} cerrar={cerrar}><p className="flojo">Elige el que prefieras. Se queda guardado para las próximas veces.</p>
    <ul className="cesta2">{otros.map((p) => <li key={p.id}><button type="button" className="que" aria-pressed={p.id === y.p.id} onClick={() => { di("Guardado para siempre", escribe({ [claveEleccion(t, y.x)]: { id: p.id, n: p.n } })); cerrar(); }}>{p.img && <img src={p.img} alt="" loading="lazy" width="52" height="52" />}<span><b>{p.n}</b><small>{[t === "mercadona" && p.env, talla(p)].filter(Boolean).join(", ")}</small></span><i>{eur(p.precio)}{p.paso ? "/kg" : ""}</i></button></li>)}</ul></Hoja>;
}

function Prepara({ cerrar, listo }) {
  return <Hoja titulo="Preparar el carrito" cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { listo(); cerrar(); }}>Ya está hecho</button>}>
    <p>Solo se hace una vez. Después, un toque llena el carrito de tu cuenta.</p>
    {ANDROID ? <ol className="pasos2">
      <li><a href={APK} download="hoy.apk">Descarga la app de Hoy</a> y ábrela para instalarla. Android te pedirá permiso para instalar apps de este navegador.</li>
      <li>Vuelve aquí y pulsa «Ya está hecho» y «Llenar mi carrito».</li>
      <li>Entra en tu cuenta de Mercadona cuando te la pida. Se queda guardada en la app.</li>
    </ol> : <ol className="pasos2">
      <li><a href={GESTOR} target="_blank" rel="noreferrer">Añade Violentmonkey a Firefox</a>, la extensión que lo hace posible.</li>
      <li><a href={AYUDANTE} target="_blank" rel="noreferrer">Instala el ayudante de Hoy</a> y pulsa «Instalar».</li>
      <li><a href="https://tienda.mercadona.es/" target="_blank" rel="noreferrer">Entra en tu cuenta de Mercadona</a> ahí mismo.</li>
    </ol>}
    <p className="flojo">Solo actúa en la web de Mercadona: no ve tu contraseña, no paga y no quita lo que ya tengas en el carrito.</p></Hoja>;
}

export default function Super({ R, l, hoy, cerrar }) {
  const { casa } = useLocal(), C = val(R, "cfg/super", {}), [cp, ponCp] = useState(C.cp || ""), [res, ponRes] = useState({}), [t, ponT] = useState(C.t || "mercadona"), [n, ponN] = useState({}), [ve, ponVe] = useState(null), [prep, ponPrep] = useState(false), [ido, ponIdo] = useState(false);
  const pregunta = (id, fresco) => { ponRes((r) => ({ ...r, [id]: {} })); api("super", { casa, tienda: id, cp: C.cp, busca: busquedas(l), fresco }).then((d) => ponRes((r) => ({ ...r, [id]: d })), (e) => ponRes((r) => ({ ...r, [id]: { error: e.codigo } }))); };
  useEffect(() => { if (C.cp) for (const id in TIENDAS) pregunta(id); }, [C.cp]);
  const cfg = (x) => escribe({ "cfg/super": { ...C, ...x } });
  if (!C.cp) return <Hoja titulo="Pedir online" cerrar={cerrar} pie={<button type="button" className="pri" disabled={!cpBueno(cp)} onClick={() => cfg({ cp })}>Ver precios</button>}>
    <p>Los precios y el reparto cambian según dónde vives.</p><label>Tu código postal<input id="cp" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={cp} onChange={(e) => ponCp(e.target.value.replace(/\D/g, ""))} /></label></Hoja>;
  const de = (id) => (res[id]?.res ? cesta(R, id, l, res[id].res, n[id]) : null), c = de(t), T = TIENDAS[t], e = res[t]?.error;
  const van = c?.lineas.filter((y) => y.n > 0) || [];
  const llena = () => { if (!T.carrito) return; if (!C.listo) return ponPrep(true); ponIdo(true); if (ANDROID) location.href = conApp(c, location.origin + APK); else window.open(enlace(c), "_blank", "noopener"); };
  if (ve) return <Producto y={ve} t={t} cerrar={() => ponVe(null)} />;
  if (prep) return <Prepara cerrar={() => ponPrep(false)} listo={() => cfg({ listo: 1 })} />;
  return <Hoja entera titulo="Pedir online" cerrar={cerrar} pie={c && van.length > 0 && (ido ? <><button type="button" className="sec" onClick={llena}>Llenar otra vez</button><button type="button" className="pri" onClick={() => { di("Pedido apuntado", escribe(pedidoDe(c, hoy))); cerrar(); }}>Ya lo he pagado</button></>
    : T.carrito ? <button type="button" className="pri" onClick={llena}>Llenar mi carrito, {eur(c.total)}</button> : <button type="button" className="pri" onClick={() => ponIdo(true)}>Lo pido yo en {T.n}</button>)}>
    <div className="tiendas" role="group" aria-label="Súper">{Object.entries(TIENDAS).map(([id, x]) => { const k = de(id); return <button type="button" key={id} aria-pressed={t === id} onClick={() => { ponT(id); ponIdo(false); cfg({ t: id }); }}><span>{x.n}</span><b>{k ? eur(k.total) : res[id]?.error ? "Sin precios" : "Mirando…"}</b><small>{k ? (k.faltan.length ? `sin ${k.faltan.length} ${k.faltan.length === 1 ? "cosa" : "cosas"}` : "con envío") : " "}</small></button>; })}</div>
    {e && <p className="vacio"><b>{T.n} {FALLO[e] || "no contesta"}.</b><button type="button" className="sec" onClick={() => pregunta(t)}>Probar otra vez</button></p>}
    {!c && !e && <p className="vacio">Mirando los precios de hoy en {T.n}…</p>}
    {c && <>
      <dl className="cuentas"><div><dt>{van.length} productos</dt><dd>{eur(c.productos)}</dd></div><div><dt>Envío{T.seguro ? "" : ", aproximado"}</dt><dd>{c.envio ? eur(c.envio) : "Gratis"}</dd></div><div><dt>Total</dt><dd>{eur(c.total)}</dd></div></dl>
      {c.corto > 0 && <p className="aviso2">Te faltan {eur(c.corto)} para el pedido mínimo de {T.minimo}{"\u00a0€"}.</p>}
      {c.faltan.length > 0 && <p className="aviso2">No he encontrado: {c.faltan.map((x) => x.n.toLowerCase()).join(", ")}. No {c.faltan.length === 1 ? "está" : "están"} en el total.</p>}
      {c.peso && <p className="flojo chico">Lo que va al peso puede variar unos céntimos al prepararlo.</p>}
      <ul className="cesta2">{c.lineas.map((y) => <li key={y.x.clave} className={y.n ? "" : "no"}><button type="button" className="que" onClick={() => ponVe(y)}>{y.p.img && <img src={y.p.img} alt="" loading="lazy" width="52" height="52" />}<span><b>{y.p.n}</b><small>{[talla(y.p), eur(y.e)].filter(Boolean).join(", ")}</small></span></button>
        {y.p.paso && y.p.paso < 1 ? <span className="kilos">{String(y.n).replace(".", ",")} kg</span> : <Contador v={y.n} max={20} label={y.x.n} pon={(v) => ponN((m) => ({ ...m, [t]: { ...m[t], [y.x.clave]: v } }))} />}</li>)}</ul>
      <p className="flojo chico">{res[t].sitio ? `Precios de hoy en ${T.n} ${res[t].sitio}, la tienda más cercana a tu código postal. Comprueba al pedir que te lo llevan a casa.` : `Precios de hoy en ${T.n} para el ${C.cp}.`} La cifra final te la da la tienda al pagar. <button type="button" className="enlace" onClick={() => cfg({ cp: null })}>Cambiar código postal</button>{T.carrito && C.listo && <button type="button" className="enlace" onClick={() => ponPrep(true)}>Ver cómo se prepara</button>}</p>
    </>}</Hoja>;
}
