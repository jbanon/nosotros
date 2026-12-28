// «Cruza, Briska» (Briska por el mundo · Japón): motor puro, sin DOM. Lo usan el juego (cruza.js) y el simulador de tools/mundo
// (node). Mecánica del género de «cruzar carriles sin fin» (calles, vías, río con troncos); reglas, medidas y escenarios, nuestros.
// El campo son 9 columnas de 40 (360 de ancho) y filas de 40 que no se acaban: la fila 0 es la salida y se avanza hacia arriba.
// Todo sale de la semilla y del tiempo (paso fijo de 1/60 s): la misma semilla da la misma partida en cualquier móvil, que es lo
// que hace falta para un duelo. Para el duelo también: `puntos` va subiendo durante la partida y `ralentizar` deja a Briska lenta.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.CruzaMotor = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const AJ = {
    W: 360, C: 40, COLS: 9, DT: 1 / 60,
    SALTO: .12, SALTO_LENTO: .26,     // lo que dura un salto (normal y ralentizada)
    MEDIO: 13,                        // media anchura de Briska, para los choques
    BUCLE: 600, MARGEN: 120,          // los carriles que se mueven dan vueltas en una cinta de 600 (360 a la vista y 120 a cada lado)
    AVISO: 1.3, TREN: .55,            // segundos de aviso antes del tren y lo que tarda en pasar
    OLA_ATRAS: 6.5,                   // la ola nunca se queda más lejos que esto: quien se para, la tiene encima en unos segundos
    OLA_V: .5, OLA_V_MAS: .45,        // filas por segundo de la ola al empezar y lo que gana con la distancia
    LEJOS: 300,                       // filas a las que la dificultad ya no sube más
    PUNTOS_FILA: 10, PUNTOS_CROQUETA: 25,
  };
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const centro = col => col * AJ.C + AJ.C / 2;
  const columna = x => Math.max(0, Math.min(AJ.COLS - 1, Math.round((x - AJ.C / 2) / AJ.C)));
  const mod = (a, n) => ((a % n) + n) % n;

  // ---------- El camino: tramos de filas, uno detrás de otro ----------
  // Cada fila: { tipo, tema, ... }. Tipos: 'suelo' (se pisa; puede tener estorbos que no dejan pasar), 'calle' (cosas que
  // atropellan), 'via' (el tren, con aviso), 'rio' (troncos: hay que caer encima) y 'nenu' (nenúfares quietos en el agua).
  function tramo(st) {
    const r = st.azar, n0 = st.filas.length, d = Math.min(1, n0 / AJ.LEJOS);
    const calma = .7 + .3 * Math.min(1, n0 / 50);   // las primeras cincuenta filas van más despacio: son para cogerle el aire
    const entero = (a, b) => a + Math.floor(r() * (b - a + 1));
    const filas = [];
    const suelo = (tema, estorbos) => {
      const f = { tipo: 'suelo', tema, rocas: [] };
      for (let i = 0; i < estorbos; i++) { const c = entero(0, AJ.COLS - 1); if (!f.rocas.includes(c)) f.rocas.push(c); }
      return f;
    };
    // una cinta de cosas que se mueven: anchos y huecos al azar hasta llenar el bucle
    const cinta = (anchos, hueco0, hueco1) => {
      const objs = []; let x = r() * 60;
      while (true) {
        const w = anchos[entero(0, anchos.length - 1)];
        if (x + w > AJ.BUCLE - hueco0) break;
        objs.push({ o: x, w, k: entero(0, 3) }); x += w + hueco0 + r() * (hueco1 - hueco0);
      }
      return objs;
    };
    let cual;
    if (n0 === 0) cual = 'salida';
    else { const op = ['shibuya', 'vias', 'rio', 'mercado', 'jardin'].filter(t => t !== st.ultimo); cual = op[entero(0, op.length - 1)]; }
    st.ultimo = cual;
    if (cual === 'salida') { for (let i = 0; i < 4; i++) filas.push(suelo('jardin', 0)); }
    else if (cual === 'jardin') { const n = entero(1, 2); for (let i = 0; i < n; i++) filas.push(suelo('jardin', entero(1, 3))); }
    else if (cual === 'shibuya' || cual === 'mercado') {
      const n = entero(2, 3) + (d > .4 && r() < .5 ? 1 : 0); let dir = r() < .5 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const mercado = cual === 'mercado';
        const v = ((mercado ? 62 : 48) + d * 58 + r() * 26) * calma;
        filas.push({ tipo: 'calle', tema: cual, v: v * dir, objs: mercado ? cinta([34, 34, 44], 112 - d * 36, 200) : cinta([54, 54, 62, 96], 118 - d * 30, 230) });
        dir = -dir;
      }
      filas.push(suelo(cual === 'mercado' ? 'lonja' : 'acera', cual === 'mercado' ? entero(1, 3) : entero(0, 1)));
    }
    else if (cual === 'vias') {
      const n = entero(1, 2);
      for (let i = 0; i < n; i++) filas.push({ tipo: 'via', tema: 'vias', P: 6.2 - d * 2 + r() * 1.6, fase: r() * 6, dir: r() < .5 ? 1 : -1 });
      filas.push(suelo('anden', 0));
    }
    else {   // río: troncos y nenúfares
      const n = entero(2, 3) + (d > .5 && r() < .5 ? 1 : 0); let dir = r() < .5 ? 1 : -1, antes = null;
      for (let i = 0; i < n; i++) {
        if (r() < .34 && antes !== 'nenu') {
          const pads = []; for (let c = 0; c < AJ.COLS; c++) if (r() < .5 - d * .12) pads.push(c);
          for (const c of [entero(1, 3), entero(5, 7)]) if (!pads.includes(c)) pads.push(c);   // nunca menos de dos, y repartidos
          filas.push({ tipo: 'nenu', tema: 'rio', pads: pads.sort((a, b) => a - b) }); antes = 'nenu';
        } else {
          const v = (30 + d * 34 + r() * 22) * calma;
          filas.push({ tipo: 'rio', tema: 'rio', v: v * dir, objs: cinta([124 - d * 34, 104 - d * 22, 144 - d * 34], 56 + d * 28, 116 + d * 44) }); dir = -dir; antes = 'rio';
        }
      }
      filas.push(suelo('orilla', entero(0, 1)));
    }
    // Ningún estorbo deja a Briska en un callejón: delante de una casilla de la que no se puede salir de lado
    // (pared, estorbo o agua a los dos lados) nunca hay un estorbo
    let antes = st.filas[st.filas.length - 1];
    for (const f of filas) {
      if (f.tipo === 'suelo' && antes) {
        const cerrada = c => c < 0 || c >= AJ.COLS || (antes.tipo === 'suelo' && antes.rocas.includes(c)) || (antes.tipo === 'nenu' && !antes.pads.includes(c));
        f.rocas = f.rocas.filter(c => !(cerrada(c - 1) && cerrada(c + 1)));
      }
      antes = f;
    }
    // croquetas sueltas: en el suelo libre, en la calle y sobre algún nenúfar
    for (const f of filas) {
      f.croq = -1;
      if (n0 === 0 || r() > .4) continue;
      if (f.tipo === 'suelo') { const libres = [...Array(AJ.COLS).keys()].filter(c => !f.rocas.includes(c)); f.croq = libres[entero(0, libres.length - 1)]; }
      else if (f.tipo === 'calle') f.croq = entero(0, AJ.COLS - 1);
      else if (f.tipo === 'nenu') f.croq = f.pads[entero(0, f.pads.length - 1)];
    }
    for (const f of filas) st.filas.push(f);
  }
  function fila(st, n) {
    if (n < 0) return null;
    while (st.filas.length <= n) tramo(st);
    return st.filas[n];
  }

  // Dónde está, en el momento t, el borde izquierdo de cada cosa de una fila que se mueve
  function cosas(f, t) {
    return f.objs.map(o => ({ x: mod(o.o + f.v * t, AJ.BUCLE) - AJ.MARGEN, w: o.w, k: o.k }));
  }
  // El tren de una vía: 'libre', 'aviso' (con cuánto falta, de 1 a 0) o 'tren' (con por dónde va, de 0 a 1)
  function tren(f, t) {
    const ph = mod(t + f.fase, f.P), a0 = f.P - AJ.AVISO - AJ.TREN, t0 = f.P - AJ.TREN;
    if (ph >= t0) return { estado: 'tren', k: (ph - t0) / AJ.TREN };
    if (ph >= a0) return { estado: 'aviso', k: 1 - (ph - a0) / AJ.AVISO };
    return { estado: 'libre', k: 0 };
  }
  // El tronco que hay bajo x en una fila de río, o null
  function tronco(f, t, x) {
    for (const c of cosas(f, t)) if (x >= c.x - 4 && x <= c.x + c.w + 4) return c;
    return null;
  }

  function crear(op = {}) {
    const semilla = (op.semilla ?? 1) | 0;
    const st = {
      semilla, azar: azar(semilla), filas: [], ultimo: null,
      t: 0, estado: 'jugando', causa: null,
      jug: { x: centro(4), r: 1, salto: null, mira: 'arr' },
      cola: null,                      // un movimiento pedido durante un salto
      pasos: 1, croquetas: 0, puntos: 0, cogidas: {},
      ola: -AJ.OLA_ATRAS, lento: 0, quieta: 0,
      ev: [],
    };
    fila(st, 30);
    return st;
  }
  // Para el simulador: una copia con la que probar jugadas (el camino se comparte: no cambia)
  function clonar(st) {
    return { ...st, jug: { ...st.jug, salto: st.jug.salto ? { ...st.jug.salto } : null }, cogidas: { ...st.cogidas }, ev: [] };
  }

  function morir(st, causa) { st.estado = 'perdida'; st.causa = causa; st.ev.push({ k: 'fin', causa }); }
  /** Deja a Briska lenta durante «seg» segundos (para el duelo: el pedo de la rival). El juego la pinta verde mientras dura. */
  function ralentizar(st, seg) { st.lento = Math.max(st.lento, seg); st.ev.push({ k: 'lento' }); }

  /** En el reto en vivo se vuelve a la última fila de suelo firme, con la ola lejos; puntos y croquetas se conservan. */
  function revive(st) {
    let r = st.jug.r; while (r > 0 && fila(st, r).tipo !== 'suelo') r--;
    const f = fila(st, r), col = [4, 3, 5, 2, 6, 1, 7, 0, 8].find(c => !(f.rocas || []).includes(c)) ?? 4;
    st.jug = { x: centro(col), r, salto: null, mira: 'arr' }; st.cola = null; st.estado = 'jugando'; st.causa = null; st.ola = r - AJ.OLA_ATRAS;
  }

  // Empieza un salto, si se puede: ni fuera del campo, ni contra un estorbo, ni por debajo de la salida
  function saltar(st, dir) {
    const j = st.jug; j.mira = dir;
    const r1 = j.r + (dir === 'arr' ? 1 : dir === 'aba' ? -1 : 0);
    let x1 = j.x + (dir === 'der' ? AJ.C : dir === 'izq' ? -AJ.C : 0);
    if (r1 < 0) return false;
    const f1 = fila(st, r1), f0 = fila(st, j.r);
    // en tierra (y en los nenúfares) se pisa el centro de una casilla; sobre un tronco, donde caiga
    if (f1.tipo !== 'rio') { if (x1 < 0 || x1 > AJ.W) return false; x1 = centro(columna(x1)); }
    else if (x1 < AJ.MEDIO || x1 > AJ.W - AJ.MEDIO) return false;
    if (f1.tipo === 'suelo' && f1.rocas.includes(columna(x1))) { st.ev.push({ k: 'tope' }); return false; }
    j.salto = { x0: j.x, r0: j.r, x1, r1, t: 0, dur: st.lento > 0 ? AJ.SALTO_LENTO : AJ.SALTO, v0: f0.tipo === 'rio' ? f0.v : 0 };
    st.ev.push({ k: 'salto' });
    return true;
  }

  function aterrizar(st) {
    const j = st.jug, s = j.salto; j.salto = null; j.x = s.x1; j.r = s.r1;
    const f = fila(st, j.r);
    if (f.tipo === 'rio') { if (!tronco(f, st.t, j.x)) return morir(st, 'agua'); }
    else if (f.tipo === 'nenu') { if (!f.pads.includes(columna(j.x))) return morir(st, 'agua'); }
    if (f.croq >= 0 && !st.cogidas[j.r] && f.tipo !== 'rio' && columna(j.x) === f.croq) {
      st.cogidas[j.r] = 1; st.croquetas++; st.ev.push({ k: 'croqueta' });
    }
    if (j.r > st.pasos) { st.pasos = j.r; st.quieta = 0; if (st.pasos % 25 === 0) st.ev.push({ k: 'hito', n: st.pasos }); }
    fila(st, j.r + 24);
  }

  /** Un paso de 1/60 s. `ent.dir`: 'arr', 'aba', 'izq' o 'der' si en este paso se ha pedido un movimiento. */
  function paso(st, ent) {
    st.ev = [];
    if (st.estado !== 'jugando') return st;
    const j = st.jug, dt = AJ.DT;
    st.t += dt; st.quieta += dt;
    if (st.lento > 0) st.lento = Math.max(0, st.lento - dt);
    if (ent && ent.dir) { if (j.salto) st.cola = ent.dir; else saltar(st, ent.dir); }

    if (j.salto) {
      const s = j.salto; s.t += dt;
      if (s.t >= s.dur) { aterrizar(st); if (st.estado !== 'jugando') return st; if (st.cola) { const d = st.cola; st.cola = null; saltar(st, d); } }
    } else {
      const f = fila(st, j.r);
      if (f.tipo === 'rio') {   // el tronco se la lleva
        j.x += f.v * dt;
        if (!tronco(f, st.t, j.x)) return morir(st, 'agua'), st;
        if (j.x < -6 || j.x > AJ.W + 6) return morir(st, 'fuera'), st;
      }
    }
    // dónde cuenta que está: a media zancada ya ha cambiado de fila
    const s = j.salto, k = s ? s.t / s.dur : 1;
    const fr = s ? (k < .5 ? s.r0 : s.r1) : j.r, x = s ? s.x0 + (s.x1 - s.x0) * k : j.x;
    const f = fila(st, fr);
    if (f.tipo === 'calle') { for (const c of cosas(f, st.t)) if (x + AJ.MEDIO > c.x + 3 && x - AJ.MEDIO < c.x + c.w - 3) return morir(st, f.tema === 'mercado' ? 'carretilla' : 'coche'), st; }
    else if (f.tipo === 'via') { const e = tren(f, st.t); if (e.estado === 'tren') return morir(st, 'tren'), st; }

    // la ola: viene por detrás, cada vez un poco más deprisa, y nunca se queda lejos
    const d = Math.min(1, st.pasos / AJ.LEJOS);
    st.ola = Math.max(st.ola + (AJ.OLA_V + AJ.OLA_V_MAS * d) * dt, j.r - AJ.OLA_ATRAS);
    if (st.ola >= (s ? Math.min(s.r0, s.r1) : j.r) - .25) return morir(st, 'ola'), st;

    st.puntos = st.pasos * AJ.PUNTOS_FILA + st.croquetas * AJ.PUNTOS_CROQUETA;
    return st;
  }

  return { AJ, crear, clonar, paso, fila, cosas, tren, tronco, ralentizar, revive, centro, columna };
});
