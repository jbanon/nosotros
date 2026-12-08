// Problemas de ajedrez: tablero blanco y azul, reglas completas (jaque, enroque, al paso, coronación) y problemas de mate en 1, 2 y 3.
// Las jugadas del problema (UCI) vienen del servidor: la primera es del rival y deja la posición; después alternan las nuestras y sus respuestas.
// En los de mate se acepta la jugada del problema o cualquier otra que dé jaque mate; en los de ganar material, la jugada del problema. Lo resuelto se apunta en el servidor (POST Resuelto).
(() => {
  const raiz = document.getElementById('aj');
  if (!raiz) return;
  const D = JSON.parse(document.getElementById('aj-datos').textContent);
  const $ = id => document.getElementById(id);
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';

  const { NOMBRE, blanca, color, desdeFen, rey, enJaque, legales, jugar, hayMate, uci, buscaUci, perft } = window.ajedrezMotor;
  window.ajedrez = { desdeFen, legales, jugar, hayMate, uci, perft };   // para las pruebas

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
