// Pruebas de las reglas de «Cacas al cubo»: node tools/cacas/pruebas.js
const M = require('../../wwwroot/js/cacas.js'), A = require('assert'); let n = 0;
const va = (t, f) => { f(); n++; console.log('✓', t); }, nuevo = r => { const e = M.nuevo(1); e.sig = 1e9; Object.assign(e.r, r); return e; };
va('una caca por tirón: 1 punto arriba y 2 al cubo', () => {
  const e = nuevo({ x: 0, f: 0 }); e.tolva[0][0] = 2; A.equal(M.soltar(e), 'suelta'); A.equal(e.puntos, 1); M.tic(e); A.deepEqual(e.tolva, [[1, 0], [1, 0]]);
  e.r.f = 1; M.soltar(e); A.equal(e.puntos, 3); M.tic(e); A.equal(e.cubos[0], 1); A.equal(M.soltar(e), 'vacio');
});
va('la cuarta desborda, arriba y abajo', () => {
  let e = nuevo(); e.tolva[0][1] = 3; e.cinta[1] = [3]; M.tic(e); A.equal(e.vidas, 2); A.equal(e.tolva[0][1], 0); A.equal(e.fallo.tipo, 'desborda');
  e = nuevo({ x: 4, f: 0 }); e.tolva = [[0, 1], [0, 3]]; M.soltar(e); M.tic(e); A.equal(e.vidas, 2); A.equal(e.fallo.f, 1);
});
va('hueco sin cabina: caída y de vuelta al rellano', () => { const e = nuevo({ x: 2, f: 1 }); e.asc[0] = [0, 2, 4]; A.equal(M.mover(e, 'izq'), 'cae'); A.equal(e.vidas, 2); A.deepEqual([e.r.x, e.r.f], [2, 1]); });
va('manga ancha: vale la cabina que acaba de irse', () => { const e = nuevo({ x: 2, f: 1 }); e.asc[0] = [0, 2, 4]; A.equal(M.mover(e, 'izq', true), 'entra'); A.equal(M.alturaR(e), 2); A.equal(e.vidas, 3); });
for (const [l, x, f] of [[0, 1, 1], [1, 3, 0]]) va(l ? 'bajando sin salir: aplastada abajo' : 'subiendo sin salir: aplastada arriba', () => {
  const e = nuevo({ x: 2, f }); e.asc[l] = [1, 3, 5]; A.equal(M.mover(e, l ? 'der' : 'izq'), 'entra'); A.equal(e.r.x, x); let t = 0; while (e.vidas === 3 && t++ < 20) M.tic(e); A.equal(e.fallo.tipo, 'aplasta'); A.ok(t >= 6, 'da tiempo');
});
va('entre plantas no se baja; al pasarse, por los pelos', () => { const e = nuevo({ x: 1, f: 1 }); e.asc[0] = [2, 0, 4]; e.r.cab = 0; A.equal(M.mover(e, 'der'), 'bloq'); e.asc[0] = [4, 2, 0]; A.equal(M.mover(e, 'izq'), 'pelos'); A.deepEqual([e.r.x, e.r.f], [0, 0]); });
va('tres fallos, fin', () => { const e = nuevo(); for (let i = 0; i < 3; i++) { e.asc[0] = [0, 2, 4]; M.mover(e, 'izq'); } A.ok(e.fin); });
va('a los 300: borra fallos, o puntos dobles si no hay', () => {
  let e = nuevo({ x: 0, f: 1 }); e.puntos = 299; e.vidas = 1; e.tolva[1][0] = 3; M.soltar(e); A.equal(e.vidas, 3); A.equal(e.doble, 0);
  e = nuevo({ x: 0, f: 1 }); e.puntos = 299; e.tolva[1][0] = 3; M.soltar(e); A.ok(e.doble > 0); M.soltar(e); A.equal(e.puntos, 305);
});
va('la velocidad sube y afloja tras un fallo; el B sale más rápido', () => { const e = nuevo(), t = p => { e.puntos = p; return M.msTic(e); }; A.ok(t(0) > t(60) && t(60) > t(160) && t(160) > t(460)); const a = t(60); e.respiro = 26; A.ok(t(60) > a); A.ok(M.msTic(M.nuevo(1, 'B')) < M.msTic(M.nuevo(1, 'A'))); });
console.log(n + ' pruebas bien');
