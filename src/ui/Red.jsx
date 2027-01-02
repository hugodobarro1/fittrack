import { Component } from "react";
import { ir } from "./comun.jsx";
import { reabre } from "../piezas.js";

// Si algo revienta, la app no se queda en blanco: lo dice y deja seguir. Los datos ya están guardados aparte.
export default class Red extends Component {
  state = { e: null };
  static getDerivedStateFromError(e) { return { e }; }
  componentDidCatch(e) { console.error(e); }
  componentDidUpdate(a) { if (this.state.e && a.ruta !== this.props.ruta) this.setState({ e: null }); }
  render() {
    const { e } = this.state;
    if (!e) return this.props.children;
    if (this.props.calla) return null; // un adorno: si falla, desaparece y ya está
    // Una pantalla que no ha llegado: no hay nada roto, solo falta bajarla.
    if (e.falta) return <section className="roto" role="alert"><h1>Esta pantalla no ha llegado</h1><p>Esto necesita conexión la primera vez. Prueba en un momento.</p>
      <button type="button" className="pri" onClick={() => reabre()}>Probar otra vez</button></section>;
    return <section className="roto" role="alert"><h1>Esto ha fallado</h1><p>Tus datos están a salvo. Sigue, y si vuelve a pasar manda una captura de esta pantalla.</p>
      <button type="button" className="pri" onClick={() => { ir("hoy"); this.setState({ e: null }); }}>Seguir</button><button type="button" className="sec" onClick={() => { location.hash = "hoy"; location.reload(); }}>Abrir de nuevo</button>
      <small>Para quien la arregla: {String(e?.message || e).slice(0, 200)}{this.props.ruta ? ` (${this.props.ruta.split("-")[0]})` : ""}</small></section>;
  }
}
