import { beforeEach, describe, expect, it } from "vitest";
import { atiende, lugar } from "../src/lib/servidor-casa.js";

// Un Redis de mentira con caducidad, lo justo para unir aparatos.
function almacen() {
  const m = new Map(), s = new Set(); let t = 0;
  const vivo = (k) => { const x = m.get(k); if (x && x.fin <= t) m.delete(k); return m.get(k); };
  return {
    pasa: (seg) => { t += seg; }, claves: () => [...m.keys()],
    async scard() { return s.size; }, async sadd(_, v) { s.add(v); }, async sismember(_, v) { return s.has(v) ? 1 : 0; },
    async get(k) { return vivo(k)?.v ?? null; }, async del(k) { m.delete(k); }, async getdel(k) { const v = vivo(k)?.v ?? null; m.delete(k); return v; },
    async set(k, v, { ex = Infinity, nx } = {}) { if (nx && vivo(k)) return null; m.set(k, { v, fin: t + ex }); return "OK"; },
    async hset(k, o) { m.set(k, { v: { ...vivo(k)?.v, ...o }, fin: vivo(k)?.fin ?? Infinity }); }, async expire(k, n) { if (vivo(k)) m.get(k).fin = t + n; },
    async hgetall(k) { return Object.entries(vivo(k)?.v || {}).flat(); }, async hdel(k, f) { if (vivo(k)) delete m.get(k).v[f]; },
  };
}
const CASA_IP = { ip: "81.0.0.1", origen: "https://hoy.app" }, OTRA = { ip: "90.0.0.2", origen: "https://hoy.app" };
let r, casa; const pide = async (b, red = CASA_IP, t = 1e12) => { const x = await atiende(r, b, t, red); return { ok: x.status === 200, ...x.body }; };
beforeEach(async () => { r = almacen(); casa = (await pide({ accion: "crear" })).casa; });

describe("unir aparatos", () => {
  it("una tele en la misma red sale sola en el móvil y con un sí entra", async () => {
    const t = await pide({ accion: "codigo" });
    expect(t.qr.n).toBeGreaterThan(20);
    expect((await pide({ accion: "cerca", casa })).l).toMatchObject([{ codigo: t.codigo, que: "tele" }]);
    expect((await pide({ accion: "esperar", codigo: t.codigo, secreto: t.secreto })).casa).toBe(null);
    expect((await pide({ accion: "unir", casa, codigo: t.codigo })).ok).toBe(true);
    expect((await pide({ accion: "cerca", casa })).l).toEqual([]);
    expect((await pide({ accion: "esperar", codigo: t.codigo, secreto: t.secreto })).casa).toBe(casa);
    expect((await pide({ accion: "esperar", codigo: t.codigo, secreto: t.secreto })).ok).toBe(false); // la llave se recoge una vez
  });
  it("desde otra red no se ve, pero con el código o la cámara se une igual", async () => {
    const t = await pide({ accion: "codigo", que: "movil" }, OTRA);
    expect((await pide({ accion: "cerca", casa })).l).toEqual([]);
    expect((await pide({ accion: "unir", casa, codigo: t.codigo })).ok).toBe(true);
    expect((await pide({ accion: "cerca", casa }, OTRA)).l).toEqual([]);
  });
  it("nadie de fuera entra ni mira", async () => {
    const t = await pide({ accion: "codigo" }), mala = "0".repeat(32);
    expect((await pide({ accion: "cerca", casa: mala })).error).toBe("casa-no-existe");
    expect((await pide({ accion: "unir", casa: mala, codigo: t.codigo })).ok).toBe(false);
    expect((await pide({ accion: "pase", casa: mala })).ok).toBe(false);
    await pide({ accion: "unir", casa, codigo: t.codigo });
    expect((await pide({ accion: "esperar", codigo: t.codigo, secreto: mala })).casa).toBeUndefined(); // saber el número no basta
    expect((await pide({ accion: "unir", casa, codigo: t.codigo })).ok).toBe(false); // ni se vuelve a usar
    expect(r.claves().join()).not.toContain("81.0.0.1");
    // lo que diga quien pregunta sobre su red no cuenta
    await pide({ accion: "codigo", ip: "81.0.0.1", red: CASA_IP }, OTRA);
    expect((await pide({ accion: "cerca", casa })).l.length).toBe(0);
  });
  it("los códigos caducan y no se pueden amontonar", async () => {
    for (let i = 0; i < 12; i++) expect((await pide({ accion: "codigo" })).ok).toBe(true);
    expect((await pide({ accion: "codigo" })).error).toBe("prueba-otra-vez");
    expect((await pide({ accion: "cerca", casa })).l.length).toBe(3);
    expect((await pide({ accion: "cerca", casa }, CASA_IP, 1e12 + 601e3)).l).toEqual([]);
  });
  it("el pase de un móvil nuevo vale una vez y cinco minutos", async () => {
    const p = await pide({ accion: "pase", casa }), pase = p.enlace.match(/^https:\/\/hoy\.app\/#entra-([a-f0-9]{32})$/)[1];
    expect(r.claves().join()).not.toContain(pase); // se guarda su huella, no el pase
    expect((await pide({ accion: "entrar", pase }, OTRA)).casa).toBe(casa);
    expect((await pide({ accion: "entrar", pase }, OTRA)).error).toBe("pase-caducado");
    const q = (await pide({ accion: "pase", casa })).enlace.slice(-32); r.pasa(301);
    expect((await pide({ accion: "entrar", pase: q })).error).toBe("pase-caducado");
    expect((await pide({ accion: "entrar", pase: "x" })).error).toBe("pase-caducado");
    expect((await pide({ accion: "entrar", pase: "0".repeat(32) })).error).toBe("pase-caducado");
  });
  it("dos aparatos de la misma casa con IPv6 cuentan como la misma red", () => {
    expect(lugar("2001:db8:1:2:aaaa::1")).toBe(lugar("2001:0db8:1:2:bbbb:1:2:3"));
    expect(lugar("2001:db8:1:2::1")).not.toBe(lugar("2001:db8:1:3::1"));
    expect(lugar("2001:db8::1")).toBe(lugar("2001:db8:0:0:5::1"));
  });
});
