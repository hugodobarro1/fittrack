// Mete en el carrito de Carrefour la lista que manda Hoy, con la sesión que tú has abierto. Abre cada producto y pulsa su botón de añadir, como harías tú.
// No lee contraseñas, no manda nada fuera de la tienda y nunca paga. Si Carrefour pide comprobar que eres una persona, se para y te lo deja a ti.
(() => {
  "use strict";
  if (window.top !== window) return;
  const K = "hoy:lista", u = new URL(location.href), pasa = u.searchParams.get("hoy"), espera = (ms) => new Promise((f) => setTimeout(f, ms));
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } }, guarda = (x) => localStorage.setItem(K, JSON.stringify(x));
  if (pasa) {
    const l = pasa.split("_").map((x) => x.split("*")).filter(([p, n]) => /^[a-z0-9-]{1,160}\/R-[A-Za-z0-9-]{1,40}$/.test(p) && +n > 0 && +n <= 50).slice(0, 100).map(([p, n]) => [p, +n]);
    if (l.length) guarda({ l, i: 0, no: [], t: Date.now() });
    u.searchParams.delete("hoy");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }
  let caja, para = false;
  const di = (titulo, texto, botones = []) => {
    if (!caja || !caja.isConnected) {
      caja = document.createElement("div");
      caja.setAttribute("role", "status");
      caja.style.cssText = "position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;max-width:460px;margin:auto;background:#fff;color:#0b0b0b;border:1.5px solid #0b0b0b;border-radius:22px;padding:18px 20px;font:16px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px #0003";
      document.body.append(caja);
    }
    caja.textContent = "";
    const b = document.createElement("b"), p = document.createElement("p");
    b.textContent = titulo; b.style.fontSize = "18px"; p.textContent = texto; p.style.margin = "6px 0 0";
    caja.append(b, p);
    for (const [n, f] of botones) {
      const x = document.createElement("button");
      x.type = "button"; x.textContent = n; x.onclick = f;
      x.style.cssText = "margin:14px 10px 0 0;min-height:46px;padding:8px 20px;border-radius:99px;border:1px solid #0b0b0b;background:#fff;color:#0b0b0b;font:inherit;cursor:pointer";
      caja.append(x);
    }
  };
  const cierra = ["Cerrar", () => { localStorage.removeItem(K); caja.remove(); }];
  const api = async (r) => {
    const x = await fetch(r, { credentials: "include", headers: { accept: "application/json" } }), t = await x.text();
    let j = null; try { j = JSON.parse(t); } catch { /* una página, no datos */ }
    return { s: x.status, j };
  };
  // dentro: hay cuenta · fuera: hay que entrar · nada: Carrefour no contesta con datos
  const sesion = async () => { const { s, j } = await api("/cloud-api/header/v1?cart_info=true"); return s === 200 && j && j.user ? (j.user.email ? "dentro" : "fuera") : s === 401 ? "fuera" : "nada"; };
  const carrito = async () => {
    const { s, j } = await api("/cloud-api/checkout-papi/v1/cart?reprice=true"), m = {};
    if (s === 404 && j && j.type === "no_cart") return m;
    if (s !== 200 || !j) throw new Error("carrito");
    for (const g of (j.food && j.food.items) || []) for (const p of g.products || []) m[p.product_id] = (m[p.product_id] || 0) + (+p.units || 0);
    return m;
  };
  const visible = (x) => x && !x.disabled && x.getClientRects().length > 0;
  const boton = () => [...document.querySelectorAll("button.add-to-cart-button__full-button")].find(visible);
  const mas = () => [...document.querySelectorAll(".add-to-cart-button__more-unit-button")].find(visible);
  const idDe = (p) => p.split("/R-")[1];

  async function producto(e) {
    const [ruta, n] = e.l[e.i], id = idDe(ruta), sigue = (bien) => { const x = lee(); if (!x) return; if (!bien) x.no.push(ruta); x.i++; guarda(x); return va(); };
    di(`Metiendo tu compra, ${e.i + 1} de ${e.l.length}`, "Tarda unos segundos por producto. No cierres esta pantalla.", [["Parar", () => { para = true; localStorage.removeItem(K); di("Parado", "Lo que ya ha entrado se queda en tu carrito.", [cierra]); }]]);
    if (!location.pathname.includes("/R-" + id + "/")) {
      if (e.voy === e.i) return sigue(false); // ya lo intentó y la tienda lo llevó a otra página: no lo venden aquí
      guarda({ ...e, voy: e.i });
      return location.assign(`/supermercado/${ruta}/p`);
    }
    let c = await carrito(), hay = c[id] || 0;
    const otros = (x) => Object.entries(x).reduce((a, [k, v]) => a + (k === id ? 0 : v), 0), antes = otros(c);
    for (let f = 0; hay < n && !para;) {
      let b = null;
      for (let i = 0; i < 24 && !(b = (hay && mas()) || boton() || mas()); i++) await espera(500);
      if (!b) break;
      b.click();
      let ahora = hay;
      for (let i = 0; i < 6 && ahora <= hay; i++) { await espera(900); c = await carrito(); ahora = c[id] || 0; }
      if (otros(c) > antes) { guarda({ ...lee(), ojo: 1 }); break; } // se ha metido otra cosa: no se insiste, y se avisa
      if (ahora <= hay && ++f >= 2) break;
      hay = Math.max(hay, ahora);
    }
    if (!para) return sigue(hay >= n);
  }
  async function va() {
    const e = lee();
    if (!e || para) return;
    if (Date.now() - e.t > 36e5) return localStorage.removeItem(K);
    try {
      const s = await sesion();
      if (s === "nada") throw new Error("sesion");
      if (s === "fuera") { di("Entra en tu cuenta de Carrefour", "Está arriba, en el icono de la persona. En cuanto entres, meto tu lista en el carrito.", [cierra]); return setTimeout(va, 4000); }
      if (e.i < e.l.length) return await producto(e);
      localStorage.removeItem(K);
      const no = e.no.length;
      di(no ? `${e.l.length - no} de ${e.l.length} productos en tu carrito` : "Tu carrito está listo", `${no ? (no > 1 ? `${no} no han entrado del todo: puede que no queden o que tu tienda no los tenga. ` : "Uno no ha entrado del todo: puede que no quede o que tu tienda no lo tenga. ") : ""}${e.ojo ? "Ojo: puede haberse colado algo que no era. " : ""}Ábrelo arriba, revísalo, elige la hora y paga tú.`, [["Cerrar", () => caja.remove()]]);
    } catch {
      di("Carrefour me ha parado", "Si te pide comprobar que eres una persona, hazlo y pulsa Seguir. No se ha pagado nada.", [["Seguir", () => location.reload()], cierra]);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(va, 800)); else va();
})();
