import { useEffect, useState } from "react";

// Una pieza que se baja al abrirla, para que la app no pese más por ella. Sin conexión la primera vez, lo dice y al volver a abrir lo intenta de nuevo.
export default function Aparte({ trae, falla, ...p }) {
  const [C, pon] = useState(null), [mal, ponM] = useState(false);
  useEffect(() => { let va = true; trae().then((m) => va && pon(() => m.default), () => va && ponM(true)); return () => { va = false; }; }, []);
  // Con red y aun así no llega: se ha publicado otra versión con la app abierta y esta pieza ya no existe. Solo se arregla abriéndola de nuevo.
  const t = navigator.onLine ? <div role="status"><p className="flojo">No se ha podido abrir. Seguramente hay una versión nueva.</p><button type="button" className="sec" onClick={() => location.reload()}>Abrir la app de nuevo</button></div> : <p className="flojo" role="status">Esto necesita conexión la primera vez. Prueba en un momento.</p>;
  return C ? <C {...p} /> : mal ? (falla ? falla(t) : t) : null;
}
