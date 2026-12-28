// Juega las soluciones de «Los cachorros», comprueba que ganan (y que sin hacer nada no) y escribe Seed/cachorros-niveles.json.
//   node tools/mundo/cachorros-sim.js
const M = require('../../wwwroot/js/mundo/cachorros-motor.js');
const niveles = require('./cachorros-niveles.js');
const fs = require('fs');
function juega(nivel, reglas) {
  const st = M.crear(nivel), falta = reglas.slice();
  while (!st.fin) {
    for (let i = 0; i < falta.length; i++) {
      const r = falta[i], p = st.perros[r.p];
      if (p && (p.e === 'anda' || (r.k === 'E' && p.e === 'escalera')) && (r.x == null || p.x === r.x) && (r.y == null || p.y === r.y) && (r.d == null || p.d === r.d) && M.ordena(st, r.p, r.k)) falta.splice(i--, 1);
    }
    M.paso(st);
  }
  return { st, falta };
}
let mal = 0;
const salida = niveles.map((n, k) => {
  const ancho = n.filas[0].length;
  if (n.filas.some(f => f.length !== ancho)) { console.log(n.nombre, 'filas desiguales'); mal++; }
  const solo = juega(n, []).st, { st, falta } = juega(n, n.solucion);
  const ok = M.ganado(st) && !M.ganado(solo);
  console.log(k + 1, n.nombre, ok ? 'ok' : 'MAL', `salvados ${st.salvados}/${n.cachorros} (hacen falta ${n.meta}) · sin hacer nada ${solo.salvados} · ${st.t} pasos · órdenes sin dar ${falta.length}`);
  if (!ok) mal++;
  const { solucion, ...resto } = n;
  return { ...resto, solucion: st.hechas };
});
if (mal) { console.log(mal, 'niveles mal'); process.exit(1); }
fs.writeFileSync(__dirname + '/../../Seed/cachorros-niveles.json', '[\n' + salida.map(n => JSON.stringify(n)).join(',\n') + '\n]\n');
console.log('todo bien');
