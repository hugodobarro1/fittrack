// Saca en imágenes lo que el móvil pinta al vuelo (cifras, aro, manchas), con el mismo pincel, para que las teles viejas lo enseñen igual.
// Solo hace falta repetirlo si cambia src/lib/brocha.js: `npx vite --port 5199` en una consola y `node scripts/pinceles-tele.mjs` en otra (necesita Playwright).
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)("playwright");
const b = await chromium.launch(), p = await b.newPage();
await p.goto("http://localhost:5199/?demo");
const o = await p.evaluate(async () => {
  const { deCifra, llena, mancha, pinta, TONOS, vierte } = await import("/src/lib/brocha.js"), HUESO = ["#cfc8bb", "#ece6da", "#f3eee4", "#ffffff"], o = {};
  const hoja = (n, w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); f(x); o[n] = c.toDataURL().split(",")[1]; };
  const cifra = (n, q, tonos, z) => { const a = (q === ":" || q === "," ? 40 : 84) + 32; hoja(n, Math.round(a * z), Math.round(172 * z), (x) => { x.scale(z, z); pinta(x, deCifra(q, 2), a / 2 - (q === ":" || q === "," ? 25 : 50), 16, 1, tonos); }); };
  for (const q of "0123456789:,") { const n = q === ":" ? "d" : q === "," ? "c" : q; cifra("r" + n, q, TONOS, 1.8); cifra("h" + n, q, HUESO, 1.5); }
  for (const q of "123") cifra("g" + q, q, TONOS, 4);
  const circulo = (s, r, a, de) => llena(Array.from({ length: 150 }, (_, i) => { const g = de + (i / 149) * 6.42, q = r * (1 + 0.012 * Math.sin(g * 2 + s)); return [150 + Math.cos(g) * q, 150 + Math.sin(g) * q]; }), a, s, { largo: 3, huecos: 2 });
  hoja("aro", 640, 640, (x) => { x.scale(640 / 300, 640 / 300); vierte(x, circulo(5, 128, 10.5, -1.62), "#f3eee4"); });
  hoja("aroya", 640, 640, (x) => { x.scale(640 / 300, 640 / 300); vierte(x, circulo(5, 128, 10.5, -1.62), "#ff4433"); });
  for (const s of [1, 2, 3]) hoja("punto" + s, 150, 150, (x) => { x.scale(0.5, 0.5); vierte(x, circulo(s, 122, 9, s * 1.3), "#f3eee4"); });
  hoja("puntosi", 150, 150, (x) => { mancha(x, 75, 75, 62, TONOS[1]); x.beginPath(); x.fillStyle = TONOS[1]; x.arc(75, 75, 50, 0, 7); x.fill(); });
  hoja("manchas", 1280, 720, (x) => { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, l = 0.5 + Math.random() * 0.6; mancha(x, 640 + Math.cos(a) * l * 640, 360 + Math.sin(a) * l * 340, 5 + Math.random() ** 2.2 * 60); } });
  hoja("fondo", 1280, 720, (x) => { x.translate(640, 360); x.rotate(-0.36); [[-0.27, 11], [0.25, 7]].forEach(([y, s]) => { x.save(); x.translate(-900, 720 * y); vierte(x, llena(Array.from({ length: 90 }, (_, i) => [(i / 89) * 1800, Math.sin(i / 30) * 6]), 75, s, { largo: 1.6 }), "#130f0f"); x.restore(); }); });
  hoja("banda", 1280, 420, (x) => vierte(x, llena(Array.from({ length: 90 }, (_, i) => [-60 + (i / 89) * 1400, 210 + (0.5 - i / 89) * 110]), 130, 7), "#e8322b"));
  hoja("seco", 460, 150, (x) => { x.fillRect(0, 0, 460, 150); x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; for (let i = 0; i < 52; i++) { const X = Math.random() * 460, Y = Math.random() * 150, l = 14 + Math.random() ** 2 * 130; x.globalAlpha = 0.55 + Math.random() * 0.45; x.lineWidth = 0.6 + Math.random() ** 2 * 1.9; for (const d of [0, -460]) { x.beginPath(); x.moveTo(X + d, Y); x.lineTo(X + d + l, Y - l * 0.05); x.stroke(); } } });
  return o;
});
mkdirSync("public/tele", { recursive: true });
for (const k in o) writeFileSync(`public/tele/${k}.png`, Buffer.from(o[k], "base64"));
await b.close();
