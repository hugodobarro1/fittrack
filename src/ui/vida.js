// La vida de la pantalla: cada título sube desde su línea, cada renglón se escribe de izquierda a derecha y los iconos se dibujan.
// No toca el contenido ni deja estilos puestos: son animaciones que empiezan, acaban y se van.
const SALE = "cubic-bezier(.2,.8,.2,1)", quieto = () => !Element.prototype.animate || matchMedia("(prefers-reduced-motion:reduce)").matches;
const TITULO = "h1,h2,h3,.semana,.subs,.mes", RENGLON = "li,.apunta,.chips,.cuenta1,.tres>a,.dos>*,.ajuste,.fila,.menu button,p,label,.pri,.sec,.enlace,.plannuevo,.aviso", FUERA = ".escalera,.ahora,.nevera3,.estante,.charla,nav,.isla,.vivo,.cinta,.linea .ya,.semana7";

const titulo = (x, delay) => x.animate([{ transform: "translateY(.7em)", clipPath: "inset(0 -9px 100% -9px)", opacity: 0 }, { transform: "none", clipPath: "inset(-12px -9px -12px -9px)", opacity: 1 }], { duration: 340, delay, easing: SALE, fill: "backwards" });
const renglon = (x, delay) => x.animate([{ clipPath: "inset(-9px 100% -9px -9px)", transform: "translateX(-7px)" }, { clipPath: "inset(-9px -9px -9px -9px)", transform: "none" }], { duration: 280, delay, easing: "cubic-bezier(.45,.05,.2,1)", fill: "backwards" });

// Los largos se miden todos antes de empezar a mover nada: medir entre animación y animación obliga a recolocar la página cada vez.
const mide = (svg) => [...svg.querySelectorAll("path,line,polyline,circle,rect,ellipse")].map((p) => { try { return [p, p.getTotalLength()]; } catch { return [p, 0]; } });
export function dibuja(svg, { delay = 0, dura = 380, largos } = {}) {
  if (!svg || quieto()) return;
  (largos || mide(svg)).forEach(([p, L], i) => {
    if (L > 0) p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: dura, delay: delay + i * 20, easing: "ease-out", fill: "backwards" });
  });
}

// Da vida a lo que haya dentro de `caja`: lo que se ve, en orden; lo de más abajo, cuando se llega.
// En una hoja, que sube desde abajo, no se espera a verla: lo que va a caber se anima ya (`sube`).
export function vida(caja, espera = 30, sube = false, salvo = "") {
  if (!caja || quieto() || !window.IntersectionObserver) return () => {};
  const vistos = new Set(), todos = [...caja.querySelectorAll(TITULO + "," + RENGLON)].filter((x) => !x.closest(FUERA + salvo));
  // Si un renglón ya se anima, lo de dentro va con él
  const l = todos.filter((x) => !todos.some((y) => y !== x && y.contains(x)));
  let turno = espera, limpia;
  const mira = (es) => {
    const nuevos = es.filter((e) => e.isIntersecting && !vistos.has(e.target)).map((e) => [e.target, [...e.target.querySelectorAll("svg:not(.dibujo)")].map((s) => [s, mide(s)])]);
    for (const [x, svgs] of nuevos) {
      if (vistos.has(x)) continue;
      vistos.add(x); io.unobserve(x);
      (x.matches(TITULO) ? titulo : renglon)(x, turno);
      svgs.forEach(([s, largos]) => dibuja(s, { delay: turno + 80, largos }));
      turno = Math.min(turno + 14, 140);
    }
    clearTimeout(limpia); limpia = setTimeout(() => { turno = 0; }, 120);
  };
  const io = new IntersectionObserver(mira, { rootMargin: "0px 0px 48px" }), y0 = caja.getBoundingClientRect().top, pie = (x) => x.closest("footer");
  if (sube) mira([...l.filter(pie), ...l.filter((x) => !pie(x) && x.getBoundingClientRect().top - y0 < innerHeight)].map((target) => ({ target, isIntersecting: true })));
  l.forEach((x) => { if (!vistos.has(x)) io.observe(x); });
  return () => { clearTimeout(limpia); io.disconnect(); };
}

// Al tachar algo, una gota de tinta que se abre
export const gota = (x) => { if (!quieto()) x.animate([{ transform: "scale(.7)", opacity: 0.9, borderWidth: "3px" }, { transform: "scale(2)", opacity: 0, borderWidth: "0px" }], { duration: 520, easing: "ease-out", pseudoElement: "::after" }); };

// Una hoja que se cierra baja y se va, la cierre quien la cierre: se anima una copia, que ya no se puede tocar.
export function vete(velo) {
  if (!velo?.isConnected || quieto()) return;
  const x = velo.cloneNode(true), h = x.querySelector(".hoja"), y = velo.querySelector(".dentro")?.scrollTop || 0;
  x.inert = true; x.setAttribute("aria-hidden", "true"); x.classList.add("ida1");
  x.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  (document.querySelector(".movil") || document.body).append(x); if (y) x.querySelector(".dentro").scrollTop = y;
  x.animate([{ backgroundColor: getComputedStyle(velo).backgroundColor }, { backgroundColor: "#0000" }], { duration: 260, fill: "forwards" });
  h.animate([{ transform: "none" }, { transform: "translateY(102%)" }], { duration: 260, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" }).finished.finally(() => x.remove());
}

// Lo comprado salta de su fila a la cesta. Dos movimientos a la vez, uno a lo ancho y otro a lo alto, hacen el arco.
export function salta(de, a) {
  if (!de || !a || quieto()) return Promise.resolve();
  const p = de.getBoundingClientRect(), q = a.getBoundingClientRect(), fuera = document.createElement("div"), x = de.cloneNode(true), t = 520;
  Object.assign(fuera.style, { position: "fixed", left: p.left + "px", top: p.top + "px", zIndex: 14, pointerEvents: "none" });
  fuera.setAttribute("aria-hidden", "true"); fuera.append(x); document.body.append(fuera);
  const dx = q.left + q.width / 2 - p.left - p.width / 2, dy = q.top + q.height * 0.35 - p.top - p.height / 2, alto = Math.max(Math.min(0, dy) - 46, 44 - p.top); // nunca por encima de la pestaña de la música
  x.animate([{ transform: "none", easing: "cubic-bezier(.2,.7,.4,1)" }, { transform: `translateY(${alto}px) rotate(14deg) scale(.9)`, offset: 0.68, easing: "cubic-bezier(.6,0,.9,.6)" }, { transform: `translateY(${dy}px) rotate(24deg) scale(.55)` }], { duration: t, fill: "forwards" });
  return fuera.animate([{ transform: "none" }, { transform: `translateX(${dx}px)` }], { duration: t, easing: "cubic-bezier(.35,.1,.6,1)", fill: "forwards" }).finished.catch(() => {}).then(() => fuera.remove());
}

// El pulso de la mano: tres temblores casi iguales que los dibujos vivos van alternando. Con un reloj y no con una animación sin fin,
// que obligaría a recalcular la página sesenta veces por segundo para cambiar tres. Lo que se mueve sin fin y no está a la vista, se para.
const ALAVISTA = new Set(); let reloj = 0, temblor = 0;
const late = () => { temblor = (temblor + 1) % 3; ALAVISTA.forEach((s) => { const g = s.querySelector(".pulso"); if (g) g.style.filter = `url(#pulso${temblor})`; }); };
const anda = () => { clearInterval(reloj); reloj = ALAVISTA.size && !document.hidden ? setInterval(late, 280) : 0; };
const vista = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((es) => {
  for (const { target: s, isIntersecting: si } of es) { if (!s.isConnected) vista.unobserve(s); s.classList.toggle("lejos", !si); ALAVISTA[si && s.querySelector(".pulso") ? "add" : "delete"](s); }
  anda();
});
// El vapor sube y se desvanece solo (trazo.css); la línea que se escribe al principio de cada bocanada se pone aquí, y solo mientras dura
const humea = (p, van) => { const a = p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1330, easing: "ease-in-out" }); a.currentTime = van; };
const nace = ({ animationName: n, target: x }) => {
  const s = n === "pulso" || n === "onda" ? x.ownerSVGElement : n === "va" ? x.parentElement : null;
  if (s) vista?.observe(s);
  if (n === "vaho1") humea(x, x.getAnimations().find((a) => a.animationName === n)?.effect.getComputedTiming().progress * 3800 || 0);
};
if (typeof document !== "undefined" && document.body) {
  const s = document.createElement("div"); s.hidden = false; s.className = "oculto"; s.setAttribute("aria-hidden", "true");
  s.innerHTML = `<svg width="0" height="0">${[2, 9, 17].map((k, i) => `<filter id="pulso${i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="${k}"/><feDisplacementMap in="SourceGraphic" scale="1.5" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("")}</svg>`;
  document.body.append(s);
  document.addEventListener("animationstart", nace); document.addEventListener("animationiteration", nace); document.addEventListener("visibilitychange", anda);
}
