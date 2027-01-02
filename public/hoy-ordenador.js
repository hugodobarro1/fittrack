// La web de ordenador, encajada en la pantalla del móvil. 800 es lo mínimo con lo que no se corta.
(() => {
  const pon = () => { const m = document.querySelector("meta[name=viewport]"); if (m && m.content !== "width=800") m.content = "width=800"; };
  new MutationObserver(pon).observe(document, { childList: true, subtree: true });
})();
// hoy:ayudante
