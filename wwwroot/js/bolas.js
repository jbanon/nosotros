// Bolas de Navidad (seguimiento de objetos): unas bolas brillan doradas un momento, luego todas se vuelven iguales y
// se mueven rebotando; al pararse hay que tocar las que eran doradas. Cada nivel, más bolas, más deprisa y más rato.
// Para despistar, Papá Noel se asoma por un borde de la pantalla mientras se mueven.
// Zona Juegos: récord en este móvil. Casilla del adviento (data-adviento): al superar data-meta niveles se gana la
// letra (Resolver en el servidor, vía window.adv de adviento.js).
(() => {
  const R = document.getElementById('bo');
  if (!R) return;
  const $ = s => R.querySelector(s);
  const D = R.dataset;
  const A = window.adv;
  const adviento = D.adviento === '1' && !!A, meta = +D.meta || 0;
  let resuelta = D.resuelta === '1';
  const VIDAS = 3;

  // Nivel n: bolas a seguir, bolas en total, velocidad (fracción del tablero por segundo) y segundos en movimiento
  const nivelDe = n => {
    const seguir = Math.min(6, 2 + Math.floor((n - 1) / 2));
    return { seguir, total: Math.min(14, seguir * 2 + 2 + (n > 6 ? 1 : 0)), vel: Math.min(0.62, 0.27 + n * 0.03), seg: Math.min(10, 5.5 + n * 0.45) };
  };

  // ---------- Récord ----------
  const claveLocal = 'bo-record:' + (D.uid || '');
  let record = 0;
  try { record = +localStorage.getItem(claveLocal) || 0; } catch { }

  // ---------- Sonido (sintetizado) ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const audio = () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } };
  function nota(f, dur = 0.3, vol = 0.22, retraso = 0, tipo = 'sine') {
    if (!AC || mudo) return;
    const t = AC.currentTime + retraso, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  const brillo = () => [1318.5, 1568, 2093].forEach((f, i) => nota(f, 0.5, 0.12, i * 0.07));
  const toque = () => nota(880, 0.12, 0.18, 0, 'triangle');
  const bien = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(f, 0.45, 0.2, i * 0.09));
  const mal = () => { nota(311, 0.35, 0.16, 0, 'sawtooth'); nota(233, 0.5, 0.16, 0.18, 'sawtooth'); };
  // "¡Jo, jo, jo!": tres golpes graves con un pelín de vibrato
  function jojojo() {
    if (!AC || mudo) return;
    for (let k = 0; k < 3; k++) {
      const t = AC.currentTime + k * 0.24, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150 - k * 8, t); o.frequency.exponentialRampToValueAtTime(110 - k * 8, t + 0.18);
      f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 2.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.22);
    }
  }
  const botonSonido = $('#bo-sonido');
  const pintaSonido = () => { if (botonSonido) botonSonido.textContent = mudo ? '🔇' : '🔊'; };
  pintaSonido();
  botonSonido?.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } audio(); pintaSonido(); });

  // ---------- Tablero ----------
  const tablero = $('#bo-tablero'), titulo = $('#bo-titulo'), sub = $('#bo-sub');
  const inicio = $('#bo-inicio'), fin = $('#bo-fin');
  let bolas = [], fase = 'parado', nivel = 1, vidas = VIDAS, partida = 0, elegidas = [], conf = null, raf = 0, proximoNoel = 2;
  const espera = ms => new Promise(r => setTimeout(r, ms));

  function pintaMarcador() {
    $('#bo-nivel').textContent = nivel;
    $('#bo-record').textContent = record;
    $('#bo-vidas').innerHTML = Array.from({ length: VIDAS }, (_, k) => `<i class="${k < vidas ? 'si' : ''}">♥</i>`).join('');
  }

  // Coloca las bolas sin solaparse, con dirección al azar
  function colocar(n) {
    tablero.querySelectorAll('.bo-bola').forEach(b => b.remove());
    const W = tablero.clientWidth, H = tablero.clientHeight;
    const d = Math.round(Math.min(W, H) * (n > 10 ? 0.13 : 0.145)), r = d / 2;
    bolas = [];
    for (let i = 0; i < n; i++) {
      let x, y, intentos = 0;
      do { x = r + Math.random() * (W - d); y = r + Math.random() * (H - d); intentos++; }
      while (intentos < 300 && bolas.some(b => Math.hypot(b.x - x, b.y - y) < d * 1.25));
      const ang = Math.random() * Math.PI * 2;
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'bo-bola'; el.dataset.i = i;
      el.style.width = el.style.height = d + 'px';
      el.setAttribute('aria-label', 'Bola ' + (i + 1));
      tablero.appendChild(el);
      bolas.push({ x, y, vx: Math.cos(ang), vy: Math.sin(ang), r, el, dorada: false });
    }
    pinta();
  }
  const pinta = () => { for (const b of bolas) b.el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`; };

  // Movimiento con rebotes en las paredes y entre bolas (choque elástico de masas iguales)
  function mover(segundos, vel) {
    return new Promise(listo => {
      const W = tablero.clientWidth, H = tablero.clientHeight, v = Math.min(W, H) * vel;
      for (const b of bolas) { b.vx *= v; b.vy *= v; }
      const p = partida;
      let antes = performance.now(), quedan = segundos * 1000;
      const paso = ahora => {
        if (p !== partida) return;
        const dt = Math.min(0.04, (ahora - antes) / 1000); antes = ahora;
        if (document.hidden) { raf = requestAnimationFrame(paso); return; }
        quedan -= dt * 1000;
        // Un pelín de cambio de rumbo de vez en cuando, para que no sea previsible
        for (const b of bolas) {
          if (Math.random() < dt * 0.6) { const a = (Math.random() - 0.5) * 1.2, c = Math.cos(a), s = Math.sin(a); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; }
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
          if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); } else if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy); }
        }
        for (let i = 0; i < bolas.length; i++) for (let j = i + 1; j < bolas.length; j++) {
          const a = bolas[i], b = bolas[j], dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy), min = a.r + b.r;
          if (dist === 0 || dist >= min) continue;
          const nx = dx / dist, ny = dy / dist, solape = (min - dist) / 2;
          a.x -= nx * solape; a.y -= ny * solape; b.x += nx * solape; b.y += ny * solape;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) { a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny; }
        }
        pinta();
        if (quedan > 0) raf = requestAnimationFrame(paso); else listo();
      };
      raf = requestAnimationFrame(paso);
    });
  }

  // Papá Noel se asoma por un borde (izquierda, derecha o abajo), saluda y se va. Solo despista.
  function papaNoel(forzar) {
    const lado = forzar || ['izq', 'der', 'abajo'][Math.floor(Math.random() * 3)];
    const n = document.createElement('div');
    n.className = 'bo-noel ' + lado;
    n.style.setProperty('--pos', (lado === 'abajo' ? 5 + Math.random() * 33 : 15 + Math.random() * 50) + '%');   // abajo, que quepa el bocadillo
    n.innerHTML = `<img src="/img/papanoel.svg" alt="" /><span class="bo-bocadillo">${['¡Jo, jo, jo!', '¿Me echabas de menos?', '¿Me buscabas?', '¡Feliz Navidad!', '¡No mires aquí!'][Math.floor(Math.random() * 5)]}</span>`;
    $('#bo-escena').appendChild(n);
    setTimeout(jojojo, 450);
    setTimeout(() => n.remove(), 2900);
  }

  async function ronda() {
    const p = ++partida;
    conf = nivelDe(nivel);
    fase = 'mira'; elegidas = [];
    R.classList.remove('eligiendo');
    pintaMarcador();
    colocar(conf.total);
    const orden = bolas.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, conf.seguir);
    orden.forEach(i => { bolas[i].dorada = true; bolas[i].el.classList.add('dorada'); });
    titulo.textContent = 'Fíjate ✨';
    sub.textContent = `Sigue las ${conf.seguir} bolas doradas`;
    brillo();
    await espera(2300);
    if (p !== partida) return;
    bolas.forEach(b => b.el.classList.remove('dorada'));
    titulo.textContent = 'No les quites ojo 👀';
    sub.textContent = `Nivel ${nivel}: ${conf.seguir} de ${conf.total}`;
    await espera(350);
    if (p !== partida) return;
    fase = 'mueve';
    // Papá Noel: desde el nivel 2, cada 1-2 rondas, a mitad del movimiento
    if (nivel >= proximoNoel) {
      setTimeout(() => { if (p === partida && fase === 'mueve') papaNoel(); }, (conf.seg * 0.3 + Math.random() * conf.seg * 0.3) * 1000);
      proximoNoel = nivel + 1 + (Math.random() < 0.5 ? 1 : 0);
    }
    await mover(conf.seg, conf.vel);
    if (p !== partida) return;
    fase = 'elige';
    R.classList.add('eligiendo');
    titulo.textContent = 'Tu turno';
    sub.textContent = `Toca las ${conf.seguir} que eran doradas`;
  }

  tablero.addEventListener('pointerdown', e => {
    const el = e.target.closest('.bo-bola');
    if (!el || fase !== 'elige') return;
    e.preventDefault();
    audio();
    const i = +el.dataset.i;
    if (elegidas.includes(i)) { elegidas = elegidas.filter(x => x !== i); el.classList.remove('elegida'); }
    else { elegidas.push(i); el.classList.add('elegida'); toque(); }
    const faltan = conf.seguir - elegidas.length;
    sub.textContent = faltan > 0 ? `Te ${faltan === 1 ? 'falta 1' : 'faltan ' + faltan}` : '';
    if (faltan === 0) corregir();
  });

  async function corregir() {
    fase = 'corrige';
    R.classList.remove('eligiendo');
    const aciertos = elegidas.filter(i => bolas[i].dorada).length;
    bolas.forEach((b, i) => {
      if (b.dorada && elegidas.includes(i)) b.el.classList.add('acierto');
      else if (elegidas.includes(i)) b.el.classList.add('fallo');
      else if (b.dorada) b.el.classList.add('era');
    });
    const ok = aciertos === conf.seguir;
    if (ok) {
      bien();
      titulo.textContent = ['¡Todas!', '¡Ojo de lince!', '¡Clavado!', '¡Qué vista!'][Math.floor(Math.random() * 4)];
      sub.textContent = 'Siguiente nivel…';
      const superado = nivel;
      if (superado > record) { record = superado; try { localStorage.setItem(claveLocal, record); } catch { } }
      nivel++;
      pintaMarcador();
      if (adviento && !resuelta && superado >= meta) { await ganarLetra(); return; }
      await espera(1500);
      ronda();
    } else {
      mal();
      vidas--;
      titulo.textContent = aciertos === 0 ? 'Uy… ninguna' : `${aciertos} de ${conf.seguir}`;
      sub.textContent = vidas > 0 ? `Te ${vidas === 1 ? 'queda 1 vida' : 'quedan ' + vidas + ' vidas'}: otra vez el nivel ${nivel}` : '';
      pintaMarcador();
      await espera(2000);
      if (vidas > 0) ronda(); else finPartida();
    }
  }

  async function ganarLetra() {
    let r = null;
    try { r = await A.post('Resolver', { respuesta: String(nivel - 1) }); } catch { }
    if (!r || !r.ok) { await espera(1200); ronda(); return; }
    resuelta = true;
    A.ganado(r);
    fin.innerHTML = `<p class="bo-grande">🏆</p><p><b>¡Letra conseguida!</b></p><p class="suave2">${meta} niveles superados. Tu letra te espera aquí abajo.</p>
      <button type="button" class="btn bo-btn" id="bo-seguir">Seguir jugando</button>`;
    fin.hidden = false;
    fin.querySelector('#bo-seguir').addEventListener('click', () => { fin.hidden = true; ronda(); });
  }

  function finPartida() {
    fase = 'fin';
    const superados = nivel - 1;
    window.marcaJuego?.('bolas', superados);   // récords de la casa (y dado del día si supera el nivel 4)
    const esRecord = superados > 0 && superados === record && superados > (+D.recordInicio || 0);
    titulo.textContent = esRecord ? '¡Nuevo récord! 🏆' : 'Fin de la partida';
    sub.textContent = superados ? `Superaste ${superados} ${superados === 1 ? 'nivel' : 'niveles'}` : 'Ningún nivel esta vez';
    D.recordInicio = record;
    const frases = ['Papá Noel te ha distraído, ¿eh? 🎅', 'Las bolas se mezclan, el amor no ✨', 'Respira, turrón, y otra vez 🍬', 'La próxima es la buena ⭐'];
    let txt = `<p class="bo-frase">${frases[Math.floor(Math.random() * frases.length)]}</p>`;
    if (adviento && !resuelta) txt += `<p class="suave2">Supera el nivel ${meta} para ganar tu letra.</p>`;
    txt += `<button type="button" class="btn bo-btn" id="bo-otra">Otra partida</button>`;
    fin.innerHTML = txt; fin.hidden = false;
    fin.querySelector('#bo-otra').addEventListener('click', empezar);
  }

  function empezar() {
    audio();
    nivel = 1; vidas = VIDAS; proximoNoel = 2;
    inicio.hidden = true; fin.hidden = true;
    ronda();
  }

  D.recordInicio = record;
  $('#bo-empezar').addEventListener('click', empezar);
  window.cursorTeclas?.('.bo-bola');   // ordenador: flechas + Intro
  document.addEventListener('visibilitychange', () => { try { if (document.hidden) AC?.suspend(); else AC?.resume(); } catch { } });
  colocar(8); bolas.slice(0, 3).forEach(b => b.el.classList.add('dorada'));   // de adorno detrás de las reglas
  pintaMarcador();
  window.bolas = { papaNoel, nivelDe };   // para las capturas de prueba
})();
