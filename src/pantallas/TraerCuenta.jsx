import { useEffect, useState } from "react";
import { di, Hoja, ir } from "../ui/comun.jsx";
import { cuando1, EN_APP, manda, pideVersion, TRAE } from "../lib/nativa.js";
import { MARCADOR } from "../lib/traer.js";

// Tu cuenta de Mercadona, si entras con Google: se abre en el navegador y de ahí pasa a la app.
export default function TraerCuenta() {
  const [v, pon] = useState(null), cerrar = () => ir("ajustes");
  useEffect(() => { pideVersion().then(pon); }, []);
  const copia = () => { cuando1("copiado").then(() => di("Copiado")); manda("copia", { t: MARCADOR }); };
  const abre = () => { cuando1("navegador").then((x) => x.si || di("No encuentro Brave ni Chrome en este móvil")); manda("navegador"); };
  const vieja = EN_APP && v && v < TRAE;
  return <Hoja titulo="Entrar con Google en Mercadona" cerrar={cerrar}>
    {!EN_APP ? <p>Esto se hace desde la app de Android. Ábrela y entra en Ajustes, Tu cuenta de Mercadona.</p> : vieja ? <p className="ojo">Primero actualiza la app: está en Ajustes, La app en tu móvil.</p> : <>
      <p>Google no deja entrar desde dentro de una app. Entras en tu navegador y pasas la cuenta a Hoy.</p>
      <ol className="pasos2">
        <li>Copia el marcador que hace el paso.<button type="button" className="sec" onClick={copia}>Copiar el marcador</button></li>
        <li>Abre Mercadona en tu navegador. En el menú de los tres puntos, activa la versión de ordenador y entra con Google.<button type="button" className="sec" onClick={abre}>Abrir Mercadona</button></li>
        <li>En ese mismo menú, toca la estrella para guardar la página. Edita ese marcador: de nombre pon <b>hoy</b>, y en la dirección borra lo que haya y pega lo copiado.</li>
        <li>Con Mercadona abierta, escribe <b>hoy</b> en la barra de arriba y toca el marcador. Sale un botón: «Pasar mi cuenta a Hoy».</li>
      </ol>
      <p className="flojo">Si algún día caduca, repite solo los pasos 2 y 4.</p>
      <p className="flojo">Esa sesión es como una llave de tu cuenta. Se queda en este móvil: no pasa por nuestro servidor ni por tus copias.</p>
      <button type="button" className="enlace peligro" onClick={() => manda("olvida")}>Borrar mi cuenta de Mercadona de Hoy</button></>}</Hoja>;
}
