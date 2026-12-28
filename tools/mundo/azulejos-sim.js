// Pruebas de «Los azulejos de Briska» y jugadores de mentira para calibrar.   node tools/mundo/azulejos-sim.js
const M = require('../../wwwroot/js/mundo/azulejos-motor.js');
const assert = require('assert');

M.TABLEROS.forEach((t, n) => {
  assert(t.fichas.length % 2 === 0, 'par ' + n);
  for (const a of t.fichas) for (const b of t.fichas) if (a !== b && a.z === b.z) assert(Math.abs(a.x - b.x) >= 2 || Math.abs(a.y - b.y) >= 2, `solape ${t.nombre} ${JSON.stringify([a, b])}`);
  for (const a of t.fichas) if (a.z) assert(t.fichas.some(b => b.z === a.z - 1 && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2), 'ficha en el aire ' + t.nombre);
  console.log(`${t.nombre}: ${t.fichas.length} azulejos, ${Math.max(...t.fichas.map(f => f.x)) / 2 + 1}×${Math.max(...t.fichas.map(f => f.y)) / 2 + 1}`);
});
// el reparto tiene solución: siguiéndola (sin gata) se vacía la mesa
for (let s = 1; s <= 200; s++) for (let n = 0; n < 3; n++) {
  const st = M.crear({ semilla: s, tablero: n });
  assert(st.fichas.every(f => f.d >= 0), 'sin dibujo');
  for (const [a, b] of st.solucion) { st.gata = null; assert.strictEqual(M.toca(st, a), 'marca', `${s}/${n}`); st.gata = null; assert.strictEqual(M.toca(st, b), 'pareja', `${s}/${n}`); }
  assert(M.vivas(st).length === 0);
}
assert.deepStrictEqual(M.crear({ semilla: 9 }).fichas, M.crear({ semilla: 9 }).fichas);

/** `listo`: mira cuál abre más; si no, coge la primera al azar. `seg`: lo que tarda en ver una pareja. */
function juega(semilla, { listo, seg }) {
  const st = M.crear({ semilla });
  let z = semilla * 31 + 7; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 2000 && st.estado !== 'ganada' && st.estado !== 'perdida'; k++) {
    if (st.estado === 'tablero') { M.sigue(st); continue; }
    if (st.estado === 'atascado') { M.baraja(st); continue; }
    const j = M.jugadas(st);
    assert(j.length, 'en juego siempre hay jugada');
    let elige = j[Math.floor(r() * j.length)];
    if (listo) {
      const v = M.vivas(st);
      const abre = ([a, b]) => { const q = v.filter(f => f.i !== a && f.i !== b); return q.filter(f => M.suelta(q, f)).length + st.fichas[a].z + st.fichas[b].z; };
      elige = j.reduce((m, x) => abre(x) > abre(m) ? x : m);
    }
    M.paso(st, seg * (.6 + r() * .8));
    M.toca(st, elige[0]); if (st.estado === 'juego') M.toca(st, elige[1]);
  }
  assert(st.estado === 'ganada' || st.estado === 'perdida', 'acaba');
  return st;
}
for (const [n, a] of [['listo', { listo: true, seg: 3 }], ['normal', { listo: false, seg: 5 }], ['lento', { listo: false, seg: 9 }]]) {
  const r = Array.from({ length: 200 }, (_, i) => juega(i + 1, a));
  const med = f => r.map(f).sort((a, b) => a - b)[100];
  console.log(`${n}: ${med(s => s.puntos)} puntos · ${Math.round(med(s => s.t))} s · tableros ≥1 ${r.filter(s => s.superados >= 1).length / 2}% · ≥2 ${r.filter(s => s.superados >= 2).length / 2}% · los 3 ${r.filter(s => s.superados === 3).length / 2}%`);
}
console.log('todo bien');
