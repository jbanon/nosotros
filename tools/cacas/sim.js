// Bot de «Cacas al cubo» con el motor real: node tools/cacas/sim.js [A|B] [semillas]. Mide cuánto se aguanta y cuántos puntos se hacen.
// El jugador: «ms» por toque, un «despiste» (parte de los tics en que no hace nada) y la ruta planificada con los ascensores (no se tira al hueco).
const M = require('../../wwwroot/js/cacas.js'), AJ = M.AJ;
const clon = s => ({ t: s.t, r: { ...s.r }, asc: [s.asc[0].slice(), s.asc[1].slice()] });
function ticAsc(s) {   // solo los ascensores; false si Raquel acaba mal
  s.t++; if (s.t % 2) return true; s.asc = s.asc.map(a => a.map(c => (c + 1) % AJ.ciclo));
  const l = M.enAscensor(s.r), h = M.alturaR(s); return l < 0 || (l === 0 ? h !== null : h !== 0);
}
function paso(s, d) {
  const h = M.alturaR(s), nx = s.r.x + (d === 'izq' ? -1 : 1); if ((nx === 2 || nx === 3) ? M.cabinaEn(s, nx - 2, h) < 0 : !M.haySitio(nx, h)) return null;
  const n = { t: s.t, r: { ...s.r }, asc: s.asc }; M.mover(n, d); return n;
}
const clave = s => [s.t % 2, s.r.x, s.r.cab < 0 ? s.r.h : 'c' + s.r.cab, s.asc[0][0], s.asc[1][0]].join();
/** Ruta más corta hasta (x, h), con hasta B toques por tic: { tics, primeros } */
function ruta(e, x, h, B) {
  let fr = [{ s: clon(e), p: null }]; const vistos = new Set();
  for (let t = 0; t < 40 && fr.length; t++) {
    const sig = [];
    for (const { s, p } of fr) {
      const pila = [[s, []]];
      while (pila.length) {
        const [u, q] = pila.pop(); if (u.r.x === x && u.r.h === h) return { tics: t, primeros: p ?? q };
        const n = clon(u); if (ticAsc(n)) { const k = clave(n); if (!vistos.has(k)) { vistos.add(k); sig.push({ s: n, p: p ?? q }); } }
        if (q.length < B) for (const d of ['izq', 'der']) { const c = paso(u, d); if (c) pila.push([c, [...q, d]]); }
      }
    }
    fr = sig;
  }
  return null;
}
const cayendo = (e, k) => e.caen.filter(c => c.f === 0 && c.k === k).length;
function objetivo(e, B) {
  const c = [];
  for (const k of [0, 1]) for (const f of [0, 1]) {
    const n = e.tolva[f][k]; if (!n) continue;
    const hueco = f ? 9 : AJ.cap - e.tolva[1][k] - cayendo(e, k); if (hueco <= 0) continue;
    // la tolva de abajo se abre desde su planta o desde el apeadero: la que pille antes
    const s = [[k ? 5 : 0, AJ.planta[f]], ...(f ? [[k ? 4 : 1, 4]] : [])].map(([x, h]) => ({ x, h, r: ruta(e, x, h, B) })).filter(q => q.r).sort((a, b) => a.r.tics - b.r.tics)[0]; if (!s) continue; const r = s.r;
    const arriba = e.tolva[0][k] + e.rampa[k].length; let urg = 0;
    if (arriba >= AJ.cap) urg = f === 0 || e.tolva[1][k] >= AJ.cap ? 30 : 0;
    c.push({ k, f, r, x: s.x, h: s.h, v: urg + Math.min(n, hueco) * 3 + f - r.tics });
  }
  return c.sort((a, b) => b.v - a.v)[0];
}
function partida(semilla, ms, despiste, modo, maxMin = 20) {
  const e = M.nuevo(semilla, modo); let t = 0, cred = 0, s = semilla * 7 + 1; const fallos = [], rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; let ido = 0; const hitos = {};
  while (!e.fin && t < maxMin * 60000) {
    const mt = M.msTic(e); cred = Math.min(2, cred + mt / ms); if (ido > 0) ido -= mt; else if (rnd() < despiste * mt / 1000) ido = 900;
    let B = ido > 0 ? 0 : Math.floor(cred); const o = B > 0 ? objetivo(e, B) : null;
    if (o) for (const d of o.r.primeros) { if (B < 1) break; M.mover(e, d); B--; cred--; }
    while (o && B > 0 && e.r.x === o.x && e.r.h === o.h && e.tolva[o.f][o.k] && (o.f || e.tolva[1][o.k] + cayendo(e, o.k) < AJ.cap)) { M.soltar(e); B--; cred--; }
    // sin plan y dentro de una cabina: se baja en el primer sitio que haya
    if (B > 0 && !o && M.enAscensor(e.r) >= 0) { const h = M.alturaR(e), d = e.r.x === 2 ? [1, 'izq'] : [4, 'der']; if (M.haySitio(d[0], h)) { M.mover(e, d[1]); cred--; } }
    M.tic(e); t += mt; for (const v of e.ev) if (v.startsWith('fallo')) fallos.push([v.slice(6), t / 60000, e.puntos]);
    for (const p of [100, 300]) if (e.puntos >= p) hitos[p] ??= t / 60000;
  }
  return { min: t / 60000, pts: e.puntos, fallos, hitos };
}
module.exports = { ruta, objetivo, partida };
if (require.main === module) {
  const modo = process.argv[2] || 'A', N = +process.argv[3] || 24, med = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(`JUEGO ${modo}, ${N} partidas (medianas)`);
  for (const [n, ms, des] of [['muy patoso', 650, .16], ['principiante', 480, .10], ['normal', 340, .06], ['bueno', 240, .03], ['fiera', 160, .01], ['perfecto', 100, 0]]) {
    const R = [...Array(N).keys()].map(i => partida(i * 7919 + 11, ms, des, modo)), tipos = {}; R.forEach(r => r.fallos.forEach(f => tipos[f[0]] = (tipos[f[0]] || 0) + 1));
    const s = R.map(r => r.pts).sort((a, b) => a - b);
    console.log(`${n.padEnd(13)} ${ms} ms · ${med(R.map(r => r.pts))} pts (de ${s[0]} a ${s[N - 1]}) · ${med(R.map(r => r.min)).toFixed(1)} min · 1.er fallo ${med(R.map(r => r.fallos[0]?.[1] ?? 99)).toFixed(1)} min · llegan a 100: ${Math.round(100 * R.filter(r => r.pts >= 100).length / N)} % (min ${med(R.map(r => r.hitos[100] ?? 99)).toFixed(1)}) ·`, JSON.stringify(tipos));
  }
}
