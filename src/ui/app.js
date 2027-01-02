// Lo que la app de Android sabe hacer desde la versión n. En el navegador, siempre.
import { useEffect, useState } from "react";
import { EN_APP, pideVersion } from "../lib/nativa.js";

export function useDesde(n) {
  const [si, pon] = useState(!EN_APP);
  useEffect(() => { if (EN_APP) pideVersion().then((v) => pon(v >= n)); }, []);
  return si;
}
