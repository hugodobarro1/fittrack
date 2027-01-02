import "./lib/nativa.js";
import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/host-grotesk";
import "./estilos.css";
import "./trazo.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "./pelea.css";
import "./vida.css";
import App from "./App.jsx";
import Red from "./ui/Red.jsx";
import "./musica.css";
import "./super.css";
import Musica from "./ui/Musica.jsx";
import { DEMO, siembra } from "./lib/store.js";
import { repasa } from "./lib/notifica.js";
import { arranca } from "./lib/sync.js";

async function inicio() {
  if (DEMO) { const { demo } = await import("./data/demo.js"); demo(siembra); }
  arranca();
  createRoot(document.getElementById("root")).render(<><Red><App /></Red><Musica /></>);
  if (!DEMO && import.meta.env.PROD && "serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js").then(repasa, () => {}); navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.ir) location.hash = e.data.ir; }); }
}
inicio();
