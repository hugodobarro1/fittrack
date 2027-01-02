// Mercadona no deja entrar en su web desde un móvil, pero sí con la vista de ordenador. Es lo mismo que activarla en el menú del navegador.
// Solo mientras Hoy está esperando tu cuenta: el resto del tiempo la web va como siempre.
(() => {
  let t = 0;
  try { t = JSON.parse(localStorage.getItem("hoy:traer")).t; } catch { /* no se ha pedido */ }
  if (!/[?&]hoy-traer=[a-f0-9]{32}(&|$)/.test(location.search) && !(Date.now() - t < 27e5)) return;
  const ua = navigator.userAgent.replace(/\([^)]*Android[^)]*\)/, "(X11; Linux x86_64)").replace(" Mobile", "");
  Object.defineProperty(Navigator.prototype, "userAgent", { configurable: true, get: () => ua });
  const pon = () => { const m = document.querySelector("meta[name=viewport]"); if (m && m.content !== "width=800") m.content = "width=800"; };
  new MutationObserver(pon).observe(document, { childList: true, subtree: true });
})();
