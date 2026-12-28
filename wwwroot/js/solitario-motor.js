// Solitario (Klondike): motor puro, sin DOM. Lo usan el juego (solitario.js), el solucionador y las pruebas (tools/solitario, con node).
// Carta: 0..51. Palo = c/13 (0 picas, 1 corazones, 2 tréboles, 3 rombos: los impares son rojos); valor = c%13 (0 = as, 12 = rey).
// Estado: { semilla, roba (1|3), mazo, desc (descarte; la de arriba es la última), abanico (cuántas del descarte se ven),
// bases[4] (una por palo), col[7] { o: boca abajo, v: boca arriba }, movs }.
// Jugadas: { robar: true } · { de: 'd'|'t0'..'t6'|'b0'..'b3', a: 't0'..'t6'|'b0'..'b3', n } (n = cartas, solo de columna a columna).
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.SolitarioMotor = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const palo = c => c / 13 | 0, valor = c => c % 13, roja = c => palo(c) % 2 === 1;

  function azar(semilla) {
    let a = semilla >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function baraja(semilla) {
    const r = azar(semilla), b = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
  /** Reparto de una semilla: la misma da las mismas cartas en cualquier móvil. */
  function crear(semilla, roba = 1) {
    const b = baraja(semilla), col = [];
    for (let i = 0; i < 7; i++) { const c = b.splice(0, i + 1); col.push({ o: c.slice(0, i), v: c.slice(i) }); }
    return { semilla, roba: roba === 3 ? 3 : 1, mazo: b, desc: [], abanico: 0, bases: [[], [], [], []], col, movs: 0 };
  }
  const clonar = s => ({
    semilla: s.semilla, roba: s.roba, mazo: s.mazo.slice(), desc: s.desc.slice(), abanico: s.abanico, movs: s.movs,
    bases: s.bases.map(b => b.slice()), col: s.col.map(c => ({ o: c.o.slice(), v: c.v.slice() })),
  });

  const cabeEnBase = (s, c) => s.bases[palo(c)].length === valor(c);
  function cabeEnColumna(s, c, i) {
    const k = s.col[i];
    if (k.v.length === 0) return k.o.length === 0 && valor(c) === 12;
    const d = k.v[k.v.length - 1];
    return roja(d) !== roja(c) && valor(d) === valor(c) + 1;
  }
  const num = z => +z.slice(1);
  /** Las cartas que se moverían (de abajo arriba) o null si de ahí no se pueden coger n. */
  function cartas(s, de, n = 1) {
    if (de === 'd') return n === 1 && s.desc.length ? [s.desc[s.desc.length - 1]] : null;
    if (de[0] === 'b') { const b = s.bases[num(de)]; return n === 1 && b.length ? [b[b.length - 1]] : null; }
    const v = s.col[num(de)].v;
    return n >= 1 && n <= v.length ? v.slice(v.length - n) : null;
  }
  function vale(s, m) {
    if (m.robar) return s.mazo.length + s.desc.length > 0;
    if (m.de === m.a) return false;
    const c = cartas(s, m.de, m.n || 1);
    if (!c) return false;
    if (m.a[0] === 'b') return c.length === 1 && num(m.a) === palo(c[0]) && cabeEnBase(s, c[0]) && m.de[0] !== 'b';
    return m.a[0] === 't' && cabeEnColumna(s, c[0], num(m.a));
  }
  /** Aplica la jugada sobre s. Devuelve false (sin tocar nada) si no vale. Al destapar una columna, la carta se da la vuelta sola. */
  function mueve(s, m) {
    if (!vale(s, m)) return false;
    s.movs++;
    if (m.robar) {
      if (!s.mazo.length) { s.mazo = s.desc.reverse(); s.desc = []; s.abanico = 0; return true; }   // vuelta al mazo, en el mismo orden
      const n = Math.min(s.roba, s.mazo.length);
      for (let i = 0; i < n; i++) s.desc.push(s.mazo.pop());
      s.abanico = n;
      return true;
    }
    const n = m.n || 1;
    let c;
    if (m.de === 'd') { c = [s.desc.pop()]; s.abanico = s.desc.length ? Math.max(1, s.abanico - 1) : 0; }
    else if (m.de[0] === 'b') c = [s.bases[num(m.de)].pop()];
    else { const k = s.col[num(m.de)]; c = k.v.splice(k.v.length - n, n); if (!k.v.length && k.o.length) k.v.push(k.o.pop()); }
    if (m.a[0] === 'b') s.bases[num(m.a)].push(c[0]); else s.col[num(m.a)].v.push(...c);
    return true;
  }
  const ganada = s => s.bases.every(b => b.length === 13);
  const destapada = s => s.col.every(c => !c.o.length);

  /** A dónde manda un toque: a su base si cabe; si no, a la mejor columna. null si no hay sitio. */
  function destino(s, de, n = 1) {
    const c = cartas(s, de, n);
    if (!c) return null;
    if (n === 1 && vale(s, { de, a: 'b' + palo(c[0]) })) return { de, a: 'b' + palo(c[0]) };
    const libres = [];
    for (let i = 0; i < 7; i++) if (vale(s, { de, a: 't' + i, n })) libres.push(i);
    if (!libres.length) return null;
    // primero sobre otra carta; un rey al hueco, el primero que haya (si ya está al fondo de su columna, moverlo no sirve de nada)
    const sobre = libres.find(i => s.col[i].v.length);
    if (sobre !== undefined) return { de, a: 't' + sobre, n };
    if (de[0] === 't') { const k = s.col[num(de)]; if (!k.o.length && n === k.v.length) return null; }
    return { de, a: 't' + libres[0], n };
  }

  /** ¿Sirve de algo esta jugada de columna a columna? (destapa, vacía o libera una carta que sube a su base). */
  function util(s, i, n) {
    const k = s.col[i];
    if (n === k.v.length) return k.o.length > 0 || valor(k.v[0]) !== 12;
    return cabeEnBase(s, k.v[k.v.length - n - 1]);
  }
  /** Una jugada que merece la pena, o null si no queda ninguna (ni robando hasta dar la vuelta al mazo). */
  function pista(s) {
    for (let i = 0; i < 7; i++) { const v = s.col[i].v; if (v.length && vale(s, { de: 't' + i, a: 'b' + palo(v[v.length - 1]) })) return { de: 't' + i, a: 'b' + palo(v[v.length - 1]) }; }
    const enColumnas = [];
    for (let i = 0; i < 7; i++)
      for (let n = s.col[i].v.length; n >= 1; n--) {
        if (!util(s, i, n)) continue;
        for (let j = 0; j < 7; j++) if (vale(s, { de: 't' + i, a: 't' + j, n })) enColumnas.push({ m: { de: 't' + i, a: 't' + j, n }, tapadas: s.col[i].o.length });
      }
    if (enColumnas.length) return enColumnas.sort((a, b) => b.tapadas - a.tapadas)[0].m;
    const d = destino(s, 'd');
    if (d) return d;
    // ¿sale algo jugable si se sigue robando?
    const t = clonar(s), vueltas = Math.ceil((s.mazo.length + s.desc.length) / s.roba) + 2;
    for (let k = 0; k < vueltas; k++) {
      if (!mueve(t, { robar: true })) break;
      if (t.desc.length && destino(t, 'd')) return { robar: true };
    }
    return null;
  }

  /** Con todo destapado, las jugadas que terminan la partida solas (robando si hace falta), o null si así no se acaba. */
  function autocompletar(s) {
    if (ganada(s) || !destapada(s)) return null;
    const t = clonar(s), lista = [];
    let secas = 0;
    while (!ganada(t) && secas <= t.mazo.length + t.desc.length + 1) {
      let m = null;
      for (const de of ['d', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
        const c = cartas(t, de);
        if (c && vale(t, { de, a: 'b' + palo(c[0]) })) { m = { de, a: 'b' + palo(c[0]) }; break; }
      }
      if (m) secas = 0; else { m = { robar: true }; secas++; }
      if (!mueve(t, m)) return null;
      lista.push(m);
    }
    return ganada(t) ? lista : null;
  }

  return { palo, valor, roja, baraja, crear, clonar, cartas, vale, mueve, ganada, destapada, destino, pista, autocompletar };
});
