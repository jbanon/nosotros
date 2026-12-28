// «Cruza, Briska» (Briska por el mundo · Japón): el juego en el navegador. El motor (cruza-motor.js) lleva las reglas y
// cruza-pinta.js, el dibujo; aquí van el bucle, los mandos (toque = salto adelante, deslizar = salto a un lado o atrás), el
// sonido, los carteles y el aviso al servidor de cada partida. Para el duelo queda `window.Cruza`: semilla, puntos y lentitud.
(function () {
  const raizEl = document.getElementById('cz'); if (!raizEl) return;
  const M = window.CruzaMotor, P = window.CruzaPinta, AJ = M.AJ, C = AJ.C;
  const $ = id => document.getElementById(id);
  const pantalla = $('cz-pantalla'), lienzo = $('cz-canvas'), cartel = $('cz-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raizEl.dataset.prueba || 40, SUMO = +raizEl.dataset.sumo || 40;
  let mejor = +raizEl.dataset.mejor || 0, total = +raizEl.dataset.croquetas || 0, jugadas = 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  // ---------- sonido: koto de juguete, en escala «in» (la de las canciones de cuna de aquí) ----------
  let AC = null, mudo = localStorage.getItem('cz-mudo') === '1';
  const NOTAS = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99];
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .16, tipo = 'triangle', vol = .1, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  let paso = 0;
  const SON = {
    salto: () => { nota(NOTAS[paso++ % 5] * 2, .07, 'triangle', .035); },
    tope: () => nota(120, .07, 'square', .04, 0, 80),
    croqueta: () => { nota(NOTAS[5], .1, 'triangle', .1); nota(NOTAS[7], .18, 'triangle', .1, .07); },
    hito: () => { [2, 3, 5, 7].forEach((n, i) => nota(NOTAS[n], .2, 'triangle', .1, i * .08)); },
    campana: () => { nota(1318, .09, 'sine', .07); nota(1046, .09, 'sine', .07, .12); },
    tren: () => { nota(180, .5, 'sawtooth', .07, 0, 420); },
    agua: () => { nota(500, .3, 'sine', .1, 0, 90); nota(900, .12, 'triangle', .04, .05, 200); },
    golpe: () => { nota(160, .22, 'square', .09, 0, 50); },
    ola: () => { nota(90, .7, 'sawtooth', .09, 0, 40); },
    lento: () => { nota(170, .4, 'sawtooth', .08, 0, 70); },
    prueba: () => { [0, 2, 3, 5, 7].forEach((n, i) => nota(NOTAS[n], .24, 'triangle', .11, i * .1)); nota(NOTAS[7] * 2, .5, 'sine', .08, .5); },
    fin: () => { [5, 4, 2, 0].forEach((n, i) => nota(NOTAS[n] / 2, .3, 'triangle', .1, i * .15)); },
  };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | lista | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, tiembla = 0, cam = -4, altoU = 600, pide = null, avisado = {}, hitoPrueba = false, finT = 0;
  let salpica = [], rotulos = [];
  let enReto = null, pideSalir = null;   // el reto en vivo (reto-vivo.js): sin carteles ni apuntar carreras
  const PIE = 4.4;   // filas que se ven por debajo de Briska

  function medidas() {
    const marco = lienzo.parentElement, ancho = Math.min(marco.clientWidth, 520), k = ancho / P.W, dpr = Math.min(3, window.devicePixelRatio || 1);
    altoU = marco.clientHeight / k;
    lienzo.style.width = Math.floor(ancho) + 'px'; lienzo.style.height = Math.floor(marco.clientHeight) + 'px';
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(marco.clientHeight * dpr);
    c.setTransform(lienzo.width / P.W, 0, 0, lienzo.width / P.W, 0, 0);
  }

  // ---------- HUD ----------
  const hud = { filas: $('cz-filas'), croq: $('cz-croq'), puntos: $('cz-puntos') };
  let hudAntes = '';
  function pintaHud() {
    const clave = `${st.pasos}|${st.croquetas}`; if (clave === hudAntes) return; hudAntes = clave;
    hud.filas.textContent = st.pasos; hud.croq.textContent = st.croquetas; hud.puntos.textContent = st.puntos;
  }

  // ---------- efectos ----------
  const yDe = r => altoU - (r - cam + 1) * C;   // el borde de arriba de una fila, en la pantalla
  function gotas(x, y, n, col) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; salpica.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, r: 1.6 + Math.random() * 2.4, vida: .45 + Math.random() * .4, t: 0, col }); }
  }
  const CAUSAS = {
    agua: ['¡Al agua!', 'Las carpas la han mirado con mucha educación.'], fuera: ['Se la llevó el río', 'El tronco seguía su camino. Briska, no.'],
    coche: ['¡Un taxi con prisa!', 'En Shibuya cruzan tres mil personas a la vez. Ninguna así.'], carretilla: ['¡Una carretilla de atún!', 'En el mercado nadie frena: el pescado no espera.'],
    tren: ['El tren bala no espera', 'Llega puntual al segundo. También hoy.'], ola: ['¡La ola!', 'Quien se para a olisquear, se moja.'],
  };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'salto') SON.salto();
      else if (e.k === 'tope') SON.tope();
      else if (e.k === 'croqueta') { SON.croqueta(); rotulos.push({ x: st.jug.x, r: st.jug.r, txt: '+' + AJ.PUNTOS_CROQUETA, t: 0 }); gotas(st.jug.x, yDe(st.jug.r) + C / 2, 8, '#f0c36a'); }
      else if (e.k === 'hito') { SON.hito(); rotulos.push({ x: P.W / 2, r: st.jug.r + 2, txt: e.n + ' filas', t: 0, gordo: true }); }
      else if (e.k === 'lento') SON.lento();
      else if (e.k === 'fin') {
        const y = yDe(st.jug.r) + C / 2; tiembla = .45; navigator.vibrate?.(90);
        if (e.causa === 'agua' || e.causa === 'fuera') { SON.agua(); gotas(st.jug.x, y, 22, '#d6ecf4'); }
        else if (e.causa === 'ola') { SON.ola(); gotas(st.jug.x, y, 26, '#f4efe2'); }
        else { SON.golpe(); gotas(st.jug.x, y, 12, '#f6f1e4'); }
      }
    }
    if (!hitoPrueba && st.pasos >= PRUEBA && mejor < PRUEBA) { hitoPrueba = true; SON.prueba(); rotulos.push({ x: P.W / 2, r: st.jug.r + 3, txt: '¡Prueba superada!', t: 0, gordo: true }); }
  }
  // la campana del paso a nivel: suena una vez por aviso, solo si la vía está a la vista
  function campanas() {
    const r0 = Math.max(0, Math.floor(cam)), r1 = Math.ceil(cam + altoU / C);
    for (let r = r0; r <= r1; r++) {
      const f = M.fila(st, r); if (f.tipo !== 'via') continue;
      const e = M.tren(f, st.t).estado;
      if (e === 'aviso' && avisado[r] !== 'aviso') SON.campana(); else if (e === 'tren' && avisado[r] !== 'tren') SON.tren();
      avisado[r] = e;
    }
  }

  // ---------- dibujo ----------
  function pinta() {
    const t = st.t, j = st.jug, s = j.salto, k = s ? Math.min(1, s.t / s.dur) : 1;
    const jr = s ? s.r0 + (s.r1 - s.r0) * k : j.r, jx = s ? s.x0 + (s.x1 - s.x0) * k : j.x, alto = s ? Math.sin(k * Math.PI) : 0;
    c.save();
    c.fillStyle = '#172c52'; c.fillRect(0, 0, P.W, altoU);
    if (tiembla > 0) c.translate((Math.random() - .5) * 9 * tiembla, (Math.random() - .5) * 9 * tiembla);
    const r0 = Math.max(0, Math.floor(cam) - 1), r1 = Math.ceil(cam + altoU / C);
    for (let r = r1; r >= r0; r--) { const f = M.fila(st, r); P.fila(c, f, r, yDe(r), t, M); }
    if (cam < 0) { c.fillStyle = '#172c52'; c.fillRect(0, yDe(-1), P.W, C * 6); }   // por debajo de la salida, mar
    for (let r = r1; r >= r0; r--) {
      const f = M.fila(st, r), y = yDe(r);
      if (f.objs) P.moviles(c, f, y, t, M);
      if (f.croq >= 0 && !st.cogidas[r] && f.tipo !== 'rio') P.croqueta(c, M.centro(f.croq), y + C / 2, reloj);
    }
    const hundida = st.estado === 'perdida' && (st.causa === 'agua' || st.causa === 'fuera' || st.causa === 'ola');
    if (!hundida) P.briska(c, jx, yDe(jr) + C / 2, j.mira, alto, reloj, st.lento > 0, st.estado === 'perdida');
    for (let r = r1; r >= r0; r--) { const f = M.fila(st, r); if (f.tipo === 'via') { const e = M.tren(f, t); if (e.estado === 'tren') P.trenBala(c, f, yDe(r), e.k); } }
    P.ola(c, yDe(st.ola) + C, altoU, reloj);
    for (const g of salpica) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; c.beginPath(); c.arc(g.x, g.y, g.r, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.textAlign = 'center';
    for (const r of rotulos) {
      const u = r.t / (r.gordo ? 1.5 : .8), y = yDe(r.r) + C / 2 - 16 - u * 26;
      c.globalAlpha = Math.max(0, 1 - u * u); c.font = `800 ${r.gordo ? 24 : 15}px Nunito, system-ui, sans-serif`;
      c.lineWidth = 4; c.strokeStyle = '#1d2433'; c.strokeText(r.txt, r.x, y); c.fillStyle = r.gordo ? '#fff3c4' : '#ffd98a'; c.fillText(r.txt, r.x, y);
    }
    c.globalAlpha = 1;
    // la ola está cerca y aún no se ve: aviso abajo
    const lejos = jr - st.ola;
    if (st.estado === 'jugando' && lejos < 3.4 && lejos > 0) { c.fillStyle = `rgba(244,239,226,${(.5 - lejos * .12) * (.6 + .4 * Math.sin(reloj * 12))})`; c.fillRect(0, altoU - 6, P.W, 6); }
    c.restore();
    if (st.lento > 0) {   // el tufo verde: lo pone el duelo (o la prueba) desde fuera
      const f = Math.min(1, st.lento / .6); c.fillStyle = `rgba(104,170,40,${.22 * f})`; c.fillRect(0, 0, P.W, altoU);
      const g = c.createRadialGradient(P.W / 2, altoU / 2, altoU * .25, P.W / 2, altoU / 2, altoU * .7); g.addColorStop(0, 'rgba(70,130,20,0)'); g.addColorStop(1, `rgba(70,130,20,${.5 * f})`);
      c.fillStyle = g; c.fillRect(0, 0, P.W, altoU);
    }
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora; reloj += dt;
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && st.estado === 'jugando') { M.paso(st, { dir: pide }); pide = null; acum -= AJ.DT; eventos(); }
      campanas(); pintaHud();
      if (st.estado === 'perdida') { fase = 'final'; finT = 0; enReto?.(); }
    } else if (fase === 'final') { finT += dt; if (!enReto && finT > .9 && cartel.hidden) acaba(); }
    // la cámara sigue a Briska sin tirones, y nunca baja
    const j = st.jug, s = j.salto, jr = s ? s.r0 + (s.r1 - s.r0) * Math.min(1, s.t / s.dur) : j.r, meta = jr - PIE;
    if (meta - cam > 8) cam = meta; else cam += (Math.max(meta, cam - .02) - cam) * Math.min(1, dt * 7);
    if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    for (const g of salpica) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 300 * dt; } salpica = salpica.filter(g => g.t < g.vida);
    for (const r of rotulos) r.t += dt; rotulos = rotulos.filter(r => r.t < (r.gordo ? 1.5 : .8));
    pinta();
  }

  // ---------- carteles ----------
  // Los botones, en un pie fijo del cartel (como en «Croquetas al vapor»): con Briskas nuevas no cabe todo y no pueden quedarse debajo.
  function muestra(html) {
    cartel.innerHTML = html; cartel.hidden = false;
    const bs = [...cartel.children].filter(x => x.tagName === 'BUTTON'); if (bs.length) { const d = document.createElement('div'); d.className = 'cq-acciones'; cartel.append(d); d.append(...bs); } cartel.scrollTop = 0;
  }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? ((Math.random() * 0x7fffffff) | 0) });
    cam = -PIE + 1; acum = 0; pide = null; avisado = {}; hitoPrueba = false; salpica = []; rotulos = []; hudAntes = ''; paso = 0; pintaHud();
    fase = 'lista'; enviada = true;
    muestra(`<p class="cq-sobre">Japón · Prueba de los reflejos</p><h2>Cruza, Briska</h2>
      <p class="cq-frase">Toca para saltar adelante. Desliza para ir a un lado o atrás.</p>
      <p class="cq-meta">${mejor >= PRUEBA ? `Tu mejor carrera: <b>${mejor} filas</b>.` : `La prueba: <b>${PRUEBA} filas</b> de una sentada.${mejor ? ` Llevas ${mejor}.` : ''}`}</p>
      <button type="button" class="mu-boton" data-va="empieza">¡Hai!</button>`);
  }
  function abre(semilla) {
    pantalla.hidden = false; document.body.classList.add('cq-jugando'); medidas(); nueva(semilla);
    cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro);
  }
  async function sal() {
    if (enReto) return pideSalir?.();
    const empezada = fase === 'juego' || fase === 'pausa' || fase === 'final';
    fase = 'fuera'; cancelAnimationFrame(raf); pantalla.hidden = true; cartel.hidden = true; document.body.classList.remove('cq-jugando');
    if (empezada && st.pasos > 1) await envia(1);   // salir a media carrera también cuenta: lo andado, andado está
    if (jugadas) location.reload();   // la ficha de la página, al día
  }
  function pausa(pon) {
    if (enReto) return;   // en el reto el tiempo no para
    if (pon && fase === 'juego') { fase = 'pausa'; muestra(`<h2>Pausa</h2><p class="cq-meta">La ola también espera. Es una ola educada.</p><button type="button" class="mu-boton" data-va="sigue">Seguir</button><button type="button" class="cq-otro" data-va="sal">Salir</button>`); }
    else if (!pon && fase === 'pausa') { cartel.hidden = true; fase = 'juego'; antes = performance.now(); acum = 0; }
  }
  // Manda la carrera al servidor (una vez por partida). Devuelve lo que contesta o null.
  let enviada = true;
  async function envia(intentos) {
    if (enviada) return null; enviada = true; jugadas++;
    const m = { filas: st.pasos, croquetas: st.croquetas, seg: Math.max(1, Math.round(st.t * 10) / 10) };
    for (let i = 0; i < intentos; i++) {
      try {
        const x = await fetch('/Mundo/Japon/Cruza?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(m) });
        if (x.ok) return await x.json(); if (x.status < 500) return null;
      } catch { /* sin red: se reintenta */ }
      if (i < intentos - 1) await new Promise(ok => setTimeout(ok, 700 * (i + 1)));
    }
    return null;
  }
  async function acaba() {
    const [titulo, frase] = CAUSAS[st.causa] || ['Fin', ''];
    const filas = st.pasos, croquetas = st.croquetas, puntos = st.puntos;
    const cab = `<p class="cq-sobre">${esc(titulo)}</p><h2>${filas} filas</h2><p class="cq-frase">${esc(frase)}</p>
      <p class="cq-puntos"><b>${puntos}</b> puntos · ${croquetas} ${croquetas === 1 ? 'croqueta' : 'croquetas'}</p>`;
    const botones = `<button type="button" class="mu-boton" data-va="otra">Otra vez</button><button type="button" class="cq-otro" data-va="sal">Salir</button>`;
    muestra(cab + `<p class="cq-meta">Apuntando…</p>` + botones);
    SON.fin();
    const partida = st, r = await envia(3);
    if (st !== partida) return;
    if (!r) return muestra(cab + `<p class="cq-meta mal">No se ha podido apuntar (¿sin conexión?). Esta carrera no cuenta.</p>` + botones);
    const era = mejor; mejor = Math.max(mejor, filas); total = r.croquetas;
    const lineas = [];
    if (r.record) lineas.push('<b>¡Récord tuyo!</b>'); else if (r.mejor) lineas.push(`Tu récord: ${r.mejor} puntos.`);
    if (filas >= PRUEBA && era < PRUEBA) lineas.push('Prueba de los reflejos, <b>superada</b>.');
    else if (mejor < PRUEBA) lineas.push(`Para la prueba faltan ${PRUEBA - mejor} filas a tu mejor carrera.`);
    if (total < SUMO) lineas.push(`Croquetas reunidas: ${total} de ${SUMO}.`);
    const briskas = (r.briskas || []).map(b => `<div class="cq-briska">${b.img ? `<img src="${esc(b.img)}" alt="">` : ''}<p><small>Briska nueva</small><b>${esc(b.nombre)}</b><span>${esc(b.frase)}</span></p></div>`).join('');
    muestra(cab + briskas + `<p class="cq-meta">${lineas.join(' ')}</p>` + botones);
    if (briskas) SON.prueba();
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1400);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'empieza') { cartel.hidden = true; enviada = false; fase = 'juego'; antes = performance.now(); acum = 0; }
    else if (va === 'otra') nueva();
    else if (va === 'sigue') pausa(false);
    else if (va === 'sal') sal();
  });

  // ---------- mandos: toque = adelante; deslizar = hacia donde se desliza ----------
  let dedo = null;
  const marco = lienzo.parentElement;
  marco.addEventListener('pointerdown', e => { if (e.target.closest('.cq-cartel')) return; e.preventDefault(); audio(); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, hecho: false }; });
  marco.addEventListener('pointermove', e => {
    if (!dedo || dedo.id !== e.pointerId || dedo.hecho) return;
    const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y;
    if (Math.hypot(dx, dy) < 26) return;
    dedo.hecho = true; mueve(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'aba' : 'arr'));
  });
  const suelta = e => { if (!dedo || dedo.id !== e.pointerId) return; if (!dedo.hecho && e.type === 'pointerup') mueve('arr'); dedo = null; };
  marco.addEventListener('pointerup', suelta); marco.addEventListener('pointercancel', suelta);
  function mueve(dir) { if (fase === 'juego') pide = dir; }
  window.addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    const dir = { ArrowUp: 'arr', ArrowDown: 'aba', ArrowLeft: 'izq', ArrowRight: 'der', w: 'arr', s: 'aba', a: 'izq', d: 'der', ' ': 'arr' }[e.key];
    if (dir) { e.preventDefault(); if (!e.repeat) { audio(); mueve(dir); } }
    else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (fase === 'juego') pausa(true); else if (fase === 'pausa') pausa(false); }
    else if (e.key === 'Enter') cartel.querySelector('.mu-boton')?.click();
  });
  $('cz-salir').addEventListener('click', sal);
  $('cz-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('cz-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; localStorage.setItem('cz-mudo', mudo ? '1' : '0'); bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  window.addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('cz-jugar').addEventListener('click', () => { audio(); abre(); });

  window.RetoJuego = {
    empezar: (semilla, alMorir) => { abre(semilla); enReto = alMorir; cartel.hidden = true; mejor = Math.max(mejor, PRUEBA); fase = 'juego'; antes = performance.now(); acum = 0; },
    revive: () => { M.revive(st); salpica = []; fase = 'juego'; antes = performance.now(); acum = 0; },
    puntos: () => (st ? st.puntos : 0),
    ralentizar: seg => { if (st && fase === 'juego') st.lento = seg; },
    para: () => { fase = 'fuera'; cancelAnimationFrame(raf); },
    pantalla: () => pantalla,
    alSalir: f => { pideSalir = f; },
  };

  // Para el duelo (y para probar): partida con semilla, puntos en vivo y la lentitud verde desde fuera
  window.Cruza = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, filas: st.pasos, croquetas: st.croquetas, puntos: st.puntos, viva: st.estado === 'jugando' } : null),
    ralentizar: seg => { if (st && fase === 'juego') M.ralentizar(st, seg); },
  };
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
