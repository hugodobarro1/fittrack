// Lo que cuesta cada vuelta al almacén (Upstash cobra por orden, también las de dentro del guion) y que ahorrar no pierda ni pise nada.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Un Redis de mentira que cuenta órdenes y bytes que salen. El guion, igual que el de verdad: más abajo se comparan.
function almacen() {
  const m = new Map(), n = { ordenes: 0, sale: 0 }, h = (k) => m.get(k) || m.set(k, new Map()).get(k);
  const r = {
    get: (k) => m.get(k) ?? null, mget: (...k) => k.map((x) => m.get(x) ?? null), set: (k, v, o = {}) => (o.nx && m.has(k) ? null : (m.set(k, v), "OK")), del: (k) => +m.delete(k), expire: () => 1,
    sadd: (k, v) => { m.set(k, (m.get(k) || new Set()).add(v)); return 1; }, scard: (k) => m.get(k)?.size || 0, sismember: (k, v) => +!!m.get(k)?.has(v), smembers: (k) => [...(m.get(k) || [])],
    hset: (k, o) => { for (const f in o) h(k).set(f, o[f]); return 1; }, hsetnx: (k, f, v) => (h(k).has(f) ? 0 : (h(k).set(f, v), 1)), hlen: (k) => m.get(k)?.size || 0, hexists: (k, f) => +h(k).has(f), hkeys: (k) => [...h(k).keys()], hdel: (k, ...f) => f.filter((x) => h(k).delete(x)).length, hgetall: (k) => [...(m.get(k) || [])].flat(), hget: (k, f) => h(k).get(f) ?? null,
    eval(_g, [kh, kr], [d, c, ...a]) {
      const c0 = h(kh), antes = +m.get(kr) || 0, uso = []; let rev = antes; n.ordenes++; d = +d;
      if (+c) { n.ordenes++; let nuevas = false; for (let i = 0; i < a.length; i += 3) { const [k, t, v] = a.slice(i, i + 3), x = c0.get(k)?.match(/^(\d+)\|\d+\|([\s\S]*)$/); nuevas ||= !x; if (!x || +t > +x[1] || (+t === +x[1] && v > x[2])) uso.push(k, `${t}|${antes + 1}|${v}`); } if (nuevas) n.ordenes++; }
      if (uso.length) { rev++; n.ordenes += 2; for (let i = 0; i < uso.length; i += 2) c0.set(uso[i], uso[i + 1]); m.set(kr, String(rev)); }
      if (d === antes) return [String(rev), ...uso];
      if (d === rev) return [String(rev)];
      n.ordenes++; return [String(rev), ...[...c0].filter(([, v]) => +v.split("|")[1] > d || d > rev).flat()];
    } };
  for (const k in r) { const f = r[k]; r[k] = async (...a) => { n.ordenes++; const x = f(...a); await null; n.sale += JSON.stringify(x ?? null).length; return x; }; }
  return { ...r, m, async cuesta(f) { n.ordenes = n.sale = 0; const x = await f(); return { x, ...n }; } };
}
// Cada función de Vercel tiene su memoria: otra copia de los módulos es otra función, recién despierta.
async function funcion() {
  vi.resetModules();
  const [C, G, P, S, A] = await Promise.all(["casa", "google", "copias", "spotify", "avisos"].map((x) => import(`../src/lib/servidor-${x}.js`)));
  return { ...C, ...G, ...P, ...S, ...A, sync: async (casa, desde = 0, cambios = {}) => (await C.atiende(r, { accion: "sync", casa, desde, cambios })).body };
}
let r, a, casa; const c = (n, t = 1e12, v = { a: 1 }) => Object.fromEntries(Array.from({ length: n }, (_, i) => ["x/" + i, { t, v }]));
beforeEach(async () => { r = almacen(); a = await funcion(); casa = (await a.atiende(r, { accion: "crear" })).body.casa; await a.sync(casa, 0, c(50)); });
afterEach(() => vi.unstubAllGlobals());

describe("lo que cuesta cada vuelta", () => {
  it("móvil: sin novedad, una orden; un toque o un lote de 300, seis", async () => {
    await a.sync(casa, 1);
    expect(await r.cuesta(() => a.sync(casa, 1))).toMatchObject({ x: { rev: 1, cambios: {} }, ordenes: 1 });
    expect((await r.cuesta(() => a.sync(casa, 1, { "y/1": { t: 1e12, v: 1 } }))).ordenes).toBeLessThanOrEqual(6);
    const l = Object.fromEntries(Array.from({ length: 300 }, (_, i) => ["z/" + i, { t: 1e12, v: i }])), x = await r.cuesta(() => a.sync(casa, 2, l));
    expect(x.ordenes).toBeLessThanOrEqual(6); expect(x.x.cambios).toEqual(l);
  });
  it("abrir la app no relee la casa si la función la tiene al día", async () => {
    const x = await r.cuesta(() => a.sync(casa, 0)), y = await r.cuesta(() => a.sync(casa, 0));
    expect(Object.keys(x.x.cambios)).toHaveLength(50); expect(y.x).toEqual(x.x); expect([y.ordenes, y.sale < 50]).toEqual([1, true]);
  });
  it("tele: sin novedad, una orden con casa y calendario; Spotify, ninguna", async () => {
    await a.sync(casa, 1, { "cfg/google": { t: 1e12, v: { movil: 1 } }, "cfg/spotify": { t: 1e12, v: { si: true } } });
    const ev = Array.from({ length: 100 }, (_, i) => ({ id: "e" + i, ini: 1, n: "Cita", fecha: "2027-01-02", finFecha: "2027-01-02" }));
    await a.dejaMovil(r, casa, await a.leeCasa(r, casa), { hechos: [], eventos: ev });
    r.m.set("spot:" + a.huellaDe(casa), JSON.stringify({ a: "A", r: "R", hasta: Date.now() + 9e6 }));
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ is_playing: true, item: { uri: "u", name: "n" } })));
    const b = await funcion(), vuelta = async () => { const R = await b.leeCasa(r, casa); return (await Promise.all([b.eventosDe(r, casa, R), b.musicaTele(r, casa, R)]))[0]; };
    expect(await vuelta()).toHaveLength(100);
    const x = await r.cuesta(vuelta); expect(x.x).toHaveLength(100); expect([x.ordenes, x.sale < 100]).toEqual([1, true]);
    expect((await r.cuesta(() => b.musica(r, { casa, que: "suena" }, ""))).ordenes).toBe(0);
  });
  it("el reloj, recién despierto: parte de la base y el gasto no crece con los años", async () => {
    await a.sync(casa, 1, Object.fromEntries(Array.from({ length: 300 }, (_, i) => ["comido/" + i, { t: 1e12, v: { cena: "lentejas", kcal: 700 } }])));
    const sin = await r.cuesta(async () => (await funcion()).leeCasa(r, casa)); await a.foto(r, casa);
    const con = await r.cuesta(async () => (await funcion()).leeCasa(r, casa)); expect(con.x).toEqual(sin.x); expect(con.sale).toBeLessThan(sin.sale / 4); expect(con.ordenes).toBe(2);
    expect((await r.cuesta(() => a.pasada(r, a.casaDe(a.huellaDe(casa))))).ordenes).toBe(1); // nadie a quien avisar
  });
});

describe("ahorrar no pierde ni pisa nada", () => {
  it("entre dos aparatos gana el último, y quien pierde recibe lo del otro", async () => {
    await a.sync(casa, 1, { "x/1": { t: 1e12 + 9, v: "uno" } });
    const y = await a.sync(casa, 1, { "x/1": { t: 1e12 + 5, v: "tarde" }, "n/1": { t: 5, v: "suyo" } });
    expect(y.rev).toBe(3); expect(y.cambios["x/1"].v).toBe("uno"); expect(y.cambios["n/1"].v).toBe("suyo");
    const R = await (await funcion()).leeCasa(r, casa); expect([R["x/1"].v, R["n/1"].v]).toEqual(["uno", "suyo"]);
  });
  it("un aparato que va por detrás, por delante o en otra cuenta se pone al día entero", async () => {
    await a.sync(casa, 1, { "x/0": { t: 1e12 + 1, v: null } });
    expect(await a.sync(casa, 1)).toEqual({ rev: 2, cambios: { "x/0": { t: 1e12 + 1, v: null } } });
    expect(Object.keys((await a.sync(casa, 99)).cambios)).toHaveLength(50);
  });
  it("la base vieja no resucita lo borrado ni tapa lo nuevo, y una rota se ignora", async () => {
    await a.leeCasa(r, casa); await a.guardaBase(r, casa); const kb = "base:" + a.huellaDe(casa);
    await a.sync(casa, 1, { "x/0": { t: 1e12 + 1, v: null }, "x/1": { t: 1e12 + 1, v: "nuevo" } });
    let R = await (await funcion()).leeCasa(r, casa); expect([R["x/0"].v, R["x/1"].v, Object.keys(R).length]).toEqual([null, "nuevo", 50]);
    r.m.set(kb, "rota"); expect(await (await funcion()).leeCasa(r, casa)).toEqual(R);
    await a.leeCasa(r, casa); await a.guardaBase(r, casa); r.m.set("rev:" + a.huellaDe(casa), "1"); // el almacén ha vuelto atrás: la base es del futuro y no vale
    for (const [k, v] of r.m.get("casa:" + a.huellaDe(casa))) r.m.get("casa:" + a.huellaDe(casa)).set(k, v.replace(/\|2\|.*/, '|1|"atrás"'));
    R = await (await funcion()).leeCasa(r, casa); expect(R["x/1"].v).toBe("atrás");
  });
  it("leer y escribir a la vez desde varias funciones acaba igual en todas", async () => {
    const f = [a, await funcion(), await funcion()];
    await Promise.all(Array.from({ length: 60 }, async (_, i) => { const x = f[i % 3]; if (i % 4) return x.leeCasa(r, casa); const R = await x.leeCasa(r, casa); await x.escribeCasa(r, casa, { ["w/" + i]: i, "x/3": i }, R); if (i === 20) await x.guardaBase(r, casa); }));
    const fin = await Promise.all([...f, await funcion()].map((x) => x.leeCasa(r, casa)));
    for (const R of fin) { expect(R).toEqual(fin[0]); for (let i = 0; i < 60; i += 4) expect(R["w/" + i].v).toBe(i); }
  });
  it("el calendario nuevo se ve en la vuelta siguiente, aunque lo deje otra función o se quede a medias", async () => {
    await a.sync(casa, 1, { "cfg/google": { t: 1e12, v: { movil: 1 } } });
    const b = await funcion(), e = (n) => [{ id: "e", ini: 1, n, fecha: "2027-01-02", finFecha: "2027-01-02" }], ve = async (x) => (await x.eventosDe(r, casa, await x.leeCasa(r, casa)))[0]?.n, deja = async (n) => a.dejaMovil(r, casa, await a.leeCasa(r, casa), { hechos: [], eventos: e(n) });
    await deja("uno"); expect([await ve(b), await ve(b)]).toEqual(["uno", "uno"]);
    await deja("dos"); expect([await ve(b), await ve(a)]).toEqual(["dos", "dos"]);
    const kv = "googv:" + a.huellaDe(casa), kg = "goog:" + a.huellaDe(casa); r.m.set(kv, "a-medias"); expect(await ve(b)).toBe("dos");
    r.m.set(kg, r.m.get(kg).replace("dos", "tres")); expect(await ve(b)).toBe("tres");
  });
});

describe("el aparato", () => {
  let disco, pet, oye; const espera = (ms = 20) => new Promise((s) => setTimeout(s, ms));
  async function abre() { // una pestaña nueva sobre el mismo almacenamiento
    await espera(150); // que la de antes acabe de guardar
    vi.resetModules(); oye = {}; pet = []; const pon = (n, f) => (oye[n] ||= []).push(f);
    vi.stubGlobal("location", { search: "" }); vi.stubGlobal("addEventListener", pon); vi.stubGlobal("document", { visibilityState: "visible", addEventListener: pon }); vi.stubGlobal("setInterval", () => 0);
    vi.stubGlobal("localStorage", { getItem: (k) => disco.get(k) ?? null, setItem: (k, v) => { disco.escritas++; disco.set(k, v); } });
    vi.stubGlobal("fetch", async (_u, o) => { const b = JSON.parse(o.body); pet.push(b); const x = await a.atiende(r, b); return { ok: x.status === 200, json: async () => x.body }; });
    const Y = await import("../src/lib/sync.js"), S = await import("../src/lib/store.js"); Y.arranca(); await espera(); return { Y, S };
  }
  const esconde = async () => { await espera(150); document.visibilityState = "hidden"; for (const f of [...(oye.visibilitychange || []), ...(oye.pagehide || [])]) f(); };
  beforeEach(() => { disco = new Map([["hoy:casa:este-aparato", JSON.stringify({ casa })]]); disco.escritas = 0; });
  it("una vuelta sin novedad ni guarda ni repinta", async () => {
    const { Y, S } = await abre(); await espera(150); const R = S.estado(), L = S.estadoLocal(), n = disco.escritas; expect(Object.keys(R)).toHaveLength(50);
    await Y.sincroniza(); await espera(150); expect(pet.at(-1).desde).toBe(1); expect([S.estado() === R, S.estadoLocal() === L, disco.escritas - n]).toEqual([true, true, 0]);
  });
  it("al abrir sigue por donde iba, y trae lo que pasó mientras", async () => {
    await abre(); await esconde(); await a.sync(casa, 1, { "x/0": { t: 1e12 + 1, v: null }, "n/1": { t: 1e12, v: 7 } });
    const { S } = await abre(); expect(pet[0].desde).toBe(1); expect([S.estado()["x/0"].v, S.estado()["n/1"].v]).toEqual([null, 7]);
  });
  it("si lo guardado no es lo que tenía, es de otra casa o ha pasado un día, lo lee todo", async () => {
    await abre(); await esconde(); const k = "hoy:casa", bueno = disco.get(k), por = disco.get("hoy:por-donde-iba");
    const x = JSON.parse(bueno); delete x["x/7"]; disco.set(k, JSON.stringify(x)); let p = await abre(); expect(pet[0].desde).toBe(0); expect(p.S.estado()["x/7"].v).toEqual({ a: 1 });
    for (const mal of [{ casa: "f".repeat(32) }, { leido: Date.now() - 864e5 - 1 }]) { disco.set(k, bueno); disco.set("hoy:por-donde-iba", JSON.stringify({ ...JSON.parse(por), ...mal })); await abre(); expect(pet[0].desde).toBe(0); }
    disco.set(k, bueno); disco.set("hoy:por-donde-iba", por); await abre(); expect(pet[0].desde).toBe(1);
  });
  it("lo escrito sin conexión sale al volver aunque siga por donde iba", async () => {
    const { S } = await abre(); await espera(150); vi.stubGlobal("fetch", async () => { throw new Error("sin red"); }); S.escribe({ "x/2": "mío" }); await esconde();
    await abre(); expect(pet[0]).toMatchObject({ desde: 1, cambios: { "x/2": { v: "mío" } } }); expect((await (await funcion()).leeCasa(r, casa))["x/2"].v).toBe("mío");
  });
  it("si cambias de casa a mitad de una pregunta, la respuesta vieja no cuenta", async () => {
    const { Y, S } = await abre(), otra = "e".repeat(32); r.m.get("casas").add(a.huellaDe(otra)); await a.sync(otra, 0, { "o/1": { t: 1, v: 1 } });
    await a.sync(casa, 1, { "ajeno/1": { t: 1, v: 1 } }); const va = Y.sincroniza(); await Y.entraEnCasa(otra); await va; await espera(); expect(S.estado()["ajeno/1"]).toBeUndefined(); expect(S.estado()["o/1"].v).toBe(1);
  });
});

// El guion de verdad contra el de mentira, si en esta máquina hay Redis.
const hay = (() => { try { execFileSync("redis-server", ["--version"]); execFileSync("redis-cli", ["--version"]); return true; } catch { return false; } })();
describe.skipIf(!hay)("el guion, en un Redis de verdad", () => {
  it("hace lo mismo y cuesta lo mismo", async () => {
    const d = mkdtempSync(join(tmpdir(), "hoy-")), s = join(d, "s"), p = spawn("redis-server", ["--port", "0", "--unixsocket", s, "--save", "", "--dir", d], { stdio: "ignore" }), cli = (...x) => execFileSync("redis-cli", ["-s", s, "--json", ...x], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    try {
      await vi.waitFor(() => cli("PING"), { timeout: 5000 });
      const par = ([rev, ...l]) => [rev, Object.fromEntries(l.flatMap((x, i) => (i % 2 ? [] : [[x, l[i + 1]]])))], f = almacen(); let rev = 0;
      for (const [desde, l] of [[0, [["a", 5, 1], ["ñ", 5, "é|x"]]], [1, [["a", 4, 9], ["b", 1, null]]], [1, [["a", 5, 2]]], [0, []], [3, []], [3, [["a", 1, 1]]], [9, []], [2, [["c", 7, { x: [] }], ["a", 1, 0]]]]) {
        const args = [String(desde), String(l.length), ...l.flatMap(([k, t, v]) => [k, String(t), JSON.stringify(v)])]; cli("CONFIG", "RESETSTAT");
        const x = JSON.parse(cli("EVAL", a.LUA, "2", "h", "r", ...args)), de = [...cli("INFO", "commandstats").matchAll(/cmdstat_(\w+):calls=(\d+)/g)].filter(([, n]) => !/config|info|hello|command|ping/.test(n)).reduce((t, [, , n]) => t + +n, 0), y = await f.cuesta(() => f.eval(a.LUA, ["h", "r"], args));
        expect(par(x)).toEqual(par(y.x)); if (l.length) expect(de).toBeLessThanOrEqual(y.ordenes); rev = +x[0];
      }
      expect(rev).toBe(4);
    } finally { p.kill(); rmSync(d, { recursive: true, force: true }); }
  });
});
