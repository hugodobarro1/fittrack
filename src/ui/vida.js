// La vida de la pantalla: cada título sube desde su línea, cada renglón se escribe de izquierda a derecha y los iconos se dibujan.
// No toca el contenido ni deja estilos puestos: son animaciones que empiezan, acaban y se van.
const SALE = "cubic-bezier(.2,.8,.2,1)", quieto = () => !Element.prototype.animate || matchMedia("(prefers-reduced-motion:reduce)").matches;
const TITULO = "h1,h2,h3,.semana,.subs,.mes", RENGLON = "li,.apunta,.chips,.cuenta1,.tres>a,.dos>*,.ajuste,.fila,.menu button,p,label,.pri,.sec,.enlace,.plannuevo,.aviso", FUERA = ".escalera,.ahora,.nevera3,.estante,.charla,nav,.isla,.vivo,.cinta,.linea .ya,.semana7";

const titulo = (x, delay) => x.animate([{ transform: "translateY(.7em)", clipPath: "inset(0 -9px 100% -9px)", opacity: 0 }, { transform: "none", clipPath: "inset(-12px -9px -12px -9px)", opacity: 1 }], { duration: 620, delay, easing: SALE, fill: "backwards" });
const renglon = (x, delay) => x.animate([{ clipPath: "inset(-9px 100% -9px -9px)", transform: "translateX(-7px)" }, { clipPath: "inset(-9px -9px -9px -9px)", transform: "none" }], { duration: 560, delay, easing: "cubic-bezier(.45,.05,.2,1)", fill: "backwards" });

export function dibuja(svg, { delay = 0, dura = 620 } = {}) {
  if (!svg || quieto()) return;
  svg.querySelectorAll("path,line,polyline,circle,rect,ellipse").forEach((p, i) => {
    let L = 0; try { L = p.getTotalLength(); } catch { return; }
    if (L > 0) p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: dura, delay: delay + i * 45, easing: "ease-out", fill: "backwards" });
  });
}

// Da vida a lo que haya dentro de `caja`: lo que se ve, en orden; lo de más abajo, cuando se llega.
export function vida(caja, espera = 60) {
  if (!caja || quieto() || !window.IntersectionObserver) return () => {};
  const vistos = new Set(), todos = [...caja.querySelectorAll(TITULO + "," + RENGLON)].filter((x) => !x.closest(FUERA));
  // Si un renglón ya se anima, lo de dentro va con él
  const l = todos.filter((x) => !todos.some((y) => y !== x && y.contains(x)));
  let turno = espera, limpia;
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const x = e.target;
      if (!e.isIntersecting || vistos.has(x)) continue;
      vistos.add(x); io.unobserve(x);
      (x.matches(TITULO) ? titulo : renglon)(x, turno);
      x.querySelectorAll("svg:not(.dibujo)").forEach((s) => dibuja(s, { delay: turno + 120 }));
      turno = Math.min(turno + 42, 640);
    }
    clearTimeout(limpia); limpia = setTimeout(() => { turno = 0; }, 120);
  });
  l.forEach((x) => io.observe(x));
  return () => { clearTimeout(limpia); io.disconnect(); };
}

// Al tachar algo, una gota de tinta que se abre
export const gota = (x) => { if (!quieto()) x.animate([{ transform: "scale(.7)", opacity: 0.9, borderWidth: "3px" }, { transform: "scale(2)", opacity: 0, borderWidth: "0px" }], { duration: 520, easing: "ease-out", pseudoElement: "::after" }); };
