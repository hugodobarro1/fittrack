import { describe, expect, it } from "vitest";
import { cuandoCae, guardados, interpreta } from "../src/lib/captura.js";
import { atajo } from "../src/lib/claude-casa.js";
import { cae, menu, recetas } from "../src/lib/motor.js";
import { cuando } from "../src/lib/fecha.js";

// Sábado 2 de enero de 2027, 15:10.
const d = new Date(2027, 0, 2, 15, 10), hoy = "2027-01-02", ENE = (n) => `2027-01-${String(n).padStart(2, "0")}`;
const dice = (t) => { const x = interpreta(t, d); return x.destino === "compra" ? `compra: ${x.cosas.join(" / ")}` : `${x.destino}: ${x.n}, ${cuandoCae(x, hoy)}`; };
describe("apuntar como se habla", () => {
  it.each(`
dentista el jueves a las 5 > evento: Dentista, el jueves a las 17:00
mañana a las 10 llamar al banco > evento: Llamar al banco, mañana a las 10:00
cumple de mi madre el 3 de marzo > evento: Cumple de mi madre, el 3 de marzo, cada año
gym los lunes > tarea: Gym, los lunes
comprar pilas > compra: Pilas
recuérdame sacar la basura cada noche > tarea: Sacar la basura, cada día a las 21:00
el finde que viene me voy fuera > evento: Me voy fuera, del 9 al 10 de enero
de 4 a 6 reunión > evento: Reunión, hoy, de 16:00 a 18:00
reunión de 4 a 6 el martes > evento: Reunión, el martes, de 16:00 a 18:00
cena con Laura el viernes a las 9 > evento: Cena con Laura, el viernes a las 21:00
el viernes ceno fuera > evento: Ceno fuera, el viernes
médico el 15 a las 9 y media > evento: Médico, el 15 de enero a las 09:30
me voy a Madrid del 10 al 12 > evento: Me voy a Madrid, del 10 al 12 de enero
viaje a Madrid del 10 al 12 de febrero > evento: Viaje a Madrid, del 10 al 12 de febrero
pagar el alquiler el día 1 de cada mes > tarea: Pagar el alquiler, el 1 de cada mes
la ITV en marzo > tarea: La ITV en marzo, el 1 de marzo
cena el 31 de febrero > tarea: Cena el 31 de febrero, hoy
cortarme el pelo esta tarde > tarea: Cortarme el pelo, hoy a las 18:00
llamar a mamá esta noche > tarea: Llamar a mamá, hoy a las 21:00
leche, huevos y pan > compra: Leche / Huevos / Pan
necesito papel de cocina > compra: Papel de cocina
cita con el fisio el lunes que viene a las 18:30 > evento: Cita con el fisio, el lunes a las 18:30
partido el sábado por la tarde > evento: Partido, el 9 de enero a las 18:00
llamar a Juan en una hora > tarea: Llamar a Juan, hoy a las 16:10
dentro de dos semanas revisión del coche > evento: Revisión del coche, el 16 de enero
cumpleaños de Laura el 20 de enero todos los años > evento: Cumpleaños de Laura, el 20 de enero, cada año
regar las plantas cada dos días > tarea: Regar las plantas, hoy, cada 2 días
entregar informe antes del viernes > tarea: Entregar informe antes del viernes, el jueves
cena a las nueve con Pedro > evento: Cena con Pedro, hoy a las 21:00
el lunes y el jueves fisio a las 7 > evento: Fisio, el lunes y el jueves a las 19:00
los martes y jueves inglés de 7 a 8 > evento: Inglés, los martes y los jueves, de 19:00 a 20:00
mañana por la mañana ir al banco > tarea: Ir al banco, mañana a las 10:00
pasado mañana recoger el paquete > tarea: Recoger el paquete, el lunes
no tengo pan > compra: Pan
apúntame dentista el jueves a las 17h > evento: Dentista, el jueves a las 17:00
mañana a mediodía comida con mi hermano > evento: Comida con mi hermano, mañana a las 14:00
dentista jueves 5 > evento: Dentista jueves 5, el jueves
vuelo el 8 a las 7 de la mañana > evento: Vuelo, el viernes a las 07:00
reunión a las 10h > evento: Reunión, mañana a las 10:00
quedar a las 8 > evento: Quedar, hoy a las 20:00
bombillas y pilas > compra: Bombillas / Pilas
se ha acabado el aceite > compra: Aceite
ya no queda leche > compra: Leche
me falta yogur griego y kiwis > compra: Yogur griego / Kiwis
necesito descansar > tarea: Necesito descansar, hoy
no tengo tiempo > tarea: No tengo tiempo, hoy
café con Laura > tarea: Café con Laura, hoy
clase de 9 a 2 > evento: Clase, mañana, de 09:00 a 14:00
reunión el viernes de 10 a 12 de la noche > evento: Reunión, el viernes, de 22:00 a 00:00
fiesta el sábado a las 12 de la noche > evento: Fiesta, el 10 de enero a las 00:00
sacar al perro a las 8 y a las 20 > evento: Sacar al perro a las 8 y a las 20, hoy a las 20:00
pagar el seguro 1/1 > tarea: Pagar el seguro, el 1 de enero de 2028
antibiótico cada 8 horas > tarea: Antibiótico cada 8 horas, hoy
todos los días a las 9 regar > tarea: Regar, cada día a las 09:00`.trim().split("\n").map((x) => x.split(" > ")))("%s", (t, e) => expect(dice(t)).toBe(e));
  it("el día que se está mirando vale si no se dice otro", () => {
    expect(interpreta("peluquería a las 12", d, ENE(20))).toMatchObject({ fecha: ENE(20), hora: "12:00" });
    expect(interpreta("hoy comprar entradas a las 20:00", d, ENE(20)).fecha).toBe(hoy);
  });
  it("lo que cae en varios días de la semana se guarda por separado, y sin restos", () => {
    const l = Object.values(guardados(interpreta("los martes y jueves inglés de 7 a 8", d)));
    expect(l).toEqual([ENE(5), ENE(7)].map((fecha) => ({ n: "Inglés", hora: "19:00", fin: "20:00", rep: "semana", fecha })));
  });
  it("cada dos días, un viaje y un día suelto menos", () => {
    const x = Object.values(guardados(interpreta("regar cada dos días", d)))[0], v = Object.values(guardados(interpreta("me voy a Madrid del 10 al 12", d)))[0], dias = (e) => [2, 3, 4, 9, 10, 11, 12, 13].filter((n) => cae(e, ENE(n)));
    expect(dias(x)).toEqual([2, 4, 10, 12]); expect(dias(v)).toEqual([10, 11, 12]); expect(dias({ ...v, saltos: [ENE(11)] })).toEqual([10, 12]);
  });
  it("dice el año cuando falta casi uno", () => { expect(cuando("2028-01-13", "2027-01-14")).toBe("el 13 de enero de 2028"); expect(cuando("2027-01-03", "2026-12-20")).toBe("el 3 de enero"); });
});

describe("lo que contesta la app sin gastar", () => {
  const a = (t, R = {}, x = d, g = []) => atajo(t, R, x, g), plato = (f, s) => recetas({})[menu({}, f)[s]].n, para = { "cfg/pausa": { v: { on: true, desde: hoy }, t: 1 } };
  it("contesta con sus datos", () => {
    const R = { "evento/a": { v: { n: "Dentista", fecha: ENE(3), hora: "17:00" }, t: 1 }, "compra/a": { v: { n: "Pilas" }, t: 1 }, "peso/2027-01-01": { v: { kg: 74.3 }, t: 1 } };
    expect(a("¿Qué hay de cena?").t).toContain(plato(hoy, "Cena")); expect(a("¿qué como mañana?").t).toContain(plato(ENE(3), "Comida"));
    expect(a("¿Qué tengo mañana?", R).t).toMatch(/^Dentista a las 17:00\./); expect(a("¿cuándo tengo el dentista?", R).t).toBe("Dentista, mañana a las 17:00.");
    expect(a("¿qué tengo que comprar?", R).t).toMatch(/^Pilas/); expect(a("¿cuánto peso?", R).t).toBe("74,3 kg, ayer."); expect(a("¿a qué hora ceno?").t).toMatch(/^A las \d\d:\d\d\.$/);
    expect(Object.values(a("me falta yogur griego y kiwis").cambios).map((x) => x.n)).toEqual(["Yogur griego", "Kiwis"]);
    expect(Object.values(a("apunta dentista el jueves a las 5").cambios)[0]).toMatchObject({ n: "Dentista", fecha: ENE(7), hora: "17:00" });
  });
  it("en pausa no hay menú ni nada que marcar", () => { expect(a("¿qué ceno?", para).t).toBe("El plan está en pausa."); expect(a("ya he comido", para)).toBeNull(); });
  it("«ya he cenado» solo vale a la hora de cenar", () => { expect(a("ya he cenado", {}, new Date(2027, 0, 2, 7, 10))).toBeNull(); expect(a("ya he cenado", {}, new Date(2027, 0, 2, 21)).dicho).toBe("Cena hecha"); });
  it("sin el calendario leído no dice que no hay nada", () => expect(a("¿qué tengo mañana?", {}, d, null)).toBeNull());
  it("ante la duda, al equipo", () => {
    for (const t of ["¿qué ceno si estoy malo?", "¿y mañana?", "¿qué como para ganar peso?", "me falta proteína", "apunta un yogur", "apunta hamburguesa a las 2", "apunta que he comido pizza", "recuérdame que no me gusta el pan", "necesito ayuda con la dieta", "¿hoy no puedo entrenar?", "no me gusta el atún", "me duele el hombro", "he comido", "¿cuánto peso tengo que ganar?"]) expect(a(t), t).toBeNull();
  });
});
