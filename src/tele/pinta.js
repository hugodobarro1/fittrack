/* Pinta las pantallas de la tele. Escrito a propósito en JavaScript de 2010, sin nada moderno:
   lo ejecutan tal cual las Samsung de 2015. Recibe los datos de src/lib/tele.js y devuelve HTML. */
(function (g) {
  var raiz = "/tv/fig/"; // la app la cambia para enseñar la tele desde el móvil
  function e(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function mil(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "."); }
  function reloj(s) { s = Math.max(0, s); var r = s % 60; return Math.floor(s / 60) + ":" + (r < 10 ? "0" : "") + r; }
  function lista(l, f) { var o = ""; for (var i = 0; i < l.length; i++) o += f(l[i], i); return o; }
  function boton(que, texto, clase, mas) { return '<button type="button" class="' + (clase || "") + '" data-hacer="' + e(JSON.stringify(que)) + '"' + (mas || "") + ">" + texto + "</button>"; }
  // Dos posturas dibujadas; late() enseña una u otra.
  function fig(f) { return f ? '<div class="fig" data-fig="1"><img src="' + raiz + f + '-0.svg" alt="" style="visibility:hidden"><img src="' + raiz + f + '-1.svg" alt=""></div>' : ""; }
  function dib(d) { return '<svg class="fig dib" viewBox="0 0 64 64" fill="none" stroke="#0b0b0b" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="' + e(d || "") + '"/></svg>'; }
  function dos(a, b, clase) { return '<div class="dos ' + (clase || "") + '"><div class="iz">' + a + '</div><div class="de">' + b + "</div></div>"; }

  var P = {
    hoy: function (p) {
      var y = p.y, k = Math.min(100, Math.round(p.kcal / p.meta * 100));
      return dos('<div class="arte">' + (y ? (y.fig ? fig(y.fig) : dib(y.dib)) : "") + "</div>" + (y ? '<p><span class="marca">' + e(y.cuando) + '</span></p><h2 class="g">' + e(y.n) + '</h2><p class="sub">' + e(y.sub) + "</p>" : '<h2 class="g">' + (p.pausa ? "En pausa" : "Por hoy, nada más") + "</h2>" + (p.pausa ? '<p class="sub">' + e(p.pausa) + "</p>" : "")),
        "<h3>Luego</h3><ul>" + (lista(p.luego, function (i) { return "<li><i>" + e(i.hora) + "</i><b>" + e(i.n) + "</b></li>"; }) || "<li>Nada más por hoy</li>") + "</ul>" +
        (p.aviso ? '<div class="urge"><b>' + e(p.aviso.n) + "</b><br>" + e(p.aviso.sub) + "</div>" : "") +
        (p.pausa ? "" : '<div class="kcal"><b>' + mil(p.kcal) + "</b> de " + mil(p.meta) + ' kcal<div class="linea"><div style="width:' + k + '%"></div></div>' + p.prot + " de " + p.metaProt + " g de proteína</div>"));
    },
    compra: function (p) {
      if (!p.total) return '<h2 class="g centro">No te falta nada</h2>';
      var n = p.l.length > 10 ? 3 : p.l.length > 5 ? 2 : 1, por = Math.ceil(p.l.length / n), o = "";
      for (var c = 0; c < n; c++) o += '<div class="col" style="width:' + (100 / n) + '%"><ul class="gr">' + lista(p.l.slice(c * por, (c + 1) * por), function (x) { return "<li>" + (x.dib ? '<svg viewBox="6 6 60 60">' + x.dib + "</svg>" : "") + "<b" + (x.ya ? ' class="marca"' : "") + ">" + e(x.n) + "</b> <small>" + e(x.texto) + "</small></li>"; }) + "</ul></div>";
      return '<h2>Compra <small>' + p.total + (p.total === 1 ? " cosa" : " cosas") + '</small></h2><div class="cols">' + o + "</div>" + (p.total > p.l.length ? '<p class="sub">Y ' + (p.total - p.l.length) + " más en el móvil</p>" : "");
    },
    calendario: function (p) {
      return '<h2>Calendario</h2><div class="cols">' + lista(p.dias, function (d, i) { return '<div class="col dia" style="width:20%"><p' + (i ? "" : ' class="marca"') + ">" + e(d.n) + '</p><p class="num">' + d.d + "</p><ul>" + (lista(d.l, function (x) { return "<li><i>" + e(x.hora || "Todo el día") + "</i><b" + (x.ev ? "" : ' class="fl"') + ">" + e(x.n) + "</b></li>"; }) || '<li class="fl">Libre</li>') + (d.mas ? "<li>y " + d.mas + " más</li>" : "") + "</ul></div>"; }) + "</div>";
    },
    entreno: function (p) {
      return dos((p.fig ? fig(p.fig) : dib(p.dib)), '<p><span class="marca">' + e(p.cuando) + "</span>" + (p.hecho ? ' <span class="sub">El de hoy, hecho</span>' : "") + '</p><h2 class="g">' + e(p.n) + "</h2>" + (p.hacer && p.l.length ? "" : '<p class="sub">' + e(p.sub) + "</p>") + "<ul>" + lista(p.l, function (x) { return "<li><b>" + e(x.n) + '</b><small class="dcha">' + e(x.texto) + "</small></li>"; }) + "</ul>" + (p.hacer ? boton(p.hacer, "Empezar", "pri") : ""), "ent");
    }
  };

  var M = {
    vivo: function (d) {
      var cab = '<p class="sub">' + e(d.sesion) + ", ejercicio " + d.num + " de " + d.de + "</p>", ss = '<div class="ss">' + lista(d.series, function (s, i) { return '<span class="' + (s.ok ? "ok" : s.va ? "va" : "") + '">' + (s.ok ? e(s.texto) : "Serie " + (i + 1)) + "</span>"; }) + "</div>";
      if (d.fin) return dos('<h2 class="g">Terminado</h2><p class="sub">Solo queda guardarlo.</p>' + boton({ que: "terminar" }, "Guardar entreno", "pri", " data-primero"), fig(d.fig), "viv");
      if (d.descansa > 0) return dos('<p class="sub">Descansa</p><div class="crono" data-resta="' + d.descansa + '">' + reloj(d.descansa) + '</div><p class="sub">Luego, ' + e(d.n) + '</p>' + boton({ que: "sigue" }, "Seguir ya", "pri", " data-primero"), fig(d.fig), "viv");
      var id = function (o) { o.si = d.si; o.ej = d.num; return o; };
      var num = function (k, v, u) { return '<div class="pone">' + boton(id({ que: k, mas: -1 }), "&minus;", "red", ' aria-label="Menos ' + u + '"') + "<span><b>" + String(v).replace(".", ",") + "</b>" + u + "</span>" + boton(id({ que: k, mas: 1 }), "+", "red", ' aria-label="Más ' + u + '"') + "</div>"; };
      return dos(cab + '<h2 class="g">' + e(d.n) + "</h2>" + ss + (d.kg === null ? "" : num("kg", d.kg, "kg")) + num("reps", d.reps, d.unidad) + "<br>" + boton(id({ que: "hecha" }), "Serie hecha", "pri", " data-primero"), fig(d.fig) + '<p class="sub truco">' + e(d.truco) + "</p>", "viv");
    },
    cinta: function (d) {
      return dos((d.fin ? "" : dib(d.dib)), '<h2 class="g"><span class="' + (d.corre && !d.fin ? "marca" : "") + '">' + e(d.n) + "</span></h2>" + (d.fin ? "" : '<div class="crono" ' + (d.parado ? "" : 'data-resta="' + d.quedan + '"') + ">" + reloj(d.quedan) + "</div>") + '<p class="sub">' + e(d.sub) + (d.luego ? ". " + e(d.luego) : "") + '</p><div class="tr">' + lista(d.tramos, function (t) { return '<i class="' + (t.corre ? "co" : "") + '" style="width:' + (t.s / d.total * 97) + '%"></i>'; }) + '<em style="width:' + (d.van / d.total * 100) + '%"></em></div>' +
        (d.fin ? boton({ que: "acabar" }, "Guardar", "pri", " data-primero") : boton({ que: "pausa" }, d.parado ? "Seguir" : "Pausa", "pri", " data-primero") + boton({ que: "salta" }, "Saltar tramo") + boton({ que: "acabar" }, "Terminar")), "ent");
    },
    receta: function (d) {
      var ult = d.paso >= d.de - 1;
      return dos(dib(d.dib) + "<h3>" + e(d.n) + '</h3><p class="sub">' + e(d.cuantas) + ", " + d.min + " min</p><ul>" + lista(d.ing, function (i) { return "<li><b>" + e(i.n) + '</b><small class="dcha">' + e(i.c) + "</small></li>"; }) + "</ul>", '<p class="sub">Paso ' + (d.paso + 1) + " de " + d.de + '</p><h2 class="paso">' + e(d.texto) + "</h2>" + (d.crono ? "<p>" + boton({ que: "crono", min: d.crono }, d.quedan === null ? "Poner " + d.crono + " min" : d.quedan > 0 ? '<span data-resta="' + d.quedan + '">' + reloj(d.quedan) + "</span>" : "¡Tiempo!", d.quedan !== null && d.quedan <= 0 ? "ama" : "") + "</p>" : "") +
        (d.paso ? boton({ que: "paso", mas: -1 }, "Atrás") : "") + (ult ? boton({ que: "cocinado" }, "Ya está hecho", "pri", " data-primero") : boton({ que: "paso", mas: 1 }, "Siguiente", "pri", " data-primero")) + boton({ que: "salir" }, "Salir"), "rec");
    }
  };

  g.PintaTele = {
    reloj: reloj,
    dibujos: function (r) { raiz = r; },
    cuantos: function (d) { return d.modo === "pases" ? d.pases.length : 1; },
    html: function (d, i) {
      var pases = d.modo === "pases", c = pases ? P[d.pases[i].t](d.pases[i]) : M[d.modo](d);
      return '<div class="cab"><span class="hora">' + e(d.hora) + "</span>" + e(d.fecha) + '</div><div class="cuerpo ' + (pases ? d.pases[i].t : d.modo) + '">' + c + "</div>" + (pases ? '<div class="puntos">' + lista(d.pases, function (p, k) { return '<i class="' + (k === i ? "va" : "") + '"></i>'; }) + "</div>" : "");
    },
    // Mueve la figura y los relojes. Se llama cada 130 ms, y no hace falta más para que se entienda el gesto.
    late: function (caja, n, desde) {
      var f = caja.querySelectorAll("[data-fig]"), i, uno = n % 22 < 10;
      for (i = 0; i < f.length; i++) { var h = f[i].childNodes; if (h[0].style.visibility !== (uno ? "visible" : "hidden")) { h[0].style.visibility = uno ? "visible" : "hidden"; h[1].style.visibility = uno ? "hidden" : "visible"; } }
      var r = caja.querySelectorAll("[data-resta]"), s = Math.floor((new Date().getTime() - desde) / 1000), acaba = false;
      for (i = 0; i < r.length; i++) { var x = r[i].getAttribute("data-resta") - s, t = reloj(x); if (r[i].innerHTML !== t) r[i].innerHTML = t; if (x <= 0) acaba = true; }
      return acaba;
    }
  };
})(window);
