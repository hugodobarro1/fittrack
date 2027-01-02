// Hoy abre Mercadona con un código de un solo uso. Cuando ya has entrado, sale un botón que devuelve tu sesión a la app con ese código.
// Sin código no hace nada. No usa la red: el único camino de salida es el botón, hacia la app de este móvil.
(() => {
  const K = "hoy:traer", DURA = 27e5; // 45 minutos, lo mismo que espera la app
  const u = new URL(location.href), c = u.searchParams.get("hoy-traer");
  const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  if (c !== null) {
    if (/^[a-f0-9]{32}$/.test(c)) localStorage.setItem(K, JSON.stringify({ c, t: Date.now() }));
    u.searchParams.delete("hoy-traer");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }
  let caja = null;
  const quita = () => { caja?.remove(); caja = null; };
  const ensena = (o, p) => {
    const k = Math.max(1, innerWidth / 412), e = (n, t, s) => { const x = document.createElement(n); x.textContent = t; x.style.cssText = s; return x; };
    caja = e("div", "", `position:fixed;z-index:2147483647;left:0;right:0;bottom:0;box-sizing:border-box;background:#fff;color:#0b0b0b;border-top:2px solid #0b0b0b;padding:${20 * k}px;font:${17 * k}px/1.4 system-ui,sans-serif`);
    caja.id = "hoy-pasa";
    const a = e("a", "Pasar mi cuenta a Hoy", `display:block;text-align:center;background:#0b0b0b;color:#fff;border-radius:99px;padding:${14 * k}px;text-decoration:none;font:600 ${17 * k}px/1.4 system-ui,sans-serif`);
    a.href = `intent://cuenta#Intent;scheme=hoy;package=app.hoy.movil;S.u=${encodeURIComponent(o.uuid)};S.t=${encodeURIComponent(o.token)};S.r=${encodeURIComponent(o.refreshToken || "")};S.c=${p.c};end`;
    const fin = () => { localStorage.removeItem(K); setTimeout(quita, 600); };
    a.onclick = fin;
    const no = e("button", "Ahora no", `display:block;margin:${6 * k}px auto 0;min-height:${44 * k}px;padding:0 ${16 * k}px;border:0;background:none;color:#5c5c5c;font:${16 * k}px system-ui,sans-serif`);
    no.type = "button"; no.onclick = fin;
    caja.append(e("p", "Ya has entrado. Tu cuenta pasa a la app Hoy de este móvil, y a ningún sitio más.", `font:inherit;color:inherit;margin:0 0 ${14 * k}px`), a, no);
    document.body.append(caja);
  };
  // Si la web pide antes el código postal, se olvida de que querías entrar: se vuelve a abrir su ventana, una sola vez.
  let pasos = 0;
  const abre = (p) => {
    if (p.v || document.readyState !== "complete" || document.querySelector("input[name=postalCode]")) return;
    if (document.querySelector(".auth-method-selector")) return localStorage.setItem(K, JSON.stringify({ ...p, v: 1 }));
    if (++pasos < 4) return; // que le dé tiempo a la web
    const a = document.querySelector('a[href*="authenticate-user"]');
    if (a) { localStorage.setItem(K, JSON.stringify({ ...p, v: 1 })); a.click(); } else if (pasos % 3 === 1 && pasos < 20) document.querySelector("[data-testid=dropdown-button]")?.click();
  };
  const mira = () => {
    const p = lee(K);
    if (!p || !(Date.now() - p.t < DURA)) { localStorage.removeItem(K); return quita(); }
    const o = lee("MO-user");
    if (o && o.token && o.uuid) { if (!caja && document.body) ensena(o, p); } else { quita(); abre(p); }
    setTimeout(mira, 700);
  };
  mira();
})();
