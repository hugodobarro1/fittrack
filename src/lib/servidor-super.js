// Pregunta a las tiendas por los productos y sus precios. Solo lee y solo para quien tiene la llave de la casa; los carritos no pasan por aquí.
import { createHash } from "node:crypto";
import { CARREFOURS } from "../data/carrefour.js";
import { codigo, deOFF } from "./producto.js";
import { cpBueno, deCarrefour, deMercadona, TIENDAS } from "./super.js";

const fallo = (codigo, estado = 502) => Object.assign(new Error(codigo), { codigo, estado });
const pide = async (u, o = {}) => {
  let r;
  try { r = await fetch(u, { ...o, headers: { "user-agent": "Hoy/2 (uso personal)", accept: "application/json", ...o.headers }, signal: AbortSignal.timeout(9000) }); } catch { throw fallo("tienda-no-responde"); }
  if (!r.ok) { console.error("super", new URL(u).host, r.status); throw fallo([401, 403, 429].includes(r.status) ? "tienda-no-deja" : "tienda-no-responde"); }
  return r;
};
// Una respuesta que no trae la lista no es «no hay nada»: si se guardara, tres horas sin productos.
const lista = (l) => { if (!Array.isArray(l)) throw fallo("tienda-no-responde"); return l; };
const DIA = 86400;

// Buscador público de la propia web de Mercadona: clave de solo lectura, la misma para todo el mundo.
const ALGOLIA = { app: "7UZJKL1DJ0", clave: "9d8f2e39e90df472b4f2e559a116fe17" };
const MERCADONA = {
  async zona(cp) {
    const r = await pide("https://tienda.mercadona.es/api/postal-codes/actions/change-pc/", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ new_postal_code: cp }) });
    const z = r.headers.get("x-customer-wh");
    if (!/^[a-z0-9]{2,8}$/.test(z || "")) throw fallo("sin-reparto", 404);
    return z;
  },
  async busca(z, qs) {
    if (qs.length > 40) return [...await this.busca(z, qs.slice(0, 40)), ...await this.busca(z, qs.slice(40))]; // su buscador admite 50 de una vez
    const r = await pide(`https://${ALGOLIA.app.toLowerCase()}-dsn.algolia.net/1/indexes/*/queries`, { method: "POST", headers: { "content-type": "application/json", "X-Algolia-Application-Id": ALGOLIA.app, "X-Algolia-API-Key": ALGOLIA.clave }, body: JSON.stringify({ requests: qs.map((q) => ({ indexName: `products_prod_${z}_es`, params: new URLSearchParams({ query: q, hitsPerPage: "24" }).toString() })) }) });
    const d = await r.json().catch(() => null);
    return qs.map((_, i) => lista(d?.results?.[i]?.hits).map(deMercadona).filter(Boolean));
  },
};
const CARREFOUR = {
  // Su web no contesta a servidores; el buscador sí. La tienda es la más cercana de la misma provincia.
  async zona(cp) {
    const l = CARREFOURS.filter((x) => x[0].slice(0, 2) === cp.slice(0, 2)).sort((a, b) => Math.abs(a[0] - cp) - Math.abs(b[0] - cp));
    if (!l.length) throw fallo("sin-reparto", 404);
    return l[0][1];
  },
  sitio: (z) => CARREFOURS.find((x) => x[1] === z)?.[2],
  async busca(z, qs) {
    const out = [];
    for (let i = 0; i < qs.length; i += 6) out.push(...await Promise.all(qs.slice(i, i + 6).map(async (q) => {
      const r = await pide(`https://api.empathy.co/search/v1/query/carrefour/search?${new URLSearchParams({ query: q, lang: "es", catalog: "food", rows: "24", start: "0", store: z })}`), d = await r.json().catch(() => null);
      return lista(d?.catalog?.content).map(deCarrefour).filter(Boolean);
    })));
    return out;
  },
};
export const DE = { mercadona: MERCADONA, carrefour: CARREFOUR };

export async function precios(r, b) {
  const T = Object.hasOwn(TIENDAS, b.tienda) && DE[b.tienda];
  if (!T) throw fallo("tienda", 400);
  if (!cpBueno(b.cp)) throw fallo("codigo-postal", 400);
  const bus = Array.isArray(b.busca) ? b.busca.slice(0, 140).filter((x) => typeof x?.k === "string" && x.k.length < 80 && typeof x.q === "string" && x.q.trim() && x.q.length <= 60) : [];
  if (!bus.length) throw fallo("lista-vacia", 400);
  const kz = `super:zona:${b.tienda}:${b.cp}`;
  let z = await r.get(kz);
  if (!z) { z = await T.zona(b.cp); await r.set(kz, z, { ex: 30 * DIA }); }
  const qs = [...new Set(bus.map((x) => x.q.trim()))].sort(), kp = `super:precios2:${b.tienda}:${z}:${createHash("sha256").update(JSON.stringify(qs)).digest("hex").slice(0, 24)}`;
  let g = b.fresco ? null : JSON.parse(await r.get(kp) || "null");
  if (!g) { const ps = await T.busca(z, qs); g = { cuando: Date.now(), de: Object.fromEntries(qs.map((q, i) => [q, ps[i]])) }; if (ps.some((l) => l.length)) await r.set(kp, JSON.stringify(g), { ex: 3 * 3600 }); }
  // Una cosa puede buscarse con varios nombres: se intercalan para respetar lo que la tienda pone primero en cada uno.
  const de = {};
  for (const x of bus) (de[x.k] ||= []).push(g.de[x.q.trim()] || []);
  const mezcla = (ls) => [...new Map(Array.from({ length: Math.max(...ls.map((l) => l.length)) }, (_, i) => ls.map((l) => l[i]).filter(Boolean)).flat().map((p) => [p.id, p])).values()];
  return { cuando: g.cuando, sitio: T.sitio?.(z), res: Object.fromEntries(Object.entries(de).map(([k, ls]) => [k, mezcla(ls)])) };
}

// Un producto por su código de barras. Open Food Facts lo rellena la gente: lo que llega se limpia antes de guardarlo.
const OFF = "https://world.openfoodfacts.org/api/v2/product/", CAMPOS = "code,product_name,product_name_es,generic_name,generic_name_es,brands,quantity,product_quantity_unit,serving_size,serving_quantity,serving_quantity_unit,nutriments";
export async function producto(r, b) {
  const ean = typeof b.codigo === "string" && codigo(b.codigo);
  if (!ean) throw fallo("codigo-no-valido", 400);
  const k = "super:producto:" + ean, ya = JSON.parse(await r.get(k) || "null");
  if (ya) return { producto: ya };
  let res, d;
  try {
    res = await fetch(`${OFF}${ean}.json?fields=${CAMPOS}`, { headers: { "user-agent": "Hoy/2", accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (res.status === 404) throw fallo("producto-no-esta", 404);
    if (!res.ok) { console.error("producto", res.status); throw fallo("productos-no-responde"); }
    const t = await res.text();
    if (t.length > 3e5) throw fallo("productos-no-responde");
    d = JSON.parse(t);
  } catch (e) { throw e.codigo ? e : fallo("productos-no-responde"); }
  const p = deOFF(d, ean);
  if (!p) throw fallo("producto-no-esta", 404);
  await r.set(k, JSON.stringify(p), { ex: 30 * DIA });
  return { producto: p };
}
