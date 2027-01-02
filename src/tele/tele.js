/* La página de la tele: se une con un código, pide los datos al servidor y se los da a pinta.js, que es quien las mueve. JavaScript de 2010 a propósito. */
(function () {
  var raiz = document.getElementById("tv"), casa = null, datos = null, vista = null, fallos = 0, pidiendo = false, ultima = 0, turno = 0, visto = 0, sola = 0;
  function ahora() { return new Date().getTime(); }
  function guarda(k, v) { try { localStorage.setItem(k, v); } catch (e) {} var a = "; path=/tv; max-age=" + (v ? 31536000 * 3 : 0) + (location.protocol === "https:" ? "; secure" : ""); document.cookie = k + "=" + v + a; }
  function lee(k) { var v = null; try { v = localStorage.getItem(k); } catch (e) {} if (v) return v; var m = document.cookie.match(new RegExp("(?:^|; )" + k + "=([^;]+)")); return m ? m[1] : null; }
  function pide(ruta, cuerpo, bien, mal) {
    var x = new XMLHttpRequest(), hecho = false;
    x.open("POST", "/api/" + ruta, true); x.setRequestHeader("Content-Type", "application/json");
    var t = setTimeout(function () { if (!hecho) { hecho = true; x.abort(); mal("sin-red"); } }, 20000);
    x.onreadystatechange = function () { if (x.readyState !== 4 || hecho) return; hecho = true; clearTimeout(t); var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} if (x.status === 200 && j) bien(j); else mal(j && j.error || "sin-red"); };
    x.send(JSON.stringify(cuerpo));
  }
  function mensaje(t, s) { raiz.innerHTML = '<div class="unir"><p class="sub">' + t + "</p>" + (s || "") + "</div>"; }

  // Sale en el móvil sin escribir nada si está en la misma wifi; si no, con la cámara. Recargar la página no cambia el número.
  function une() {
    var p = null; try { p = JSON.parse(lee("par")); } catch (e) {}
    if (p && p.codigo && p.fin > ahora() + 60000) return ensena(p);
    pide("casa", { accion: "codigo", que: "tele" }, function (c) { c.fin = ahora() + c.dura * 1000; try { localStorage.setItem("par", JSON.stringify(c)); } catch (e) {} ensena(c); }, function (m) { mensaje(m === "falta-almacen" ? "La app aún no está encendida del todo" : m === "prueba-otra-vez" ? "Un momento" : "No hay conexión. Lo intento otra vez"); setTimeout(une, 15000); });
  }
  function olvida() { try { localStorage.removeItem("par"); } catch (e) {} }
  function ensena(c) {
    var q = c.qr, n = c.codigo.slice(0, 3) + " " + c.codigo.slice(3);
    raiz.innerHTML = '<div class="unir dos"><div class="iz"><h2>Abre Hoy en tu móvil y di que sí</h2><p class="sub">Comprueba que pone este número</p><div class="codigo">' + n + "</div></div>" +
      (q ? '<div class="de"><div class="qr"><svg viewBox="-3 -3 ' + (q.n + 6) + " " + (q.n + 6) + '"><path d="' + q.d + '"/></svg></div><p class="sub">¿No te sale? Apunta aquí con la cámara del móvil</p></div>' : "") + "</div>";
    sola = sola || ahora(); // recién puesta pregunta a menudo; si a los diez minutos nadie la ha unido, con más calma
    (function mira() {
      setTimeout(function () { pide("casa", { accion: "esperar", codigo: c.codigo, secreto: c.secreto }, function (r) { if (r.casa) { olvida(); sola = 0; casa = r.casa; guarda("casa", casa); mensaje("Unida"); trae(); } else mira(); }, function (m) { if (m === "codigo-caducado") { olvida(); une(); } else mira(); }); }, ahora() - sola > 600000 ? 10000 : 2500);
    })();
  }
  function recibe(j) {
    pidiendo = false; fallos = 0;
    if (datos && datos.ver !== j.ver) return location.reload();
    datos = j; if (!vista) vista = PintaTele.monta(raiz, trae, function (que, bien, mal) { que.casa = casa; pide("spotify", que, bien, mal); });
    vista.roto(""); vista.recibe(j);
  }
  // `hacer`: lo que se ha pulsado con el mando, o nada para solo preguntar
  function trae(hacer) {
    if (pidiendo && !hacer) return;
    var yo = ++turno; pidiendo = true; ultima = ahora(); // una respuesta vieja que llega tarde no pisa a la nueva
    pide("tele", { casa: casa, hacer: hacer || null }, function (j) { if (yo < visto) return; visto = yo; recibe(j); }, function (m) { if (yo < visto) return; pidiendo = false; if (m === "casa-no-existe") { guarda("casa", ""); casa = null; datos = null; if (vista) vista.para(); vista = null; return une(); } fallos++; if (!datos) mensaje("No hay conexión. Lo intento otra vez"); else { if (hacer) vista.repite(); if (fallos > 2) vista.roto("Sin conexión. Enseño lo último que sé"); } }); // lo que no se ha guardado no se queda tachado
  }
  // Pantalla completa: los navegadores solo la dan si se pulsa algo, así que vale cualquier botón. Si esta tele no la tiene, no se dice nada.
  var D = document, H = D.documentElement, llena = H.requestFullscreen || H.webkitRequestFullscreen || H.webkitRequestFullScreen || H.mozRequestFullScreen || H.msRequestFullscreen, pista = D.getElementById("entera"), nones = 0;
  function entera() { return !!(D.fullscreenElement || D.webkitFullscreenElement || D.webkitCurrentFullScreenElement || D.mozFullScreenElement || D.msFullscreenElement) || window.innerHeight >= screen.height - 2; }
  function avisa() { pista.style.display = llena && nones < 2 && !entera() ? "block" : "none"; pista.style.fontSize = raiz.style.fontSize; }
  function agranda() {
    if (!llena || nones > 1 || entera()) return;
    try { var p = llena.call(H); if (p && p["catch"]) p["catch"](function () {}); } catch (e) {}
    setTimeout(function () { if (entera()) nones = 0; else nones++; avisa(); }, 1500);
  }
  D.addEventListener("click", agranda, true);
  // Con el puntero, tocar el borde izquierdo o el derecho pasa de pantalla
  raiz.addEventListener("click", function (ev) {
    var x = ev.target, w = window.innerWidth; while (x && x !== raiz) { if (x.tagName === "BUTTON") return; x = x.parentNode; }
    if (vista && !vista.viva() && !vista.tapada() && (ev.clientX < w * .14 || ev.clientX > w * .86)) vista.a(vista.pase() + (ev.clientX < w / 2 ? -1 : 1));
  }, false);
  D.onkeydown = function (ev) { ev = ev || window.event; if (ev.keyCode === 13 || ev.keyCode > 36 && ev.keyCode < 41) agranda(); if (vista && (vista.tecla(ev.keyCode) || !ev.ctrlKey && !ev.metaKey && vista.letra(ev.key)) && ev.preventDefault) ev.preventDefault(); };
  setInterval(avisa, 1000);
  setInterval(function () { var t = ahora() - ultima; if (casa && (t < 0 || t > (!datos ? 15000 : vista && vista.viva() ? 4000 : 20000))) trae(); }, 1000);
  casa = lee("casa");
  if (casa) trae(); else une();
})();
