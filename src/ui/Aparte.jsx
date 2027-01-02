import { useEffect, useState } from "react";

// Una pieza que se baja al abrirla, para que la app no pese más por ella. Sin conexión la primera vez, lo dice y al volver a abrir lo intenta de nuevo.
export default function Aparte({ trae, falla, ...p }) {
  const [C, pon] = useState(null), [mal, ponM] = useState(false);
  useEffect(() => { let va = true; trae().then((m) => va && pon(() => m.default), () => va && ponM(true)); return () => { va = false; }; }, []);
  const t = <p className="flojo" role="status">Esto necesita conexión la primera vez. Prueba en un momento.</p>;
  return C ? <C {...p} /> : mal ? (falla ? falla(t) : t) : null;
}
