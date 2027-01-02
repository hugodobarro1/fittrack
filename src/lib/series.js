// El entreno en marcha es un solo dato, `vivo`, y gana el último que escribe: si el móvil y la tele lo tocaban casi a la vez, se perdía la serie del otro.
// Por eso cada serie hecha, quitada o añadida se guarda además aparte, en `serie/…`, y al juntar los datos se vuelven a poner en su sitio, en el entreno o en la sesión ya guardada.
// La clave no lleva el entreno: la del próximo día ocupa el sitio de esta. `ini` dice de cuál es.
//   serie/<ejercicio>/<i>     { ini, e, n, m, i, d, t, kg, reps, ok } o { ini, e, i, fuera }   (d: la serie que va delante)
//   serie/<ejercicio>/<i>/r   { ini, e, i, rir }        aparte, para que no choque con corregir el peso
//   serie/<ejercicio>/<i>/x   { ini, e, i, x: 1 }       quitada sin hacer: si otro aparato la marcó hecha, manda la hecha
//   serie/<ejercicio>         { ini, e, n, m, pausa, junto, nota }
const dato = (R, k) => R[k]?.v ?? null, igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const sesionDe = (ini) => `sesion/${ini.toString(36)}v`;
const nombres = (ejs) => { const van = {}; return ejs.map(({ n }) => { const x = (van[n] = (van[n] || 0) + 1); return n.slice(0, 120) + (x > 1 ? `~${x}` : ""); }); };
const nueva = () => "x" + Math.random().toString(36).slice(2, 7);
// Cada serie, con un nombre que no cambia aunque se meta o se quite otra delante.
function marcadas(v) {
  if (v.ejercicios.every((e) => e.series.every((s) => s.i !== undefined))) return v;
  return { ...v, ejercicios: v.ejercicios.map((e) => { const alguna = e.series.some((s) => s.i !== undefined); return { ...e, series: e.series.map((s, k) => (s.i !== undefined ? s : { ...s, i: alguna ? nueva() : String(k) })) }; }) };
}
const deEj = (e) => ({ n: e.n, m: e.m, pausa: e.pausa, junto: !!e.junto, nota: e.nota || "" }), deSerie = (s) => [!!s.ok, ...(s.ok ? [s.kg, s.reps] : [])];

// Lo que se escribe de más al cambiar `vivo`: solo las series y los ejercicios que han cambiado.
export function reparte(R, cambios) {
  if (!cambios.vivo?.ejercicios) return cambios;
  const v = marcadas(cambios.vivo), w = dato(R, "vivo"), a = w?.ini === v.ini ? marcadas(w) : null, out = { ...cambios, vivo: v }; if (!a) return out;
  const ini = v.ini, N = nombres(v.ejercicios), A = nombres(a.ejercicios);
  v.ejercicios.forEach((e, j) => {
    const id = N[j], k = "serie/" + id, b = a.ejercicios[A.indexOf(id)], S = b?.series || [];
    if (!b || !igual(deEj(e), deEj(b))) out[k] = { ini, e: id, ...deEj(e) };
    e.series.forEach((s, x) => {
      const y = S.find((z) => z.i === s.i), ks = `${k}/${s.i}`;
      if (!y || !igual(deSerie(s), deSerie(y))) out[ks] = { ini, e: id, n: e.n, m: e.m, i: s.i, d: e.series[x - 1]?.i ?? null, t: s.t, kg: s.kg, reps: s.reps, ok: !!s.ok };
      if (s.rir !== undefined && s.rir !== y?.rir) out[ks + "/r"] = { ini, e: id, i: s.i, rir: s.rir };
      if (!y && dato(R, ks + "/x")?.ini === ini) out[ks + "/x"] = null;
    });
    for (const s of S) if (!e.series.some((z) => z.i === s.i)) Object.assign(out, s.ok ? { [`${k}/${s.i}`]: { ini, e: id, i: s.i, fuera: true } } : { [`${k}/${s.i}/x`]: { ini, e: id, i: s.i, x: 1 } });
  });
  return out;
}

// Pone en una lista de ejercicios lo que dicen los registros de ese entreno. Con `guardada`, solo lo hecho.
function pon(ejs, regs, guardada) {
  const N = nombres(ejs), de = (r, crea) => { let j = N.indexOf(r.e); if (j < 0 && crea) { j = N.push(r.e) - 1; ejs.push({ n: r.n, m: r.m, ...(guardada ? {} : { pausa: r.pausa || 90 }), series: [] }); } return ejs[j]; };
  const ej = regs.filter((r) => r.i === undefined), ser = regs.filter((r) => r.i !== undefined && !("rir" in r) && !r.x), x = new Set(regs.filter((r) => r.x).map((r) => r.e + "/" + r.i));
  for (const r of ej) { const e = de(r, !guardada); if (!e) continue; if (r.nota) e.nota = r.nota; else delete e.nota; if (guardada) continue; if (r.pausa) e.pausa = r.pausa; if (r.junto) e.junto = true; else delete e.junto; }
  let faltan = [];
  for (const r of ser) {
    const e = de(r, r.ok), k = e ? e.series.findIndex((s) => s.i === r.i) : -1, s = e?.series[k];
    if (s) { if (r.fuera || (guardada && !r.ok)) e.series.splice(k, 1); else if (r.ok) Object.assign(s, { kg: guardada ? r.kg || 0 : r.kg, reps: r.reps }, guardada ? {} : { ok: true }); else s.ok = false; }
    else if (e && !r.fuera && (r.ok || (!guardada && !x.has(r.e + "/" + r.i)))) faltan.push(r);
  }
  // La que va detrás de otra que también falta espera a que esté esa.
  for (let fin = false; faltan.length; ) {
    const q = faltan.filter((r) => { const S = de(r).series, k = r.d === null ? 0 : S.findIndex((s) => s.i === r.d) + 1; if (!k && r.d !== null && !fin) return true;
      S.splice(k || (r.d === null ? 0 : S.length), 0, { ...(guardada ? { kg: r.kg || 0, reps: r.reps, t: r.t } : { t: r.t, kg: r.kg, reps: r.reps, ok: r.ok }), i: r.i }); return false; });
    fin = q.length === faltan.length; faltan = q;
  }
  for (const r of regs) if (r.x) { const e = de(r), k = e ? e.series.findIndex((s) => s.i === r.i && !s.ok) : -1; if (k >= 0 && !guardada) e.series.splice(k, 1); }
  for (const r of regs) if ("rir" in r) { const s = de(r)?.series.find((y) => y.i === r.i); if (s) s.rir = r.rir; }
  return ejs.filter((e) => e.series.length);
}
const pendiente = (e) => e?.series.some((s) => !s.ok);
function entreno(v0, regs) {
  const v = structuredClone(marcadas(v0)), id = (p) => p && v.ejercicios[p[0]]?.series[p[1]] && [v.ejercicios[p[0]].n, v.ejercicios[p[0]].series[p[1]].i], va = v.ejercicios[v.ej], iba = pendiente(va);
  const hecha = id(v.hecha), ronda = (v.ronda || []).map(id), antes = v.ejercicios, l = pon(structuredClone(antes), regs); if (!l.length || igual(l, antes)) return v;
  const sitio = (q) => { const a = q ? l.findIndex((e) => e.n === q[0]) : -1, b = a < 0 ? -1 : l[a].series.findIndex((s) => s.i === q[1] && s.ok); return b < 0 ? null : [a, b]; };
  v.ejercicios = l; if (v.hecha) v.hecha = sitio(hecha); if (v.ronda) v.ronda = ronda.map(sitio).filter(Boolean);
  v.ej = Math.max(0, l.findIndex((e) => e.n === va?.n));
  if (iba && !pendiente(l[v.ej])) { const s = l.findIndex((e, i) => i > v.ej && pendiente(e)), q = s >= 0 ? s : l.findIndex(pendiente); if (q >= 0) v.ej = q; } // las que faltaban aquí ya las hizo el otro
  if (l.some((e) => e.series.some((s) => s.ok))) v.cal = true;
  return v;
}
function sesion(s, regs) {
  if (!s?.ejercicios.some((e) => e.series.some((x) => x.i !== undefined))) return s;
  const l = pon(structuredClone(s.ejercicios), regs, true); return igual(l, s.ejercicios) ? s : { ...s, ejercicios: l };
}
// Después de juntar datos. `tocadas`: las claves que han cambiado. Devuelve solo lo que hay que poner de otra forma.
export function compone(R, tocadas) {
  const mira = new Set(); let vivo = false;
  for (const k of tocadas) { if (k === "vivo") vivo = true; else if (k.startsWith("serie/")) { const r = dato(R, k); if (r) mira.add(r.ini); vivo = true; } else if (/^sesion\/\w+v$/.test(k)) mira.add(parseInt(k.slice(7, -1), 36)); }
  const v = vivo && dato(R, "vivo"); if (v?.ejercicios) mira.add(v.ini);
  if (!mira.size) return {};
  const regs = new Map(), out = {};
  for (const k of Object.keys(R).sort()) if (k.startsWith("serie/")) { const r = dato(R, k); if (r && mira.has(r.ini)) regs.has(r.ini) ? regs.get(r.ini).push(r) : regs.set(r.ini, [r]); }
  if (v?.ejercicios) { const x = entreno(v, regs.get(v.ini) || []); if (!igual(x, v)) out.vivo = x; }
  for (const [ini, l] of regs) { const k = sesionDe(ini), s = dato(R, k); if (!s?.ejercicios) continue; const x = sesion(s, l); if (x !== s) out[k] = x; }
  return out;
}

// Deshacer algo del entreno cuando el otro aparato ha seguido mientras tanto: solo vuelven atrás las series que tocó ese cambio.
export function revierte(ahora, antes, puesto) {
  if (!ahora?.ejercicios || !antes?.ejercicios || !puesto?.ejercicios || ahora.ini !== antes.ini || puesto.ini !== antes.ini) return null;
  const v = structuredClone(ahora), N = nombres(v.ejercicios), P = nombres(puesto.ejercicios), A = nombres(antes.ejercicios);
  A.forEach((id, j) => {
    const a = antes.ejercicios[j], p = puesto.ejercicios[P.indexOf(id)], e = v.ejercicios[N.indexOf(id)]; if (!e || !p) return;
    a.series.forEach((s, x) => { const q = p.series.find((y) => y.i === s.i); if (q && igual(q, s)) return; const k = e.series.findIndex((y) => y.i === s.i); if (k >= 0) e.series[k] = s; else e.series.splice(x, 0, s); });
    const l = e.series.filter((s) => s.ok || !p.series.some((y) => y.i === s.i) || a.series.some((y) => y.i === s.i)); if (l.length) e.series = l;
  });
  return v;
}
