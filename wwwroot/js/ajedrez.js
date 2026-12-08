// Problemas de ajedrez: tablero blanco y azul, reglas completas (jaque, enroque, al paso, coronación) y problemas de mate en 1, 2 y 3.
// Las jugadas del problema (UCI) vienen del servidor: la primera es del rival y deja la posición; después alternan las nuestras y sus respuestas.
// En los de mate se acepta la jugada del problema o cualquier otra que dé jaque mate; en los de ganar material, la jugada del problema. Lo resuelto se apunta en el servidor (POST Resuelto).
(() => {
  const raiz = document.getElementById('aj');
  if (!raiz) return;
  const D = JSON.parse(document.getElementById('aj-datos').textContent);
  const $ = id => document.getElementById(id);
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';

  // ======================= Motor =======================
  // Casillas 0..63 como en un FEN: 0 = a8, 7 = h8, 56 = a1, 63 = h1. Piezas: mayúsculas blancas, minúsculas negras.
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
  window.ajedrez = { desdeFen, legales, jugar, hayMate, uci, perft: (s, n) => n === 0 ? 1 : legales(s).reduce((a, m) => a + (n === 1 ? 1 : window.ajedrez.perft(jugar(s, m), n - 1)), 0) };   // para las pruebas

  // ======================= Partida =======================
  const GLIFO = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const TXT = '︎';   // glifo de texto, no emoji
  const tablero = $('aj-tablero'), msg = $('aj-mensaje'), turno = $('aj-turno');
  const voltear = !D.blancas;   // el que resuelve juega siempre desde abajo
  let S = null, idx = 0, sel = -1, destinos = [], ultima = null, errores = 0, pistas = 0, bloqueado = true, resuelto = false;

  function crear() {
    tablero.innerHTML = '';
    for (let k = 0; k < 64; k++) {
      const i = voltear ? 63 - k : k, f = Math.floor(i / 8), c = i % 8;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i;
      b.className = 'aj-c ' + ((f + c) % 2 ? 'osc' : 'cla');
      b.setAttribute('aria-label', NOMBRE(i));
      if (k % 8 === 0) { const r = document.createElement('i'); r.className = 'aj-rango'; r.textContent = 8 - f; b.appendChild(r); }
      if (k >= 56) { const a = document.createElement('i'); a.className = 'aj-archivo'; a.textContent = 'abcdefgh'[c]; b.appendChild(a); }
      tablero.appendChild(b);
    }
  }
  function pinta() {
    const r = enJaque(S, S.t) ? rey(S, S.t) : -1;
    tablero.querySelectorAll('.aj-c').forEach(el => {
      const i = +el.dataset.i, p = S.b[i];
      el.classList.toggle('sel', i === sel);
      el.classList.toggle('dest', destinos.some(m => m.t === i));
      el.classList.toggle('captura', destinos.some(m => m.t === i) && !!p);
      el.classList.toggle('ultima', !!ultima && (i === ultima.f || i === ultima.t));
      el.classList.toggle('jaque', i === r);
      el.classList.toggle('pista', i === pistaCasilla.de || i === pistaCasilla.a);
      let pz = el.querySelector('.aj-p');
      if (p) {
        if (!pz) { pz = document.createElement('span'); el.insertBefore(pz, el.firstChild); }
        pz.className = 'aj-p ' + (blanca(p) ? 'bl' : 'ne');
        pz.textContent = GLIFO[p.toLowerCase()] + TXT;
      } else if (pz) pz.remove();
    });
    const nuestroTurno = S.t === (D.blancas ? 'w' : 'b');
    turno.textContent = resuelto ? 'Resuelto' : `${D.blancas ? 'Juegan blancas' : 'Juegan negras'} · ${D.tipo === 'mate' ? 'mate en ' + D.mates : 'gana material'}`;
    turno.classList.toggle('esperando', !nuestroTurno && !resuelto);
  }
  let pistaCasilla = { de: -1, a: -1 };
  const dilo = (t, tipo) => { msg.textContent = t || ''; msg.className = 'aj-mensaje ' + (tipo || ''); };

  function empezar() {
    S = desdeFen(D.fen); idx = 0; sel = -1; destinos = []; ultima = null; errores = 0; pistas = 0; pistaCasilla = { de: -1, a: -1 }; bloqueado = true; resuelto = false;
    crear(); pinta(); dilo('Mira lo que acaba de jugar el rival…');
    setTimeout(() => { jugarUci(D.jugadas[0]); idx = 1; bloqueado = false; dilo(D.tipo === 'mate' ? 'Tu turno: encuentra el mate.' : 'Tu turno: ¿cómo ganas una pieza?'); }, 700);
  }
  function jugarUci(u) {
    const m = buscaUci(S, u); if (!m) return null;
    S = jugar(S, m); ultima = m; sel = -1; destinos = []; pistaCasilla = { de: -1, a: -1 }; pinta();
    return m;
  }

  tablero.addEventListener('click', e => {
    const el = e.target.closest('.aj-c'); if (!el || bloqueado || resuelto) return;
    const i = +el.dataset.i, p = S.b[i], nuestro = S.t === (D.blancas ? 'w' : 'b');
    if (!nuestro) return;
    const ir = destinos.filter(m => m.t === i);
    if (sel >= 0 && ir.length) { intenta(ir); return; }
    if (p && color(p) === S.t) { sel = i; destinos = legales(S).filter(m => m.f === i); }
    else { sel = -1; destinos = []; }
    pinta();
  });

  // Coronación: si hay varias piezas posibles, se pregunta cuál
  function intenta(cands) {
    if (cands.length === 1) return mueve(cands[0]);
    const cj = $('aj-promo'); cj.hidden = false; cj.innerHTML = '<p>Corona con…</p>';
    for (const m of cands) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'aj-promo-b ' + (D.blancas ? 'bl' : 'ne'); b.textContent = GLIFO[m.p] + TXT;
      b.addEventListener('click', () => { cj.hidden = true; mueve(m); }); cj.appendChild(b);
    }
  }

  function mueve(m) {
    const antes = S, tras = jugar(S, m), esperada = D.jugadas[idx];
    const acierta = uci(m) === esperada || (D.tipo === 'mate' && hayMate(tras));
    if (!acierta) {
      errores++; bloqueado = true;
      const el = tablero.querySelector(`.aj-c[data-i="${m.t}"]`); el?.classList.add('mal');
      dilo(errores >= 3 ? 'Esa no. Si te atascas, pulsa «Una pista».' : 'Esa no es. Prueba otra.', 'mal');
      setTimeout(() => { el?.classList.remove('mal'); sel = -1; destinos = []; bloqueado = false; pinta(); }, 650);
      return;
    }
    S = tras; ultima = m; sel = -1; destinos = []; pistaCasilla = { de: -1, a: -1 }; pinta();
    if ((D.tipo === 'mate' && hayMate(S)) || idx + 1 >= D.jugadas.length) { acabar(); return; }
    // respuesta del rival y siguiente turno
    bloqueado = true; dilo('¡Bien! Mira cómo responde…', 'bien');
    setTimeout(() => { jugarUci(D.jugadas[idx + 1]); idx += 2; bloqueado = false; dilo('Sigue: ¿cuál es la siguiente?'); }, 750);
  }

  $('aj-pista').addEventListener('click', () => {
    if (bloqueado || resuelto) return;
    const esperada = buscaUci(S, D.jugadas[idx]); if (!esperada) return;
    pistas++;
    pistaCasilla = { de: esperada.f, a: pistas >= 2 ? esperada.t : -1 };
    dilo(pistas >= 2 ? 'Esa pieza, a esa casilla.' : 'Mueve la pieza que brilla.', 'bien'); pinta();
  });
  $('aj-reiniciar').addEventListener('click', () => { if (!resuelto) empezar(); else location.reload(); });

  // Fin: confeti, mensaje y apuntarlo en el servidor (puede traer la tirada del dado)
  async function acabar() {
    resuelto = true; bloqueado = true; pinta(); dilo('');
    confeti();
    const final = $('aj-fin'); final.hidden = false;
    if (D.tipo !== 'mate') { $('aj-fin-ico').textContent = '♞'; $('aj-fin-titulo').textContent = '¡Pieza ganada!'; }
    $('aj-fin-txt').textContent = errores === 0 && pistas === 0 ? '¡A la primera y sin ayuda! Eso es ojo de gran maestra.' : errores + pistas <= 2 ? '¡Muy bien! Casi sin tropiezos.' : '¡Lo has conseguido! Lo importante es que el rey no se escapa.';
    try {
      const r = await fetch(`/Juegos/Ajedrez/${D.id}?handler=Resuelto&id=${D.id}`, { method: 'POST', headers: { 'RequestVerificationToken': token } });
      if (r.ok) {
        const j = await r.json();
        if (j.siguiente) $('aj-sig').href = '/Juegos/Ajedrez/' + j.siguiente; else { $('aj-sig').textContent = 'Ver todos'; $('aj-sig').href = '/Juegos/Ajedrez'; }
        if (j.dado) setTimeout(() => window.dadoBriska?.(j.dado), 1800);
      }
    } catch { }
  }
  function confeti() {
    const colores = ['#38bdf8', '#7dd3fc', '#ffffff', '#2563eb', '#a5f3fc', '#fde047'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  empezar();
})();
