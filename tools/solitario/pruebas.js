// Pruebas del motor del solitario.  node tools/solitario/pruebas.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('../../wwwroot/js/solitario-motor.js');
const { resolver } = require('./solucionador.js');
const todas = s => [...s.mazo, ...s.desc, ...s.bases.flat(), ...s.col.flatMap(c => [...c.o, ...c.v])];
const entera = s => assert.deepStrictEqual(todas(s).sort((a, b) => a - b), [...Array(52).keys()]);
let n = 0;
const prueba = (nombre, f) => { f(); n++; console.log('ok', nombre); };

prueba('el reparto: 7 columnas, 24 en el mazo y la misma semilla da lo mismo', () => {
  const s = M.crear(1234);
  assert.deepStrictEqual(s.col.map(c => [c.o.length, c.v.length]), [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1]]);
  assert.strictEqual(s.mazo.length, 24);
  entera(s);
  assert.deepStrictEqual(M.crear(1234), s);
  assert.notDeepStrictEqual(M.crear(1235).col, s.col);
});

prueba('robar de 1 y de 3, y la vuelta al mazo conserva el orden', () => {
  for (const roba of [1, 3]) {
    const s = M.crear(7, roba), primero = s.mazo.slice();
    M.mueve(s, { robar: true });
    assert.strictEqual(s.desc.length, roba); assert.strictEqual(s.abanico, roba);
    while (s.mazo.length) M.mueve(s, { robar: true });
    M.mueve(s, { robar: true });
    assert.deepStrictEqual(s.mazo, primero); assert.strictEqual(s.desc.length, 0);
  }
});

prueba('reglas: color alterno bajando, rey al hueco, bases por palo y volteo', () => {
  const s = M.crear(1);
  s.col = Array.from({ length: 7 }, () => ({ o: [], v: [] }));
  s.col[0] = { o: [5], v: [8] };            // 9 de picas
  s.col[1] = { o: [], v: [13 + 7] };        // 8 de corazones
  s.col[2] = { o: [], v: [26 + 7] };        // 8 de tréboles
  assert.ok(M.vale(s, { de: 't1', a: 't0', n: 1 }), '8 rojo sobre 9 negro');
  assert.ok(!M.vale(s, { de: 't2', a: 't0', n: 1 }), '8 negro sobre 9 negro no');
  assert.ok(!M.vale(s, { de: 't0', a: 't3', n: 1 }), 'al hueco solo reyes');
  M.mueve(s, { de: 't0', a: 'b0' });
  assert.strictEqual(s.col[0].v[0], 8, 'un 9 no sube sin los anteriores');
  s.bases[0] = [0, 1, 2, 3, 4, 5, 6, 7];
  assert.ok(M.mueve(s, { de: 't0', a: 'b0' }));
  assert.deepStrictEqual(s.col[0], { o: [], v: [5] }, 'se da la vuelta la de debajo');
  assert.ok(!M.vale(s, { de: 'b0', a: 'b1' }));
  assert.ok(!M.vale(s, { de: 't1', a: 't1', n: 1 }));
});

prueba('el toque manda a la base antes que a otra columna, y no pasea un rey de hueco en hueco', () => {
  const s = M.crear(1);
  s.col = Array.from({ length: 7 }, () => ({ o: [], v: [] }));
  s.col[0] = { o: [], v: [13] };       // as de corazones
  s.col[1] = { o: [], v: [1] };        // 2 de picas
  assert.deepStrictEqual(M.destino(s, 't0'), { de: 't0', a: 'b1' });
  s.col[2] = { o: [], v: [12] };       // un rey ya al fondo
  assert.strictEqual(M.destino(s, 't2'), null);
  s.col[2] = { o: [3], v: [12] };
  assert.strictEqual(M.destino(s, 't2').a, 't3');
});

prueba('partidas al azar: nunca se pierde ni se duplica una carta, y las pistas siempre valen', () => {
  for (let semilla = 1; semilla <= 60; semilla++) {
    const s = M.crear(semilla, semilla % 2 ? 1 : 3);
    for (let k = 0; k < 300; k++) {
      const p = M.pista(s);
      if (!p) break;
      assert.ok(M.mueve(s, p), 'pista imposible ' + JSON.stringify(p));
      entera(s);
      assert.ok(s.col.every(c => c.v.length || !c.o.length), 'columna sin voltear');
    }
  }
});

prueba('el solucionador da soluciones que se pueden jugar, y autocompletar remata', () => {
  let resueltas = 0, remates = 0;
  for (let semilla = 1; semilla <= 30; semilla++) {
    const roba = semilla % 2 ? 1 : 3, sol = resolver(semilla, roba);
    if (!sol) continue;
    resueltas++;
    const s = M.crear(semilla, roba);
    let auto = null;
    for (const j of sol) {
      if (!auto) auto = M.autocompletar(s);
      assert.ok(M.mueve(s, j)); entera(s);
    }
    assert.ok(M.ganada(s));
    if (auto) remates++;
  }
  assert.ok(resueltas >= 12, 'resueltas ' + resueltas);
  assert.ok(remates > 0);
});

const ruta = path.join(__dirname, '../../Seed/solitario.json');
if (fs.existsSync(ruta)) prueba('la lista publicada: sin repetidas y una muestra se resuelve de verdad', () => {
  const l = JSON.parse(fs.readFileSync(ruta));
  for (const roba of [1, 3]) {
    const r = l['r' + roba];
    assert.ok(r.length >= 1000); assert.strictEqual(new Set(r).size, r.length);
    for (let i = 0; i < r.length; i += 97) {
      const sol = resolver(r[i], roba, 20000);
      assert.ok(sol, 'sin solución ' + r[i]);
      const s = M.crear(r[i], roba); for (const j of sol) assert.ok(M.mueve(s, j)); assert.ok(M.ganada(s));
    }
  }
});
console.log(n + ' pruebas, todo bien');
