// «Briska sobre hielo» (Briska por el mundo · Antártida): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.HieloMotor) y en node (tools/mundo/hielo-genera.js y hielo-sim.js); Services/HieloAntartida.cs las repite para
// comprobar cada solución. Briska patina en línea recta hasta chocar; la nieve la frena. Hay que comerse todos los peces
// (basta pasar por encima) y entonces la base se abre y la recoge. Un pingüino chocado sale patinando y ella se queda.
// Filas: '#' roca, '.' hielo, 'o' nieve, 'f' pez, 'I' la base, '@' Briska, 'P' pingüino. Jugadas: U D L R.
(function (raiz) {
  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const PUNTOS = { NIVEL: 300, ARTE: 200, PASO: 20 };

  function lee(filas) {
    const w = filas[0].length, h = filas.length, roca = [], nieve = [], peces = [], pinguinos = [];
    let briska = -1, iglu = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = filas[y][x], i = y * w + x;
      roca[i] = c === '#'; nieve[i] = c === 'o';
      if (c === 'f') peces.push(i);
      if (c === 'P') pinguinos.push(i);
      if (c === 'I') iglu = i;
      if (c === '@') briska = i;
    }
    return { w, h, roca, nieve, peces, pinguinos, briska, iglu, filas };
  }
  function crear(filas) {
    const n = lee(filas);
    return { n, briska: n.briska, pinguinos: n.pinguinos.slice(), comidos: [], mira: 'D', hechas: '', pila: [], ganado: false, ev: [] };
  }
  const libre = (st, i) => !st.n.roca[i] && !st.pinguinos.includes(i) && st.briska !== i;

  /** Hace una jugada. Devuelve false si no se mueve nada (y no cuenta). Los bordes son roca: no hace falta mirar límites. */
  function juega(st, j) {
    st.ev = [];
    if (st.ganado || !DIRS[j]) return false;
    const paso = DIRS[j][0] + DIRS[j][1] * st.n.w, antes = { briska: st.briska, pinguinos: st.pinguinos.slice(), comidos: st.comidos.slice(), mira: st.mira };
    st.mira = j;
    const p = st.pinguinos.indexOf(st.briska + paso);
    if (p >= 0) {
      let i = st.pinguinos[p]; const de = i;
      while (libre(st, i + paso)) { i += paso; st.pinguinos[p] = i; if (st.n.nieve[i]) break; }
      if (i === de) { st.ev.push({ k: 'tope' }); return false; }
      st.ev.push({ k: 'pingu', de, a: i });
    } else {
      let i = st.briska; const de = i;
      while (libre(st, i + paso)) {
        i += paso; st.briska = i;
        if (st.n.peces.includes(i) && !st.comidos.includes(i)) { st.comidos.push(i); st.ev.push({ k: 'pez', i }); }
        if (i === st.n.iglu && st.comidos.length === st.n.peces.length) { st.ganado = true; break; }
        if (st.n.nieve[i]) break;
      }
      if (i === de) { st.ev.push({ k: 'tope' }); return false; }
      st.ev.unshift({ k: 'patina', de, a: i });
      if (st.ganado) st.ev.push({ k: 'ganado' });
    }
    st.pila.push(antes); st.hechas += j;
    return true;
  }
  function deshaz(st) {
    const a = st.pila.pop(); if (!a) return false;
    Object.assign(st, a); st.hechas = st.hechas.slice(0, -1); st.ganado = false; st.ev = [];
    return true;
  }
  const puntos = (jugadas, par) => PUNTOS.NIVEL + Math.max(0, PUNTOS.ARTE - PUNTOS.PASO * Math.max(0, jugadas - par));
  const estrellas = (jugadas, par) => jugadas <= par ? 3 : jugadas <= Math.ceil(par * 1.35) ? 2 : 1;

  /** La solución más corta desde el estado dado (anchura). null si no tiene o pasa de `tope` posiciones. */
  function resuelve(st, tope = 4e5) {
    const clave = s => s.briska + ',' + s.pinguinos.slice().sort((a, b) => a - b).join('.') + ',' + s.comidos.slice().sort((a, b) => a - b).join('.');
    if (st.ganado) return '';
    const ini = { n: st.n, briska: st.briska, pinguinos: st.pinguinos.slice(), comidos: st.comidos.slice() };
    const visto = new Set([clave(ini)]), cola = [[ini, '']];
    for (let k = 0; k < cola.length; k++) {
      const [s, camino] = cola[k];
      for (const j of 'UDLR') {
        const t = { n: s.n, briska: s.briska, pinguinos: s.pinguinos.slice(), comidos: s.comidos.slice(), pila: [], hechas: '', ganado: false };
        if (!juega(t, j)) continue;
        if (t.ganado) return camino + j;
        const c = clave(t); if (visto.has(c)) continue;
        visto.add(c); if (visto.size > tope) return null;
        cola.push([t, camino + j]);
      }
      cola[k] = null;
    }
    return null;
  }

  const api = { DIRS, PUNTOS, lee, crear, juega, deshaz, resuelve, puntos, estrellas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.HieloMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
