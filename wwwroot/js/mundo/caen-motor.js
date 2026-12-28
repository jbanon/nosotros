// «Bloques que caen» (Briska por el mundo · Rusia, donde nació el juego de las piezas): las reglas, sin dibujo ni DOM. Vale
// igual en el navegador (window.CaenMotor) y en node (tools/mundo/caen-sim.js). Las piezas salen de la semilla, en bolsas de
// siete (cada siete, una de cada): misma semilla, mismas piezas (para el duelo).
(function (raiz) {
  const AJ = { COLS: 10, FILAS: 18, DT: 1 / 60, ASIENTA: .5, REINICIOS: 15, LINEAS_NIVEL: 10, PUNTOS: [0, 100, 300, 500, 800], BORRADO: .28 };
  // Cada pieza, en su cuadro: casillas [x, y] de la primera postura; las demás salen girando el cuadro.
  const FORMAS = [
    { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] },   // 0 · palo
    { n: 2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },   // 1 · cuadro
    { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] },   // 2 · te
    { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] },   // 3 · ese
    { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] },   // 4 · zeta
    { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },   // 5 · jota
    { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] },   // 6 · ele
  ];
  const GIROS = FORMAS.map(f => { const g = [f.c]; for (let i = 1; i < 4; i++) g.push(g[i - 1].map(([x, y]) => [f.n - 1 - y, x])); return g; });

  function azar(st, clave) {
    let t = (st[clave] += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function saca(st) {
    if (!st.bolsa.length) { const b = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(azar(st, 'rng') * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } st.bolsa = b; }
    return st.bolsa.pop();
  }
  const casillas = p => GIROS[p.k][p.g].map(([x, y]) => [p.x + x, p.y + y]);
  const cabe = (st, p) => casillas(p).every(([x, y]) => x >= 0 && x < AJ.COLS && y < AJ.FILAS && (y < 0 || !st.tablero[y * AJ.COLS + x]));
  /** Segundos que tarda en bajar una fila sola. */
  const caida = nivel => Math.max(.07, Math.pow(.83 - (nivel - 1) * .008, nivel - 1) * .9);

  function entra(st) {
    const k = st.siguiente; st.siguiente = saca(st);
    st.pieza = { k, g: 0, x: k === 1 ? 4 : 3, y: k === 0 ? -1 : 0 };
    st.cae = 0; st.quieta = 0; st.reinicios = 0;
    st.piezas++;
    if (!cabe(st, st.pieza)) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); }
  }
  function crear(op = {}) {
    const st = { semilla: (op.semilla ?? 1) | 0, t: 0, tablero: new Uint8Array(AJ.COLS * AJ.FILAS), bolsa: [], puntos: 0, lineas: 0, nivel: 1, piezas: 0, estado: 'jugando', borrando: null, basura: 0, ev: [] };
    st.rng = st.semilla; st.rngBasura = st.semilla ^ 0x5f5f5f;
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
    if (a === 'baja') { if (!prueba(st, { y: p.y + 1 })) return false; st.puntos++; st.cae = 0; return true; }
    if (a === 'suelta') { let n = 0; while (prueba(st, { y: st.pieza.y + 1 })) n++; st.puntos += 2 * n; st.ev.push({ k: 'golpe' }); asienta(st); return true; }
    return false;
  }
  /** Dónde caería la pieza (la sombra). */
  function fondo(st) { const p = { ...st.pieza }; while (cabe(st, { ...p, y: p.y + 1 })) p.y++; return p; }

  function asienta(st) {
    let fuera = true;
    for (const [x, y] of casillas(st.pieza)) if (y >= 0) { st.tablero[y * AJ.COLS + x] = st.pieza.k + 1; fuera = false; }
    st.pieza = null;
    if (fuera) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); return; }
    const llenas = [];
    for (let y = 0; y < AJ.FILAS; y++) if (st.tablero.subarray(y * AJ.COLS, (y + 1) * AJ.COLS).every(v => v)) llenas.push(y);
    if (llenas.length) { st.borrando = { filas: llenas, t: AJ.BORRADO }; st.ev.push({ k: 'lineas', filas: llenas }); }
    else sigue(st);
  }
  function quita(st) {
    const { filas } = st.borrando; st.borrando = null;
    for (const y of filas) { st.tablero.copyWithin(AJ.COLS, 0, y * AJ.COLS); st.tablero.fill(0, 0, AJ.COLS); }
    st.puntos += AJ.PUNTOS[filas.length] * st.nivel; st.lineas += filas.length;
    const n = 1 + Math.floor(st.lineas / AJ.LINEAS_NIVEL);
    if (n > st.nivel) { st.nivel = n; st.ev.push({ k: 'nivel', n }); }
    sigue(st);
  }
  /** Entre pieza y pieza entra la basura que haya mandado el rival: filas por abajo con un hueco. */
  function sigue(st) {
    while (st.basura > 0) {
      st.basura--;
      if (st.tablero.subarray(0, AJ.COLS).some(v => v)) { st.estado = 'llena'; st.ev.push({ k: 'llena' }); return; }
      st.tablero.copyWithin(0, AJ.COLS);
      const hueco = Math.floor(azar(st, 'rngBasura') * AJ.COLS), base = (AJ.FILAS - 1) * AJ.COLS;
      for (let x = 0; x < AJ.COLS; x++) st.tablero[base + x] = x === hueco ? 0 : 8;
      st.ev.push({ k: 'basura' });
    }
    entra(st);
  }

  /** Un tic de 1/60 s. Los sucesos quedan en st.ev (los de `manda` entre tic y tic se conservan hasta el siguiente). */
  function paso(st) {
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT; st.t += dt;
    if (st.borrando) { if ((st.borrando.t -= dt) <= 0) quita(st); return st; }
    if (cabe(st, { ...st.pieza, y: st.pieza.y + 1 })) {
      st.quieta = 0; st.cae += dt;
      const lo = caida(st.nivel);
      while (st.cae >= lo && prueba(st, { y: st.pieza.y + 1 })) st.cae -= lo;
    } else if ((st.quieta += dt) >= AJ.ASIENTA) { st.ev.push({ k: 'asienta' }); asienta(st); }
    return st;
  }
  /** Basura desde fuera (el duelo). */
  function ensucia(st, n) { if (st.estado === 'jugando') st.basura = Math.min(8, st.basura + n); }

  const api = { AJ, FORMAS, GIROS, crear, paso, manda, fondo, casillas, cabe, caida, ensucia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CaenMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
