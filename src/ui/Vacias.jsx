import { escribe } from "../lib/store.js";

// Lo que pesan la barra y la mancuerna sin discos. Aquí el 0 vale: es no contar su peso. Vacío, no se sabe.
export default function Vacias({ dis }) {
  const pon = (k) => (e) => { const t = e.target.value.trim(), x = t === "" ? null : parseFloat(t.replace(",", ".")); if (x === (dis[k] ?? null)) return; if (x === null || (x >= 0 && x <= 60)) escribe({ "cfg/discos": { ...dis, [k]: x } }); else e.target.value = String(dis[k] ?? "").replace(".", ","); };
  return <><div className="dos">{[["mancuerna", "Mancuerna vacía (kg)"], ["barra", "Barra vacía (kg)"]].map(([k, n]) => <label key={k}>{n}<input id={"d-v" + k} key={dis[k] ?? ""} inputMode="decimal" defaultValue={String(dis[k] ?? "").replace(".", ",")} onBlur={pon(k)} /></label>)}</div>
    <p className="flojo chico">Pésalas sin discos y te digo cuáles poner en cada lado. Si apuntas solo los discos, pon 0.</p></>;
}
