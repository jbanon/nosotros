// «Serpiente golosa» (Briska por el mundo · India): las reglas, sin dibujo ni DOM. Vale igual en el navegador (window.SerpienteMotor)
// y en node (tools/mundo/serpiente-sim.js). Todo sale de la semilla: misma semilla y mismos mandos, misma partida (para el duelo).
//
// Una cobra suelta por el bazar come dulces y crece. Tablero de 15 × 20 casillas; el borde y los puestos son pared. Cada pantalla
// pide una cuota de laddus; al llegar, se pasa a la siguiente, más rápida. Son ocho planos y, después, vuelven a empezar aún más
// deprisa: no hay final. Tres pieles (vidas): un choque gasta una y la cobra vuelve a la salida con lo comido en la pantalla.
// Además: el jalebi (premio que dura poco y no hace crecer), la guindilla (pica: la cobra corre unos segundos) y la flauta de
// Briska, que desafina cada cierto tiempo y le da un susto (también corre). El duelo usa ese mismo susto desde fuera.
(function (raiz) {
  const AJ = {
    COLS: 15, FILAS: 20, DT: 1 / 60,
    PIELES: 3, LARGO: 3,
    PUNTOS_LADDU: 10, PUNTOS_JALEBI: 30, PUNTOS_PANTALLA: 50,   // la pantalla n da 50 × n
    JALEBI_CADA: 4, JALEBI_DURA: 7, GUINDILLA_DURA: 7, GUINDILLA_PICA: 3,
    FLAUTA_AVISO: 1.2, FLAUTA_SUSTO: 2.2, SUSTO_VEL: 1.5,
  };
  // Los puestos de cada plano: rectángulos [columna, fila, ancho, alto]. La fila 1 queda siempre libre: por ahí sale la cobra.
  const PLANOS = [
    { nombre: 'La plaza', muros: [] },
    { nombre: 'Los cuatro puestos', muros: [[3, 4, 3, 2], [9, 4, 3, 2], [3, 14, 3, 2], [9, 14, 3, 2]] },
    { nombre: 'La calle mayor', muros: [[4, 4, 1, 12], [10, 4, 1, 12]] },
    { nombre: 'El cruce', muros: [[7, 3, 1, 5], [7, 12, 1, 5], [1, 9, 5, 1], [9, 9, 5, 1], [1, 10, 5, 1], [9, 10, 5, 1]] },
    { nombre: 'Las telas tendidas', muros: [[0, 4, 10, 1], [5, 8, 10, 1], [0, 12, 10, 1], [5, 16, 10, 1]] },
    { nombre: 'El patio', muros: [[3, 4, 3, 1], [9, 4, 3, 1], [3, 15, 3, 1], [9, 15, 3, 1], [3, 5, 1, 3], [3, 12, 1, 3], [11, 5, 1, 3], [11, 12, 1, 3]] },
    { nombre: 'Los soportales', muros: [3, 7, 11].flatMap(c => [4, 8, 12, 16].map(r => [c, r, 1, 1])) },
    { nombre: 'El bazar entero', muros: [[2, 3, 4, 1], [2, 4, 1, 3], [9, 3, 4, 1], [12, 4, 1, 3], [2, 16, 4, 1], [2, 13, 1, 3], [9, 16, 4, 1], [12, 13, 1, 3], [5, 10, 5, 1], [7, 8, 1, 2], [7, 11, 1, 2]] },
  ];
  const DIRS = { arr: [0, -1], aba: [0, 1], izq: [-1, 0], der: [1, 0] };
  const CONTRA = { arr: 'aba', aba: 'arr', izq: 'der', der: 'izq' };

  const cuota = n => Math.min(5 + n, 12);                       // laddus que pide la pantalla n (1, 2, 3…)
  const plano = n => PLANOS[(n - 1) % PLANOS.length];
  const vuelta = n => Math.floor((n - 1) / PLANOS.length);
  /** Casillas por segundo en la pantalla n. */
  const velocidad = n => Math.min(11, 4.6 + ((n - 1) % PLANOS.length) * 0.38 + vuelta(n) * 1.3);
  const idx = (c, r) => r * AJ.COLS + c;

  // mulberry32: el azar de la partida, todo de la semilla
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function murosDe(n) {
    const m = new Uint8Array(AJ.COLS * AJ.FILAS);
    for (const [c, r, w, h] of plano(n).muros) for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) m[idx(x, y)] = 1;
    return m;
  }
  function salida(st) {
    st.cuerpo = []; for (let i = 0; i < AJ.LARGO; i++) st.cuerpo.push({ c: 4 - i, r: 1 });
    st.dir = 'der'; st.dejada = null; st.cola = []; st.crece = 0; st.avance = 0; st.espera = true; st.susto = 0;
    st.flauta = { en: 12 + azar(st) * 8, aviso: false };
  }
  /** Una casilla libre para poner algo: ni pared, ni cobra, ni otra cosa, ni pegada a la cabeza. Null si no hay. */
  function hueco(st) {
    const cab = st.cuerpo[0], libres = [];
    for (let r = 0; r < AJ.FILAS; r++) for (let c = 0; c < AJ.COLS; c++) {
      if (st.muros[idx(c, r)]) continue;
      if (Math.abs(c - cab.c) + Math.abs(r - cab.r) < 3) continue;
      if (st.cuerpo.some(p => p.c === c && p.r === r)) continue;
      if ([st.laddu, st.jalebi, st.guindilla].some(o => o && o.c === c && o.r === r)) continue;
      libres.push({ c, r });
    }
    return libres.length ? libres[Math.floor(azar(st) * libres.length)] : null;
  }
  function entra(st, n) {
    st.pantalla = n; st.muros = murosDe(n); st.comidos = 0; st.cuota = cuota(n);
    st.laddu = null; st.jalebi = null; st.guindilla = null;
    salida(st);
    st.laddu = hueco(st);
    st.guindillaEn = 9 + azar(st) * 6;
    st.estado = 'jugando';
  }

  function crear(op = {}) {
    const st = { semilla: (op.semilla ?? 1) | 0, t: 0, puntos: 0, laddus: 0, jalebis: 0, pasadas: 0, pieles: AJ.PIELES, ev: [], causa: null };
    st.rng = st.semilla;
    entra(st, op.pantalla || 1);
    return st;
  }

  /** Apunta un giro: se guardan hasta dos, y no vale darse la vuelta sobre una misma. */
  function gira(st, dir) {
    if (!DIRS[dir] || st.estado !== 'jugando') return;
    const ult = st.cola.length ? st.cola[st.cola.length - 1] : st.dir;
    if (st.espera) { if (dir !== CONTRA[st.dir]) { st.espera = false; if (dir !== st.dir) st.cola.push(dir); } return; }
    if (dir === ult || dir === CONTRA[ult] || st.cola.length >= 2) return;
    st.cola.push(dir);
  }

  function choca(st, causa) {
    st.pieles--; st.causa = causa; st.ev.push({ k: 'choque', causa });
    st.estado = st.pieles > 0 ? 'muda' : 'perdida';
  }
  function avanza(st) {
    if (st.cola.length) st.dir = st.cola.shift();
    const [dc, dr] = DIRS[st.dir], cab = st.cuerpo[0], c = cab.c + dc, r = cab.r + dr;
    if (c < 0 || r < 0 || c >= AJ.COLS || r >= AJ.FILAS) return choca(st, 'borde');
    if (st.muros[idx(c, r)]) return choca(st, 'puesto');
    const largo = st.cuerpo.length - (st.crece > 0 ? 0 : 1);   // la punta de la cola se va antes de que llegue la cabeza
    for (let i = 0; i < largo; i++) if (st.cuerpo[i].c === c && st.cuerpo[i].r === r) return choca(st, 'cola');
    st.cuerpo.unshift({ c, r });
    if (st.crece > 0) { st.crece--; st.dejada = null; } else st.dejada = st.cuerpo.pop();   // `dejada`: para dibujar la cola sin saltos
    st.ev.push({ k: 'paso' });
    if (st.laddu && st.laddu.c === c && st.laddu.r === r) {
      st.laddus++; st.comidos++; st.crece++; st.puntos += AJ.PUNTOS_LADDU; st.ev.push({ k: 'laddu', c, r });
      st.laddu = null;
      if (st.comidos >= st.cuota) {
        st.pasadas = Math.max(st.pasadas, st.pantalla); st.puntos += AJ.PUNTOS_PANTALLA * st.pantalla;
        st.estado = 'pasada'; st.ev.push({ k: 'pasada', n: st.pantalla }); return;
      }
      st.laddu = hueco(st);
      if (st.comidos % AJ.JALEBI_CADA === 0 && !st.jalebi) { const h = hueco(st); if (h) { st.jalebi = { ...h, t: AJ.JALEBI_DURA }; st.ev.push({ k: 'sale', que: 'jalebi' }); } }
    } else if (st.jalebi && st.jalebi.c === c && st.jalebi.r === r) {
      st.jalebis++; st.puntos += AJ.PUNTOS_JALEBI; st.ev.push({ k: 'jalebi', c, r }); st.jalebi = null;
    } else if (st.guindilla && st.guindilla.c === c && st.guindilla.r === r) {
      st.susto = Math.max(st.susto, AJ.GUINDILLA_PICA); st.ev.push({ k: 'guindilla', c, r }); st.guindilla = null;
    }
  }

  /** Un tic de 1/60 s. `m.dir` (opcional) es el giro que se pide en este tic. Los sucesos quedan en st.ev. */
  function paso(st, m) {
    st.ev.length = 0;
    if (m && m.dir) gira(st, m.dir);
    if (st.estado !== 'jugando' || st.espera) return st;
    const dt = AJ.DT; st.t += dt;
    if (st.susto > 0) st.susto = Math.max(0, st.susto - dt);
    if (st.sustoFuera) { st.susto = Math.max(st.susto, st.sustoFuera); st.sustoFuera = 0; st.ev.push({ k: 'pitido', fuera: true }); }
    // la flauta de Briska: desde la tercera pantalla, desafina de vez en cuando
    if (st.pantalla >= 3) {
      st.flauta.en -= dt;
      if (!st.flauta.aviso && st.flauta.en <= AJ.FLAUTA_AVISO) { st.flauta.aviso = true; st.ev.push({ k: 'aviso' }); }
      if (st.flauta.en <= 0) { st.susto = Math.max(st.susto, AJ.FLAUTA_SUSTO); st.ev.push({ k: 'pitido' }); st.flauta = { en: 13 + azar(st) * 8, aviso: false }; }
    }
    if (st.jalebi && (st.jalebi.t -= dt) <= 0) { st.jalebi = null; st.ev.push({ k: 'fuera', que: 'jalebi' }); }
    // la guindilla: desde la cuarta pantalla
    if (st.pantalla >= 4) {
      if (st.guindilla) { if ((st.guindilla.t -= dt) <= 0) st.guindilla = null; }
      else if ((st.guindillaEn -= dt) <= 0) { const h = hueco(st); if (h) { st.guindilla = { ...h, t: AJ.GUINDILLA_DURA }; st.ev.push({ k: 'sale', que: 'guindilla' }); } st.guindillaEn = 10 + azar(st) * 7; }
    }
    st.avance += dt * velocidad(st.pantalla) * (st.susto > 0 ? AJ.SUSTO_VEL : 1);
    while (st.avance >= 1 && st.estado === 'jugando') { st.avance -= 1; avanza(st); }
    return st;
  }

  /** Tras un choque con pieles de sobra: la cobra vuelve a la salida y conserva lo comido en la pantalla. */
  function muda(st) {
    if (st.estado !== 'muda') return;
    salida(st);
    for (const k of ['laddu', 'jalebi', 'guindilla']) { const o = st[k]; if (o && Math.abs(o.c - 4) + Math.abs(o.r - 1) < 4) st[k] = null; }   // nada pegado a la salida
    if (!st.laddu) st.laddu = hueco(st);
    st.estado = 'jugando';
  }
  /** Tras pasar una pantalla: a la siguiente. */
  function siguiente(st) { if (st.estado === 'pasada') entra(st, st.pantalla + 1); }
  /** El susto desde fuera (el duelo): la cobra corre `seg` segundos. */
  function asustar(st, seg) { if (st.estado === 'jugando') st.sustoFuera = Math.max(st.sustoFuera || 0, seg); }

  const api = { AJ, PLANOS, DIRS, CONTRA, cuota, plano, vuelta, velocidad, idx, crear, paso, gira, muda, siguiente, asustar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.SerpienteMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
