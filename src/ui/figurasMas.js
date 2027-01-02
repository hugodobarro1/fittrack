// Solo direcciones: cada dibujo se baja al enseñarlo. En la demo de un solo fichero no van, que pesarían todos.
export default import.meta.env.VITE_DEMO === "1" ? {} : import.meta.glob("../figuras/mas/*.svg", { eager: true, query: "?url", import: "default" });
