import { useEffect, useRef, useState } from "react";
import { Contador, di, Hoja } from "../ui/comun.jsx";
import { busquedas, cesta, claveEleccion, claveOferta, conApp, contesta, cpBueno, enlace, parecidos, pase, pedidoDe, TIENDAS, WEB } from "../lib/super.js";
import { DEMO, escribe, useLocal } from "../lib/store.js";
import { api } from "../lib/sync.js";
import { EN_APP, manda, pideVersion, TRAE } from "../lib/nativa.js";
import { useCuenta } from "./TraerCuenta.jsx";
import { val } from "../lib/registros.js";
import { cuando } from "../lib/fecha.js";
import * as A from "../lib/acciones.js";

const eur = (n) => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "\u00a0€";
const talla = (p) => (p.paso ? "" : p.g ? (p.g >= 1000 ? `${(p.g / 1000).toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${p.ml ? "l" : "kg"}` : `${Math.round(p.g)} ${p.ml ? "ml" : "g"}`) : p.ud > 1 ? `${p.ud} uds` : "");
const FALLO = { "tienda-no-deja": "ahora no deja ver sus precios", "tienda-no-responde": "no contesta", "sin-reparto": "no reparte en tu código postal", "falta-almacen": "necesita el almacén de la app", "sin-servidor": DEMO ? "no tiene precios en la versión de ejemplo" : "no contesta", "sin-red": "no contesta: parece que no hay conexión" };
const ANDROID = /android/i.test(navigator.userAgent), AYUDANTE = location.origin + "/hoy-carrito.user.js", GESTOR = "https://addons.mozilla.org/firefox/addon/violentmonkey/";
const APK = "/hoy.apk";

const antes = (p) => (p.antes ? `antes a ${eur(p.antes)}` : "");

// Ofertas que cubren lo mismo por menos. Nada cambia hasta que lo aceptas.
function Ofertas({ l, t, acepta }) {
  const suma = l.reduce((a, o) => a + o.ahorro, 0), vez = useRef(0);
  // Al contestar una, la siguiente sube a su sitio: el segundo toque de un doble toque no la contesta.
  const una = (f) => () => { if (Date.now() - vez.current < 600) return; vez.current = Date.now(); f(); };
  return <section className="ofertas"><h3>{l.length === 1 ? "Una oferta te ahorra" : `${l.length} ofertas te ahorran`} {eur(suma)}</h3>
    <ul>{l.map((o) => <li key={o.x.clave}><p><b>{o.p.n}</b><small>{[talla(o.p), `${o.n > 1 && !o.p.paso ? `${o.n} a ` : ""}${eur(o.p.precio)}${o.p.paso ? "/kg" : ""}`, antes(o.p)].filter(Boolean).join(", ")}</small><small>En lugar de {[o.de.n, talla(o.de)].filter(Boolean).join(", ")}. Ahorras {eur(o.ahorro)}.</small></p>
      <div><button type="button" className="sec" aria-label={`Dejar ${o.de.n}`} onClick={una(() => di("Se queda como estaba", escribe(contesta(t, o, false))))}>No</button><button type="button" className="sec" aria-label={`Cambiar por ${o.p.n}`} onClick={una(() => acepta([o]))}>Cambiar</button></div></li>)}</ul>
    {l.length > 1 && <button type="button" className="sec" onClick={una(() => acepta(l))}>Aceptar las {l.length}</button>}</section>;
}

// Lo que ya está pedido: un botón cuando llega y todo pasa a la despensa.
export function Pedido({ R, hoy }) {
  const p = val(R, "super/pedido");
  return <section className="junto pedido"><p><b>Pedido en {TIENDAS[p.t]?.n}</b><small>{p.l.length} cosas, unos {eur(p.total)}. Lo apuntaste {cuando(p.fecha, hoy)}.</small></p>
    <button type="button" className="pri" onClick={() => di("Todo guardado en casa", A.llega())}>Ya ha llegado</button>
    <button type="button" className="enlace" onClick={() => di("Pedido quitado", escribe({ "super/pedido": null }))}>Al final no lo he pedido</button></section>;
}

function Fila({ p, t, y, elige }) {
  return <li><button type="button" className="que" aria-pressed={p.id === y.p?.id} onClick={() => elige(p)}>{p.img && <img src={p.img} alt="" loading="lazy" width="52" height="52" />}<span><b>{p.n}</b><small>{[t === "mercadona" && p.env, talla(p), antes(p)].filter(Boolean).join(", ")}</small></span><i>{eur(p.precio)}{p.paso ? "/kg" : ""}</i></button></li>;
}
function Producto({ y, t, busca, elegido, cerrar }) {
  const [q, ponQ] = useState(""), [b, ponB] = useState(null), T = TIENDAS[t].n;
  const elige = (p, de) => { elegido(p); di("Guardado para siempre", escribe({ [claveEleccion(t, y.x)]: { id: p.id, n: p.n, ...(de ? { q: de } : {}) }, [claveOferta(t, y.x)]: null })); cerrar(); };
  const mira = (e) => { e.preventDefault(); const de = q.trim(); if (!de) return; ponB({ de }); busca(de).then((l) => ponB({ de, l }), (x) => ponB({ de, error: x.codigo || "sin-red" })); };
  const lista = (l, de) => <ul className="cesta2">{l.map((p) => <Fila key={p.id} p={p} t={t} y={y} elige={(x) => elige(x, de)} />)}</ul>;
  const buenos = y.p ? [y.p, ...y.ops.filter((p) => p.id !== y.p.id)] : [], otros = (y.otros || []).filter((p) => p.id !== y.p?.id);
  return <Hoja titulo={y.x.n} cerrar={cerrar}><p className="flojo">Elige el que prefieras. Se queda guardado para las próximas veces.</p>
    <form className="busca2" onSubmit={mira}><input type="search" enterKeyHint="search" maxLength={60} aria-label={`Buscar en ${T}`} placeholder={`Buscar en ${T}`} value={q} onChange={(e) => { ponQ(e.target.value); if (!e.target.value) ponB(null); }} /><button type="submit" className="sec" disabled={!q.trim()}>Buscar</button></form>
    {b ? b.error ? <p className="vacio">{T} {FALLO[b.error] || "no contesta"}.</p> : !b.l ? <p className="vacio">Buscando «{b.de}»…</p> : b.l.length ? lista(b.l, b.de) : <p className="vacio">No sale nada con «{b.de}».</p>
      : <>{lista(buenos)}{otros.length > 0 && <><h3 className="mas2">Otros tipos</h3>{lista(otros)}</>}</>}</Hoja>;
}

function Prepara({ cerrar, listo }) {
  return <Hoja titulo="Preparar el carrito" cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => { listo(); cerrar(); }}>Ya está hecho</button>}>
    <p>Solo se hace una vez. Después, un toque llena el carrito de tu cuenta.</p>
    {ANDROID ? <ol className="pasos2">
      <li><a href={APK} download="hoy.apk">Descarga la app de Hoy</a> y ábrela para instalarla. Android te pedirá permiso para instalar apps de este navegador.</li>
      <li>Vuelve aquí y pulsa «Ya está hecho» y «Llenar mi carrito».</li>
      <li>Entra en tu cuenta del súper cuando te la pida. Se queda guardada en la app.</li>
    </ol> : <ol className="pasos2">
      <li><a href={GESTOR} target="_blank" rel="noreferrer">Añade Violentmonkey a Firefox</a>, la extensión que lo hace posible.</li>
      <li><a href={AYUDANTE} target="_blank" rel="noreferrer">Instala el ayudante de Hoy</a> y pulsa «Instalar».</li>
      <li><a href="https://tienda.mercadona.es/" target="_blank" rel="noreferrer">Entra en tu cuenta de Mercadona</a> ahí mismo.</li>
    </ol>}
    <p className="flojo">Solo actúa en la web del súper: no ve tu contraseña, no paga y no quita lo que ya tengas en el carrito.</p></Hoja>;
}

// Las cantidades cambiadas a mano siguen ahí si cierras y vuelves a abrir.
let puestas = {};
export default function Super({ R, l, hoy, cerrar }) {
  const { casa } = useLocal(), C = val(R, "cfg/super", {}), [cp, ponCp] = useState(C.cp || ""), [res, ponRes] = useState({}), [t, ponT] = useState(C.t || "mercadona"), [n, ponN] = useState(puestas), [ve, ponVe] = useState(null), [prep, ponPrep] = useState(false), [ido, ponIdo] = useState(false), [otroCp, ponOtroCp] = useState(false), [abreApp, ponAbreApp] = useState(false), donde = useRef(C.cp);
  useEffect(() => { pideVersion().then((v) => ponAbreApp(v >= TRAE)); }, []);
  useEffect(() => { puestas = n; }, [n]);
  const cuenta = useCuenta();
  const pregunta = (id, calla, fresco) => { const aqui = C.cp, si = (f) => (x) => donde.current === aqui && f(x); if (!calla) ponRes((r) => ({ ...r, [id]: {} })); api("super", { casa, tienda: id, cp: C.cp, busca: busquedas(l, R, id), fresco }, AbortSignal.timeout?.(25e3)).then(si((d) => ponRes((r) => ({ ...r, [id]: d }))), si((e) => !calla && ponRes((r) => ({ ...r, [id]: { error: e.codigo || "sin-red" } })))); };
  useEffect(() => { donde.current = C.cp; if (C.cp) for (const id in TIENDAS) pregunta(id); }, [C.cp]);
  // Si con esto abierto llega algo nuevo a la lista (otro aparato, Claude), también se busca.
  const claves = l.map((x) => x.clave).join();
  useEffect(() => { for (const id in TIENDAS) if (res[id]?.res && l.some((x) => !res[id].res[x.clave])) pregunta(id, true); }, [claves]);
  const cfg = (x) => escribe({ "cfg/super": { ...C, ...x } });
  const ve2 = (x) => { ponCp(x); ponOtroCp(false); ponIdo(false); if (x !== C.cp) { ponN((m) => Object.fromEntries(Object.entries(m).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).filter(([, v]) => !v))]))); cfg({ cp: x, cps: [x, ...(C.cps || [C.cp]).filter((y) => y && y !== x)].slice(0, 4) }); } };
  if (!C.cp || otroCp) return <Hoja titulo={otroCp ? "Cambiar código postal" : "Pedir online"} cerrar={otroCp ? () => { ponCp(C.cp); ponOtroCp(false); } : cerrar} pie={<button type="button" className="pri" disabled={!cpBueno(cp)} onClick={() => ve2(cp)}>Ver precios</button>}>
    <p>Los precios y el reparto cambian según dónde estés.</p><label>Código postal<input id="cp" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={cp} onFocus={(e) => e.target.select()} onChange={(e) => ponCp(e.target.value.replace(/\D/g, ""))} /></label>
    {otroCp && (C.cps || []).filter((x) => x !== C.cp).length > 0 && <div className="cps" role="group" aria-label="Los últimos que has usado">{C.cps.filter((x) => x !== C.cp).map((x) => <button type="button" className="sec" key={x} onClick={() => ve2(x)}>{x}</button>)}</div>}</Hoja>;
  const de = (id) => (res[id]?.res ? cesta(R, id, l, res[id].res, n[id]) : null), c = de(t), T = TIENDAS[t], e = res[t]?.error;
  const van = c?.lineas.filter((y) => y.n > 0) || [];
  // La cantidad se vuelve a calcular: el envase nuevo puede traer más o menos.
  const acepta = (os) => { ponN((m) => ({ ...m, [t]: Object.fromEntries(Object.entries(m[t] || {}).filter(([k]) => !os.some((o) => o.x.clave === k))) })); di(os.length > 1 ? "Ofertas aceptadas" : "Cambiado", escribe(Object.assign({}, ...os.map((o) => contesta(t, o, true))))); };
  const puede = T.carrito && (!T.soloApp || ANDROID); // en el ordenador, Carrefour se pide a mano
  const llena = () => { if (EN_APP) { ponIdo(Date.now()); return manda("tienda", { t, l: pase(c) }); } if (!C.listo) return ponPrep(true); ponIdo(Date.now()); if (ANDROID) location.href = conApp(c, location.origin + APK); else window.open(enlace(c), "_blank", "noopener"); };
  const busca = (q) => api("super", { casa, tienda: t, cp: C.cp, busca: [{ k: "q", q }] }).then((d) => (d.res.q || []).filter((p) => p.precio > 0));
  // Lo encontrado a mano entra en la cesta sin volver a preguntar por todo; y la cantidad se calcula de nuevo.
  const elegido = (p) => { const k = ve.x.clave; ponRes((r) => ({ ...r, [t]: { ...r[t], res: { ...r[t]?.res, [k]: [...(r[t]?.res?.[k] || []).filter((o) => o.id !== p.id), p] } } })); ponN((m) => { const { [k]: _, ...o } = m[t] || {}; return { ...m, [t]: o }; }); };
  if (ve) return <Producto y={ve} t={t} busca={busca} elegido={elegido} cerrar={() => ponVe(null)} />;
  if (prep) return <Prepara cerrar={() => ponPrep(false)} listo={() => cfg({ listo: 1 })} />;
  return <Hoja entera titulo="Pedir online" cerrar={cerrar} pie={c && van.length > 0 && (ido ? <><button type="button" className="sec" onClick={puede ? llena : () => window.open(WEB[t], "_blank", "noopener")}>{puede ? "Llenar otra vez" : "Abrir otra vez"}</button><button type="button" className="pri" onClick={() => { if (Date.now() - ido < 1000) return; di("Pedido apuntado", escribe(pedidoDe(c, hoy))); puestas = {}; ponN({}); cerrar(); }}>Ya lo he pagado</button></>
    : puede ? <button type="button" className="pri" onClick={llena}>Llenar mi carrito, {eur(c.total)}</button> : <button type="button" className="pri" onClick={() => { window.open(WEB[t], "_blank", "noopener"); ponIdo(Date.now()); }}>Abrir {T.n} y pedirlo yo</button>)}>
    <button type="button" className="cp" onClick={() => ponOtroCp(true)}><span>Precios para el <b>{C.cp}</b></span><i>Cambiar</i></button>
    <div className="tiendas" role="group" aria-label="Súper">{Object.entries(TIENDAS).map(([id, x]) => { const k = de(id); return <button type="button" key={id} aria-pressed={t === id} onClick={() => { ponT(id); ponIdo(false); cfg({ t: id }); }}><span>{x.n}</span><b>{k ? (k.lineas.length ? eur(k.total) : "Sin precios") : res[id]?.error ? "Sin precios" : "Mirando…"}</b><small>{k ? (k.faltan.length ? `sin ${k.faltan.length} ${k.faltan.length === 1 ? "cosa" : "cosas"}` : "con envío") : " "}</small></button>; })}</div>
    {e && <p className="vacio"><b>{T.n} {FALLO[e] || "no contesta"}.</b><button type="button" className="sec" onClick={() => (e === "sin-reparto" ? ponOtroCp(true) : pregunta(t))}>{e === "sin-reparto" ? "Cambiar código postal" : "Probar otra vez"}</button></p>}
    {!c && !e && <p className="vacio">Mirando los precios de hoy en {T.n}…</p>}
    {c && <>
      {c.lineas.length > 0 && <dl className="cuentas"><div><dt>{van.length} productos</dt><dd>{eur(c.productos)}</dd></div><div><dt>Envío{T.seguro ? "" : ", aproximado"}</dt><dd>{c.envio ? eur(c.envio) : "Gratis"}</dd></div><div><dt>Total</dt><dd>{eur(c.total)}</dd></div></dl>}
      {t === "mercadona" && (cuenta === "no" || cuenta === "caducada") && <p className="aviso2">{cuenta === "no" ? "Tu cuenta de Mercadona aún no está puesta." : "Tu sesión de Mercadona ha caducado."} <a href="#mercadona">Ponerla ahora</a></p>}
      {c.corto > 0 && <p className="aviso2">Te faltan {eur(c.corto)} para el pedido mínimo de {T.minimo}{"\u00a0€"}.</p>}
      {c.faltan.length > 0 && <div className="aviso2"><p>No {c.faltan.length === 1 ? "lo he encontrado" : "los he encontrado"}, así que no {c.faltan.length === 1 ? "está" : "están"} en el total. Toca para buscarlo tú.</p>{c.faltan.map((x) => <button type="button" className="enlace" key={x.clave} onClick={() => ponVe({ x, ops: [], otros: parecidos(x, res[t].res[x.clave] || []) })}>{x.n}</button>)}</div>}
      {c.peso && <p className="flojo chico">Lo que va al peso puede variar unos céntimos al prepararlo.</p>}
      {c.ofertas.length > 0 && <Ofertas l={c.ofertas} t={t} acepta={acepta} />}
      <ul className="cesta2">{c.lineas.map((y) => <li key={y.x.clave} className={y.n ? "" : "no"}><button type="button" className="que" onClick={() => ponVe(y)}>{y.p.img && <img src={y.p.img} alt="" loading="lazy" width="52" height="52" />}<span><b>{y.p.n}</b><small>{[talla(y.p), eur(y.e), antes(y.p)].filter(Boolean).join(", ")}</small>{y.sin && <small>En lugar de {y.sin}, que ahora no sale</small>}</span></button>
        {y.p.paso && y.p.paso < 1 ? <span className="kilos">{y.n ? `${String(y.n).replace(".", ",")} kg` : ""}<button type="button" className="enlace" onClick={() => ponN((m) => { const { [y.x.clave]: _, ...o } = m[t] || {}; return { ...m, [t]: y.n ? { ...o, [y.x.clave]: 0 } : o }; })}>{y.n ? "Quitar" : "Poner"}</button></span> : <Contador v={y.n} max={20} label={y.x.n} pon={(v) => ponN((m) => ({ ...m, [t]: { ...m[t], [y.x.clave]: v } }))} />}</li>)}</ul>
      {abreApp && <p><button type="button" className="sec" onClick={() => { manda("app", { t }); }}>Abrir la app de {T.n}</button></p>}
      {abreApp && <p className="flojo chico">No puedo meter la lista directamente en su app: llena antes el carrito y ábrela después con la misma cuenta.</p>}
      {puede && EN_APP && <p className="flojo chico">La web de {T.n} se abre aquí mismo, dentro de Hoy. La primera vez entras en tu cuenta y después el carrito se llena solo.</p>}
      <p className="flojo chico">{res[t].sitio ? `Precios de hoy en ${T.n} ${res[t].sitio}, la tienda más cercana a tu código postal. Comprueba al pedir que te lo llevan a casa.` : `Precios de hoy en ${T.n} para el ${C.cp}.`} La cifra final te la da la tienda al pagar.{puede && !EN_APP && C.listo && <button type="button" className="enlace" onClick={() => ponPrep(true)}>Ver cómo se prepara</button>}</p>
    </>}</Hoja>;
}
