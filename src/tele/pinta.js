/* Pinta y mueve las pantallas de la tele. Escrito a propósito en JavaScript de 2010, sin nada moderno:
   lo ejecutan tal cual las Samsung de 2015. Recibe los datos de src/lib/tele.js. */
(function (g) {
  // Una hora que nunca va hacia atrás: si la tele corrige su reloj, las esperas no se quedan paradas hasta alcanzarla.
  var tope = 0, salto = 0;
  function ahora() { var a = new Date().getTime(); if (a < tope) salto += tope - a; tope = a; return a + salto; }
  var raiz = "/tv/fig/"; // la app la cambia para enseñar la tele desde el móvil
  var BR = [["M20.7 15.4L27.1 13.9L33.5 12.5L39.9 11.8L46.4 11.7L52.8 11.8L59.2 11.5L65.7 10.8L72.1 10.2L78.5 10.2L85 10.9L91.4 11.7L97.9 12L104.3 11.5L110.7 10.7L117.2 10.3L123.6 10.4L130.1 10.7L136.5 10.6L142.9 9.9L149.3 9L155.8 8.6L162.2 9.1L168.7 10.1L175.1 10.9L181.6 11.2L188 11.1L194.5 11.2L200.9 11.8L207.4 12.8L213.8 13.4L220.3 13.1L226.7 12.2L233.1 11.2L239.5 10.7L246 10.7L252.4 10.7L258.8 10.2L265.3 9.3L271.7 8.4L278.1 8.2L284.6 8.8L291 9.4L297.5 9.6L303.9 9L310.3 8.2L316.7 7.7L323.2 7.7L329.6 7.8L336.1 7.4L342.5 6.2L348.9 4.8L375.2 10.7L379.9 13.1L375.3 15.7L341.1 21.4L365.2 24L369.9 26.6L365.3 29.4L346 34.7L370.3 40L375 42.5L370.4 45.1L342.4 47.6L384.6 50.6L389.3 53.5L384.7 56.6L347.2 62.6L385.4 67.5L390.1 69.9L385.5 72.6L350.4 78L343.9 78.1L337.5 78.4L331.1 79.3L324.7 80.4L318.2 81.2L311.8 81L305.3 80.2L298.9 79.4L292.4 79.2L286 79.4L279.6 79.6L273.1 79.2L266.7 78.4L260.2 77.8L253.8 78L247.3 78.8L240.9 79.6L234.5 80L228 79.7L221.6 79.1L215.1 79L208.7 79.3L202.3 79.7L195.8 79.5L189.4 78.6L182.9 77.5L176.5 77L170 77.2L163.6 77.9L157.2 78.5L150.7 78.6L144.3 78.5L137.9 78.9L131.5 79.9L125 81.4L118.6 82.5L112.2 82.9L105.7 82.6L99.3 82.4L92.9 82.7L86.4 83.3L80 83.8L73.6 83.6L67.1 83L60.7 82.6L54.2 82.8L47.8 83.8L41.4 84.8L35 85.4L28.5 85.3L22.1 85.2L12.6 79.3L8 78.2L12.6 76.8L25.2 75.6L15 70.4L10.3 67.7L14.9 64.9L25.5 61.9L10.7 56.1L6 53.4L10.6 50.5L26.7 47.8L7.2 44.4L2.5 41.5L7.1 38.3L24.2 32.6L9.2 25.7L4.5 22.3L9.1 18.8ZM46.1 8.6L57.2 8.3L68.3 7.9L79.4 7.5L90.5 7.1L101.6 6.6L112.7 6.2L123.8 5.9L134.9 5.7L146 5.6L157.1 5.6L168.2 5.7L179.3 5.9L168.2 6.5L157.1 6.9L146 7.3L134.9 7.6L123.8 7.9L112.7 8L101.6 8.1L90.5 8.2L79.4 8.3L68.3 8.4L57.2 8.5ZM201.2 84.5L213.6 84.1L226.1 83.7L238.5 83.3L251 82.8L263.4 82.3L275.8 81.9L288.3 81.6L300.7 81.3L313.2 81.2L325.6 81.2L338.1 81.3L350.5 81.4L338.1 82L325.6 82.5L313.2 82.9L300.8 83.3L288.3 83.5L275.9 83.7L263.4 83.8L251 83.9L238.5 84L226.1 84.1L213.6 84.3Z","M281.2 15.5L286.4 15.3L291.7 15.1L296.9 14.8L302.2 14.5L307.4 14.2L312.7 13.9L317.9 13.7L323.2 13.6L328.5 13.6L333.7 13.7L339 13.9L344.2 14.3L339 14.7L333.7 15L328.5 15.3L323.2 15.4L318 15.5L312.7 15.6L307.5 15.6L302.2 15.5L297 15.5L291.7 15.5L286.4 15.5ZM272.4 46.6L279 46.4L285.6 46L292.3 45.6L298.9 45.2L305.5 44.8L312.1 44.5L318.8 44.2L325.4 44.1L332 44.1L338.7 44.2L345.3 44.6L352 45L345.3 45.5L338.7 46L332.1 46.3L325.5 46.6L318.8 46.7L312.2 46.7L305.6 46.7L298.9 46.6L292.3 46.6L285.6 46.5L279 46.5ZM275.9 67.3L281.3 67.1L286.8 66.7L292.2 66.3L297.6 65.9L303 65.4L308.4 65.1L313.9 64.8L319.3 64.7L324.7 64.8L330.1 65L335.6 65.4L341 66L335.6 66.6L330.2 67L324.8 67.4L319.3 67.6L313.9 67.7L308.5 67.7L303.1 67.7L297.6 67.6L292.2 67.4L286.8 67.3L281.3 67.3Z"],["M43.4 25.2L53.6 24.3L63.8 22.8L74 20.9L84.2 19.2L94.4 18.1L104.7 18L114.9 18.8L125.2 20L135.4 21L145.7 21.4L155.9 21L166.1 20.3L176.4 19.6L186.6 19.4L196.8 19.9L207.1 20.8L217.3 21.5L227.6 21.7L237.8 21L248 19.6L258.2 17.9L268.4 16.5L278.6 16L288.9 16.3L383.8 29.7L394.2 35L384 40.8L257.3 52.8L351.5 56.2L361.9 60.5L351.7 65.1L279.7 74.7L377.7 79.4L388.2 85.7L378 92.4L263.8 107.5L355.5 120.2L365.9 127.3L355.8 134.9L260.5 144.4L335.3 147.4L345.7 152.9L335.5 158.8L292.1 177.7L281.9 179.3L271.7 180L261.5 179.8L251.2 179L241 178.4L230.7 178.2L220.5 178.7L210.3 179.6L200.1 180.5L189.8 180.9L179.6 180.6L169.4 179.7L159.1 178.9L148.9 178.6L138.6 179.1L128.4 180.6L118.2 182.4L108 184.1L97.8 185.1L87.6 185.3L77.3 184.9L67.1 184.4L56.9 184.3L46.6 184.8L31.3 165.5L20.8 157.6L31 149.4L45.6 136.8L14.8 128.1L4.3 123.4L14.6 118.3L56.4 111.9L26.6 107.2L16.2 101.9L26.4 96.2L44.4 84.5L27.7 73.5L17.3 66.8L27.4 59.7L47.7 49.9L29.4 45.5L19 41.5L29.2 37.2ZM139.3 13.5L155 13L170.8 12.3L186.5 11.5L202.2 10.8L218 10L233.7 9.3L249.4 8.7L265.2 8.4L280.9 8.3L296.7 8.5L312.4 9L328.2 9.7L312.5 10.7L296.7 11.5L281 12.2L265.3 12.7L249.5 13L233.8 13.2L218 13.2L202.3 13.2L186.5 13.2L170.8 13.2L155 13.3ZM185.8 188L212.3 187.3L238.8 186.4L265.3 185.4L291.8 184.4L318.3 183.4L344.8 182.5L371.3 181.7L397.8 181.2L399.7 181.4L399.7 181.9L399.8 182.7L399.8 183.7L399.8 184.4L399.8 184.9L399.8 185.3L397.9 185.5L371.4 186.1L344.8 186.4L318.3 186.7L291.8 186.9L265.3 187.1L238.8 187.3L212.3 187.6Z","M90.8 46L108.2 45.4L125.6 44.5L142.9 43.5L160.3 42.4L177.6 41.4L195 40.4L212.4 39.8L229.8 39.4L247.2 39.4L264.5 39.9L281.9 40.7L299.4 41.8L282 43.2L264.6 44.3L247.3 45.3L229.9 45.9L212.5 46.2L195.1 46.3L177.7 46.3L160.4 46.1L143 46L125.6 45.9L108.2 45.9ZM113 105L127.6 104.3L142.2 103.4L156.8 102.3L171.3 101.1L185.9 100L200.5 99L215.1 98.3L229.7 97.9L244.3 98.1L258.9 98.8L273.5 100L288.2 101.4L273.6 103L259 104.3L244.4 105.3L229.8 105.9L215.2 106.2L200.6 106.2L186 106L171.4 105.7L156.8 105.4L142.2 105.1L127.6 104.9ZM85.6 163L102 162.4L118.3 161.6L134.6 160.6L151 159.6L167.3 158.7L183.7 157.8L200 157.1L216.4 156.8L232.7 156.8L249.1 157.2L265.5 158L281.9 159L265.5 160.3L249.2 161.4L232.8 162.2L216.5 162.8L200.1 163.1L183.8 163.2L167.4 163.2L151.1 163.1L134.7 163L118.3 162.9L102 162.8Z"]]; // dos brochazos de pintura llena, calculados con src/lib/brocha.js
  function e(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function mil(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "."); }
  function reloj(s) { s = Math.max(0, s); var r = s % 60; return Math.floor(s / 60) + ":" + (r < 10 ? "0" : "") + r; }
  function lista(l, f) { var o = ""; for (var i = 0; i < l.length; i++) o += f(l[i], i); return o; }
  function en(n) { return " en e" + Math.min(9, n); } // entra el número n
  function brocha(k) { return '<svg class="br" viewBox="0 0 400 ' + (k ? 200 : 90) + '" preserveAspectRatio="none"><path d="' + BR[k][0] + '"/><path class="hu" d="' + BR[k][1] + '"/></svg>'; }
  function boton(que, texto, clase, mas) { return '<button type="button" class="' + (clase || "") + '" data-hacer="' + e(JSON.stringify(que)) + '"' + (mas || "") + ">" + (/pri/.test(clase || "") ? brocha(0) : "") + "<span>" + texto + "</span></button>"; }
  function fig(f) { return f ? '<div class="fig" data-fig="1"><img src="' + raiz + f + '-0.svg" alt="" style="visibility:hidden"><img src="' + raiz + f + '-1.svg" alt=""></div>' : ""; }
  function dib(d, humo) { return '<svg class="fig dib" viewBox="0 -14 64 78"><path data-traza="1" d="' + e(d || "") + '"/>' + (humo ? '<g class="humo"><path d="M22 8C18 3 26 0 22 -6"/><path d="M32 6C28 1 36 -3 32 -9"/><path d="M42 8C38 3 46 0 42 -6"/></g>' : "") + "</svg>"; }
  // Cifras a brocha, las mismas que pinta el móvil. Van en imagen, una por cifra.
  function nombre(c, col) { return "/tele/" + col + (c === ":" ? "d" : c === "," ? "c" : c) + ".png"; }
  function cifras(t, col) { return '<span class="cif">' + lista(t.split(""), function (c) { return '<img alt="' + c + '" src="' + nombre(c, col) + '">'; }) + "</span>"; }
  function crono(k, quieto) { return '<div class="crono cif" data-resta="' + k + '"' + (quieto ? ' data-quieto="1"' : "") + "></div>"; }
  function dos(a, b, clase) { return '<div class="dos ' + (clase || "") + '"><div class="iz">' + a + '</div><div class="de">' + b + "</div></div>"; }
  function ventana(h, clase) { return '<div class="vent ' + (clase || "") + '" data-ventana="1"><div>' + h + "</div></div>"; }
  // Una línea que se puede dar por hecha con el mando. Si no se puede, es solo una línea.
  function linea(x, h, clase) { return x.hacer ? '<button type="button" class="lin ' + clase + '" data-hacer="' + e(JSON.stringify(x.hacer)) + '">' + h + "</button>" : '<div class="lin ' + clase + '">' + h + "</div>"; }

  // El día como un camino de escalones, uno por comida
  function camino(p) {
      var d = "M0 285", hasta = "M0 285", s = p.esc, i, r;
      for (i = 0; i < s.length; i++) { r = "H" + (s[i].x - 14) + "C" + s[i].x + " " + s[i].de + " " + s[i].x + " " + s[i].de + " " + s[i].x + " " + (s[i].de - 12) + "V" + (s[i].a + 12) + "C" + s[i].x + " " + s[i].a + " " + s[i].x + " " + s[i].a + " " + (s[i].x + 14) + " " + s[i].a; d += r; if (s[i].hecho) hasta += r; }
      var y = 285; for (i = 0; i < s.length; i++) if (s[i].hecho) y = s[i].a;
      var ax = p.ahora; for (i = 0; i < s.length; i++) if (s[i].hecho) ax = Math.max(ax, s[i].x + 20); hasta += "H" + Math.max(ax, 20); d += "H1000";
      return '<svg class="camino" viewBox="0 -30 1000 330"><path class="falta" d="' + d + '"/><path class="va" data-traza="1" d="' + hasta + '"/>' +
        lista(s, function (x, k) { return '<g transform="translate(' + (x.x + 26) + " " + (x.a - 66) + ')"><svg width="58" height="58" viewBox="0 0 64 64" class="com ' + (x.hecho ? "si" : "") + en(k + 3) + '"><path d="' + e(x.dib) + '"/></svg></g>'; }) +
        '<line class="hora1" x1="' + ax + '" x2="' + ax + '" y1="' + y + '" y2="298"/><circle class="late" cx="' + ax + '" cy="' + y + '" r="9"/></svg>';
  }

  var P = {
    hoy: function (p) {
      var y = p.y;
      if (!y) return '<div class="solo"><h2 class="g' + en(1) + '">Por hoy, nada más</h2></div>';
      return dos('<div class="flota' + (y.fig ? "" : " grande") + '">' + (y.fig ? fig(y.fig) : dib(y.dib, y.humo)) + "</div>",
        '<p class="' + en(1) + '"><span class="marca">' + e(y.cuando) + '</span></p><h2 class="g' + (y.n.length > 20 ? " lar" : "") + en(2) + '">' + e(y.n) + '</h2><p class="sub' + en(3) + '">' + e(y.sub) + "</p>" +
        (y.hacer ? '<p class="' + en(4) + '">' + boton(y.hacer, e(y.boton), "ok") + (y.ver ? boton(y.ver, "Ver receta", "ok") : "") + "</p>" : "") +
        (p.luego.length ? '<div class="luego' + en(5) + '"><span>Luego</span><div class="rota" data-rota="1">' + lista(p.luego, function (i) { return "<div><i>" + e(i.hora) + "</i> <b>" + e(i.n) + "</b></div>"; }) + "</div></div>" : "") +
        (p.aviso ? '<div class="urge' + en(6) + '"><b>' + e(p.aviso.n) + "</b><br>" + e(p.aviso.sub) + "</div>" : ""), "hoy1");
    },
    dia: function (p) {
      return '<div class="titu"><h2 class="cifra' + en(1) + '">' + mil(p.kcal) + "<small>de " + mil(p.meta) + ' kcal</small></h2><h2 class="cifra' + en(2) + '">' + p.prot + "<small>de " + p.metaProt + ' g de proteína</small></h2></div>' + camino(p) +
        ventana('<div class="cols3">' + lista(p.l, function (x, k) { return '<div class="' + en(k + 2) + '">' + linea(x, "<i>" + e(x.hora) + "</i><b>" + e(x.n) + "</b>", x.ok ? "hecho" : "") + "</div>"; }) + "</div>", "abajo");
    },
    compra: function (p) {
      if (!p.total) return '<div class="solo"><h2 class="g' + en(1) + '">No te falta nada</h2></div>';
      return '<h2 class="' + en(1) + '">Compra <small>' + p.total + (p.total === 1 ? " cosa" : " cosas") + '</small></h2>' + ventana('<div class="gr">' + lista(p.l, function (x, k) { return '<div class="cel' + en(k + 2) + '">' + linea(x, '<svg viewBox="6 6 60 60">' + (x.dib || "") + "</svg><b" + (x.ya || x.n.length > 20 ? ' class="' + (x.ya ? "marca" : "") + (x.n.length > 20 ? " lg" : "") + '"' : "") + ">" + e(x.n) + "</b><small>" + e(x.texto) + "</small>", "") + "</div>"; }) + "</div>", "cesta");
    },
    calendario: function (p) {
      return '<div class="dias">' + lista(p.dias, function (d, i) { return '<div class="dia' + en(i + 1) + '"><p' + (i ? "" : ' class="marca"') + ">" + e(d.n) + '</p><p class="num">' + d.d + "</p>" + ventana(lista(d.l, function (x) { return '<div class="cita"><i>' + e(x.hora || "Todo el día") + "</i><b" + (x.ev ? "" : ' class="fl"') + ">" + e(x.n) + "</b></div>"; }) || '<div class="cita fl">Libre</div>') + "</div>"; }) + "</div>";
    },
    entreno: function (p) {
      return dos('<div class="tras">' + brocha(1) + "</div>" + (p.fig ? fig(p.fig) : dib(p.dib)), '<p class="' + en(1) + '"><span class="tira">' + brocha(0) + "<span>" + (p.hecho ? "Hoy, hecho. " : "") + e(p.cuando) + '</span></span></p><h2 class="g gas' + (p.n.length > 24 ? " mlar" : p.n.length > 14 ? " lar" : "") + en(2) + '">' + e(p.n) + '</h2><p class="sub' + en(3) + '">' + e(p.sub) + "</p>" +
        (p.hacer ? boton(p.hacer, p.boton || "Empezar", "pri") : "") + ventana(lista(p.l, function (x, k) { return '<div class="ej' + en(k + 3) + '"><b>' + e(x.n) + "</b><small>" + e(x.texto) + "</small></div>"; })), "ent");
    }
  };

  var M = {
    // El entreno, igual que en el móvil: calentar, serie, descanso y victoria
    vivo: function (d) {
      var tras = '<div class="tras">' + brocha(1) + "</div>", sale = '<button type="button" class="cruz" data-hacer="{&quot;que&quot;:&quot;cierra&quot;}" aria-label="Salir"><svg viewBox="0 0 20 20"><path d="M3 3L17 17M17 3L3 17"/></svg></button>';
      var arriba = sale + '<div class="avance">' + lista(d.avance || [], function (x) { return '<i class="' + (x.va ? "va" : "") + '" style="width:' + 98 / d.avance.length + '%"><b style="width:' + x.h / x.s * 100 + '%"></b></i>'; }) + "</div>";
      var id = function (o) { o.si = d.si; o.ej = d.num; return o; };
      var num = function (k, v, u) { return '<div class="pone">' + boton(id({ que: k, mas: -1 }), "&minus;", "red", ' aria-label="Menos ' + u + '"') + '<div class="cu">' + cifras(String(v).replace(".", ","), "h") + "<span>" + e(u) + "</span></div>" + boton(id({ que: k, mas: 1 }), "+", "red", ' aria-label="Más ' + u + '"') + "</div>"; };
      var veci = '<div class="veci">' + (d.antes ? boton(d.antes.hacer, "&lsaquo; " + e(d.antes.n), "enl") : "") + (d.despues ? boton(d.despues.hacer, e(d.despues.n) + " &rsaquo;", "enl") : "") + "</div>";
      var gesto = tras + fig(d.fig), tit = '<h2 class="g gas' + (d.n.length > 13 ? d.n.length > 19 ? " lar mlar" : " lar" : "") + '">' + e(d.n) + "</h2>";
      if (d.paso === "fin") return arriba + dos('<h2 class="vic gas">Victoria</h2><div class="res">' + lista(d.cifras, function (x) { return "<span><b>" + mil(x[0]) + "</b>" + e(x[1]) + "</span>"; }) + "</div>" + boton({ que: "terminar" }, "Guardar entreno", "pri", " data-primero"), ventana(lista(d.l, function (x) { return '<div class="ej con">' + fig(x.fig) + "<b>" + e(x.n) + "</b><small>" + e(x.texto) + "</small></div>"; })), "fin");
      if (d.paso === "calienta") return arriba + '<div class="centro"><p><span class="tira">' + brocha(0) + "<span>Calentamiento " + (d.i + 1) + " de " + d.de + '</span></span></p><h2 class="g gas">' + e(d.que) + "</h2>" + crono("quedan", d.quieto) + '<p class="sub cl">' + e(d.dura) + '</p><p class="sub">' + e(d.truco) + "</p>" + boton({ que: "asalto", i: d.i, ult: d.ultimo }, d.ultimo ? "A pelear" : "Siguiente", "pri", " data-primero") + '<p class="sub">' + boton({ que: "calentado" }, "Ya he calentado", "enl") + " <span class=\"lue\">" + e(d.luego) + "</span></p></div>";
      if (d.paso === "descansa") return arriba + dos('<div class="aro"><svg viewBox="0 0 300 300"><defs><mask id="ma"><circle cx="150" cy="150" r="128" transform="rotate(-93 150 150)" data-aro="1"/></mask></defs><image class="pi" xlink:href="/tele/aro.png" width="300" height="300"/><image mask="url(#ma)" xlink:href="/tele/aro.png" width="300" height="300"/><image class="yaa" mask="url(#ma)" xlink:href="/tele/aroya.png" width="300" height="300"/></svg><div class="den">' + crono("descansa") + "<span>Descansa</span></div></div>",
        '<div class="viene">' + fig(d.fig) + "<small>Luego</small><b>" + e(d.n) + "</b><small>" + e(d.luego) + "</small></div>" + (d.pide ? '<p class="cuantas">¿Cuántas más te salían?</p><div class="rir">' + lista([0, 1, 2, 3, 4], function (k) { return boton({ que: "rir", n: k }, k === 4 ? "4+" : k, "punto p" + (d.rir === k ? "si" : k % 3 + 1)); }) + "</div>" : "") + (d.por ? '<p class="sub por">' + e(d.por) + "</p>" : "") + '<div class="par">' + boton({ que: "mas" }, "+30 s", "pri gris") + boton({ que: "sigue" }, "Seguir ya", "pri", " data-primero") + "</div>" + (d.corrige ? boton({ que: "corrige" }, "Corregir la serie anterior", "enl") : ""), "des");
      if (d.paso === "hecho") return arriba + dos(gesto, tit + '<p class="sub">' + e(d.sub) + "</p>" + boton({ que: "ej", a: d.falta }, "Ir a lo que falta", "pri", " data-primero") + veci, "ser");
      return arriba + dos(gesto + '<p class="sub truco">' + e(d.truco) + "</p>", tit + '<p class="sub">' + e(d.sub) + "</p>" + (d.por ? d.sube ? '<p><span class="tira">' + brocha(0) + "<span>" + e(d.por) + "</span></span></p>" : '<p class="sub por">' + e(d.por) + "</p>" : "") + '<div class="nums">' + (d.kg === null ? "" : num("kg", d.kg, d.pesa)) + num("reps", d.reps, d.unidad) + "</div>" + boton(id({ que: "hecha" }), "Serie hecha", "pri", " data-primero") + veci, "ser");
    },
    cinta: function (d) {
      var sale = '<button type="button" class="cruz" data-hacer="{&quot;que&quot;:&quot;cierra&quot;}" aria-label="Salir"><svg viewBox="0 0 20 20"><path d="M3 3L17 17M17 3L3 17"/></svg></button>';
      if (d.fin) return sale + '<div class="centro"><p class="sub cl">Has terminado</p><h2 class="vic gas">Victoria</h2><p class="sub cl">' + e(d.sub) + "</p>" + boton({ que: "acabar" }, "Guardar", "pri", " data-primero") + "</div>";
      return sale + dos('<div class="tras">' + brocha(1) + '</div><div class="' + (d.parado ? "" : d.corre ? "corre" : "anda") + '">' + dib(d.dib) + "</div>", '<p class="sub cl">' + e(d.arriba) + '</p><h2 class="g gas">' + e(d.n) + "</h2>" + crono("quedan", d.parado) + '<p class="sub cl">' + e(d.sub) + '</p><div class="tr">' + lista(d.tramos, function (t) { return '<i class="' + (t.corre ? "co" : "") + '" style="width:' + (t.s / d.suma * 96) + '%"><b ' + (t.va ? 'data-tramo="' + t.s + '"' : 'style="width:' + (t.ya ? 100 : 0) + '%"') + "></b></i>"; }) + '</div><p class="sub">' + (d.luego ? e(d.luego) + ". " : "") + e(d.total) + "</p>" +
        '<div class="par">' + boton({ que: "pausa", ya: !!d.parado }, d.parado ? "Seguir" : "Pausa", "pri", " data-primero") + boton({ que: "salta" }, "Saltar tramo", "pri gris") + boton({ que: "acabar" }, "Terminar ya", "pri gris") + "</div>", "cin");
    },
    receta: function (d) {
      var ult = d.paso >= d.de - 1;
      return dos('<div class="flota">' + dib(d.dib, true) + "</div><h3>" + e(d.n) + '</h3><p class="sub">' + e(d.cuantas) + ", " + d.min + " min</p>" + ventana(lista(d.ing, function (i) { return '<div class="ing"><b>' + e(i.n) + "</b><small>" + e(i.c) + "</small></div>"; })), '<p class="sub">Paso ' + (d.paso + 1) + " de " + d.de + (d.quedan > 0 ? '<b class="queda" data-resta="quedan"></b>' : "") + '</p><h2 class="paso' + (d.texto.length > 190 ? " mlar" : d.texto.length > 130 ? " lar" : "") + '">' + e(d.texto) + "</h2>" + (d.quedan > 0 ? "<p>" + boton({ que: "quita" }, "Quitar el tiempo") + "</p>" : d.crono ? "<p>" + boton({ que: "crono", min: d.crono }, "Poner " + d.crono + " min") + "</p>" : "") +
        (d.paso ? boton({ que: "paso", mas: -1 }, "Atrás") : "") + (ult ? boton({ que: "cocinado" }, "Ya está hecho", "ok", " data-primero") : boton({ que: "paso", mas: 1 }, "Siguiente", "ok", " data-primero")) + boton({ que: "salir" }, "Salir"), "rec");
    }
  };

  // La equis del entreno pregunta lo mismo que el móvil
  function salida(d) {
    var alguna = false, i, f = function (o, n, sub, clase, mas) { return '<div class="op">' + boton(o, n, clase, mas) + '<span class="sub">' + sub + "</span></div>"; };
    for (i = 0; i < d.avance.length; i++) if (d.avance[i].h) alguna = true;
    return '<div class="sali"><h2 class="g gas">¿Qué hacemos?</h2>' + f({ que: "vuelve" }, "Seguir", "Vuelves a donde estabas", "pri", " data-primero") + f({ que: "cierra" }, "Seguir luego", "El entreno se queda abierto donde está", "pri gris") +
      (alguna ? f({ que: "terminar" }, "Terminar aquí", "Se guardan las series que has hecho", "pri gris") : "") + f({ que: "descarta" }, "Descartar", "No se guarda nada", "pri gris") + "</div>";
  }

  // En calma, sin nadie delante: nada se queda quieto. Un título y la hora flotan, y lo demás aparece, pasa y se borra, de uno en uno.
  // Es otro diseño, no el mismo con menos luz: así lo piden las guías de pantallas OLED. Aquí se dice qué cuenta cada escena.
  function tr(et, n, sub, dib, clase) { return { et: et, n: n, sub: sub, dib: dib, clase: clase }; }
  var C = {
    hoy: function (p) { var y = p.y, l = [], i; if (!y) return { et: "Hoy", n: "Por hoy, nada más", l: l }; l.push({ gran: y.dib }); for (i = 0; i < p.luego.length && i < 5; i++) l.push(tr(p.luego[i].hora, p.luego[i].n)); if (p.aviso) l.push(tr("Ojo", p.aviso.n, p.aviso.sub, "", "rj")); return { et: y.cuando, n: y.n, sub: y.sub, l: l }; },
    dia: function (p) { var l = [tr("Proteína", p.prot + " de " + p.metaProt + " g")], i; for (i = 0; i < p.l.length && i < 8; i++) l.push(tr(p.l[i].hora, p.l[i].n, p.l[i].ok ? "Hecho" : "", "", p.l[i].ok ? "ap" : "")); return { et: "Lo que llevas", num: mil(p.kcal), sub: "de " + mil(p.meta) + " kcal", l: l }; },
    compra: function (p) { var l = [], i; for (i = 0; i < p.l.length; i++) l.push(tr("", p.l[i].n, p.l[i].texto, p.l[i].dib)); return p.total ? { et: "Compra", num: String(p.total), sub: p.total === 1 ? "cosa por comprar" : "cosas por comprar", l: l } : { et: "Compra", n: "No te falta nada", l: l }; },
    calendario: function (p) { var l = [], i, j, d; for (i = 0; i < p.dias.length; i++) for (d = p.dias[i], j = 0; j < d.l.length && j < 4; j++) if (l.length < 11) l.push(tr(d.n + (d.l[j].hora ? ", " + d.l[j].hora : ""), d.l[j].n)); return { et: "Agenda", num: String(p.dias[0].d), sub: l.length ? "" : "Nada apuntado", l: l }; },
    entreno: function (p) { var l = p.dib ? [{ gran: p.dib }] : [], i; for (i = 0; i < p.l.length; i++) l.push(tr("", p.l[i].n, p.l[i].texto)); return { et: (p.hecho ? "Hoy, hecho. " : "") + p.cuando, n: p.n, sub: p.sub, l: l, clase: " ne1" }; }
  };
  function trazo(c) { return '<i class="pl ' + (c || "") + '"><svg viewBox="0 0 200 9" preserveAspectRatio="none"><path d="M1 5.6C22 3.2 48 2.6 74 3.7S126 5.2 150 3.4 186 1.8 199 2.6C187 3.6 172 4.9 151 6S102 6.8 74 6 20 6 1 5.6Z"/></svg></i>'; }
  function calma(p, k) {
    var c = C[p.t](p);
    return '<div class="ca k' + (k % 4) + (c.clase || "") + '"><div class="ct"><div class="flo"><p class="et"><span class="cet"></span>' + trazo(c.clase ? "rj" : "") + "</p>" + (c.num ? '<div class="nu">' + e(c.num) + "</div>" : '<h2 class="ti1">' + e(c.n) + "</h2>") + (c.sub ? '<p class="de1">' + e(c.sub) + '</p>' : "") + '</div></div><div class="cc"><div class="flo re"><span class="ho"></span><div class="so"></div></div></div><div class="sat"></div></div>';
  }
  function trozo(x) { return x.gran ? dib(x.gran) : (x.dib ? '<svg class="mi" viewBox="6 6 60 60">' + x.dib + "</svg>" : "") + (x.et ? '<p class="et">' + e(x.et) + "</p>" : "") + '<p class="na">' + e(x.n) + "</p>" + (x.sub ? '<p class="de1">' + e(x.sub) + "</p>" : ""); }
  function negro(d, i) { return d.modo === "vivo" || d.modo === "cinta" || (d.modo === "pases" && d.pases[i].t === "entreno"); }
  function cuantos(d) { return d.modo === "pases" ? d.pases.length : 1; }
  var NOMBRE = { hoy: "Hoy", dia: "Tu día", compra: "Compra", calendario: "Agenda", entreno: "Entreno" };
  var YA = false, CALMA = 60000, CADA = 3300, VIDA = 9500; // sin tocarla un minuto, se calma; cada cuánto sale un trozo y cuánto dura
  function dentro(d, i) { return d.modo === "pases" ? P[d.pases[i].t](d.pases[i]) : M[d.modo](d); }

  // --- El motor: una caja, unos datos y un mando. Lo usan la tele y la vista previa del móvil.
  function monta(caja, manda, spotify) {
    var datos = null, pase = 0, puesto = "", n = 0, desde = 0, cambio = 0, dura = 15000, toco = 0, sale = false, vivo = true, indice = -1, aviso = "", V = null, llego = 0, abierto = false, habia = false, grita = null, contando = null, uso = YA ? t() - CALMA - 1 : t(), elegida = 0, quieta = false, vez = 0, sal = false, despierta = 0, tiempo = false, callado = false, dijo = 0, tocados = [], pulso = 0;
    caja.innerHTML = '<div class="orb"><div class="cab"><span class="hora"></span><span class="fecha"></span></div><div class="arriba"></div><div class="cuerpo"></div><div class="panel"></div></div><div class="pie"></div><div class="barra"></div><div class="roto"></div><div class="grito"></div>';
    var orb = caja.firstChild, cab = orb.childNodes[0], arriba = orb.childNodes[1], cuerpo = orb.childNodes[2], pie = caja.childNodes[1], barra = caja.childNodes[2], roto = caja.childNodes[3], grito = caja.childNodes[4];
    var mus = g.MusicaTele && spotify ? g.MusicaTele(caja, arriba, orb.childNodes[3], spotify, function () { toco = cambio = t(); clase(); }, dice) : null;
    function musica() { return !!mus && mus.abierta(); }
    function foco() { var r = caja.getRootNode && caja.getRootNode(); return r && r.activeElement || document.activeElement; }
    function t() { return ahora(); }
    function dice(s) { dijo = t(); pon(roto, s); } // un recado en rojo, unos segundos
    // Lo pulsado se ve hecho al momento; cuando llega lo que de verdad hay, se quita esa marca.
    function desmarca() { while (tocados.length) { var x = tocados.pop(); x[0].className = x[1]; } }
    function clave(h) { return (h || "").replace(/,"ya":(true|false)/, ""); }
    function pon(x, h) { if (x._h !== h) { x._h = h; x.innerHTML = h; return true; } return false; }
    function traza(d) { // los dibujos se dibujan solos
      var l = d ? d.querySelectorAll("path") : caja.querySelectorAll("[data-traza]"), i;
      for (i = 0; i < l.length; i++) (function (x) { var L = 0; try { L = Math.ceil(x.getTotalLength()); } catch (er) {} if (!L) return; x.style.strokeDasharray = L + " " + L; x.style.strokeDashoffset = L; x.getBoundingClientRect(); x.style.webkitTransition = "stroke-dashoffset 1.9s ease-out .15s"; x.style.transition = "stroke-dashoffset 1.9s ease-out .15s"; x.style.strokeDashoffset = 0; setTimeout(function () { x.style.strokeDasharray = ""; }, 2300); })(l[i]);
    }
    // Lo que toca enseñar: las pantallas de siempre o, si se ha abierto, el entreno en curso
    function junta() { var o = datos, k; if (abierto && datos.curso) { o = {}; for (k in datos) o[k] = datos[k]; for (k in datos.curso) o[k] = datos.curso[k]; } V = o; }
    function abre(x) { abierto = x; sal = false; junta(); if (!x) { pase = 0; cambio = t(); } if (foco() && caja.contains(foco())) foco().blur(); pinta(true); }
    // Título, 3, 2, 1 y el grito. Cualquier botón la salta.
    function cuenta(titulo, fin) {
      var pasos = [['<div class="ban"></div><b' + (titulo.length > 14 ? ' class="lg"' : "") + ">" + e(titulo) + "</b>", 1000], [3, 800], [2, 800], [1, 800], ['<div class="ban pin"></div><b class="ne">' + e(fin) + "</b>", 1250]], i = 0;
      (function va() {
        if (i >= pasos.length) { grito.innerHTML = ""; grito.className = "grito"; contando = null; late(); return; }
        var p = pasos[i++]; grito.className = "grito on"; grito.innerHTML = (i > 1 ? '<div class="mancha m' + i + '"></div>' : "") + (typeof p[0] === "number" ? '<img class="gol" src="/tele/g' + p[0] + '.png" alt="' + p[0] + '">' : p[0]);
        contando = setTimeout(va, p[1]);
      })();
      salta = function () { clearTimeout(contando); i = 9; pasos = []; grito.innerHTML = ""; grito.className = "grito"; contando = null; late(); };
    }
    // Se acabó el tiempo de la cocina: a pantalla completa hasta que alguien pulse algo
    function avisa() {
      var ya = V.modo === "receta" && !callado && V.quedan !== null && V.quedan - (t() - llego) / 1000 <= 0; if (ya === tiempo || contando) return;
      tiempo = ya; grito.className = ya ? "grito on" : "grito"; grito.innerHTML = ya ? '<div class="ban pin"></div><b class="ne">¡Tiempo!</b><p>' + e(V.n) + ". Pulsa OK para seguir</p>" : "";
    }
    function calla() { callado = true; avisa(); manda({ que: "quita" }); }
    // Lo primero que se pulsa en calma solo la despierta, para no marcar nada a ciegas. Con un entreno en curso, OK lo abre.
    function duerme(ok) {
      if (!quieta) return t() - despierta < 900;
      toco = cambio = despierta = t(); if (ok && V.curso) abre(true); else clase();
      return true;
    }
    var salta = null, cursaba = null, sat = { i: 0, prox: 0, fila: 0 };
    // La hora que dijo el servidor. Si lleva más de minuto y medio sin contestar, sigue andando sola: sin wifi no se queda parada.
    function hora() { var m = Math.floor((t() - llego) / 60000), h = datos.hora.split(":"); if (m < 1 || t() - llego < 90000) return datos.hora; m = (h[0] * 60 + +h[1] + m) % 1440; h = m % 60; m = (m - h) / 60; return (m < 10 ? "0" : "") + m + ":" + (h < 10 ? "0" : "") + h; }
    // La etiqueta, la hora y la canción de la escena en calma, que cambian sin rehacerla: «En 12 min» ya no la corta cada minuto
    function compas() {
      var x = cuerpo.querySelector(".ho"), y = cuerpo.querySelector(".so"), m = datos.musica; if (!x) return;
      pon(x, e(hora())); pon(cuerpo.querySelector(".cet"), e(C[V.pases[pase].t](V.pases[pase]).et)); pon(y, m && m.n && m.play ? '<span class="tapa">' + (m.img ? '<img src="' + e(m.img) + '" alt="">' : "") + "</span><b>" + e(m.n) + "</b><small>" + (g.LogoTele || "") + e(m.a) + "</small>" : "");
    }
    // Lo que va pasando a su lado: uno cada poco, en alturas distintas, y se borra solo
    function suelta() {
      var c = cuerpo.querySelector(".sat"), l, x, d, h = t(); if (!c) return;
      while (c.firstChild && h - c.firstChild._t > VIDA) c.removeChild(c.firstChild);
      if (h < sat.prox) return; l = C[V.pases[pase].t](V.pases[pase]).l; if (sat.i >= l.length) return;
      x = l[sat.i++]; sat.prox = h + CADA; d = document.createElement("div"); d._t = h; d.className = "tz " + (x.clase || "") + (x.gran ? " gran1" : "");
      d.style.top = (x.gran ? 7 : [3.5, 16, 28.5][sat.fila % 3] + Math.random() * 3) + "em"; d.style.left = Math.random() * 5 + "em"; sat.fila += x.gran ? 0 : 1; if (x.gran) sat.prox += 5200;
      d.innerHTML = trozo(x); c.appendChild(d); traza(d);
    }
    // Desde cuándo no la toca nadie
    function ocio() { return Math.max(toco, raton, uso); }
    function clase() {
      var q = V.modo === "pases" && !musica() && !contando && t() - ocio() > CALMA, r = t() - ocio(), noche = parseInt(hora(), 10); noche = noche >= 23 || noche < 7;
      if (q !== quieta && !sale) { quieta = q; if (!q) despierta = t(); if (puesto) { a(pase); if (!q) uso = t(); } }
      var c = "tv" + (quieta ? " osc quieta" : negro(V, pase) ? " neg osc" : V.oscuro ? " osc" : "") + (quieta ? noche ? " luz3" : r > 1200000 ? " luz2" : " luz1" : r > 900000 ? " luz1" : "") + (t() - toco < 25000 || t() - raton < 12000 ? " mando" : "") + (musica() ? " conmus" : "") + (mus && mus.sale() ? " conpes" : "");
      if (caja.className !== c) caja.className = c;
      if (caja.parentNode === document.body) document.body.style.background = / osc/.test(c) ? "#000" : "#fff";
    }
    // La letra sale del hueco que haya, a lo ancho y a lo alto: con la barra del navegador o con otro zoom, cabe igual
    var talla = 0;
    function ajusta() { var w = caja.offsetWidth, h = caja.offsetHeight, k = Math.round(Math.min(w / 80, h / 45) * 100) / 100; if (!w || !h || k === talla) return; talla = k; caja.style.fontSize = k + "px"; if (puesto) mide(); }
    function mide() { // cuánto dura: lo que tarde en enseñarse entera
      var v = caja.querySelectorAll("[data-ventana]"), i, m = 0; for (i = 0; i < v.length; i++) { v[i]._resto = Math.max(0, v[i].firstChild.offsetHeight - v[i].clientHeight); if (v[i]._resto < 6) v[i]._resto = 0; m = Math.max(m, v[i]._resto); }
     
      if (quieta) { dura = Math.max(16000, C[V.pases[pase].t](V.pases[pase]).l.length * CADA + VIDA); return; }
      dura = Math.max(15000, m ? 7500 + m / (talla * 1.7) * 1000 : 0);
    }
    function pinta(entra) {
      if (!datos || sale) return;
      if (pase >= cuantos(V)) pase = 0;
      var f = foco(), dentroF = f && caja.contains(f) && clave(f.getAttribute("data-hacer")), h, i, b, x = null;
      ajusta(); clase(); if (sale) return; h = quieta ? calma(V.pases[pase], vez) : sal ? salida(V) : dentro(V, pase); pon(cab.firstChild, e(hora())); pon(cab.childNodes[1], V !== datos ? "" : (datos.curso && V.pases[pase].t !== "entreno" ? boton({ que: "abre" }, "Entreno en curso", "pri cur") : e(datos.fecha)) + (datos.pausa ? ' <span class="marca">' + e(datos.pausa) + "</span>" : ""));
      pon(pie, datos.ultimo ? '<div class="toast"><b>' + e(datos.ultimo) + "</b> " + boton({ que: "deshaz" }, "Deshacer") + "</div>" : "");
      if (V.modo === "pases") { if (entra || barra._n !== V.pases.length + "/" + pase) { barra._n = V.pases.length + "/" + pase; barra.innerHTML = lista(V.pases, function (q, k) { return '<button type="button" class="ir' + (k === pase ? " es" : "") + '" style="width:' + (100 / V.pases.length) + '%" data-hacer="' + e(JSON.stringify({ que: "ve", i: k })) + '"><i><b class="' + (k === pase ? "va" : "") + '"></b></i><span>' + e(NOMBRE[q.t]) + "</span></button>"; }); } } else { barra.innerHTML = ""; barra._n = ""; }
      if (h === puesto && !entra) { if (quieta) compas(); return; }
      var sitio = [], ve = cuerpo.querySelectorAll("[data-ventana]"); if (!entra) for (i = 0; i < ve.length; i++) sitio.push(ve[i].scrollTop);
      puesto = h; if (V.modo !== "pases") indice = -1; cuerpo.className = "cuerpo " + (quieta ? "" : V.modo === "pases" ? V.pases[pase].t : V.modo) + (entra ? " entra" : ""); cuerpo.innerHTML = h; if (entra) desde = t(); ve = cuerpo.querySelectorAll("[data-ventana]"); for (i = 0; i < sitio.length && i < ve.length; i++) ve[i].scrollTop = sitio[i];
      if (quieta) { sat = { i: 0, prox: t() + 1500, fila: vez }; compas(); }
      if (entra) { traza(); mide(); var va = barra.querySelector(".va"); if (va) { va.style.webkitAnimationDuration = va.style.animationDuration = dura + "ms"; } } else mide();
      late();
      b = botones(); if (dentroF) { for (i = 0; i < b.length; i++) if (clave(b[i].getAttribute("data-hacer")) === dentroF) x = b[i]; if (!x && indice >= 0 && V.modo === "pases") x = b[Math.min(indice, b.length - 1)]; }
      if (musica()) return;
      if (!x) x = cuerpo.querySelector("[data-primero]");
      if (!x && V.curso && V === datos && t() - toco > 25000) x = cab.querySelector("button") || cuerpo.querySelector(".pri"); if (x) x.focus(); caja.scrollTop = 0; cuerpo.scrollTop = 0;
    }
    function a(k) { // cambia de pantalla
      if (sale || !datos) return; sale = true; cuerpo.className += " fuera"; 
      setTimeout(function () { if (!vivo) return; sale = false; pase = (k + cuantos(V)) % cuantos(V); vez++; cambio = t(); clase(); indice = -1; if (foco() && caja.contains(foco())) foco().blur(); pinta(true); }, quieta ? 1150 : 380);
    }
    function botones() { return musica() ? orb.querySelectorAll(".arriba button,.panel button") : caja.getElementsByTagName("button"); }
    // Las cifras del reloj, siempre a mano: si se sueltan, la tele las vuelve a pedir en cada vuelta, llegan tarde y sin wifi no llegan
    var manos = null;
    function amano() { if (manos) return; manos = []; for (var i = 0, c = "0123456789:"; i < 11; i++) { manos[i] = new Image(); manos[i].src = nombre(c.charAt(i), "r"); } }
    function late() {
      var s = (t() - desde) / 1000, pasa = (t() - llego) / 1000, i, l = caja.querySelectorAll("[data-fig]"), uno = n % 22 < 10, x, r, fin = false;
      for (i = 0; i < l.length; i++) { x = l[i].childNodes; if (x[0].style.visibility !== (uno ? "visible" : "hidden")) { x[0].style.visibility = uno ? "visible" : "hidden"; x[1].style.visibility = uno ? "hidden" : "visible"; } }
      l = caja.querySelectorAll("[data-resta]");
      for (i = 0; i < l.length; i++) {
        r = Math.ceil(V[l[i].getAttribute("data-resta")] - (l[i].getAttribute("data-quieto") ? 0 : pasa)); if (r <= 0) fin = true; r = Math.max(0, r);
        var bri = l[i].className.indexOf("crono") >= 0, ya = bri && r <= 3 && !l[i].getAttribute("data-quieto"); x = ya ? String(r) : reloj(r);
        if (l[i]._t === x) continue;
        if (bri) amano(); if (!bri) l[i].innerHTML = x;
        else if (!l[i]._t || l[i]._t.length !== x.length || ya) { l[i].innerHTML = cifras(x, "r"); l[i].className = "crono cif" + (ya ? " ya" : ""); var ar = l[i].parentNode.parentNode; if (ar.className.indexOf("aro") === 0) ar.className = "aro" + (ya ? " ya" : ""); }
        else for (var q = 0, im = l[i].firstChild.childNodes; q < x.length; q++) if (x.charAt(q) !== l[i]._t.charAt(q)) { im[q].src = nombre(x.charAt(q), "r"); im[q].className = im[q].className === "cae" ? "cae2" : "cae"; }
        l[i]._t = x;
      }
      l = caja.querySelectorAll("[data-aro]"); for (i = 0; i < l.length; i++) { r = Math.max(0, Math.min(1, (V.descansa - pasa) / V.total)); l[i].style.strokeDasharray = "805 805"; l[i].style.strokeDashoffset = 805 * (1 - r); }
      l = caja.querySelectorAll("[data-tramo]"); for (i = 0; i < l.length; i++) { r = l[i].getAttribute("data-tramo"); l[i].style.width = Math.max(0, Math.min(100, (1 - (V.quedan - (V.parado ? 0 : pasa)) / r) * 100)) + "%"; }
      l = caja.querySelectorAll("[data-rota]"); for (i = 0; i < l.length; i++) { x = l[i].childNodes; r = Math.floor(s / 3.4) % x.length; if (l[i]._r !== r) { l[i]._r = r; for (var k = 0; k < x.length; k++) x[k].className = k === r ? "on" : k === (r - 1 + x.length) % x.length && s > 3 ? "ido" : ""; } }
      return fin;
    }
    // Las listas largas bajan solas, seguidas y despacio. Si se toca el mando o la rueda, paran y luego siguen desde donde estén.
    var antes = 0, corre = false, sigue = window.requestAnimationFrame || function (f) { return setTimeout(f, 33); };
    // Cuadro a cuadro solo mientras algo baja; si no, mira diez veces por segundo. Pedir cuadros sin parar gastaba media tele en calma.
    function baja() {
      if (!vivo) return;
      var h = t(), d = corre ? Math.min(100, h - antes) : 16, v, i; antes = h; corre = false;
      if (datos && !sale && !quieta && h - desde >= 3500 && h - toco >= 12000 && h - raton >= 2500) {
        v = cuerpo.querySelectorAll("[data-ventana]");
        for (i = 0; i < v.length; i++) if (v[i]._resto) { if (v[i]._va === undefined || Math.abs(v[i]._va - v[i].scrollTop) > 3) v[i]._va = v[i].scrollTop; if (v[i]._va < v[i]._resto) corre = true; else continue; v[i]._va = Math.min(v[i]._resto, v[i]._va + d / 1000 * talla * 1.7); v[i].scrollTop = v[i]._va; if (v[i]._va < v[i]._resto) cambio = Math.max(cambio, h - dura + 3000); }
      }
      if (corre) sigue(baja); else setTimeout(baja, 100);
    }
    function rueda(ev) {
      var v = cuerpo.querySelectorAll("[data-ventana]"), i, d = ev.deltaY || -ev.wheelDelta || 0; if (!d) return;
      toco = cambio = t(); for (i = 0; i < v.length; i++) if (v[i]._resto) v[i].scrollTop += (d > 0 ? 1 : -1) * talla * 7;
      if (ev.preventDefault) ev.preventDefault();
    }
    // El puntero de la tele vale lo mismo que las flechas: al pasar por encima, el botón queda elegido
    var raton = 0, rx = -1, ry = -1;
    function mueve(ev) {
      if (ev.clientX === rx && ev.clientY === ry) return; // la pantalla se mueve sola debajo del puntero
      var x = ev.target, f; rx = ev.clientX; ry = ev.clientY; raton = t(); clase(); if (mus) mus.usa();
      while (x && x !== caja && x.tagName !== "BUTTON") x = x.parentNode;
      if (x && x !== caja) { if (foco() !== x) { var z = cuerpo.scrollTop; try { x.focus({ preventScroll: true }); } catch (er) { x.focus(); } cuerpo.scrollTop = z; } }
      else { f = foco(); if (f && caja.contains(f) && !f.getAttribute("data-primero")) f.blur(); }
    }
    function pulsa(b) {
      var h = b.getAttribute("data-hacer"); if (!h) return; toco = t(); clase();
      var o = JSON.parse(h), l = botones(), i; if (o.m) return mus.pulsa(o);
      if (o.que === "ve") { elegida = t(); if (o.i !== pase) a(o.i); return; } // la que se elige a mano se queda más rato
      if (o.que === "cierra" && V.modo === "vivo" && !sal || o.que === "vuelve") { sal = !sal; if (foco() && caja.contains(foco())) foco().blur(); return pinta(true); }
      if (o.que === "abre" || o.que === "cierra") return abre(o.que === "abre");
      // Un doble toque con el puntero: el segundo caería en lo que acaba de aparecer en el mismo sitio. Lo que se pulsa varias veces a propósito, pasa.
      if (!/^(kg|reps|mas|paso)$/.test(o.que) && llego >= pulso && t() - pulso < 700) return;
      pulso = t();
      if (o.que === "empezar" || o.que === "cinta") { abierto = true; habia = false; grita = 1; }
      if (o.que === "calentado" || o.que === "asalto" && o.ult) grita = 2;
      for (i = 0; i < l.length; i++) if (l[i] === b) indice = i;
      tocados.push([b, b.className]); if (o.que === "receta"); else if (/ lin|^lin/.test(b.className)) b.className += " hecho"; else b.className += " dado";
      manda(o);
    }
    function busca(k) { // el botón más cercano hacia ese lado
      var b = botones(), f = foco(), o, r, i, dx, dy, mejor = null, m = 1e9, c; if (!b.length) return null;
      if (!f || !caja.contains(f) || f.tagName !== "BUTTON") { if (k === 37 || k === 39) return null; for (i = 0; i < b.length; i++) if (cuerpo.contains(b[i]) || musica() && orb.childNodes[3].contains(b[i])) return b[i]; return b[0]; }
      o = f.getBoundingClientRect();
      for (i = 0; i < b.length; i++) if (b[i] !== f && b[i].offsetWidth && !((k === 37 || k === 39) && barra.contains(f) !== barra.contains(b[i]))) { r = b[i].getBoundingClientRect(); dx = (r.left + r.right - o.left - o.right) / 2; dy = (r.top + r.bottom - o.top - o.bottom) / 2; if (k === 39 && r.left + r.right < o.right * 2 || k === 37 && r.left + r.right > o.left * 2 || k === 40 && r.top + r.bottom < o.bottom * 2 || k === 38 && r.top + r.bottom > o.top * 2) continue; c = k === 37 || k === 39 ? Math.abs(dx) + Math.abs(dy) * 4 : Math.abs(dy) * 2 + Math.abs(dx); if (c < m) { m = c; mejor = b[i]; } }
      return mejor;
    }
    function tecla(k) {
      if (!datos || k !== 13 && (k < 37 || k > 40)) return false;
      if (tiempo) { calla(); return true; }
      if (duerme(k === 13)) return true;
      if (k === 13) return false;
      if (contando) { salta(); return true; }
      toco = t(); cambio = t(); clase(); if (mus) mus.usa(); var b = busca(k);
      if (b) { b.focus(); if (b.scrollIntoViewIfNeeded) b.scrollIntoViewIfNeeded(); caja.scrollTop = 0; } else if (!musica() && V.modo === "pases" && (k === 37 || k === 39)) a(pase + (k === 39 ? 1 : -1));
      return true;
    }
    var tic = setInterval(function () {
      if (!datos) return; n++; if (dijo && t() - dijo > 6000) { dijo = 0; pon(roto, ""); } var fin = false; if (!quieta || sale) fin = late(); avisa(); if (quieta && !sale) suelta();
      if (n % 8 === 0) { clase(); ajusta(); } if (mus && n % 3 === 0) mus.tic();
      if (V.modo === "pases" && !musica() && t() - toco > 25000 && t() - raton > 6000 && t() - cambio > dura && (quieta || t() - elegida > 45000)) a(pase + 1);
      if (contando || t() - aviso < 2500) return;
      if (V.paso === "calienta" && (V.quieto || fin)) { aviso = t(); if (!V.quieto && V.ultimo) grita = 2; manda(V.quieto ? { que: "asaltos" } : { que: "asalto", i: V.i }, true); }
      else if (fin) { aviso = t(); manda(null); }
    }, 130);
    aviso = 0; baja(); if (caja.addEventListener) { caja.addEventListener("wheel", rueda, false); caja.addEventListener("mousemove", mueve, false); }
    caja.onclick = function (ev) { if (contando) return salta(); if (tiempo) return calla(); if (datos && duerme(true)) return; var x = ev.target; while (x && x !== caja) { if (x.getAttribute && x.getAttribute("data-hacer")) return pulsa(x); x = x.parentNode; } };
    return {
      recibe: function (j) {
        var antes = V && V.modo + (V.paso || ""), g; datos = j; llego = t(); desmarca(); if (!(j.quedan <= 0)) callado = false; if (!j.curso) sal = false;
        if (j.curso) habia = true; else if (abierto && habia) { abierto = false; habia = false; }
        junta(); if (grita && abierto && j.curso) { g = grita; grita = null; if (g === 1 && j.curso.nueva) cuenta(j.curso.sesion || "Cinta", j.curso.sesion ? "¡Calienta!" : "¡En marcha!"); if (g === 2) cuenta(j.curso.n, "¡Dale!"); }
        if (!cursaba !== !j.curso || j.ultimo) uso = t(); cursaba = j.curso; // algo ha pasado: que se vea bien
        if (antes !== V.modo + (V.paso || "")) { pase = 0; indice = -1; cambio = t(); sale = false; pinta(true); } else pinta(false);
        if (mus) { mus.recibe(j.musica, !!j.ultimo); clase(); }
      },
      tecla: tecla, a: a, letra: function (k) { if (musica() && k === "Escape") { mus.cierra(); return true; } return !!mus && mus.letra(k); }, tapada: musica, pase: function () { return pase; }, viva: function () { return V && V.modo !== "pases"; }, roto: function (x) { if (x || !dijo) { dijo = 0; pon(roto, x || ""); } }, abre: function () { if (datos && datos.curso) abre(true); },
      // Lo pulsado no ha llegado: se ve como estaba y se dice
      falla: function (x) { desmarca(); grita = null; if (abierto && !datos.curso) abierto = false; dice(x); },
      para: function () { vivo = false; clearInterval(tic); clearTimeout(contando); if (caja.removeEventListener) { caja.removeEventListener("wheel", rueda, false); caja.removeEventListener("mousemove", mueve, false); } caja.onclick = null; }
    };
  }
  g.PintaTele = { ahora: ahora, dibujos: function (r) { raiz = r; }, cuantos: cuantos, html: dentro, monta: monta, calma: function (ms, ya) { CALMA = ms; YA = !!ya; } };
})(window);
