// Música inventada para la demo: se toca todo, pero no suena.
const col = [["#c8321e", "#160505"], ["#1b3fae", "#f4d23c"], ["#2b2b2b", "#ff7a2f"], ["#f1b51c", "#1c1c1c"], ["#0f6e5c", "#f3ead6"], ["#5b2a86", "#ffb3d1"]];
const dib = ["M10 80L45 15 40 48 88 22 52 88 58 56z", "M50 12A38 38 0 1 0 50 88 38 38 0 1 0 50 12M50 34A16 16 0 1 1 50 66 16 16 0 1 1 50 34", "M0 100L30 40 48 66 70 22 100 100z", "M0 58H100V68H0zM0 76H100V82H0zM50 14A20 20 0 0 1 70 50H30A20 20 0 0 1 50 14", "M14 14H40V86H14zM60 14H86V86H60zM40 42H60V58H40z", "M8 50Q29 5 50 50T92 50V68Q71 113 50 68T8 68z"];
const tapa = (k) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${col[k][0]}"/><path fill="${col[k][1]}" fill-rule="evenodd" d="${dib[k]}"/></svg>`);
const T = [["Rompe el saco", "Los Martillos", 201, 0], ["Último asalto", "Nave Norte", 187, 1], ["Humo y hierro", "Los Martillos", 224, 2], ["Kilómetro uno", "Rita Volta", 176, 3], ["No bajes los brazos", "Barrio Sur", 212, 4], ["Tormenta en el garaje", "Nave Norte", 239, 5], ["Tres minutos más", "Rita Volta", 183, 1], ["Domingo con pan", "La Cocina de Elvira", 205, 3], ["Sofrito lento", "La Cocina de Elvira", 231, 2]].map(([n, a, seg, k], i) => ({ uri: "demo:" + i, n, a, ms: seg * 1000, img: tapa(k), mini: tapa(k), ir: null }));
const L = [["Fuerza", [0, 1, 2, 4, 5]], ["Cinta", [3, 6, 4, 1]], ["Cocinar", [8, 7, 3]]].map(([n, l], i) => ({ uri: "demo:lista" + i, n, img: T[l[0]].img, son: l.length, l }));
const AP = [{ id: "m", n: "Tu móvil", tipo: "Smartphone" }, { id: "t", n: "Tele del salón", tipo: "TV" }];
const S = { i: 0, van: 48000, t: Date.now(), play: true, cola: [1, 2, 4, 5], ctx: L[0].uri, ap: "m", auto: { uri: L[0].uri, n: "Fuerza" }, gusta: new Set([0]) };
const sin = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), num = (u) => T.findIndex((x) => x.uri === u);
const pon = (i) => Object.assign(S, { i, van: 0, t: Date.now(), play: true });
const sig = () => { const l = L.find((x) => x.uri === S.ctx).l, n = S.cola.shift() ?? l[0]; if (!S.cola.length) S.cola = [...l.slice(l.indexOf(n) + 1), ...l]; pon(n); };
const suena = () => { const v = S.van + (S.play ? Date.now() - S.t : 0); if (v >= T[S.i].ms) { sig(); return suena(); } return { ...T[S.i], van: v, play: S.play, ctx: S.ctx, gusta: S.gusta.has(S.i), no: [], ap: { ...AP.find((a) => a.id === S.ap), si: true } }; };
export async function demo(b) {
  const x = suena();
  if (b.que === "todo") return { listas: L, aparatos: AP.map((a) => ({ ...a, si: a.id === S.ap })), cola: S.cola.slice(0, 8).map((i) => T[i]), auto: S.auto };
  if (b.que === "parati") return { mas: [4, 1, 0, 6, 2].map((i) => T[i]), grupos: [["Los Martillos", 2], ["Nave Norte", 1], ["Barrio Sur", 4]].map(([n, i]) => ({ uri: "demo:g" + i, n, img: T[i].img })), ultimo: [6, 3, 5, 7].map((i) => T[i]) };
  if (b.que === "busca") return { canciones: T.filter((y) => sin(y.n + " " + y.a).includes(sin(b.q))) };
  if (b.que === "auto") return { auto: (S.auto = b.uri ? { uri: b.uri, n: b.n } : null) };
  if (b.que === "sigue") Object.assign(S, { play: true, t: Date.now() });
  if (b.que === "pausa") Object.assign(S, { van: x.van, play: false });
  if (b.que === "siguiente") sig();
  if (b.que === "anterior") pon(S.i);
  if (b.que === "pon") { S.cola = b.uris.slice(1).map(num); pon(num(b.uris[0])); }
  if (b.que === "cola") S.cola.unshift(num(b.uri));
  if (b.que === "aparato") S.ap = b.id;
  if (b.que === "gusta") S.gusta[b.si ? "add" : "delete"](num(b.uri));
  const l = b.que === "lista" ? L.find((y) => y.uri === b.uri) : b.que === "entreno" && S.auto && S.auto.uri !== S.ctx ? L.find((y) => y.uri === S.auto.uri) : null;
  if (String(b.uri).startsWith("demo:g") && b.que === "lista") pon(+b.uri.slice(6));
  if (l) { S.ctx = l.uri; S.cola = l.l.slice(1); pon(l.l[0]); }
  return suena();
}
