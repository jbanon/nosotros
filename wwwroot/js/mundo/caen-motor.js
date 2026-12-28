// «La leñera de Briska» (Briska por el mundo · Rusia): las reglas, sin dibujo ni DOM. Vale igual en el navegador
// (window.CaenMotor) y en node (tools/mundo/caen-sim.js). Cae leña de varios tamaños, las filas enteras van a la estufa y
// la estufa se enfría: si se apaga, entra nieve por abajo. De vez en cuando cae una piña, que quema su fila aunque no esté
// entera. Las reglas, las piezas y la puntuación son de la casa. Misma semilla, misma leña (para el duelo).
(function (raiz) {
  const AJ = { COLS: 8, FILAS: 14, DT: 1 / 60, ASIENTA: .55, REINICIOS: 12, FILAS_NIVEL: 8, BORRADO: .3, PUNTOS: 100, JUNTAS: 50, FUEGO_MAX: 5,
    CALOR_FILA: .4, CADA_PINA: 14 };
  // Cada pieza, en su cuadro: casillas [x, y] de la primera postura; las demás salen girando el cuadro.
  const FORMAS = [
    { n: 2, c: [[0, 0], [1, 0]] },                                   // 0 · ramita
    { n: 3, c: [[0, 1], [1, 1], [2, 1]] },                           // 1 · tarugo recto
    { n: 2, c: [[0, 0], [0, 1], [1, 1]] },                           // 2 · tarugo en codo
    { n: 2, c: [[0, 0], [0, 1], [1, 1]] },                           // 3 · otro codo (la madera tiene muchos)
    { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] },                   // 4 · tronco largo
    { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },                   // 5 · cayado
    { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] },                   // 6 · cayado del revés
    { n: 3, c: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },           // 7 · horqueta
    { n: 1, c: [[0, 0]] },                                           // 8 · piña
  ];
  const PINA = 8, NIEVE = FORMAS.length;   // en el tablero cada casilla guarda pieza + 1
  const GIROS = FORMAS.map(f => { const g = [f.c]; for (let i = 1; i < 4; i++) g.push(g[i - 1].map(([x, y]) => [f.n - 1 - y, x])); return g; });

  function azar(st, clave) {
    let t = (st[clave] += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** La leña viene en brazadas: una de cada, barajadas, y la piña cada tantas piezas. */
  function saca(st) {
    if (++st.sacadas % AJ.CADA_PINA === 0) return PINA;
    if (!st.brazada.length) { const b = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(azar(st, 'rng') * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } st.brazada = b; }
    return st.brazada.pop();
  }
  const casillas = p => GIROS[p.k][p.g].map(([x, y]) => [p.x + x, p.y + y]);
  const cabe = (st, p) => casillas(p).every(([x, y]) => x >= 0 && x < AJ.COLS && y < AJ.FILAS && (y < 0 || !st.tablero[y * AJ.COLS + x]));
  /** Segundos que tarda en bajar una fila sola. */
  const caida = nivel => Math.max(.12, .9 * Math.pow(.86, nivel - 1));
  /** Segundos que aguanta la estufa llena sin leña. */
  const aguante = nivel => Math.max(17, 30 - (nivel - 1) * 2.5);

  function entra(st) {
    const k = st.siguiente; st.siguiente = saca(st);
    const f = FORMAS[k], xs = f.c.map(c => c[0]), ys = f.c.map(c => c[1]);
    st.pieza = { k, g: 0, x: Math.floor((AJ.COLS - (Math.max(...xs) - Math.min(...xs) + 1)) / 2) - Math.min(...xs), y: -Math.min(...ys) };
    st.cae = 0; st.quieta = 0; st.reinicios = 0;
    st.piezas++;
    if (!cabe(st, st.pieza)) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); }
  }
  function crear(op = {}) {
    const st = { semilla: (op.semilla ?? 1) | 0, t: 0, tablero: new Uint8Array(AJ.COLS * AJ.FILAS), brazada: [], sacadas: 0, puntos: 0, lineas: 0, nivel: 1, piezas: 0, fuego: 0, calor: 1, estado: 'jugando', borrando: null, nevada: 0, ev: [] };
    st.rng = st.semilla; st.rngNieve = st.semilla ^ 0x5f5f5f;
    st.siguiente = saca(st); entra(st);
    return st;
  }

  function reinicia(st) { if (st.quieta > 0 && st.reinicios < AJ.REINICIOS) { st.quieta = 0; st.reinicios++; } }
  function prueba(st, cambio) {
    const p = { ...st.pieza, ...cambio };
    if (!cabe(st, p)) return false;
    st.pieza = p; return true;
  }
  /** `a`: 'izq', 'der', 'gira', 'baja' (una fila, a mano) o 'suelta' (hasta el fondo). Devuelve si se ha movido. */
  function manda(st, a) {
    if (st.estado !== 'jugando' || st.borrando) return false;
    const p = st.pieza;
    if (a === 'izq' || a === 'der') { if (!prueba(st, { x: p.x + (a === 'izq' ? -1 : 1) })) return false; reinicia(st); st.ev.push({ k: 'mueve' }); return true; }
    if (a === 'gira') {
      const g = (p.g + 1) % 4;
      // si no cabe tal cual, se prueba apartándola de la pared o subiéndola
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]]) if (prueba(st, { g, x: p.x + dx, y: p.y + dy })) { reinicia(st); st.ev.push({ k: 'gira' }); return true; }
      return false;
    }
    if (a === 'baja') { if (!prueba(st, { y: p.y + 1 })) return false; st.cae = 0; return true; }
    if (a === 'suelta') { while (prueba(st, { y: st.pieza.y + 1 })); st.ev.push({ k: 'golpe' }); asienta(st); return true; }
    return false;
  }
  /** Dónde caería la pieza. */
  function fondo(st) { const p = { ...st.pieza }; while (cabe(st, { ...p, y: p.y + 1 })) p.y++; return p; }

  function asienta(st) {
    let fuera = true;
    const k = st.pieza.k, suyas = casillas(st.pieza);
    for (const [x, y] of suyas) if (y >= 0) { st.tablero[y * AJ.COLS + x] = k + 1; fuera = false; }
    st.pieza = null;
    if (fuera) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); return; }
    const llenas = [];
    for (let y = 0; y < AJ.FILAS; y++) if ((k === PINA && y === suyas[0][1]) || st.tablero.subarray(y * AJ.COLS, (y + 1) * AJ.COLS).every(v => v)) llenas.push(y);
    if (llenas.length) { st.borrando = { filas: llenas, t: AJ.BORRADO }; st.ev.push({ k: 'lineas', filas: llenas, pina: k === PINA }); }
    else { st.fuego = 0; sigue(st); }
  }
  function quita(st) {
    const { filas } = st.borrando; st.borrando = null;
    for (const y of filas) { st.tablero.copyWithin(AJ.COLS, 0, y * AJ.COLS); st.tablero.fill(0, 0, AJ.COLS); }
    // el fuego: cada pieza seguida que quema algo vale más
    st.fuego = Math.min(AJ.FUEGO_MAX, st.fuego + 1);
    st.puntos += AJ.PUNTOS * filas.length * st.fuego + AJ.JUNTAS * (filas.length - 1);
    st.lineas += filas.length; st.calor = Math.min(1, st.calor + AJ.CALOR_FILA * filas.length);
    const n = 1 + Math.floor(st.lineas / AJ.FILAS_NIVEL);
    if (n > st.nivel) { st.nivel = n; st.ev.push({ k: 'nivel', n }); }
    sigue(st);
  }
  /** Entre pieza y pieza entra la nieve pendiente (la estufa apagada, o la que mande el rival): filas por abajo con un hueco. */
  function sigue(st) {
    while (st.nevada > 0) {
      st.nevada--;
      if (st.tablero.subarray(0, AJ.COLS).some(v => v)) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); return; }
      st.tablero.copyWithin(0, AJ.COLS);
      const hueco = Math.floor(azar(st, 'rngNieve') * AJ.COLS), base = (AJ.FILAS - 1) * AJ.COLS;
      for (let x = 0; x < AJ.COLS; x++) st.tablero[base + x] = x === hueco ? 0 : NIEVE + 1;
      st.ev.push({ k: 'nieve' });
    }
    entra(st);
  }

  /** Un tic de 1/60 s. Los sucesos quedan en st.ev (los de `manda` entre tic y tic se conservan hasta que se lean). */
  function paso(st) {
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT; st.t += dt;
    if (st.borrando) { if ((st.borrando.t -= dt) <= 0) quita(st); return st; }
    if ((st.calor -= dt / aguante(st.nivel)) <= 0) { st.calor = .6; ensucia(st, 1); st.ev.push({ k: 'apagada' }); }
    if (cabe(st, { ...st.pieza, y: st.pieza.y + 1 })) {
      st.quieta = 0; st.cae += dt;
      const lo = caida(st.nivel);
      while (st.cae >= lo && prueba(st, { y: st.pieza.y + 1 })) st.cae -= lo;
    } else if ((st.quieta += dt) >= AJ.ASIENTA) { st.ev.push({ k: 'asienta' }); asienta(st); }
    return st;
  }
  /** Nieve desde fuera (el duelo). */
  function ensucia(st, n) { if (st.estado === 'jugando') st.nevada = Math.min(5, st.nevada + n); }

  const api = { AJ, FORMAS, GIROS, PINA, NIEVE, crear, paso, manda, fondo, casillas, cabe, caida, aguante, ensucia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CaenMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
