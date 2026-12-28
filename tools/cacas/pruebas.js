// Pruebas de las reglas de «Cacas al cubo»: node tools/cacas/pruebas.js
const M = require('../../wwwroot/js/cacas.js'), A = require('assert'); let n = 0;
const va = (t, f) => { f(); n++; console.log('✓', t); }, nuevo = (r, par = 0) => { const e = M.nuevo(1); e.sig = 1e9; e.t = par; Object.assign(e.r, r); return e; };
const fijo = (e, c) => { e.asc = [c.slice(), c.slice()]; return e; }, PAR = [0, 2, 4], IMPAR = [1, 3, 5], sitio = e => [e.r.x, M.alturaR(e)];
va('una caca por tirón: 1 punto arriba y 2 al camión; sin palanca, nada', () => {
  const e = nuevo({ x: 0, h: 2 }); e.tolva[0][0] = 2; A.equal(M.soltar(e), 'suelta'); A.equal(e.puntos, 1); M.tic(e); A.deepEqual(e.tolva, [[1, 0], [1, 0]]);
  e.r.h = 3; M.soltar(e); A.equal(e.puntos, 3); M.tic(e); A.equal(e.cubos[0], 1); A.equal(M.soltar(e), 'vacio'); e.r.x = 1; A.equal(M.soltar(e), 'bloq');
});
va('la cuarta desborda, arriba y abajo', () => {
  let e = nuevo({}, 0); e.tolva[0][1] = 3; e.rampa[1] = [3]; M.tic(e); A.equal(e.vidas, 2); A.equal(e.tolva[0][1], 0); A.equal(e.fallo.tipo, 'desborda');
  e = nuevo({ x: 5, h: 2 }); e.tolva = [[0, 1], [0, 3]]; M.soltar(e); M.tic(e); A.equal(e.vidas, 2); A.equal(e.fallo.f, 1);
});
va('el izquierdo baja y el derecho sube, siempre a la par', () => { const e = nuevo({}); for (let i = 0; i < 24; i++) { const a = e.asc.map(l => l.slice()); M.tic(e); if (e.t % 2) A.deepEqual(a, e.asc); for (let h = 0; h < 5; h++) A.equal(M.cabinaEn(e, 0, h) >= 0, M.cabinaEn(e, 1, h) >= 0); } A.equal(M.altura(0, 1), 1); A.equal(M.altura(1, 1), 3); });
va('se cruza de lado a lado por los dos ascensores pegados', () => { const e = fijo(nuevo({ x: 0, h: 2 }), PAR); for (let i = 0; i < 5; i++) M.mover(e, 'der'); A.deepEqual(sitio(e), [5, 2]); A.equal(e.vidas, 3); A.equal(M.mover(e, 'der'), 'bloq'); });
va('hueco sin cabina: caída', () => { const e = fijo(nuevo({ x: 1, h: 2 }), IMPAR); A.equal(M.mover(e, 'der'), 'cae'); A.equal(e.vidas, 2); A.equal(e.fallo.tipo, 'hueco'); A.deepEqual(sitio(e), [1, 3]); });
va('manga ancha: vale la cabina que acaba de irse', () => { const e = fijo(nuevo({ x: 1, h: 2 }), IMPAR); A.equal(M.mover(e, 'der', true), 'entra'); A.deepEqual(sitio(e), [2, 3]); A.equal(e.vidas, 3); });
const viaja = (e, tics) => { for (let i = 0; i < tics && e.vidas === 3; i++) M.tic(e); return e; };
va('apeaderos de abajo: se baja, se espera y se vuelve por el que sube', () => {
  const e = fijo(nuevo({ x: 1, h: 3 }), IMPAR); M.mover(e, 'der'); viaja(e, 2); A.deepEqual(sitio(e), [2, 4]); A.equal(M.mover(e, 'izq'), 'sale'); A.deepEqual(sitio(e), [1, 4]); A.equal(M.mover(e, 'izq'), 'bloq'); viaja(e, 12); A.equal(e.vidas, 3);
  M.mover(e, 'der'); M.mover(e, 'der'); A.deepEqual(sitio(e), [3, 4]); A.equal(M.mover(e, 'der'), 'sale'); A.deepEqual(sitio(e), [4, 4]); M.mover(e, 'izq'); viaja(e, 2); A.equal(M.mover(e, 'der'), 'sale'); A.deepEqual(sitio(e), [4, 3]);
});
va('la palanca de los apeaderos de abajo abre la tolva de abajo de su lado, a 2 puntos', () => {
  for (const [x, k] of [[1, 0], [4, 1]]) { const e = nuevo({ x, h: 4 }); e.tolva = [[2, 2], [1, 1]]; A.equal(M.soltar(e), 'suelta'); A.equal(e.puntos, 2); A.equal(e.tolva[1][k], 0); A.equal(e.tolva[1][1 - k], 1); A.deepEqual(e.tolva[0], [2, 2]); M.tic(e); A.equal(e.cubos[k], 1); A.equal(M.soltar(e), 'vacio'); }
  for (const [x, h] of [[1, 2], [1, 3], [4, 2], [4, 3], [4, 1]]) A.equal(M.soltar(nuevo({ x, h })), 'bloq');
});
va('apeadero de arriba, a la derecha; a la izquierda no hay', () => { const e = fijo(nuevo({ x: 4, h: 2 }), PAR); M.mover(e, 'izq'); viaja(e, 2); A.deepEqual(sitio(e), [3, 1]); A.equal(M.mover(e, 'der'), 'sale'); M.mover(e, 'izq'); M.mover(e, 'izq'); A.deepEqual(sitio(e), [2, 1]); A.equal(M.mover(e, 'izq'), 'bloq'); });
va('hasta el fondo, calambre; hasta el techo, aplastada', () => {
  let e = fijo(nuevo({ x: 1, h: 3 }), IMPAR); M.mover(e, 'der'); viaja(e, 3); A.equal(e.vidas, 3); viaja(e, 1); A.equal(e.fallo.tipo, 'calambre');
  e = fijo(nuevo({ x: 4, h: 3 }), IMPAR); M.mover(e, 'izq'); viaja(e, 5); A.equal(e.vidas, 3); viaja(e, 1); A.equal(e.fallo.tipo, 'techo');
});
va('tres fallos, fin', () => { const e = nuevo({}); for (let i = 0; i < 3; i++) { fijo(e, PAR); M.mover(e, 'der'); } A.ok(e.fin); });
va('a los 300: borra fallos o, si no hay, dobles hasta fallar', () => {
  let e = nuevo({ x: 0, h: 3 }); e.puntos = 299; e.vidas = 1; e.tolva[1][0] = 3; M.soltar(e); A.equal(e.vidas, 3); A.equal(e.doble, false);
  e = nuevo({ x: 0, h: 3 }); e.puntos = 299; e.tolva[1][0] = 3; M.soltar(e); A.ok(e.doble); M.soltar(e); A.equal(e.puntos, 305); e.r.x = 1; fijo(e, PAR); M.mover(e, 'der'); A.equal(e.doble, false);
});
va('la velocidad sube y afloja tras un fallo; el B sale más rápido', () => { const e = nuevo({}), t = p => { e.puntos = p; return M.msTic(e); }; A.ok(t(0) > t(60) && t(60) > t(160) && t(160) > t(460)); const a = t(60); e.respiro = 26; A.ok(t(60) > a); A.ok(M.msTic(M.nuevo(1, 'B')) < M.msTic(M.nuevo(1, 'A'))); });
console.log(n + ' pruebas bien');
