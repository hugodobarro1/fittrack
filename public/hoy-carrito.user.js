// ==UserScript==
// @name         Hoy, llena el carrito
// @namespace    https://fittrack-puce-two.vercel.app/
// @version      1.5.1
// @description  Mete en tu carrito de Mercadona la lista que le manda la app Hoy. Nunca paga ni hace el pedido.
// @match        https://tienda.mercadona.es/*
// @run-at       document-start
// @noframes
// @grant        none
// @updateURL    https://fittrack-puce-two.vercel.app/hoy-carrito.user.js
// @downloadURL  https://fittrack-puce-two.vercel.app/hoy-carrito.user.js
// ==/UserScript==
// Trabaja dentro de la web de la tienda, con la sesión que tú ya has abierto. No lee contraseñas, no manda nada fuera de la tienda y solo suma al carrito.
(() => {
  "use strict";
  // En localStorage: Mercadona vacía sessionStorage al arrancar y la lista se perdía por el camino. Caduca en una hora.
  const K = "hoy:lista", u = new URL(location.href), pasa = u.searchParams.get("hoy");
  const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  if (pasa) {
    const l = pasa.split("_").map((x) => x.split("*")).filter(([id, n]) => /^[\d.]{1,12}$/.test(id) && +n > 0 && +n <= 50).slice(0, 100).map(([id, n]) => [id, +n]);
    if (l.length) { localStorage.setItem(K, JSON.stringify({ l, t: Date.now() })); localStorage.removeItem("hoy:hecho"); } // el resultado de la anterior taparía esta
    u.searchParams.delete("hoy");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }

  let caja, cerrada = false, entrando = 0; // entrando: 1, falta abrir su ventana; 2 o más, abierta (y vueltas sin verla)
  const quita = () => { caja?.remove(); caja = null; };
  const pideCuenta = () => {
    const b = [...document.querySelectorAll("button")].filter((x) => x.textContent.trim() === "Identifícate" && !x.matches("[data-testid=dropdown-button]")).pop();
    if (b) return b.click();
    document.querySelector("[data-testid=dropdown-button]")?.click();
    setTimeout(() => document.querySelector('a[href*="authenticate-user"]')?.click(), 400);
  };
  // Pegado a lo que se ve, no a la página: las webs de las tiendas pueden ser más anchas que la pantalla.
  const coloca = () => {
    const v = window.visualViewport, a = Math.min(screen.width, innerWidth) || innerWidth;
    if (!caja || !v) return;
    const k = window.hoyEnApp ? v.width / a : 1, w = Math.min((window.hoyEnApp ? a : v.width) - 24, 460);
    Object.assign(caja.style, { width: w + "px", transform: `translate(${v.offsetLeft + (v.width - w * k) / 2}px, ${v.offsetTop + v.height - 12 * k}px) scale(${k}) translateY(-100%)` });
  };
  for (const e of ["resize", "scroll"]) window.visualViewport?.addEventListener(e, coloca);
  const di = (titulo, texto, botones = []) => {
    if (!caja) {
      caja = document.createElement("div");
      caja.setAttribute("role", "status");
      caja.style.cssText = "position:fixed;z-index:2147483647;left:0;top:0;box-sizing:border-box;transform-origin:0 0;background:#fff;color:#0b0b0b;border:1.5px solid #0b0b0b;border-radius:22px;padding:18px 20px;font:16px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px #0003";
      document.body.append(caja);
    }
    caja.textContent = "";
    const b = document.createElement("b"), p = document.createElement("p");
    b.textContent = titulo; b.style.fontSize = "18px"; p.textContent = texto; p.style.margin = "6px 0 0";
    const f = document.createElement("small");
    f.textContent = "Hoy · tu lista de la compra"; f.style.cssText = "display:block;font-size:13px;color:#5c5c5c;margin:0 0 4px";
    caja.append(f, b, p);
    for (const [n, f] of [...botones, ["Cerrar", () => { cerrada = true; if (yendo) localStorage.removeItem(K); quita(); }]]) {
      const x = document.createElement("button");
      x.type = "button"; x.textContent = n; x.onclick = f;
      x.style.cssText = "margin:14px 10px 0 0;min-height:46px;padding:8px 20px;border-radius:99px;border:1px solid #0b0b0b;background:#fff;color:#0b0b0b;font:inherit;cursor:pointer";
      if (n === "Entrar en mi cuenta") x.style.background = "#0b0b0b", x.style.color = "#fff";
      caja.append(x);
    }
    coloca();
  };
  const usuario = () => {
    try {
      const o = JSON.parse(localStorage.getItem("MO-user")), t = o && o.token;
      if (!t) return null;
      const c = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      const id = o.uuid || c.customer_uuid;
      return id && (!c.exp || c.exp * 1000 > Date.now()) ? { t, id } : null;
    } catch { return null; }
  };
  const llama = async (us, metodo, cuerpo) => {
    const r = await fetch(`/api/customers/${us.id}/cart/`, { method: metodo, headers: { authorization: "Bearer " + us.t, accept: "application/json", ...(cuerpo ? { "content-type": "application/json" } : {}) }, body: cuerpo && JSON.stringify(cuerpo) });
    if (!r.ok) throw Object.assign(new Error("carrito"), { s: r.status });
    return r.json();
  };
  const linea = (x) => ({ ...(x.id ? { id: x.id } : {}), product_id: String(x.product_id || x.product.id), quantity: x.quantity, sources: x.sources || [], ...(x.version ? { version: x.version } : {}) });
  // Suma lo que falte hasta la cantidad pedida: tocar dos veces no duplica, y lo que ya tenías se queda.
  const junta = (hay, l) => {
    const out = hay.map(linea), por = new Map(out.map((x) => [x.product_id, x]));
    for (const [id, n] of l) { const x = por.get(id); if (x) x.quantity = Math.max(+x.quantity, n); else { const y = { product_id: id, quantity: n, sources: [] }; out.push(y); por.set(id, y); } }
    return out;
  };
  const faltan = (c, l) => l.filter(([id, n]) => !(c.lines || []).some((x) => String(x.product.id) === id && +x.quantity >= n - 1e-6));
  const manda = async (us, l) => {
    for (let i = 0; ; i++) {
      const c = await llama(us, "GET");
      try { await llama(us, "PUT", { id: c.id, version: c.version, lines: junta(c.lines || [], l) }); return; } catch (e) { if (i || ![409, 412].includes(e.s)) throw e; }
    }
  };
  let yendo = false;
  const llena = async (us) => {
    const { l } = lee(K) || {};
    if (!l) return quita();
    di("Metiendo tu compra", `${l.length} productos…`);
    const mal = [];
    try {
      try { await manda(us, l); } catch (e) {
        if (e.s !== 400 && e.s !== 404 && e.s !== 422) throw e;
        // Alguno ya no se vende: de uno en uno, para que entren todos los demás.
        for (const x of l) { try { await manda(us, [x]); } catch (f) { if (![400, 404, 422].includes(f.s)) throw f; mal.push(x[0]); } }
      }
      const c = await llama(us, "GET"), no = faltan(c, l).length;
      localStorage.removeItem(K);
      localStorage.setItem("hoy:hecho", JSON.stringify({ ok: l.length - no, no, total: c.summary && c.summary.total }));
      location.replace("/");
    } catch (e) {
      di("No he podido llenar el carrito", e.s === 401 ? "Tu sesión ha caducado. Entra otra vez y pulsa «Probar otra vez»." : e.s ? "Mercadona no me ha dejado. No se ha pagado nada." : "Parece que no hay conexión.", [["Probar otra vez", () => llena(usuario() || us)]]);
    }
  };
  // En la app no se puede entrar con Google (no lo deja dentro de otras apps): se quita su botón y se dice por dónde se va.
  if (window.hoyEnApp) document.addEventListener("DOMContentLoaded", () => {
    const e = document.createElement("style");
    e.textContent = `.google-sign-in-button{display:none!important}.auth-method-selector__methods::before{content:"¿Entras con Google? Cierra esta ventana y pulsa «Entro con Google»: no lo permite dentro de una app, pero hay otra forma.";display:block;margin:0 0 16px;padding:14px 16px;border-radius:12px;background:#fff3cf;color:#0b0b0b;font:600 20px/1.35 system-ui,sans-serif}`;
    document.head.append(e);
  });
  // Cuenta recién traída del navegador: se comprueba de verdad antes de decir que está. Si la web la renueva, se espera.
  const comprueba = async (n = 0) => {
    const us = usuario(), volver = ["Volver a Hoy", () => { location.href = "hoy://guia"; }];
    let bien = false;
    try { bien = !!us && !!(await llama(us, "GET")); } catch { /* se prueba otra vez */ }
    if (!bien && n < 7) { di("Comprobando tu cuenta", "Un momento…"); return setTimeout(comprueba, 1500, n + 1); }
    localStorage.removeItem("hoy:nueva");
    if (bien && lee(K)) return mira();
    if (bien) di("Tu cuenta ya está puesta en Hoy", "Ya puedes llenar el carrito: en Hoy, entra en Compra, Pedirla online.", [volver]);
    else di("Esta cuenta no ha funcionado", "Entra otra vez en Mercadona en tu navegador y vuelve a tocar el favorito.", [volver]);
  };
  const mira = () => {
    if (lee("hoy:nueva")) return comprueba();
    const h = lee("hoy:hecho");
    if (h) { localStorage.removeItem("hoy:hecho"); di(h.no ? `${h.ok} productos en tu carrito` : "Tu carrito está listo", `${h.no ? (h.no > 1 ? `${h.no} no han entrado: puede que se hayan agotado. ` : "Uno no ha entrado: puede que se haya agotado. ") : ""}${h.total ? `El carrito suma ${String(h.total).replace(".", ",")} € sin el envío. ` : ""}Revísalo, elige la hora y paga tú.${window.hoyEnApp ? " Aquí mismo o en la app de Mercadona, con la misma cuenta." : ""}`, window.hoyEnApp ? [["Abrir la app de Mercadona", () => { location.href = "mercadona://tienda.mercadona.es/home"; }]] : []); return; }
    const p = lee(K);
    if (!p) return;
    if (Date.now() - p.t > 36e5) return localStorage.removeItem(K);
    const us = usuario();
    if (us) { if (!yendo) { yendo = true; llena(us); } return; }
    // Mientras entras, el recuadro se quita de en medio. Si cierras su ventana sin entrar, vuelve.
    const ventana = document.querySelector("[role=dialog]"), cp = document.querySelector("input[name=postalCode]");
    if (!entrando && ventana && !cp) { entrando = 2; quita(); } // al abrirla, la web puede recargarse y olvidar que estabas entrando
    if (entrando === 1 && !cp) { entrando = 2; pideCuenta(); } else if (entrando > 1) entrando = ventana ? 2 : entrando < 7 ? entrando + 1 : 0;
    if (!entrando && !cerrada && !caja) di("Falta entrar en tu cuenta", `Entra en Mercadona y meto tu lista en el carrito.${window.hoyEnApp ? "" : ""}`, [["Entrar en mi cuenta", () => { quita(); entrando = 1; }], ...(window.hoyEnApp ? [["Entro con Google", () => { location.href = "hoy://guia"; }]] : [])]);
    setTimeout(mira, 1200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(mira, 400)); else mira();
})();
// hoy:ayudante
