/* Pinta y mueve las pantallas de la tele. Escrito a propósito en JavaScript de 2010, sin nada moderno:
   lo ejecutan tal cual las Samsung de 2015. Recibe los datos de src/lib/tele.js. */
(function (g) {
  var raiz = "/tv/fig/"; // la app la cambia para enseñar la tele desde el móvil
  var BR = [["M20.7 15.4L27.1 13.9L33.5 12.5L39.9 11.8L46.4 11.7L52.8 11.8L59.2 11.5L65.7 10.8L72.1 10.2L78.5 10.2L85 10.9L91.4 11.7L97.9 12L104.3 11.5L110.7 10.7L117.2 10.3L123.6 10.4L130.1 10.7L136.5 10.6L142.9 9.9L149.3 9L155.8 8.6L162.2 9.1L168.7 10.1L175.1 10.9L181.6 11.2L188 11.1L194.5 11.2L200.9 11.8L207.4 12.8L213.8 13.4L220.3 13.1L226.7 12.2L233.1 11.2L239.5 10.7L246 10.7L252.4 10.7L258.8 10.2L265.3 9.3L271.7 8.4L278.1 8.2L284.6 8.8L291 9.4L297.5 9.6L303.9 9L310.3 8.2L316.7 7.7L323.2 7.7L329.6 7.8L336.1 7.4L342.5 6.2L348.9 4.8L375.2 10.7L379.9 13.1L375.3 15.7L341.1 21.4L365.2 24L369.9 26.6L365.3 29.4L346 34.7L370.3 40L375 42.5L370.4 45.1L342.4 47.6L384.6 50.6L389.3 53.5L384.7 56.6L347.2 62.6L385.4 67.5L390.1 69.9L385.5 72.6L350.4 78L343.9 78.1L337.5 78.4L331.1 79.3L324.7 80.4L318.2 81.2L311.8 81L305.3 80.2L298.9 79.4L292.4 79.2L286 79.4L279.6 79.6L273.1 79.2L266.7 78.4L260.2 77.8L253.8 78L247.3 78.8L240.9 79.6L234.5 80L228 79.7L221.6 79.1L215.1 79L208.7 79.3L202.3 79.7L195.8 79.5L189.4 78.6L182.9 77.5L176.5 77L170 77.2L163.6 77.9L157.2 78.5L150.7 78.6L144.3 78.5L137.9 78.9L131.5 79.9L125 81.4L118.6 82.5L112.2 82.9L105.7 82.6L99.3 82.4L92.9 82.7L86.4 83.3L80 83.8L73.6 83.6L67.1 83L60.7 82.6L54.2 82.8L47.8 83.8L41.4 84.8L35 85.4L28.5 85.3L22.1 85.2L12.6 79.3L8 78.2L12.6 76.8L25.2 75.6L15 70.4L10.3 67.7L14.9 64.9L25.5 61.9L10.7 56.1L6 53.4L10.6 50.5L26.7 47.8L7.2 44.4L2.5 41.5L7.1 38.3L24.2 32.6L9.2 25.7L4.5 22.3L9.1 18.8ZM46.1 8.6L57.2 8.3L68.3 7.9L79.4 7.5L90.5 7.1L101.6 6.6L112.7 6.2L123.8 5.9L134.9 5.7L146 5.6L157.1 5.6L168.2 5.7L179.3 5.9L168.2 6.5L157.1 6.9L146 7.3L134.9 7.6L123.8 7.9L112.7 8L101.6 8.1L90.5 8.2L79.4 8.3L68.3 8.4L57.2 8.5ZM201.2 84.5L213.6 84.1L226.1 83.7L238.5 83.3L251 82.8L263.4 82.3L275.8 81.9L288.3 81.6L300.7 81.3L313.2 81.2L325.6 81.2L338.1 81.3L350.5 81.4L338.1 82L325.6 82.5L313.2 82.9L300.8 83.3L288.3 83.5L275.9 83.7L263.4 83.8L251 83.9L238.5 84L226.1 84.1L213.6 84.3Z","M281.2 15.5L286.4 15.3L291.7 15.1L296.9 14.8L302.2 14.5L307.4 14.2L312.7 13.9L317.9 13.7L323.2 13.6L328.5 13.6L333.7 13.7L339 13.9L344.2 14.3L339 14.7L333.7 15L328.5 15.3L323.2 15.4L318 15.5L312.7 15.6L307.5 15.6L302.2 15.5L297 15.5L291.7 15.5L286.4 15.5ZM272.4 46.6L279 46.4L285.6 46L292.3 45.6L298.9 45.2L305.5 44.8L312.1 44.5L318.8 44.2L325.4 44.1L332 44.1L338.7 44.2L345.3 44.6L352 45L345.3 45.5L338.7 46L332.1 46.3L325.5 46.6L318.8 46.7L312.2 46.7L305.6 46.7L298.9 46.6L292.3 46.6L285.6 46.5L279 46.5ZM275.9 67.3L281.3 67.1L286.8 66.7L292.2 66.3L297.6 65.9L303 65.4L308.4 65.1L313.9 64.8L319.3 64.7L324.7 64.8L330.1 65L335.6 65.4L341 66L335.6 66.6L330.2 67L324.8 67.4L319.3 67.6L313.9 67.7L308.5 67.7L303.1 67.7L297.6 67.6L292.2 67.4L286.8 67.3L281.3 67.3Z"],["M43.4 25.2L53.6 24.3L63.8 22.8L74 20.9L84.2 19.2L94.4 18.1L104.7 18L114.9 18.8L125.2 20L135.4 21L145.7 21.4L155.9 21L166.1 20.3L176.4 19.6L186.6 19.4L196.8 19.9L207.1 20.8L217.3 21.5L227.6 21.7L237.8 21L248 19.6L258.2 17.9L268.4 16.5L278.6 16L288.9 16.3L383.8 29.7L394.2 35L384 40.8L257.3 52.8L351.5 56.2L361.9 60.5L351.7 65.1L279.7 74.7L377.7 79.4L388.2 85.7L378 92.4L263.8 107.5L355.5 120.2L365.9 127.3L355.8 134.9L260.5 144.4L335.3 147.4L345.7 152.9L335.5 158.8L292.1 177.7L281.9 179.3L271.7 180L261.5 179.8L251.2 179L241 178.4L230.7 178.2L220.5 178.7L210.3 179.6L200.1 180.5L189.8 180.9L179.6 180.6L169.4 179.7L159.1 178.9L148.9 178.6L138.6 179.1L128.4 180.6L118.2 182.4L108 184.1L97.8 185.1L87.6 185.3L77.3 184.9L67.1 184.4L56.9 184.3L46.6 184.8L31.3 165.5L20.8 157.6L31 149.4L45.6 136.8L14.8 128.1L4.3 123.4L14.6 118.3L56.4 111.9L26.6 107.2L16.2 101.9L26.4 96.2L44.4 84.5L27.7 73.5L17.3 66.8L27.4 59.7L47.7 49.9L29.4 45.5L19 41.5L29.2 37.2ZM139.3 13.5L155 13L170.8 12.3L186.5 11.5L202.2 10.8L218 10L233.7 9.3L249.4 8.7L265.2 8.4L280.9 8.3L296.7 8.5L312.4 9L328.2 9.7L312.5 10.7L296.7 11.5L281 12.2L265.3 12.7L249.5 13L233.8 13.2L218 13.2L202.3 13.2L186.5 13.2L170.8 13.2L155 13.3ZM185.8 188L212.3 187.3L238.8 186.4L265.3 185.4L291.8 184.4L318.3 183.4L344.8 182.5L371.3 181.7L397.8 181.2L399.7 181.4L399.7 181.9L399.8 182.7L399.8 183.7L399.8 184.4L399.8 184.9L399.8 185.3L397.9 185.5L371.4 186.1L344.8 186.4L318.3 186.7L291.8 186.9L265.3 187.1L238.8 187.3L212.3 187.6Z","M90.8 46L108.2 45.4L125.6 44.5L142.9 43.5L160.3 42.4L177.6 41.4L195 40.4L212.4 39.8L229.8 39.4L247.2 39.4L264.5 39.9L281.9 40.7L299.4 41.8L282 43.2L264.6 44.3L247.3 45.3L229.9 45.9L212.5 46.2L195.1 46.3L177.7 46.3L160.4 46.1L143 46L125.6 45.9L108.2 45.9ZM113 105L127.6 104.3L142.2 103.4L156.8 102.3L171.3 101.1L185.9 100L200.5 99L215.1 98.3L229.7 97.9L244.3 98.1L258.9 98.8L273.5 100L288.2 101.4L273.6 103L259 104.3L244.4 105.3L229.8 105.9L215.2 106.2L200.6 106.2L186 106L171.4 105.7L156.8 105.4L142.2 105.1L127.6 104.9ZM85.6 163L102 162.4L118.3 161.6L134.6 160.6L151 159.6L167.3 158.7L183.7 157.8L200 157.1L216.4 156.8L232.7 156.8L249.1 157.2L265.5 158L281.9 159L265.5 160.3L249.2 161.4L232.8 162.2L216.5 162.8L200.1 163.1L183.8 163.2L167.4 163.2L151.1 163.1L134.7 163L118.3 162.9L102 162.8Z"]]; // dos brochazos de pintura llena, calculados con src/lib/brocha.js
  var LOGO = "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z";
  function e(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function mil(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "."); }
  function reloj(s) { s = Math.max(0, s); var r = s % 60; return Math.floor(s / 60) + ":" + (r < 10 ? "0" : "") + r; }
  function lista(l, f) { var o = ""; for (var i = 0; i < l.length; i++) o += f(l[i], i); return o; }
  function en(n) { return " en e" + Math.min(9, n); } // entra el número n
  function brocha(k) { return '<svg class="br" viewBox="0 0 400 ' + (k ? 200 : 90) + '" preserveAspectRatio="none"><path d="' + BR[k][0] + '"/><path class="hu" d="' + BR[k][1] + '"/></svg>'; }
  function boton(que, texto, clase, mas) { return '<button type="button" class="' + (clase || "") + '" data-hacer="' + e(JSON.stringify(que)) + '"' + (mas || "") + ">" + (/pri/.test(clase || "") ? brocha(0) : "") + "<span>" + texto + "</span></button>"; }
  function fig(f) { return f ? '<div class="fig" data-fig="1"><img src="' + raiz + f + '-0.svg" alt="" style="visibility:hidden"><img src="' + raiz + f + '-1.svg" alt=""></div>' : ""; }
  function dib(d, humo) { return '<svg class="fig dib" viewBox="0 -14 64 78"><path data-traza="1" d="' + e(d || "") + '"/>' + (humo ? '<g class="humo"><path d="M22 8C18 3 26 0 22 -6"/><path d="M32 6C28 1 36 -3 32 -9"/><path d="M42 8C38 3 46 0 42 -6"/></g>' : "") + "</svg>"; }
  function dos(a, b, clase) { return '<div class="dos ' + (clase || "") + '"><div class="iz">' + a + '</div><div class="de">' + b + "</div></div>"; }
  function ventana(h, clase) { return '<div class="vent ' + (clase || "") + '" data-ventana="1"><div>' + h + "</div></div>"; }
  // Una línea que se puede dar por hecha con el mando. Si no se puede, es solo una línea.
  function linea(x, h, clase) { return x.hacer ? '<button type="button" class="lin ' + clase + '" data-hacer="' + e(JSON.stringify(x.hacer)) + '">' + h + "</button>" : '<div class="lin ' + clase + '">' + h + "</div>"; }

  var P = {
    hoy: function (p) {
      var y = p.y;
      if (!y) return '<div class="solo"><h2 class="g' + en(1) + '">Por hoy, nada más</h2></div>';
      return dos('<div class="flota' + (y.fig ? "" : " grande") + '">' + (y.fig ? fig(y.fig) : dib(y.dib, y.humo)) + "</div>",
        '<p class="' + en(1) + '"><span class="marca">' + e(y.cuando) + '</span></p><h2 class="g' + (y.n.length > 20 ? " lar" : "") + en(2) + '">' + e(y.n) + '</h2><p class="sub' + en(3) + '">' + e(y.sub) + "</p>" +
        (y.hacer ? '<p class="' + en(4) + '">' + boton(y.hacer, e(y.boton), "ok") + "</p>" : "") +
        (p.luego.length ? '<div class="luego' + en(5) + '"><span>Luego</span><div class="rota" data-rota="1">' + lista(p.luego, function (i) { return "<div><i>" + e(i.hora) + "</i> <b>" + e(i.n) + "</b></div>"; }) + "</div></div>" : "") +
        (p.aviso ? '<div class="urge' + en(6) + '"><b>' + e(p.aviso.n) + "</b><br>" + e(p.aviso.sub) + "</div>" : ""), "hoy1");
    },
    dia: function (p) {
      var d = "M0 285", hasta = "M0 285", s = p.esc, i, r;
      for (i = 0; i < s.length; i++) { r = "H" + (s[i].x - 14) + "C" + s[i].x + " " + s[i].de + " " + s[i].x + " " + s[i].de + " " + s[i].x + " " + (s[i].de - 12) + "V" + (s[i].a + 12) + "C" + s[i].x + " " + s[i].a + " " + s[i].x + " " + s[i].a + " " + (s[i].x + 14) + " " + s[i].a; d += r; if (s[i].hecho) hasta += r; }
      var y = 285; for (i = 0; i < s.length; i++) if (s[i].hecho) y = s[i].a;
      var ax = p.ahora; for (i = 0; i < s.length; i++) if (s[i].hecho) ax = Math.max(ax, s[i].x + 20); hasta += "H" + Math.max(ax, 20); d += "H1000";
      return '<div class="titu"><h2 class="cifra' + en(1) + '">' + mil(p.kcal) + "<small>de " + mil(p.meta) + ' kcal</small></h2><h2 class="cifra' + en(2) + '">' + p.prot + "<small>de " + p.metaProt + ' g de proteína</small></h2></div>' +
        '<svg class="camino" viewBox="0 -30 1000 330"><path class="falta" d="' + d + '"/><path class="va" data-traza="1" d="' + hasta + '"/>' +
        lista(s, function (x, k) { return '<g transform="translate(' + (x.x + 26) + " " + (x.a - 66) + ')"><svg width="58" height="58" viewBox="0 0 64 64" class="com ' + (x.hecho ? "si" : "") + en(k + 3) + '"><path d="' + e(x.dib) + '"/></svg></g>'; }) +
        '<line class="hora1" x1="' + ax + '" x2="' + ax + '" y1="' + y + '" y2="298"/><circle class="late" cx="' + ax + '" cy="' + y + '" r="9"/></svg>' +
        ventana('<div class="cols3">' + lista(p.l, function (x, k) { return '<div class="' + en(k + 2) + '">' + linea(x, "<i>" + e(x.hora) + "</i><b>" + e(x.n) + "</b>", x.ok ? "hecho" : "") + "</div>"; }) + "</div>", "abajo");
    },
    compra: function (p) {
      if (!p.total) return '<div class="solo"><h2 class="g' + en(1) + '">No te falta nada</h2></div>';
      return '<h2 class="' + en(1) + '">Compra <small>' + p.total + (p.total === 1 ? " cosa" : " cosas") + (p.de > 1 ? ", " + p.pag + " de " + p.de : "") + '</small></h2><div class="gr">' + lista(p.l, function (x, k) { return '<div class="cel' + en(k + 2) + '">' + linea(x, '<svg viewBox="6 6 60 60">' + (x.dib || "") + "</svg><b" + (x.ya ? ' class="marca"' : "") + ">" + e(x.n) + "</b><small>" + e(x.texto) + "</small>", "") + "</div>"; }) + "</div>";
    },
    calendario: function (p) {
      return '<div class="dias">' + lista(p.dias, function (d, i) { return '<div class="dia' + en(i + 1) + '"><p' + (i ? "" : ' class="marca"') + ">" + e(d.n) + '</p><p class="num">' + d.d + "</p>" + ventana(lista(d.l, function (x) { return '<div class="cita"><i>' + e(x.hora || "Todo el día") + "</i><b" + (x.ev ? "" : ' class="fl"') + ">" + e(x.n) + "</b></div>"; }) || '<div class="cita fl">Libre</div>') + "</div>"; }) + "</div>";
    },
    entreno: function (p) {
      return dos('<div class="tras">' + brocha(1) + "</div>" + (p.fig ? fig(p.fig) : dib(p.dib)), '<p class="' + en(1) + '"><span class="tira">' + brocha(0) + "<span>" + (p.hecho ? "Hoy, hecho. " : "") + e(p.cuando) + '</span></span></p><h2 class="g' + en(2) + '">' + e(p.n) + '</h2><p class="sub' + en(3) + '">' + e(p.sub) + "</p>" +
        ventana(lista(p.l, function (x, k) { return '<div class="ej' + en(k + 3) + '"><b>' + e(x.n) + "</b><small>" + e(x.texto) + "</small></div>"; })) + (p.hacer ? boton(p.hacer, "Empezar", "pri") : ""), "ent");
    }
  };

  var M = {
    vivo: function (d) {
      var gesto = '<div class="tras">' + brocha(1) + "</div>" + fig(d.fig), ss = '<div class="ss">' + lista(d.series, function (s, i) { return '<span class="' + (s.ok ? "ok" : s.va ? "va" : "") + '">' + (s.ok ? e(s.texto) : "Serie " + (i + 1)) + "</span>"; }) + "</div>";
      if (d.fin) return dos('<h2 class="vic">Victoria</h2><p class="sub">Solo queda guardarlo.</p>' + boton({ que: "terminar" }, "Guardar entreno", "pri", " data-primero"), gesto, "viv");
      if (d.descansa > 0) return dos('<div class="aro"><svg viewBox="0 0 300 300"><circle class="pi" cx="150" cy="150" r="132"/><circle class="ga" cx="150" cy="150" r="132" data-aro="' + d.descansa + '" data-total="' + d.total + '"/></svg><div class="crono" data-resta="' + d.descansa + '">' + reloj(d.descansa) + '</div></div><p class="sub">Luego, ' + e(d.n) + '</p>' + boton({ que: "sigue" }, "Seguir ya", "pri", " data-primero"), gesto, "viv");
      var id = function (o) { o.si = d.si; o.ej = d.num; return o; };
      var num = function (k, v, u) { return '<div class="pone">' + boton(id({ que: k, mas: -1 }), "&minus;", "red", ' aria-label="Menos ' + u + '"') + '<div class="cu"><b>' + String(v).replace(".", ",") + "</b>" + u + "</div>" + boton(id({ que: k, mas: 1 }), "+", "red", ' aria-label="Más ' + u + '"') + "</div>"; };
      return dos('<p class="sub">' + e(d.sesion) + ", ejercicio " + d.num + " de " + d.de + '</p><h2 class="g">' + e(d.n) + "</h2>" + ss + (d.kg === null ? "" : num("kg", d.kg, "kg")) + num("reps", d.reps, d.unidad) + "<br>" + boton(id({ que: "hecha" }), "Serie hecha", "pri", " data-primero"), gesto + '<p class="sub truco">' + e(d.truco) + "</p>", "viv");
    },
    cinta: function (d) {
      return dos((d.fin ? "" : '<div class="tras">' + brocha(1) + '</div><div class="' + (d.parado ? "" : d.corre ? "corre" : "anda") + '">' + dib(d.dib) + "</div>"), '<h2 class="' + (d.fin ? "vic" : "g") + '">' + (d.fin ? "Victoria" : e(d.n)) + "</h2>" + (d.fin ? "" : '<div class="crono' + (d.corre ? " ro" : "") + '" ' + (d.parado ? "" : 'data-resta="' + d.quedan + '"') + ">" + reloj(d.quedan) + "</div>") + '<p class="sub">' + e(d.sub) + (d.luego ? ". " + e(d.luego) : "") + '</p><div class="tr">' + lista(d.tramos, function (t) { return '<i class="' + (t.corre ? "co" : "") + '" style="width:' + (t.s / d.total * 97) + '%"></i>'; }) + '<em style="width:' + (d.van / d.total * 100) + '%"></em></div>' +
        (d.fin ? boton({ que: "acabar" }, "Guardar", "pri", " data-primero") : boton({ que: "pausa" }, d.parado ? "Seguir" : "Pausa", "pri", " data-primero") + boton({ que: "salta" }, "Saltar tramo") + boton({ que: "acabar" }, "Terminar")), "ent");
    },
    receta: function (d) {
      var ult = d.paso >= d.de - 1;
      return dos('<div class="flota">' + dib(d.dib, true) + "</div><h3>" + e(d.n) + '</h3><p class="sub">' + e(d.cuantas) + ", " + d.min + " min</p>" + ventana(lista(d.ing, function (i) { return '<div class="ing"><b>' + e(i.n) + "</b><small>" + e(i.c) + "</small></div>"; })), '<p class="sub">Paso ' + (d.paso + 1) + " de " + d.de + '</p><h2 class="paso">' + e(d.texto) + "</h2>" + (d.crono ? "<p>" + boton({ que: "crono", min: d.crono }, d.quedan === null ? "Poner " + d.crono + " min" : d.quedan > 0 ? '<span data-resta="' + d.quedan + '">' + reloj(d.quedan) + "</span>" : "¡Tiempo!", d.quedan !== null && d.quedan <= 0 ? "ama" : "") + "</p>" : "") +
        (d.paso ? boton({ que: "paso", mas: -1 }, "Atrás") : "") + (ult ? boton({ que: "cocinado" }, "Ya está hecho", "ok", " data-primero") : boton({ que: "paso", mas: 1 }, "Siguiente", "ok", " data-primero")) + boton({ que: "salir" }, "Salir"), "rec");
    }
  };

  function musica(m) {
    return m ? '<div class="mus"><img src="' + e(m.img) + '" alt=""><div class="can"><b>' + e(m.n) + "</b><small>" + e(m.a) + '</small></div><svg class="logo" viewBox="0 0 24 24"><path d="' + LOGO + '"/></svg><div class="man">' + boton({ musica: "anterior" }, "&laquo;", "red", ' aria-label="Anterior"') + boton({ musica: m.play ? "pausa" : "sigue" }, m.play ? "Pausa" : "Suena", "red") + boton({ musica: "siguiente" }, "&raquo;", "red", ' aria-label="Siguiente"') + "</div></div>" : "";
  }
  function negro(d, i) { return d.modo === "vivo" || d.modo === "cinta" || (d.modo === "pases" && d.pases[i].t === "entreno"); }
  function cuantos(d) { return d.modo === "pases" ? d.pases.length : 1; }
  function dentro(d, i) { return d.modo === "pases" ? P[d.pases[i].t](d.pases[i]) : M[d.modo](d); }

  // --- El motor: una caja, unos datos y un mando. Lo usan la tele y la vista previa del móvil.
  function monta(caja, manda) {
    var datos = null, pase = 0, puesto = "", n = 0, desde = 0, cambio = 0, dura = 15000, toco = 0, sale = false, vivo = true, indice = -1, aviso = "";
    caja.innerHTML = '<div class="orb"><div class="cab"><span class="hora"></span><span class="fecha"></span></div><div class="arriba"></div><div class="cuerpo"></div></div><div class="pie"></div><div class="barra"></div><div class="roto"></div>';
    var orb = caja.firstChild, cab = orb.childNodes[0], arriba = orb.childNodes[1], cuerpo = orb.childNodes[2], pie = caja.childNodes[1], barra = caja.childNodes[2], roto = caja.childNodes[3];
    function foco() { var r = caja.getRootNode && caja.getRootNode(); return r && r.activeElement || document.activeElement; }
    function t() { return new Date().getTime(); }
    function pon(x, h) { if (x._h !== h) { x._h = h; x.innerHTML = h; return true; } return false; }
    function traza() { // los dibujos se dibujan solos
      var l = caja.querySelectorAll("[data-traza]"), i;
      for (i = 0; i < l.length; i++) (function (x) { var L = 0; try { L = Math.ceil(x.getTotalLength()); } catch (er) {} if (!L) return; x.style.strokeDasharray = L + " " + L; x.style.strokeDashoffset = L; x.getBoundingClientRect(); x.style.webkitTransition = "stroke-dashoffset 1.9s ease-out .15s"; x.style.transition = "stroke-dashoffset 1.9s ease-out .15s"; x.style.strokeDashoffset = 0; setTimeout(function () { x.style.strokeDasharray = ""; }, 2300); })(l[i]);
    }
    function clase() {
      var c = "tv" + (negro(datos, pase) ? " neg osc" : datos.oscuro ? " osc" : "") + (t() - toco < 25000 ? " mando" : "");
      if (caja.className !== c) caja.className = c;
      if (caja.parentNode === document.body) document.body.style.background = / osc/.test(c) ? "#0b0b0b" : "#fff";
    }
    function mide() { // cuánto dura: lo que tarde en enseñarse entera
      var v = caja.querySelectorAll("[data-ventana]"), i, m = 0; for (i = 0; i < v.length; i++) { v[i]._resto = Math.max(0, v[i].firstChild.offsetHeight - v[i].clientHeight); if (v[i]._resto < 6) v[i]._resto = 0; m = Math.max(m, v[i]._resto); }
      dura = Math.max(15000, m ? 7000 + m / (caja.offsetWidth / 1280 * 26) * 1000 : 0);
    }
    function pinta(entra) {
      if (!datos || sale) return;
      if (pase >= cuantos(datos)) pase = 0;
      var f = foco(), dentroF = f && caja.contains(f) && f.getAttribute("data-hacer"), h = dentro(datos, pase), i, b, x = null;
      clase(); pon(cab.firstChild, e(datos.hora)); pon(cab.childNodes[1], e(datos.fecha) + (datos.pausa ? ' <span class="marca">' + e(datos.pausa) + "</span>" : "")); pon(arriba, datos.ultimo ? "" : musica(datos.musica));
      pon(pie, datos.ultimo ? '<div class="toast"><b>' + e(datos.ultimo) + "</b> " + boton({ que: "deshaz" }, "Deshacer") + "</div>" : "");
      if (datos.modo === "pases") { if (entra || barra._n !== datos.pases.length + "/" + pase) { barra._n = datos.pases.length + "/" + pase; barra.innerHTML = lista(datos.pases, function (q, k) { return '<i style="width:' + (90 / datos.pases.length) + '%"><b class="' + (k < pase ? "ya" : k === pase ? "va" : "") + '"></b></i>'; }); } } else { barra.innerHTML = ""; barra._n = ""; }
      if (h === puesto && !entra) return;
      puesto = h; cuerpo.className = "cuerpo " + (datos.modo === "pases" ? datos.pases[pase].t : datos.modo) + (entra ? " entra" : ""); cuerpo.innerHTML = h; desde = t();
      if (entra) { traza(); mide(); var va = barra.querySelector(".va"); if (va) { va.style.webkitAnimationDuration = va.style.animationDuration = dura + "ms"; } } else mide();
      late();
      b = botones(); if (dentroF) { for (i = 0; i < b.length; i++) if (b[i].getAttribute("data-hacer") === dentroF) x = b[i]; if (!x && indice >= 0 && datos.modo === "pases") x = b[Math.min(indice, b.length - 1)]; }
      if (!x) x = cuerpo.querySelector("[data-primero]");
      if (x) x.focus(); caja.scrollTop = 0; cuerpo.scrollTop = 0;
    }
    function a(k) { // cambia de pantalla
      if (sale || !datos) return; sale = true; cuerpo.className += " fuera"; 
      setTimeout(function () { sale = false; pase = (k + cuantos(datos)) % cuantos(datos); cambio = t(); indice = -1; if (foco() && caja.contains(foco())) foco().blur(); pinta(true); }, 380);
    }
    function botones() { return caja.getElementsByTagName("button"); }
    function late() {
      var s = (t() - desde) / 1000, i, l = caja.querySelectorAll("[data-fig]"), uno = n % 22 < 10, x, r, fin = false;
      for (i = 0; i < l.length; i++) { x = l[i].childNodes; if (x[0].style.visibility !== (uno ? "visible" : "hidden")) { x[0].style.visibility = uno ? "visible" : "hidden"; x[1].style.visibility = uno ? "hidden" : "visible"; } }
      l = caja.querySelectorAll("[data-resta]"); for (i = 0; i < l.length; i++) { r = l[i].getAttribute("data-resta") - Math.floor(s); x = reloj(r); if (l[i].innerHTML !== x) l[i].innerHTML = x; if (l[i].className.indexOf("crono") >= 0 && (r <= 3) !== / ya/.test(l[i].className)) l[i].className = l[i].className.replace(" ya", "") + (r <= 3 ? " ya" : ""); if (r <= 0) fin = true; }
      l = caja.querySelectorAll("[data-aro]"); for (i = 0; i < l.length; i++) { r = Math.max(0, Math.min(1, (l[i].getAttribute("data-aro") - s) / l[i].getAttribute("data-total"))); l[i].style.strokeDasharray = "829.4 829.4"; l[i].style.strokeDashoffset = 829.4 * (1 - r); }
      l = caja.querySelectorAll("[data-rota]"); for (i = 0; i < l.length; i++) { x = l[i].childNodes; r = Math.floor(s / 3.4) % x.length; if (l[i]._r !== r) { l[i]._r = r; for (var k = 0; k < x.length; k++) x[k].className = k === r ? "on" : k === (r - 1 + x.length) % x.length && s > 3 ? "ido" : ""; } }
      if (t() - toco > 25000) { l = caja.querySelectorAll("[data-ventana]"); for (i = 0; i < l.length; i++) if (l[i]._resto) l[i].scrollTop = Math.min(l[i]._resto, Math.max(0, s - 3.5) * caja.offsetWidth / 1280 * 26); }
      return fin;
    }
    function pulsa(b) {
      var h = b.getAttribute("data-hacer"); if (!h) return; toco = t(); clase();
      var l = botones(), i; for (i = 0; i < l.length; i++) if (l[i] === b) indice = i;
      if (/ lin|^lin/.test(b.className)) b.className += " hecho"; else b.className += " dado";
      manda(JSON.parse(h));
    }
    function busca(k) { // el botón más cercano hacia ese lado
      var b = botones(), f = foco(), o, r, i, dx, dy, mejor = null, m = 1e9, c; if (!b.length) return null;
      if (!f || !caja.contains(f) || f.tagName !== "BUTTON") { if (k === 37 || k === 39) return null; for (i = 0; i < b.length; i++) if (cuerpo.contains(b[i])) return b[i]; return b[0]; }
      o = f.getBoundingClientRect();
      for (i = 0; i < b.length; i++) if (b[i] !== f && b[i].offsetWidth) { r = b[i].getBoundingClientRect(); dx = (r.left + r.right - o.left - o.right) / 2; dy = (r.top + r.bottom - o.top - o.bottom) / 2; if (k === 39 && r.left < o.right - 4 || k === 37 && r.right > o.left + 4 || k === 40 && r.top < o.bottom - 4 || k === 38 && r.bottom > o.top + 4) continue; c = k === 37 || k === 39 ? Math.abs(dx) + Math.abs(dy) * 4 : Math.abs(dy) * 2 + Math.abs(dx); if (c < m) { m = c; mejor = b[i]; } }
      return mejor;
    }
    function tecla(k) {
      if (!datos || k < 37 || k > 40) return false;
      toco = t(); cambio = t(); clase(); var b = busca(k);
      if (b) { b.focus(); if (b.scrollIntoViewIfNeeded) b.scrollIntoViewIfNeeded(); caja.scrollTop = 0; } else if (datos.modo === "pases" && (k === 37 || k === 39)) a(pase + (k === 39 ? 1 : -1));
      return true;
    }
    var tic = setInterval(function () {
      if (!datos) return; n++; var fin = late();
      if (n % 8 === 0) clase();
      if (datos.modo === "pases" && t() - toco > 25000 && t() - cambio > dura) a(pase + 1);
      if (fin && t() - aviso > 2500) { aviso = t(); manda(null); }
    }, 130);
    aviso = 0;
    caja.onclick = function (ev) { var x = ev.target; while (x && x !== caja) { if (x.getAttribute && x.getAttribute("data-hacer")) return pulsa(x); x = x.parentNode; } };
    return {
      recibe: function (j) { var antes = datos && datos.modo; datos = j; if (antes !== j.modo) { pase = 0; cambio = t(); sale = false; pinta(true); } else pinta(false); },
      tecla: tecla, a: a, pase: function () { return pase; }, roto: function (x) { pon(roto, x || ""); }, para: function () { clearInterval(tic); caja.onclick = null; }
    };
  }
  g.PintaTele = { dibujos: function (r) { raiz = r; }, cuantos: cuantos, html: dentro, monta: monta };
})(window);
