// Ajedrez con reloj entre dos móviles. El servidor (Services/Jaque.cs) es el árbitro: valida cada jugada, lleva los relojes y decide el final.
// Aquí se pinta su "estado" (SSE), se mueve con el motor común (js/ajedrez-motor.js) y la jugada se ve al instante mientras el servidor la confirma.
(() => {
  const R = document.getElementById('jq');
  if (!R) return;
  const $ = id => document.getElementById(id);
  const A = window.ajedrezMotor;
  const YO = +R.dataset.yo;
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';
  const post = (h, cuerpo) => fetch('/Juegos/Jaque?handler=' + h, { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: cuerpo ? JSON.stringify(cuerpo) : null }).catch(() => { });
  const enviar = m => post('Enviar', m);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const GLIFO = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, TXT = '︎';
  const FIG = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' };
  const VALOR = { p: 1, n: 3, b: 3, r: 5, q: 9 }, INICIO = { p: 8, n: 2, b: 2, r: 2, q: 1 };

  let E = null, recibido = 0;          // último estado del servidor y cuándo llegó (para los relojes)
  let S = null, ultima = null;         // posición que se pinta (la del servidor o la nuestra sin confirmar)
  let sel = -1, destinos = [], pendiente = null, volteado = null, faseVista = null, nVisto = -1, partidaVista = -1;

  // ---------- Sonido ----------
  let mudo = false; try { mudo = localStorage.getItem('jaque-mudo') === '1'; } catch { }
  let ac = null;
  function son(notas) {
    if (mudo) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      let t = ac.currentTime;
      for (const [f, d, tipo] of notas) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = tipo || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .8;
      }
    } catch { }
  }
  const sMueve = () => son([[520, .07]]), sCome = () => son([[300, .1, 'square']]), sJaque = () => son([[880, .08], [660, .12]]);
  const sFin = gana => son(gana ? [[523, .14], [659, .14], [784, .14], [1046, .3]] : [[440, .2], [370, .3]]);
  const sTic = () => son([[1200, .03, 'sine']]);
  const pintaMudo = () => { $('jq-mudo').textContent = mudo ? '🔇' : '🔊'; };
  $('jq-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('jaque-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  pintaMudo();

  // ---------- Ayudas ----------
  const otro = () => E?.jugadores.find(j => j.id !== YO);
  const miColor = () => E?.color;
  const nombreDe = col => (col === 'w' ? E.blancas : E.negras)?.nombre || '…';
  const idDe = col => (col === 'w' ? E.blancas : E.negras)?.id;
  const jugando = () => E?.fase === 'juego';
  function restante(col) {
    if (!E) return 0;
    let ms = E.reloj[col];
    if (E.reloj.corre === col) ms -= performance.now() - recibido;
    return Math.max(0, ms);
  }
  function formato(ms) {
    if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);
    const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  const figuras = san => san.replace(/[KQRBN]/g, c => FIG[c] + TXT);

  // ---------- Tablero ----------
  const tablero = $('jq-tablero');
  function crear(voltear) {
    tablero.innerHTML = '';
    for (let k = 0; k < 64; k++) {
      const i = voltear ? 63 - k : k, f = Math.floor(i / 8), c = i % 8;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i;
      b.className = 'aj-c ' + ((f + c) % 2 ? 'osc' : 'cla');
      b.setAttribute('aria-label', A.NOMBRE(i));
      if (k % 8 === 0) { const r = document.createElement('i'); r.className = 'aj-rango'; r.textContent = 8 - f; b.appendChild(r); }
      if (k >= 56) { const a = document.createElement('i'); a.className = 'aj-archivo'; a.textContent = 'abcdefgh'[c]; b.appendChild(a); }
      tablero.appendChild(b);
    }
    volteado = voltear;
  }
  function pintaTablero() {
    if (!S) return;
    const r = A.enJaque(S, S.t) ? A.rey(S, S.t) : -1;
    tablero.classList.toggle('mio', puedoMover());
    tablero.querySelectorAll('.aj-c').forEach(el => {
      const i = +el.dataset.i, p = S.b[i];
      el.classList.toggle('sel', i === sel);
      el.classList.toggle('dest', destinos.some(m => m.t === i));
      el.classList.toggle('captura', destinos.some(m => m.t === i) && !!p);
      el.classList.toggle('ultima', !!ultima && (i === ultima.f || i === ultima.t));
      el.classList.toggle('jaque', i === r);
      let pz = el.querySelector('.aj-p');
      if (p) {
        if (!pz) { pz = document.createElement('span'); el.insertBefore(pz, el.firstChild); }
        pz.className = 'aj-p ' + (A.blanca(p) ? 'bl' : 'ne');
        pz.textContent = GLIFO[p.toLowerCase()] + TXT;
      } else if (pz) pz.remove();
    });
  }
  const puedoMover = () => jugando() && !pendiente && S && S.t === miColor();

  tablero.addEventListener('click', e => {
    const el = e.target.closest('.aj-c'); if (!el || !puedoMover()) return;
    const i = +el.dataset.i, p = S.b[i];
    const ir = destinos.filter(m => m.t === i);
    if (sel >= 0 && ir.length) { intenta(ir); return; }
    if (p && A.color(p) === S.t) { sel = i === sel ? -1 : i; destinos = sel >= 0 ? A.legales(S).filter(m => m.f === i) : []; }
    else { sel = -1; destinos = []; }
    pintaTablero();
  });

  // Coronación: se elige la pieza
  function intenta(cands) {
    if (cands.length === 1) return mueve(cands[0]);
    const cj = $('jq-promo'); cj.hidden = false; cj.innerHTML = '<p>Corona con…</p>';
    for (const m of cands) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'aj-promo-b ' + (miColor() === 'w' ? 'bl' : 'ne'); b.textContent = GLIFO[m.p] + TXT;
      b.addEventListener('click', () => { cj.hidden = true; mueve(m); }); cj.appendChild(b);
    }
    const no = document.createElement('button'); no.type = 'button'; no.className = 'btn pequeno'; no.textContent = 'Cancelar';
    no.addEventListener('click', () => { cj.hidden = true; }); cj.appendChild(no);
  }

  // La jugada se ve ya; el servidor la confirma con el siguiente estado
  function mueve(m) {
    const come = !!S.b[m.t] || m.alPaso, col = S.t;
    // el reloj: paramos el nuestro donde esté y arranca el del otro (el servidor manda los tiempos buenos enseguida)
    E.reloj = { ...E.reloj, [col]: restante(col), corre: col === 'w' ? 'b' : 'w' }; recibido = performance.now();
    S = A.jugar(S, m); ultima = m; sel = -1; destinos = [];
    pendiente = { uci: A.uci(m), n: E.ucis.length, t: Date.now() };
    enviar({ tipo: 'mover', uci: pendiente.uci, n: pendiente.n });
    A.enJaque(S, S.t) ? sJaque() : come ? sCome() : sMueve();
    if (navigator.vibrate) navigator.vibrate(15);
    pinta();
  }

  // ---------- Barras de cada jugador: nombre, piezas comidas y reloj ----------
  function comidas(col) {   // piezas del contrario que ha comido «col»
    const contra = col === 'w' ? 'b' : 'w', hay = { p: 0, n: 0, b: 0, r: 0, q: 0 }; let mat = { w: 0, b: 0 };
    for (const p of S.b) { if (!p || p.toLowerCase() === 'k') continue; const t = p.toLowerCase(); mat[A.color(p)] += VALOR[t]; if (A.color(p) === contra) hay[t]++; }
    let txt = '';
    for (const t of ['q', 'r', 'b', 'n', 'p']) txt += (GLIFO[t] + TXT).repeat(Math.max(0, INICIO[t] - hay[t]));
    const dif = mat[col] - mat[contra];
    return { txt, dif };
  }
  function barra(el, col) {
    const id = idDe(col), j = E.jugadores.find(x => x.id === id), c = comidas(col);
    const corre = E.reloj.corre === col && jugando();
    el.className = 'jq-barra' + (corre ? ' corre' : '') + (id === YO ? ' yo' : '');
    el.innerHTML = `<span class="jq-quien"><i class="jq-ficha ${col === 'w' ? 'bl' : 'ne'}">${GLIFO.k + TXT}</i><b>${esc(nombreDe(col))}${id === YO ? ' (tú)' : ''}</b>`
      + `${j && !j.conectado ? '<small class="jq-off">📡 desconectado</small>' : ''}<small class="jq-comidas">${c.txt}${c.dif > 0 ? ` <em>+${c.dif}</em>` : ''}</small></span>`
      + `<span class="jq-reloj" data-col="${col}">${formato(restante(col))}</span>`;
  }

  // ---------- Pintar el estado ----------
  function pinta() {
    if (!E) return;
    $('jq-cargando').hidden = true;
    const enSala = E.fase === 'espera';
    $('jq-sala').hidden = !enSala; $('jq-juego').hidden = enSala;
    if (enSala) pintaSala(); else pintaJuego();
  }

  function pintaSala() {
    const o = otro(), yo = E.jugadores.find(j => j.id === YO);
    // otras mesas
    const mesas = E.mesas.filter(m => m.n !== E.mesa);
    const cm = $('jq-mesas'); cm.hidden = mesas.length === 0;
    cm.innerHTML = mesas.map(m => {
      const libre = m.jugadores.length === 1 && !m.jugando;
      return `<button type="button" class="jq-mesa" data-n="${m.n}" ${libre ? '' : 'disabled'}>Tablero ${m.n}: ${m.jugadores.map(j => esc(j.nombre)).join(' y ')}${m.jugando ? ' · jugando' : libre ? ' · ¡únete!' : ''}</button>`;
    }).join('');
    const ficha = j => j ? `<span class="jq-persona ${j.listo ? 'listo' : ''}"><b>${esc(j.nombre)}</b><small>${j.listo ? '✓ listo' : 'pensándoselo…'}</small></span>` : '<span class="jq-persona vacia"><b>¿?</b><small>esperando a alguien</small></span>';
    $('jq-gente').innerHTML = ficha(yo) + '<i class="jq-vs">vs</i>' + ficha(o);
    $('jq-ritmos').innerHTML = E.ritmos.map(r => `<button type="button" class="jq-ritmo ${r.id === E.ritmo ? 'activo' : ''}" data-r="${r.id}">${esc(r.nombre)}</button>`).join('');
    const b = $('jq-listo');
    b.textContent = yo?.listo ? (o ? `Esperando a ${o.nombre}… (tocar para cancelar)` : 'Listo · esperando a alguien… (tocar para cancelar)') : '¡Estoy listo!';
    b.classList.toggle('primario', !yo?.listo);
    $('jq-estado-sala').textContent = !o ? 'Para jugar, la otra persona tiene que abrir «Ajedrez con reloj» en su móvil.' : o.listo ? `${o.nombre} está listo. ¡Dale!` : `Elegid el reloj y pulsad «Listo» los dos.`;
  }

  function pintaJuego() {
    const voltear = miColor() === 'b';
    if (volteado !== voltear) crear(voltear);
    barra($('jq-arriba'), voltear ? 'w' : 'b');
    barra($('jq-abajo'), voltear ? 'b' : 'w');
    pintaTablero();
    // lista de jugadas
    const ls = E.sanes; let h = '';
    for (let i = 0; i < ls.length; i += 2) h += `<span><i>${i / 2 + 1}.</i> ${figuras(esc(ls[i]))}${ls[i + 1] ? ' ' + figuras(esc(ls[i + 1])) : ''}</span>`;
    const lj = $('jq-jugadas'); lj.innerHTML = h || '<span class="suave2">Las jugadas aparecerán aquí</span>'; lj.scrollLeft = lj.scrollWidth;
    // turno
    const msg = $('jq-msg');
    if (jugando() && !msg.dataset.aviso) {
      const mio = S.t === miColor();
      msg.className = 'aj-mensaje ' + (mio ? 'bien' : '');
      msg.textContent = (A.enJaque(S, S.t) ? '¡Jaque! ' : '') + (pendiente ? 'Enviando…' : mio ? 'Te toca' : `Le toca a ${otro()?.nombre || '…'}`);
    }
    // ofertas de tablas y botones
    const o = otro();
    $('jq-oferta').hidden = !(jugando() && E.ofrece && E.ofrece !== YO);
    if (o) $('jq-oferta-txt').textContent = `${o.nombre} te ofrece tablas 🤝`;
    const bt = $('jq-tablas'); bt.disabled = E.ofrece === YO; bt.textContent = E.ofrece === YO ? '🤝 Tablas ofrecidas…' : '🤝 Ofrecer tablas';
    $('jq-acciones').hidden = !jugando(); $('jq-emojis').hidden = !o;
    // final
    const fin = E.fase === 'fin';
    $('jq-fin').hidden = !fin;
    if (fin) pintaFin();
  }

  function pintaFin() {
    const r = E.resultado, gano = E.ganador === YO, o = otro();
    $('jq-fin-ico').textContent = r === 'anulada' ? '♟' : r === '½-½' ? '🤝' : gano ? '🏆' : '♚';
    $('jq-fin-titulo').textContent = r === 'anulada' ? 'Partida anulada' : r === '½-½' ? 'Tablas' : gano ? '¡Has ganado!' : `Gana ${E.jugadores.find(j => j.id === E.ganador)?.nombre || nombreDe(r === '1-0' ? 'w' : 'b')}`;
    $('jq-fin-txt').textContent = r === 'anulada' ? `${E.motivo}. Ha acabado antes de que cada uno moviera: no cuenta.` : E.motivo || '';
    const f = E.final;
    $('jq-marcador').innerHTML = f && E.blancas && E.negras ? [E.blancas, E.negras].map(p => `<b>${esc(p.nombre)}</b> ${f.marcador[p.id] ?? 0}`).join(' · ') + (f.tablas ? ` · tablas ${f.tablas}` : '') : '';
    const yo = E.jugadores.find(j => j.id === YO);
    const b = $('jq-revancha'); b.hidden = !o;
    b.textContent = yo?.listo ? `Esperando a ${o?.nombre}…` : '♻️ Revancha (cambiáis de color)';
    $('jq-estado-fin').textContent = !o ? 'La otra persona se ha ido.' : o.listo && !yo?.listo ? `${o.nombre} quiere la revancha 🔥` : '';
  }

  // ---------- Relojes (se repintan solos) ----------
  let ultimoSeg = -1;
  setInterval(() => {
    if (!E || E.fase === 'espera') return;
    for (const el of document.querySelectorAll('.jq-reloj')) {
      const ms = restante(el.dataset.col);
      el.textContent = formato(ms);
      el.classList.toggle('poco', ms < 20000 && jugando());
    }
    // tic-tac de los últimos 10 segundos en tu reloj
    const mc = miColor();
    if (jugando() && E.reloj.corre === mc) { const s = Math.ceil(restante(mc) / 1000); if (s <= 10 && s > 0 && s !== ultimoSeg) { ultimoSeg = s; sTic(); } }
    // jugada sin confirmar mucho rato: volvemos a lo del servidor
    if (pendiente && Date.now() - pendiente.t > 4000) { pendiente = null; S = A.desdeFen(E.fen); ultima = ultimaDe(E); pinta(); }
  }, 100);

  const ultimaDe = e => { const u = e.ucis[e.ucis.length - 1]; return u ? { f: A.SQ(u.slice(0, 2)), t: A.SQ(u.slice(2, 4)) } : null; };

  // ---------- Mensajes del servidor ----------
  function aviso(texto, tipo) {
    const msg = $('jq-msg'); msg.textContent = texto; msg.className = 'aj-mensaje ' + (tipo || ''); msg.dataset.aviso = '1';
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { delete msg.dataset.aviso; pinta(); }, 3500);
  }
  function recibir(m) {
    if (m.tipo === 'estado') {
      const antes = E;
      E = m; recibido = performance.now();
      // ¿llega una jugada nueva (o una partida nueva)? Entonces manda el servidor
      if (!pendiente || m.ucis.length !== pendiente.n || m.partida !== partidaVista) {
        const nueva = m.ucis.length > nVisto && nVisto >= 0 && m.partida === partidaVista;
        const confirmada = pendiente && m.ucis.length === pendiente.n + 1 && m.ucis[pendiente.n] === pendiente.uci;
        if (pendiente && !confirmada) { sel = -1; destinos = []; }
        pendiente = null;
        S = A.desdeFen(m.fen); ultima = ultimaDe(m);
        if (nueva && !confirmada && m.fase !== 'espera') {   // la ha hecho el otro
          const prev = antes ? A.desdeFen(antes.fen) : null, u = m.ucis[m.ucis.length - 1];
          const come = prev && u && (!!prev.b[A.SQ(u.slice(2, 4))] || (prev.b[A.SQ(u.slice(0, 2))]?.toLowerCase() === 'p' && u[0] !== u[2]));
          A.enJaque(S, S.t) ? sJaque() : come ? sCome() : sMueve();
          if (navigator.vibrate && S.t === m.color) navigator.vibrate(30);
          if (sel >= 0) destinos = S.t === m.color ? A.legales(S).filter(x => x.f === sel) : [];
        }
      }
      if (faseVista === 'juego' && m.fase === 'fin') { sFin(m.ganador === YO); if (m.ganador === YO) confeti(); }
      faseVista = m.fase; nVisto = m.ucis.length; partidaVista = m.partida;
      pinta();
    } else if (m.tipo === 'empieza') {
      const col = m.blancas === YO ? 'blancas' : 'negras';
      setTimeout(() => aviso(`¡A jugar! Llevas ${col}${col === 'blancas' ? ': empiezas tú' : ''}.`, 'bien'), 50);
      son([[392, .1], [523, .18]]);
    } else if (m.tipo === 'aviso') { aviso(m.texto); son([[660, .08]]); }
    else if (m.tipo === 'emoji') vuela(m.e);
    else if (m.tipo === 'dado') setTimeout(() => window.dadoBriska?.(m.dado), 1800);
  }

  // ---------- Botones ----------
  $('jq-listo').addEventListener('click', () => { const yo = E?.jugadores.find(j => j.id === YO); enviar({ tipo: 'listo', listo: !yo?.listo }); });
  $('jq-revancha').addEventListener('click', () => { const yo = E?.jugadores.find(j => j.id === YO); enviar({ tipo: 'listo', listo: !yo?.listo }); });
  $('jq-ritmos').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) enviar({ tipo: 'ritmo', id: b.dataset.r }); });
  $('jq-mesas').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) fetch('/Juegos/Jaque?handler=Cambiar&mesa=' + b.dataset.n, { method: 'POST', headers: { 'RequestVerificationToken': token } }); });
  $('jq-tablas').addEventListener('click', () => enviar({ tipo: 'tablas' }));
  $('jq-aceptar').addEventListener('click', () => enviar({ tipo: 'tablas' }));
  $('jq-rechazar').addEventListener('click', () => enviar({ tipo: 'rechazar' }));
  const br = $('jq-rendir'); let rendirT = 0;
  br.addEventListener('click', () => {
    if (Date.now() - rendirT < 3000) { enviar({ tipo: 'rendirse' }); rendirT = 0; br.textContent = '🏳️ Rendirme'; return; }
    rendirT = Date.now(); br.textContent = '¿Seguro? Toca otra vez';
    setTimeout(() => { if (Date.now() - rendirT >= 3000) br.textContent = '🏳️ Rendirme'; }, 3100);
  });
  $('jq-salir').addEventListener('click', async () => { await post('Irse'); location.href = '/Juegos'; });
  $('jq-emojis').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { enviar({ tipo: 'emoji', e: b.dataset.e }); vuela(b.dataset.e, true); } });

  function vuela(e, mio) {
    const s = document.createElement('span'); s.className = 'jq-vuela' + (mio ? ' mio' : ''); s.textContent = e;
    document.body.appendChild(s); setTimeout(() => s.remove(), 2200);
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

  const fuente = new EventSource('/Juegos/Jaque?handler=Canal');
  fuente.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch { } };
  fuente.onerror = () => { if (!E) $('jq-cargando').textContent = 'Reconectando… 📡'; };
  window.jaque = { estado: () => E };   // para las pruebas
})();
