import { describe, expect, it } from "vitest";
import { AGENTES, elige } from "../src/lib/agentes.js";
import { aplica, revisa, soloNuevo } from "../src/lib/plan.js";
import { aplicaOrden, atajo, comprueba, contexto, HERRAMIENTAS, memoria, preguntaNoche, usa } from "../src/lib/claude-casa.js";
import { delDia, tocan } from "../src/lib/recordatorios.js";
import { conversa, cuesta, revisaCharla } from "../src/lib/servidor-claude.js";
import { subValida } from "../src/lib/servidor-avisos.js";
import { agenda, avisos, cajones, compra, congelador, eventos, planEntreno, siguienteSesion, tocaCinta, tocaEntreno } from "../src/lib/motor.js";
import { enPausa, inicio, pausa, reanuda } from "../src/lib/pausa.js";
import { datosTele, haceTele } from "../src/lib/tele.js";
import { fusiona, porRestaurar, val } from "../src/lib/registros.js";
import * as H from "../src/lib/hacer.js";
import * as E from "../src/lib/entreno.js";
import { ALIMENTOS } from "../src/data/alimentos.js";
import { RECETAS } from "../src/data/recetas.js";
import * as M from "../src/lib/motor.js";
import { iso, masDias } from "../src/lib/fecha.js";
import { recibePlan } from "../src/lib/servidor-plan.js";
import { generateKeyPairSync, sign } from "node:crypto";

let t = 1000;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: ++t }])));
const hoy = iso(new Date()), ctx = { hoy, google: [] };

describe("Claude", () => {
  it("no acepta entradas que no cumplen el esquema", () => {
    const e = HERRAMIENTAS.find((x) => x.name === "peso").input_schema;
    expect(comprueba(e, { kg: 74 })).toEqual([]);
    for (const x of [{}, { kg: "74" }, { kg: 7400 }, { kg: 74, otra: 1 }, null]) expect(comprueba(e, x).length).toBeGreaterThan(0);
    expect(usa("borra_todo", {}, {}, ctx).error).toBe(true);
  });
  it("lo comido fuera del menú sustituye a la comida y no se apunta dos veces", () => {
    const x = { fecha: hoy, nombre: "Tortilla", kcal: 300, p: 20, c: 2, g: 22, en_lugar_de: "Cena" }, r = usa("apunta_comida", x, {}, ctx);
    const R = pon({}, r.cambios);
    expect(val(R, `comido/${hoy}/Cena`).m.kcal).toBe(300);
    expect(usa("apunta_comida", x, R, ctx).error).toBe(true);
  });
  it("un plan imposible no se guarda", () => {
    expect(usa("plan", { plan: { titulo: "x", nutricion: { kcal: 600 } } }, {}, ctx).cambios).toBeUndefined();
    expect(usa("plan", { plan: { titulo: "x", nutricion: { kcal: 2900 } } }, {}, ctx).cambios["cfg/nutricion"].kcal).toBe(2900);
  });
  it("una etiqueta corrige un alimento y se puede volver atrás", () => {
    const antes = ALIMENTOS.leche.kcal, r = usa("etiqueta", { id: "leche", n: "Leche X", kcal: 47, p: 3.3, c: 4.8, g: 1.6 }, {}, ctx), R = pon({}, r.cambios);
    expect(ALIMENTOS.leche.kcal).toBe(47);
    pon(R, { "alimento/leche": null });
    expect(ALIMENTOS.leche.kcal).toBe(antes);
    expect(usa("etiqueta", { n: "Mal leída", kcal: 47, p: 33, c: 48, g: 16 }, {}, ctx).error).toBe(true);
  });
  it("el contexto lleva lo de hoy y no la conexión con Google", () => {
    const R = pon({}, { "cfg/google": { url: "u", clave: "secreta" }, "memoria/a": { t: "No le sienta bien el pan", fecha: hoy } }), c = contexto(R, new Date());
    expect(c).toContain(hoy); expect(c).toContain("No le sienta bien el pan"); expect(c).not.toContain("secreta");
    expect(preguntaNoche(R, new Date())).toMatch(/\?$/);
  });
  it("mover un evento de Google le deja la misma duración", () => {
    const g = [{ id: "e1", g: "g1", cal: "c", ini: 5, n: "Dentista", fecha: hoy, finFecha: hoy, hora: "17:00", fin: "17:45" }];
    const R = pon({}, usa("agenda", { accion: "cambia", id: "ge1", hora: "18:00" }, {}, { hoy, google: g }).cambios), e = eventos(R, hoy, g)[0];
    expect([e.hora, e.fin]).toEqual(["18:00", "18:45"]);
    expect(usa("agenda", { accion: "borra", id: "ge1" }, {}, { hoy, google: [{ ...g[0], solo: true }] }).error).toBe(true);
  });
  it("cuenta el gasto y revisa lo que llega", () => {
    expect(cuesta({ input_tokens: 1e6, output_tokens: 1e6 }, "claude-opus-5-6")).toBe(24);
    expect(cuesta({ input_tokens: 1e6, output_tokens: 1e6 }, "claude-sonnet-5-6")).toBe(12);
    expect(revisaCharla({ mensajes: [{ de: "yo", t: "hola" }] })).toBe(true);
    expect(revisaCharla({ mensajes: [{ de: "claude", t: "hola" }] })).toBe(false);
    expect(revisaCharla({ mensajes: [{ de: "yo", t: "x" }], fotos: ["https://x"] })).toBe(false);
  });
});

describe("El equipo", () => {
  const redis = { get: async () => 0, incrbyfloat: async () => 0, expire: async () => 0, hincrbyfloat: async () => 0, hincrby: async () => 0 };
  const falso = (guion, pet = []) => ({ pet, beta: { messages: { stream(q) { pet.push({ ...q, messages: [...q.messages] }); const c = guion.shift(); return { on(e, f) { if (c.t) f(c.t); }, finalMessage: async () => ({ model: q.model, usage: { input_tokens: 1000, output_tokens: 100 }, stop_reason: c.usa ? "tool_use" : "end_turn", content: c.usa ? [{ type: "tool_use", id: "t", name: c.usa[0], input: c.usa[1] }] : [{ type: "text", text: c.t }] }) }; } } } });
  it("cada mensaje va a quien le toca y se sigue con el mismo un rato", () => {
    const de = { "He comido una hamburguesa": "nutricion", "Estoy cansado, ¿entreno igual?": "entreno", "Dentista mañana a las 5": "dia", "La app no me deja borrar un táper": "taller", "Cámbiame el plan para comer más": "plan" };
    for (const [t, k] of Object.entries(de)) expect(elige(t), t).toBe(k);
    const ahora = 1e12, ultimo = { con: "entreno", m: ahora - 60e3 };
    expect(elige("vale, hazlo", { ultimo, ahora })).toBe("entreno");
    expect(elige("vale, hazlo", { ultimo: { ...ultimo, m: ahora - 3600e3 }, ahora })).toBe("dia");
    expect(elige("Hola", { fotos: 1 })).toBe("nutricion");
  });
  it("sus herramientas y sus datos existen", () => {
    for (const [k, a] of Object.entries(AGENTES)) { a.usa.forEach((n) => expect(HERRAMIENTAS.some((h) => h.name === n), n).toBe(true)); expect(contexto({}, new Date(), [], { ve: a.ve, de: k })).toContain(hoy); }
  });
  it("cada uno lee su memoria y la de todos", () => {
    const R = pon({}, { "memoria/a": { t: "le gusta el arroz", fecha: hoy, de: "nutricion" }, "memoria/b": { t: "vive solo", fecha: hoy } }), c = contexto(R, new Date(), [], { ve: ["memoria"], de: "entreno" });
    expect(c).toContain("vive solo"); expect(c).not.toContain("arroz");
  });
  it("al pasar un mensaje contesta el otro, no se pierde lo hecho ni se repite", async () => {
    const f = falso([{ usa: ["peso", { kg: 74 }] }, { usa: ["pasa", { a: "entreno", nota: "le duele el codo" }] }, { t: "Para." }]), m = [];
    await conversa({ redis, R: {}, b: { con: "dia", mensajes: [{ de: "yo", t: "peso 74 y me duele el codo" }] }, manda: (x) => m.push(x), cliente: f });
    expect(m.filter((x) => x.con).map((x) => x.con)).toEqual(["dia", "entreno"]);
    expect(m.filter((x) => x.c).length).toBe(1); expect(m.at(-1)).toMatchObject({ fin: 1 }); expect(m.at(-1).usd).toBeCloseTo(0.009);
    const u = JSON.stringify(f.pet[2].messages); expect(f.pet[2].messages.length).toBe(1); expect(u).toContain("le duele el codo"); expect(u).toContain("Peso: 74 kg");
  });
  it("nadie usa una herramienta que no es suya", async () => {
    const f = falso([{ usa: ["plan", { plan: { titulo: "x", nutricion: { kcal: 2900 } } }] }, { t: "No puedo." }]), m = [];
    await conversa({ redis, R: {}, b: { con: "taller", mensajes: [{ de: "yo", t: "x" }] }, manda: (x) => m.push(x), cliente: f });
    expect(m.some((x) => x.c)).toBe(false);
  });
  it("al ordenar la memoria no se toca lo tuyo ni lo de tus asesores", () => {
    const R = pon({}, { "memoria/mia": { t: "a", fecha: hoy, mio: true }, "memoria/fija": { t: "b", fecha: hoy, fijo: true }, "memoria/x": { t: "c", fecha: hoy } });
    const c = aplicaOrden(R, { resumen: "r", anade: [{ t: "C", de: "todos" }, { t: "nuevo", de: "entreno" }], cambia: [{ id: "fija", t: "z" }], borra: ["mia", "x", "nada"] }, { hoy, hasta: 9 }), k = Object.keys(c);
    expect(c["hilo/resumen"]).toEqual({ t: "r", hasta: 9 }); expect(c["memoria/x"]).toBeNull(); expect(k).not.toContain("memoria/mia"); expect(k).not.toContain("memoria/fija"); expect(k.length).toBe(3);
    expect(aplicaOrden(R, { resumen: "r" }, { hoy, hasta: 9 })).toBeNull();
  });
  it("el plan trae memoria y al repetirlo no se duplica", () => {
    const p = { titulo: "x", memoria: { nutricion: ["uno", "dos"] } }; expect(revisa(p)).toEqual([]); expect(revisa({ titulo: "x", memoria: { otro: ["a"] } }).length).toBe(1);
    let R = pon({}, aplica(p, {}, hoy)); R = pon(R, aplica({ titulo: "x", memoria: { nutricion: ["tres"] } }, R, hoy)); expect(memoria(R).map((m) => m.t)).toEqual(["tres"]);
  });
  it("lo fácil lo contesta la app, y ante la duda no", () => {
    const d = new Date(), a = (t) => atajo(t, {}, d);
    expect(a("Peso 74,3").cambios["peso/" + hoy]?.kg ?? JSON.stringify(a("Peso 74,3").cambios)).toSatisfy((x) => x === 74.3 || String(x).includes("74.3"));
    expect(Object.values(a("Añade yogur y kiwis a la compra").cambios).length).toBe(2);
    expect(a("¿Cuántas calorías llevo?").t).toMatch(/kcal/);
    for (const t of ["He comido una hamburguesa", "¿Qué ceno si estoy malo?", "peso mucho", "Peso 743", "¿Cuántas calorías llevo de más?"]) expect(a(t), t).toBeNull();
  });
});

describe("Avisos", () => {
  const f = "2026-12-30", R = pon({}, { "evento/a": { n: "Dentista", fecha: f, hora: "17:00" } }), a = (h, m) => new Date(2026, 11, 30, h, m);
  it("cada aviso cae dentro de alguna pasada, aunque el reloj se retrase", () => {
    for (const x of delDia(R, a(6, 0))) {
      let n = 0;
      for (let m = 360; m < 1440; m += 15) if (tocan(R, a(0, m + 14)).some((y) => y.k === x.k)) n++;
      expect(n, x.k).toBeGreaterThan(0);
    }
  });
  it("respeta lo que has apagado y no pregunta dos veces", () => {
    expect(delDia(R, a(6, 0)).some((x) => x.k === "noche")).toBe(true);
    expect(delDia(pon(R, { "cfg/avisos": { agenda: false } }), a(6, 0)).some((x) => x.tipo === "agenda")).toBe(false);
    expect(delDia(pon(R, { ["diario/" + f]: { animo: 4 } }), a(6, 0)).some((x) => x.k === "noche")).toBe(false);
  });
  it("solo llama a servicios de avisos conocidos", () => {
    const keys = { p256dh: "a", auth: "b" };
    expect(subValida({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys })).toBe(true);
    expect(subValida({ endpoint: "https://fcm.googleapis.com.malo.com/x", keys })).toBe(false);
  });
});

describe("Congelador y entreno", () => {
  it("mover, juntar y separar no pierde ni inventa raciones", () => {
    let R = pon({}, H.meteTaper({}, "lentejas", 4, 0));
    const suma = () => congelador(R).reduce((s, x) => s + x.quedan, 0), id = congelador(R)[0].id;
    R = pon(R, H.mueveTaper(R, id, 2, { nivel: 2 })); expect(suma()).toBe(4); expect(new Set(congelador(R).map((x) => x.nivel))).toEqual(new Set([0, 2]));
    R = pon(R, H.juntaTaper(R, id)); expect(congelador(R).length).toBe(1); expect(suma()).toBe(4);
    R = pon(R, H.separaTaper(R, id)); expect(congelador(R).length).toBe(4); expect(suma()).toBe(4);
    expect(cajones(pon(R, { "cfg/congelador": { niveles: 2 } }))).toBe(2);
  });
  it("una sesión entera acaba guardada con sus series", () => {
    let R = pon({}, E.empieza({}, "Pecho, dominadas y pierna"));
    val(R, "vivo").ejercicios.forEach((e, i) => e.series.forEach((_, j) => { R = pon(R, E.serie(R, i, j, { ok: true, kg: 10, reps: 8 })); }));
    R = pon(R, E.termina(R));
    const s = Object.entries(R).find(([k]) => k.startsWith("sesion/"))[1].v;
    expect(val(R, "vivo")).toBeUndefined(); expect(s.ejercicios.length).toBeGreaterThan(4);
  });
});

describe("Planes que llegan solos", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519"), publica = publicKey.export({ format: "der", type: "spki" }).toString("base64"), ahora = 1.8e12;
  const nada = { smembers: async () => [] }, plan = JSON.stringify({ titulo: "x", nutricion: { kcal: 2900 } }), firma = sign(null, Buffer.from(`${ahora}.${plan}`), privateKey).toString("base64");
  it("sin la firma buena, o pasada de hora, no entra nada", async () => {
    const f = async (b, o) => (await recibePlan(nada, { plan, t: ahora, firma, ...b }, { publica, ahora, ...o })).body.error;
    expect(await f({ plan: plan.replace("2900", "2000") })).toBe("firma");
    expect(await f({ t: ahora + 1 })).toBe("firma");
    expect(await f({ firma: "" })).toBe("firma");
    expect(await f({}, { publica: undefined })).toBe("firma");
    expect(await f({}, { ahora: ahora + 36e5 })).toBe("firma-caducada");
    expect(await f({})).toBe("sin-casa");
  });
});

describe("Copia", () => {
  it("devuelve lo borrado y lo cambiado, y respeta lo posterior", () => {
    const antes = pon({}, { "evento/a": { n: "Dentista" }, "peso/1": 80, "peso/2": 81 }), copia = JSON.parse(JSON.stringify(antes));
    const R = pon(antes, { "evento/a": null, "peso/1": 70, "peso/3": 82 }), c = porRestaurar(R, copia), F = pon(R, c);
    expect(c).toEqual({ "evento/a": { n: "Dentista" }, "peso/1": 80 });
    expect(val(F, "peso/3")).toBe(82);
    expect(porRestaurar(F, copia)).toEqual({});
  });
});

describe("Pausa", () => {
  const L = "2027-01-11", H = "2026-12-29", a = (f, h = "22:00") => new Date(`${f}T${h}:00`);
  const base = pon({}, { "cfg/perfil": { peso: 74, meta: 80, altura: 175, edad: 28, semanas: 26, actividad: 1.45 }, "cfg/horario": { diasEntreno: [0, 2, 4], diasCinta: [1, 3, 5], diasCocina: [5, 6] }, "evento/e": { id: "e", n: "Cena", fecha: "2026-12-30", hora: "21:00" } });
  const P = pon(base, pausa(base, H)), F = pon(P, pausa(P, H, L));
  it("parado no pide nada del plan y la agenda sigue", () => {
    for (const f of [H, "2027-01-03", "2027-02-20"]) {
      expect(agenda(P, f, f).filter((i) => i.tipo !== "evento")).toEqual([]);
      expect(compra(P, f)).toEqual([]);
      expect(delDia(P, a(f))).toEqual([]);
      expect([tocaEntreno(P, f), tocaCinta(P, f)]).toEqual([false, false]);
    }
    expect(delDia(P, a("2026-12-30")).map((x) => x.titulo)).toEqual(["Buenos días", "Cena"]); // en pausa, el de la mañana solo si hay algo en la agenda
    expect(avisos(P, a(H)).map((x) => x.k)).toEqual(["man-e"]);
    expect(avisos(P, a("2027-01-03"))).toEqual([]);
    expect(contexto(P, a(H))).toContain("En pausa");
    const te = datosTele(P, a(H)); expect(te.pausa).toContain("En pausa"); expect(te.pases.map((x) => x.t)).toContain("entreno"); expect(JSON.stringify(te)).not.toContain('"hacer":{'); expect(haceTele(P, { que: "comer", slot: "Cena" }, +a(H))).toBe(null);
  });
  it("con fecha: compra el sábado, cocina el domingo y sigue sola el lunes", () => {
    expect(delDia(F, a("2027-01-08"))).toEqual([]);
    expect(delDia(F, a("2027-01-09")).map((x) => x.k)).toContain("vuelta");
    expect(compra(F, "2027-01-09").length).toBeGreaterThan(5);
    const dom = agenda(F, "2027-01-10", "2027-01-10").map((i) => i.tipo);
    expect(dom).toContain("cocinar"); expect(dom).not.toContain("comida");
    expect(delDia(F, a("2027-01-10")).map((x) => x.tipo)).not.toContain("noche");
    expect(agenda(F, L, L).filter((i) => i.tipo === "comida").length).toBe(4);
    expect(delDia(F, a(L)).map((x) => x.tipo)).toContain("noche");
    expect(inicio(F)).toBe(L);
  });
  it("al empezar, lo de antes no cuenta; una pausa a mitad no borra lo avanzado", () => {
    const O = Object.keys(planEntreno(base).sesiones), s = (f, i) => ({ ["sesion/" + f]: { id: f, fecha: f, nombre: O[i], min: 40, ejercicios: [] } });
    const R1 = pon(pon(base, s("2026-12-28", 0)), pausa(pon(base, s("2026-12-28", 0)), H)), R2 = pon(R1, reanuda(R1, L));
    expect(planEntreno(R2).total).toBe(0); expect(siguienteSesion(R2)).toBe(O[0]); expect(enPausa(R2, L)).toBe(false); expect(enPausa(R2, "2027-01-05")).toBe(true);
    const R3 = pon(R2, { ...s("2027-01-11", 0), ...s("2027-01-13", 1), ...s("2027-01-15", 0) }), R4 = pon(R3, pausa(R3, "2027-02-01", "2027-02-10"));
    expect(planEntreno(R4).total).toBe(3); expect(inicio(R4)).toBe(L); expect(avisos(R4, a("2027-02-10", "09:00")).map((x) => x.k)).not.toContain("entreno");
    const R5 = pon(R4, pausa(R4, "2027-03-01")); // la anterior acabó sola
    expect(val(R5, "cfg/pausa").hist.length).toBe(2); expect(planEntreno(R5).total).toBe(3);
  });
  it("pausar y seguir el mismo día no deja rastro, y Claude también puede", () => {
    expect(val(pon(P, reanuda(P, H)), "cfg/pausa").hist).toEqual([]);
    expect(usa("pausa", { on: true, vuelve: L }, base, { hoy: H }).cambios["cfg/pausa"].hasta).toBe(L);
    expect(usa("pausa", { on: false }, base, { hoy: H }).error).toBe(true);
  });
});

describe("Pesos para empezar", () => {
  it("los propone la primera vez y luego mandan las marcas", () => {
    const pl = { titulo: "Pesos", entreno: { arranque: { "Press mancuernas": 10 } } }, S = "Pecho, dominadas y pierna";
    expect(revisa(pl)).toEqual([]); expect(revisa({ titulo: "x", entreno: { arranque: { Nada: 10 } } }).length).toBe(1);
    const R = pon(pon({}, { "cfg/entreno": { metas: [] } }), aplica(pl, pon({}, { "cfg/entreno": { metas: [] } }), hoy));
    expect(E.sugiere(R, "Press mancuernas", 0, S)).toMatchObject({ kg: 10, primera: true }); expect(E.sugiere(R, "Remo con barra", 0, S).kg).toBe(null);
    const R2 = pon(R, { "sesion/a": { nombre: S, fecha: hoy, ejercicios: [{ n: "Press mancuernas", series: [{ t: "normal", kg: 14, reps: 8 }] }] } });
    expect(E.sugiere(R2, "Press mancuernas", 0, S)).toMatchObject({ kg: 14 }); expect(E.sugiere(R2, "Press mancuernas", 0, S).primera).toBeUndefined();
  });
});

describe("Arranque de las comidas", () => {
  const lun = "2027-03-01", dia = (n) => masDias(lun, n), base = { titulo: "Suave", nutricion: { kcal: 2850, semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { Desayuno: "avena", Comida: "lentejas", Merienda: "tostada" }])) } };
  const des = Object.keys(RECETAS).find((i) => RECETAS[i].slot === "Desayuno"), mer = Object.keys(RECETAS).find((i) => RECETAS[i].slot === "Merienda"), quita = Object.keys(RECETAS[mer].ing)[0];
  for (const d in base.nutricion.semana) Object.assign(base.nutricion.semana[d], { Desayuno: des, Merienda: mer });
  const p = { ...base, nutricion: { ...base.nutricion, antesFuerza: "Medio plátano antes", arranque: [{ dicho: "Media ración.", media: [des, "lentejas"], sin: { [mer]: [quita] } }, { dicho: "Desayuno entero.", media: ["lentejas"], sin: { [mer]: [quita] } }] } };
  const con = (x) => pon(pon({}, { "cfg/nutricion": {} }), aplica(x, {}, lun)), R = con(p), E0 = con(base);
  it("vale el formato y se lee", () => { expect(revisa(p)).toEqual([]); expect(revisa({ titulo: "x", nutricion: { arranque: [{ dicho: "x", media: ["nada"] }] } }).length).toBe(1); });
  it("reduce cantidades, kcal y compra, y acaba solo", () => {
    const a = M.raciones(R, lun), b = M.raciones(E0, lun);
    expect(a.Desayuno.m.kcal / b.Desayuno.m.kcal).toBeGreaterThan(0.4); expect(a.Desayuno.m.kcal / b.Desayuno.m.kcal).toBeLessThan(0.6);
    expect(a.Comida.tanda.lentejas).toBe(b.Comida.tanda.lentejas / 2); expect(a.Comida.dia).toEqual(b.Comida.dia); expect(a.Merienda.todo[quita]).toBeUndefined(); expect(M.raciones(con({ ...p, nutricion: { ...p.nutricion, arranque: [{ dicho: "x", media: ["lentejas"], sin: { [mer]: [quita] }, salvo: ["lentejas"] }] } }), lun).Merienda).toEqual(b.Merienda); expect(a.Cena).toEqual(b.Cena);
    expect(M.metaDia(R, lun).kcal).toBeLessThan(M.metaDia(R, dia(7)).kcal); expect(M.metaDia(R, dia(14)).kcal).toBe(2850);
    expect([0, 6, 7, 13, 14].map((n) => M.arranque(R, dia(n))?.n)).toEqual([1, 1, 2, 2, undefined]);
    const g = (x) => Object.values(M.necesidades(x, lun)).reduce((s, y) => s + y.g, 0); expect(g(R)).toBeLessThan(g(E0));
  });
  it("la pausa no gasta semanas", () => {
    const Q = pon(R, { "cfg/pausa": { on: true, desde: lun, hasta: dia(10), cero: true, hist: [] } }); expect([10, 16, 17].map((n) => M.arranque(Q, dia(n))?.n)).toEqual([1, 1, 2]);
    const W = pon(R, { "cfg/pausa": { on: false, inicio: lun, hist: [[dia(3), dia(8)]] } }); expect([2, 11, 12].map((n) => M.arranque(W, dia(n))?.n)).toEqual([1, 1, 2]);
  });
  it("media ración gasta medio táper, y deshacerlo lo devuelve", () => {
    const Q0 = aplica({ ...p }, {}, hoy); let Q = pon(pon({}, Q0), { "tanda/t": { r: "lentejas", quedan: 2, sitio: "congelador", fecha: hoy } });
    const come = () => { Q = pon(Q, H.comer(Q, hoy, "Comida")); return [val(Q, "tanda/t").quedan, !!val(Q, "tanda/t").medio]; };
    expect(come()).toEqual([2, true]); Q = pon(Q, H.descomer(Q, hoy, "Comida")); expect(val(Q, "tanda/t")).toMatchObject({ quedan: 2 }); expect(val(Q, "tanda/t").medio).toBeUndefined();
    come(); Q = pon(Q, { [`comido/${hoy}/Comida`]: null }); expect(come()).toEqual([1, false]);
  });
  it("comer fuera ocupa el sitio del plato y deja el táper guardado", () => {
    let Q = pon(pon({}, aplica({ ...p }, {}, hoy)), { "tanda/t": { r: "lentejas", quedan: 2, sitio: "nevera", fecha: hoy } });
    Q = pon(Q, H.fuera(Q, hoy, "Comida", "grande"));
    expect(val(Q, "tanda/t").quedan).toBe(2); expect(M.llevas(Q, hoy).kcal).toBe(1300);
    expect(agenda(Q, hoy, hoy).find((i) => i.slot === "Comida")).toMatchObject({ hecho: true, n: "Comida fuera", rac: { m: { kcal: 1300 } } });
    Q = pon(Q, H.descomer(Q, hoy, "Comida")); expect(M.llevas(Q, hoy).kcal).toBe(0); expect(val(Q, "tanda/t").quedan).toBe(2);
  });
  it("de un plan solo queda la diferencia, y el horario se mezcla", () => {
    const A = pon(R, { "cfg/horario": { Desayuno: "09:15", diasCocina: [2] } }); expect(soloNuevo(p, A)).toEqual({ titulo: "Suave" });
    const cr = { titulo: "x", suplementos: { creatina: { on: true, stock: 0 } } }; expect(soloNuevo(cr, pon({}, { "cfg/suplementos": { creatina: { on: true, stock: 55 } } })).suplementos).toBeUndefined(); expect(soloNuevo(cr, {}).suplementos).toEqual(cr.suplementos);
    const n = soloNuevo({ ...p, horario: { Desayuno: "09:15", diasCocina: [2, 4] } }, A); expect(n.horario).toEqual({ diasCocina: [2, 4] });
    expect(val(pon(A, aplica(n, A, lun)), "cfg/horario")).toEqual({ Desayuno: "09:15", diasCocina: [2, 4] });
  });
});

describe("El peso de la siguiente serie, con la regla del entrenador", () => {
  const A = "Pecho, dominadas y pierna", B = "Remo, hombro y pierna", cfg = (x = {}) => ({ "cfg/entreno": { arranque: { "Press mancuernas": 12, "Remo con barra": 20 }, ...x } });
  const hecha = (n, series, fecha = "2026-12-20", id = "a", nombre = A) => ({ ["sesion/" + id]: { nombre, fecha, min: 30, ejercicios: [{ n, series: series.map((s) => ({ t: "normal", ...s })) }] } });
  // Hace la primera serie de hoy y mira qué propone para la segunda.
  const luego = (ses, n, kg, reps, rir, x = {}) => {
    let R = pon(pon({}, cfg()), x); R = pon(R, E.empieza(R, ses)); const ej = val(R, "vivo").ejercicios.findIndex((e) => e.n === n);
    R = pon(R, E.serie(R, ej, 0, { ok: true, kg, reps })); const v = structuredClone(val(R, "vivo")); v.ejercicios[ej].series[0].rir = rir; return E.sugiere(pon(R, { vivo: v }), n, 1, ses);
  };
  const hist = (n, kg, reps, nombre) => hecha(n, [{ kg, reps }, { kg, reps }], hoy, "z", nombre);
  it("en el mismo día", () => {
    expect(luego(A, "Press mancuernas", 12, 8, 4)).toMatchObject({ kg: 14, reps: 8 });
    expect(luego(A, "Press mancuernas", 12, 8, 4, hist("Press mancuernas", 12, 8))).toMatchObject({ kg: 12, reps: 10 });
    expect(luego(B, "Remo con barra", 20, 10, 4, hist("Remo con barra", 20, 10, B))).toMatchObject({ kg: 22, reps: 10 });
    expect(luego(A, "Press mancuernas", 12, 9, 2)).toMatchObject({ kg: 12, reps: 8 });
    expect(luego(A, "Press mancuernas", 12, 8, 1)).toMatchObject({ kg: 10, reps: 8 });
    expect(luego(A, "Dominadas", 0, 4, 1)).toMatchObject({ kg: 0, reps: 2 });
    expect(luego(A, "Press mancuernas", 12, 9, 3)).toMatchObject({ kg: 12, reps: 9 });
    expect(luego(A, "Press mancuernas", 12, 9, undefined)).toMatchObject({ kg: 12, reps: 9 });
    expect(luego(A, "Press mancuernas", 12, 6, 4)).toMatchObject({ kg: 10, reps: 8 }); // no llegó al mínimo
    expect(luego(A, "Press mancuernas", 2, 8, 0)).toMatchObject({ kg: 2, reps: 6 }); // no hay menos peso
    expect(luego(B, "Dominadas fáciles", 0, 3, 4)).toMatchObject({ reps: 3 });
  });
  it("sus discos mandan", () => {
    expect(luego(A, "Press mancuernas", 12, 8, 4, { "cfg/discos": { d: { 0.5: 4 } } })).toMatchObject({ kg: 13 });
    expect(luego(A, "Press mancuernas", 12, 8, 4, { "cfg/discos": { d: { 0.5: 2, 2: 4 } } })).toMatchObject({ kg: 16 }); // con dos no llega para las dos manos
    expect(luego(A, "Press mancuernas", 12, 8, 4, { "cfg/discos": { maxMano: 12 } })).toMatchObject({ kg: 12, reps: 9 });
  });
  it("el próximo día", () => {
    const d = (n, l, x = {}, i = 0) => E.sugiere(pon(pon({}, cfg(x.cfg)), x.R || hecha(n, l)), n, i, x.s || A, x.hoy || "2026-12-24");
    const C = { cfg: { fase: "construir" } }, tres = (kg, reps, rir) => [{ kg, reps, rir }, { kg, reps, rir }, { kg, reps, rir }];
    expect(d("Elevaciones laterales", tres(4, 20, 2), C)).toMatchObject({ kg: 4, reps: 21 });
    expect(d("Elevaciones laterales", tres(4, 24, 2), C)).toMatchObject({ kg: 6, reps: 12 });
    expect(d("Press mancuernas", tres(12, 8, 1))).toMatchObject({ kg: 12, reps: 8 });
    expect(d("Press mancuernas", [], { R: { ...hecha("Press mancuernas", tres(12, 8, 1), "2026-12-18"), ...hecha("Press mancuernas", tres(12, 8, 0), "2026-12-22", "b") } })).toMatchObject({ kg: 10, reps: 8 });
    expect(d("Press mancuernas", tres(12, 10, 4))).toMatchObject({ kg: 12, reps: 12 });
    expect(d("Remo con barra", tres(20, 10, 4), { s: B })).toMatchObject({ kg: 22, reps: 10 });
    expect(d("Press mancuernas", tres(12, 10, 3), { hoy: "2027-01-10" })).toMatchObject({ kg: 10, reps: 8 });
    expect([0, 1].map((i) => d("Dominadas", [{ kg: 0, reps: 5, rir: 3 }, { kg: 0, reps: 4, rir: 3 }], {}, i).reps)).toEqual([5, 5]);
    expect(d("Sentadilla búlgara", [{ kg: 0, reps: 12 }, { kg: 0, reps: 12 }])).toMatchObject({ kg: 2, reps: 8 });
  });
});

import { teleOscura } from "../src/lib/aspecto.js";
import { expect as espera, it as prueba } from "vitest";
prueba("la tele va en claro si no se toca y, de noche, solo desde las 20", () => {
  const R = (teles) => ({ "cfg/aspecto": { v: { teles }, t: 1 } }), a = (h) => new Date(2027, 0, 5, h);
  espera(teleOscura({}, a(12))).toBe(true); espera(teleOscura(R("claro"), a(12))).toBe(true);
  espera(teleOscura({ "cfg/aspecto": { v: { teles: "claro", elegida: true }, t: 1 } }, a(12))).toBe(false); espera(teleOscura(R("oscuro"), a(12))).toBe(true);
  espera([7, 8, 19, 20].map((h) => teleOscura(R("noche"), a(h)))).toEqual([true, false, false, true]);
});
import { empieza as empiezaVivo } from "../src/lib/entreno.js";
import { fusiona as junta } from "../src/lib/registros.js";
import { planEntreno as planDe } from "../src/lib/motor.js";
prueba("un entreno en marcha sale en la tele como «en curso», sin taparla, y se lleva entero con el mando", () => {
  let R = {}, k = 1; const mete = (c) => { R = junta(R, Object.fromEntries(Object.entries(c).map(([q, v]) => [q, { v, t: ++k }]))); }, haz = (h) => { const c = haceTele(R, h, Date.now()); if (c) mete(c); return !!c; }, ve = () => datosTele(R, new Date());
  mete(empiezaVivo(R, Object.keys(planDe(R).sesiones)[0]));
  let t = ve(); espera(t.modo).toBe("pases"); espera(t.curso.paso).toBe("calienta"); espera(t.pases.at(-1).hacer).toEqual({ que: "abre" });
  espera(haz({ que: "asaltos" })).toBe(true); espera(haz({ que: "asaltos" })).toBe(false);
  espera(haz({ que: "asalto", i: 0 })).toBe(true); espera(haz({ que: "asalto", i: 0 })).toBe(false); espera(ve().curso.i).toBe(1);
  haz({ que: "calentado" }); t = ve().curso; espera(t.paso).toBe("serie");
  haz({ que: "hecha", si: t.si, ej: t.num }); t = ve().curso; espera(t.paso).toBe("descansa");
  const antes = t.descansa; haz({ que: "mas" }); espera(ve().curso.descansa).toBeGreaterThan(antes + 28);
  haz({ que: "rir", n: 2 }); espera(ve().curso.rir).toBe(2);
  haz({ que: "corrige" }); t = ve().curso; espera([t.paso, t.si]).toEqual(["serie", 0]);
  haz({ que: "ej", a: 1 }); espera(ve().curso.num).toBe(2);
  for (let i = 0; i < 60 && ve().curso.paso !== "fin"; i++) { t = ve().curso; if (t.paso === "descansa") haz({ que: "sigue" }); else if (t.paso === "hecho") haz({ que: "ej", a: t.falta }); else haz({ que: "hecha", si: t.si, ej: t.num }); }
  espera(ve().curso.paso).toBe("fin"); haz({ que: "terminar" }); espera(ve().curso).toBe(null);
});
