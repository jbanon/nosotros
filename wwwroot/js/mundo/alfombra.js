// «Alfombra voladora»: el juego en el navegador. Las reglas están en alfombra-motor.js y el dibujo en alfombra-pinta.js; aquí
// van el bucle, el dedo, el sonido, los carteles y el aviso al servidor de cada vuelo. Para el duelo queda `window.Alfombra`:
// empezar(semilla), puntos(), estado() y ralentizar(seg) (una ráfaga que empuja hacia abajo).
(function () {
  const raiz = document.getElementById('av'); if (!raiz) return;
  const M = window.AlfombraMotor, P = window.AlfombraPinta, AJ = M.AJ;
  const $ = id => document.getElementById(id);
  const pantalla = $('av-pantalla'), marco = $('av-marco'), lienzo = $('av-canvas'), cartel = $('av-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 500, PENDIENTE = 'av-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0, jugadas = 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  // ---------- sonido: un laúd de juguete ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('av-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .2, tipo = 'triangle', vol = .09, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const ESCALA = [293.66, 311.13, 369.99, 392, 440, 466.16, 554.37, 587.33];   // hiyaz sobre re
  let comp = 0;
  const SON = {
    datil: () => nota(ESCALA[comp++ % 8] * 2, .16),
    lampara: () => [0, 2, 4, 7].forEach((n, i) => nota(ESCALA[n] * 2, .2, 'sine', .09, i * .07)),
    genio: () => nota(300, .5, 'sine', .1, 0, 1200),
    golpe: () => nota(180, .3, 'square', .08, 0, 55),
    reto: () => [0, 2, 3, 4, 7].forEach((n, i) => nota(ESCALA[n] * 2, .25, 'triangle', .1, i * .1)),
    fin: () => [4, 2, 1, 0].forEach((n, i) => nota(ESCALA[n], .3, 'sine', .1, i * .16)),
  };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, tiembla = 0, espera = 0, enviada = true, hito = false, aviso = null;
  let chispas = [];
  const dedos = new Set(); let tecla = false;
  const sube = () => dedos.size > 0 || tecla;

  function medidas() {
    const k = Math.min(marco.clientWidth / AJ.W, marco.clientHeight / AJ.H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(AJ.W * k) + 'px'; lienzo.style.height = Math.floor(AJ.H * k) + 'px';
    lienzo.width = Math.round(AJ.W * k * dpr); lienzo.height = Math.round(AJ.H * k * dpr);
    c.setTransform(lienzo.width / AJ.W, 0, 0, lienzo.width / AJ.W, 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const m = M.metros(st), clave = m + '|' + st.datiles; if (clave === hudAntes) return; hudAntes = clave;
    $('av-metros').textContent = m; $('av-datiles').textContent = st.datiles; $('av-puntos').textContent = M.puntos(st);
  }
  const salta = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 90; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 2, vida: .35 + Math.random() * .35, t: 0, col }); } };
  const di = (txt, seg = 1.6) => aviso = { txt, t: seg };

  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'datil') { SON.datil(); salta(AJ.X + 8, st.y, 6, '#ffd66b'); }
      else if (e.k === 'lampara') { SON.lampara(); salta(AJ.X, st.y, 18, '#ffe27a'); di('¡La lámpara!'); }
      else if (e.k === 'genio') { SON.genio(); tiembla = .25; salta(AJ.X, st.y, 26, '#8fe8ff'); di('¡El genio te ha librado!'); navigator.vibrate?.(60); }
      else if (e.k === 'golpe') { SON.golpe(); tiembla = .45; salta(AJ.X, st.y, 20, '#fbeed6'); navigator.vibrate?.(100); }
    }
    if (!hito && M.metros(st) >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡${PRUEBA} metros! Reto superado`, 2.4); } }
  }

  function pinta() {
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 10 * tiembla, (Math.random() - .5) * 10 * tiembla);
    P.fondo(c, st.x, reloj);
    const X = x => x - st.x + AJ.X;
    for (const o of st.obs) {
      const x = X(o.x); if (x < -80 || x > AJ.W + 80) continue;
      if (o.tipo === 'halcon') P.halcon(c, x, o.y, reloj);
      else { if (o.arriba > 0) P.farol(c, x, o.arriba, o.ancho, reloj); if (o.abajo < AJ.H) P.torre(c, x, o.abajo, o.ancho); }
    }
    for (const k of st.cosas) if (!k.cogida) { const x = X(k.x); if (x > -20 && x < AJ.W + 20) (k.k === 'datil' ? P.datil(c, x, k.y, reloj) : P.lampara(c, x, k.y + Math.sin(reloj * 3) * 4)); }
    P.arena(c, st.x);
    const parpadea = st.gracia > 0 && Math.sin(reloj * 30) > 0;
    if (!parpadea) P.alfombra(c, AJ.X, st.y + (st.estado === 'espera' ? Math.sin(reloj * 2.5) * 5 : 0), st.vy, reloj, { genio: st.lampara });
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; c.beginPath(); c.arc(g.x, g.y, g.r, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const texto = (t, y, tam) => { c.font = `800 ${tam}px Nunito, system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = '#3a1d3c'; c.strokeText(t, AJ.W / 2, y); c.fillStyle = '#fff3c4'; c.fillText(t, AJ.W / 2, y); };
    if (st.estado === 'espera') { texto('Pon el dedo para volar', 200, 22); texto('suéltalo para bajar', 228, 16); }
    if (aviso) texto(aviso.txt, 70, 19);
    if (st.rafaga > 0) texto('¡Qué ventolera!', 104, 18);
    c.restore();
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase === 'pausa') return pinta();
    reloj += dt;
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') { M.paso(st, { sube: sube() }); acum -= AJ.DT; eventos(); if (st.estado === 'caida') { fase = 'final'; espera = 0; } }
      hud();
    } else if (fase === 'final' && cartel.hidden) {   // la alfombra cae a la arena antes del cartel
      if (st.y < AJ.SUELO - AJ.RY) { st.vy = Math.min(420, st.vy + 1100 * dt); st.y = Math.min(AJ.SUELO - AJ.RY, st.y + st.vy * dt); } else st.vy = 0;
      espera += dt; if (espera > 1) acaba();
    }
    if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    if (aviso && (aviso.t -= dt) <= 0) aviso = null;
    for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 200 * dt; } chispas = chispas.filter(g => g.t < g.vida);
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? ((Math.random() * 0x7fffffff) | 0) });
    acum = 0; chispas = []; aviso = null; hito = false; comp = 0; hudAntes = ''; enviada = false; dedos.clear(); tecla = false; cartel.hidden = true; fase = 'juego'; antes = performance.now(); hud();
  }
  function abre(semilla) {
    pantalla.hidden = false; document.body.style.overflow = 'hidden'; medidas(); nueva(semilla);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro);
  }
  const empezado = () => st && st.estado !== 'espera' && M.metros(st) >= 1;
  async function sal() {
    const medias = fase !== 'fuera' && empezado();
    fase = 'fuera'; cancelAnimationFrame(raf); pantalla.hidden = true; cartel.hidden = true; document.body.style.overflow = '';
    if (medias) await envia(1);   // salir a medio vuelo también cuenta: lo volado, volado está
    if (jugadas) location.reload();
  }
  function pausa(pon) {
    if (pon && fase === 'juego' && st.estado === 'volando') { fase = 'pausa'; dedos.clear(); tecla = false; muestra(`<h2>Pausa</h2><p>La alfombra se queda quieta en el aire, que para algo es mágica.</p><button type="button" class="av-boton" data-va="sigue">Seguir</button><button type="button" class="av-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="av-otro" data-va="sal">Salir</button>`); }
    else if (!pon && fase === 'pausa') { cartel.hidden = true; fase = 'juego'; antes = performance.now(); acum = 0; }
  }
  const datos = () => ({ metros: M.metros(st), datiles: st.datiles, seg: Math.max(1, Math.round(st.t * 10) / 10) });
  /** Manda el vuelo (una vez). Devuelve lo que contesta, {rechazada} o null si no hay red (y entonces se guarda para luego). */
  async function manda(m, intentos) {
    for (let i = 0; i < intentos; i++) {
      try {
        const x = await fetch('/Juegos/Alfombra?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(m) });
        if (x.ok) return await x.json(); if (x.status < 500) return { rechazada: true };
      } catch { /* sin red: se reintenta */ }
      if (i < intentos - 1) await new Promise(ok => setTimeout(ok, 700 * (i + 1)));
    }
    return null;
  }
  async function envia(intentos) {
    if (enviada) return null; enviada = true; jugadas++;
    const m = datos(), r = await manda(m, intentos);
    // si no hay red, se guarda el mejor de los pendientes para la próxima visita
    if (!r) try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (!p || p.metros < m.metros) localStorage.setItem(PENDIENTE, JSON.stringify(m)); } catch { }
    return r;
  }
  const CAUSAS = {
    torre: ['¡Contra una torre!', 'El vecino del tercero pide que la próxima vez llame a la puerta.'],
    farol: ['¡Contra los faroles!', 'Briska dice que estaban en medio. Llevan ahí trescientos años.'],
    halcon: ['¡Contra un halcón!', 'El halcón se ha ofendido muchísimo y lo va a poner por escrito.'],
    arena: ['¡A la arena!', 'Aterrizaje de emergencia. Hay arena hasta en las orejas.'],
  };
  async function acaba() {
    const [titulo, frase] = CAUSAS[st.causa] || ['Fin del vuelo', ''], m = M.metros(st);
    const cab = `<p class="av-sobre">${titulo}</p><h2>${m} metros</h2><p>${frase}</p><p><b>${M.puntos(st)}</b> puntos · ${st.datiles} ${st.datiles === 1 ? 'dátil' : 'dátiles'}</p>`;
    const botones = `<button type="button" class="av-boton" data-va="otra">Otra vez</button><button type="button" class="av-otro" data-va="sal">Salir</button>`;
    SON.fin(); muestra(cab + '<p>Apuntando…</p>' + botones);
    const vuelo = st, r = await envia(3);
    if (st !== vuelo || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Este vuelo no cuenta: no le han salido las cuentas al genio.' : 'Sin conexión: se apuntará la próxima vez que abras la alfombra.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (m >= PRUEBA && mejor < PRUEBA) lineas.push('Reto de la alfombra, <b>superado</b>.'); else if (Math.max(mejor, m) < PRUEBA) lineas.push(`El reto son ${PRUEBA} metros.`);
    mejor = Math.max(mejor, m);
    muestra(cab + `<p>${lineas.join(' ')}</p>` + botones);
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', async e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') pausa(false);
    else if (va === 'sal') sal();
    else if (va === 'otra') { if (fase === 'pausa' && empezado()) envia(1); nueva(); }
  });

  // ---------- el dedo ----------
  marco.addEventListener('pointerdown', e => { if (e.target.closest('.av-cartel') || fase !== 'juego') return; e.preventDefault(); audio(); dedos.add(e.pointerId); try { marco.setPointerCapture(e.pointerId); } catch { } });
  const suelta = e => dedos.delete(e.pointerId);
  marco.addEventListener('pointerup', suelta); marco.addEventListener('pointercancel', suelta);
  marco.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (fase === 'juego') { audio(); tecla = true; } }
    else if (e.key === 'p' || e.key === 'Escape') { if (fase === 'juego') pausa(true); else pausa(false); }
    else if (e.key === 'Enter') cartel.querySelector('.av-boton')?.click();
  });
  addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'ArrowUp') tecla = false; });
  $('av-salir').addEventListener('click', sal);
  $('av-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('av-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('av-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezado()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('av-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Alfombra = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    estado: () => (st ? { fase, metros: M.metros(st), datiles: st.datiles, puntos: M.puntos(st), viva: st.estado !== 'caida' } : null),
    ralentizar: seg => { if (st && fase === 'juego') M.rafaga(st, seg); },
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
