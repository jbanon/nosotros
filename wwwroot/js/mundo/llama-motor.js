// «La llama de Briska» (Briska por el mundo · Perú): las reglas, sin dibujo ni DOM. Vale en el navegador (window.LlamaMotor)
// y en node (tools/mundo/llama-genera.js y llama-sim.js); Services/LlamaPeru.cs las repite para comprobar cada solución.
// Briska empuja piedras (de una en una) hasta las marcas del sol. De la casa: una llama que no se deja empujar; solo se
// aparta un paso si Briska le ladra en línea recta y sin nada por medio.
// Filas: '#' muro, ' ' fuera, '.' suelo, '*' marca, '$' piedra, '+' piedra en marca, '@' Briska, 'L' llama, 'l' llama en marca.
// Jugadas: U D L R (andar o empujar) y B (ladrar).
(function (raiz) {
  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const PUNTOS = { NIVEL: 300, ARTE: 200, PASO: 8 };

  function lee(filas) {
    const w = Math.max(...filas.map(f => f.length)), h = filas.length, muro = [], marcas = [], piedras = [];
    let briska = -1, llama = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = filas[y][x] || ' ', i = y * w + x;
      muro[i] = c === '#' || c === ' ';
      if (c === '*' || c === '+' || c === 'l') marcas.push(i);
      if (c === '$' || c === '+') piedras.push(i);
      if (c === '@') briska = i;
      if (c === 'L' || c === 'l') llama = i;
    }
    return { w, h, muro, marcas, piedras, briska, llama, filas };
  }
  function crear(filas) {
    const n = lee(filas);
    return { n, piedras: n.piedras.slice(), briska: n.briska, llama: n.llama, mira: 'D', hechas: '', empujes: 0, pila: [], ganado: false, ev: [] };
  }
  const vecina = (n, i, d) => i + DIRS[d][0] + DIRS[d][1] * n.w;
  const libre = (st, i) => !st.n.muro[i] && !st.piedras.includes(i) && st.llama !== i;
  /** ¿Oye la llama el ladrido? Devuelve la dirección en la que se apartaría, o null. */
  function alcance(st) {
    if (st.llama < 0) return null;
    for (const d of Object.keys(DIRS)) {
      let i = st.briska;
      for (;;) { i = vecina(st.n, i, d); if (i === st.llama) return d; if (!libre(st, i)) break; }
    }
    return null;
  }
  const resuelto = st => st.n.marcas.every(m => st.piedras.includes(m));

  /** Hace una jugada. Devuelve false si no se puede (y no cuenta). */
  function juega(st, j) {
    st.ev = [];
    if (st.ganado) return false;
    const antes = { piedras: st.piedras.slice(), briska: st.briska, llama: st.llama, mira: st.mira, empujes: st.empujes };
    if (j === 'B') {
      const d = alcance(st);
      if (!d) { st.ev.push({ k: 'sordo' }); return false; }
      const a = vecina(st.n, st.llama, d);
      if (!libre(st, a)) { st.ev.push({ k: 'terca' }); return false; }
      st.llama = a; st.mira = d; st.ev.push({ k: 'ladra', d });
    } else {
      if (!DIRS[j]) return false;
      st.mira = j;
      const a = vecina(st.n, st.briska, j), p = st.piedras.indexOf(a);
      if (p >= 0) {
        const b = vecina(st.n, a, j);
        if (!libre(st, b)) { st.ev.push({ k: 'atasco' }); return false; }
        st.piedras[p] = b; st.empujes++; st.ev.push({ k: st.n.marcas.includes(b) ? 'sol' : 'empuja', i: b });
      } else if (!libre(st, a)) { st.ev.push({ k: a === st.llama ? 'llama' : 'muro' }); return false; }
      else st.ev.push({ k: 'anda' });
      st.briska = a;
    }
    st.pila.push(antes); st.hechas += j;
    if (resuelto(st)) { st.ganado = true; st.ev.push({ k: 'ganado' }); }
    return true;
  }
  function deshaz(st) {
    const a = st.pila.pop(); if (!a) return false;
    Object.assign(st, a); st.hechas = st.hechas.slice(0, -1); st.ganado = false; st.ev = [];
    return true;
  }
  const puntos = (jugadas, par) => PUNTOS.NIVEL + Math.max(0, PUNTOS.ARTE - PUNTOS.PASO * Math.max(0, jugadas - par));
  const estrellas = (jugadas, par) => jugadas <= par ? 3 : jugadas <= Math.ceil(par * 1.35) ? 2 : 1;

  /** La solución más corta desde el estado dado (búsqueda en anchura). null si no tiene o pasa de `tope` posiciones. */
  function resuelve(st, tope = 2e6, sinLadrar = false) {
    const clave = s => s.briska + ',' + s.llama + ',' + s.piedras.slice().sort((a, b) => a - b).join('.');
    const ini = { n: st.n, piedras: st.piedras.slice(), briska: st.briska, llama: st.llama };
    if (resuelto(ini)) return '';
    const visto = new Set([clave(ini)]), cola = [[ini, '']];
    for (let k = 0; k < cola.length; k++) {
      const [s, camino] = cola[k];
      for (const j of sinLadrar ? 'UDLR' : 'UDLRB') {
        const t = { n: s.n, piedras: s.piedras.slice(), briska: s.briska, llama: s.llama, pila: [], hechas: '', empujes: 0, ganado: false };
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

  const api = { DIRS, PUNTOS, lee, crear, juega, deshaz, alcance, resuelto, resuelve, puntos, estrellas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.LlamaMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
