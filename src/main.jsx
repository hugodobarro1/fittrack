import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/outfit";
import "@fontsource-variable/figtree";
import "./estilos.css";
import App from "./App.jsx";
import { DEMO, siembra } from "./lib/store.js";
import { arranca } from "./lib/sync.js";

async function inicio() {
  if (DEMO) { const { demo } = await import("./data/demo.js"); demo(siembra); }
  arranca();
  createRoot(document.getElementById("root")).render(<App />);
  if (!DEMO && import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
}
inicio();
