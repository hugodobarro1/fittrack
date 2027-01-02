import { useEffect, useState } from "react";
import { CircleCheck } from "lucide-react";
import { di, Hoja, ir } from "../ui/comun.jsx";
import { FICHA } from "../lib/extension.js";
import { cuando1, EN_APP, EXTENSION, manda, pideVersion, TRAE } from "../lib/nativa.js";

// Si tu cuenta está puesta en la app: "si", "no", "caducada" o null mientras no se sabe (o si la app es vieja).
export function useCuenta() {
  const [si, pon] = useState(null);
  useEffect(() => {
    let t;
    const mira = () => { if (!document.hidden) { cuando1("cuenta").then((x) => pon(!x.sabe ? null : x.si ? "si" : x.caducada ? "caducada" : "no")); manda("cuenta"); } };
    const vuelve = () => { mira(); clearTimeout(t); t = setTimeout(mira, 1500); }; // al salir de la tienda, la app tarda un poco en saberlo
    if (EN_APP) pideVersion().then((v) => { if (v >= TRAE) { vuelve(); document.addEventListener("visibilitychange", vuelve); } });
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", vuelve); };
  }, []);
  return si;
}
const conExtension = () => { try { return localStorage.getItem("extension") === "1"; } catch { return false; } };
const pon1 = (si) => { try { si ? localStorage.setItem("extension", "1") : localStorage.removeItem("extension"); } catch { /* sin memoria */ } };
export const Puesta = ({ si }) => si === null ? null : si === "si" ? <p className="bien"><CircleCheck size={18} /> Tu cuenta está puesta en Hoy</p> : <p className="ojo">{si === "caducada" ? "Tu sesión de Mercadona ha caducado. Ponla otra vez." : "Tu cuenta aún no está puesta en Hoy."}</p>;

// Tu cuenta de Mercadona, si entras con Google: se abre en el navegador y de ahí pasa a la app. Un paso cada vez.
export default function TraerCuenta({ paso }) {
  const [v, pon] = useState(null), si = useCuenta(), cerrar = () => ir("ajustes-mercadona"), a = (n) => () => ir("mercadona-" + n);
  useEffect(() => { pideVersion().then(pon); if (paso === "e") pon1(true); }, []);
  const abre = (que) => () => { cuando1("navegador").then((x) => x.si || di("No encuentro Brave ni Chrome en este móvil")); manda("navegador", { ir: que }); };
  if (!EN_APP) return <Hoja titulo="Tu cuenta de Mercadona" cerrar={cerrar}><p>Esto se hace desde la app de Android. Ábrela y entra en Ajustes, Tu cuenta de Mercadona.</p></Hoja>;
  if (v && v < TRAE) return <Hoja titulo="Tu cuenta de Mercadona" cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => ir("ajustes-app")}>Ir a Ajustes</button>}><p>Hay una versión nueva de la app que lo hace mucho más fácil. En Ajustes, La app en tu móvil, pulsa Actualizar y vuelve aquí.</p></Hoja>;
  if (si === "si" && !paso) return <Hoja titulo="Tu cuenta de Mercadona" cerrar={cerrar} pie={<button type="button" className="pri" onClick={() => ir("compra")}>Ir a la compra</button>}>
    <Puesta si="si" /><p>Ya puedes llenar el carrito desde Compra, Pedirla online. Hoy renueva la sesión sola para que no tengas que repetir los pasos.</p>
    <button type="button" className="enlace" onClick={conExtension() ? a("e") : a(2)}>Pasarla otra vez</button><br /><button type="button" className="enlace peligro" onClick={() => manda("olvida")}>Borrarla de Hoy</button></Hoja>;
  // Con la extensión del navegador no hay favorito: entrar y un toque.
  const puede = v >= EXTENSION;
  if (puede && (paso === "e" || !paso && conExtension())) return <Hoja titulo="Entra en Mercadona" cerrar={cerrar} pie={<button type="button" className="pri" onClick={abre("mercadona")}>Abrir Mercadona</button>}>
    <p>Se abre en tu navegador. Entra como siempre y toca el botón negro que sale abajo: <b>Pasar mi cuenta a Hoy</b>.</p>
    <button type="button" className="enlace" onClick={() => { pon1(false); ir("mercadona-1"); }}>No me sale el botón</button></Hoja>;
  if (puede && !paso && FICHA) return <Hoja titulo="Tu cuenta de Mercadona" cerrar={cerrar} pie={<button type="button" className="pri" onClick={abre("extension")}>Empezar</button>}>
    <p>Google no deja entrar desde dentro de una app. Por eso entras en tu navegador y una extensión pasa tu cuenta a Hoy. Se instala una sola vez.</p>
    <p className="flojo chico">Tu cuenta se queda solo en este móvil: no pasa por nuestro servidor ni por tus copias.</p>
    <button type="button" className="enlace" onClick={a(1)}>Hacerlo sin extensión</button></Hoja>;
  const n = +paso || (si === "caducada" ? 2 : 1), P = [
    ["Crea el favorito", "Abrir el navegador", "favorito", 2, "Ya lo tengo", <><p>Google no deja entrar desde dentro de una app. Así que entras en tu navegador y un favorito especial pasa tu cuenta a Hoy.</p><p>Se crea una sola vez. Te abro una página que te lo explica allí mismo y te dice si ha salido bien.</p></>],
    ["Entra en Mercadona", "Abrir Mercadona", "mercadona", 3, "Ya he entrado", <><p>En el navegador:</p><ol className="pasos2"><li>Toca los <b>tres puntos</b> y activa la vista de <b>ordenador</b>. Sin eso, Mercadona no te deja entrar.</li><li>Entra con <b>Google</b>, como siempre.</li></ol><p>Cuando veas la tienda con tu cuenta abierta, vuelve aquí.</p></>],
    ["Pasa tu cuenta", "Volver a Mercadona", "mercadona", 0, "", <><p>En la página de Mercadona:</p><ol className="pasos2"><li>Toca la barra de la dirección y escribe <b>pasar</b>, o <b>hoy</b> si así llamaste al favorito.</li><li>Elige el favorito, el que lleva la <b>estrella</b>. No le des a buscar.</li><li>Abajo sale un botón negro: <b>Pasar mi cuenta a Hoy</b>. Tócalo y di que sí.</li></ol><p>Hoy se abre y te dice si tu cuenta ha quedado puesta.</p></>],
  ][n - 1] || [];
  return <Hoja titulo={P[0]} cerrar={cerrar} pie={<>{P[3] > 0 && <button type="button" className="sec" onClick={a(P[3])}>{P[4]}</button>}<button type="button" className="pri" onClick={abre(P[2])}>{P[1]}</button></>}>
    <p className="flojo">Paso {n} de 3</p>{P[5]}
    {n > 1 && <button type="button" className="enlace" onClick={a(n - 1)}>Volver al paso {n - 1}</button>}
    {n === 1 && <p className="flojo chico">Tu cuenta se queda solo en este móvil: no pasa por nuestro servidor ni por tus copias.</p>}</Hoja>;
}
