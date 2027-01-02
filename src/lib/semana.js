// El repaso de la semana lo calcula la app, sin gastar. Función pura: la pantalla solo pinta lo que sale de aquí.
import { arranque, bajo, cintas, comidos, extras, llevas, menu, metaDia, sesiones, siguienteSesion, subidas, tocaCinta, tocaEntreno } from "./motor.js";
import { dichoQuiere, dichoReal, pesos, tendencia } from "./nutricion.js";
import { enPausa, finPausa, inicio, mayor } from "./pausa.js";
import { lista, quieto, suya, val } from "./registros.js";
import { cuando, difDias, lunes, masDias } from "./fecha.js";
import { SLOTS } from "../data/recetas.js";
import { puntua } from "./tipos.js";
import { loQueViene } from "./viene.js";

const FUERTES = ["Comida", "Cena"], MINIMO = 3; // con menos días completos, la media no dice nada
const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const es = (x, d = 1) => x.toLocaleString("es-ES", { maximumFractionDigits: d, useGrouping: "always" });
const unas = (x) => es(Math.round(x / 10) * 10, 0);

// ── Un entreno peor que el anterior ─────────────────────────────────────────
const mejorSerie = (e) => e.series.filter((x) => puntua(x) && x.reps > 0).sort((a, b) => b.kg - a.kg || b.reps - a.reps)[0];
const peorSerie = (a, b) => a.kg < b.kg || (a.kg === b.kg && a.reps < b.reps);
// Peor: más de la mitad de los ejercicios que se pueden comparar han ido a menos.
export function esPeor(s, antes) {
  const l = s.ejercicios.filter((e) => e.n !== "Dominadas fáciles").map((e) => {
    const a = mejorSerie(e), previa = antes.findLast((x) => x.ejercicios.some((y) => y.n === e.n && mejorSerie(y))), b = previa && mejorSerie(previa.ejercicios.find((y) => y.n === e.n && mejorSerie(y)));
    return a && b ? peorSerie(a, b) : null;
  }).filter((x) => x !== null);
  return l.length > 0 && l.filter(Boolean).length * 2 > l.length;
}
// Dos seguidas. Después de una pausa se empieza a comparar de nuevo.
export function dosPeores(R, hoy) {
  const l = sesiones(R).filter((s) => suya(s) && s.fecha <= hoy && s.fecha >= finPausa(R, hoy));
  return l.length > 2 && esPeor(l.at(-1), l.slice(0, -1)) && esPeor(l.at(-2), l.slice(0, -2));
}

// ── Avisos de salud ─────────────────────────────────────────────────────────
const SINTOMA = /\b(mare[oa]\w*|desmay\w*|palpitaci\w*|dolor en el pecho|dolor de pecho)/i, NIEGA = /\b(no|sin|ni|nada de|tampoco)\b[^.,;]*$/i;
export const sintoma = (t = "") => { const m = t.match(SINTOMA); return m && !NIEGA.test(t.slice(0, m.index)) ? m[0].toLowerCase() : null; };
// kcal y prot: media de los días completos. pct: cuánto cambia el peso por semana, en % del cuerpo.
export function avisosSalud({ dias = 0, kcal = null, protKg = null, pct = null, siente = null }) {
  const out = [], hay = dias >= MINIMO, pon = (k, icono, n, sub) => out.push({ k, icono, n, sub, salud: true });
  if (siente) pon("sintoma", "tarea", `Has apuntado: ${siente}`, "Si se repite o te preocupa, para de entrenar y cuéntaselo a tu médico.");
  if (pct !== null && pct < -1) pon("baja", "peso", "Estás perdiendo peso muy deprisa", `Un ${es(-pct)} % por semana; mejor no pasar del 1 %. No comas menos. Si no sabes por qué, coméntalo con tu médico.`);
  if (hay && kcal !== null && kcal < 1200) pon("poco", "comida", "Lo apuntado es muy poca comida", `Unas ${unas(kcal)} kcal al día. Si falta algo por apuntar, no pasa nada. Si no, come más y háblalo con un nutricionista.`);
  else if (hay && protKg !== null && protKg < 1.2) pon("prot", "comida", "Te falta proteína", `${es(protKg)} g por kilo al día, y conviene llegar al menos a 1,2. Ponla en cada comida.`);
  return out;
}
// Sin recta todavía: la media de siete días contra la de los siete anteriores.
function ritmo(R, fin, t, kg) {
  if (t) return (t.real / kg) * 100;
  const desde = mayor(finPausa(R, fin), inicio(R)), p = pesos(R).filter((x) => x.fecha <= fin && x.fecha >= desde), d = (x) => difDias(x.fecha, fin);
  const a = media(p.filter((x) => d(x) < 7).map((x) => x.kg)), b = media(p.filter((x) => d(x) >= 7 && d(x) < 14).map((x) => x.kg));
  return a && b ? ((a - b) / b) * 100 : null;
}

// ── La semana ───────────────────────────────────────────────────────────────
const fechaDe = (k) => k.match(/^(?:comido|extra|diario|peso)\/(\d{4}-\d\d-\d\d)/)?.[1];
export const primerDia = (R) => [...Object.keys(R).filter((k) => R[k].v && !R[k].v.imp).map(fechaDe).filter(Boolean), ...sesiones(R).filter(suya).map((s) => s.fecha), ...cintas(R).map((s) => s.fecha)].sort()[0] || null;
// Una semana ya cerrada se mira con lo que había entonces.
const hasta = (R, fin) => quieto(Object.fromEntries(Object.entries(R).filter(([k, r]) => (k.startsWith("peso/") ? k.slice(5) <= fin : !/^(sesion|cinta)\//.test(k) || !r.v || r.v.fecha <= fin))));

export function repasoSemana(R, hoy, lun = lunes(hoy)) {
  const cerrada = lun < lunes(hoy), fin = cerrada ? masDias(lun, 6) : hoy, S = cerrada ? hasta(R, fin) : R, desde = mayor(primerDia(R) || hoy, inicio(R));
  const ses = sesiones(S).filter((s) => s.fecha >= lun && s.fecha <= fin), cin = cintas(S).filter((s) => s.fecha >= lun && s.fecha <= fin);
  const dias = Array.from({ length: 7 }, (_, i) => masDias(lun, i)).map((f) => {
    const x = { f, cuenta: f >= desde && f <= fin && !enPausa(S, f), pausa: enPausa(S, f), ok: 0, de: SLOTS.length, entreno: [...ses, ...cin].some((s) => s.fecha === f) };
    if (!x.cuenta) return x;
    const c = comidos(S, f), m = menu(S, f);
    x.ok = Object.keys(c).length;
    x.de = f === hoy ? x.ok : SLOTS.filter((s) => c[s] || m[s]).length; // hoy no ha acabado: lo que falta no cuenta
    x.completo = f < hoy && FUERTES.every((s) => c[s]);
    x.toca = f < hoy || x.entreno;
    return x;
  });
  const act = dias.filter((x) => x.cuenta), llenos = act.filter((x) => x.completo), m = llenos.map((x) => llevas(S, x.f)), o = llenos.map((x) => metaDia(S, x.f));
  const cuenta = (l, toca) => { const ok = l.filter((s) => act.some((x) => x.f === s.fecha)).length; return { ok, de: Math.max(ok, act.filter((x) => x.toca && toca(S, x.f)).length) }; };
  const p = pesos(S).filter((x) => x.fecha <= fin), u = p.at(-1), t = tendencia(S, fin);
  const di = lista(S, "diario/").filter((x) => act.some((y) => y.f === x.id)), num = (k) => media(di.map((x) => x[k]).filter((x) => x > 0));
  const r = {
    lun, fin, cerrada, dias, activos: act.length, pausa: dias.some((x) => x.pausa),
    comidas: { ok: act.reduce((a, x) => a + x.ok, 0), de: act.reduce((a, x) => a + x.de, 0) },
    media: llenos.length ? { dias: llenos.length, kcal: media(m.map((x) => x.kcal)), prot: media(m.map((x) => x.p)), metaKcal: media(o.map((x) => x.kcal)), metaProt: media(o.map((x) => x.prot)) } : null,
    peso: u ? { kg: u.kg, fecha: u.fecha, nuevo: u.fecha >= lun, ...(t ? { ritmo: dichoReal(t), quiere: dichoQuiere(t) } : p.length > 1 ? { cambio: Math.round((u.kg - p.at(-2).kg) * 10) / 10, desde: p.at(-2).fecha } : {}) } : null,
    fuerza: cuenta(ses, tocaEntreno), cinta: cuenta(cin, tocaCinta),
    marcas: [...new Set(ses.flatMap((s) => s.marcas || []))], suben: subidas(S), sueno: num("sueno"), animo: num("animo"),
  };
  r.vacia = !act.length || !(r.comidas.ok || act.some((x) => x.entreno || extras(S, x.f).length) || di.length || (u && r.peso.nuevo));
  const libre = !enPausa(S, fin) && !act.some((x) => arranque(S, x.f)), siente = di.map((x) => sintoma(x.molestias) || sintoma(x.texto) || sintoma(x.entreno)).find(Boolean) || null;
  r.peor = ses.length > 0 && !enPausa(S, fin) && dosPeores(S, fin);
  r.salud = enPausa(S, fin) ? [] : avisosSalud({ siente, ...(libre ? { dias: llenos.length, kcal: r.media?.kcal, protKg: u && r.media ? r.media.prot / u.kg : null, pct: u ? ritmo(S, fin, t, u.kg) : null } : {}) });
  r.haz = cerrada || enPausa(R, hoy) || !act.length ? [] : queHacer(R, hoy, r, t);
  r.viene = cerrada || enPausa(R, hoy) || r.salud.length || r.peor ? null : loQueViene(R, hoy);
  r.frase = frase(r);
  return r;
}

// Como mucho dos cosas, de la más a la menos importante.
function queHacer(R, hoy, r, t) {
  const out = [...r.salud], pon = (k, icono, n, sub, accion) => out.push({ k, icono, n, sub, accion }), acabados = r.dias.filter((x) => x.cuenta && x.f < hoy).length;
  const llenos = r.media?.dias || 0;
  if (!r.peso || difDias(r.peso.fecha, hoy) >= 7) pon("pesate", "peso", "Pésate", r.peso ? "Hace una semana o más del último. Mejor en ayunas." : "Con un dato a la semana ajusto tus calorías.", { pesar: true });
  else if (acabados >= MINIMO && llenos < MINIMO) pon("apunta", "comida", "Marca la comida y la cena", `${llenos ? `Hay ${llenos} ${llenos === 1 ? "día completo" : "días completos"}` : "No hay días completos"}. Con tres ya sé cuánto comes.`, { ir: "comida" });
  // Con un aviso de salud delante no se propone comer menos.
  if (t?.paso && !(t.paso < 0 && r.salud.length)) pon("ajuste", "peso", `${t.paso > 0 ? "Sube" : "Baja"} ${Math.abs(t.paso)} kcal al día`, `Vas a ${dichoReal(t)} kg por semana y buscas ${dichoQuiere(t)}.`, { ajustar: t.paso });
  if (r.peor) pon("peor", "entreno", "Haz una serie menos por ejercicio", "Solo la semana que viene. En los dos últimos entrenos has ido a menos: suele ser cansancio.");
  const faltan = r.fuerza.de - r.fuerza.ok + r.cinta.de - r.cinta.ok;
  if (faltan > 0) pon("faltan", "entreno", `${faltan === 1 ? "Un entreno" : `${faltan} entrenos`} sin apuntar`, r.fuerza.de > r.fuerza.ok ? `Si no lo hiciste, sigue por ${bajo(siguienteSesion(R))}.` : "Si no lo hiciste, no hace falta recuperarlo.", { ir: "entreno" });
  if (llenos >= MINIMO && r.media.prot < r.media.metaProt * 0.85 && !r.salud.length) pon("proteina", "comida", `Te faltan unos ${Math.round((r.media.metaProt - r.media.prot) / 5) * 5} g de proteína al día`, "Lo más fácil es sumarla en el desayuno y la merienda.", { ir: "comida" });
  return out.slice(0, 2);
}

function frase(r) {
  if (!r.activos) return r.pausa ? "Semana en pausa. No hay nada que repasar." : "El plan aún no había empezado.";
  if (r.vacia) return r.cerrada ? "No hay nada apuntado esa semana." : "Aún no hay nada apuntado. En cuanto marques algo, lo verás aquí.";
  if (r.salud.length) return "Hay algo que conviene mirar.";
  const entreno = r.fuerza.de + r.cinta.de > 0 && r.fuerza.ok + r.cinta.ok >= r.fuerza.de + r.cinta.de, comida = r.comidas.de > 0 && r.comidas.ok >= r.comidas.de * 0.8;
  if (!r.cerrada && r.activos < 3) return "La semana acaba de empezar.";
  return entreno && comida ? "Semana redonda." : entreno ? "Has hecho todos los entrenos." : comida ? "Has comido según el plan." : r.marcas.length ? "Semana con marca nueva." : "Esto es lo que has apuntado.";
}
