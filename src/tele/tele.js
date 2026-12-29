/* La página de la tele: se une con un código, pide los datos al servidor y se los da a pinta.js, que es quien las mueve. JavaScript de 2010 a propósito. */
(function () {
  var raiz = document.getElementById("tv"), casa = null, datos = null, vista = null, fallos = 0, pidiendo = false, ultima = 0;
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

  function une() {
    pide("casa", { accion: "codigo" }, function (c) {
      mensaje("En el móvil, entra en Ajustes, Tus teles, y escribe este número", '<div class="codigo">' + c.codigo.slice(0, 3) + " " + c.codigo.slice(3) + "</div>");
      (function mira() {
        setTimeout(function () { pide("casa", { accion: "esperar", codigo: c.codigo, secreto: c.secreto }, function (r) { if (r.casa) { casa = r.casa; guarda("casa", casa); mensaje("Unida"); trae(); } else mira(); }, function (m) { if (m === "codigo-caducado") une(); else mira(); }); }, 3000);
      })();
    }, function (m) { mensaje(m === "falta-almacen" ? "La app aún no está encendida del todo" : "No hay conexión. Lo intento otra vez"); setTimeout(une, 15000); });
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
    pidiendo = true; ultima = ahora();
    pide("tele", { casa: casa, hacer: hacer || null }, recibe, function (m) { pidiendo = false; if (m === "casa-no-existe") { guarda("casa", ""); casa = null; datos = null; if (vista) vista.para(); vista = null; return une(); } fallos++; if (!datos) mensaje("No hay conexión. Lo intento otra vez"); else if (fallos > 2) vista.roto("Sin conexión. Enseño lo último que sé"); });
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
  setInterval(function () { var t = ahora() - ultima; if (casa && t > (!datos ? 15000 : vista && vista.viva() ? 4000 : 20000)) trae(); }, 1000);
  casa = lee("casa");
  if (casa) trae(); else une();
})();
