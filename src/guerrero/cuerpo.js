// El guerrero en movimiento: pasea, mira de reojo, pega y lanza la bola de ki. No sabe nada de la app: solo recibe órdenes.
// Unidades: «celdas» = píxeles del dibujo, con el origen entre los pies. c = lo que mide una celda en píxeles de CSS.
import H from "./hoja.json";
import { motor } from "./ki.js";

const FPS = 24, ALTO = 240, PASO = 185 / 26, MEDIO = 92.5, PALETA = ["#ffffff", "#c9f3ff", "#74d8ff", "#2f8cff", "#1a55e0", "#1230a0", "#0a1a5c", "#0b0b0b", "#3b3d45", "#8b8f9a", "#d6d8dd"];
const PASEA = false; // el perfil del andar se está redibujando: mientras, cambia de sitio con teletransporte
const azar = (a, b) => a + Math.random() * (b - a), entre = (a, x, b) => Math.max(a, Math.min(b, x));

export async function carga(url) {
  const i = new Image(); i.src = url; await i.decode();
  // En oscuro lleva un reborde gris azulado de una celda, para que no se pierda sobre el negro
  const o = document.createElement("canvas"), q = o.getContext("2d"); o.width = i.width; o.height = i.height;
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.drawImage(i, x, y);
  q.globalCompositeOperation = "source-in"; q.fillStyle = "#606e96"; q.fillRect(0, 0, o.width, o.height); q.globalCompositeOperation = "source-over"; q.drawImage(i, 0, 0);
  return [i, o];
}
export function dibuja(q, hoja, id, x, y, n) { const [a, b, w, h, dx, dy] = H.B[id]; q.drawImage(hoja, a, b, w, h, Math.round(x + dx * n), Math.round(y + dy * n), w * n, h * n); }
// Cuántos píxeles de pantalla ocupa cada uno del dibujo: siempre enteros, salvo en pantallas de poca densidad
export const escala = (d, alto = 90) => [0.5, 1, 2, 3].reduce((m, n) => (Math.abs((ALTO * n) / d - alto) < Math.abs((ALTO * m) / d - alto) ? n : m));

export function crea(lienzo, ef, hojas, op) {
  const g = lienzo.getContext("2d"); let W = 0, A = 0, d = 1, n = 1, c = 1, GX = 1, pxf = 0, px = 0, M, cel = 1, lentos = 0, vivo = true, id = 0, antes = 0, resto = 0, tk = 0, respi = 0, sucio = true, pintado = "";
  let listo = false, mov = null, accion = null, ojeo = null, ocio = 12, turno = 0, rastro = null, bolas = [], roto = null, puno = null, zona = null, toque = null, tem = -99;
  const calma = matchMedia("(prefers-reduced-motion:reduce)"), oscuro = () => document.documentElement.matches(".oscuro,.pelea"), cabe = (x) => entre(84, x, GX - 84), rango = () => op.rango().map((v) => v * GX);

  function mide() {
    const x = GX > 1 ? pxf / GX : op.rango()[0] + Math.min(0.12, op.rango()[1] - op.rango()[0]); d = devicePixelRatio || 1; W = lienzo.clientWidth; A = lienzo.clientHeight; if (!W) return; n = escala(d); c = n / d; GX = W / c;
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(A * d); g.imageSmoothingEnabled = n < 1; pxf = px = Math.round(cabe(x * GX)); mov = null; sucio = true; if (listo && !op.vivo()) pxf = px = Math.round(huecos()[0].X);
  }
  const ro = new ResizeObserver(mide); ro.observe(lienzo); mide();

  // ── andar: gira, da los pasos justos y vuelve a mirar de frente
  function ir(X) { X = cabe(X); if (Math.abs(X - pxf) < MEDIO * 0.55) return false; if (!PASEA) { salta(X); accion = { L: [["", [-2], 2]], i: 0, j: 0 }; ojeo = { t: tk + 16, lado: X < pxf ? -1 : 1 }; return true; } mov = { f: "sale", lado: X < pxf ? -1 : 1, X, i: -1, j: 0, k: 6, n: 0 }; return true; }
  // teletransporte: la copia azul se queda donde estaba y él ya está en X
  function salta(X) { X = Math.round(X); rastro = { t: tk - 2, x: px, lado: X < pxf ? "-1" : "1" }; pxf = px = X; }
  function anda() {
    const m = mov, G = H.giro[m.lado];
    if (m.f === "sale") { if (++m.j >= (m.i < 0 ? 3 : G[m.i][1])) { m.j = 0; if (++m.i >= G.length) { const q = (m.X - pxf) * m.lado; m.n = Math.max(0, Math.round(q / MEDIO)); m.f = "anda"; m.k = 7; if (m.n) { pxf -= m.lado * 4; px = Math.round(pxf); } else { m.f = "entra"; m.i = G.length - 1; } } } }
    else if (m.f === "anda") { if (m.n <= 1 && (m.q = (m.q || 0) + 1) % 4 === 0) return; m.k = (m.k + 1) % 26; pxf += m.lado * PASO; px = Math.round(pxf); if (m.k === 7 || m.k === 20) { m.n--; if (m.n <= 0) { pxf += m.lado * 4; px = Math.round(pxf); m.f = "entra"; m.i = G.length - 1; m.j = 0; } } }
    else { if (++m.j >= G[m.i][1]) { m.j = 0; m.i--; if (m.i < 0) { ojeo = { t: tk + 7, lado: m.lado }; mov = null; respi = 0; } } }
  }
  // ── lo que hace cuando nadie toca
  // Lo que hay en la franja donde se pone: botones, campos, el aviso de «Deshacer» y los textos, cada uno con lo que molesta taparlo
  // Dónde está el aviso de «Deshacer», o dónde va a salir. Va siempre centrado: su medida engaña mientras entra.
  const aviso = (previsto) => { const a = lienzo.parentElement?.querySelector(".mensaje>div"); if (!a && (!previsto || op.vivo())) return null; const S = suelo(), m = S.x + W / 2, l = (a?.offsetWidth || 250) / 2; return { left: m - l, right: m + l, top: S.y - 80, bottom: S.y - 24, width: 2 * l }; };
  function mapa(previsto) {
    const S = suelo(), y0 = S.y - ALTO * c, L = [], mete = (r, v) => { if (r.width && r.bottom > y0 && r.top < S.y) L.push([(r.left - S.x) / c, (r.right - S.x) / c, (S.y - r.bottom) / c, (S.y - r.top) / c, v]); }, raiz = lienzo.parentElement; if (!raiz) return L; const av = aviso(previsto); if (av) mete(av, 12);
    for (const e of raiz.querySelectorAll("main :is(button,a,input,textarea,select,summary,[role=switch],svg,img,canvas)")) { const r = e.getBoundingClientRect(); mete(r, e.ownerSVGElement ? 0 : /svg|img|canvas/i.test(e.tagName) ? 4 : r.width < 150 ? 10 : 1.5); if (e.placeholder && !e.value && r.width) { const s = getComputedStyle(e); g.save(); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; mete({ left: r.left, right: r.left + parseFloat(s.paddingLeft) + g.measureText(e.placeholder).width, top: r.top, bottom: r.bottom, width: 1 }, 4); g.restore(); } }
    const w = document.createTreeWalker(raiz.querySelector("main") || raiz, 4), R = document.createRange();
    for (let t; (t = w.nextNode()); ) { if (!t.data.trim()) continue; const q = t.parentElement.getBoundingClientRect(); if (q.bottom < y0 || q.top > S.y) continue; R.selectNodeContents(t); for (const r of R.getClientRects()) mete(r, 4); }
    return L;
  }
  // Cuánto molesta parado en X: 0 es un hueco libre
  const CUERPO = [[-54, 52, 0, 150], [-40, 44, 150, 238]];
  const tapa = (X, L) => L.reduce((v, [a, b, y, z, k]) => v + CUERPO.reduce((m, [p, q, i, j]) => m + (Math.max(0, Math.min(b, X + q) - Math.max(a, X + p)) * Math.max(0, Math.min(z, j) - Math.max(y, i))) / 9000, 0) * k, 0);
  // Los sitios de la pantalla, del que menos molesta al que más
  const huecos = (L = mapa()) => { const [a, b] = rango(), N = 17; return Array.from({ length: N }, (_, i) => cabe(a + ((b - a) * i) / (N - 1))).map((X) => ({ X, v: tapa(X, L) })).sort((m, n) => m.v - n.v); };
  function solo() {
    const k = turno++ % 4; ocio = Math.round(azar(60, 130));
    if (!op.vivo()) { const L = mapa(), H = huecos(L), aqui = tapa(pxf, L), buenos = H.filter((m) => m.v <= H[0].v + 0.15); if (aqui > H[0].v + 0.3 && ir(H[0].X)) return; if (!op.quieto() && (k === 0 || (k === 2 && PASEA))) { const m = buenos.filter((m) => Math.abs(m.X - pxf) > 170); if (m.length && ir(m[(Math.random() * m.length) | 0].X)) return; } }
    if (k === 3) mira(); else ojeo = { t: tk + 30, lado: Math.random() < 0.5 ? -1 : 1 };
  }
  const mira = () => { accion = { L: H.reojo.map(([f, t]) => ["", [f], t]), i: 0, j: 0 }; };

  // ── ataques. Del toque al impacto, menos de medio segundo: en la app las cargas van recortadas; los dibujos son los mismos.
  let pega = 0; const PUNO = H.puno.app.map(([f, t, fase]) => [fase === "sale" ? "sale" : fase === "golpe" && !pega++ ? "pega" : "", [f], t]);
  const TIRO = (L) => { let k = 0; return L.filter((e, i) => i > 0 && !(e[0] === "tira" && k++ === 0)).map((e, i) => (i === 2 ? [e[0], e[1], 2, e[3]] : e)); };
  // ÚNICO sitio donde se decide cómo llega y con qué pega. Aquí se añaden variantes por distancia o al azar.
  function elige(q) {
    const S = suelo(), alto = (S.y - q.y) / c, x = (q.x - S.x) / c, X = x - H.puno.toca[0], r = q.r, hy = S.y + H.puno.toca[1] * c;
    const av = aviso(true), tope = av && av.bottom > S.y - ALTO * c ? (av.left - S.x) / c - 54 : 1e9; // el aviso se tiene que leer: él se pone a su izquierda
    if (q.en && M) {
      if (r && r.width >= 70 && r.top < hy - 4 && r.bottom > hy + 4 && X >= 60) { const Z = tope > 84 ? Math.min(X, tope) : X; q.x = S.x + (Z + H.puno.toca[0]) * c; return { golpe: "puno", llega: Math.abs(Z - pxf) > 30 ? "tp" : "", X: Z }; }
      if (alto > ALTO * 0.6) { const L = op.vivo() ? null : mapa(true), m = L && huecos(L)[0], ya = !m || (!mov && tapa(pxf, L) <= m.v + 0.3); return { golpe: "tiro", llega: ya ? "" : "tp", X: ya ? pxf : m.X }; }
    }
    const Y = Math.max(84, Math.min(pxf, GX - 170, tope)); return { golpe: "puno", llega: mov || Math.abs(Y - pxf) > 30 ? "tp" : "", X: Y, aire: true };
  }
  const libre = () => !(accion?.ataque && !accion.dado) && !bolas.some((b) => tk - b.t < b.d);
  function ataca(q) {
    const P = elige(q), L = []; entero(); ojeo = null;
    if (P.llega === "tp") { salta(P.X); L.push(["", [-2], 2]); }
    mov = null;
    if (P.golpe === "puno") { accion = { L: [...L, ...PUNO.slice(L.length * 2)], i: 0, j: 0, ataque: true, q2: P.aire ? null : q }; puno = null; return; }
    const S = suelo(), hx = (q.x - S.x) / c - px, lado = hx < 0 ? -1 : 1, a = (Math.atan2((S.y - q.y) / c - 158, Math.abs(hx) - Math.min(24, Math.abs(hx))) * 180) / Math.PI, gr = a < 15 ? 0 : a < 45 ? 30 : 60;
    accion = { L: [...L, ...TIRO(H.tiro[lado + "," + gr])], i: 0, j: 0, lado, gr, q, tc: null, ataque: true };
  }
  // Si le tocan a él, no está: teletransporte, copia azul y mirada
  function esquiva() {
    const sitio = (l) => (l > 0 ? pxf > 126 && GX - pxf > 245 : pxf > 243 && GX - pxf > 129), l = sitio(1) && (!sitio(-1) || Math.random() < 0.5) ? 1 : sitio(-1) ? -1 : 0; if (!l) return mira();
    rastro = { t: tk, x: px, lado: String(l), letras: true }; accion = { L: H.tp[l].el.map(([f, t, x]) => ["", [f < 0 ? -2 : f], t, null, x]), i: 0, j: 0, x0: pxf }; pxf = px; ocio = 150;
  }
  // Cambia de pantalla, desliza o toca otra cosa: se acaba el numerito en el acto
  function corta(todo) { entero(); bolas = bolas.filter((b) => !todo && tk - b.t < b.d); if (todo) { puno = null; rastro = null; if (accion) { accion = null; respi = 0; } } }
  const suelo = () => { const r = lienzo.getBoundingClientRect(); return { x: r.left, y: r.bottom - 1 }; };
  // La mano, en píxeles de la pantalla
  const mano = (p) => { const S = suelo(); return [S.x + (px + p[0]) * c, S.y + p[1] * c]; };
  function suelta() {
    const { lado, gr, q } = accion, a = (gr * Math.PI) / 180, p = mano(accion.L[accion.i][3]), r = 187 * 0.092 * c, p0 = [p[0] + lado * Math.cos(a) * r, p[1] - Math.sin(a) * r], L = Math.hypot(q.x - p0[0], q.y - p0[1]) || 1, ch = Math.atan2(q.y - p0[1], q.x - p0[0]);
    let de = Math.atan2(-Math.sin(a), lado * Math.cos(a)) - ch; de = entre(-0.39, Math.atan2(Math.sin(de), Math.cos(de)), 0.39);
    const f = L / 2 / Math.cos(de); bolas.push({ p0, p1: [p0[0] + Math.cos(ch + de) * f, p0[1] + Math.sin(ch + de) * f], p2: [q.x, q.y], L, t: tk, d: entre(2, Math.round(L / 110), 3), sem: 1 + (tk % 7), q });
  }
  const curva = (b, u) => { u = entre(0, u, 1); return [0, 1].map((i) => (1 - u) ** 2 * b.p0[i] + 2 * u * (1 - u) * b.p1[i] + u * u * b.p2[i]); };

  // El botón que se rompe: se copia tal como está en ese momento. El de verdad sigue debajo y responde igual.
  function rompe(b) {
    const e = [...document.querySelectorAll("main button")].find((e) => { const r = e.getBoundingClientRect(); return b.p2[0] > r.left && b.p2[0] < r.right && b.p2[1] > r.top && b.p2[1] < r.bottom; }); if (!e || roto || !b.q.el) return;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), co = s.backgroundColor.match(/[\d.]+/g)?.map(Number) || [], w = r.width, h = r.height;
    if (co.length < 3 || co[3] === 0 || w < 70 || w > 420 || h > 90 || h < 30 || Math.abs(w - e.offsetWidth) > 3 || e.querySelector("svg,canvas,img")) return;
    const cv = document.createElement("canvas"), q = cv.getContext("2d"), k = Math.max(2, d); cv.width = Math.round(w * k); cv.height = Math.round(h * k); q.scale(k, k); q.fillStyle = s.backgroundColor; q.beginPath(); q.roundRect(0, 0, w, h, Math.min(h / 2, parseFloat(s.borderTopLeftRadius) || 0)); q.fill();
    q.fillStyle = s.color; q.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(e.textContent.trim(), w / 2, h / 2 + 1, w - 12);
    const x = r.left - zona.x, y = r.top - zona.y, ix = b.p2[0] - zona.x, iy = b.p2[1] - zona.y;
    roto = { t: tk, e, r, bajo: r.bottom > suelo().y - A, tx: M.textura(cv), T: M.trocea({ x, y, w, h, ix: entre(x + 14, ix, x + w - 14), iy: entre(y + 10, iy, y + h - 10), R: 62, ang: Math.atan2(b.p2[1] - b.p1[1], b.p2[0] - b.p1[0]), sem: b.sem, alto: 0.8, rad: Math.min(h / 2, parseFloat(s.borderTopLeftRadius) || 1), color: co.slice(0, 3).map((v) => v / 255) }) };
    e.style.opacity = 0;
  }
  function entero() { if (!roto) return; roto.e.style.opacity = ""; try { M?.gl.deleteTexture(roto.tx); } catch {} roto = null; }

  function paso() { // un veinticuatroavo de segundo
    tk++; respi++;
    if (accion) {
      const S = accion, e = S.L[S.i];
      if (++S.j >= e[2]) {
        S.j = 0; S.i++; const s = S.L[S.i];
        if (!s) { accion = null; respi = 0; ocio = S.ataque ? 1 : Math.max(ocio, 60); if (S.ataque) turno = 2; }
        else if (S.q) { if (s[0] === "carga") S.tc ??= tk; if (s[0] === "sale") { suelta(); S.dado = true; } }
        else if (s[0] === "sale") puno = { t0: tk, x: px };
        else if (s[0] === "pega") { S.dado = true; puno.t1 = tk; tem = tk; const q = S.q2; if (q) { puno.y = q.y; if (M) { abre(); rompe({ p1: [q.x - 9, q.y], p2: [q.x, q.y], sem: 4, q }); } } }
        else if (s[4] !== undefined) { pxf = S.x0 + s[4]; px = Math.round(pxf); }
      }
    } else if (mov) anda(); else if (!bolas.length && !roto && --ocio <= 0) solo();
    for (const b of bolas) if (tk - b.t === b.d) { tem = tk; if (M && zona) rompe(b); }
    bolas = bolas.filter((b) => tk - b.t < b.d + 40); if (puno && tk - (puno.t1 ?? tk) > 40) puno = null; if (rastro && tk - rastro.t > 24) rastro = null;
    if (roto) { const r = roto.e.isConnected && roto.e.getBoundingClientRect(); if (!r || Math.abs(r.top - roto.r.top) > 3 || Math.abs(r.left - roto.r.left) > 3 || (tk - roto.t) / FPS >= 1.72) entero(); }
  }
  const cual = () => { if (accion) { const e = accion.L[accion.i]; return e[1][(accion.j >> 1) % e[1].length]; } if (mov && mov.i >= 0) return mov.f === "anda" ? H.anda[mov.lado][mov.k] : H.giro[mov.lado][mov.i][0]; return -1; };

  // ── energía. Se dibuja solo en el trozo de pantalla que hace falta, y al acabar suelta la memoria
  function abre() {
    const S = suelo(), arriba = Math.min(S.y - A, ...bolas.map((b) => b.p2[1] - 130), accion?.q ? accion.q.y - 130 : 1e9), y = Math.max(0, Math.floor(arriba)), h = Math.ceil(S.y - y + 14);
    if (zona && zona.y <= y && Math.abs(zona.y + zona.h - y - h) < 2) return; if (roto) return;
    cel = Math.max(1, Math.round(0.76 * d)) / d; if (lentos > 40) cel *= 2; zona = { x: S.x, y, h }; M.celda(cel); M.tam(W, h); ef.style.left = S.x + "px"; ef.style.top = y + "px"; ef.style.display = "block";
  }
  function cierra() { if (!zona) return; zona = null; ef.style.display = "none"; M.tam(8, 8); }
  function energia(tt) {
    const S = suelo(), X = (x) => x - zona.x, Y = (y) => y - zona.y, su = Y(S.y), o = oscuro() ? 1 : 0, r = 187 * 0.092 * c, Z = [-1e4, su], e = accion?.q && accion.L[accion.i], carga = e && accion.tc != null && (e[0] === "carga" || e[0] === "tira") && e[3], ul = bolas[bolas.length - 1], de = ul ? tt - ul.t : 99;
    // detrás de él: el aura corta, que crece con la carga y se apaga al soltar
    const k = carga ? Math.min(1, 0.42 + (tt - accion.tc) / 7) : de < 4 ? 1 : 0;
    const detras = () => { M.cierra(); g.save(); g.imageSmoothingEnabled = false; g.globalCompositeOperation = "destination-over"; g.drawImage(ef, Math.round((zona.x - S.x) * d), Math.round((zona.y - (S.y + 1 - A)) * d), Math.round(ef.width * cel * d), Math.round(ef.height * cel * d)); g.restore(); };
    if (roto?.bajo) { M.limpia(); M.rotura(roto.T, Math.max(0, (tt - roto.t) / FPS) + 0.004, roto.tx, "quieto", {}); detras(); }
    if (k) { M.limpia(); M.aura({ x: X(S.x) + px * c, y: su, h: 187 * c * (0.98 + 0.2 * k), t: tt / FPS + 0.33, k, sem: 3, inc: carga || !ul ? 0 : Math.sign(ul.p2[0] - ul.p0[0]) * Math.min(1, de / 3) * 0.55, ido: carga ? 0 : entre(0, (de - 1) / 7, 1) }); detras(); }
    M.limpia();
    if (roto && !roto.bajo) M.rotura(roto.T, Math.max(0, (tt - roto.t) / FPS) + 0.004, roto.tx, "quieto", {});
    if (carga) { const u = 1 - (1 - Math.min(1, (tt - accion.tc + 1) / 5.5)) ** 3, p = mano(e[3]); M.bola({ x: X(p[0]), y: Y(p[1]), r: r * 0.85 * u * (1 + 0.07 * Math.sin(tt * 1.8)), t: tt / FPS, ang: 0, v: 0, k: u, sem: 1 }); }
    for (const b of bolas) {
      const m = tt - b.t;
      if (m < b.d) { const u = ((m + 0.35) / (b.d + 0.35)) ** 1.1, p = curva(b, u), q = curva(b, u + 0.02), w = curva(b, u - 0.02); M.bola({ x: X(p[0]), y: Y(p[1]), r: r * 1.35, t: tt / FPS, ang: Math.atan2(q[1] - w[1], q[0] - w[0]), v: entre(0, ((u * b.L) / r - 0.6) / 3.6, 1), k: 1, tope: u * b.L, sem: 1 }); }
      else { const t = (m - b.d) / FPS + (o ? 0.004 : 0.022), R = b.q.chico || op.vivo() ? 17 : 27, a = Math.atan2(b.p2[1] - b.p1[1], b.p2[0] - b.p1[0]), x = X(b.p2[0]), y = Y(b.p2[1]); M.estallido({ x, y, r: R, t, ang: a, sem: b.sem, oscuro: o, suelo: su, zona: Z }); if (!roto) M.esquirlas({ x, y, r: R * 0.8, t, ang: a, sem: b.sem, suelo: su }); }
    }
    if (puno) {
      const T = tt - puno.t0, t = puno.t1 === undefined ? -1 : (tt - puno.t1) / FPS, x0 = X(S.x) + puno.x * c, x = x0 + H.puno.toca[0] * c, y = su + H.puno.toca[1] * c;
      M.golpe({ x: x0 - 56 * c, y: su - 1, r: 22 * c, t: T / FPS, ang: 3.14, dpol: -2.8, sem: 3, luz: 0, vida: 0.5, zona: Z });
      if (t >= 0) { M.estallido({ x: x + 8 * c, y, r: 50 * c, t: t * 0.9 + (o ? 0.004 : 0.02), ang: -0.05, sem: 4, oscuro: o, suelo: su, zona: Z }); M.esquirlas({ x: x + 6 * c, y, r: 34 * c, t, ang: 0, sem: 6, suelo: su, n: 20 }); M.golpe({ x: x0 + 70 * c, y: su - 1, r: 19 * c, t, ang: 0, dpol: -0.3, sem: 4, luz: 0, vida: 0.5, zona: Z }); }
    }
    if (roto) M.rotura(roto.T, Math.max(0, (tt - roto.t) / FPS) + 0.004, roto.tx, "vuela", { suelo: su, grav: 1750 });
    M.cierra();
  }

  function pinta(fr) {
    // Si el móvil no puede con la energía: primero el doble de gruesa y, si ni así, se queda en pegar sin ella
    if (lentos > 240 && !zona && M) { M = null; bolas = []; }
    const hay = M && (bolas.length || roto || puno || (accion?.q && accion.tc != null)), o = oscuro() ? 1 : 0; let k = cual(), mi = 0; const ra = rastro ? tk - rastro.t : -1; const i = (respi >> 1) % 48;
    if (k === -1) { k = H.reposo[calma.matches ? 0 : i]; mi = ojeo && tk < ojeo.t ? ojeo.lado : mov ? mov.lado : 0; }
    const t = tk - tem < 4 && !calma.matches ? (1 - (tk - tem) / 4) ** 2 : 0, ty = Math.round(Math.cos(tk * 2.4) * 2 * t), firma = [k, px, mi, o, ty, ra].join();
    if (sucio || hay || firma !== pintado) {
      pintado = firma; sucio = false; g.clearRect(0, 0, lienzo.width, lienzo.height); const x = px * n, y = lienzo.height - Math.round(d) + ty; if (rastro) for (const w of rastro.letras ? ["efecto", "letras"] : ["efecto"]) { let m = ra; for (const [f, t] of H.tp[rastro.lado][w]) { if (m < t) { if (f >= 0 && m >= 0) dibuja(g, hojas[o], f, rastro.x * n, y, n); break; } m -= t; } }
      if (k >= 0) dibuja(g, hojas[o], k, x, y, n);
      if (mi) for (const [a, b, col] of H.ojos[mi]) { g.fillStyle = col; g.fillRect(Math.round(x + a * n), Math.round(y + (b - H.alza[i]) * n), Math.ceil(n), Math.ceil(n)); }
    }
    if (hay) { if (!roto) abre(); if (zona) energia(tk + fr); } else if (zona) cierra();
  }

  function rueda(t) {
    if (!vivo) return; id = requestAnimationFrame(rueda); const dt = Math.min(200, t - antes); antes = t; if (document.hidden || !W) return;
    try {
      if (calma.matches) { accion = mov = puno = rastro = null; bolas = []; entero(); pinta(0); return; }
      if (zona) lentos = dt > 26 ? lentos + dt / 16 : Math.max(0, lentos - 0.2);
      resto += dt; let k = 0; while (resto >= 1000 / FPS) { resto -= 1000 / FPS; paso(); k = 1; } if (k || zona) pinta((resto * FPS) / 1000);
    } catch (e) { console.error(e); M = null; zona = null; ef.style.display = "none"; entero(); accion = mov = puno = rastro = null; bolas = []; if (++fallos > 2) fin(); }
  }
  let fallos = 0; listo = true; if (W && !op.vivo()) pxf = px = Math.round(huecos()[0].X);
  // La tarjeta gráfica se prepara en un rato libre, nunca mientras se usa la app
  const luego = window.requestIdleCallback || ((f) => setTimeout(f, 600)), prepara = setTimeout(() => luego(() => { if (!vivo || calma.matches) return; try { M = motor(ef, { celda: 1, paleta: PALETA, trama: 0 }); M?.baja(); M?.tam(8, 8); } catch (e) { console.error(e); M = null; } }), 1500);
  const perdida = (e) => { e.preventDefault(); entero(); M = null; zona = null; ef.style.display = "none"; }; ef.addEventListener("webglcontextlost", perdida);
  // Dónde ha tocado por última vez, para ir ahí. Solo escucha: no para ni retrasa nada.
  const tocado = (e) => { const b = e.target?.closest?.("button"); toque = { x: e.clientX, y: e.clientY, el: b, r: b?.getBoundingClientRect(), chico: !b || b.offsetWidth < 70, en: performance.now() }; corta();
    if (!accion?.ataque && !accion?.x0 && W && !e.target?.closest?.("button,a,input,textarea,select,label,summary,form,[role=switch]")) { const S = suelo(); if (Math.abs(e.clientX - S.x - px * c) < 60 * c && e.clientY < S.y && e.clientY > S.y - ALTO * c) { mov = null; calma.matches || esquiva(); } } };
  const cambia = () => { corta(true); ocio = 8; }, desliza = (e) => { if (e.target === document) { corta(); ocio = 6; } };
  addEventListener("hashchange", cambia); addEventListener("scroll", desliza, { passive: true, capture: true });
  addEventListener("pointerdown", tocado, { passive: true, capture: true });
  id = requestAnimationFrame((t) => { antes = t; rueda(t); });
  function fin() { vivo = false; cancelAnimationFrame(id); clearTimeout(prepara); ro.disconnect(); removeEventListener("pointerdown", tocado, { capture: true }); removeEventListener("hashchange", cambia); removeEventListener("scroll", desliza, { capture: true }); ef.removeEventListener("webglcontextlost", perdida); entero(); g.clearRect(0, 0, lienzo.width, lienzo.height); ef.style.display = "none"; }
  return {
    fin,
    // Algo hecho: si acaba de tocar un botón, va a por él; si no, puñetazo al aire. Si ya está en ello, este no se cuenta: nada de colas.
    hecho() { if (calma.matches || !W || !libre()) return; const q = toque && performance.now() - toque.en < 1500 ? toque : {}; toque = null; ocio = 120; ataca(q); },
  };
}
