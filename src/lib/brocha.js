// La brocha del entreno. Cifras pintadas: una brocha de cerdas recorre cada trazo. Cada cerda lleva su tinta, se seca, salta y se abre en los giros.
const arco = (cx, cy, rx, ry, a, z, n) => Array.from({ length: n + 1 }, (_, i) => { const g = ((a + ((z - a) * i) / n) * Math.PI) / 180; return [cx + Math.cos(g) * rx, cy + Math.sin(g) * ry]; });
export const CIFRAS = {
  0: [[...arco(50, 69, 33, 58, -62, -420, 16)]],
  1: [[[24, 44], [40, 32], [56, 10]], [[57, 6], [54, 60], [50, 136]]],
  2: [[[16, 44], [28, 18], [56, 10], [78, 30], [68, 62], [40, 96], [14, 124]], [[10, 122], [44, 124], [96, 116]]],
  3: [[[14, 20], [46, 18], [84, 12]], [[84, 12], [62, 36], [40, 58]], [[36, 58], [66, 56], [84, 82], [70, 118], [40, 130], [10, 114]]],
  4: [[[58, 6], [38, 46], [10, 90]], [[6, 90], [46, 90], [98, 82]], [[72, 40], [68, 84], [62, 138]]],
  5: [[[86, 12], [56, 16], [26, 18]], [[30, 12], [26, 38], [20, 64]], [[18, 64], [48, 50], [78, 66], [80, 98], [54, 126], [10, 120]]],
  6: [[[76, 6], [48, 28], [26, 62], ...arco(49, 96, 31, 33, 190, -10, 9), ...arco(49, 92, 29, 25, -30, -150, 5)]],
  7: [[[10, 20], [46, 20], [90, 12]], [[90, 10], [66, 52], [48, 92], [38, 138]]],
  8: [[[80, 34], [68, 14], ...arco(50, 36, 25, 26, -80, -190, 6), [38, 58], [58, 72], ...arco(50, 99, 32, 30, -30, 175, 9), [28, 78], [48, 64], [70, 48], [78, 30], [66, 12]]],
  9: [[[80, 36], ...arco(50, 41, 29, 30, -40, -360, 13)], [[82, 14], [78, 66], [58, 138]]],
  ",": [[[27, 122], [20, 146]]],
  ":": [[[24, 48], [30, 54]], [[21, 98], [27, 104]]],
};
export const ANCHO = (c) => (c === ":" ? 50 : 100);
// El latigazo: rápido y casi seco. El de la banda ancha es el mismo gesto con una brocha de pared.
const TRAZO = { w: 11, n: 54, seco: 0.86, giro: 1.5, fijo: 0.15, gordo: 1.35, pre: 1.5, cola: 0.45, roce: 0.8, gotas: 9 }, BANDA = { ...TRAZO, w: 13.5, n: 150, seco: 0.42, gordo: 0.6, pre: 0.5, gotas: 0 };
export const TONOS = ["#b3201f", "#e03029", "#ff4433", "#ff6f58"];
const azar = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mezcla = (a, b, k) => a + (b - a) * k;
function curva(P) { const r = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.9)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; r.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } r.push(P[P.length - 1]); let s = r; for (let v = 0; v < 2; v++) s = s.map((_, i) => { const w = Math.min(9, i, s.length - 1 - i); let x = 0, y = 0; for (let k = -w; k <= w; k++) { x += s[i + k][0]; y += s[i + k][1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; }); return s; }
const giraA = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Devuelve los toques en orden: [x0,y0,x1,y1,grosor,tono 0-1], con `t` normalizado para animar
export function trazos(cifra, semilla = 1, camino) {
  const E = camino ? BANDA : TRAZO, out = []; let largo = 0; const cs = (camino || CIFRAS[cifra]).map(curva); cs.forEach((c) => (largo += c.length + 14)); let van = 0;
  cs.forEach((P, si) => {
    const R = azar(semilla * 977 + si * 131 + String(cifra).charCodeAt(0) * 17), N = P.length, corto = cifra === ":" || cifra === ",";
    const dir = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(N - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
    // La brocha gira con retraso respecto al trazo: por eso en las curvas se retuerce y se abre
    let ang = dir[0]; const th = dir.map((d) => { ang += giraA(ang, d) * 0.16; return ang; });
    const cur = dir.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) { const a = dir[Math.max(0, Math.min(N - 1, i + k - 1))], b = dir[Math.max(0, Math.min(N - 1, i + k))]; s += giraA(a, b); } return s; });
    const pres = P.map((_, i) => { const t = i / (N - 1), en = Math.min(1, i / 5), sal = 1 - Math.max(0, (t - 0.72) / 0.28) ** 1.6 * 0.42 * E.pre; return (0.86 + 0.14 * en) * Math.max(0.3, sal) * (1 + Math.min(0.3, Math.abs(cur[i]) * 0.28 * E.giro)); });
    const cer = Array.from({ length: E.n }, (_, i) => { const o = (i / (E.n - 1)) * 2 - 1 + (R() - 0.5) * 0.05, borde = Math.abs(o); return { o, carga: 0.55 + R() * 0.75 - (borde > 0.85 ? 0.25 : 0), g: E.gordo * (0.45 + R() * 0.75) * (borde > 0.92 ? 0.6 : 1), tono: R(), f: R() * 99, v: 0.05 + R() * 0.09, sale: (R() ** 1.7) * 13 * (0.4 + E.cola), entra: R() ** 2 * 7, raya: R() < 0.13 * E.roce }; });
    const veta = Array.from({ length: 7 }, () => [R() * 2 - 1, 0.03 + R() * 0.07, 0.15 + R() * 0.6, 0.35 + R() * 0.65]);
    const pun = (c, i) => { const q = Math.max(0, Math.min(N - 1, i)), ex = i - q, j = Math.round(q), p = P[j], nor = th[j] + Math.PI / 2, f = -0.72, a = nor + giraA(nor, Math.cos(nor - f) < 0 ? f + Math.PI : f) * E.fijo * (corto ? 0 : 1), w = E.w * pres[j], abre = 1 + Math.abs(cur[j]) * 0.1 * E.giro, tiembla = Math.sin(i * 0.21 + c.f) * 0.22; return [p[0] + Math.cos(a) * (c.o * w * abre + tiembla) + Math.cos(dir[j]) * ex * 0.9, p[1] + Math.sin(a) * (c.o * w * abre + tiembla) + Math.sin(dir[j]) * ex * 0.9]; };
    const B = 46, pt = 1 / largo, tira = new Map();
    const cierra = (c) => { const q = tira.get(c); if (q && q.p.length > 1) out.push({ p: q.p, g: (c.g * q.g) / q.n, tono: q.tono / q.n, t: q.t, dt: pt }); tira.delete(c); };
    for (let i = -7; i < N + 15; i++) for (const c of cer) {
      if (i < -c.entra || i > N - 1 + (corto ? c.sale * 0.25 : c.sale)) { cierra(c); continue; }
      const j = Math.max(0, Math.min(N - 1, i)), t = j / (N - 1), k = Math.abs(cur[j]), kAntes = Math.abs(cur[Math.max(0, j - 13)]);
      // Tinta: baja con el recorrido, se amontona dentro del giro y falta justo después, por fuera
      const fuera = c.o * Math.sign(cur[Math.max(0, j - 8)] || 1);
      let tin = c.carga + 0.55 - t * E.seco * 1.25 * Math.min(1.2, N / 90) + Math.min(0.55, k * 0.5) * (fuera < 0 ? 1 : 0.1) - Math.min(0.75, kAntes * 0.62) * E.giro * (fuera < 0.1 ? 0.35 : 1);
      for (const [vo, va, vi, vf] of veta) if (t > vi && t < vf + 0.2 && Math.abs(c.o - vo) < va) tin -= 0.55 * E.roce;
      if (c.raya && i > 4) tin -= 0.6;
      const ru = Math.sin(i * c.v + c.f) * 0.5 + Math.sin(i * c.v * 2.7 + c.f * 3) * 0.3 + Math.sin(i * 0.9 + c.f * 7) * 0.14;
      if (tin + ru * 0.5 < 0.28) { cierra(c); continue; }
      const fin = i > N - 1 ? 1 - (i - N + 1) / (c.sale + 1) : 1, x = pun(c, i);
      let q = tira.get(c); if (!q) tira.set(c, (q = { p: [], g: 0, tono: 0, n: 0, t: (van + i + 7) / largo }));
      q.p.push(x); q.n++; q.g += (0.35 + 0.65 * fin) * Math.min(1.15, 0.62 + tin * 0.45);
      q.tono += Math.max(0, Math.min(1, 0.5 + (c.tono - 0.5) * 1.25 + (tin - 0.8) * 0.12 - (k > 0.25 && fuera > 0.2 ? 0.12 : 0)));
      if ((i + ((c.f * 7) | 0)) % B === 0) { cierra(c); tira.set(c, { p: [x], g: 0, tono: 0, n: 0, t: (van + i + 7) / largo }); }
    }
    for (const c of cer) cierra(c);
        if (!corto) { const e = P[N - 1], d = dir[N - 1]; for (let g = 0; g < E.gotas; g++) { const l = 8 + R() ** 2 * 26, a = d + (R() - 0.5) * 0.9; const x = e[0] + Math.cos(a) * l + (R() - 0.5) * 12, y = e[1] + Math.sin(a) * l, r = 0.5 + R() ** 3 * 2; out.push({ p: [[x, y], [x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6]], g: r * 1.7, tono: 0.8, t: (van + N + 6) / largo }); } }
    van += N + 14;
  });
  return out.sort((a, b) => a.t - b.t);
}
// tonos: de la cerda más seca a la más cargada
export function pinta(ctx, tr, x, y, esc, tonos = TONOS, desde = 0, hasta = 1) {
  ctx.lineCap = "round";
  for (const s of tr) {
    if (s.t >= hasta) break;
    const dt = s.dt || 0, a = dt ? Math.max(0, Math.floor((desde - s.t) / dt)) : 0, z = dt ? Math.min(s.p.length - 1, Math.floor((hasta - s.t) / dt)) : s.p.length - 1;
    if (dt ? a >= z : s.t < desde) continue;
    ctx.lineCap = dt ? "butt" : "round"; ctx.strokeStyle = tonos[Math.min(tonos.length - 1, (s.tono * tonos.length) | 0)]; ctx.lineWidth = s.g * esc; ctx.beginPath();
    for (let i = a; i <= z; i++) ctx[i > a ? "lineTo" : "moveTo"](x + s.p[i][0] * esc, y + s.p[i][1] * esc);
    ctx.stroke();
  }
}

const guardados = {};
export const deCifra = (c, s = 1) => (guardados[c + s] ||= trazos(c, s));
// Una mancha que se queda: borde irregular, salpicaduras alrededor y algún goteo.
export function mancha(x, X, Y, r, c = TONOS[1 + ((Math.random() * 2) | 0)]) {
  const R = Math.random, n = 22, f = R() * 9; x.fillStyle = x.strokeStyle = c; x.lineCap = "round"; x.beginPath();
  for (let i = 0; i <= n; i++) { const a = (i / n) * 6.283, q = r * (0.72 + 0.16 * Math.sin(a * 3 + f) + 0.12 * Math.sin(a * 7 + f * 2) + (i % 5 === 2 && i < n ? 0.35 * Math.abs(Math.sin(f + i)) : 0)); x[i ? "lineTo" : "moveTo"](X + Math.cos(a) * q, Y + Math.sin(a) * q); }
  x.fill();
  for (let i = 0; i < 7; i++) { const a = R() * 6.283, l = r * (1.2 + R() * 1.8), s = r * (0.04 + R() * 0.13); x.beginPath(); x.arc(X + Math.cos(a) * l, Y + Math.sin(a) * l, s, 0, 7); x.fill(); }
  if (r > 7 && R() < 0.6) { const l = r * (0.9 + R() * 2.4), o = X + (R() - 0.5) * r; x.lineWidth = Math.max(1.5, r * 0.13); x.beginPath(); x.moveTo(o, Y); x.lineTo(o, Y + l); x.stroke(); x.beginPath(); x.arc(o, Y + l, x.lineWidth * 0.8, 0, 7); x.fill(); }
}
export const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Pintura llena: un solo color, sin hebras. Lo que la hace brocha es el canto irregular, el final en lenguas y algún hueco seco junto al final.
// `P`: el recorrido. `a`: medio ancho. Devuelve contornos cerrados: los que se pintan (`pon`) y los que se vacían (`quita`).
export function llena(P, a, semilla = 1, { largo = 1, huecos = 3 } = {}) {
  const R = azar(semilla * 7919 + 13), N = P.length, f = R() * 9; let T = 0; for (let i = 1; i < N; i++) T += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const u = (a / T) * largo, no = P.map((_, i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(N - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; });
  const en = (t, o) => { const x = Math.max(0, Math.min(1, t)) * (N - 1), i = Math.min(N - 2, Math.floor(x)), k = x - i; return [0, 1].map((j) => mezcla(P[i][j], P[i + 1][j], k) + mezcla(no[i][j], no[i + 1][j], k) * o * a); };
  const canto = (t, s) => { const q = (t * T) / a; return s * (0.9 + 0.05 * Math.sin(q * 0.9 + f * s) + 0.03 * Math.sin(q * 2.3 + f * 2 * s) + 0.018 * Math.sin(q * 6.1 + f * 3)); };
  // Un extremo: lenguas afiladas de distinto largo. `d`: 1 al final, -1 al principio
  const punta = (d, lejos, hondo) => { const m = 5, r = [], b = d > 0 ? 1 : 0; let o = -0.86; const v = () => en(b - d * u * (lejos + hondo * (0.5 + R() * 0.5)), o); for (let k = 0; k < m; k++) { const an = 1.72 / m * (0.7 + R() * 0.6), fin = k === m - 1 ? 0.86 : Math.min(0.8, o + an), pt = b - d * u * lejos * R() * 0.9, c = o + (fin - o) * (0.35 + R() * 0.3); r.push(en(pt - d * u * 0.12, c - (fin - o) * 0.2), en(pt, c), en(pt - d * u * 0.12, c + (fin - o) * 0.2)); o = fin; if (k < m - 1) r.push(v()); } return r; };
  const de = u * 0.5, a1 = 1 - u * 1.25, pasos = Math.max(24, Math.round(T / a * 5)), pon = [], quita = [], c = [];
  for (let i = 0; i <= pasos; i++) { const t = mezcla(de, a1, i / pasos); c.push(en(t, canto(t, -1))); }
  c.push(...punta(1, 0.8, 0.9));
  for (let i = pasos; i >= 0; i--) { const t = mezcla(de, a1, i / pasos); c.push(en(t, canto(t, 1))); }
  c.push(...punta(-1, 0.3, 0.35).reverse()); pon.push(c);
  const lasca = (t, o, l, g) => { const r = []; for (let i = 0; i <= 12; i++) { const k = i / 12; r.push(en(t + l * k, o - g * Math.sin(k ** 1.5 * 3.14))); } for (let i = 11; i > 0; i--) { const k = i / 12; r.push(en(t + l * k, o + g * 0.7 * Math.sin(k ** 1.5 * 3.14))); } return r; };
  for (let k = 0; k < huecos; k++) quita.push(lasca(1 - u * (2.6 + R() * 1.1), -0.62 + (k / Math.max(1, huecos - 1)) * 1.24 + (R() - 0.5) * 0.2, u * (1.5 + R()), 0.025 + R() * 0.035));
  pon.push(lasca(0.1 + R() * 0.3, -1.02, u * (2 + R() * 2.5), 0.03), lasca(0.35 + R() * 0.3, 1.02, u * (2 + R() * 2.5), 0.03));
  return { pon, quita };
}
export function vierte(x, { pon, quita }, color) {
  const v = (l) => { x.beginPath(); for (const r of l) { r.forEach((p, i) => x[i ? "lineTo" : "moveTo"](p[0], p[1])); x.closePath(); } x.fill(); };
  x.save(); x.fillStyle = color; v(pon); x.globalCompositeOperation = "destination-out"; v(quita); x.restore();
}
