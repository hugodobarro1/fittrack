// Traer a Hoy la sesión de Mercadona abierta en un navegador de verdad: Google no deja entrar desde dentro de una app.
// Este código se guarda como favorito y trabaja solo en tu móvil: la sesión va del navegador a la app (Cuenta.java), nunca a un servidor.
// Se crea y se prueba en favorito.html; ahí solo dice si está bien hecho.
const codigo = () => {
  const d = document, v = d.getElementById("hoy-pasa"), c = d.createElement("div"), k = Math.max(1, innerWidth / 412), prueba = location.pathname === "/favorito.html", tienda = location.host === "tienda.mercadona.es";
  let o = null;
  try { o = tienda && JSON.parse(localStorage.getItem("MO-user")); } catch { /* sin sesión */ }
  const si = o && o.token && o.uuid, app = "#Intent;scheme=hoy;package=app.hoy.movil;";
  if (v) v.remove();
  c.id = "hoy-pasa";
  c.style.cssText = `position:fixed;z-index:2147483647;left:0;right:0;bottom:0;background:#fff;color:#0b0b0b;border-top:2px solid #0b0b0b;padding:${20 * k}px;font:${17 * k}px/1.4 system-ui,sans-serif`;
  const p = d.createElement("p"), a = d.createElement("a");
  p.style.cssText = `font:inherit;color:inherit;margin:0 0 ${14 * k}px`;
  p.textContent = prueba ? "¡Bien! El favorito funciona. Ya no tienes que volver a crearlo." : si ? "Ya has entrado en Mercadona. Tu cuenta pasa a la app Hoy de este móvil, y a ningún sitio más."
    : tienda ? `Todavía no has entrado en tu cuenta. ${innerWidth < 700 ? "En los tres puntos del navegador, activa la vista de ordenador. Después entra" : "Entra"} con Google en «Identifícate» y vuelve a tocar este favorito.` : "Este favorito se usa en la web de Mercadona, con tu cuenta abierta.";
  a.textContent = prueba ? "Seguir en Hoy" : si ? "Pasar mi cuenta a Hoy" : "Entendido";
  a.style.cssText = `display:block;text-align:center;background:#0b0b0b;color:#fff;border-radius:99px;padding:${14 * k}px;text-decoration:none;font:600 ${17 * k}px/1.4 system-ui,sans-serif`;
  a.href = prueba ? `intent://entra?ir=mercadona-2${app}end` : si ? `intent://cuenta${app}S.u=${encodeURIComponent(o.uuid)};S.t=${encodeURIComponent(o.token)};S.r=${encodeURIComponent(o.refreshToken || "")};end` : "#";
  a.onclick = (e) => { if (!prueba && !si) e.preventDefault(); setTimeout(() => c.remove(), 600); };
  c.append(p, a);
  d.body.append(c);
};
export const MARCADOR = "javascript:" + encodeURIComponent(`(${codigo})()`);
