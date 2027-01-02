import "./lib/nativa.js";
import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/host-grotesk";
import "./estilos.css";
import "./trazo.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "./pelea.css";
import "./vida.css";
// El orden de las hojas manda: van todas aquí, aunque su pantalla llegue después.
import "./comida.css";
import "./semana.css";
import "./unir.css";
import "./biblioteca.css";
import "./entreno.css";
import "./progreso.css";
import "./guerrero/guerrero.css";
import App from "./App.jsx";
import Red from "./ui/Red.jsx";
import "./musica.css";
import "./super.css";
import Musica from "./ui/Musica.jsx";
import { DEMO, siembra } from "./lib/store.js";
import { repasa } from "./lib/notifica.js";
import { arranca } from "./lib/sync.js";
import { lee, lista, menu } from "./piezas.js";

// Chrome avisa una vez, al cargar, de que la app se puede instalar: se guarda hasta que llegue Empezar.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.instala = e; });

async function inicio() {
  const va = lista(lee()); // si se entra directo a otra pantalla
  if (navigator.serviceWorker?.controller) menu();
  if (DEMO) { const { demo } = await import("./data/demo.js"); demo(siembra); }
  arranca();
  await va;
  createRoot(document.getElementById("root")).render(<><Red><App /></Red><Musica /></>);
  if (!DEMO && import.meta.env.PROD && "serviceWorker" in navigator) {
    // La primera vez, lo que bajó antes de que existiera sw.js se le apunta para que también esté sin conexión.
    const S = navigator.serviceWorker; if (!S.controller) S.addEventListener("controllerchange", () => setTimeout(() => S.controller?.postMessage({ guarda: performance.getEntriesByType("resource").map((x) => new URL(x.name).pathname).filter((u) => u.startsWith("/assets/")) }), 3000), { once: true });
    S.register("/sw.js").then(repasa, () => {}); S.addEventListener("message", (e) => { if (e.data?.ir) location.hash = e.data.ir; });
  }
}
inicio();
