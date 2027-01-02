// Datos inventados, con la forma de lo que exporta cada app.
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { comienzo, csv, detalles, fecha, lee, leeArchivo, nombreAqui, num, prepara, resumen, TOPE, traido, une } from "../src/lib/importa.js";
import { fusiona, lista, porRestaurar } from "../src/lib/registros.js";
import { avisos, metasEntreno, planEntreno, siguienteSesion, subidas } from "../src/lib/motor.js";
import { objetivos, pesoActual, pesos, tendencia } from "../src/lib/nutricion.js";
import { nivel, semanasNuevas } from "../src/lib/niveles.js";
import { pausa } from "../src/lib/pausa.js";
import { records, ultimaVez } from "../src/lib/entreno.js";
import { sugiere } from "../src/lib/carga.js";
import { primerDia } from "../src/lib/semana.js";
import { atiende } from "../src/lib/servidor-casa.js";
import { masDias } from "../src/lib/fecha.js";

const HOY = "2027-01-02", op = { hoy: HOY };
let t = 10;
const pon = (R, c) => fusiona(R, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { v, t: ++t }])));
const trae = (R, texto, o) => prepara(R, lee(texto, { ...op, ...o }), HOY);

const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2026-03-02 07:30:00,"Empuje, lunes",1h 5m,"Bench Press (Barbell)",W,135,5,0,0,,,
2026-03-02 07:30:00,"Empuje, lunes",1h 5m,"Bench Press (Barbell)",1,185,8,0,0,"con ""pausa""",,8
2026-03-02 07:30:00,"Empuje, lunes",1h 5m,"Bench Press (Barbell)",Rest Timer,0,0,0,90,,,
2026-03-02 07:30:00,"Empuje, lunes",1h 5m,"Running",1,0,0,5,1800,,,
2026-03-04 07:30:00,"Tirón",45m,"Cable Row Inventado",1,120,10,0,0,,,
sin fecha,"Tirón",45m,"Pull Up",1,0,5,0,0,,,`;
const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Torso","15 ene 2026, 23:30","16 ene 2026, 00:20","","Bench Press (Dumbbell)",,"",0,"warmup",10,10,,,
"Torso","15 ene 2026, 23:30","16 ene 2026, 00:20","","Bench Press (Dumbbell)",,"",1,"normal",20,8,,,8.5
"Torso","15 ene 2026, 23:30","16 ene 2026, 00:20","","Bench Press (Dumbbell)",,"",2,"dropset",15,12,,,
"Torso","15 ene 2026, 23:30","16 ene 2026, 00:20","","Plank",,"",0,"normal",,,,45,
"Torso","15 ene 2026, 23:30","16 ene 2026, 00:20","","Pull Up (Assisted)",,"",0,"failure",30,6,,,`;
const MFP = `Date,Meal,Calories,Fat (g),Saturated Fat,Carbohydrates (g),Fiber,Sugar,Protein (g),Note
2026-02-01,Breakfast,450,12.5,4,55,5,10,30,
2026-02-01,Snacks,180,9,2,20,2,15,4,
2026-02-01,Media mañana,"1,020",1,0,10,0,0,1,
2026-02-02,Dinner,700,20,2,80,6,15,40,
,Lunch,500,10,0,50,0,0,40,`;
const PESOS = "\ufeffFecha;Peso (kg);IMC\n14/01/2026;82,4;25\n03/02/2026 07:10;81,9;25\n03/02/2026 21:00;83,1;25\n31/02/2026;80;24\nayer;80;24\n05/02/2026;820;24\n";

describe("la tabla", () => {
  it("comillas, saltos, BOM y separadores", () => {
    expect(csv('\ufeffa,b\r\n"x, y","di ""hola""\ny adiós"\r\n\r\n1,\n')).toEqual([["a", "b"], ["x, y", 'di "hola"\ny adiós'], ["1", ""]]);
    expect(csv("a;b\n1,5;2")).toEqual([["a", "b"], ["1,5", "2"]]);
    expect(csv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(csv('a,b\n"sin cerrar,2\n3,4')).toEqual([["a", "b"], ['"sin cerrar', "2"], ["3", "4"]]); // no se traga el resto
  });
  it("números", () => {
    expect(["82,3 kg", "1.234,5", "1,234.5", ".5", "", "abc", "1e9"].map((x) => num(x))).toEqual([82.3, 1234.5, 1234.5, 0.5, NaN, NaN, NaN]);
    expect([num("1,234", true), num("450.125", true), num("82,345")]).toEqual([1234, 450.125, 82.345]);
  });
  it("fechas", () => {
    for (const [s, f, mes] of [["2026-01-15 07:30:00", "2026-01-15"], ["15 Jan 2026, 07:00", "2026-01-15"], ["Jan 15, 2026", "2026-01-15"], ["15 de enero de 2026", "2026-01-15"], ["Mon, 5 Aug 2024", "2024-08-05"], ["01/02/2026", "2026-02-01"], ["01/02/2026", "2026-01-02", true], ["1/2/26", "2026-02-01"], ["2026-02-31", null], ["31/04/2026", null], ["ayer", null], ["", null], ["1850-01-01", null]]) expect(fecha(s, mes)?.f ?? null, s).toBe(f);
    expect(fecha("15/01/2026 7:05 PM").h).toBe("19:05");
  });
});

describe("cada app", () => {
  it("Strong: agrupa, pasa libras, marca el calentamiento y deja fuera lo de correr", () => {
    const L = lee(STRONG, { ...op, libras: true }), [a, b] = [...L.sesiones.values()];
    expect(L).toMatchObject({ de: ["strong"], malas: 1, sinReps: 1, duda: true });
    expect(a).toMatchObject({ nombre: "Empuje, lunes", fecha: "2026-03-02", min: 65 });
    expect(a.ejercicios.get("Press banca")).toEqual([{ kg: 61.2, reps: 5, t: "aprox" }, { kg: 83.9, reps: 8, t: "normal", rir: 2 }]);
    expect(a.notas.get("Press banca")).toBe('con "pausa"');
    expect([...b.ejercicios.keys()]).toEqual(["Cable Row Inventado"]);
    expect(lee(STRONG.replace("Weight,", "Weight (kg),"), op).duda).toBe(false);
  });
  it("Strong en Android: punto y coma y la unidad en su columna", () => {
    const L = lee('Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight;Weight Unit;Reps\n"1";"2026-03-02 07:30:00";"A";"3900";"Goblet Squat (Dumbbell)";"1";"44,0";"lbs";"10"', op), [s] = [...L.sesiones.values()];
    expect(s.min).toBe(65); expect(L.duda).toBe(false); expect(s.ejercicios.get("Sentadilla copa")).toEqual([{ kg: 20, reps: 10, t: "normal" }]);
  });
  it("Hevy: meses en español, medianoche por medio, segundos de plancha y la ayuda no cuenta como dominadas", () => {
    const [s] = [...lee(HEVY, op).sesiones.values()];
    expect(s.min).toBe(50);
    expect(s.ejercicios.get("Press mancuernas")).toEqual([{ kg: 10, reps: 10, t: "aprox" }, { kg: 20, reps: 8, t: "normal", rir: 2 }, { kg: 15, reps: 12, t: "baja" }]);
    expect(s.ejercicios.get("Plancha")).toEqual([{ kg: 0, reps: 45, t: "normal" }]);
    expect(s.ejercicios.has("Dominadas")).toBe(false); expect(s.ejercicios.get("Pull Up (Assisted)")[0].t).toBe("tope");
  });
  it("MyFitnessPal: cada comida en su sitio y lo de entre horas junto", () => {
    const L = lee(MFP, op);
    expect(Object.fromEntries(L.comidas)).toEqual({ "2026-02-01/Desayuno": { kcal: 450, p: 30, c: 55, g: 12.5, fib: 5 }, "2026-02-01/Merienda": { kcal: 1200, p: 5, c: 30, g: 10, fib: 2 }, "2026-02-02/Cena": { kcal: 700, p: 40, c: 80, g: 20, fib: 6 } });
    expect(L.malas).toBe(1);
    expect([...lee("Fecha,Comida,Calorías,Grasas (g),Proteínas (g)\n2026-02-01,Almuerzo,600,20,30", op).comidas.keys()]).toEqual(["2026-02-01/Comida"]);
  });
  it("pesos: el primero del día, y fuera lo imposible", () => {
    const L = lee(PESOS, op);
    expect(Object.fromEntries([...L.pesos].map(([f, x]) => [f, x.kg]))).toEqual({ "2026-01-14": 82.4, "2026-02-03": 81.9 });
    expect(L.malas).toBe(3);
  });
  it("pesos con sus rarezas: cabeceras propias, libras, mes primero, fechas de otro mundo", () => {
    const v = (x, o) => Object.fromEntries([...lee(x, { ...op, ...o }).pesos].map(([f, y]) => [f, y.kg]));
    expect(v("#Version: 6\n#Units: kg\n#date;weight\n2026-01-01T07:00:00;80.5")).toEqual({ "2026-01-01": 80.5 });
    expect(v("Body\nDate,Weight\n2026-01-01,176.4\n2026-01-09,176.4")).toEqual({ "2026-01-01": 80, "2026-01-09": 80 });
    expect(v("Date,Weight\n2026-01-01,176.4", { libras: false })).toEqual({ "2026-01-01": 176.4 });
    expect(v("Date,Weight(lb)\n01/02/2026,176.4\n01/13/2026,176.4")).toEqual({ "2026-01-02": 80, "2026-01-13": 80 });
    expect(v("Date,Weight (kg)\n02/01/2027,80\n03/01/2027,80")).toEqual({ "2027-01-02": 80 }); // mañana no cuenta
  });
  it("lo que no es de nadie, no entra", () => {
    for (const x of ["", "nombre,edad\nx,1", "\u0000\u0001\u0002", "a".repeat(5000)]) expect(() => lee(x, op)).toThrow("no-conozco");
    expect(() => lee('{"peso/2026-01-01":{"v":{"kg":80},"t":1}}', op)).toThrow("copia");
  });
});

const zip = (fs) => { // un zip de verdad, hecho a mano
  const l = [], c = []; let p = 0;
  for (const [n, s] of fs) { const d = deflateRawSync(s), N = Buffer.from(n), h = Buffer.alloc(30), e = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt16LE(8, 8); h.writeUInt16LE(N.length, 26); e.writeUInt32LE(0x02014b50); e.writeUInt16LE(8, 10); e.writeUInt32LE(d.length, 20); e.writeUInt16LE(N.length, 28); e.writeUInt32LE(p, 42); l.push(h, N, d); c.push(e, N); p += 30 + N.length + d.length; }
  const C = Buffer.concat(c), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50); f.writeUInt16LE(fs.length, 10); f.writeUInt32LE(C.length, 12); f.writeUInt32LE(p, 16);
  return new Blob([...l, C, f]);
};
const SALUD = `<?xml version="1.0"?><HealthData locale="es_ES"><Record type="HKQuantityTypeIdentifierBodyMassIndex" value="25" startDate="2026-01-01 07:00:00 +0100"/>
${' <Record type="HKQuantityTypeIdentifierStepCount" unit="count" value="10"/>\n'.repeat(3000)}<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Báscula" unit="lb" startDate="2026-01-05 07:30:00 +0100" value="176.4"/>
<Record type="HKQuantityTypeIdentifierBodyMass" unit="kg" startDate="2026-01-06 07:30:00 +0100" value="80.2"><MetadataEntry key="a" value="b"/></Record></HealthData>`;
describe("el archivo", () => {
  const pesa = (L) => Object.fromEntries([...L.pesos].map(([f, x]) => [f, x.kg]));
  it("la Salud de Apple, a trozos, aunque una etiqueta quede partida", async () => {
    const b = Buffer.from(SALUD), f = new Blob([b]);
    const trozos = { size: b.length, slice: (...a) => f.slice(...a), stream: () => new ReadableStream({ start(c) { for (let i = 0; i < b.length; i += 97) c.enqueue(new Uint8Array(b.subarray(i, i + 97))); c.close(); } }) };
    expect(pesa(await leeArchivo(f, op))).toEqual({ "2026-01-05": 80, "2026-01-06": 80.2 });
    expect(pesa(await leeArchivo(trozos, op))).toEqual({ "2026-01-05": 80, "2026-01-06": 80.2 });
  });
  it("un zip con varias tablas, y lo que no sirve se ignora", async () => {
    const L = await leeArchivo(zip([["Nutrición.csv", MFP], ["Ejercicio.csv", "Date,Exercise\n2026-01-01,x"], ["Medidas.csv", "Date,Weight\n2026-01-03,80"], ["foto.jpg", "x"], ["exp/export.xml", SALUD]]), op);
    expect(L.de).toEqual(["mfp", "pesos", "apple"]); expect(L.comidas.size).toBe(3); expect(L.pesos.size).toBe(3);
    await expect(leeArchivo(zip([["a.jpg", "x"]]), op)).rejects.toThrow("no-conozco");
  });
  it("rotos, vacíos, enormes y en otro alfabeto", async () => {
    await expect(leeArchivo(new Blob([]), op)).rejects.toThrow("vacio");
    await expect(leeArchivo(new Blob(["PK\u0003\u0004roto"]), op)).rejects.toThrow("zip");
    await expect(leeArchivo(new Blob([new Uint8Array(TOPE.texto + 1)]), op)).rejects.toThrow("grande");
    await expect(leeArchivo(zip([["bomba.csv", Buffer.alloc(TOPE.texto + 10, 65)]]), op)).rejects.toThrow("grande");
    expect((await leeArchivo(new Blob([Buffer.from("Fecha;Descripción;Peso\n05/01/2026;mañana;80", "latin1")]), op)).pesos.size).toBe(1);
    expect((await leeArchivo(new Blob([Buffer.from("\ufeffFecha\tPeso\n05/01/2026\t80", "utf16le")]), op)).pesos.size).toBe(1);
  });
});

describe("traerlo", () => {
  it("dos veces no añade nada, y se puede quitar entero", () => {
    let R = pon({}, { "peso/2020-01-01": { kg: 70 }, "sesion/mia": { nombre: "x", fecha: "2020-01-01", min: 1, ejercicios: [], marcas: [] } });
    const antes = R;
    for (const x of [STRONG, HEVY, MFP, PESOS]) { const p = trae(R, x); expect(p.total).toBeGreaterThan(0); R = pon(R, p.cambios); const q = trae(R, x); expect(q.total).toBe(0); expect(q.salta.pesos + q.salta.comidas + q.salta.sesiones).toBeGreaterThan(0); }
    const fuera = pon(R, traido(R));
    for (const pre of ["peso/", "sesion/", "comido/"]) expect(lista(fuera, pre)).toEqual(lista(antes, pre));
    expect(trae(fuera, STRONG).sesiones).toBe(2); // y después se puede volver a traer
    expect(Object.keys(porRestaurar(R, R))).toEqual([]);
  });
  it("lo tuyo manda: ni pisa ni mezcla días", () => {
    const R = pon({}, { "peso/2026-01-14": { kg: 90 }, "extra/2026-02-01/a": { n: "Café", kcal: 5 }, "sesion/mia": { nombre: "Mía", fecha: "2026-03-02", min: 30, ejercicios: [], marcas: [] } });
    expect(Object.keys(trae(R, PESOS).cambios)).toEqual(["peso/2026-02-03"]);
    expect(Object.keys(trae(R, MFP).cambios)).toEqual(["comido/2026-02-02/Cena"]);
    const p = trae(R, STRONG); expect([p.sesiones, p.salta.sesiones]).toEqual([1, 1]);
    expect(detalles(p)[0]).toBe("Se salta 1 entreno de días que ya tienes apuntados aquí.");
  });
  it("la misma forma que un entreno de aquí", () => {
    const [s] = Object.entries(trae({}, HEVY).cambios);
    expect(s[0]).toMatch(/^sesion\/imp-hevy-[a-z0-9]+$/);
    expect(Object.keys(s[1]).sort()).toEqual(["ejercicios", "fecha", "marcas", "min", "nombre"]);
    expect(s[1].ejercicios[0]).toMatchObject({ n: "Press mancuernas", m: "Pecho" });
  });
  it("nombres que romperían algo", () => {
    expect(nombreAqui("constructor")).toBe("constructor."); expect(nombreAqui("__proto__")).toBe("__proto__.");
    expect(nombreAqui("a\u202e\u0000b\n c" + "x".repeat(99))).toHaveLength(60);
    const R = pon({}, trae({}, STRONG.replaceAll("Cable Row Inventado", "constructor")).cambios); expect(records(R)["constructor."].reps).toBe(10); subidas(R);
    expect([nombreAqui("Barbell Bench Press"), nombreAqui("Sentadilla Búlgara"), nombreAqui("Romanian Deadlift (Dumbbell)"), nombreAqui("Triceps Pushdown")]).toEqual(["Press banca", "Sentadilla búlgara", "Romanian Deadlift (Dumbbell)", "Triceps Pushdown"]);
  });
  it("se cuenta en español", () => {
    const d = "Date,Weight (kg)\n" + Array.from({ length: 312 }, (_, i) => `${masDias(HOY, -i)},80`).join("\n"), p = trae({}, d);
    expect(resumen(p, HOY)).toBe("312 pesajes, de febrero de 2026 a hoy");
    expect(resumen(trae({}, STRONG), HOY)).toBe("2 entrenos, de marzo de 2026"); expect(resumen(trae({}, PESOS), HOY)).toBe("2 pesajes, de enero a febrero de 2026");
    const q = prepara({}, une([lee(d, op), lee(STRONG, op), lee(MFP, op)]), HOY);
    expect(resumen(q, HOY)).toBe("312 pesajes, 2 entrenos y 2 días de comidas, de febrero de 2026 a hoy");
  });
});

describe("no mueve nada más", () => {
  const dias = (n, f) => Array.from({ length: n }, (_, i) => f(i)), hora = new Date(2027, 0, 2, 12);
  const mio = pon({}, { "cfg/perfil": { edad: 30, altura: 175, peso: 75, meta: 78, semanas: 20, actividad: 1.45, ajuste: 0 }, "cfg/entreno": { metas: [{ n: "12", ejercicio: "Dominadas", reps: 12 }], arranque: { "Press banca": 30 } }, "diario/2026-12-28": { animo: 3 } });
  const viejo = ["Date,Workout Name,Exercise Name,Set Order,Weight (kg),Reps", ...dias(60, (i) => `${masDias("2026-12-20", -i * 3)} 08:00:00,Entreno ${i % 2},${i % 2 ? "Pull Up,1,0,20" : "Bench Press (Barbell),1,100,5"}`)].join("\n");
  const pes = ["Date,Weight (kg)", ...dias(40, (i) => `${masDias("2026-12-27", -i)},${90 - i / 5}`)].join("\n"), com = ["Date,Meal,Calories,Protein (g)", ...dias(200, (i) => `${masDias("2026-12-27", -(i >> 2))},${["Breakfast", "Lunch", "Dinner", "Snacks"][i % 4]},500,30`)].join("\n");
  const p = prepara(mio, une([lee(viejo, op), lee(pes, op), lee(com, op)]), HOY), R = pon(mio, p.cambios);
  it("ni avisos, ni fase, ni calorías, ni niveles", () => {
    expect([p.sesiones, p.pesos, p.comidas]).toEqual([60, 40, 50]);
    expect(planEntreno(R).total).toBe(0); expect(siguienteSesion(R)).toBe(siguienteSesion(mio));
    const k = (x) => avisos(x, hora).map((a) => a.k); expect(k(R).filter((x) => !k(mio).includes(x))).toEqual([]);
    expect(tendencia(R, HOY)).toBeNull(); expect(comienzo(R, HOY)).toBe("2026-12-28"); expect(primerDia(R)).toBe("2026-12-28");
    expect(nivel(R)).toEqual(nivel(mio)); expect(semanasNuevas(R, HOY)).toEqual({});
    expect(pausa(R, HOY)["cfg/pausa"].cero).toBe(true);
    expect(metasEntreno(R, HOY)[0].va).toBe(0);
    expect(sugiere(R, "Press banca", 0, "x", HOY)).toEqual(sugiere(mio, "Press banca", 0, "x", HOY));
  });
  it("pero se ve: la curva, los récords y lo de la última vez", () => {
    expect(pesos(R)).toHaveLength(40); expect(records(R)["Press banca"].kg).toBe(100); expect(ultimaVez(R, "Dominadas")[0].reps).toBe(20);
  });
  it("un peso de hace años no cambia las raciones; uno de esta semana, sí", () => {
    const a = pon(mio, trae(mio, "Date,Weight (kg)\n2024-01-01,95").cambios); expect(pesoActual(a)).toBe(75); expect(objetivos(a)).toEqual(objetivos(mio));
    expect(pesoActual(pon(mio, trae(mio, "Date,Weight (kg)\n2026-12-30,77").cambios))).toBe(77);
    expect(pesoActual(pon({}, trae({}, "Date,Weight (kg)\n2026-06-30,77").cambios))).toBe(77); // sin nada más, mejor eso
  });
});

describe("grande", () => {
  it("5.000 filas, rápido y en lotes que el servidor acepta", async () => {
    const f = ["Date,Workout Name,Duration,Exercise Name,Set Order,Weight (kg),Reps,RPE", ...Array.from({ length: 5000 }, (_, i) => `${masDias("2026-12-30", -Math.floor(i / 10))} 18:00:00,Día,1h,Ejercicio ${i % 10 >> 1},${(i % 2) + 1},${20 + (i % 50)},10,8`)].join("\n");
    const t0 = performance.now(), p = trae({}, f); expect(performance.now() - t0).toBeLessThan(2000);
    expect([p.sesiones, p.noCaben, p.malas]).toEqual([500, 0, 0]);
    const casa = "a".repeat(32), e = Object.entries(p.cambios).map(([k, v]) => [k, { v, t: 1 }]); let van = 0;
    const redis = { sismember: async () => 1, eval: async () => ["1"] };
    for (let i = 0; i < e.length; i += 300) { const b = { accion: "sync", casa, desde: 0, cambios: Object.fromEntries(e.slice(i, i + 300)) }; expect(JSON.stringify(b).length).toBeLessThan(3e6); expect((await atiende(redis, b)).status).toBe(200); van++; }
    expect(van).toBe(2);
  });
  it("si no cabe, lo más reciente y ningún día a medias", () => {
    const f = "Date,Meal,Calories,Protein (g)\n" + Array.from({ length: 400 }, (_, i) => `${masDias("2026-12-30", -(i >> 2))},${["Breakfast", "Lunch", "Dinner", "Snacks"][i % 4]},500,30`).join("\n");
    const p = prepara({}, lee(f, op), HOY, { ...TOPE, claves: 42 });
    expect([p.total, p.comidas, p.desde, p.noCaben]).toEqual([40, 10, "2026-12-21", 360]); expect(detalles(p)).toContain("No cabe todo: traigo lo más reciente.");
    expect(300 * TOPE.sesion).toBeLessThan(3e6);
  });
});
