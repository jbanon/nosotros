// Lo que comparten los generadores de niveles: recorrer todas las posiciones de un nivel y medir lo difícil que es.
// `sigue(estado)` devuelve [{j, s, gana}] (las jugadas legales) y `clave(estado)` identifica la posición.
function analiza(inicio, sigue, clave, tope = 3e5) {
  const num = new Map([[clave(inicio), 0]]), estados = [inicio], hijos = [], de = [-1], jug = [''];
  const gana = [];
  for (let k = 0; k < estados.length; k++) {
    hijos[k] = [];
    if (gana[k]) continue;
    for (const { j, s, gana: g } of sigue(estados[k])) {
      const c = clave(s); let n = num.get(c);
      if (n === undefined) { n = estados.length; if (n >= tope) return null; num.set(c, n); estados.push(s); de[n] = k; jug[n] = j; gana[n] = g; }
      hijos[k].push(n);
    }
    estados[k] = null;
  }
  const padres = estados.map(() => []);
  hijos.forEach((h, k) => h.forEach(n => padres[n].push(k)));
  const vivo = [], cola = [];
  estados.forEach((_, k) => { if (gana[k]) { vivo[k] = true; cola.push(k); } });
  if (!cola.length) return null;
  for (let q = 0; q < cola.length; q++) for (const p of padres[cola[q]]) if (!vivo[p]) { vivo[p] = true; cola.push(p); }
  // el primer ganador que se encontró es el más cercano: su camino es la solución más corta
  let fin = gana.findIndex(Boolean), sol = '', callejones = 0;
  for (let k = fin; k > 0; k = de[k]) { sol = jug[k] + sol; callejones += hijos[de[k]].filter(n => !vivo[n]).length; }
  const total = estados.length;
  return { sol, total, callejones, nota: Math.round((sol.length + 2 * callejones + 3 * Math.log2(total)) * 10) / 10 };
}
module.exports = { analiza };
