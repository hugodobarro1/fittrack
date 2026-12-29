/* La página de la tele: se une con un código, pide los datos al servidor y pasa las pantallas. JavaScript de 2010 a propósito. */
(function () {
  var raiz = document.getElementById("tv"), casa = null, datos = null, pase = 0, cambio = 0, desde = 0, n = 0, fallos = 0, pidiendo = false, ultima = 0, DURA = 14000;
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
  function pinta() {
    var f = document.activeElement, q = f && f.getAttribute && f.getAttribute("data-hacer");
    if (pase >= PintaTele.cuantos(datos)) pase = 0;
    raiz.className = datos.oscuro ? "tv osc" : "tv"; document.body.style.background = datos.oscuro ? "#0b0b0b" : "#fff";
    raiz.innerHTML = PintaTele.html(datos, pase) + (fallos > 2 ? '<div class="roto">Sin conexión. Enseño lo último que sé</div>' : "");
    var b = raiz.getElementsByTagName("button"), i, pon = null;
    for (i = 0; i < b.length; i++) { if (q && b[i].getAttribute("data-hacer") === q) { pon = b[i]; break; } if (b[i].getAttribute("data-primero") !== null) pon = pon || b[i]; }
    if (pon) pon.focus();
  }
  function recibe(j) {
    pidiendo = false; fallos = 0;
    if (datos && datos.ver !== j.ver) return location.reload();
    var antes = datos && datos.modo; datos = j; desde = ahora();
    if (antes !== j.modo) { pase = 0; cambio = ahora(); }
    pinta();
  }
  function trae(hacer) {
    if (pidiendo && !hacer) return;
    pidiendo = true; ultima = ahora();
    pide("tele", { casa: casa, hacer: hacer || null }, recibe, function (m) { pidiendo = false; if (m === "casa-no-existe") { guarda("casa", ""); casa = null; datos = null; return une(); } fallos++; if (datos) pinta(); else mensaje("No hay conexión. Lo intento otra vez"); });
  }
  function toca(b) { var h = b.getAttribute("data-hacer"); if (h) { b.style.opacity = 0.5; trae(JSON.parse(h)); } }
  document.onclick = function (ev) { var t = (ev || window.event).target; while (t && t !== document) { if (t.getAttribute && t.getAttribute("data-hacer")) return toca(t); t = t.parentNode; } };
  // El mando: las flechas van de botón en botón y, si no hay, pasan de pantalla.
  document.onkeydown = function (ev) {
    ev = ev || window.event; var k = ev.keyCode, d = k === 39 || k === 40 ? 1 : k === 37 || k === 38 ? -1 : 0, b = raiz.getElementsByTagName("button"), i, a = -1;
    if (!d || !datos) return;
    for (i = 0; i < b.length; i++) if (b[i] === document.activeElement) a = i;
    if (datos.modo === "pases" && (k === 39 || k === 37)) { pase = (pase + d + datos.pases.length) % datos.pases.length; cambio = ahora(); pinta(); }
    else if (b.length) b[(a + d + b.length) % b.length].focus();
    if (ev.preventDefault) ev.preventDefault();
  };
  setInterval(function () {
    if (!datos) { if (casa && ahora() - ultima > 15000) trae(); return; }
    n++;
    var fin = PintaTele.late(raiz, n, desde), vivo = datos.modo !== "pases", t = ahora();
    if (fin && t - ultima > 2500 || t - ultima > (vivo ? 4000 : 30000)) trae();
    if (!vivo && t - cambio > DURA) { cambio = t; pase = (pase + 1) % datos.pases.length; pinta(); }
  }, 130);
  casa = lee("casa");
  if (casa) trae(); else une();
})();
