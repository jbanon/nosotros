// Simulador de «Cruza, Briska» (Japón): dos bots juegan N partidas con el motor de verdad y dicen hasta dónde llegan y de qué
// mueren. Sirve para afinar la dificultad y fijar el listón de la prueba. Uso: node tools/mundo/cruza-sim.js [partidas] [tope de filas]
//   fino:  decide en cada paso y mira 0,7 s por delante.   torpe: decide cada 0,28 s, mira 0,4 s y a veces se equivoca.
const M = require('../../wwwroot/js/mundo/cruza-motor.js'), AJ = M.AJ;
const N = +process.argv[2] || 60, TOPE = +process.argv[3] || 400;
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ¿Sobrevive si hace «dir» ahora y luego se queda quieta «seg» segundos?
function aguanta(st, dir, seg) {
  const c = M.clonar(st);
  M.paso(c, { dir });
  if (dir && !c.jug.salto) return false;   // no ha podido saltar
  for (let i = 0; i < Math.round(seg / AJ.DT) && c.estado === 'jugando'; i++) M.paso(c, {});
  return c.estado === 'jugando';
}
function decide(st, mira, r) {
  const j = st.jug, f = M.fila(st, j.r);
  if (aguanta(st, 'arr', mira)) return 'arr';
  // un estorbo delante: rodearlo hacia la casilla libre más cercana
  const f1 = M.fila(st, j.r + 1), col = M.columna(j.x);
  if (f1.tipo === 'suelo' && f1.rocas.includes(col) && f.tipo !== 'rio') {
    const libre = d => { for (let c = col + d; c >= 0 && c < AJ.COLS; c += d) if (!f1.rocas.includes(c)) return Math.abs(c - col); return 99; };
    const orden = libre(-1) <= libre(1) ? ['izq', 'der'] : ['der', 'izq'];
    for (const d of orden) if (aguanta(st, d, mira)) return d;
  }
  const quieta = aguanta(st, null, mira);
  // en un tronco que se la lleva fuera, o con la ola cerca, hay que moverse aunque sea de lado
  const apuro = (f.tipo === 'rio' && (j.x < 60 || j.x > 300)) || st.ola > j.r - 2.2;
  if (quieta && !apuro) return null;
  const lados = (r() < .5 ? ['izq', 'der'] : ['der', 'izq']).filter(d => aguanta(st, d, mira));
  if (lados.length) return lados[0];
  if (quieta) return null;
  if (aguanta(st, 'aba', mira)) return 'aba';
  return 'arr';
}
function partida(semilla, torpe) {
  const st = M.crear({ semilla }), r = azar(semilla * 7 + (torpe ? 3 : 1));
  let espera = 0;
  while (st.estado === 'jugando' && st.pasos < TOPE && st.t < 900) {
    let dir = null;
    if (!st.jug.salto) {
      if (espera > 0) espera -= AJ.DT;
      else {
        dir = decide(st, torpe ? .4 : .7, r);
        if (torpe) { espera = .28; if (r() < .05) dir = ['arr', 'izq', 'der', null][Math.floor(r() * 4)]; }
      }
    }
    M.paso(st, { dir });
  }
  return { pasos: st.pasos, causa: st.causa || 'tope', t: st.t, croq: st.croquetas };
}
for (const torpe of [false, true]) {
  const rs = []; for (let i = 1; i <= N; i++) rs.push(partida(i * 101, torpe));
  const p = rs.map(x => x.pasos).sort((a, b) => a - b), q = k => p[Math.floor((p.length - 1) * k)];
  const causas = {}; for (const x of rs) causas[x.causa] = (causas[x.causa] || 0) + 1;
  const ritmo = rs.reduce((a, x) => a + x.pasos / x.t, 0) / rs.length, cr = rs.reduce((a, x) => a + x.croq / x.pasos, 0) / rs.length;
  console.log(`${torpe ? 'torpe' : 'fino '} filas p10/p25/p50/p75/p90 ${q(.1)}/${q(.25)}/${q(.5)}/${q(.75)}/${q(.9)}  máx ${p[p.length - 1]}  ritmo ${ritmo.toFixed(2)} filas/s  croquetas ${(cr * 100).toFixed(1)} por 100 filas  causas ${JSON.stringify(causas)}`);
  for (const liston of [30, 40, 50, 60, 80]) process.stdout.write(`  ≥${liston}: ${Math.round(100 * p.filter(x => x >= liston).length / p.length)} %`);
  console.log();
}
if (process.argv[4] === 'ola') {   // dónde pilla la ola al bot fino: qué tenía delante
  const donde = {};
  for (let i = 1; i <= N; i++) {
    const st = M.crear({ semilla: i * 101 }), r = azar(i * 707 + 1);
    while (st.estado === 'jugando' && st.pasos < TOPE) M.paso(st, { dir: st.jug.salto ? null : decide(st, .7, r) });
    if (st.causa === 'ola') { const a = M.fila(st, st.jug.r), b = M.fila(st, st.jug.r + 1); const k = `${a.tipo}→${b.tipo}${b.tipo === 'suelo' ? ' rocas ' + b.rocas.length : ''}`; donde[k] = (donde[k] || 0) + 1; }
  }
  console.log('la ola pilla al fino en:', JSON.stringify(donde));
}
