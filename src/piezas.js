// Hoy va en el arranque; las demás pantallas, cada una en su trozo. Se traen solas en cuanto el móvil descansa,
// y la ruta no cambia hasta tener el suyo: así la pantalla entra entera, sin hueco en blanco a mitad del movimiento.
const TRAE = {
  comida: () => import("./pantallas/Comida.jsx"), compra: () => import("./pantallas/Compra.jsx"), entreno: () => import("./pantallas/Entreno.jsx"), agenda: () => import("./pantallas/Agenda.jsx"),
  charla: () => import("./pantallas/Charla.jsx"), ajustes: () => import("./pantallas/Ajustes.jsx"), repaso: () => import("./pantallas/Semana.jsx"), memoria: () => import("./pantallas/Memoria.jsx"), empezar: () => import("./pantallas/Empezar.jsx"),
  unir: () => import("./pantallas/Unir.jsx"), claude: () => import("./pantallas/CuentaClaude.jsx"), mercadona: () => import("./pantallas/TraerCuenta.jsx"), tele: () => import("./pantallas/Tele.jsx"),
};
const RUTAS = [[/^tele/, "tele"], [/^(charla|comida)(-|$)/, null], [/^(compra|entreno|agenda|repaso|empezar|memoria)$/, null], [/^(ajustes|plan-|propuesta-)/, "ajustes"], [/^(unir|acceso|entra)-/, "unir"], [/^claude-\d{6}$/, "claude"], [/^mercadona(-[1-3e])?$/, "mercadona"]];
export const lee = () => { const r = location.hash.slice(1) || "hoy"; return r === "charla-semana" ? "repaso" : r; }; // los avisos viejos del domingo
export const pieza = (r) => { const x = RUTAS.find(([q]) => q.test(r)); return x ? x[1] || r.split("-")[0] : null; };

const P = {}, va = {};
export const esta = (k) => !k || !!P[k];
export const trae = (k) => (esta(k) ? Promise.resolve() : (va[k] ||= TRAE[k]().then((m) => { P[k] = m; }, (e) => { va[k] = null; throw e; })));
const Falta = () => { throw Object.assign(new Error("Falta una pieza de la app"), { falta: true }); };
export const de = (k, n = "default") => P[k]?.[n] || Falta; // si no ha llegado, lo cuenta Red.jsx

// Un trozo que falla no se puede volver a pedir en la misma página: hay que abrirla de nuevo, y solo si el servidor contesta.
export const reabre = async (antes = () => true) => { if (await fetch("/", { cache: "no-store" }).then((x) => x.ok, () => false) && antes()) { location.reload(); return new Promise(() => {}); } };
// Deja lista la pantalla de una ruta. Si su trozo ya no existe, casi siempre es que hay una versión nueva: la abre en esa misma ruta.
// Una sola vez por versión, y nunca con algo a medio escribir: entonces sale el aviso de Red.jsx y decide quien lo usa.
const escribiendo = () => !!document.querySelector(".velo") || [...document.querySelectorAll("input,textarea")].some((i) => !/^(checkbox|radio|range|file)$/.test(i.type) && i.value.trim());
const unaVez = () => { const yo = import.meta.url; try { if (escribiendo() || sessionStorage.getItem("hoy:recarga") === yo) return false; sessionStorage.setItem("hoy:recarga", yo); return true; } catch { return false; } };
export const lista = (r) => trae(pieza(r)).catch(async (e) => {
  console.error(e);
  const u = String(e?.message).match(/https?:\S+\.js/)?.[0]; if (u) await fetch(u, { cache: "reload" }).catch(() => {}); // que un «no está» no se quede guardado en el móvil
  return reabre(unaVez);
});

// Las tres del menú se tocan enseguida: si ya están en el móvil se abren con la propia app (main.jsx); la primera vez, nada más pintar Hoy, para no retrasarla.
const pide = (k) => trae(k).catch(() => {});
export const menu = () => Promise.all(["comida", "compra", "entreno"].map(pide));
// El resto, de una en una y solo en los ratos libres.
export async function traeTodo() {
  const libre = () => new Promise((f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 200)));
  await new Promise((f) => requestAnimationFrame(() => setTimeout(f)));
  await menu();
  for (const k in TRAE) if (!esta(k)) { await libre(); await pide(k); }
}
