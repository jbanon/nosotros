// Reglas del ajedrez (jaque, enroque, al paso, coronación) para el navegador: las usan los problemas (js/ajedrez.js) y las partidas con reloj (js/jaque.js).
// Casillas 0..63 como en un FEN: 0 = a8, 7 = h8, 56 = a1, 63 = h1. Piezas: mayúsculas blancas, minúsculas negras. En el servidor, lo mismo en Services/AjedrezMotor.cs.
(() => {
  const NOMBRE = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  const SQ = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
  const blanca = p => p !== '' && p === p.toUpperCase();
  const color = p => (p === '' ? '' : blanca(p) ? 'w' : 'b');
  function desdeFen(fen) {
    const [pos, t, en, ep] = fen.split(' '), b = [];
    for (const c of pos) { if (c === '/') continue; if (/\d/.test(c)) for (let k = 0; k < +c; k++) b.push(''); else b.push(c); }
    return { b, t, en: en === '-' ? '' : en, ep: ep && ep !== '-' ? SQ(ep) : -1 };
  }
  const copia = s => ({ b: s.b.slice(), t: s.t, en: s.en, ep: s.ep });
  const CAB = [[-1, -2], [-2, -1], [-2, 1], [-1, 2], [1, 2], [2, 1], [2, -1], [1, -2]];
  const REY = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], RECTA = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  // ¿Está la casilla «sq» atacada por las piezas del color «por»?
  function atacada(s, sq, por) {
    const f = Math.floor(sq / 8), c = sq % 8, b = s.b, mia = por === 'w';
    const pe = mia ? 'P' : 'p', ca = mia ? 'N' : 'n', al = mia ? 'B' : 'b', to = mia ? 'R' : 'r', da = mia ? 'Q' : 'q', re = mia ? 'K' : 'k';
    const pf = f + (mia ? 1 : -1);   // un peón blanco ataca hacia arriba: viene desde la fila de abajo
    for (const dc of [-1, 1]) if (pf >= 0 && pf < 8 && c + dc >= 0 && c + dc < 8 && b[pf * 8 + c + dc] === pe) return true;
    for (const [df, dc] of CAB) { const ff = f + df, cc = c + dc; if (ff >= 0 && ff < 8 && cc >= 0 && cc < 8 && b[ff * 8 + cc] === ca) return true; }
    for (const [df, dc] of REY) { const ff = f + df, cc = c + dc; if (ff >= 0 && ff < 8 && cc >= 0 && cc < 8 && b[ff * 8 + cc] === re) return true; }
    for (const [dirs, a, q] of [[DIAG, al, da], [RECTA, to, da]])
      for (const [df, dc] of dirs) {
        let ff = f + df, cc = c + dc;
        while (ff >= 0 && ff < 8 && cc >= 0 && cc < 8) { const p = b[ff * 8 + cc]; if (p) { if (p === a || p === q) return true; break; } ff += df; cc += dc; }
      }
    return false;
  }
  const rey = (s, col) => s.b.indexOf(col === 'w' ? 'K' : 'k');
  const enJaque = (s, col) => atacada(s, rey(s, col), col === 'w' ? 'b' : 'w');

  function pseudo(s) {
    const mv = [], b = s.b, col = s.t, mio = col === 'w';
    const push = (f, t, extra) => mv.push({ f, t, ...extra });
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || color(p) !== col) continue;
      const f = Math.floor(i / 8), c = i % 8, tipo = p.toLowerCase();
      if (tipo === 'p') {
        const d = mio ? -1 : 1, ini = mio ? 6 : 1, ult = mio ? 0 : 7, f1 = f + d;
        const corona = (t) => { if (Math.floor(t / 8) === ult) for (const q of 'qrbn') push(i, t, { p: q }); else push(i, t); };
        if (f1 >= 0 && f1 < 8 && !b[f1 * 8 + c]) {
          corona(f1 * 8 + c);
          if (f === ini && !b[(f + 2 * d) * 8 + c]) push(i, (f + 2 * d) * 8 + c, { doble: true });
        }
        for (const dc of [-1, 1]) {
          const cc = c + dc; if (cc < 0 || cc > 7 || f1 < 0 || f1 > 7) continue;
          const t = f1 * 8 + cc;
          if (b[t] && color(b[t]) !== col) corona(t);
          else if (t === s.ep) push(i, t, { alPaso: true });
        }
      } else if (tipo === 'n' || tipo === 'k') {
        for (const [df, dc] of tipo === 'n' ? CAB : REY) {
          const ff = f + df, cc = c + dc; if (ff < 0 || ff > 7 || cc < 0 || cc > 7) continue;
          const t = ff * 8 + cc; if (!b[t] || color(b[t]) !== col) push(i, t);
        }
        if (tipo === 'k') {   // enroque
          const fila = mio ? 7 : 0, cor = mio ? ['K', 'Q'] : ['k', 'q'], enemigo = mio ? 'b' : 'w';
          if (i === fila * 8 + 4 && !atacada(s, i, enemigo)) {
            if (s.en.includes(cor[0]) && !b[fila * 8 + 5] && !b[fila * 8 + 6] && b[fila * 8 + 7] === (mio ? 'R' : 'r') && !atacada(s, fila * 8 + 5, enemigo) && !atacada(s, fila * 8 + 6, enemigo)) push(i, fila * 8 + 6, { enroque: 'c' });
            if (s.en.includes(cor[1]) && !b[fila * 8 + 3] && !b[fila * 8 + 2] && !b[fila * 8 + 1] && b[fila * 8] === (mio ? 'R' : 'r') && !atacada(s, fila * 8 + 3, enemigo) && !atacada(s, fila * 8 + 2, enemigo)) push(i, fila * 8 + 2, { enroque: 'l' });
          }
        }
      } else {
        const dirs = tipo === 'b' ? DIAG : tipo === 'r' ? RECTA : DIAG.concat(RECTA);
        for (const [df, dc] of dirs) {
          let ff = f + df, cc = c + dc;
          while (ff >= 0 && ff < 8 && cc >= 0 && cc < 8) {
            const t = ff * 8 + cc;
            if (!b[t]) push(i, t); else { if (color(b[t]) !== col) push(i, t); break; }
            ff += df; cc += dc;
          }
        }
      }
    }
    return mv;
  }
  function jugar(s, m) {
    const n = copia(s), b = n.b, p = b[m.f], col = s.t;
    b[m.t] = m.p ? (col === 'w' ? m.p.toUpperCase() : m.p) : p; b[m.f] = '';
    if (m.alPaso) b[m.t + (col === 'w' ? 8 : -8)] = '';
    if (m.enroque === 'c') { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = ''; }
    if (m.enroque === 'l') { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = ''; }
    n.ep = m.doble ? (m.f + m.t) / 2 : -1;
    let en = s.en === '-' ? '' : s.en;
    const quita = c => { en = en.replace(c, ''); };
    if (p === 'K') { quita('K'); quita('Q'); } if (p === 'k') { quita('k'); quita('q'); }
    for (const [sq, c] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.f === sq || m.t === sq) quita(c);
    n.en = en; n.t = col === 'w' ? 'b' : 'w';
    return n;
  }
  const legales = s => pseudo(s).filter(m => !enJaque(jugar(s, m), s.t));
  const hayMate = s => enJaque(s, s.t) && legales(s).length === 0;
  const uci = m => NOMBRE(m.f) + NOMBRE(m.t) + (m.p || '');
  const buscaUci = (s, u) => legales(s).find(m => uci(m) === u);
  const perft = (s, n) => n === 0 ? 1 : legales(s).reduce((a, m) => a + (n === 1 ? 1 : perft(jugar(s, m), n - 1)), 0);
  window.ajedrezMotor = { NOMBRE, SQ, blanca, color, desdeFen, copia, atacada, rey, enJaque, legales, jugar, hayMate, uci, buscaUci, perft };
})();
