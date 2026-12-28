// «Las trampas de la pirámide» (Briska por el mundo · Egipto): las reglas, sin dibujo ni DOM. Vale igual en el navegador
// (window.PiramideMotor) y en node (tools/mundo/piramide-sim.js). El tablero sale de la semilla y el nivel (igual para todos,
// para el duelo), viene con un primer claro ya abierto y SIEMPRE se puede resolver razonando, sin adivinar.
(function (raiz) {
  const NIVELES = {
    1: { nombre: 'La antecámara', cols: 8, filas: 10, trampas: 10 },
    2: { nombre: 'La gran galería', cols: 9, filas: 13, trampas: 20 },
    3: { nombre: 'La cámara del tesoro', cols: 10, filas: 16, trampas: 32 },
  };

  function mulberry(a) {
    return () => {
      let t = (a += 0x6D2B79F5) | 0;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const vecinas = (st, i) => {
    const c = i % st.cols, r = Math.floor(i / st.cols), v = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const x = c + dc, y = r + dr;
      if ((dr || dc) && x >= 0 && y >= 0 && x < st.cols && y < st.filas) v.push(y * st.cols + x);
    }
    return v;
  };

  /** Abre una casilla y, si no tiene trampas al lado, todo lo que la rodea. Devuelve las abiertas. */
  function destapa(st, i) {
    const nuevas = [], cola = [i];
    while (cola.length) {
      const j = cola.pop();
      if (st.abierta[j] || st.marca[j] || st.trampa[j]) continue;
      st.abierta[j] = 1; nuevas.push(j);
      if (!st.num[j]) cola.push(...vecinas(st, j));
    }
    return nuevas;
  }

  /**
   * Lo que se puede deducir con lo que se ve: {libres, trampas} (casillas seguras y casillas con trampa). Tres reglas, las que
   * usa una persona: un número ya cumplido (o que solo cabe de una manera), un grupo metido dentro de otro (se restan) y, al
   * final, las trampas que quedan en total. No mira dónde están las trampas.
   */
  function deduce(st) {
    const libres = new Set(), trampas = new Set(), sabida = st.sabida || new Uint8Array(st.n);
    const grupos = [];
    for (let i = 0; i < st.n; i++) {
      if (!st.abierta[i] || !st.num[i]) continue;
      let q = st.num[i]; const d = [];
      for (const j of vecinas(st, i)) { if (sabida[j]) q--; else if (!st.abierta[j]) d.push(j); }
      if (d.length) grupos.push({ d, q });
    }
    const apunta = g => { if (g.q === 0) g.d.forEach(j => libres.add(j)); else if (g.q === g.d.length) g.d.forEach(j => trampas.add(j)); };
    grupos.forEach(apunta);
    if (!libres.size && !trampas.size) {
      for (const a of grupos) for (const b of grupos) {
        if (a === b || a.d.length >= b.d.length || !a.d.every(j => b.d.includes(j))) continue;
        apunta({ d: b.d.filter(j => !a.d.includes(j)), q: b.q - a.q });
      }
    }
    if (!libres.size && !trampas.size) {
      const quedan = st.total - sabida.reduce((s, x) => s + x, 0), tapadas = [];
      for (let i = 0; i < st.n; i++) if (!st.abierta[i] && !sabida[i]) tapadas.push(i);
      if (quedan === 0) tapadas.forEach(j => libres.add(j)); else if (quedan === tapadas.length) tapadas.forEach(j => trampas.add(j));
    }
    return { libres: [...libres], trampas: [...trampas] };
  }

  /** ¿Se resuelve entero sin adivinar, partiendo de lo abierto? (juega sobre una copia) */
  function resoluble(st) {
    const s = { ...st, abierta: st.abierta.slice(), marca: new Uint8Array(st.n), sabida: new Uint8Array(st.n) };
    let abiertas = s.abierta.reduce((a, x) => a + x, 0);
    while (abiertas < s.n - s.total) {
      const d = deduce(s);
      if (!d.libres.length && !d.trampas.length) return false;
      d.trampas.forEach(j => s.sabida[j] = 1);
      for (const j of d.libres) abiertas += destapa(s, j).length;
    }
    return true;
  }

  function crear(semilla, nivel = 1) {
    const L = NIVELES[nivel] || (nivel = 1, NIVELES[1]), n = L.cols * L.filas;
    const rnd = mulberry((Math.imul(semilla | 0, 31) + nivel) | 0);
    for (let intento = 0; ; intento++) {
      const st = { semilla: semilla | 0, nivel, cols: L.cols, filas: L.filas, n, total: L.trampas, trampa: new Uint8Array(n), num: new Uint8Array(n), abierta: new Uint8Array(n), marca: new Uint8Array(n), estado: 'jugando', golpe: -1, tropiezos: 0 };
      // el claro de salida: una casilla y sus vecinas, sin trampas
      const c0 = 1 + Math.floor(rnd() * (L.cols - 2)), r0 = L.filas - 2 - Math.floor(rnd() * 2);
      st.salida = r0 * L.cols + c0;
      const prohibidas = new Set([st.salida, ...vecinas(st, st.salida)]);
      const libres = []; for (let i = 0; i < n; i++) if (!prohibidas.has(i)) libres.push(i);
      for (let k = 0; k < L.trampas; k++) { const j = k + Math.floor(rnd() * (libres.length - k)); [libres[k], libres[j]] = [libres[j], libres[k]]; st.trampa[libres[k]] = 1; }
      for (let i = 0; i < n; i++) st.num[i] = vecinas(st, i).reduce((s, j) => s + st.trampa[j], 0);
      destapa(st, st.salida);
      if (resoluble(st) || intento > 3000) return st;
    }
  }

  const ganada = st => { let a = 0; for (let i = 0; i < st.n; i++) a += st.abierta[i]; return a === st.n - st.total; };
  const marcas = st => st.marca.reduce((a, x) => a + x, 0);

  /** Abre la casilla i. Si era un número ya abierto con sus banderines puestos, abre las vecinas que queden. */
  function abre(st, i) {
    const r = { abiertas: [], trampa: -1 };
    if (st.estado !== 'jugando' || st.marca[i]) return r;
    let cuales = [i];
    if (st.abierta[i]) {
      const v = vecinas(st, i);
      if (!st.num[i] || v.filter(j => st.marca[j]).length !== st.num[i]) return r;
      cuales = v.filter(j => !st.abierta[j] && !st.marca[j]);
    }
    for (const j of cuales) {
      if (st.trampa[j]) { r.trampa = j; st.golpe = j; st.estado = 'caida'; return r; }
      r.abiertas.push(...destapa(st, j));
    }
    if (ganada(st)) st.estado = 'ganada';
    return r;
  }
  /** Pone o quita el banderín. */
  function marca(st, i) {
    if (st.estado !== 'jugando' || st.abierta[i]) return false;
    st.marca[i] ^= 1; return true;
  }
  /** Tras caer en una trampa: se sale, se deja marcada y se sigue (la partida ya no cuenta para el récord). */
  function levanta(st) {
    if (st.estado !== 'caida') return;
    st.marca[st.golpe] = 1; st.golpe = -1; st.tropiezos++; st.estado = 'jugando';
  }
  /** Una ayuda: primero un banderín mal puesto; si no, una casilla que se puede abrir (o marcar) razonando. */
  function pista(st) {
    for (let i = 0; i < st.n; i++) if (st.marca[i] && !st.trampa[i]) return { quita: i };
    // los banderines buenos cuentan como sabidos; lo deducido que ya tiene banderín no es noticia
    const s = { ...st, sabida: st.marca };
    for (let vuelta = 0; vuelta < st.n; vuelta++) {
      const d = deduce(s);
      const libre = d.libres.find(j => !st.marca[j]);
      if (libre !== undefined) return { abre: libre };
      const t = d.trampas.find(j => !st.marca[j]);
      return t !== undefined ? { marca: t } : null;
    }
    return null;
  }

  const api = { NIVELES, vecinas, crear, abre, marca, levanta, pista, deduce, resoluble, ganada, marcas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.PiramideMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
