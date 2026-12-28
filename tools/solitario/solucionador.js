// Solucionador de Klondike sobre el mismo motor del juego. Sirve para publicar solo repartos que tienen solución.
// Búsqueda en profundidad con memoria de posiciones ya vistas. El mazo se trata como una bolsa de cartas alcanzables: cada
// jugada desde el descarte lleva delante los «robar» que hacen falta, así la solución es una lista de jugadas reales.
const M = require('../../wwwroot/js/solitario-motor.js');

/** Las cartas del mazo que pueden llegar a estar arriba del descarte, con cuántos «robar» cuesta cada una. */
function alcanzables(s) {
  const res = [], vistas = new Set(), t = M.clonar(s), total = s.mazo.length + s.desc.length;
  if (!total) return res;
  const tope = 2 * (Math.ceil(total / s.roba) + 1);
  for (let k = 0; k <= tope; k++) {
    if (t.desc.length) {
      const c = t.desc[t.desc.length - 1];
      if (!vistas.has(c)) { vistas.add(c); res.push({ c, robos: k, t: M.clonar(t) }); }
    }
    M.mueve(t, { robar: true });
  }
  return res;
}

/** Subir esta carta a su base nunca estropea nada: ya no hace falta para apoyar cartas del otro color. */
function segura(s, c) {
  const v = M.valor(c);
  if (v <= 1) return true;
  const otro = M.roja(c) ? [0, 2] : [1, 3];
  return otro.every(p => s.bases[p].length >= v);
}

function clave(s) {
  const cols = s.col.map(k => k.o.length + ':' + k.v.join(',')).sort().join('|');
  const mazo = s.roba === 1 ? [...s.desc, ...s.mazo.slice().reverse()].sort((a, b) => a - b).join(',') : s.desc.join(',') + ';' + s.mazo.join(',');
  return cols + '/' + s.bases.map(b => b.length).join('') + '/' + mazo;
}

/** Jugadas candidatas, de mejor a peor. Cada una es una lista de jugadas del motor. */
function candidatas(s) {
  const res = [];
  const pon = (peso, ...jugadas) => res.push({ peso, jugadas });
  for (let i = 0; i < 7; i++) {
    const k = s.col[i], v = k.v;
    if (!v.length) continue;
    const c = v[v.length - 1], a = 'b' + M.palo(c);
    if (M.vale(s, { de: 't' + i, a })) {
      if (segura(s, c)) return [{ peso: 1000, jugadas: [{ de: 't' + i, a }] }];   // jugada forzada: no hay que ramificar
      pon(60 + k.o.length, { de: 't' + i, a });
    }
    for (let n = v.length; n >= 1; n--) {
      const entera = n === v.length;
      if (!entera && s.bases[M.palo(v[v.length - n - 1])].length !== M.valor(v[v.length - n - 1])) continue;
      if (entera && !k.o.length && M.valor(v[0]) === 12) continue;
      let hueco = false;
      for (let j = 0; j < 7; j++) {
        const m = { de: 't' + i, a: 't' + j, n };
        if (!M.vale(s, m)) continue;
        if (!s.col[j].v.length) { if (hueco) continue; hueco = true; }   // todos los huecos dan lo mismo
        pon(entera ? (k.o.length ? 80 + k.o.length : 50) : 30, m);
      }
    }
  }
  for (const { c, robos, t } of alcanzables(s)) {
    const antes = Array.from({ length: robos }, () => ({ robar: true })), a = 'b' + M.palo(c);
    if (M.vale(t, { de: 'd', a })) pon(segura(s, c) ? 90 : 55, ...antes, { de: 'd', a });
    let hueco = false;
    for (let j = 0; j < 7; j++) {
      const m = { de: 'd', a: 't' + j };
      if (!M.vale(t, m)) continue;
      if (!s.col[j].v.length) { if (hueco) continue; hueco = true; }
      pon(40, ...antes, m);
    }
  }
  for (let p = 0; p < 4; p++) {
    const b = s.bases[p];
    if (b.length < 3) continue;
    for (let j = 0; j < 7; j++) { const m = { de: 'b' + p, a: 't' + j }; if (M.vale(s, m)) pon(5, m); }
  }
  return res.sort((a, b) => b.peso - a.peso);
}

/** Devuelve la lista de jugadas que gana el reparto, o null si no la encuentra mirando como mucho «tope» posiciones. */
function resolver(semilla, roba = 1, tope = 40000) {
  const vistas = new Set();
  let nodos = 0;
  const inicio = M.crear(semilla, roba);
  const pila = [{ s: inicio, hijas: null, i: 0, jugadas: [] }];
  vistas.add(clave(inicio));
  while (pila.length) {
    const n = pila[pila.length - 1];
    if (M.ganada(n.s)) return pila.flatMap(x => x.jugadas);
    if (M.destapada(n.s)) { const fin = M.autocompletar(n.s); if (fin) return pila.flatMap(x => x.jugadas).concat(fin); }
    if (!n.hijas) n.hijas = candidatas(n.s);
    if (n.i >= n.hijas.length) { pila.pop(); continue; }
    const h = n.hijas[n.i++], t = M.clonar(n.s);
    for (const j of h.jugadas) if (!M.mueve(t, j)) throw new Error('jugada imposible en ' + semilla + ': ' + JSON.stringify(j));
    const k = clave(t);
    if (vistas.has(k)) continue;
    vistas.add(k);
    if (++nodos > tope) return null;
    pila.push({ s: t, hijas: null, i: 0, jugadas: h.jugadas });
  }
  return null;
}

module.exports = { resolver };
