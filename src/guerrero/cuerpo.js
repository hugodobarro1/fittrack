// El guerrero en movimiento: pasea, mira de reojo, pega y lanza la bola de ki. No sabe nada de la app: solo recibe órdenes.
// Unidades: «celdas» = píxeles del dibujo, con el origen entre los pies. c = lo que mide una celda en píxeles de CSS.
import { motor } from "./ki.js";

const FPS = 24, ALTO = 240, PASO = 185 / 26, MEDIO = 92.5, PALETA = ["#ffffff", "#c9f3ff", "#74d8ff", "#2f8cff", "#1a55e0", "#1230a0", "#0a1a5c", "#0b0b0b", "#3b3d45", "#8b8f9a", "#d6d8dd", "#ff6a5e", "#e8322b", "#9c1f1b", "#4f1210"]; // los cuatro últimos, para los botones rojos del entreno
const azar = (a, b) => a + Math.random() * (b - a), entre = (a, x, b) => Math.max(a, Math.min(b, x));

export async function carga(url) {
  const i = new Image(); i.src = url; await i.decode();
  return { 0: i, 1: { filo: i } };
}
// En oscuro lleva un reborde gris azulado de una celda, para que no se pierda sobre el negro. Se le pone a cada dibujo al pintarlo: la hoja entera con reborde ocupaba otros 50 a 77 MB
let tira, qt; function filo(i, a, b, w, h) {
  if (!tira) { tira = document.createElement("canvas"); qt = tira.getContext("2d"); } if (tira.width < w || tira.height < h) { tira.width = Math.max(w, tira.width); tira.height = Math.max(h, tira.height); }
  qt.globalCompositeOperation = "source-over"; qt.clearRect(0, 0, tira.width, tira.height); const pon = (x, y) => { const a0 = Math.max(0, a - x), b0 = Math.max(0, b - y), a1 = Math.min(i.width, a - x + w), b1 = Math.min(i.height, b - y + h); qt.drawImage(i, a0, b0, a1 - a0, b1 - b0, a0 - a + x, b0 - b + y, a1 - a0, b1 - b0); };
  pon(1, 0); pon(-1, 0); pon(0, 1); pon(0, -1); qt.globalCompositeOperation = "source-in"; qt.fillStyle = "#606e96"; qt.fillRect(0, 0, tira.width, tira.height); qt.globalCompositeOperation = "source-over"; pon(0, 0); return tira;
}
export function dibuja(H, q, hoja, id, x, y, n) { let [a, b, w, h, dx, dy] = H.B[id]; if (hoja.filo) { hoja = filo(hoja.filo, a, b, w, h); a = b = 0; } q.drawImage(hoja, a, b, w, h, Math.round(x + dx * n), Math.round(y + dy * n), w * n, h * n); }
// Cuántos píxeles de pantalla ocupa cada uno del dibujo: siempre enteros, salvo en pantallas de poca densidad
export const escala = (d, alto = 90) => [0.5, 1, 2, 3].reduce((m, n) => (Math.abs((ALTO * n) / d - alto) < Math.abs((ALTO * m) / d - alto) ? n : m));

export function crea(lienzo, ef, { H, hojas }, op) {
  const g = lienzo.getContext("2d"); let W = 0, A = 0, d = 1, n = 1, c = 1, GX = 1, pxf = 0, px = 0, M, cel = 1, lentos = 0, vivo = true, id = 0, antes = 0, resto = 0, tk = 0, respi = 0, sucio = true, pintado = "";
  let listo = false, oculto = false, revisa = 0, veces = 0, mov = null, accion = null, ojeo = null, ocio = 12, turno = 0, rastro = null, bolas = [], roto = null, puno = null, zona = null, sobra = 0, encima = false, tajo = null, ultimo = "", toque = null, tem = -99;
  const calma = matchMedia("(prefers-reduced-motion:reduce)"), oscuro = () => document.documentElement.matches(".oscuro,.pelea"), cabe = (x) => entre(84, x, GX - 84), rango = () => op.rango().map((v) => v * GX);

  const KI = H.ki || PALETA.slice(1, 7); // los seis tonos de su energía, del más claro al más oscuro: azules, salvo que su hoja traiga otros
  let d0 = 0; const TOPE = Math.max(...[...H.reposo, ...Object.values(H.anda).flat(), ...["reojo", "espaldas", "fallado"].flatMap((k) => (H[k] || []).map(([f]) => f))].map((f) => -H.B[f][5])); // lo más alto que llega
  function mide() {
    const x = GX > 1 ? pxf / GX : op.rango()[0] + Math.min(0.12, op.rango()[1] - op.rango()[0]); d = devicePixelRatio || 1; if (W === lienzo.clientWidth && A === lienzo.clientHeight && d === d0) return; d0 = d; W = lienzo.clientWidth; A = lienzo.clientHeight; if (!W) return; n = escala(d); c = n / d; GX = W / c;
    if (!franja && Math.ceil(TOPE * c) + 3 > A) { lienzo.style.height = Math.ceil(TOPE * c) + 3 + "px"; A = lienzo.clientHeight; } // que quepa el pelo, sea cual sea la pantalla
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(A * d); g.imageSmoothingEnabled = n < 1; pxf = px = Math.round(cabe(x * GX)); mov = null; sucio = true; if (listo && !op.vivo() && !franja) coloca();
  }
  // La franja donde se dibuja, más alta un rato: para un salto, o para plantarse a la altura de un botón. `debajo` es lo que sobra bajo los pies.
  let franja = false, alta = false; // alta: hasta la curva del día, para lo que hace allí
  function crece(alto, base, debajo = 0) { alta = false; const p = pxf, m = mov, e = lienzo.style; franja = !!alto; e.height = alto ? Math.round(alto + debajo) + "px" : ""; e.bottom = alto ? Math.round(innerHeight - base - debajo) + "px" : ""; sobra = debajo; mide(); if (roto?.T) roto.bajo = roto.r.top - 6 > suelo().y + sobra - A; pxf = cabe(p); px = Math.round(pxf); mov = m; sucio = true; }
  // Por delante de la cuenta atrás, que ocupa la pantalla entera
  function sube(si) { encima = si; lienzo.style.zIndex = si ? 61 : ""; ef.style.zIndex = si ? 62 : ""; }
  const ro = new ResizeObserver(() => { despierta(); mide(); }); ro.observe(lienzo); mide();

  // ── andar: gira, da los pasos justos y vuelve a mirar de frente
  function ir(X, ya) { // ya: tiene que quitarse de en medio, así que no va andando
     X = cabe(X); if (Math.abs(X - pxf) < (op.vivo() ? 4 : MEDIO * 0.55)) return false; if (ya || op.vivo()) { salta(X); accion = { L: [["", [-2], 2]], i: 0, j: 0 }; ojeo = { t: tk + 16, lado: X < pxf ? -1 : 1 }; return true; } mov = { f: "sale", lado: X < pxf ? -1 : 1, X, i: -1, j: 0, k: 6, n: 0 }; return true; }
  // teletransporte: la copia azul se queda donde estaba y él ya está en X
  function salta(X, alza = 0) { X = Math.round(X); rastro = { t: tk - 2, x: px, alza, lado: X < pxf ? "-1" : "1" }; pxf = px = X; }
  function anda() {
    const m = mov, G = H.giro[m.lado];
    if (m.f === "sale") { if (++m.j >= (m.i < 0 ? 3 : G[m.i][1])) { m.j = 0; if (++m.i >= G.length) { const q = (m.X - pxf) * m.lado; m.n = Math.max(0, Math.round(q / MEDIO)); m.f = "anda"; m.k = 7; if (!m.n) { m.f = "entra"; m.i = G.length - 1; } } } }
    else if (m.f === "anda") { if (m.n <= 1 && (m.q = (m.q || 0) + 1) % 4 === 0) return; m.k = (m.k + 1) % 26; pxf += m.lado * PASO; px = Math.round(pxf); if (m.k === 7 || m.k === 20) { m.n--; if (m.n <= 0) { m.f = "entra"; m.i = G.length - 1; m.j = 0; } } }
    else { if (++m.j >= G[m.i][1]) { m.j = 0; m.i--; if (m.i < 0) { ojeo = { t: tk + 7, lado: m.lado }; mov = null; respi = 0; } } }
  }
  // ── lo que hace cuando nadie toca
  // Lo que hay en la franja donde se pone: botones, campos y textos, cada uno con lo que molesta taparlo
  // (los botones y campos que se ven como tales pesan BOTON: encima de ellos no se para nunca; en las filas que se tocan enteras cuentan sus letras)
  const BOTON = 10; function mapa(letras = true) {
    const S = suelo(), y0 = S.y - ALTO * c, L = [], mete = (r, v) => { if (r.width && r.bottom > y0 && r.top < S.y) L.push([(r.left - S.x) / c, (r.right - S.x) / c, (S.y - r.bottom) / c, (S.y - r.top) / c, v]); }, raiz = lienzo.parentElement; if (!raiz) return L;
    for (const e of raiz.querySelectorAll("main :is(button,a,input,textarea,select,summary,[role=switch],svg,img,canvas)")) { const r = e.getBoundingClientRect(); if (!r.width || r.bottom <= y0 || r.top >= S.y) continue; mete(r, e.ownerSVGElement ? 0 : /svg|img|canvas/i.test(e.tagName) ? 4 : seVe(e, r) ? BOTON : 1.5); if (!letras) continue; if (e.placeholder && !e.value && r.width) { const s = getComputedStyle(e); g.save(); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; mete({ left: r.left, right: r.left + parseFloat(s.paddingLeft) + g.measureText(e.placeholder).width, top: r.top, bottom: r.bottom, width: 1 }, 4); g.restore(); } }
    if (!letras) return L; const w = document.createTreeWalker(raiz.querySelector("main") || raiz, 4), R = document.createRange();
    for (let t; (t = w.nextNode()); ) { if (!t.data.trim()) continue; const q = t.parentElement.getBoundingClientRect(); if (q.bottom < y0 || q.top > S.y) continue; R.selectNodeContents(t); for (const r of R.getClientRects()) mete(r, 4); }
    return L;
  }
  // ¿Se ve como un botón? Los pequeños y los campos, siempre; los anchos, si llevan fondo o recuadro
  function seVe(e, r) { if (r.width < 150 || e.matches(".bot,input,textarea,select")) return true; const s = getComputedStyle(e); return !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0); }
  // Cuánto molesta parado en X: 0 es un hueco libre; 100 o más, está encima de un botón
  const CUERPO = [[-54, 52, 0, 150], [-40, 44, 150, 238]];
  const tapa = (X, L) => L.reduce((v, [a, b, y, z, k]) => v + CUERPO.reduce((m, [p, q, i, j]) => m + (Math.max(0, Math.min(b, X + q) - Math.max(a, X + p)) * Math.max(0, Math.min(z, j) - Math.max(y, i))) / 9000, 0) * k, 0) + (pisado(X, L) ? 100 : 0);
  const pisado = (X, L) => L.some(([a, b, y, z, k]) => k === BOTON && CUERPO.some(([p, q, i, j]) => Math.min(b, X + q) - Math.max(a, X + p) > 1 && Math.min(z, j) - Math.max(y, i) > 1));
  // Los sitios de la pantalla, del que menos molesta al que más
  const huecos = (L = mapa()) => { const [a, b] = rango(), N = 33; return Array.from({ length: N }, (_, i) => cabe(a + ((b - a) * i) / (N - 1))).map((X) => ({ X, v: tapa(X, L) })).sort((m, n) => m.v - n.v); };
  // Se pone en el mejor sitio sin más; si todo son botones, no sale hasta que haya un hueco
  function coloca() { const m = huecos()[0]; oculto = m.v >= 100; pxf = px = Math.round(m.X); sucio = true; }
  // Si está encima de un botón se va a un hueco, y si no queda ninguno desaparece hasta que lo haya. Dice si sigue sin sitio o se acaba de mover.
  function aparta() {
    if (op.vivo()) { oculto = false; return false; } if (!oculto && !pisado(pxf, mapa(false))) return false;
    const m = huecos()[0], hay = m.v < 100; if (oculto && !hay) return true;
    if (calma.matches) { coloca(); return true; }
    if (!hay) { salta(pxf); oculto = true; } else if (oculto) { oculto = false; pxf = px = Math.round(m.X); accion = { L: [["", [-2], 2]], i: 0, j: 0 }; } else if (!ir(m.X, true)) salta(m.X);
    return true;
  }
  const mirate = (ms) => { revisa = performance.now() + ms; veces = 2; };
  // Un momento después de tocar, deslizar o cambiar de pantalla, por si ahora tiene un botón debajo
  function repasa() {
    if (!revisa || performance.now() < revisa) return; if (accion?.ataque || accion?.x0 !== undefined || mov || bolas.length || roto) return;
    revisa = --veces > 0 ? performance.now() + 600 : 0; if (op.vivo()) return;
    if (accion) { if (accion.en || !pisado(pxf, mapa(false))) return; deja(); if (franja && !alta) crece(0); }
    aparta();
  }
  // El día completo (carga el ki y le arde el aura) y el día fallado (cabizbajo). Una vez por cada vez que se abre la app; cualquier toque los corta. Si se corta nada más empezar, no cuenta como visto.
  let visto = ""; const cabeA = (x) => x >= 130 && x <= GX - 130;
  const vuelta = (L, desde, veces) => { let t = 0; const B = L.filter(([, d]) => (t += d) > desde); return Array.from({ length: veces }, () => B).flat(); };
  function dia(k) {
    mov = null; let t = 0; const L = H[k], L0 = mapa(), lejos = (x) => !L0.some(([a, b, , , v]) => v === BOTON && x > a - 100 && x < b + 100); // el aura no llega a ningún botón pequeño
    const X = k !== "completo" || (lejos(pxf) && cabeA(pxf)) ? pxf : ((C) => C.find((m) => lejos(m.X)) || C[0] || {})(huecos(L0).filter((m) => m.v < 100 && cabeA(m.X))).X; if (X === undefined) return false; // sin sitio, otra vez será
    visto = k;
    if (k === "completo") { if (Math.abs(X - pxf) > 20) salta(X); crece(230, suelo().y + 1); accion = { L: [...L, ...vuelta(L, 100, 2)].map(([f, d]) => { const e = [t <= 50 && t + d > 50 ? "pico" : "", [f], d]; t += d; return e; }), dia: tk }; accion.fin = tk + t; }
    else accion = { L: [...L, ...L.slice(0, 24).reverse().map(([f]) => [f, 1])].map(([f, d]) => ["", [f], d]) };
    Object.assign(accion, { i: 0, j: 0, rato: true, t0: tk }); return true;
  }
  // Los gestos de su día (boles, curl, siesta, meditar, esperar con el pie): él en una capa y lo suyo detrás. Si se cortan, él ya está en otra cosa y lo que había se deshace solo.
  let ratos = null, pide = "", llega = false, previo = "", tocaRato = 15 * FPS, yendo = false, deshace = null;
  // Dos no van en el suelo, sino en la curva del día: el press, bajo los peldaños, de pie en la línea de las horas; y la dominada, colgado del último peldaño.
  // Devuelve dónde se pone y cuánto sube, o nada si la curva no está, no se ve entera, la tapa algo o no hay hueco.
  const EN_CURVA = { press: 1, dominada: 1 };
  function enCurva(H) {
    const v = lienzo.parentElement?.querySelector(".escalera svg.dia"), r = v?.getBoundingClientRect(), S = suelo(); if (!r?.width) return null;
    const u = r.width / v.viewBox.baseVal.width, eje = r.top + v.querySelector(".eje").getBBox().y * u; if (eje > S.y - 20 || r.top < 0) return null;
    if (!H) return true;
    const L = []; for (const e of v.querySelectorAll(".real,.prev")) { const n = e.getTotalLength(); for (let s = 0; s <= n; s += 3) { const q = e.getPointAtLength(s); L.push([r.left + q.x * u, r.top + q.y * u]); } }
    const yo = r.left + v.querySelector(".aqui").cx.baseVal.value * u, libre = (x, y) => document.elementFromPoint(x, y)?.closest(".escalera"), alza = (S.y - eje) / c;
    if (H.agarre) { // colgado: la mano, a su margen del borde; si la línea está a otra altura, se estira o se acorta la caída
      const x = Math.min(r.right, innerWidth) - H.margen, y = L.reduce((m, q) => (q[0] > m[0] ? q : m))[1], T = L.filter((q) => q[0] > x - 6), de = (eje - y) / c - H.cae; if (T.some((q) => Math.abs(q[1] - y) > 1.5) || Math.abs(de) > 90 || yo > x - 40 * c || x + 60 * c > S.x + W || !libre(x, y + 40)) return null;
      return { X: (x - S.x) / c, alza: (S.y - y) / c, de };
    }
    const [p, q] = H.caja.map((x) => x * c), alto = -Math.min(...H.B.map((b) => b[5])) * c + 5;
    for (let x = Math.min(r.right, S.x + W) - q - 4; x + p > yo + 6; x -= 4) if (!L.some(([a, b]) => a > x + p - 3 && a < x + q + 3 && b > eje - alto) && libre(x, eje - 30)) return { X: (x - S.x) / c, alza };
    return null;
  }
  function suRato() {
    const S = (op.vivo() || document.visibilityState !== "visible" ? [] : op.rato?.() || []).filter((s) => !EN_CURVA[s] || enCurva()); let k = pide;
    if (!S.includes(k)) { const T = S.length > 1 ? S.filter((s) => s !== previo) : S; k = pide = T.length ? T[Math.floor(Math.random() * T.length)] : ""; ratos = null; llega = false; }
    if (k && !llega && tk > tocaRato - 30 * FPS) { llega = true; op.trae(k).then((r) => { if (pide === k) ratos = r; }).catch((e) => console.error(e)); }
    if (!ratos || tk < tocaRato) return false;
    const pon = (en) => { tocaRato = tk + Math.round(k === "boles" ? azar(90, 150) : azar(240, 400)) * FPS; accion = { L: ratos.H.L.map(([f, e, t, c, l, x, y]) => ["", [f], t, , , e, c, l, x, y]), i: 0, j: 0, rato: true, R: ratos, en }; previo = k; if (S.length > 1) pide = ""; return true; };
    if (EN_CURVA[k]) { const en = enCurva(ratos.H); if (!en) { tocaRato = tk + 20 * FPS; previo = k; if (S.length > 1) pide = ""; return false; } mov = null; en.vuelve = pxf; salta(en.X); crece(suelo().y + 1, suelo().y + 1); alta = true; pxf = px = Math.round(en.X); return pon(en); }
    const [p, q] = ratos.H.caja, L0 = mapa(), va = (x) => x + p > 2 && x + q < GX - 2 && !L0.some(([a, b, , , v]) => v === BOTON && b > x + p && a < x + q); // ni se sale ni tapa un botón pequeño
    // Si pisa las letras de «Cuéntame» y al lado hay sitio libre, se corre lo justo
    const pisa = (x) => L0.reduce((s, [a, b, y, , v]) => s + (v === 4 && y > 60 ? Math.max(0, Math.min(b, x + q) - Math.max(a, x + p)) : 0), 0); let mejor = null;
    if (!yendo && pisa(pxf) > 6) { const F = []; for (let x = 84; x <= GX - 84; x += 6) if (va(x) && pisa(x) < 1 && Math.abs(x - pxf) > MEDIO * 0.55) F.push(x); if (F.length) mejor = { X: F.reduce((m, x) => (Math.abs(x - pxf) < Math.abs(m - pxf) ? x : m)) }; }
    if (mejor || !va(pxf)) { const m = mejor || (!yendo && huecos(L0).find((m) => va(m.X))); if (!m) { yendo = false; tocaRato = tk + 20 * FPS; return false; } yendo = true; if (!ir(m.X)) salta(m.X); ocio = 10; return true; }
    yendo = false; return pon();
  }
  // Lo que se mueve el dibujo respecto a sus pies de siempre: lo que sube a la curva y, si cae de ella, el paso de la caída
  const corre = (S) => { if (!S.en) return [0, 0]; const e = S.L[S.i], y = e[9] || 0; return [e[8] || 0, y - S.en.alza + (S.en.de || 0) * Math.min(1, y / 192)]; };
  function deja() { const S = accion, c = S?.R ? S.L[S.i][6] : -1, v = S ? corre(S) : 0; if (c >= 0 && S.R.H.corte) deshace = { R: S.R, L: S.R.H.corte[c], t: tk, x: px, v }; accion = null; respi = 0; if (S?.en) baja(S, v); }
  // De la curva vuelve a su sitio desapareciendo, como en la esquiva
  function baja(S, v) { const R = S.R.H; if (!deshace) { rastro = { t: tk - 2, x: px + v[0] + (R.pie?.[0] || 0), alza: -v[1] - (R.pie?.[1] || 0), lado: "1" }; } pxf = px = Math.round(cabe(S.en.vuelve)); }
  const pronto = () => { if (tk - accion?.t0 < 72) { visto = ""; return true; } };
  function solo() {
    if (aparta()) { ocio = oculto ? 24 : 12; return; }
    const D = op.dia(); if (!D) visto = ""; else if (D !== visto && H[D] && !op.vivo() && document.visibilityState === "visible" && dia(D)) return;
    ocio = Math.round(azar(60, 130)); if (suRato()) return; const k = turno++ % 4;
    if (!op.vivo()) { const L = mapa(), H = huecos(L), aqui = tapa(pxf, L), buenos = H.filter((m) => m.v <= H[0].v + 0.15); if (aqui > H[0].v + 0.3 && ir(H[0].X, true)) return; if (!op.quieto() && (k === 0 || k === 2)) { const m = buenos.filter((m) => Math.abs(m.X - pxf) > 170); if (m.length && ir(m[(Math.random() * m.length) | 0].X)) return; } }
    if (k === 3 && turno % 8 === 0 && H.espaldas && !op.vivo()) accion = { L: H.espaldas.map(([f, t]) => ["", [f], t]), i: 0, j: 0, rato: true }; // de espaldas: de vez en cuando, y se corta con cualquier toque
    else if (k === 3) mira(); else ojeo = { t: tk + 30, lado: Math.random() < 0.5 ? -1 : 1 };
  }
  const mira = () => { accion = { L: H.reojo.map(([f, t]) => ["", [f], t]), i: 0, j: 0 }; };

  // ── ataques. Del toque al impacto, menos de medio segundo: en la app las cargas van recortadas; los dibujos son los mismos.
  let pega = 0; const PUNO = H.puno.app.map(([f, t, fase]) => [fase === "sale" ? "sale" : fase === "golpe" && !pega++ ? "pega" : "", [f], t]);
  const TIRO = (L) => { let k = 0; return L.filter((e, i) => i > 0 && !(e[0] === "tira" && k++ === 0)).map((e, i) => (i === 2 ? [e[0], e[1], 2, e[3]] : e)); };
  // Patada y espadazo: dibujos y tiempos aprobados. Si la patada sale de un salto alto, solo se alarga la caída.
  const FASES = (L) => { let a = ""; return L.map(([f, t, fase]) => { const m = fase !== a && /golpe|guarda|clic|suelta|cae|suelo/.test(fase) ? (fase === "golpe" ? "pega" : fase) : ""; a = fase; return [m, [f], t]; }); };
  const PATADA = FASES(H.patada.L), ESPADA = H.espada && FASES(H.espada.L), PRE = (L) => L.slice(0, L.findIndex((e) => e[0] === "pega")).reduce((v, e) => v + e[2], 0), CAIDA = PATADA.findIndex((e) => e[0] === "pega") + 3;
  const vuelo = (q, Z) => { // dónde va el cuerpo en la patada; q cuenta desde el golpe
    const D = Z > 20 ? 5.25 : 2.25; if (q < -4 || q >= 6.75 + D) return [0, 0];
    if (q < 0) return [-(q + 4) * 1.5, -Math.min(26, (q + 4) * 11) - Z * (1 - (q / 4) ** 2)];
    const u = Math.max(0, (q - 6.75) / D); return [Math.exp(-q * 0.8) * -5, u * 14 - Z * (1 - u * u)];
  };
  const GIRO = H.girada && FASES(H.girada.L), SALTO = H.salto && FASES(H.salto.L), tiene = { puno: PUNO, patada: PATADA, espada: ESPADA, giro: GIRO, salto: SALTO }; // no todos los niveles los llevan todos
  // El salto: cae encima del botón, que cede bajo los pies, se parte y lo deja en el suelo. En píxeles de la pantalla, d cuenta desde que lo pisa.
  const cede = (d) => (d < 1.5 ? 4 + d * 5.4 : 9 + 3.1 * Math.exp(-(d - 1.5) * 0.8) * Math.cos((d - 1.5) * 1.5) + (d - 1.5) * 0.95) * 0.763, DOBLA = 8, pisa = (d) => (cede(d) + DOBLA * 0.92 + 4) / c;
  function donde(a, q) { // lo que se aparta el cuerpo de su sitio, en celdas; q cuenta desde el golpe
    if (a.k === "patada") return vuelo(q, a.Z);
    if (a.k === "giro") return q >= -5 && q < 0 ? [0, -26 * (4 * ((q + 5) / 5) * (-q / 5)) ** 0.8] : [0, 0];
    if (a.k !== "salto" || q >= 13) return [0, 0];
    const al = 1.12 * a.Z; if (q < -6) return [a.x0, 0];
    if (q < 0) { const u = (q + 6) / 6; return [a.x0 * (1 - u), u < 0.7 ? -al * (1 - (1 - u / 0.7) ** 2.2) : -(al + (a.Z - al) * ((u - 0.7) / 0.3) ** 2)]; }
    if (q < 8) return [0, -a.Z + pisa(q)]; const u = (q - 8) / 5; return [0, -(a.Z - pisa(8)) * (1 - u ** 1.8) + 5 * Math.max(0, 1 - (q - 8) / 2.5)];
  }
  // ÚNICO sitio donde se decide cómo llega y con qué pega. Aquí se añaden variantes por distancia o al azar.
  // `tipo` es lo que acaba de hacer Hugo: empieza un entreno, sigue tras el descanso, pasa de ejercicio, termina... o nada especial.
  const LARGO = 480; // celdas que llega a saltar para dar una patada
  function elige(q, tipo) {
    const S = suelo(), alto = (S.y - q.y) / c, x = (q.x - S.x) / c, r = q.r, V = [];
    if (tipo === "empieza" && r && q.foto) { const m = (r.left + r.width / 2 - S.x) / c; return ESPADA ? { golpe: "espada", llega: "tp", X: cabe(entre(118, m, GX - 118)) } : { golpe: "patada", llega: "tp", X: Math.max(70, m - H.patada.toca[0]), Z: 0 }; }
    if (q.en && r && r.width >= 70 && tipo !== "fin") {
      const en = (y, m) => r.top < S.y - y * c - m && r.bottom > S.y - y * c + m;
      const X = x - H.puno.toca[0], K = Math.max(70, x - H.patada.toca[0]), Z = entre(0, (S.y - (r.top + r.height / 2)) / c + H.patada.toca[1], LARGO), lejos = tipo === "sigue" || tipo === "paso", E = entre(118, x, GX - 118);
      if (en(-H.puno.toca[1], 4) && X >= 60) V.push({ golpe: "puno", X });
      if (K + H.patada.toca[0] < (r.right - S.x) / c - 20 && (lejos || Z <= 160)) V.push({ golpe: "patada", X: K, Z });
      const G = GIRO && x - H.girada.toca[0]; if (GIRO && en(-H.girada.toca[1], 4) && G >= 60) V.push({ golpe: "giro", X: G });
      const t = M && busca(q.x, q.y) && !(q.el.querySelector("svg") || getComputedStyle(q.el).backgroundColor === "rgba(0, 0, 0, 0)" && !q.foto) && r, Q = entre(130, x, GX - 100); // el salto necesita un botón que pisar
      if (SALTO && t && S.y - t.top > 36 && S.y - t.top < (tipo === "paso" ? 230 : 110) && Math.abs(Q - x) * c < 60) V.push({ golpe: "salto", X: Q, Z: (S.y - t.top) / c });
      if (ESPADA && Math.abs(S.y - 68 * c - r.top - r.height / 2) < 26 && Math.abs(E - x) * c < 90) V.push({ golpe: "espada", X: E });
    }
    if (q.en && M && !V.length && alto > ALTO * 0.6) { const L = op.vivo() ? null : mapa(), m = L && huecos(L)[0], ya = !m || (!mov && tapa(pxf, L) <= m.v + 0.3); return { golpe: "tiro", llega: ya ? "" : "tp", X: ya ? pxf : m.X }; }
    const aire = !V.length; if (aire) for (const g of ["puno", "patada", "espada", "giro"].filter((g) => tiene[g])) V.push({ golpe: g, X: Math.max(120, Math.min(pxf, GX - 170)), Z: 0, aire });
    const N = V.filter((v) => (tipo === "sigue" ? v.golpe === "patada" : v.golpe !== ultimo)), P = (N.length ? N : V)[(Math.random() * (N.length || V.length)) | 0]; ultimo = P.golpe;
    P.llega = mov || Math.abs(P.X - pxf) > 30 ? "tp" : ""; return P;
  }
  const libre = () => !(accion?.ataque && !accion.dado) && !bolas.some((b) => tk - b.t < b.d);
  function ataca(q, tipo) {
    if (accion?.R) deja(); oculto = false;
    entero(); tajo = null; ojeo = null; if (franja && !alta) crece(0);
    if (tipo === "empieza" && q.foto) { const m = q.r.top + q.r.height / 2; crece(230, m + (ESPADA ? 68 : -H.patada.toca[1]) * c, 100); sube(true); } // la pantalla ya es la cuenta atrás: él se planta a la altura del botón que acabas de tocar
    const P = elige(q, tipo), L = [];
    if (P.llega === "tp") { salta(P.X); L.push(["", [-2], 2]); }
    mov = null;
    if (P.golpe === "puno") { accion = { L: [...L, ...PUNO.slice(L.length * 2)], i: 0, j: 0, ataque: true, q2: P.aire ? null : q }; puno = null; return; }
    if (P.golpe === "patada") { const Z = P.Z || 0; if (Z > 20) crece(112 + Z * c + 20, suelo().y + 1); const K = PATADA.map((e, i) => (i === CAIDA && Z > 20 ? [e[0], e[1], e[2] + 3] : e)); if (!P.aire) q.x = suelo().x + (P.X + H.patada.toca[0]) * c; accion = { L: [...L, ...K], i: 0, j: 0, ataque: true, k: "patada", Z, g: tk + PRE(K) + L.length * 2, q2: P.aire ? null : q, foto: tipo === "empieza" && q.foto }; if (accion.foto) tajo = { ...q.foto, espera: true, fuera: true }; puno = null; return; }
    if (P.golpe === "giro" || P.golpe === "salto") {
      const L2 = P.golpe === "giro" ? GIRO : SALTO, Z = P.Z || 0; if (P.golpe === "salto") crece(1.12 * Z * c + 130, suelo().y + 1); q.x = suelo().x + (P.X + (P.golpe === "giro" ? H.girada.toca[0] : 0)) * c;
      const g = tk + PRE(L2) + L.length * 2; accion = { L: [...L, ...L2], i: 0, j: 0, ataque: true, k: P.golpe, Z, g, x0: undefined, q2: P.aire ? null : q }; if (P.golpe === "salto") accion.x0 = -Math.min(0.2 * GX, P.X - 60); puno = { k: P.golpe, g, x: px, x0: accion.x0 || 0, Z }; return;
    }
    if (P.golpe === "espada") { accion = { L: [...L, ...ESPADA], i: 0, j: 0, ataque: true, k: "espada", q2: P.aire ? null : q, foto: tipo === "empieza" && q.foto }; if (accion.foto) tajo = { ...q.foto, espera: true, fuera: true }; puno = null; return; }
    q.gordo = tipo === "fin";
    const S = suelo(), hx = (q.x - S.x) / c - px, lado = hx < 0 ? -1 : 1, a = (Math.atan2((S.y - q.y) / c - 158, Math.abs(hx) - Math.min(24, Math.abs(hx))) * 180) / Math.PI, gr = a < 15 ? 0 : a < 45 ? 30 : 60;
    accion = { L: [...L, ...TIRO(H.tiro[lado + "," + gr])], i: 0, j: 0, lado, gr, q, tc: null, ataque: true };
  }
  // Si le tocan a él, no está: teletransporte, copia azul y mirada
  function esquiva() {
    const sitio = (l) => (l > 0 ? pxf > 126 && GX - pxf > 245 : pxf > 243 && GX - pxf > 129), L = op.vivo() ? [] : mapa(), cae = (l) => tapa(cabe(pxf + H.tp[l].el[H.tp[l].el.length - 1][2]), L), d = sitio(1) && sitio(-1) ? cae(1) - cae(-1) : 0; // cae del lado que menos tapa
    const l = sitio(1) && (!sitio(-1) || (Math.abs(d) < 0.3 ? Math.random() < 0.5 : d < 0)) ? 1 : sitio(-1) ? -1 : 0; if (!l) return mira();
    rastro = { t: tk, x: px, lado: String(l), letras: true }; accion = { L: H.tp[l].el.map(([f, t, x]) => ["", [f < 0 ? -2 : f], t, null, x]), i: 0, j: 0, x0: pxf, mal: cae(l) > 1 }; pxf = px; ocio = 150; // si aun así tapa algo, se aparta enseguida
  }
  // Cambia de pantalla, desliza o toca otra cosa: se acaba el numerito en el acto
  function corta(todo) { if (tajo?.fuera && !todo) return; entero(); tajo = null; bolas = bolas.filter((b) => !todo && tk - b.t < b.d); if (todo) { puno = null; rastro = null; if (accion) deja(); if (franja) crece(0); if (encima) sube(false); } }
  const suelo = () => { const r = lienzo.getBoundingClientRect(); return { x: r.left, y: r.bottom - 1 - sobra }; };
  // La mano, en píxeles de la pantalla
  const mano = (p) => { const S = suelo(); return [S.x + (px + p[0]) * c, S.y + p[1] * c]; };
  function suelta() {
    const { lado, gr, q } = accion, a = (gr * Math.PI) / 180, p = mano(accion.L[accion.i][3]), r = 187 * 0.092 * c, p0 = [p[0] + lado * Math.cos(a) * r, p[1] - Math.sin(a) * r], L = Math.hypot(q.x - p0[0], q.y - p0[1]) || 1, ch = Math.atan2(q.y - p0[1], q.x - p0[0]);
    let de = Math.atan2(-Math.sin(a), lado * Math.cos(a)) - ch; de = entre(-0.39, Math.atan2(Math.sin(de), Math.cos(de)), 0.39);
    const f = L / 2 / Math.cos(de); bolas.push({ p0, p1: [p0[0] + Math.cos(ch + de) * f, p0[1] + Math.sin(ch + de) * f], p2: [q.x, q.y], L, t: tk, d: entre(2, Math.round(L / 110), 3), sem: 1 + (tk % 7), q });
  }
  const curva = (b, u) => { u = entre(0, u, 1); return [0, 1].map((i) => (1 - u) ** 2 * b.p0[i] + 2 * u * (1 - u) * b.p1[i] + u * u * b.p2[i]); };

  // El botón que se rompe: se copia tal como está en ese momento. El de verdad sigue debajo y responde igual.
  function busca(x, y) { return [...document.querySelectorAll("main button")].find((e) => { const r = e.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; }); }
  function retrata(e) {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), br = e.querySelector("canvas.banda"), co = s.backgroundColor.match(/[\d.]+/g)?.map(Number) || [], w = r.width, h = r.height, k = Math.max(2, d);
    if (w < 70 || w > 420 || h > 90 || h < 30 || Math.abs(w - e.offsetWidth) > 3) return null;
    if (br ? !br.width : co.length < 3 || co[3] === 0 || e.querySelector("svg,canvas,img")) return null;
    const cv = document.createElement("canvas"), q = cv.getContext("2d"), mx = br ? 8 : 0, my = br ? 5 : 0; cv.width = Math.round((w + 2 * mx) * k); cv.height = Math.round((h + 2 * my) * k); q.scale(k, k); q.translate(mx, my);
    if (br) q.drawImage(br, -mx, -my, w + 2 * mx, h + 2 * my); else { q.fillStyle = s.backgroundColor; q.beginPath(); q.roundRect(0, 0, w, h, Math.min(h / 2, parseFloat(s.borderTopLeftRadius) || 0)); q.fill(); }
    const tx = e.textContent.trim(); q.fillStyle = s.color; q.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; if ("letterSpacing" in q) q.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(s.textTransform === "uppercase" ? tx.toUpperCase() : tx, w / 2, h / 2 + 1, w - 12);
    return { cv, r, x: r.left - mx, y: r.top - my, w: w + 2 * mx, h: h + 2 * my, rad: br ? h * 0.3 : Math.min(h / 2, parseFloat(s.borderTopLeftRadius) || 1), color: br ? [232, 50, 43] : co.slice(0, 3) };
  }
  function rompe(b) {
    if (roto || !b.q.el) return;
    // el botón de Empezar ya no está en la pantalla: se rompe su copia, entera, y los trozos no vuelven
    const ido = tajo?.fuera && tajo, e = ido ? { style: {}, isConnected: true, getBoundingClientRect: () => ido.r } : busca(b.p2[0], b.p2[1]), F = ido || (e && retrata(e)); if (!F) return; if (ido) tajo = null;
    const sal = b.salto, { w, h, r } = F, x = F.x - zona.x, y = F.y - zona.y, ix = b.p2[0] - zona.x, iy = b.p2[1] - zona.y;
    roto = { t: tk, e, r, dura: ido ? 0.88 : sal ? 9 : 1.72, pisado: sal, bajo: r.top - 6 > suelo().y + sobra - A, tx: M.textura(F.cv), T: M.trocea({ x, y, w, h, ix: entre(x + 14, ix, x + w - 14), iy: entre(y + 10, iy, y + h - 10), R: ido || sal ? 90 : 62, ang: Math.atan2(b.p2[1] - b.p1[1], b.p2[0] - b.p1[0]), sem: b.sem, alto: sal ? 0.25 : 0.8, rad: F.rad, color: F.color.map((v) => v / 255) }) };
    if (ido) for (const o of roto.T.L) o.lejos = false;
    e.style.opacity = 0;
  }
  function entero() { if (!roto) return; roto.e.style.opacity = ""; if (roto.tx) try { M?.gl.deleteTexture(roto.tx); } catch {} roto = null; }

  // El corte: el botón, en dos mitades que resbalan por la línea, caen y se vuelven a juntar. Si la pantalla ya es otra, caen y se van.
  function mitades(F, t, cx) {
    const K = 0.763, S = suelo(), w = F.w, h = F.h, dx = -0.803, dy = 0.596, v0 = (t - 1.02) / 0.34, X0 = (F.x + w / 2 - S.x) * d, Y0 = (F.y + h / 2 - (S.y + 1 + sobra - A)) * d, lx = (cx - F.x - w / 2) * d, lejos = 2 * w * d, giro = Math.min(1, 200 / w), su = S.y - F.y - h / 2;
    if (!F.negro) { const n = (F.negro = document.createElement("canvas")), q = n.getContext("2d"); n.width = F.cv.width; n.height = F.cv.height; q.drawImage(F.cv, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = `rgb(${F.color.map((v) => Math.round(v < 60 ? v + 48 : v * 0.55))})`; q.fillRect(0, 0, n.width, n.height); }
    if (t < 0) { g.drawImage(F.cv, X0 - (w * d) / 2, Y0 - (h * d) / 2, w * d, h * d); return; }
    if (F.fuera && t > 1) return;
    for (const m of [0, 1]) {
      const sg = m ? 1 : -1, y0 = m ? -6 * K : 6 * K; let ox, oy, gi; const ma = F.fuera ? 1e5 : Math.max(3, su - h * 0.74 - y0);
      if (v0 <= 0 || F.fuera) { const a = Math.min(t, 0.16) / 0.16, v = Math.max(0, t - 0.16); ox = (m ? dx * a * a * 13 : 0) * K + sg * 46 * K * v; oy = m ? dy * a * a * 13 * K : 0; let yy = 572 * v * v; gi = sg * v * 0.7; if (yy > ma) { const tb = Math.sqrt(ma / 572), v2 = 1144 * tb * 0.24, s2 = v - tb; yy = s2 < (2 * v2) / 1144 ? ma - v2 * s2 + 572 * s2 * s2 : ma; gi = sg * 0.24 * Math.min(1, tb + s2); } gi = entre(-0.12, gi, 0.12) * giro; oy += yy; }
      else { const e = (1 - Math.min(1, v0)) ** 3; ox = sg * 26 * K * e + (m ? dx * 13 * K * e : 0); oy = ma * e - Math.sin(Math.min(1, v0) * 3.14) * 17; gi = sg * 0.12 * e * giro; }
      const corte = (q = m ? 1 : -1) => { const nx = -dy * q, ny = dx * q; g.beginPath(); g.moveTo(lx - dx * lejos, -dy * lejos); g.lineTo(lx + dx * lejos, dy * lejos); g.lineTo(lx + dx * lejos + nx * lejos, dy * lejos + ny * lejos); g.lineTo(lx - dx * lejos + nx * lejos, -dy * lejos + ny * lejos); g.clip(); };
      g.save(); g.imageSmoothingEnabled = true; g.translate(Math.round(X0 + ox * d), Math.round(Y0 + oy * d)); g.rotate(gi);
      g.save(); g.translate(1.5 * d, 2.3 * d); corte(); g.drawImage(F.negro, (-w * d) / 2, (-h * d) / 2, w * d, h * d); g.restore();
      corte(); g.drawImage(F.cv, (-w * d) / 2, (-h * d) / 2, w * d, h * d);
      const br = v0 > 0 ? Math.min(1, v0 * 1.5) : Math.max(0, 1 - t * 3); if (br > 0.15) { const k = (h * d) / 2 / dy; g.beginPath(); g.strokeStyle = br > 0.6 ? KI[0] : KI[2]; g.lineWidth = 2.3 * d; g.moveTo(lx - dx * k, -dy * k); g.lineTo(lx + dx * k, dy * k); g.stroke(); }
      g.restore();
    }
  }

  function paso() { // un veinticuatroavo de segundo
    tk++; respi++; repasa();
    if (accion) {
      const S = accion, e = S.L[S.i];
      if (++S.j >= e[2]) {
        S.j = 0; S.i++; const s = S.L[S.i];
        if (!s) { accion = null; if (S.en) { S.i = S.L.length - 1; baja(S, corre(S)); } else if (franja) crece(0); if (S.foto) { tajo = null; } if (op.vivo()) ir(rango()[0]); respi = 0; ocio = S.ataque || S.mal ? 1 : Math.max(ocio, 60); if (S.ataque) turno = 2; }
        else if (S.q) { if (s[0] === "carga") S.tc ??= tk; if (s[0] === "sale") { suelta(); S.dado = true; } }
        else if (s[0] === "pico") tem = tk;
        else if (s[0] === "sale") puno = { t0: tk, x: px };
        else if (s[0] === "pega") { S.dado = true; if (S.k === "giro" || S.k === "salto") { tem = tk; const q = S.q2; if (q && M) { abre(); if (S.k === "salto") { const y = suelo().y - S.Z * c + 8; rompe({ p1: [q.x, y - 9], p2: [q.x, y], sem: 2, q, salto: true }); if (roto) S.Z = puno.Z = (suelo().y - roto.r.top) / c; } else rompe({ p1: [q.x - 9, q.y + 3], p2: [q.x, q.y], sem: 88, q }); } return; } if (S.k) { puno = { k: S.k, t0: tk, x: px, Z: S.Z || 0 }; if (S.k === "espada" && S.q2) { const q = S.q2, F = tajo || (M && (busca(q.x, q.y) ? retrata(busca(q.x, q.y)) : null)); if (F) { tajo = F; F.espera = true; const m = F.r; F.cx = entre(m.left + 34, suelo().x + px * c, m.right - 34); F.cy = m.top + m.height / 2; } } } puno.t1 = tk; tem = tk; const q = S.k === "espada" ? null : S.q2; if (q) { puno.y = q.y; if (M) { abre(); rompe({ p1: [q.x - 9, q.y], p2: [q.x, q.y], sem: 4, q }); } } }
        else if (S.k === "salto" && (s[0] === "cae" || s[0] === "suelo")) { tem = tk; if (s[0] === "cae" && roto?.pisado) { roto.pisado = false; roto.salto = true; roto.t = tk; roto.dura = 1.68; } }
        else if (s[0] === "guarda" && puno) puno.tg = tk;
        else if (s[0] === "clic" && puno) puno.tc = tk;
        else if (s[0] === "suelta" && puno) { puno.ts = tk; const F = tajo; if (F) { F.espera = false; F.t = tk; if (!F.fuera) { const e = busca(F.cx, F.cy), G = e && retrata(e); if (!G) tajo = null; else { Object.assign(F, G); F.negro = null; roto = { t: tk, e, r: G.r, dura: 1.36, corte: true }; e.style.opacity = 0; } } } }
        else if (s[4] !== undefined) { pxf = S.x0 + s[4]; px = Math.round(pxf); }
      }
    } else if (mov) anda(); else if (!bolas.length && !roto && --ocio <= 0) solo();
    for (const b of bolas) if (tk - b.t === b.d) { tem = tk; if (M && zona) rompe(b); }
    bolas = bolas.filter((b) => tk - b.t < b.d + 40); if (puno && tk - (puno.g ?? puno.ts ?? puno.t1 ?? tk) > ((puno.k === "espada" && !puno.ts) || puno.g ? 60 : 40)) puno = null; if (rastro && tk - rastro.t > 24) rastro = null; if (deshace && tk - deshace.t > 9) deshace = null; if (alta && !accion?.en && !rastro && !deshace) crece(0);
    if (roto) { const r = roto.e.isConnected && roto.e.getBoundingClientRect(); if (!r || Math.abs(r.top - roto.r.top) > 3 || Math.abs(r.left - roto.r.left) > 3 || (tk - roto.t) / FPS >= roto.dura) { if (roto.corte) tajo = null; entero(); } }
    if (encima && !accion && tk % 6 === 0 && !document.querySelector(".cuenta-atras")) sube(false);
  }
  const cual = () => { if (accion) { const e = accion.L[accion.i]; return e[1][(accion.j >> 1) % e[1].length]; } if (mov && mov.i >= 0) return mov.f === "anda" ? H.anda[mov.lado][mov.k] : H.giro[mov.lado][mov.i][0]; return -1; };

  // ── energía. Se dibuja solo en el trozo de pantalla que hace falta, y al acabar suelta la memoria
  function abre() {
    const S = suelo(), arriba = Math.min(S.y + sobra - A, ...bolas.map((b) => b.p2[1] - 130), accion?.q ? accion.q.y - 130 : 1e9), y = Math.max(0, Math.floor(arriba)), h = Math.ceil(S.y - y + 14);
    if (zona && zona.y <= y && Math.abs(zona.y + zona.h - y - h) < 2) return; if (roto) return;
    cel = Math.max(1, Math.round(0.76 * d)) / d; if (lentos > 40) cel *= 2; zona = { x: S.x, y, h }; M.celda(cel); M.tam(W, h); ef.style.left = S.x + "px"; ef.style.top = y + "px"; ef.style.display = "block";
  }
  function cierra() { if (!zona) return; zona = null; ef.style.display = "none"; M.tam(8, 8); }
  function energia(tt) {
    const S = suelo(), X = (x) => x - zona.x, Y = (y) => y - zona.y, su = Y(S.y), o = oscuro() ? 1 : 0, r = 187 * 0.092 * c, Z = [-1e4, su], e = accion?.q && accion.L[accion.i], carga = e && accion.tc != null && (e[0] === "carga" || e[0] === "tira") && e[3], ul = bolas[bolas.length - 1], de = ul ? tt - ul.t : 99;
    // detrás de él: el aura corta, que crece con la carga y se apaga al soltar
    const k = carga ? Math.min(1, 0.42 + (tt - accion.tc) / 7) : de < 4 ? 1 : 0;
    const detras = () => { M.cierra(); g.save(); g.imageSmoothingEnabled = false; g.globalCompositeOperation = "destination-over"; g.drawImage(ef, Math.round((zona.x - S.x) * d), Math.round((zona.y - (S.y + 1 + sobra - A)) * d), Math.round(ef.width * cel * d), Math.round(ef.height * cel * d)); g.restore(); };
    const quieta = () => {
      const t = Math.max(0, (tt - roto.t) / FPS); if (roto.pisado) return M.rotura(roto.T, -1, roto.tx, "quieto", { tg: t + 0.002, hunde: [0, DOBLA], mueve: [0, cede(tt - roto.t)], brillo: 0.62 });
      if (roto.salto) { const h = cede(8), v = entre(0, (t + 0.05 - 0.9) / 0.4, 1), k = 1 - v * v * (3 - 2 * v), T = roto.T; T.dy = h * k; for (const o of T.L) o.dy = (h + DOBLA * Math.exp(-((Math.hypot(o.c[0] - T.ix, o.c[1] - T.iy) / (T.R * 0.62)) ** 2))) * (o.lejos ? k : 1); }
      M.rotura(roto.T, t + (roto.salto ? 0.05 : 0.004), roto.tx, "quieto", roto.salto ? { brillo: 0.62 * Math.exp(-t * 3) } : {});
    };
    if (accion?.dia) return aura(tt - accion.dia, accion.fin - tt, X(S.x) + px * c, su, o, detras);
    if (roto?.bajo && roto.T) { M.limpia(); quieta(); detras(); }
    if (k) { M.limpia(); M.aura({ x: X(S.x) + px * c, y: su, h: 187 * c * (0.98 + 0.2 * k), t: tt / FPS + 0.33, k, sem: 3, inc: carga || !ul ? 0 : Math.sign(ul.p2[0] - ul.p0[0]) * Math.min(1, de / 3) * 0.55, ido: carga ? 0 : entre(0, (de - 1) / 7, 1) }); detras(); }
    M.limpia();
    if (roto?.T && !roto.bajo) quieta();
    if (carga) { const u = 1 - (1 - Math.min(1, (tt - accion.tc + 1) / 5.5)) ** 3, p = mano(e[3]); M.bola({ x: X(p[0]), y: Y(p[1]), r: r * 0.85 * u * (1 + 0.07 * Math.sin(tt * 1.8)), t: tt / FPS, ang: 0, v: 0, k: u, sem: 1 }); }
    for (const b of bolas) {
      const m = tt - b.t;
      if (m < b.d) { const u = ((m + 0.35) / (b.d + 0.35)) ** 1.1, p = curva(b, u), q = curva(b, u + 0.02), w = curva(b, u - 0.02); M.bola({ x: X(p[0]), y: Y(p[1]), r: r * (b.q.gordo ? 2.1 : 1.35), t: tt / FPS, ang: Math.atan2(q[1] - w[1], q[0] - w[0]), v: entre(0, ((u * b.L) / r - 0.6) / 3.6, 1), k: 1, tope: u * b.L, sem: 1 }); }
      else { const t = (m - b.d) / FPS + (o ? 0.004 : 0.022), R = b.q.gordo ? 48 : b.q.chico || op.vivo() ? 17 : 27, a = Math.atan2(b.p2[1] - b.p1[1], b.p2[0] - b.p1[0]), x = X(b.p2[0]), y = Y(b.p2[1]); M.estallido({ x, y, r: R, t, ang: a, sem: b.sem, oscuro: o, suelo: su, zona: Z }); if (!roto) M.esquirlas({ x, y, r: R * 0.8, t, ang: a, sem: b.sem, suelo: su }); }
    }
    if (puno?.k === "giro") {
      const q = (tt - puno.g) / FPS, w = q + 5 / FPS, x0 = X(S.x) + puno.x * c, x = x0 + H.girada.toca[0] * c, y = su + H.girada.toca[1] * c, li = o ? [0.84, 0.85, 0.87] : [0.043, 0.043, 0.043];
      if (w >= 0) for (const s of [-1, 1]) M.golpe({ x: x0 + (s * 32 - 15) * c, y: su - 1, r: 19 * c, t: w, ang: s > 0 ? 0 : 3.14, dpol: s > 0 ? -0.3 : -2.84, sem: 15 + s, luz: 0, vida: 0.5, zona: Z });
      if (q >= 0) { M.golpe({ x: x + 6 * c, y, r: 56 * c, t: q, ang: -0.1, dpol: 0.1, sem: 7, linea: li, ancho: 3, polvo: 1, vida: 0.55, plano: 1, zona: Z }); M.golpe({ x: x + 8 * c, y: y - 4 * c, r: 30 * c, t: q, ang: -0.5, dpol: -0.6, sem: 9, linea: li, vida: 0.35, luz: 1, polvo: 0, zona: Z }); for (const s of [-1, 1]) M.golpe({ x: x0 + (s * 16 - 37) * c, y: su - 1, r: 20 * c, t: q, ang: s > 0 ? 0 : 3.14, dpol: s > 0 ? -0.3 : -2.84, sem: 4 + s, luz: 0, vida: 0.5, zona: Z }); }
    } else if (puno?.k === "salto") {
      const q = tt - puno.g, w = (q + 6) / FPS, k = (q - 13) / FPS, x = X(S.x) + puno.x * c, x0 = x + puno.x0 * c, y = su - puno.Z * c, li = o ? [0.84, 0.85, 0.87] : [0.043, 0.043, 0.043], pol = (X, y, r, t, s, m) => M.golpe({ x: X, y, r, t, ang: s > 0 ? 0 : 3.14, dpol: s > 0 ? -0.3 : -2.84, sem: 5 + s, luz: 0, vida: 0.5, zona: Z, ...m });
      for (const s of [-1, 1]) { if (w >= 0) pol(x0 + s * 34 * c, su - 1, 20 * c, w, s); if (q >= 0 && q < 8) pol(x + s * 40 * c, y + 2, 15 * c, q / FPS, s, { sem: 8 + s, linea: li, luz: 1, vida: 0.35 }); if (k >= 0) pol(x + s * 44 * c, su - 2, 34 * c, k, s, { sem: 12 + s, linea: li, vida: 0.75, ancho: 2.2 }); }
      if (k >= 0) M.piedras({ x, y: su, h: 150 * c, t: k + 0.34, ts: 0.34, sem: 3 });
    } else if (puno?.k === "patada") {
      const t = (tt - puno.t1) / FPS + 0.002, x0 = X(S.x) + puno.x * c, x = x0 + H.patada.toca[0] * c, y = su + (H.patada.toca[1] - puno.Z) * c - 10 * c, li = o ? [0.84, 0.85, 0.87] : [0.043, 0.043, 0.043];
      M.golpe({ x, y, r: 60 * c, t, ang: -1, dpol: -1.57, sem: 6, linea: li, ancho: 3, polvo: 1, vida: 0.55, plano: 1, zona: Z }); M.golpe({ x, y, r: 44 * c, t, ang: -2.3, dpol: -2.6, sem: 9, linea: li, vida: 0.5, luz: 1, zona: Z });
      if (puno.Z < 20) M.golpe({ x: x0, y: su - 1, r: 19 * c, t, ang: 3.14, dpol: -2.8, sem: 4, luz: 0, vida: 0.5, zona: Z });
      else for (const s of [-1, 1]) M.golpe({ x: x0 + s * 30 * c, y: su - 1, r: 22 * c, t: t - 11 / FPS, ang: s > 0 ? 0 : 3.14, dpol: s > 0 ? -0.3 : -2.84, sem: 12 + s, luz: 0, vida: 0.5, zona: Z });
    } else if (puno?.k === "espada") {
      const q = tt - puno.t1, x0 = X(S.x) + puno.x * c, pan = (x, y) => [x0 + (x - 126) * c, su + (y - 246) * c], dx = -0.803, dy = 0.596, mez = (a, b, u) => a + (b - a) * u, AZ = o ? [[0.102, 0.333, 0.878], [0.455, 0.847, 1], [1, 1, 1]] : [[0.071, 0.188, 0.627], [0.184, 0.549, 1], [0.79, 0.95, 1]];
      if (q < 5) { const u1 = Math.min(1, (q + 1.2) / 2), k0 = Math.min(0.94, Math.max(0, (q - 0.8) / 4)); for (const [dr, an, r0, co] of [[0, 30, 0, 1], [17, 8, 0.25, 0], [-19, 6, 0.35, 0], [27, 4, 0.5, 0], [-29, 3, 0.55, 0]]) { const p = []; for (let j = 0; j <= 12; j++) { const a = mez(-1.3 + r0, 2.34, (j / 12) * u1); p.push(pan(120 + Math.cos(a) * (mez(82, 132, j / 12) + dr), 130 + Math.sin(a) * (mez(116, 112, j / 12) + dr * 0.8))); } M.estela(p, Math.max(1.5, an * (1 - q / 5.5)) * c, co ? AZ : o ? [[0.455, 0.847, 1], [0.79, 0.95, 1], [1, 1, 1]] : [[0.071, 0.188, 0.627], [0.184, 0.549, 1], [0.184, 0.549, 1]], Math.min(0.97, k0 + r0 * 0.2)); } }
      const F = tajo, cx = F ? X(F.cx) : x0, cy = F ? Y(F.cy) : su - 68 * c;
      if (q >= 1 && q < 3.5) { const k = 1 - Math.max(0, q - 2) / 1.5, R = mez(46, 176, Math.min(1, q - 0.6)) * (F ? 1 : 0.6), L = []; M.raya(L, cx - dx * R, cy - dy * R, cx + dx * R, cy + dy * R, 2 * k + 0.5, o ? [1, 1, 1] : [0.18, 0.55, 1], 1); M.raya(L, cx - dx * R * 0.8, cy - dy * R * 0.8, cx + dx * R * 0.8, cy + dy * R * 0.8, k + 0.4, [1, 1, 1], 1); M.tri(L); }
      if (F?.espera && q >= 1) { const L = [], k = F.h / 2 / dy; M.raya(L, cx - dx * k, cy - dy * k, cx + dx * k, cy + dy * k, 0.8, Math.sin(tt * 0.9) > 0 ? [0.79, 0.95, 1] : [0.45, 0.85, 1], 1); M.tri(L); }
      for (const [s, x] of [[-1, -52], [1, 86]]) M.golpe({ x: x0 + x * c, y: su - 1, r: 25 * c, t: q / FPS, ang: s > 0 ? 0 : 3.14, dpol: s > 0 ? -0.3 : -2.84, sem: 21 + s, luz: 0, vida: 0.6, zona: Z });
      const gu = puno.tg === undefined ? -1 : tt - puno.tg + 0.6; if (gu >= 0 && gu < 5) { const u = Math.min(1, (gu + 0.8) / 2.4), p = []; for (let j = 0; j <= 14; j++) { const a = mez(2.4, 5.5, (j / 14) * u); p.push(pan(122 + Math.cos(a) * mez(118, 74, j / 14), 128 + Math.sin(a) * mez(112, 122, j / 14))); } M.estela(p, Math.max(1.4, 15 * (1 - gu / 5.4)) * c, AZ, Math.min(0.95, Math.max(0, (gu - 1) / 4))); }
      const cl = puno.tc === undefined ? -1 : (tt - puno.tc) / FPS; if (cl >= 0 && cl < 0.2) { const p = pan(103, 78); M.golpe({ x: p[0], y: p[1], r: 6, t: cl * 0.7, ang: -0.9, sem: 2, polvo: 0, linea: o ? [1, 1, 1] : [0.18, 0.55, 1] }); }
    } else if (puno) {
      const T = tt - puno.t0, t = puno.t1 === undefined ? -1 : (tt - puno.t1) / FPS, x0 = X(S.x) + puno.x * c, x = x0 + H.puno.toca[0] * c, y = su + H.puno.toca[1] * c;
      M.golpe({ x: x0 - 56 * c, y: su - 1, r: 22 * c, t: T / FPS, ang: 3.14, dpol: -2.8, sem: 3, luz: 0, vida: 0.5, zona: Z });
      if (t >= 0) { M.estallido({ x: x + 8 * c, y, r: 50 * c, t: t * 0.9 + (o ? 0.004 : 0.02), ang: -0.05, sem: 4, oscuro: o, suelo: su, zona: Z }); M.esquirlas({ x: x + 6 * c, y, r: 34 * c, t, ang: 0, sem: 6, suelo: su, n: 20 }); M.golpe({ x: x0 + 70 * c, y: su - 1, r: 19 * c, t, ang: 0, dpol: -0.3, sem: 4, luz: 0, vida: 0.5, zona: Z }); }
    }
    if (roto?.T && !roto.pisado) M.rotura(roto.T, Math.max(0, (tt - roto.t) / FPS) + (roto.salto ? 0.05 : 0.004), roto.tx, "vuela", { suelo: su, grav: 1750 });
    M.cierra();
  }

  // Día completo: prende baja, se encoge un instante, estalla por detrás de él y se queda ardiendo. Mismos tiempos y llamadas que la animación aprobada.
  const PRENDE = 28, PICO = 50, QUEDA = 70, tinte = document.createElement("canvas"), ti = tinte.getContext("2d");
  function aura(q, falta, x, su, o, detras) {
    const sv = (a, b, v) => { v = entre(0, (v - a) / (b - a), 1); return v * v * (3 - 2 * v); }, T0 = (q - PICO) / FPS, fin = sv(0, 20, falta), sube = q < PICO, cae = sube ? sv(PICO - 8, PICO - 2, q) : 0, u = sube ? sv(PRENDE, PICO - 10, q) * 0.42 * (1 - 0.55 * cae) : 0.45 + 0.55 * sv(PICO, PICO + 4, q);
    const fz = sube ? -0.25 - 0.75 * cae : 1.25 * sv(PICO - 1, PICO + 3, q) * (1 - sv(PICO + 7, QUEDA + 16, q)), K = (q < PRENDE ? 0 : 0.1 + 0.9 * u) * fin, ta = (q - PRENDE) / FPS + 2, ts = (q - 18) / FPS;
    if (K > 0.5 && k0 >= 0) { // la luz del aura en él: el canto de abajo y, en claro, un reborde para que no se pierda dentro
      const w = (tinte.width = Math.round(240 * n)), h = (tinte.height = Math.round(250 * n)), X0 = px * n - Math.round(120 * n), Y0 = lienzo.height - Math.round(d) - Math.round(sobra * d) - Math.round(244 * n), fig = (a, b) => dibuja(H, ti, hojas[0], k0, Math.round(120 * n) + a * n, Math.round(244 * n) + b * n, n), tiñe = () => { ti.globalCompositeOperation = "source-in"; ti.fillStyle = KI[1]; ti.fillRect(0, 0, w, h); };
      ti.imageSmoothingEnabled = false; fig(0, 0); ti.globalCompositeOperation = "destination-out"; fig(0, -1); tiñe(); g.drawImage(tinte, X0, Y0);
      if (!o) { tinte.width = w; ti.imageSmoothingEnabled = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) fig(a, b); tiñe(); g.save(); g.globalCompositeOperation = "destination-over"; g.drawImage(tinte, X0, Y0); g.restore(); }
    }
    M.limpia(); for (const [a, b] of [[0, 0], [1.6, 2]]) M.anillo({ x, y: su, r: (118 + a * 22) * c, u: (q - PICO - b) / 15 });
    if (ts >= 0 && fin > 0.3) M.flota({ x, y: su, h: 187 * c, t: ts, sem: 4, p: T0 });
    if (K > 0) M.auraPie({ x, y: su, h: 246 * c, t: ta, fz, g: K, sem: 3 });
    if (T0 >= 0) { M.estallido({ x, y: su - 92 * c, r: 58 * c, t: T0, ang: -Math.PI / 2, sem: 5, suelo: su, oscuro: o }); }
    detras(); M.limpia();
    if (T0 >= 0) for (const l of [0, 1]) M.golpe({ x: x + (l ? -1 : 1) * 34 * c, y: su - 3 * c, r: 26 * c, t: T0, ang: l ? Math.PI : 0, sem: 2 + l, luz: 0, polvo: 1.15, vida: 0.75, plano: 1, zona: [-1e4, su + 3 * c] });
    if (K > 0) M.auraPie({ x, y: su, h: 246 * c, t: ta, fz: Math.min(fz, 0.5), g: K, sem: 3, de: 1 });
    if (ts >= 0 && fin > 0.3) M.flota({ x, y: su, h: 187 * c, t: ts, sem: 4, p: T0, de: 1 });
    M.cierra();
  }
  let k0 = -1; // el dibujo que se ve

  function pinta(fr) {
    aviso = luz = false;
    // Si el móvil no puede con la energía: primero el doble de gruesa y, si ni así, se queda en pegar sin ella
    if (lentos > 240 && !zona && M) { M = null; bolas = []; }
    const hay = M && (bolas.length || roto || puno || tajo || accion?.dia || (accion?.q && accion.tc != null)), o = oscuro() ? 1 : 0; let k = cual(), mi = 0; const ra = rastro ? tk - rastro.t : -1; const i = (respi >> 1) % 48;
    if (k === -1 && oculto) k = -2; if (k === -1) { k = H.reposo[calma.matches ? 0 : i]; mi = ojeo && tk < ojeo.t ? ojeo.lado : mov ? mov.lado : 0; }
    k0 = k; const RA = accion?.R, atras = RA ? accion.L[accion.i][5] : -1, letras = RA ? accion.L[accion.i][7] ?? -1 : -1, t = tk - tem < 4 && !calma.matches ? (1 - (tk - tem) / 4) ** 2 : 0, ty = Math.round(Math.cos(tk * 2.4) * 2 * t), vu = accion?.g ? donde(accion, tk + (hay ? fr : 0) - accion.g) : accion?.en ? corre(accion) : [0, 0], vx = Math.round(vu[0] * n), vy = Math.round(vu[1] * n), firma = [k, px, mi, o, ty, ra, atras, letras, RA?.k, deshace && tk - deshace.t, ...vu].join();
    if (sucio || hay || firma !== pintado) {
      pintado = firma; sucio = false; g.clearRect(0, 0, lienzo.width, lienzo.height); const x = px * n, y = lienzo.height - Math.round(d) - Math.round(sobra * d) + ty; if (tajo && (tajo.fuera || !tajo.espera)) mitades(tajo, tajo.espera ? -1 : (tk + fr - tajo.t) / FPS, tajo.cx ?? 0); if (rastro) for (const w of rastro.letras ? ["efecto", "letras"] : ["efecto"]) { let m = ra; for (const [f, t] of H.tp[rastro.lado][w]) { if (m < t) { if (f >= 0 && m >= 0) dibuja(H, g, hojas[o], f, rastro.x * n, y - Math.round((rastro.alza || 0) * n), n); break; } m -= t; } }
      if (deshace) { let m = tk - deshace.t; for (const [f, t] of deshace.L) { if (m < t) { if (f >= 0) dibuja(deshace.R.H, g, deshace.R.hojas[o], f, deshace.x * n + Math.round(deshace.v[0] * n), y + Math.round(deshace.v[1] * n), n); break; } m -= t; } }
      if (atras >= 0) dibuja(RA.H, g, RA.hojas[o], atras, x + vx, y + vy, n);
      if (k >= 0) dibuja(RA ? RA.H : H, g, (RA || { hojas }).hojas[o], k, x + vx, y + vy, n);
      if (letras >= 0) dibuja(RA.H, g, RA.hojas[o], letras, x + vx, y + vy, n);
      if (mi) for (const [a, b, col] of H.ojos[mi]) { g.fillStyle = col; g.fillRect(Math.round(x + a * n), Math.round(y + (b - H.alza[i]) * n), Math.ceil(n), Math.ceil(n)); }
    }
    if (hay) { if (!roto) abre(); if (zona) energia(tk + fr); } else if (zona) cierra();
  }

  // ── el reloj. Solo se pide imagen cuando toca dibujar: con la energía encendida, todas; si no, se duerme hasta el siguiente cambio.
  const TIC = 1000 / FPS; let alarma = 0, falta = 0, aviso = false, luz = false; // falta: cuánto se ha echado a dormir (0, despierto)
  // Pasos hasta que cambie algo que se vea o que haya que decidir. Ante la duda, uno: los que se salta solo pueden ser pasos en blanco.
  function calmo() { return revisa ? 1 : hasta(); } // mientras tenga pendiente mirar si tiene un botón debajo, atento
  function hasta() {
    if (sucio || aviso || mov || zona || bolas.length || roto || puno || tajo || rastro || deshace || alta || encima || tk - tem < 4) return 1;
    if (accion) { const e = accion.L[accion.i]; return accion.q || accion.dia || accion.g || accion.en || e[1].length > 1 || e[1][0] === -1 ? 1 : Math.max(1, e[2] - accion.j); }
    const ve = (r) => H.reposo[(r >> 1) % 48], k = ve(respi), m = Math.max(1, Math.min(ocio, ojeo && tk < ojeo.t ? ojeo.t - tk : 1e9)); let j = 1; while (j < m && ve(respi + j) === k) j++; return j;
  }
  const pideImagen = () => { alarma = 0; id ||= requestAnimationFrame(rueda); };
  function duerme() {
    clearTimeout(alarma); alarma = 0; falta = 0; if (!vivo || document.hidden) return; if (!W || calma.matches) { falta = Infinity; if (W && revisa) alarma = setTimeout(pideImagen, Math.max(0, revisa - performance.now()) + 4); return; } // hasta que algo le despierte
    const ms = zona ? 0 : calmo() * TIC - resto; if (ms < 24) return pideImagen(); falta = ms; alarma = setTimeout(pideImagen, ms - 12); // se levanta un poco antes, para llegar a la imagen justa
  }
  // Antes de tocarle nada: da los pasos en blanco que llevaba dormido y vuelve a estar atento
  function despierta() {
    if (!vivo) return; let m = calmo(); aviso = true;
    if (falta) { const t = performance.now(); if (falta < Infinity) { resto += entre(0, t - antes, falta + 200); while (--m > 0 && resto >= TIC) { resto -= TIC; paso(); } } antes = t; }
    falta = 0; clearTimeout(alarma); if (!document.hidden) pideImagen();
  }
  function rueda(t) {
    id = 0; if (!vivo) return; const dt = entre(0, t - antes, 200 + (falta < Infinity ? falta : 0)); antes = Math.max(antes, t); if (document.hidden || !W) return duerme();
    try {
      if (calma.matches) { accion = mov = puno = rastro = deshace = null; bolas = []; entero(); repasa(); pinta(0); return duerme(); }
      if (zona) lentos = dt > 26 ? lentos + dt / 16 : Math.max(0, lentos - 0.2);
      resto += dt; let k = 0; while (resto >= TIC) { resto -= TIC; paso(); k = 1; } if (k || zona || luz) pinta(resto / TIC);
    } catch (e) { console.error(e); M = null; zona = null; ef.style.display = "none"; entero(); accion = mov = puno = rastro = deshace = null; bolas = []; if (++fallos > 2) fin(); }
    duerme();
  }
  let fallos = 0; listo = true; if (W && !op.vivo()) coloca();
  // La tarjeta gráfica se prepara en un rato libre, nunca mientras se usa la app
  const luego = window.requestIdleCallback || ((f) => setTimeout(f, 600)); let prepara = setTimeout(() => luego(() => { if (!vivo || calma.matches) return; try { M = motor(ef, { celda: 1, paleta: PALETA, trama: 0, polvo: 4, ...(H.ki && { sale: PALETA.map((c, i) => (i > 0 && i < 7 ? KI[i - 1] : c)), tinta: H.ki[6] }) }); M?.baja(); M?.tam(8, 8); ensaya(M?.junto ? 250 : 2000); } catch (e) { console.error(e); M = null; } }), 1500);
  // Cada efecto se estrena a escondidas, de uno en uno y en ratos libres: si no, se preparan todos en el primer golpe y se atasca la pantalla
  const ensaya = (ms = 250) => { prepara = setTimeout(() => luego(() => { if (!vivo || !M) return; if (zona || accion?.ataque || M.estrena()) ensaya(); }), ms); }; // si no se le puede preguntar a la tarjeta si ya ha compilado, se le da tiempo
  const perdida = (e) => { e.preventDefault(); entero(); M = null; zona = null; ef.style.display = "none"; despierta(); }; ef.addEventListener("webglcontextlost", perdida);
  // Dónde ha tocado por última vez, para ir ahí. Solo escucha: no para ni retrasa nada.
  const tocado = (e) => { despierta(); mirate(350); tocaRato = Math.max(tocaRato, tk + 12 * FPS); const b = e.target?.closest?.("button"); toque = { x: e.clientX, y: e.clientY, el: b, foto: b?.matches(".bot.pri") && !calma.matches ? retrata(b) : null, r: b?.getBoundingClientRect(), chico: !b || b.offsetWidth < 70, en: performance.now() }; corta(); if (accion?.rato) { ocio = pronto() ? 150 : 40; deja(); if (franja && !alta) crece(0); }
    if (!oculto && !accion?.ataque && !accion?.x0 && W && !e.target?.closest?.("button,a,input,textarea,select,label,summary,form,[role=switch]")) { const S = suelo(); if (Math.abs(e.clientX - S.x - px * c) < 60 * c && e.clientY < S.y && e.clientY > S.y - ALTO * c) { mov = null; calma.matches || esquiva(); } } };
  const cambia = () => { despierta(); mirate(250); ocio = pronto() ? 150 : 8; corta(true); }, desliza = (e) => { if (e.target === document) { despierta(); mirate(200); corta(); if (accion?.R) deja(); if (alta) crece(0); ocio = 6; } };
  addEventListener("hashchange", cambia); addEventListener("scroll", desliza, { passive: true, capture: true });
  addEventListener("pointerdown", tocado, { passive: true, capture: true });
  const tema = new MutationObserver(() => { despierta(); luz = true; }); tema.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); calma.addEventListener("change", despierta); document.addEventListener("visibilitychange", despierta);
  id = requestAnimationFrame((t) => { antes = t; rueda(t); });
  function fin(del) { vivo = false; cancelAnimationFrame(id); clearTimeout(alarma); clearTimeout(prepara); ro.disconnect(); tema.disconnect(); calma.removeEventListener("change", despierta); document.removeEventListener("visibilitychange", despierta); removeEventListener("pointerdown", tocado, { capture: true }); removeEventListener("hashchange", cambia); removeEventListener("scroll", desliza, { capture: true }); ef.removeEventListener("webglcontextlost", perdida); entero(); g.clearRect(0, 0, lienzo.width, lienzo.height); ef.style.display = "none"; M?.suelta(del); M = null; }
  return {
    fin,
    ocupado: () => !!(accion || roto || bolas.length),
    // Algo hecho: si acaba de tocar un botón, va a por él; si no, puñetazo al aire. Si ya está en ello, este no se cuenta: nada de colas.
    hecho(tipo) { despierta(); if (calma.matches || !W || !libre()) return; const q = toque && performance.now() - toque.en < 1500 ? toque : {}; toque = null; if (tipo === "sigue" || tipo === "paso" || tipo === "empieza") if (!q.el) return; ocio = 120; ataca(q, tipo); },
    // Entra o sale del entreno: cambia de sitio, pero si está en mitad de un golpe lo acaba antes
    cambia() { despierta(); if (accion?.ataque) return; if (franja) crece(0); mirate(250); if (op.vivo()) { oculto = false; ir(rango()[0]); } else ocio = 6; sucio = true; },
  };
}
