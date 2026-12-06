// Ping pong navideño para dos móviles. El servidor solo reenvía mensajes (SSE de bajada, POST de subida).
// Cada móvil simula la bola; quien la recibe decide: si la devuelve manda "golpe" (posición, velocidad y efecto) y el
// otro sigue la misma trayectoria desde ahí; si se le escapa manda "punto". Mientras la bola va hacia el otro, al
// llegar a su pala se espera a su mensaje (así nunca se ve atravesar la pala por culpa del retraso).
// Coordenadas de "mesa": las del jugador A (ancho 1, largo LARGO, A abajo). B lo ve todo girado 180°.
// Extras: cacas de Briska que se cargan cada 10 s, emojis, efecto, bola de fuego en peloteos largos, frases y castigo.
(() => {
  const salaEl = document.getElementById('pp-sala');
  if (!salaEl) return;
  const $ = id => document.getElementById(id);
  const YO = +salaEl.dataset.yo;
  const BOT = !!salaEl.dataset.bot;   // contra Briskabot (js/pingpong-bot.js): no hay red, el otro lado lo juega el bot
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';

  // ---------- Ajustes ----------
  const LARGO = 1.75;          // largo de la mesa (el ancho es 1)
  const PALA_Y = 0.13;         // distancia de cada pala a su fondo
  const PALA_W = 0.25, PALA_H = 0.032;
  const BOLA_R = 0.024;
  const V_SAQUE = 0.85, V_MAX = 2.3, ACELERA = 1.045;   // unidades de mesa por segundo
  const ANG_MAX = 0.95;        // rad: desvío al golpear con la punta
  const EFECTO = 0.9, EFECTO_MAX = 3.2, EFECTO_FRENO = 0.8;
  const CARGA = 10;            // s para cargar una caca
  const V_CACA = 1.05;
  const PRINGADO = 4.5;        // s con la pala pringada
  const FUEGO = 8;             // golpes de peloteo para la bola de fuego
  const PASO = 1 / 240;

  // ---------- Red ----------
  let fuente = null, conectado = false;
  const LOG = [];   // últimos mensajes (sin palas ni pings), para depurar
  const apunta = (dir, m) => { if (!['pala', 'ping', 'pong'].includes(m.tipo)) { LOG.push(`${(performance.now() / 1000).toFixed(2)} ${dir} ${m.tipo}${m.rally != null ? ' r' + m.rally : ''}${P ? ' [' + P.estado + ']' : ''}`); if (LOG.length > 40) LOG.shift(); } };
  const enviar = m => BOT ? (window.PPBot?.enviado(m), Promise.resolve()) : (apunta('→', m), fetch('/Juegos/PingPong?handler=Enviar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(m) }).catch(() => apunta('✗', m)));
  function conectar() {
    fuente = new EventSource('/Juegos/PingPong?handler=Canal');
    fuente.onopen = () => { conectado = true; red(); };
    fuente.onerror = () => { conectado = false; red(); };
    fuente.onmessage = e => { try { const m = JSON.parse(e.data); apunta('←', m); recibir(m); } catch (err) { LOG.push('error ' + err); } };
  }
  let rtt = BOT ? 0 : 150;
  const latencia = () => Math.min(0.3, rtt / 2000);
  function red() {
    const el = $('pp-red'); if (!el) return;
    el.textContent = conectado ? `📶 ${Math.round(rtt)} ms` : '📵 reconectando…';
    el.classList.toggle('mal', !conectado || rtt > 400);
  }

  // ---------- Sala ----------
  let sala = { jugadores: [], jugando: false }, listo = false;
  function pintaSala() {
    if (BOT) return;
    const js = sala.jugadores, otro = js.find(j => j.id !== YO), yo = js.find(j => j.id === YO);
    window.pintaMesas?.($('pp-mesas'), sala, YO, n => fetch(`/Juegos/PingPong?handler=Cambiar&mesa=${n}`, { method: 'POST', headers: { 'RequestVerificationToken': token } }).catch(() => { }));
    $('pp-jugadores').innerHTML = `
      <div class="pp-jug yo ${yo?.listo ? 'listo' : ''}"><span class="pp-ava">🎅</span><b>Tú</b><small>${yo?.listo ? '¡Listo!' : 'Aquí'}</small></div>
      <span class="pp-vs">VS</span>
      <div class="pp-jug ${otro ? '' : 'falta'} ${otro?.listo ? 'listo' : ''}"><span class="pp-ava">${otro ? '🤶' : '⏳'}</span><b>${otro ? esc(otro.nombre) : '¿Quién?'}</b><small>${otro ? (otro.listo ? '¡Listo!' : 'Aquí') : 'Esperando…'}</small></div>`;
    const b = $('pp-listo');
    b.disabled = !conectado;
    b.textContent = listo ? 'Esperando al otro… (cancelar)' : '¡Estoy listo!';
    b.classList.toggle('esperando', listo);
    $('pp-estado').textContent = !otro ? 'Dile al otro que abra Juegos › Ping pong en su móvil.' : listo && !otro.listo ? `Esperando a que ${otro.nombre} pulse «listo»…` : !listo && otro.listo ? `${otro.nombre} ya está listo. ¡Te toca!` : '';
    if (otro && historicoDe !== otro.id) {
      historicoDe = otro.id;
      fetch(`/Juegos/PingPong?handler=Historico&otro=${otro.id}`).then(r => r.json()).then(h => pintaHistorico(h, otro)).catch(() => { });
    }
  }
  let historicoDe = 0;
  function pintaHistorico(h, otro) {
    const el = $('pp-historico');
    const a = h[YO] || 0, b = h[otro.id] || 0;
    el.hidden = false;
    el.innerHTML = a + b === 0 ? `Primer duelo entre vosotros. ¡Que empiece la leyenda!` : `Histórico: <b>Tú ${a}</b> – <b>${b} ${esc(otro.nombre)}</b>`;
  }
  $('pp-listo')?.addEventListener('click', () => { audio(); listo = !listo; enviar({ tipo: 'listo', listo }); pintaSala(); });
  const esc = s => (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Partida ----------
  let P = null;
  const pantalla = $('pp-pantalla'), cv = $('pp-canvas'), ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, esc0 = 1, ox = 0, oy = 0;
  function medir() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const arriba = 64, abajo = 92;
    esc0 = Math.min((W - 16) / 1, (H - arriba - abajo) / LARGO);
    ox = (W - esc0) / 2; oy = arriba + (H - arriba - abajo - esc0 * LARGO) / 2;
  }
  const px = x => ox + x * esc0, py = y => oy + y * esc0;

  const soyA = () => P && P.lado === 'A';
  // Mesa <-> mi vista (B lo ve girado 180°)
  const vista = o => soyA() ? { ...o } : { ...o, x: 1 - o.x, y: o.y != null ? LARGO - o.y : undefined, vx: o.vx != null ? -o.vx : undefined, vy: o.vy != null ? -o.vy : undefined, efecto: o.efecto != null ? -o.efecto : undefined };
  const mesa = vista;   // la misma transformación en los dos sentidos
  const MI_Y = LARGO - PALA_Y, SU_Y = PALA_Y;

  function empieza(m) {
    const yo = m.jugadores.find(j => j.id === YO), otro = m.jugadores.find(j => j.id !== YO);
    P = {
      partida: m.partida, lado: yo.lado, otro, puntos: m.puntos,
      marcador: { [YO]: 0, [otro.id]: 0 },
      pala: { x: 0.5, obj: 0.5, vel: 0, pringado: 0 }, rival: { x: 0.5, obj: 0.5, pringado: 0, cargada: false },
      bola: null, saca: m.saca, estado: 'cuenta', reloj: 3.2, rally: 0,
      cacas: [], carga: 0, cargada: false, textos: [], estela: [], fin: false, espera: 0, briska: 0,
    };
    listo = false;
    pantalla.hidden = false; document.body.classList.add('gl-jugando');
    medir(); pintaHud(); avisoEl.hidden = true;
    $('pp-nombre-rival').textContent = otro.nombre;
    try { navigator.wakeLock?.request('screen').then(w => { P.wake = w; }).catch(() => { }); } catch { }
    campanas();
    if (!raf) { ultimo = 0; raf = requestAnimationFrame(bucle); }
  }

  function prepararSaque() {
    P.estado = 'saque'; P.rally = 0; P.estela = [];
    const mio = P.saca === YO;
    P.bola = { x: mio ? P.pala.x : P.rival.x, y: mio ? MI_Y - BOLA_R - 0.004 : SU_Y + BOLA_R + 0.004, vx: 0, vy: 0, efecto: 0 };
    P.espera = 0;
    if (mio) texto(matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Espacio para sacar' : 'Toca para sacar', 0.5, LARGO * 0.62, 1.6, { peq: true, parpadea: true, hastaSaque: true });
  }
  function sacar() {
    if (!P || P.estado !== 'saque' || P.saca !== YO) return;
    const ang = (Math.random() - 0.5) * 0.7;
    const b = P.bola;
    b.x = P.pala.x; b.y = MI_Y - BOLA_R - 0.002;
    b.vx = Math.sin(ang) * V_SAQUE; b.vy = -Math.cos(ang) * V_SAQUE; b.efecto = P.pala.vel * EFECTO * 0.5;
    P.estado = 'juego'; P.rally = 0;
    P.textos = P.textos.filter(t => !t.hastaSaque);
    golpeSon(0.9);
    enviar({ tipo: 'golpe', ...mesa({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, efecto: b.efecto }), rally: 0 });
  }

  // Un paso de la bola (en mi vista). Devuelve lo que ha pasado.
  function pasoBola(b, dt, decidir) {
    b.vx += b.efecto * dt; b.efecto *= (1 - EFECTO_FRENO * dt);
    const yAntes = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < BOLA_R) { b.x = BOLA_R; b.vx = Math.abs(b.vx); b.efecto *= -0.5; if (decidir) tic(); }
    else if (b.x > 1 - BOLA_R) { b.x = 1 - BOLA_R; b.vx = -Math.abs(b.vx); b.efecto *= -0.5; if (decidir) tic(); }
    if (!decidir) return null;
    // Mi pala: viene hacia mí y cruza la línea de la pala
    if (b.vy > 0 && yAntes + BOLA_R <= MI_Y + 0.004 && b.y + BOLA_R >= MI_Y) {
      const w = anchoPala(P.pala) / 2;
      if (Math.abs(b.x - P.pala.x) <= w + BOLA_R) return 'golpeo';
    }
    if (b.vy > 0 && b.y - BOLA_R > LARGO + 0.04) return 'pierdo';
    // Su pala: se espera a su mensaje
    if (b.vy < 0 && b.y - BOLA_R <= SU_Y + PALA_H && !P.fuera) return 'suya';
    return null;
  }
  const anchoPala = p => PALA_W * (p.pringado > 0 ? 0.62 : 1);

  function golpeo() {
    const b = P.bola, w = anchoPala(P.pala) / 2;
    const k = Math.max(-1, Math.min(1, (b.x - P.pala.x) / w));
    const v = Math.min(V_MAX, Math.hypot(b.vx, b.vy) * ACELERA), ang = k * ANG_MAX;
    b.vx = Math.sin(ang) * v; b.vy = -Math.cos(ang) * v; b.y = MI_Y - BOLA_R;
    b.efecto = Math.max(-EFECTO_MAX, Math.min(EFECTO_MAX, P.pala.vel * EFECTO));
    P.rally++;
    golpeSon(1 + P.rally * 0.03);
    P.golpeT = performance.now();
    if (Math.abs(b.efecto) > 1.4) texto('¡Con efecto!', P.pala.x, MI_Y - 0.12, 0.9, { peq: true });
    if (P.rally === FUEGO) { texto('¡Bola de fuego! 🔥', 0.5, LARGO / 2, 1.4); fuegoSon(); }
    else if (P.rally > FUEGO && P.rally % 5 === 0) texto(`¡Peloteo de ${P.rally}!`, 0.5, LARGO / 2, 1.2, { peq: true });
    enviar({ tipo: 'golpe', ...mesa({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, efecto: b.efecto }), rally: P.rally });
    if (navigator.vibrate) navigator.vibrate(12);
  }

  function pierdo() {
    if (P.estado !== 'juego') return;
    P.estado = 'punto';
    const otro = P.otro.id;
    P.marcador[otro]++;
    const fin = P.marcador[otro] >= P.puntos;
    enviar({ tipo: 'punto', gana: otro, saca: YO, marcador: P.marcador, partida: P.partida });
    if (fin) enviar({ tipo: 'fin', partida: P.partida, ganador: otro, marcador: P.marcador });
    alPunto(otro, YO, fin);
  }

  function alPunto(gana, saca, fin) {
    P.estado = 'punto'; P.fuera = false;
    pintaHud();
    const gano = gana === YO, nG = gano ? 'Tú' : P.otro.nombre, nP = gano ? P.otro.nombre : 'tú';
    P.briska = 1.2; guau();
    puntoSon(gano);
    texto(gano ? '¡Punto para ti!' : `Punto para ${P.otro.nombre}`, 0.5, LARGO * 0.42, 1.6, { color: gano ? '#fde047' : '#fca5a5' });
    const frases = gano
      ? [`${P.otro.nombre}, ¿te presto las gafas? 🤓`, '¡Qué zarpazo! 🐾', 'Briska lo ha visto clarísimo 🐕', 'Eso ha sido de profesional 🏆', '¡Toma ya! 💃', `${P.otro.nombre} protesta, pero la árbitra es una perra`]
      : [`${P.otro.nombre} está on fire 🔥`, 'Respira hondo… y a por la siguiente', '¡Uy, por un pelo! 🙈', 'La pala estaba de vacaciones 🏖️', 'Briska aparta la mirada 🙈', 'Eso ha dolido 😅'];
    if (!fin) texto(frases[Math.floor(Math.random() * frases.length)], 0.5, LARGO * 0.52, 1.6, { peq: true });
    P.saca = saca;
    if (fin) { setTimeout(() => terminar(gana), 1300); return; }
    // ¿Bola de partido? Y a sacar, salvo que el otro ya haya sacado (su golpe llega mientras aquí aún se celebra el punto)
    const yo = P.marcador[YO], el = P.marcador[P.otro.id], id = P.puntoId = (P.puntoId || 0) + 1;
    setTimeout(() => {
      if (!P || P.fin || P.puntoId !== id) return;
      if (yo === P.puntos - 1 || el === P.puntos - 1) { texto(yo === el ? '¡Bola de partido para los dos! 😱' : `¡Bola de partido para ${yo > el ? 'ti' : P.otro.nombre}!`, 0.5, LARGO / 2, 1.5, { color: '#f9a8d4' }); P.latido = true; }
      if (P.estado === 'punto') prepararSaque();
    }, saca === YO ? 1600 : 1200);
  }

  function terminar(gana) {
    if (!P || P.fin) return;
    P.fin = true; P.estado = 'fin'; P.latido = false;
    const gano = gana === YO;
    if (gano) { victoriaSon(); confeti(); } else derrotaSon();
    if (BOT) { window.PPBot.fin(gano, P); return; }
    avisar(`<p class="pp-grande">${gano ? '🏆' : '🥈'}</p><p class="gl-titulo">${gano ? '¡Has ganado!' : `Ha ganado ${esc(P.otro.nombre)}`}</p>
      <p class="pp-final">${P.marcador[YO]} – ${P.marcador[P.otro.id]}</p><p class="pp-castigo" id="pp-castigo">Sorteando castigo… 🎲</p><p class="suave2" id="pp-hist"></p>`,
      [['Revancha', () => { audio(); listo = true; enviar({ tipo: 'listo', listo: true }); avisoEl.querySelector('.pp-revancha').textContent = 'Esperando al otro…'; }, 'primario pp-revancha'], ['Salir', salirPartida]]);
    pintaFinal();
  }

  // Castigo e histórico en la pantalla final (pueden llegar antes o después de que se abra)
  function pintaFinal() {
    const m = P && P.historico, c = $('pp-castigo'), h = $('pp-hist');
    if (!m || !c) return;
    const perdi = (P.marcador[YO] || 0) < (P.marcador[P.otro.id] || 0);
    c.innerHTML = `${perdi ? '😬 ' : '😏 '}${esc(m.castigo)}`;
    h.innerHTML = `Histórico: Tú ${m.victorias[YO] || 0} – ${m.victorias[P.otro.id] || 0} ${esc(P.otro.nombre)}`;
  }

  // ---------- Mensajes del otro ----------
  function recibir(m) {
    switch (m.tipo) {
      case 'sala': sala = m; listo = !!m.jugadores.find(j => j.id === YO)?.listo; if (!m.jugando && P && !P.fin && P.estado !== 'cuenta') { /* partida anulada */ } pintaSala(); break;
      case 'empieza': empieza(m); break;
      case 'seFue':
        if (P) { P.fin = true; avisar(`<p class="pp-grande">🚪</p><p class="gl-titulo">${esc(m.nombre)} se ha ido</p><p>La partida se queda sin terminar.</p>`, [['Volver', salirPartida, 'primario']]); }
        break;
      case 'dado': setTimeout(() => window.dadoBriska?.(m.dado), 3000); break;
      case 'historico': if (P) { P.historico = m; pintaFinal(); } historicoDe = 0; break;
      case 'ping': enviar({ tipo: 'pong', t: m.t }); break;
      case 'pong': { const r = performance.now() - m.t; if (r > 0 && r < 5000) rtt = rtt * 0.7 + r * 0.3; red(); break; }
      default: if (P && !P.fin) juegoRecibe(m);
    }
  }
  function juegoRecibe(m) {
    if (m.tipo === 'pala') {
      const v = vista({ x: m.x });
      P.rival.obj = v.x;
      return;
    }
    if (m.tipo === 'golpe') {
      const v = vista(m);
      P.bola = { x: v.x, y: v.y, vx: v.vx, vy: v.vy, efecto: v.efecto || 0 };
      P.rally = m.rally || 0; P.estado = 'juego'; P.espera = 0; P.fuera = false;
      P.textos = P.textos.filter(t => !t.hastaSaque);
      golpeSon(1 + P.rally * 0.03, 0.6);
      if (P.rally === FUEGO) { texto('¡Bola de fuego! 🔥', 0.5, LARGO / 2, 1.4); fuegoSon(); }
      // Adelanta la bola lo que ha tardado el mensaje
      for (let t = 0; t < latencia(); t += PASO) pasoBola(P.bola, PASO, false);
      return;
    }
    if (m.tipo === 'punto') {
      if (m.partida !== P.partida) return;
      P.marcador = { [YO]: m.marcador[YO] || 0, [P.otro.id]: m.marcador[P.otro.id] || 0 };
      // La bola se va por su fondo y luego se cuenta
      P.fuera = true; P.estado = 'saliendo';
      const fin = P.marcador[YO] >= P.puntos;
      setTimeout(() => P && alPunto(m.gana, m.saca, fin), 350);
      return;
    }
    if (m.tipo === 'caca') {
      const v = vista({ x: m.x });
      const c = { x: v.x, y: SU_Y + 0.04, vy: V_CACA, gira: Math.random() * 6, mia: false };
      c.y += V_CACA * latencia();
      P.cacas.push(c); P.rival.cargada = false;
      prrt(0.5);
      return;
    }
    if (m.tipo === 'pringado') {
      P.rival.pringado = PRINGADO;
      texto('¡Pringada en toda la pala! 💩', 0.5, SU_Y + 0.25, 1.6, { color: '#fcd34d' });
      splat(); if (navigator.vibrate) navigator.vibrate([15, 30, 15]);
      return;
    }
    if (m.tipo === 'cargada') { P.rival.cargada = true; texto('¡Cuidado, la tiene cargada! 💩', 0.5, SU_Y + 0.2, 1.3, { peq: true, color: '#fcd34d' }); return; }
    if (m.tipo === 'emoji') { emojiVuela(m.e, false); popSon(); return; }
  }

  // ---------- Bucle ----------
  let raf = 0, ultimo = 0, acum = 0, ultPala = 0, ultPalaX = -1, ultPing = 0;
  function bucle(ahora) {
    raf = requestAnimationFrame(bucle);
    if (!P || pantalla.hidden) return;
    const dt = Math.min(0.05, (ahora - (ultimo || ahora)) / 1000); ultimo = ahora;
    actualizar(dt, ahora);
    dibujar(ahora);
  }
  function actualizar(dt, ahora) {
    if (BOT) window.PPBot.tick(dt);
    // Cuenta atrás inicial
    if (P.estado === 'cuenta') {
      const antes = Math.ceil(P.reloj); P.reloj -= dt;
      if (Math.ceil(P.reloj) !== antes && P.reloj > 0) tic(880);
      if (P.reloj <= 0) { campanas(); prepararSaque(); }
    }
    // Mi pala (pringada: va detrás del dedo despacito)
    const pala = P.pala, xAntes = pala.x, w = anchoPala(pala) / 2;
    const tk = window.teclaDir?.() || 0;   // ordenador: ← →
    if (tk) pala.obj = Math.max(w, Math.min(1 - w, pala.obj)) + tk * 1.25 * dt;
    pala.obj = Math.max(w, Math.min(1 - w, pala.obj));
    if (pala.pringado > 0) { pala.pringado -= dt; const max = 0.9 * dt; pala.x += Math.max(-max, Math.min(max, pala.obj - pala.x)); }
    else pala.x = pala.obj;
    pala.vel = pala.vel * 0.6 + ((pala.x - xAntes) / Math.max(dt, 0.001)) * 0.4;
    // Pala rival: suave hacia donde dice su móvil
    const r = P.rival; r.x += (r.obj - r.x) * Math.min(1, dt * 18); if (r.pringado > 0) r.pringado -= dt;
    // Mandar mi pala ~14 veces por segundo
    if (ahora - ultPala > 70 && Math.abs(pala.x - ultPalaX) > 0.002) { ultPala = ahora; ultPalaX = pala.x; enviar({ tipo: 'pala', x: mesa({ x: pala.x }).x }); }
    if (ahora - ultPing > 2500) { ultPing = ahora; enviar({ tipo: 'ping', t: performance.now() }); }
    // Caca: se carga cada CARGA segundos de juego
    if (['juego', 'saque', 'saliendo', 'punto'].includes(P.estado) && !P.cargada) {
      P.carga += dt;
      if (P.carga >= CARGA) { P.cargada = true; cargadaSon(); enviar({ tipo: 'cargada' }); texto('¡Caca cargada! 💩', pala.x, MI_Y - 0.14, 1.2, { peq: true, color: '#fcd34d' }); if (navigator.vibrate) navigator.vibrate(30); }
    }
    pintaCaca();
    // Bola
    const b = P.bola;
    if (b && P.estado === 'saque') {
      if (P.saca === YO) { b.x = pala.x; b.y = MI_Y - BOLA_R - 0.004; }
      else { b.x = r.x; b.y = SU_Y + BOLA_R + 0.004; }
    } else if (b && (P.estado === 'juego' || P.estado === 'saliendo')) {
      acum += dt;
      while (acum >= PASO) {
        acum -= PASO;
        const yAntes = b.y;
        const ev = pasoBola(b, PASO, P.estado === 'juego');
        if (ev === 'golpeo') { golpeo(); continue; }
        if (ev === 'pierdo') { pierdo(); break; }
        if (ev === 'suya') { b.y = yAntes; b.x -= b.vx * PASO; P.espera += PASO; break; }   // quieta en su pala hasta que llegue su mensaje
      }
      if (P.espera > 2.5 && P.estado === 'juego') texto('Conexión lenta…', 0.5, LARGO / 2, 0.5, { peq: true, unico: 'lenta' });
      if (P.estado === 'saliendo' && b.y < -0.2) b.vy = 0;
      P.estela.push({ x: b.x, y: b.y }); if (P.estela.length > 14) P.estela.shift();
    }
    // Cacas
    for (let i = P.cacas.length - 1; i >= 0; i--) {
      const c = P.cacas[i]; const yAntes = c.y;
      c.y += (c.mia ? -V_CACA : V_CACA) * dt; c.gira += dt * 6;
      if (!c.mia && yAntes <= MI_Y && c.y >= MI_Y - PALA_H && Math.abs(c.x - pala.x) <= anchoPala(pala) / 2 + 0.035) {
        P.cacas.splice(i, 1); pala.pringado = PRINGADO; enviar({ tipo: 'pringado' }); splat();
        texto('¡Te ha pringado! 💩', 0.5, MI_Y - 0.25, 1.6, { color: '#fcd34d' });
        if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
        continue;
      }
      if (c.y < -0.1 || c.y > LARGO + 0.1) P.cacas.splice(i, 1);
    }
    if (P.briska > 0) P.briska -= dt;
    if (P.latido && Math.floor(ahora / 900) !== P.ultLatido) { P.ultLatido = Math.floor(ahora / 900); latidoSon(); }
    if (P.estado === 'saque' || P.estado === 'juego') { /* el latido sigue hasta el punto */ } else if (P.estado === 'punto') P.latido = false;
  }

  function disparar() {
    if (!P || !P.cargada || P.fin || P.estado === 'cuenta') return;
    audio();
    P.cargada = false; P.carga = 0;
    P.cacas.push({ x: P.pala.x, y: MI_Y - 0.04, gira: 0, mia: true });
    enviar({ tipo: 'caca', x: mesa({ x: P.pala.x }).x });
    prrt(1);
  }

  // ---------- Dibujo ----------
  const nieve = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, r: 1 + Math.random() * 2 }));
  const bbImg = new Image(); bbImg.src = '/img/briska/briskabird.png';
  function redondo(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function dibujar(ahora) {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#0b0a24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    for (const n of nieve) { n.y += n.v / 60; if (n.y > 1) { n.y = 0; n.x = Math.random(); } ctx.beginPath(); ctx.arc(n.x * W, n.y * H, n.r, 0, 6.283); ctx.fill(); }
    // Mesa
    const mx = px(0), my = py(0), mw = esc0, mh = esc0 * LARGO;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24;
    const gm = ctx.createLinearGradient(0, my, 0, my + mh); gm.addColorStop(0, '#15803d'); gm.addColorStop(0.5, '#166534'); gm.addColorStop(1, '#15803d');
    ctx.fillStyle = gm; redondo(mx, my, mw, mh, 14); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; redondo(mx + 4, my + 4, mw - 8, mh - 8, 11); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(mx + mw / 2, my + 6); ctx.lineTo(mx + mw / 2, my + mh - 6); ctx.stroke(); ctx.setLineDash([]);
    // Red: guirnalda con bombillas
    const ry = py(LARGO / 2);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 6, ry); ctx.lineTo(mx + mw + 6, ry); ctx.stroke();
    const cols = ['#f43f5e', '#facc15', '#22c55e', '#38bdf8'];
    for (let i = 0; i < 12; i++) {
      const bx = mx + (i + 0.5) * mw / 12, on = (Math.floor(ahora / 400) + i) % 2 === 0, c = cols[i % 4];
      ctx.save(); ctx.fillStyle = c; ctx.globalAlpha = on ? 1 : 0.4; if (on) { ctx.shadowColor = c; ctx.shadowBlur = 10; }
      ctx.beginPath(); ctx.ellipse(bx, ry + 5, 3.5, 5, 0, 0, 6.283); ctx.fill(); ctx.restore();
    }
    // Briska árbitra junto a la red
    if (bbImg.complete) {
      const t = esc0 * 0.16, salto = P.briska > 0 ? Math.abs(Math.sin(P.briska * 9)) * t * 0.4 : 0;
      ctx.drawImage(bbImg, Math.min(W - t - 2, mx + mw - t * 0.35), ry - t * 1.05 - salto, t, t);
    }
    // Cacas
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(esc0 * 0.075)}px system-ui, sans-serif`;
    for (const c of P.cacas) { ctx.save(); ctx.translate(px(c.x), py(c.y)); ctx.rotate(Math.sin(c.gira) * 0.5); ctx.fillText('💩', 0, 0); ctx.restore(); }
    ctx.restore();
    // Palas
    dibujaPala(P.rival.x, SU_Y, P.rival, false, ahora);
    dibujaPala(P.pala.x, MI_Y, { ...P.pala, cargada: P.cargada }, true, ahora);
    // Bola con estela (de fuego en peloteos largos)
    if (P.bola && P.estado !== 'cuenta') {
      const fuego = P.rally >= FUEGO && P.estado !== 'saque';
      P.estela.forEach((e, i) => {
        const f = (i + 1) / P.estela.length;
        ctx.fillStyle = fuego ? `rgba(${255},${Math.round(80 + 120 * f)},0,${f * 0.5})` : `rgba(255,255,255,${f * 0.18})`;
        ctx.beginPath(); ctx.arc(px(e.x), py(e.y), esc0 * BOLA_R * (fuego ? 0.6 + f * 0.7 : 0.5 + f * 0.5), 0, 6.283); ctx.fill();
      });
      ctx.save(); ctx.shadowColor = fuego ? '#fb923c' : 'rgba(255,255,255,.9)'; ctx.shadowBlur = fuego ? 22 : 12;
      const gb = ctx.createRadialGradient(px(P.bola.x) - 3, py(P.bola.y) - 3, 1, px(P.bola.x), py(P.bola.y), esc0 * BOLA_R);
      gb.addColorStop(0, '#fff'); gb.addColorStop(1, fuego ? '#fdba74' : '#e0f2fe');
      ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(px(P.bola.x), py(P.bola.y), esc0 * BOLA_R, 0, 6.283); ctx.fill(); ctx.restore();
    }
    // Cuenta atrás
    if (P.estado === 'cuenta') {
      const n = Math.ceil(P.reloj);
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 24;
      ctx.font = `900 ${Math.round(esc0 * 0.32)}px system-ui, sans-serif`;
      ctx.fillText(n > 0 ? n : '¡Ya!', W / 2, py(LARGO / 2)); ctx.restore();
    }
    // Textos flotantes
    for (let i = P.textos.length - 1; i >= 0; i--) {
      const t = P.textos[i], f = (ahora - t.t0) / (t.dur * 1000);
      if (f >= 1 && !(t.hastaSaque && P.estado === 'saque')) { P.textos.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = t.parpadea ? 0.55 + 0.45 * Math.sin(ahora / 250) : f < 0.75 ? 1 : (1 - f) / 0.25;
      const tam = Math.round(esc0 * (t.peq ? 0.058 : 0.09)), esc = t.parpadea ? 1 : Math.min(1, f * 8);
      ctx.translate(px(t.x), py(t.y) - (t.parpadea ? 0 : f * 18)); ctx.scale(esc, esc);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${tam}px system-ui, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8; ctx.fillStyle = t.color || '#fff';
      ctx.fillText(t.texto, 0, 0, W - 24);
      ctx.restore();
    }
  }
  function dibujaPala(x, y, p, mia, ahora) {
    const w = esc0 * anchoPala(p), h = esc0 * PALA_H, X = px(x) - w / 2, Y = mia ? py(y) : py(y) - h;
    const sucia = p.pringado > 0 && (p.pringado > 1.2 || Math.floor(ahora / 150) % 2 === 0);
    ctx.save();
    if (p.cargada) { ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 14 + 8 * Math.sin(ahora / 160); }
    else { ctx.shadowColor = mia ? 'rgba(253,224,71,.6)' : 'rgba(248,113,113,.6)'; ctx.shadowBlur = 10; }
    const g = ctx.createLinearGradient(0, Y, 0, Y + h);
    if (sucia) { g.addColorStop(0, '#b07a45'); g.addColorStop(1, '#4e2c0f'); }
    else if (mia) { g.addColorStop(0, '#fef9c3'); g.addColorStop(0.5, '#fde047'); g.addColorStop(1, '#d97706'); }
    else { g.addColorStop(0, '#fecaca'); g.addColorStop(0.5, '#f87171'); g.addColorStop(1, '#b91c1c'); }
    ctx.fillStyle = g; redondo(X, Y, w, h, h / 2); ctx.fill();
    ctx.restore();
    if (sucia) { ctx.fillStyle = '#5a3412'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(X + w * (0.15 + 0.23 * i), Y + h * (i % 2 ? 0.35 : 0.65), h * 0.22, 0, 6.283); ctx.fill(); } }
    if (p.cargada) {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(esc0 * 0.06)}px system-ui, sans-serif`;
      const bote = Math.abs(Math.sin(ahora / 200)) * esc0 * 0.02;
      ctx.fillText('💩', px(x), mia ? Y - esc0 * 0.04 - bote : Y + h + esc0 * 0.04 + bote); ctx.restore();
    }
  }
  function texto(t, x, y, dur, o = {}) {
    if (!P) return;
    if (o.unico && P.textos.some(k => k.unico === o.unico)) return;
    P.textos.push({ texto: t, x, y, dur, t0: performance.now(), ...o });
  }
  function emojiVuela(e, mio) {
    const s = document.createElement('span'); s.className = 'pp-emoji-vuela ' + (mio ? 'mio' : 'suyo'); s.textContent = e;
    s.style.left = (20 + Math.random() * 60) + 'vw';
    pantalla.appendChild(s); setTimeout(() => s.remove(), 2200);
  }

  // ---------- HUD y controles ----------
  const avisoEl = $('pp-aviso');
  function pintaHud() { if (!P) return; $('pp-puntos-yo').textContent = P.marcador[YO]; $('pp-puntos-rival').textContent = P.marcador[P.otro.id]; }
  function pintaCaca() {
    const b = $('pp-caca'), f = P ? (P.cargada ? 1 : Math.min(1, P.carga / CARGA)) : 0;
    $('pp-caca-carga').style.strokeDashoffset = String(182.2 * (1 - f));
    b.classList.toggle('cargada', !!(P && P.cargada));
  }
  function avisar(html, botones) {
    avisoEl.innerHTML = html; avisoEl.hidden = false;
    const fila = document.createElement('div'); fila.className = 'pp-botones';
    for (const [t, fn, clase] of botones || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn pp-btn ' + (clase || ''); b.textContent = t; b.addEventListener('click', fn); fila.appendChild(b); }
    avisoEl.appendChild(fila);
  }
  function salirPartida() {
    pantalla.hidden = true; document.body.classList.remove('gl-jugando'); avisoEl.hidden = true;
    try { P?.wake?.release(); } catch { }
    if (BOT) { P = null; window.PPBot.lobby(); return; }
    enviar({ tipo: 'listo', listo: false });
    P = null; listo = false; pintaSala();
  }
  $('pp-salir').addEventListener('click', () => {
    if (P && !P.fin && !confirm('¿Abandonar la partida?')) return;
    if (BOT) { if (P) P.fin = true; salirPartida(); return; }
    if (P && !P.fin) { fetch('/Juegos/PingPong?handler=Irse', { method: 'POST', headers: { 'RequestVerificationToken': token } }).finally(() => location.reload()); return; }
    salirPartida();
  });
  $('pp-caca').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); disparar(); });
  let ultEmoji = 0;
  $('pp-emojis').addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || !P) return;
    e.preventDefault(); e.stopPropagation();
    if (performance.now() - ultEmoji < 1200) return;
    ultEmoji = performance.now(); audio();
    emojiVuela(b.dataset.e, true); popSon();
    enviar({ tipo: 'emoji', e: b.dataset.e });
  });
  // Dedo: mueve la pala; un toque corto saca
  let dedo = null, toqueX = 0, toqueT = 0;
  const aMesa = cx => (cx - ox) / esc0;
  cv.addEventListener('pointerdown', e => {
    if (!P) return; e.preventDefault(); audio();
    dedo = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { }
    toqueX = e.clientX; toqueT = performance.now();
    P.pala.obj = aMesa(e.clientX);
  }, { passive: false });
  cv.addEventListener('pointermove', e => { if (!P || e.pointerId !== dedo) return; e.preventDefault(); P.pala.obj = aMesa(e.clientX); }, { passive: false });
  const suelta = e => {
    if (e.pointerId !== dedo) return; dedo = null;
    if (P && P.estado === 'saque' && P.saca === YO) sacar();
  };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  // Ordenador: ← → mueven la pala; espacio o Intro sacan; ↑ tira la caca cargada
  document.addEventListener('keydown', e => {
    if (!P || pantalla.hidden || e.target.closest?.('input, textarea')) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(e.key)) return;
    e.preventDefault(); window.sueltaFoco?.(); audio();
    if (e.key === 'ArrowUp') disparar();
    else if ((e.key === ' ' || e.key === 'Enter') && P.estado === 'saque' && P.saca === YO) sacar();
  });
  window.addEventListener('resize', () => { if (!pantalla.hidden) medir(); });

  // ---------- Sonido ----------
  let AC = null, mudo = false, ruido = null;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('pp-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('pp-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() {
    try {
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ruido = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
    } catch { AC = null; }
  }
  const ok = () => AC && !mudo;
  function osc(f, dur, vol, tipo = 'sine', ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function soplo(dur, tipo, f, vol, ret = 0) {
    if (!ok()) return;
    const t = AC.currentTime + ret, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = ruido; fl.type = tipo; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const golpeSon = (k = 1, vol = 1) => { osc(620 * k, 0.07, 0.35 * vol, 'triangle'); soplo(0.04, 'highpass', 2500, 0.15 * vol); };
  const tic = (f = 1400) => osc(f, 0.04, 0.12, 'square');
  const puntoSon = gano => gano ? [523, 659, 784].forEach((f, i) => osc(f, 0.3, 0.2, 'triangle', i * 0.09)) : [392, 330].forEach((f, i) => osc(f, 0.35, 0.18, 'triangle', i * 0.15));
  const campanas = () => [1319, 1568, 2093, 1568].forEach((f, i) => osc(f, 0.5, 0.12, 'sine', i * 0.12));
  const cargadaSon = () => { osc(880, 0.12, 0.15, 'square'); osc(1320, 0.2, 0.15, 'square', 0.1); };
  const popSon = () => osc(500, 0.12, 0.25, 'sine', 0, 1400);
  const fuegoSon = () => { soplo(0.6, 'lowpass', 900, 0.35); osc(200, 0.5, 0.15, 'sawtooth', 0, 600); };
  const latidoSon = () => { osc(70, 0.12, 0.4, 'sine'); osc(60, 0.14, 0.35, 'sine', 0.18); };
  const victoriaSon = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => osc(f, 0.35, 0.2, 'triangle', i * 0.12));
  const derrotaSon = () => [392, 370, 349, 330].forEach((f, i) => osc(f, 0.4, 0.16, 'sawtooth', i * 0.22));
  function prrt(vol) {   // pedorreta de caca: zumbido grave con temblor
    if (!ok()) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(70, t + 0.45);
    l.frequency.value = 28; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 700;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); l.start(t); o.stop(t + 0.52); l.stop(t + 0.52);
  }
  const splat = () => { soplo(0.25, 'lowpass', 500, 0.6); osc(160, 0.2, 0.25, 'sine', 0, 50); };
  const guau = () => { osc(500, 0.05, 0.25, 'sawtooth', 0, 260); soplo(0.08, 'bandpass', 700, 0.2); osc(480, 0.05, 0.22, 'sawtooth', 0.18, 250); soplo(0.08, 'bandpass', 680, 0.2, 0.18); };
  function confeti() {
    const colores = ['#facc15', '#f43f5e', '#34d399', '#60a5fa', '#f9a8d4', '#fff'];
    for (let i = 0; i < 80; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }
  document.addEventListener('visibilitychange', () => { try { if (document.hidden) AC?.suspend(); else AC?.resume(); } catch { } });

  if (BOT) {
    window.PPInt = { P: () => P, paso: pasoBola, ancho: anchoPala, recibir, empieza, avisar, salirPartida, texto, audio, K: { LARGO, PALA_Y, PALA_H, BOLA_R, V_SAQUE, V_MAX, ACELERA, ANG_MAX, EFECTO, EFECTO_MAX, V_CACA, PRINGADO, CARGA, PASO } };
    window.PPBot?.listo();
  } else conectar();
  window.pingpong = { estado: () => P, log: LOG };   // para las pruebas
})();
