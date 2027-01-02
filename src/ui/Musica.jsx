import { Component, useEffect, useRef, useState } from "react";
import { ChevronUp, CircleCheck, CirclePlus, List, ListEnd, MonitorSpeaker, Pause, Play, Search, SkipBack, SkipForward, Smartphone, Speaker, Tv, X } from "lucide-react";
import { useR } from "../lib/store.js";
import { val } from "../lib/registros.js";
import { abre, conecta, escucha, hayMusica, manda, mira, pide, useMusica, van, vuelto } from "../lib/musica.js";
import { DEMO } from "../lib/store.js";
import { sincroniza } from "../lib/sync.js";
import { EN_APP } from "../lib/nativa.js";
import { di } from "./comun.jsx";

// El mando de Spotify: una pestaña arriba que crece al tocarla. Tres tamaños de la misma pieza: recogida, media y entera.
export const FALLOS_MUSICA = {
  "spotify-dormido": "Spotify está cerrado. Ábrelo un momento y vuelve aquí.", "spotify-entra": "Spotify pide que vuelvas a entrar. Pasa cada seis meses.", "spotify-premium": "Spotify dice que esta cuenta no es Premium.", "spotify-id": "Falta conectar Spotify, o el Client ID no es correcto.",
  "spotify-lista": "Esta cuenta no está apuntada en tu app de Spotify. Añádela allí, en User Management.", "spotify-no-deja": "Spotify no deja hacer eso ahora mismo.", "spotify-espera": "Spotify pide que esperemos un poco.", "spotify-no-responde": "Spotify no responde. Prueba en un rato.", "sin-red": "No hay conexión.",
};
const falla = (e) => di(FALLOS_MUSICA[e?.codigo] || "No se ha podido. Prueba otra vez.");
const android = /Android/.test(navigator.userAgent);
const enSpotify = (u = "https://open.spotify.com/") => (android && !EN_APP ? `intent://${u.replace(/^https:\/\//, "")}#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=${encodeURIComponent(u)};end` : u);
export const Logo = ({ t = 18 }) => <svg className="logo" viewBox="0 0 24 24" width={t} height={t} fill="currentColor" role="img" aria-label="Spotify"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" /></svg>;
const Tapa = ({ u, c = "" }) => <span className={"tapa " + c}>{u && <img src={u} alt="" />}</span>;
const B = ({ l, on, c = "", children, ...p }) => <button type="button" className={"bm " + c} aria-label={l} onClick={on} {...p}>{children}</button>;
const reloj = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const lleno = { fill: "currentColor", size: 26, strokeWidth: 1.7 };

function Avance({ M, tiempos }) {
  const [, tic] = useState(0), play = M.x?.play;
  useEffect(() => { if (!play) return; const t = setInterval(() => tic((n) => n + 1), 500); return () => clearInterval(t); }, [play]);
  const v = van(M), ms = M.x?.ms || 1;
  return <><div className="prog"><i style={{ transform: `translateX(${Math.min(100, (v / ms) * 100) - 100}%)` }} /></div>{tiempos && <div className="tiem"><span>{reloj(v)}</span><span>{reloj(ms)}</span></div>}</>;
}
const ordena = (que, mas, ya) => manda(que, mas, ya).catch(falla);
function Mandos({ x, children }) {
  const no = x.no || [];
  return <>{children?.[0]}<B l="Anterior" disabled={no.includes("skipping_prev")} on={() => ordena("anterior")}><SkipBack {...lleno} /></B>
    <B c="p" l={x.play ? "Pausa" : "Seguir"} on={() => ordena(x.play ? "pausa" : "sigue", {}, { play: !x.play })}>{x.play ? <Pause {...lleno} /> : <Play {...lleno} />}</B>
    <B l="Siguiente" disabled={no.includes("skipping_next")} on={() => ordena("siguiente")}><SkipForward {...lleno} /></B>{children?.[1]}</>;
}
const Gusta = ({ x }) => (x.gusta === undefined || x.gusta === null ? null : <B l={x.gusta ? "Quitar de tus favoritas" : "Guardar en tus favoritas"} on={() => manda("gusta", { uri: x.uri, si: !x.gusta }, { gusta: !x.gusta }).then(() => di(x.gusta ? "Quitada de tus favoritas" : "Guardada en tus favoritas"), falla)}>{x.gusta ? <CircleCheck size={24} strokeWidth={1.7} /> : <CirclePlus size={24} strokeWidth={1.7} />}</B>);

function Fila({ y, x, alPoner }) {
  return <div className="fm"><button type="button" className="pon" onClick={alPoner}><Tapa u={y.mini} /><span><b>{y.uri === x?.uri ? <mark>{y.n}</mark> : y.n}</b><small>{y.a}</small></span></button>
    <B l={`Poner ${y.n} a continuación`} on={() => manda("cola", { uri: y.uri }).then(() => di("Suena a continuación"), falla)}><ListEnd size={22} strokeWidth={1.7} /></B></div>;
}
const pone = (l, i, ctx) => ordena("pon", { uris: l.slice(i).map((y) => y.uri), ctx }, { ...l[i], van: 0, play: true, gusta: null });

function Busca({ x, sale }) {
  const [q, ponQ] = useState(""), [l, ponL] = useState(null), ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!q.trim()) { ponL(null); return; }
    let vale = true;
    const t = setTimeout(() => pide("busca", { q }).then((r) => vale && ponL(r.canciones), (e) => vale && falla(e)), 350);
    return () => { vale = false; clearTimeout(t); };
  }, [q]);
  return <><header><div className="buscam"><Search size={20} strokeWidth={1.7} /><input ref={ref} type="search" value={q} onChange={(e) => ponQ(e.target.value)} placeholder="Canción o grupo" aria-label="Buscar en Spotify" autoComplete="off" enterKeyHint="search" /></div><B l="Cerrar la búsqueda" on={sale}><X size={22} strokeWidth={1.7} /></B></header>
    <div className="dentrom">{l === null ? <p className="gm">{q.trim() ? "Buscando…" : "Escribe una canción o un grupo."}</p> : l.length ? l.map((y, i) => <Fila key={y.uri + i} y={y} x={x} alPoner={() => pone(l, i)} />) : <p className="gm">Nada con «{q}».</p>}</div></>;
}
const IC = { Smartphone, TV: Tv, Speaker, Computer: MonitorSpeaker };
function Entera({ x, M, busca, sale }) {
  const [d, ponD] = useState(null), [ti, ponTi] = useState(null), lee = () => pide("todo").then(ponD, falla);
  useEffect(() => { lee(); }, [x.uri]);
  useEffect(() => { pide("parati").then(ponTi, () => {}); }, []);
  const permiso = () => conecta().catch(falla);
  const suena = d?.listas.find((l) => l.uri === x.ctx), cual = d?.auto || suena || d?.listas[0];
  const auto = (l) => pide("auto", l ? { uri: l.uri, n: l.n } : {}).then((r) => ponD((a) => ({ ...a, auto: r.auto })), falla);
  return <><header><h2>Música</h2><B l="Hacer pequeño" on={sale}><ChevronUp size={24} strokeWidth={1.7} /></B></header>
    <div className="dentrom"><button type="button" className="buscam" onClick={busca}><Search size={20} strokeWidth={1.7} /><span>Busca una canción o un grupo</span></button>
      <Tapa u={x.img} c="gran" /><div className="titm"><div><h2>{x.n}</h2><p className="gm">{x.a}</p></div><Gusta x={x} /></div>
      <Avance M={M} tiempos /><div className="mandos"><Mandos x={x} /></div>
      {x.ir && <a className="irm" href={enSpotify(x.ir)}><Logo />Abrir en Spotify</a>}
      {ti && (ti.falta || ti.mas.length > 0 || ti.ultimo.length > 0) && <><h3>Para ti</h3>{ti.falta ? <button type="button" className="fm" onClick={permiso}><CirclePlus size={22} strokeWidth={1.7} /><span><b>Ver lo que más escuchas</b><small>Spotify te pide permiso una vez</small></span></button> : <>
        {ti.mas.length > 0 && <button type="button" className="fm" onClick={() => pone(ti.mas, 0)}><Tapa u={ti.mas[0].mini} /><span><b>Lo que más escuchas</b><small>{ti.mas.length} canciones del último mes</small></span><Play size={20} fill="currentColor" /></button>}
        {ti.grupos.slice(0, 3).map((g) => <button type="button" className="fm" key={g.uri} onClick={() => ordena("lista", { uri: g.uri })}><Tapa u={g.img} /><span><b>{g.uri === x.ctx ? <mark>{g.n}</mark> : g.n}</b><small>De lo que más escuchas</small></span><Play size={20} fill="currentColor" /></button>)}
        {ti.ultimo.length > 0 && <h3>Lo último que has puesto</h3>}{ti.ultimo.slice(0, 4).map((y, i) => <Fila key={y.uri} y={y} x={x} alPoner={() => pone(ti.ultimo, i)} />)}</>}</>}
      {d && <><h3>Suena en</h3>{d.aparatos.map((a) => { const I = IC[a.tipo] || Speaker, si = a.id === x.ap?.id; return <button type="button" className="fm" key={a.id} aria-pressed={si} onClick={() => !si && manda("aparato", { id: a.id, play: x.play }, { ap: { ...a, si: true } }).then(lee, falla)}><I size={22} strokeWidth={1.7} /><span><b>{si ? <mark>{a.n}</mark> : a.n}</b></span></button>; })}
        <p className="gm chicom">Para que salga otro aparato, abre Spotify en él.</p>
        {d.listas.length > 0 && <><h3>Tus listas</h3>{d.listas.map((l) => <button type="button" className="fm" key={l.uri} onClick={() => ordena("lista", { uri: l.uri }).then(lee)}><Tapa u={l.img} /><span><b>{l === suena ? <mark>{l.n}</mark> : l.n}</b>{l.son !== null && <small>{l.son} canciones</small>}</span><Play size={20} fill="currentColor" /></button>)}
          <div className="fm"><span><b>Música al empezar el entreno</b><small>{d.auto ? `Pone «${d.auto.n}» sola` : "Apagada"}</small></span><button type="button" className="inter" role="switch" aria-checked={!!d.auto} aria-label="Poner música al empezar el entreno" onClick={() => auto(d.auto ? null : cual)} /></div>
          {d.auto && <div className="chips" role="group" aria-label="Lista para entrenar">{d.listas.map((l) => <button type="button" key={l.uri} aria-pressed={l.uri === d.auto.uri} onClick={() => auto(l)}>{l.n}</button>)}</div>}</>}
        {d.cola.length > 0 && <><h3>A continuación</h3>{d.cola.map((y, i) => <Fila key={y.uri + i} y={y} x={x} alPoner={() => pone(d.cola, i, x.ctx)} />)}</>}</>}</div></>;
}

function Isla() {
  const R = useR(), M = useMusica(), { x, e } = M, [v, ponV] = useState(""), [asoma, ponA] = useState(false), caja = useRef(null), toque = useRef(0);
  const hay = !!x?.n && !(e && e.codigo !== "spotify-espera" && e.codigo !== "sin-red" && e.codigo !== "spotify-no-responde"), gran = hay && (v === "todo" || v === "busca");
  const cambia = (n) => { ponV(n); abre(!!n); if (n) ponA(false); };
  useEffect(escucha, []);
  useEffect(() => { document.documentElement.classList.add("con-musica"); return () => document.documentElement.classList.remove("con-musica"); }, []);
  // Al cambiar de canción se estira un momento para decir cuál es.
  const antes = useRef(null);
  useEffect(() => { if (!x?.uri) return; const otra = antes.current !== x.uri; antes.current = x.uri; if (!otra || v || !x.play) return; ponA(true); const t = setTimeout(() => ponA(false), 2800); return () => clearTimeout(t); }, [x?.uri]);
  // Al empezar el entreno, tu lista. Solo si acaba de empezar, no al abrir la app con uno a medias.
  const ini = val(R, "vivo")?.ini || val(R, "corriendo")?.ini || 0, visto = useRef(ini);
  useEffect(() => { if (ini && ini !== visto.current && Date.now() - ini < 15000) manda("entreno").catch(() => {}); visto.current = ini; }, [ini]);
  useEffect(() => { if (!v) return; const f = (ev) => { if (ev.key === "Escape") cambia(""); }; addEventListener("keydown", f); caja.current?.focus({ preventScroll: true }); return () => removeEventListener("keydown", f); }, [!!v]);
  const nota = e?.codigo === "spotify-entra" || e?.codigo === "spotify-id";
  return <><div className={"velom" + (v ? " si" : "")} onClick={() => cambia("")} />
    <aside className={"isla" + (v ? (gran ? " todo" : hay ? " media" : " media baja") : asoma ? " asoma" : "")} aria-label="Música"
      onTouchStart={(ev) => { toque.current = ev.target.closest(".dentrom") ? 0 : ev.touches[0].clientY; }} onTouchEnd={(ev) => { if (!toque.current) return; const d = ev.changedTouches[0].clientY - toque.current; toque.current = 0; if (d < -40 && v) cambia(""); else if (d > 24 && !v) cambia("media"); }}>
      <button type="button" className="mini" aria-label={hay ? `Abrir la música. ${x.play ? "Suena" : "En pausa"} ${x.n}` : "Abrir la música"} aria-expanded={!!v} tabIndex={v ? -1 : 0} onClick={() => cambia("media")}>{hay && <><Tapa u={x.mini} /><b>{x.n}</b></>}{hay && !x.play ? <Pause size={17} fill="currentColor" /> : <Logo />}</button>
      <div className="contm" ref={caja} tabIndex={-1}>{!v ? null : !hay ? <div className="panm"><div className="arrim"><span><b>{nota ? "Entra en Spotify" : e && e.codigo !== "spotify-dormido" ? { "spotify-premium": "Hace falta Premium", "spotify-lista": "Falta apuntar tu cuenta", "spotify-espera": "Un momento", "spotify-no-deja": "Ahora no se puede", "sin-red": "Sin conexión" }[e.codigo] || "Spotify no contesta" : "No suena nada"}</b><small>{!e || e.codigo === "spotify-dormido" ? "Dale al play. Si no arranca, abre Spotify." : FALLOS_MUSICA[e.codigo] || FALLOS_MUSICA["sin-red"]}</small></span>{(!e || e.codigo === "spotify-dormido") && <B l="Poner música" on={() => ordena("sigue")}><Play {...lleno} /></B>}{nota ? <button type="button" className="pilm" onClick={() => conecta().catch((er) => { if (er?.codigo !== "spotify-id") return falla(er); cambia(""); location.hash = "ajustes-conexiones-spotify"; })}>Conectar</button> : <a className="pilm" href={enSpotify()}>Abrir Spotify</a>}</div></div>
        : v === "busca" ? <Busca x={x} sale={() => cambia("media")} /> : v === "todo" ? <Entera x={x} M={M} busca={() => cambia("busca")} sale={() => cambia("media")} />
          : <div className="panm"><div className="arrim"><Tapa u={x.img} /><span><b>{x.n}</b><small>{x.a}</small></span><Gusta x={x} /></div><Avance M={M} /><div className="film"><Mandos x={x}>{[<B key="b" l="Buscar una canción" on={() => cambia("busca")}><Search size={24} strokeWidth={1.7} /></B>, <B key="l" l="Listas y dónde suena" on={() => cambia("todo")}><List size={24} strokeWidth={1.7} /></B>]}</Mandos></div></div>}</div>
      {v && <button type="button" className="asa" aria-label="Recoger la música" onClick={() => cambia("")} />}
    </aside></>;
}

// Si la música falla, desaparece ella sola: la app sigue.
class Aparte extends Component { state = { e: false }; static getDerivedStateFromError() { return { e: true }; } componentDidCatch(e) { console.error(e); } render() { return this.state.e ? null : this.props.children; } }
export default function Musica() {
  const R = useR(), [ruta, pon] = useState(location.hash.slice(1));
  useEffect(() => { const f = () => pon(location.hash.slice(1)); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => {
    if (DEMO) return;
    const f = () => document.visibilityState === "visible" && vuelto().then(async (si) => { if (!si) return; await sincroniza(); mira(); di("Spotify conectado"); }).catch(() => {});
    f(); document.addEventListener("visibilitychange", f); addEventListener("hashchange", f);
    return () => { document.removeEventListener("visibilitychange", f); removeEventListener("hashchange", f); };
  }, []);
  return hayMusica(R) && !ruta.startsWith("tele") ? <Aparte><Isla /></Aparte> : null;
}
