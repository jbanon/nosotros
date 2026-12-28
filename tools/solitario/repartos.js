// Escribe Seed/solitario.json: las semillas cuyo reparto tiene solución, para robar 1 y para robar 3. Cada solución se vuelve a
// jugar entera sobre el motor antes de aceptarla.  node tools/solitario/repartos.js [cuántas]
const fs = require('fs'), path = require('path');
const M = require('../../wwwroot/js/solitario-motor.js');
const { resolver } = require('./solucionador.js');

const cuantas = +process.argv[2] || 1500;
const res = {};
for (const roba of [1, 3]) {
  const lista = [];
  let semilla = roba * 100000, probadas = 0;
  while (lista.length < cuantas) {
    semilla++; probadas++;
    const sol = resolver(semilla, roba, 20000);
    if (!sol) continue;
    const s = M.crear(semilla, roba);
    for (const j of sol) if (!M.mueve(s, j)) throw new Error('solución falsa en ' + semilla);
    if (!M.ganada(s)) throw new Error('no gana ' + semilla);
    lista.push(semilla);
  }
  res['r' + roba] = lista;
  console.log(`robar ${roba}: ${lista.length} de ${probadas} probadas`);
}
fs.writeFileSync(path.join(__dirname, '../../Seed/solitario.json'), JSON.stringify(res) + '\n');
