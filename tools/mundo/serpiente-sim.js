// Bot de «Serpiente golosa»: juega solo muchas partidas para comprobar el motor (wwwroot/js/mundo/serpiente-motor.js) y afinar.
//   node tools/mundo/serpiente-sim.js [partidas] [torpeza 0..1]
// Comprueba: que siempre hay sitio para el laddu, que la misma semilla da la misma partida, y cuánto dura cada pantalla.
// El bot va al laddu por el camino más corto (BFS) y, si no hay camino, a donde más sitio quede. Con «torpeza» tarda en girar.
const M = require('../../wwwroot/js/mundo/serpiente-motor.js'), { AJ, DIRS, CONTRA } = M;
const N = +process.argv[2] || 200, TORPEZA = +process.argv[3] || 0;

function libre(st, c, r, sinCola) {
  if (c < 0 || r < 0 || c >= AJ.COLS || r >= AJ.FILAS || st.muros[M.idx(c, r)]) return false;
  const n = st.cuerpo.length - (sinCola ? 1 : 0);
  for (let i = 0; i < n; i++) if (st.cuerpo[i].c === c && st.cuerpo[i].r === r) return false;
  return !(st.guindilla && st.guindilla.c === c && st.guindilla.r === r);
}
function sitio(st, c, r) {   // casillas alcanzables desde (c, r)
  const visto = new Set([M.idx(c, r)]), cola = [[c, r]];
  while (cola.length) { const [x, y] = cola.shift(); for (const [dx, dy] of Object.values(DIRS)) { const k = M.idx(x + dx, y + dy); if (!visto.has(k) && libre(st, x + dx, y + dy, true)) { visto.add(k); cola.push([x + dx, y + dy]); } } }
  return visto.size;
}
function decide(st) {
  const cab = st.cuerpo[0], meta = st.jalebi || st.laddu, posibles = Object.keys(DIRS).filter(d => d !== CONTRA[st.dir] && libre(st, cab.c + DIRS[d][0], cab.r + DIRS[d][1], true));
  if (!posibles.length) return null;
  if (meta) {
    const dist = new Map([[M.idx(meta.c, meta.r), 0]]), cola = [[meta.c, meta.r]];
    while (cola.length) { const [x, y] = cola.shift(), d0 = dist.get(M.idx(x, y)); for (const [dx, dy] of Object.values(DIRS)) { const k = M.idx(x + dx, y + dy); if (!dist.has(k) && libre(st, x + dx, y + dy, true)) { dist.set(k, d0 + 1); cola.push([x + dx, y + dy]); } } }
    const con = posibles.filter(d => dist.has(M.idx(cab.c + DIRS[d][0], cab.r + DIRS[d][1])) && sitio(st, cab.c + DIRS[d][0], cab.r + DIRS[d][1]) > st.cuerpo.length);
    if (con.length) return con.sort((a, b) => dist.get(M.idx(cab.c + DIRS[a][0], cab.r + DIRS[a][1])) - dist.get(M.idx(cab.c + DIRS[b][0], cab.r + DIRS[b][1])))[0];
  }
  return posibles.sort((a, b) => sitio(st, cab.c + DIRS[b][0], cab.r + DIRS[b][1]) - sitio(st, cab.c + DIRS[a][0], cab.r + DIRS[a][1]))[0];
}
function juega(semilla, torpeza, tope = 24) {
  const st = M.crear({ semilla }), rnd = (() => { let s = semilla * 7919; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  const tiempos = []; let t0 = 0, firma = 0, sinHueco = 0;
  for (let tic = 0; tic < 60 * 60 * 40 && st.estado !== 'perdida'; tic++) {
    let dir = null;
    if (st.espera) dir = 'der';
    else if (st.avance + AJ.DT * M.velocidad(st.pantalla) * 1.5 >= 1 && !st.cola.length && rnd() >= torpeza) { const d = decide(st); if (d && d !== st.dir) dir = d; }
    M.paso(st, { dir });
    for (const e of st.ev) firma = (firma * 31 + e.k.charCodeAt(0) + (e.c || 0) * 7 + (e.r || 0) * 13) | 0;
    if (st.estado === 'jugando' && !st.laddu) sinHueco++;
    if (st.estado === 'muda') M.muda(st);
    else if (st.estado === 'pasada') { tiempos.push(st.t - t0); t0 = st.t; if (st.pantalla >= tope) break; M.siguiente(st); }
  }
  return { st, tiempos, firma, sinHueco };
}

// 1. misma semilla, misma partida
const a = juega(1234, .15), b = juega(1234, .15);
console.log('determinista:', a.firma === b.firma && a.st.puntos === b.st.puntos ? 'sí' : 'NO', `(${a.st.puntos} puntos)`);
// 2. muchas partidas
for (const torpeza of TORPEZA ? [TORPEZA] : [0, .1, .25, .4]) {
  const pas = [], seg = [], pts = [], porPantalla = []; let sinHueco = 0; const causas = {};
  for (let i = 1; i <= N; i++) {
    const r = juega(i * 101 + 7, torpeza); pas.push(r.st.pasadas); seg.push(r.st.t); pts.push(r.st.puntos); sinHueco += r.sinHueco;
    r.tiempos.forEach((t, k) => (porPantalla[k] ||= []).push(t)); causas[r.st.causa] = (causas[r.st.causa] || 0) + 1;
  }
  const med = v => [...v].sort((x, y) => x - y)[v.length >> 1], cuantos = n => pas.filter(p => p >= n).length;
  console.log(`\ntorpeza ${torpeza}: pantallas pasadas, mediana ${med(pas)} (máx ${Math.max(...pas)}); pasan 1: ${cuantos(1)}, 3: ${cuantos(3)}, 5: ${cuantos(5)}, 8: ${cuantos(8)} de ${N}`);
  console.log(`  duración mediana ${med(seg).toFixed(0)} s · puntos mediana ${med(pts)} (máx ${Math.max(...pts)}) · tics sin laddu: ${sinHueco} · últimas causas: ${JSON.stringify(causas)}`);
  console.log('  segundos por pantalla: ' + porPantalla.slice(0, 10).map((v, k) => `${k + 1}:${med(v).toFixed(0)}`).join(' '));
}
