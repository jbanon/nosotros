// Briskabola (ids «bumpy»): el motor. Sin DOM y a paso fijo: el mismo fichero lo usan el juego, el editor y el comprobador
// de tools/bumpy (node). Las reglas son las del Bumpy de 1989 (ver tools/bumpy/LEEME.md) más unas piezas nuestras.
//
// La trayectoria es continua, pero la lógica va por casillas: lo que sale de un bote depende de la dirección y de la fila en
// la que se gira, no del milisegundo. Por eso una pantalla se puede comprobar entera.
((raiz) => {
  'use strict';
  const W = 40, H = 48, R = 9, GROSOR = 8;             // casilla, radio de la pelota y grosor de un suelo (píxeles del juego)
  const VISTA = { cols: 6, filas: 6 };                 // lo que cabe en pantalla; un nivel más grande lleva cámara
  const PASO = 1 / 120, G = 620, VMAX = 390;           // segundos por paso, gravedad, caída máxima
  const ALTO = 22, VSUPER = 170;                       // altura de un bote normal; velocidad de subida del supersalto
  const GRACIA = 8;                                    // pasos tras el bote en los que aún vale pulsar el supersalto
  const GOLPES_LADRILLO = 2;

  const SUELOS = {
    '=': { id: 'tabla', nombre: 'Tabla: normal' },
    '3': { id: 'galleta', nombre: 'Galleta: aguanta 3 botes', vidas: 3 },
    '2': { id: 'galleta', nombre: 'Galleta: aguanta 2 botes', vidas: 2 },
    '1': { id: 'galleta', nombre: 'Galleta: aguanta 1 bote', vidas: 1 },
    'D': { id: 'rampa', nombre: 'Rampa: echa a la derecha, sin supersalto', echa: 1 },
    'I': { id: 'rampa', nombre: 'Rampa: echa a la izquierda, sin supersalto', echa: -1 },
    'F': { id: 'fuego', nombre: 'Fuego: mata si no llevas una gota' },
    '^': { id: 'pinchos', nombre: 'Pinchos: matan, también desde abajo' },
    '#': { id: 'ladrillo', nombre: 'Ladrillos: casilla entera; se rompe desde abajo con martillo' },
    'P': { id: 'pegajosa', nombre: 'Pegajosa: frena en seco (salvo si llegas con el supersalto pulsado)' },
    'T': { id: 'cojin', nombre: 'Cojín: siempre supersalto' },
    '<': { id: 'cinta', nombre: 'Cinta a la izquierda', empuja: -1 },
    '>': { id: 'cinta', nombre: 'Cinta a la derecha', empuja: 1 },
    '*': { id: 'hielo', nombre: 'Hielo: sigues como venías' },
    'a': { id: 'gatera', nombre: 'Gatera A', tele: true },
    'b': { id: 'gatera', nombre: 'Gatera B', tele: true },
    'c': { id: 'gatera', nombre: 'Gatera C', tele: true },
  };
  const BARRAS = {
    '1': { nombre: 'Barra de 1 llave', llaves: 1 }, '2': { nombre: 'Barra de 2 llaves', llaves: 2 }, '3': { nombre: 'Barra de 3 llaves', llaves: 3 },
    'X': { nombre: 'Barra que no se abre' },
  };
  const COSAS = {
    'B': { id: 'inicio', nombre: 'Aquí empieza Briska' },
    'h': { id: 'hueso', nombre: 'Hueso', recoge: true },
    'c': { id: 'calcetin', nombre: 'Calcetín', recoge: true },
    'g': { id: 'galletita', nombre: 'Galleta', recoge: true },
    'p': { id: 'pelota', nombre: 'Pelota', recoge: true },
    'z': { id: 'zapatilla', nombre: 'Zapatilla', recoge: true },
    's': { id: 'salchicha', nombre: 'Salchicha', recoge: true },
    'k': { id: 'llave', nombre: 'Llave', util: 'llaves' },
    'm': { id: 'martillo', nombre: 'Martillo', util: 'martillos' },
    'w': { id: 'gota', nombre: 'Gota de agua', util: 'gotas' },
    'v': { id: 'vida', nombre: 'Corazón: una vida más' },
  };
  /** Previstos para las fases siguientes: se admiten en el JSON, pero el motor aún no los usa. */
  const RESERVADOS = ['enemigos', 'jefe', 'modo', 'tiempo', 'bonus'];
  const CAMPOS = ['id', 'nombre', 'pista', 'origen', 'suelo', 'barras', 'cosas', 'salida', 'lleva', 'botes', ...RESERVADOS];

  const cx = c => c * W + W / 2;
  const sup = f => (f + 1) * H - GROSOR;               // altura a la que pisa la pelota en la fila f

  /** Fallos de escritura de una pantalla (lista vacía: bien escrita). Que tenga solución lo dice resolver(). */
  function revisar(n) {
    const e = [];
    for (const k of ['suelo', 'barras', 'cosas']) if (!Array.isArray(n[k]) || !n[k].length) return [`falta el mapa «${k}»`];
    const filas = n.suelo.length, cols = n.suelo[0].length, cuenta = {};
    if (cols < VISTA.cols || filas < VISTA.filas) e.push(`mide ${cols}×${filas}: lo mínimo es ${VISTA.cols}×${VISTA.filas}`);
    for (const [que, tipos] of [['suelo', SUELOS], ['barras', BARRAS], ['cosas', COSAS]]) {
      if (n[que].length !== filas) e.push(`«${que}» tiene ${n[que].length} filas y «suelo» ${filas}`);
      n[que].forEach((l, f) => {
        if (l.length !== cols) e.push(`${que}, fila ${f}: mide ${l.length} y no ${cols}`);
        [...l].forEach((x, c) => { if (x === '.') return; if (!tipos[x]) e.push(`${que} (${c},${f}): «${x}» no existe`); (cuenta[que[0] + x] ??= []).push([c, f]); });
        if (que === 'barras' && l[cols - 1] !== '.') e.push(`barras, fila ${f}: la última columna va siempre a «.»`);
      });
    }
    if (e.length) return e;
    const hay = k => cuenta[k]?.length || 0;
    if (hay('cB') !== 1) e.push('tiene que haber un inicio (B), y solo uno');
    if (!Array.isArray(n.salida) || !dentro({ cols, filas }, ...n.salida)) e.push('«salida» tiene que ser [columna, fila] dentro del mapa');
    else if (n.suelo[n.salida[1]][n.salida[0]] === '#') e.push('la salida está dentro de un ladrillo');
    if (!Object.keys(COSAS).some(k => COSAS[k].recoge && hay('c' + k))) e.push('no hay nada que recoger');
    for (const t of 'abc') if (hay('s' + t) && hay('s' + t) !== 2) e.push(`la gatera «${t}» tiene que tener dos bocas`);
    n.cosas.forEach((l, f) => [...l].forEach((x, c) => { if (x !== '.' && n.suelo[f][c] === '#') e.push(`cosas (${c},${f}): está dentro de un ladrillo`); }));
    for (const k of Object.keys(n)) if (!CAMPOS.includes(k)) e.push(`campo desconocido «${k}»`);
    for (const k of Object.keys(n.lleva || {})) if (!['llaves', 'martillos', 'gotas'].includes(k)) e.push(`«lleva»: «${k}» no existe`);
    if (!e.length) { const m = crear(n), s = pisa(m, m.col, m.fila); if (!s || 'F^'.includes(s) || SUELOS[s].tele) e.push('Briska no empieza sobre un suelo seguro'); }
    return e;
  }

  function crear(nivel) {
    const m = { nivel, filas: nivel.suelo.length, cols: nivel.suelo[0].length, objetos: [], salida: nivel.salida, inicio: null, vidas: 3, n: 0, botes: 0, faltan: 0, abierta: false, ev: [], hecho: 0 };
    nivel.cosas.forEach((l, f) => [...l].forEach((x, c) => {
      if (x === 'B') m.inicio = [c, f];
      else if (COSAS[x]?.recoge || x === 'v') { m.objetos.push({ c, f, x, hay: true }); if (x !== 'v') m.faltan++; }
    }));
    m.total = m.faltan;
    colocar(m);
    return m;
  }
  /** Briska al principio y la pantalla como nueva (suelos, barras, herramientas). Lo recogido, recogido está. */
  function colocar(m) {
    m.suelo = m.nivel.suelo.map(l => [...l]); m.barras = m.nivel.barras.map(l => [...l]);
    m.utiles = []; m.nivel.cosas.forEach((l, f) => [...l].forEach((x, c) => COSAS[x]?.util && m.utiles.push({ c, f, x, hay: true })));
    m.golpes = {};
    [m.col, m.fila] = m.inicio;
    Object.assign(m, { llaves: 0, martillos: 0, gotas: 0 }, m.nivel.lleva);
    Object.assign(m, { x: cx(m.col), y: sup(m.fila), vy: 0, dx: null, ult: 0, mov: null, tipo: 'normal', empuja: 0, fila0: m.fila, filaAp: m.fila, tope: null, quiere: 0, sinSuper: false, tl: 0, enSuelo: true, estado: 'juego' });
  }

  const dentro = (m, c, f) => c >= 0 && c < m.cols && f >= 0 && f < m.filas;
  const ladrillo = (m, c, f) => dentro(m, c, f) && m.suelo[f][c] === '#';
  /** Lo que se pisa en la casilla: su suelo, o la parte de arriba de los ladrillos de debajo ('#'). null: no hay nada. */
  function pisa(m, c, f) {
    const s = m.suelo[f]?.[c];
    if (s && s !== '.' && s !== '#') return s;
    return ladrillo(m, c, f + 1) ? '#' : null;
  }
  const evento = (m, t, d) => m.ev.push({ t, c: m.col, f: m.fila, ...d });

  function entrar(m) {
    for (const o of m.objetos) if (o.hay && o.c === m.col && o.f === m.fila) {
      o.hay = false;
      if (o.x === 'v') { m.vidas++; evento(m, 'vida'); continue; }
      m.faltan--; evento(m, 'coge', { x: o.x, van: m.total - m.faltan });
      if (!m.faltan) { m.abierta = true; evento(m, 'abre'); }
    }
    for (const o of m.utiles) if (o.hay && o.c === m.col && o.f === m.fila) { o.hay = false; m[COSAS[o.x].util]++; evento(m, 'util', { x: o.x }); }
    if (m.abierta && m.salida[0] === m.col && m.salida[1] === m.fila) { m.estado = 'gana'; evento(m, 'gana'); }
  }

  /** La fila más alta a la que llega el supersalto, y a qué altura se da el coscorrón. */
  function calcularTecho(m) {
    m.filaAp = m.fila;
    while (m.filaAp > 0 && !pisa(m, m.col, m.filaAp - 1) && !ladrillo(m, m.col, m.filaAp - 1)) m.filaAp--;
    m.tope = sup(m.filaAp) - ALTO;
  }
  function supersalto(m) { m.tipo = 'super'; m.vy = -VSUPER; m.empuja = 0; calcularTecho(m); }
  function lanzar(m, inp) {
    const s = pisa(m, m.col, m.fila), t = SUELOS[s];
    const resbala = t.id === 'hielo' && m.ult ? m.ult : 0, forzado = t.echa || resbala;
    Object.assign(m, { enSuelo: false, tl: 0, dx: null, mov: null, quiere: 0, tope: null, fila0: m.fila, filaAp: m.fila, tipo: 'normal', empuja: t.empuja || 0, vy: -Math.sqrt(2 * G * ALTO) });
    m.botes++;
    m.puedeSuper = !forzado && s !== '#' && !m.sinSuper; m.sinSuper = false;
    if (t.id === 'cojin' || (inp.up && m.puedeSuper)) supersalto(m);
    if (inp.up) m.usoUp = true;
    if (forzado) { m.dx = forzado; if (inp.dx) m.usoDx = true; }
    m.ult = 0;
    evento(m, 'bote', { s: t.id, tipo: m.tipo });
    if (t.vidas) { const v = t.vidas - 1; m.suelo[m.fila][m.col] = v ? String(v) : '.'; evento(m, v ? 'cruje' : 'rompe'); }
  }

  /** Segundos que faltan para volver a la altura del suelo de la fila del giro. */
  const hastaSuelo = m => (-m.vy + Math.sqrt(Math.max(0, m.vy * m.vy + 2 * G * (sup(m.filaAp) - m.y)))) / G;
  /** Girar en pleno supersalto: se queda en la fila en la que está y cae hacia el lado. */
  function girar(m, dx) {
    m.tipo = 'giro'; m.dx = dx; m.quiere = 0; m.filaAp = m.fila; m.tope = null;
    m.vy = -Math.sqrt(2 * G * Math.max(0, m.y - (sup(m.fila) - ALTO)));
    evento(m, 'gira');
  }
  function moverLado(m) {
    if (!m.mov) {
      if (!m.dx || m.tipo === 'super' || m.hecho === m.botes) return;
      m.hecho = m.botes;
      const c = m.col + m.dx, cb = Math.min(m.col, c), barra = dentro(m, c, m.fila) ? m.barras[m.fila][cb] : '.';
      const choca = !dentro(m, c, m.fila) ? 'pared' : barra !== '.' ? 'barra' : ladrillo(m, c, m.fila) ? 'pared' : null;
      m.mov = { x0: m.x, dx: m.dx, n: 0, de: Math.max(6, Math.round(hastaSuelo(m) / PASO)), choca, barra, cb, f: m.fila, cambiado: false };
    }
    const v = m.mov, k = Math.min(1, ++v.n / v.de);
    if (v.choca) {
      if (!v.cambiado && k >= .3) {
        v.cambiado = true;
        const b = BARRAS[v.barra];
        if (b?.llaves && m.llaves) { m.llaves--; m.barras[v.f][v.cb] = b.llaves > 1 ? String(b.llaves - 1) : '.'; evento(m, 'barra', { cb: v.cb, abierta: b.llaves === 1 }); }
        else evento(m, 'choca', { con: v.choca, cb: v.cb });
      }
      m.x = v.x0 + v.dx * (W / 2 - R - 4) * (k < .3 ? k / .3 : Math.max(0, 1 - (k - .3) / .4));
    } else {
      m.x = v.x0 + v.dx * W * k;
      if (!v.cambiado && k >= .5) { v.cambiado = true; m.col += v.dx; m.ult = v.dx; entrar(m); }
    }
    if (k >= 1) m.mov = null;
  }

  function aterrizar(m) {
    m.y = sup(m.fila); m.x = cx(m.col); m.vy = 0; m.mov = null;
    const s = pisa(m, m.col, m.fila), t = SUELOS[s];
    if (t.id === 'pinchos') return morir(m, 'pinchos');
    if (t.id === 'fuego') {
      if (!m.gotas) return morir(m, 'fuego');
      m.gotas--; m.suelo[m.fila][m.col] = '='; m.sinSuper = true; evento(m, 'apaga');
    }
    if (t.tele) {
      const de = [m.col, m.fila];
      busca: for (let f = 0; f < m.filas; f++) for (let c = 0; c < m.cols; c++)
        if (m.suelo[f][c] === s && (c !== de[0] || f !== de[1])) { m.col = c; m.fila = f; break busca; }
      m.x = cx(m.col); m.y = sup(m.fila); m.ult = 0;
      evento(m, 'gatera', { de }); entrar(m);
    }
    m.enSuelo = true;
  }
  function morir(m, porque) { m.estado = 'muere'; m.porque = porque; m.vidas--; evento(m, 'muere', { porque }); }

  function coscorron(m) {
    const f = m.filaAp - 1;
    m.y = m.tope; m.vy = 0; m.tope = null; m.tipo = 'cae'; m.dx = 0; m.quiere = 0;   // con la cabeza en el techo ya no se gira
    if (f >= 0 && m.suelo[f][m.col] === '^') return morir(m, 'pinchos');
    if (ladrillo(m, m.col, f)) {
      const k = m.col + ',' + f;
      if (m.golpes[k]) { if (++m.golpes[k] >= GOLPES_LADRILLO) { m.suelo[f][m.col] = '.'; delete m.golpes[k]; return evento(m, 'derriba', { f }); } return evento(m, 'agrieta', { f }); }
      if (m.martillos) { m.martillos--; m.golpes[k] = 1; return evento(m, 'agrieta', { f }); }
    }
    evento(m, 'coco');
  }

  /** Un paso de 1/120 s. inp = { dx: -1|0|1, up: bool } es lo que quiere el jugador ahora mismo; m.usoDx y m.usoUp avisan
   *  de que ese deseo ya se ha gastado (para los toques cortos que se guardan). Lo ocurrido queda en m.ev. */
  function paso(m, inp) {
    m.ev.length = 0; m.usoDx = m.usoUp = false;
    if (m.estado !== 'juego') return;
    m.n++;
    if (m.enSuelo) {
      if (pisa(m, m.col, m.fila) === 'P' && !inp.up && !inp.dx) return;   // pegada, hasta que decida
      lanzar(m, inp);
    }
    m.tl++;
    if (inp.up && m.tipo === 'normal' && m.puedeSuper && m.dx === null && m.tl <= GRACIA) { supersalto(m); m.usoUp = true; evento(m, 'super'); }
    if (inp.dx && m.dx === null) {
      if (m.tipo === 'super') {
        // En la fila de salida se guarda para la siguiente; en las demás, se gira donde está (o en la que asoma, si ya va por arriba).
        const alto = sup(m.fila) - m.y;
        m.usoDx = true;
        if (m.filaAp < m.fila && (m.fila === m.fila0 || alto > ALTO)) m.quiere = inp.dx; else girar(m, inp.dx);
      } else if (m.tipo === 'normal' && m.tl > GRACIA && m.vy < 0 && !(inp.up && m.puedeSuper && !m.usoUp)) {
        // (con el supersalto pedido tarde, la dirección se guarda para el bote siguiente: van juntos)
        m.dx = Math.max(-1, Math.min(1, inp.dx + m.empuja)); m.usoDx = true;
      }
    }
    if (m.tipo !== 'super') m.vy = Math.min(VMAX, m.vy + G * PASO);
    m.y += m.vy * PASO;
    if (m.vy < 0 && m.tipo === 'super') {
      if (m.y <= m.tope) { coscorron(m); if (m.estado !== 'juego') return; }
      else if (m.fila > m.filaAp && m.y <= sup(m.fila - 1)) {
        m.fila--; entrar(m); if (m.estado !== 'juego') return;
        if (m.quiere) girar(m, m.quiere);
      }
    }
    if (m.vy >= 0 && m.dx === null) m.dx = m.empuja;   // sin decidir en lo más alto: recto, o a donde lleve la cinta
    moverLado(m);
    if (m.estado !== 'juego') return;
    while (m.vy > 0 && m.y >= sup(m.fila)) {
      if (m.mov) { m.mov.n = m.mov.de; moverLado(m); if (m.estado !== 'juego') return; }
      if (pisa(m, m.col, m.fila)) { aterrizar(m); return; }
      if (++m.fila >= m.filas) { m.fila = m.filas - 1; morir(m, 'caida'); return; }
      entrar(m); if (m.estado !== 'juego') return;
    }
  }

  // ---------- Jugar por jugadas (bot, comprobador, editor) ----------
  /** Una jugada: { dx, up, k }. Sin «up», bote normal (dx: a qué lado). Con «up», supersalto: dx 0 es hasta el techo; si no,
   *  gira a ese lado k filas más arriba (k ≥ 1; k = 0, solo si hay techo justo encima). */
  function bote(m, j, pulsa) {
    let gastada = false;
    do {
      const alto = m.fila0 - m.fila, dx = gastada || m.enSuelo && j.up ? 0 : !j.up ? j.dx : alto >= (j.k > 1 ? j.k : 0) && (pulsa ? pulsa(m) : true) ? j.dx : 0;
      paso(m, { up: j.up && !m.usado, dx });
      if (m.usoDx) gastada = true;
    } while (m.estado === 'juego' && !m.enSuelo);
    return m.estado;
  }
  function jugadas(m) {
    const s = pisa(m, m.col, m.fila), t = SUELOS[s], l = [];
    if (t.echa || (t.id === 'hielo' && m.ult)) return [{ dx: 0, up: false }];
    if (t.id !== 'cojin') for (const dx of t.id === 'pegajosa' ? [1, -1] : [0, 1, -1]) l.push({ dx, up: false });
    if (s === '#' || m.sinSuper) return l;
    calcularTecho(m); const kmax = m.fila - m.filaAp; m.filaAp = m.fila; m.tope = null;
    l.push({ dx: 0, up: true });
    if (!kmax && t.id === 'cojin') l.push({ dx: 1, up: true, k: 0 }, { dx: -1, up: true, k: 0 });
    for (let k = 1; k <= kmax; k++) l.push({ dx: 1, up: true, k }, { dx: -1, up: true, k });
    return l;
  }
  function clonar(m) {
    return { ...m, ev: [], mov: null, golpes: { ...m.golpes }, suelo: m.suelo.map(l => l.slice()), barras: m.barras.map(l => l.slice()), objetos: m.objetos.map(o => ({ ...o })), utiles: m.utiles.map(o => ({ ...o })) };
  }
  /** Todo lo que distingue dos situaciones con la pelota en el suelo (sin las herramientas que ya no sirven de nada). */
  function huella(m) {
    const suelo = m.suelo.map(l => l.join('')).join(''), barras = m.barras.map(l => l.join('')).join('');
    const sirve = { k: /[123]/.test(barras), m: suelo.includes('#'), w: suelo.includes('F') };
    return [m.col, m.fila, pisa(m, m.col, m.fila) === '*' ? m.ult : 0, m.sinSuper ? 1 : 0, sirve.k ? m.llaves : 0, sirve.m ? m.martillos : 0, sirve.w ? m.gotas : 0,
      m.objetos.map(o => o.x === 'v' ? '' : +o.hay).join(''), m.utiles.map(o => sirve[o.x] ? +o.hay : '').join(''), suelo, barras, Object.keys(m.golpes).join('/')].join('|');
  }

  /** Recorre en anchura todas las situaciones posibles, jugando con este mismo motor. Da la solución con menos botes.
   *  completo: sigue hasta agotar (o hasta «max») y cuenta desde cuántas situaciones ya no se puede ganar. */
  function resolver(nivel, { max = 150000, completo = false } = {}) {
    const m0 = crear(nivel), nodos = [{ m: m0, de: -1, j: null }], ya = new Map([[huella(m0), 0]]), previos = [[]], ganan = [];
    let solucion = null, muertes = 0, cortado = false;
    for (let i = 0; i < nodos.length && !(solucion && !completo); i++) {
      if (nodos.length > max) { cortado = true; break; }
      for (const j of jugadas(nodos[i].m)) {
        const m = clonar(nodos[i].m), r = bote(m, j);
        if (r === 'muere') { muertes++; continue; }
        if (r === 'gana') {
          ganan.push(i);
          if (!solucion) { solucion = [j]; for (let k = i; nodos[k].j; k = nodos[k].de) solucion.unshift(nodos[k].j); }
          continue;
        }
        const h = huella(m), v = ya.get(h);
        if (v !== undefined) { if (completo) previos[v].push(i); continue; }
        ya.set(h, nodos.length); if (completo) previos.push([i]); nodos.push({ m, de: i, j });
      }
      nodos[i].m = null;
    }
    const r = { ok: !!solucion, solucion, situaciones: nodos.length, muertes, cortado };
    if (completo && !cortado) {
      const vivos = new Set(ganan), cola = [...vivos];
      while (cola.length) for (const p of previos[cola.pop()]) if (!vivos.has(p)) { vivos.add(p); cola.push(p); }
      r.perdidas = nodos.length - vivos.size;
    }
    return r;
  }
  /** Para pantallas enormes: primero mira lo que más cerca está de recogerlo todo. Encuentra solución mucho antes, pero sin
   *  garantizar que sea la de menos botes. */
  function resolverRapido(nivel, { max = 150000, peso = 4 } = {}) {
    const m0 = crear(nivel), ya = new Set([huella(m0)]), cubos = [];
    const mete = n => (cubos[n.g + peso * n.m.faltan] ??= []).push(n);
    mete({ m: m0, g: 0, de: null, j: null });
    for (let c = 0; c < cubos.length;) {
      const n = cubos[c]?.shift(); if (!n) { c++; continue; }
      for (const j of jugadas(n.m)) {
        const m = clonar(n.m), r = bote(m, j);
        if (r === 'gana') { const s = [j]; for (let k = n; k.j; k = k.de) s.unshift(k.j); return { ok: true, solucion: s, situaciones: ya.size, aprox: true }; }
        if (r === 'muere') continue;
        const h = huella(m); if (ya.has(h)) continue;
        if (ya.size >= max) return { ok: false, solucion: null, situaciones: ya.size, cortado: true };
        ya.add(h); const s = { m, g: n.g + 1, de: n, j }, i = s.g + peso * m.faltan; mete(s); if (i < c) c = i;
      }
      n.m = null;
    }
    return { ok: false, solucion: null, situaciones: ya.size };
  }
  const textoJugada = j => (j.up ? '↑' + (j.dx && j.k > 1 ? j.k : '') : '') + (j.dx < 0 ? '←' : j.dx > 0 ? '→' : j.up ? '' : '·');

  const Bumpy = { W, H, R, GROSOR, VISTA, PASO, ALTO, SUELOS, BARRAS, COSAS, CAMPOS, RESERVADOS, cx, sup, revisar, crear, colocar, paso, bote, jugadas, clonar, huella, pisa, ladrillo, resolver, resolverRapido, textoJugada };
  if (typeof module !== 'undefined' && module.exports) module.exports = Bumpy; else raiz.Bumpy = Object.assign(raiz.Bumpy || {}, Bumpy);
})(typeof window !== 'undefined' ? window : globalThis);
