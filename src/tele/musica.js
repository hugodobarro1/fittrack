/* El mando de Spotify en la tele: una pestaña arriba, siempre igual de grande, que se abre como la del móvil.
   JavaScript de 2010 a propósito, como pinta.js, que es quien la monta. Habla con api/spotify.js por `pide`. */
(function (g) {
  var LOGO = "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z";
  g.LogoTele = '<svg class="logo" viewBox="0 0 24 24"><path d="' + LOGO + '"/></svg>';
  var IC = {
    antes: '<path class="ll" d="M19 5v14L8 12z"/><path d="M5 5v14"/>', luego: '<path class="ll" d="M5 5v14l11-7z"/><path d="M19 5v14"/>', play: '<path class="ll" d="M7 4v16l13-8z"/>', pausa: '<path class="ll" d="M7 5h3v14H7zM14 5h3v14h-3z"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>', cierra: '<path d="M5 5l14 14M19 5L5 19"/>', mas: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v9M7.5 12h9"/>', si: '<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.4l3 3 6-6.6"/>',
    cola: '<path d="M4 6h16M4 12h10M4 18h7M18 13v8M14 17h8"/>', borra: '<path d="M9 5h12v14H9l-7-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/>',
    Smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', TV: '<rect x="2.5" y="5" width="19" height="12.5" rx="1.5"/><path d="M8 21h8"/>', Computer: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>', Speaker: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><circle cx="12" cy="14" r="3.5"/><path d="M12 6.5h.01"/>'
  };
  var FALLO = {
    "spotify-dormido": "Spotify está cerrado. Ábrelo un momento en el móvil y prueba otra vez.", "spotify-entra": "Spotify pide que vuelvas a entrar. Hazlo en el móvil: Ajustes, Conexiones, Spotify.", "spotify-id": "Falta conectar Spotify. Hazlo en el móvil: Ajustes, Conexiones, Spotify.",
    "spotify-premium": "Spotify dice que esta cuenta no es Premium.", "spotify-no-deja": "Spotify no deja hacer eso ahora mismo.", "spotify-espera": "Spotify pide que esperemos un poco.", "spotify-no-responde": "Spotify no responde. Prueba en un rato.", "sin-red": "No hay conexión."
  };
  var TECLAS = ["1234567890", "qwertyuiop", "asdfghjklñ", "zxcvbnm"], POR = 8;
  function e(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function ico(k) { return '<svg viewBox="0 0 24 24">' + (IC[k] || IC.Speaker) + "</svg>"; }
  function b(o, h, clase, dice) { return '<button type="button" class="' + (clase || "") + '" data-hacer="' + e(JSON.stringify(o)) + '"' + (dice ? ' aria-label="' + e(dice) + '"' : "") + ">" + h + "</button>"; }
  function tapa(u, c) { return '<span class="tapa ' + (c || "") + '">' + (u ? '<img src="' + e(u) + '" alt="">' : "") + "</span>"; }
  function reloj(ms) { var s = Math.floor(ms / 1000), r = s % 60; return Math.floor(s / 60) + ":" + (r < 10 ? "0" : "") + r; }
  function ahora() { return g.PintaTele.ahora(); }
  function junta(a, c) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in c) o[k] = c[k]; return o; }
  function mapa(l, f) { var o = ""; for (var i = 0; i < l.length; i++) o += f(l[i], i); return o; }

  // caja: la tele entera. arriba y panel: donde van la pestaña y lo que se abre. cambia: avisa al abrir o cerrar.
  g.MusicaTele = function (caja, arriba, panel, pide, cambia, dice) {
    var x = {}, t0 = 0, fresco = 0, hay = false, tapada = false, orden = 0, ab = false, v = "ahora", q = "", res = null, d = null, pag = 0, ti = null, lado = "", elige = false, nota = "", notaT = 0, uso = 0, prox = 0, reloj1 = null, nb = 0, ultima = "";
    panel.innerHTML = '<div class="mh"></div><div class="mc"></div><div class="mn"></div>';
    var cab = panel.childNodes[0], cu = panel.childNodes[1], pieN = panel.childNodes[2], c1, c2, c3;
    function van() { return x.ms ? Math.min(x.ms, (x.van || 0) + (x.play ? ahora() - t0 : 0)) : 0; }
    function pon(el, h) { // cambia un trozo sin perder el botón elegido
      if (el._h === h) return; var f = document.activeElement, k = f && el.contains(f) && f.getAttribute("data-hacer"), l, i;
      el._h = h; el.innerHTML = h; if (!k) return;
      l = el.getElementsByTagName("button"); for (i = 0; i < l.length; i++) if (l[i].getAttribute("data-hacer") === k) { l[i].focus(); break; }
    }
    function di(s) { nota = s; notaT = ahora(); }
    function falla(m) { di(FALLO[m] || "No se ha podido. Prueba otra vez."); if (!ab) dice(nota); pinta(); } // con el panel cerrado, el recado va abajo
    function toma(r) { if (r.uri && r.uri === x.uri && r.gusta === undefined) r.gusta = x.gusta; x = r; t0 = fresco = ahora(); }
    function pregunta() { var n = orden; prox = ahora() + 5000; pide({ que: "suena", gusta: ab }, function (r) { if (n === orden) { toma(r); pinta(); } }, function (m) { prox = ahora() + (m === "spotify-espera" ? 60000 : ab ? 5000 : 20000); if (n === orden && ab) { if (nota !== FALLO[m]) falla(m); } }); }
    function trae() { pide({ que: "parati" }, function (r) { ti = r; pinta(); }, function () { ti = ti || { mal: true }; pinta(); }); pide({ que: "todo" }, function (r) { d = r; pinta(); }, falla); }
    // La orden se ve al momento; lo que conteste Spotify después manda.
    function manda(que, mas, ya, bien) {
      var n = ++orden, antes = junta(x, { van: van() }); x = antes; t0 = fresco = ahora(); if (ya) x = junta(x, ya); pinta();
      pide(junta({ que: que }, mas), function (r) { if (n === orden && r.play !== undefined) toma(r); if (bien) bien(r); prox = ahora() + 3000; pinta(); }, function (m) { if (n === orden) { x = antes; t0 = ahora(); } prox = 0; falla(m); });
    }

    function pestana() {
      var suena = !!x.n;
      return '<div class="mus' + (suena || ab ? "" : " calla") + '">' + tapa(x.img) + b({ m: ab ? "cierra" : "abre" }, "<b>" + e(suena ? x.n : "No suena nada") + '</b><small><svg class="logo" viewBox="0 0 24 24"><path d="' + LOGO + '"/></svg>' + e(suena ? x.a : "Spotify") + "</small>", "can", ab ? "Cerrar la música" : "Abrir la música") +
        '<div class="man">' + b({ m: "anterior" }, ico("antes"), "", "Anterior") + b({ m: "play" }, ico(x.play ? "pausa" : "play"), "bl", x.play ? "Pausa" : "Seguir") + b({ m: "siguiente" }, ico("luego"), "", "Siguiente") + b({ m: "buscar" }, ico("lupa"), "", "Buscar una canción") + '</div><i class="van"><b data-van="1"></b></i></div>';
    }
    function fila(y, i, de) {
      var es = y.uri && y.uri === x.uri;
      return '<div class="mf dosb">' + b({ m: "pon", de: de, i: i }, tapa(y.img || y.mini) + "<b" + (es ? ' class="es"' : "") + ">" + e(y.n) + "</b><small>" + e(y.a) + "</small>", "f") + b({ m: "cola", de: de, i: i }, ico("cola"), "red", "Poner a continuación") + "</div>";
    }
    // Lo que más escucha y lo último: lo más parecido a sus recomendaciones que Spotify deja ver
    function paraTi() {
      if (ti.mal) return '<p class="mg">Spotify no contesta ahora mismo.</p>';
      if (ti.falta) return '<p class="mg">Aquí saldrá lo que más escuchas y lo último que has puesto. Falta un permiso: en el móvil, entra en Ajustes, Conexiones, Spotify, y pulsa Dar permiso.</p>';
      if (!ti.mas.length && !ti.ultimo.length) return '<p class="mg">Spotify aún no tiene bastante historial tuyo.</p>';
      return (ti.mas.length ? '<div class="mf">' + b({ m: "pon", de: "mas", i: 0 }, tapa(ti.mas[0].img) + "<b>Lo que más escuchas</b><small>" + ti.mas.length + " canciones del último mes</small>", "f") + "</div>" : "") +
        mapa(ti.grupos.slice(0, 3), function (y, i) { return '<div class="mf">' + b({ m: "grupo", i: i }, tapa(y.img) + "<b" + (y.uri === x.ctx ? ' class="es"' : "") + ">" + e(y.n) + "</b><small>De lo que más escuchas</small>", "f") + "</div>"; }) +
        (ti.ultimo.length ? '<h3 class="otro">Lo último que has puesto</h3>' + mapa(ti.ultimo.slice(0, 4), function (y, i) { return fila(y, i, "ult"); }) : "");
    }
    function centro() {
      var es = elige ? "listas" : lado || (ti.mal || ti.falta ? "listas" : "ti"); if (elige) return listas();
      return '<div class="lados">' + b({ m: "lado", l: "ti" }, "Para ti", es === "ti" ? "si" : "") + b({ m: "lado", l: "listas" }, "Tus listas", es === "listas" ? "si" : "") + "</div>" + (es === "ti" ? paraTi() : listas());
    }
    function listas() {
      var l = d.listas, n = Math.ceil(l.length / POR), ini; if (pag >= n) pag = 0; ini = pag * POR;
      return (elige ? "<h3>¿Qué suena al entrenar?</h3>" : "") + (l.length ? mapa(l.slice(ini, ini + POR), function (y, i) {
        var es = elige ? d.auto && d.auto.uri === y.uri : y.uri === x.ctx;
        return '<div class="mf">' + b({ m: elige ? "auto" : "lista", i: ini + i }, tapa(y.img) + "<b" + (es ? ' class="es"' : "") + ">" + e(y.n) + "</b>" + (y.son === null || y.son === undefined ? "" : "<small>" + y.son + (y.son === 1 ? " canción" : " canciones") + "</small>"), "f") + "</div>";
      }) : '<p class="mg">Aún no tienes listas en Spotify.</p>') + '<div class="mp">' + (n > 1 ? b({ m: "mas" }, "Más listas", "pil") : "") + (elige ? b({ m: "auto", i: -1 }, "Ninguna", "pil") + b({ m: "elige" }, "Volver", "pil") : l.length ? b({ m: "elige" }, "Al entrenar: " + e(d.auto ? d.auto.n : "ninguna"), "pil") : "") + "</div>";
    }
    function pinta() {
      if (!hay && !ab) { pon(arriba, ""); return; }
      pon(arriba, tapada && !ab ? "" : pestana()); if (!ab) return tic();
      pon(cab, b({ m: "ver", v: "ahora" }, "Música", v === "ahora" ? "si" : "") + b({ m: "ver", v: "busca" }, "Buscar", v === "busca" ? "si" : "") + b({ m: "cierra" }, ico("cierra"), "x", "Cerrar"));
      if (cu._v !== v) { cu._v = v; cu.className = "mc " + v; cu.innerHTML = '<div class="c1"></div><div class="c2"></div><div class="c3"></div>'; c1 = cu.childNodes[0]; c2 = cu.childNodes[1]; c3 = cu.childNodes[2]; }
      if (v === "ahora") {
        pon(c1, tapa(x.tapa || x.img, "gran") + "<h2>" + e(x.n || "No suena nada") + '</h2><p class="mg">' + e(x.n ? x.a : "Dale al play, o elige una lista o una canción.") + "</p>" + (x.n ? '<i class="van"><b data-van="1"></b></i><p class="ti"><span data-ti="1"></span><em>' + reloj(x.ms || 0) + "</em></p>" + (x.gusta === true || x.gusta === false ? b({ m: "gusta" }, ico(x.gusta ? "si" : "mas") + (x.gusta ? "En tus favoritas" : "Guardar en favoritas"), "pil") : "") : ""));
        pon(c2, d && ti ? centro() : '<p class="mg">Un momento…</p>');
        pon(c3, d ? "<h3>Suena en</h3>" + mapa(d.aparatos.slice(0, 4), function (a, i) { var si = x.ap ? x.ap.id === a.id : a.si; return '<div class="mf bajo">' + b({ m: "aparato", i: i }, ico(a.tipo) + "<b" + (si ? ' class="es"' : "") + ">" + e(a.n) + "</b>", "f") + "</div>"; }) + '<p class="mg chi">Para que salga otro aparato, abre Spotify en él.</p>' + (d.cola.length ? "<h3>A continuación</h3>" + mapa(d.cola.slice(0, Math.max(3, 7 - Math.min(4, d.aparatos.length))), function (y, i) { return fila(y, i, "cola"); }) : "") : "");
      } else {
        pon(c1, '<div class="campo">' + ico("lupa") + "<span>" + (q ? e(q).replace(/ /g, "&nbsp;") : "<u>Canción o grupo</u>") + '</span><i class="cur1"></i></div><div class="tecl">' + mapa(TECLAS, function (f) { return "<div>" + mapa(f.split(""), function (k) { return b({ m: "k", k: k }, k); }) + "</div>"; }) + "<div>" + b({ m: "k", k: " " }, "Espacio", "an") + b({ m: "borra" }, ico("borra"), "me", "Borrar una letra") + b({ m: "vacia" }, "Vaciar", "me") + "</div></div>");
        pon(c2, !q ? '<p class="mg gr1">Escribe con el puntero y salen aquí.</p>' : res === null ? '<p class="mg gr1">Buscando…</p>' : res.length ? mapa(res.slice(0, 10), function (y, i) { return fila(y, i, "res"); }) : '<p class="mg gr1">Nada con «' + e(q) + "».</p>");
      }
      pon(pieN, nota ? "<b>" + e(nota) + "</b>" : ""); panel.scrollTop = cu.scrollTop = 0; tic();
    }
    function escribe(n) {
      q = n.replace(/^ +/, "").slice(0, 40); clearTimeout(reloj1); var yo = ++nb; if (!q.replace(/ /g, "")) { q = ""; res = null; return pinta(); }
      reloj1 = setTimeout(function () { pide({ que: "busca", q: q }, function (r) { if (yo !== nb) return; res = r.canciones; pinta(); }, function (m) { if (yo === nb) { res = []; falla(m); } }); }, 450); pinta();
    }
    function abre(si, donde) {
      if (donde && v !== donde) { v = donde; } uso = ahora();
      if (ab === si) return pinta();
      ab = si; nota = ""; elige = false; panel.className = "panel" + (si ? " on" : ""); cambia(si);
      if (si) { pregunta(); trae(); ultima = x.uri; } else { var f = document.activeElement; if (f && panel.contains(f)) f.blur(); }
      pinta();
    }
    function pulsa(o) {
      var l, y; uso = ahora(); nota = "";
      if (o.m === "abre") return abre(true, "ahora"); if (o.m === "buscar") return abre(true, "busca"); if (o.m === "cierra") return abre(false);
      if (o.m === "ver") { v = o.v; elige = false; if (v === "ahora") trae(); return pinta(); }
      if (o.m === "k") return escribe(q + o.k); if (o.m === "borra") return escribe(q.slice(0, -1)); if (o.m === "vacia") return escribe("");
      if (o.m === "play") return manda(x.play ? "pausa" : "sigue", {}, { play: !x.play });
      if (o.m === "siguiente" || o.m === "anterior") return manda(o.m);
      if (o.m === "gusta") return manda("gusta", { uri: x.uri, si: !x.gusta }, { gusta: !x.gusta });
      if (o.m === "mas") { pag++; return pinta(); } if (o.m === "elige") { elige = !elige; return pinta(); }
      if (o.m === "lado") { lado = o.l; return pinta(); }
      if (o.m === "grupo") return manda("lista", { uri: ti.grupos[o.i].uri }, null, trae);
      if (o.m === "lista") return manda("lista", { uri: d.listas[o.i].uri }, null, trae);
      if (o.m === "auto") { y = d.listas[o.i]; return pide(y ? { que: "auto", uri: y.uri, n: y.n } : { que: "auto" }, function (r) { d.auto = r.auto; elige = false; di(y ? "Al empezar el entreno sonará «" + y.n + "»" : "El entreno empezará sin música"); pinta(); }, falla); }
      if (o.m === "aparato") { y = d.aparatos[o.i]; return x.ap && x.ap.id === y.id ? 0 : manda("aparato", { id: y.id, play: !!x.play }, { ap: junta(y, { si: true }) }, trae); }
      l = o.de === "res" ? res : o.de === "mas" ? ti.mas : o.de === "ult" ? ti.ultimo : d && d.cola; y = l && l[o.i]; if (!y) return;
      if (o.m === "cola") return pide({ que: "cola", uri: y.uri }, function () { di("«" + y.n + "» suena a continuación"); pinta(); }, falla);
      if (o.m === "pon") { var u = []; for (var i = o.i; i < l.length; i++) u.push(l[i].uri); manda("pon", { uris: u, ctx: o.de === "cola" ? x.ctx : undefined }, junta(y, { van: 0, play: true, gusta: null }), o.de === "cola" ? trae : null); }
    }
    function tic() { // cada poco: la barra de la canción, y preguntar cuando toca
      var ve = ab || caja.className.indexOf("quieta") < 0, l = ve ? caja.querySelectorAll("[data-van]") : [], i, m = van(), t = ahora(); for (i = 0; i < l.length; i++) l[i].style.width = (x.ms ? m / x.ms * 100 : 0) + "%";
      l = ab ? caja.querySelectorAll("[data-ti]") : []; for (i = 0; i < l.length; i++) if (l[i].innerHTML !== reloj(m)) l[i].innerHTML = reloj(m);
      if (ab && t - uso > 180000) return abre(false); // no se queda abierta sin nadie delante
      if (nota && t - notaT > 6000) { nota = ""; pon(pieN, ""); }
      if (ab && x.uri !== ultima) { ultima = x.uri; if (d) trae(); }
      if (hay && t > prox && (ab || x.play && x.ms && m >= x.ms)) pregunta();
    }
    return {
      // Lo que cuenta /api/tele cada poco. Si acabamos de hablar con Spotify, lo nuestro es más nuevo.
      recibe: function (m, ocupado) {
        tapada = ocupado; if (ab) return;
        if (m === null) hay = false; else if (m) { hay = true; if (ahora() - fresco > 16000) { if (m.uri === x.uri) m = junta({ gusta: x.gusta, ctx: x.ctx, ap: x.ap }, m); x = m; t0 = ahora(); } }
        pinta();
      },
      pulsa: pulsa, tic: tic, abierta: function () { return ab; }, sale: function () { return hay && !tapada; }, usa: function () { uso = ahora(); }, cierra: function () { abre(false); },
      letra: function (k) { if (!ab || v !== "busca") return false; uso = ahora(); if (k === "Backspace") escribe(q.slice(0, -1)); else if (k && k.length === 1) escribe(q + k); else return false; return true; }
    };
  };
})(window);
