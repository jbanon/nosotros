// «Los azulejos de Briska»: la mesa en el navegador (las reglas, en azulejos-motor.js): los azulejos, los toques, el sonido,
// los carteles y el aviso al servidor. Para el duelo queda `window.Azulejos`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('az'); if (!raiz) return;
  const M = window.AzulejosMotor, AJ = M.AJ;
  const $ = id => document.getElementById(id);
  const pantalla = $('az-pantalla'), marco = $('az-marco'), mesa = $('az-mesa'), cartel = $('az-cartel');
  const PENDIENTE = 'az-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0, superado = raiz.dataset.superado === '1';
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  // ---------- los dibujos: dieciséis formas distintas (el color ayuda, pero no hace falta) ----------
  const estrella = (n, R, r) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; return (20 + q * Math.cos(a)).toFixed(1) + ' ' + (20 + q * Math.sin(a)).toFixed(1); }).join('L') + 'Z';
  const P = (d, col, extra = '') => `<path d="${d}" fill="${col}" ${extra}/>`, C = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`;
  const AZUL = '#1f5f9e', VERDE = '#1f7a5a', ROJO = '#b3362a', OCRE = '#c4841d', NEGRO = '#2b2430', MORADO = '#6b3f8f';
  const DIBUJO = [
    P(estrella(8, 16, 9), AZUL) + C(20, 20, 4, '#fff'),                                                                                   // estrella de ocho
    P('M15 4h10v11h11v10H25v11H15V25H4V15h11z', VERDE) + C(20, 20, 4, '#f4ead2'),                                                         // cruz
    [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="20" cy="10" rx="5" ry="9" fill="${ROJO}" transform="rotate(${a} 20 20)"/>`).join('') + C(20, 20, 5, OCRE),   // flor
    P('M26 5a16 16 0 1 0 9 24 13 13 0 0 1-9-24z', OCRE),                                                                                  // luna
    P('M20 3C27 15 32 20 32 26a12 12 0 0 1-24 0c0-6 5-11 12-23z', AZUL),                                                                   // gota
    P('M9 36V18Q9 6 20 3q11 3 11 15v18h-7V19q0-5-4-7-4 2-4 7v17z', ROJO),                                                                  // arco
    P('M11 19q9-8 18 0l-1 12q-8 6-16 0zM29 21l8-6-2 10-6 4zM11 22q-7-2-7 3t8 6z', OCRE) + P('M16 15q4-7 8 0z', NEGRO) + C(20, 9, 2, NEGRO),   // tetera
    P('M14 9h12l5 8-4 15H13L9 17z', VERDE) + P('M17 15h6l2 4-2 9h-6l-2-9z', '#ffd65c') + P('M16 9l4-6 4 6zM13 34h14v3H13z', NEGRO),       // farol
    P('M19 14Q9 7 3 14q9-2 14 3-10-1-12 9 7-6 13-6-4 4-3 9 2-6 5-8 3 2 5 8 1-5-3-9 6 0 13 6-2-10-12-9 5-5 14-3-6-7-16 0z', VERDE) + P('M18 20h4l2 17h-7z', '#8a5a34'),   // palmera
    P('M3 20q10-13 22-6l12-8-4 14 4 14-12-8q-12 7-22-6z', AZUL) + C(11, 18, 2.4, '#fff'),                                                  // pez
    [[20, 9], [31, 17], [27, 30], [13, 30], [9, 17]].map(([x, y]) => C(x, y, 6.5, MORADO)).join('') + C(20, 21, 6, OCRE),                   // cinco lunares
    P('M20 2l18 18-18 18L2 20z', ROJO) + P('M20 10l10 10-10 10-10-10z', '#f4ead2') + P('M20 15l5 5-5 5-5-5z', NEGRO),                      // rombos
    P('M5 13q7-9 15 0t15 0v6q-7 9-15 0t-15 0zM5 25q7-9 15 0t15 0v6q-7 9-15 0t-15 0z', AZUL),                                               // ondas
    C(20, 25, 9, NEGRO) + [[9, 15], [16, 8], [25, 8], [32, 15]].map(([x, y]) => C(x, y, 4.2, NEGRO)).join(''),                             // la huella de Briska
    P('M5 33h30L32 12l-7 9-5-15-5 15-7-9z', OCRE) + C(20, 28, 3, ROJO),                                                                    // corona
    P(estrella(3, 18, 18), VERDE) + P(estrella(3, 8, 8), '#f4ead2', 'transform="rotate(60 20 20)"'),                                       // triángulo
  ];
  const NOMBRES = ['estrella', 'cruz', 'flor', 'luna', 'gota', 'arco', 'tetera', 'farol', 'palmera', 'pez', 'lunares', 'rombos', 'olas', 'huella', 'corona', 'triángulo'];
  const GATA = '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M50 36q12-2 6-16" fill="none" stroke="#c9822e" stroke-width="6" stroke-linecap="round"/><ellipse cx="33" cy="30" rx="23" ry="13" fill="#e59a3c"/><circle cx="15" cy="23" r="12" fill="#e59a3c"/><path d="M5 17L4 3l11 9zM17 12l10-9v14z" fill="#e59a3c"/><path d="M8 23q3 3 6 0M17 23q3 3 6 0" fill="none" stroke="#3a220c" stroke-width="1.8" stroke-linecap="round"/><path d="M14 28l2 1.5 2-1.5" fill="none" stroke="#3a220c" stroke-width="1.4"/><path d="M32 18l3 8M41 19l2 8" stroke="#b06a1c" stroke-width="3" stroke-linecap="round"/></svg>';

  const K = window.Mimo;
  const guia = K.guia(marco, 'az-guia', [['toca', 'Toca dos azulejos iguales que tengan un costado libre.'], ['gata', 'Esa gata tapa uno. Déjala dormir o espántala.', 4500]], 'marruecos');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 9000)) return; charlaT = Date.now(); K.globo(marco, 'marruecos', K.uno(frases), 2200, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('az-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { marca: () => nota(880, .06, 'sine', .07), pareja: r => arpegio([523, 659, 784, 1047].slice(0, 1 + r)), preso: () => nota(110, .12, 'square', .05), miau: () => { nota(620, .18, 'sawtooth', .06); nota(440, .3, 'sawtooth', .05, .14); },
    gata: () => nota(200, .25, 'sine', .05), baraja: () => [0, 1, 2, 3, 4].forEach(i => nota(300 + i * 90, .06, 'triangle', .06, i * .05)), tablero: () => arpegio([523, 659, 784, 1047]), ganada: () => arpegio([523, 659, 784, 1047, 1319, 1047, 1319]), atascado: () => arpegio([294, 247]), perdida: () => arpegio([330, 262, 196]) };

  // ---------- la mesa ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | cartel | final
  let botones = [], gata = null, reloj = null, enviada = true, ancho = 40, alto = 48, pistaT = 0;
  function medidas() {
    if (!st) return;
    const cols = Math.max(...st.fichas.map(f => f.x)) / 2 + 1, filas = Math.max(...st.fichas.map(f => f.y)) / 2 + 1;
    ancho = Math.floor(Math.min((marco.clientWidth - 18) / cols, (marco.clientHeight - 24) / filas / 1.2, 62)); alto = Math.round(ancho * 1.2);
    mesa.style.width = cols * ancho + 'px'; mesa.style.height = filas * alto + 'px';
    for (const f of st.fichas) { const b = botones[f.i]; b.style.width = ancho - 2 + 'px'; b.style.height = alto - 2 + 'px'; b.style.left = f.x / 2 * ancho - f.z * 4 + 'px'; b.style.top = f.y / 2 * alto - f.z * 6 + 'px'; }
    ponGata();
  }
  function monta() {
    mesa.innerHTML = ''; botones = st.fichas.map(f => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'az-ficha'; b.dataset.i = f.i; b.style.zIndex = f.z * 1000 + f.y * 20 + f.x; b.style.animationDelay = (f.z * 90 + f.y * 14) + 'ms';
      mesa.appendChild(b); return b;
    });
    gata = document.createElement('button'); gata.type = 'button'; gata.className = 'az-gata'; gata.innerHTML = GATA; gata.setAttribute('aria-label', 'Gata dormida: toca para espantarla'); gata.hidden = true; mesa.appendChild(gata);
    medidas(); repinta();
  }
  function ponGata() {
    if (!gata) return;
    const i = st.gata; gata.hidden = i == null; if (i == null) return;
    const b = botones[i]; gata.dataset.i = i; gata.style.width = ancho * 1.12 + 'px'; gata.style.left = parseFloat(b.style.left) - ancho * .08 + 'px'; gata.style.top = parseFloat(b.style.top) + alto * .14 + 'px'; gata.style.zIndex = 9000;
  }
  function repinta() {
    const vivas = M.vivas(st);
    for (const f of st.fichas) {
      const b = botones[f.i];
      if (f.fuera) { if (!b.classList.contains('va')) b.hidden = true; continue; }
      if (b.dataset.d !== String(f.d)) { b.dataset.d = f.d; b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${DIBUJO[f.d]}</svg>`; }
      const libre = M.suelta(vivas, f); b.classList.toggle('presa', !libre); b.classList.toggle('marcada', st.marcada === f.i); b.setAttribute('aria-label', NOMBRES[f.d] + (libre ? '' : ', atrapada'));
    }
    ponGata(); hud();
  }
  function hud() {
    $('az-puntos').textContent = st.puntos; $('az-quedan').textContent = M.vivas(st).length;
    const s = Math.floor(st.reloj); $('az-reloj').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('az-cual').textContent = `${st.tablero + 1}/${M.TABLEROS.length} · ${M.TABLEROS[st.tablero].nombre}`;
    $('az-baraja').disabled = st.barajas <= 0; $('az-barajas').textContent = st.barajas;
  }
  function chispa(i, txt) {
    const b = botones[i], s = document.createElement('span'); s.className = 'az-chispa'; s.textContent = txt; s.style.left = parseFloat(b.style.left) + ancho / 2 + 'px'; s.style.top = b.style.top; mesa.appendChild(s); setTimeout(() => s.remove(), 800);
  }
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'marca') SON.marca();
      else if (e.k === 'preso') { SON.preso(); const b = botones[e.i]; b.classList.remove('mm-tiembla'); void b.offsetWidth; b.classList.add('mm-tiembla'); comenta(['Ese está pillado. Primero los de fuera.', 'Ese no sale. Lo tienen sujeto los vecinos.'], 'normal'); }
      else if (e.k === 'pareja') {
        SON.pareja(e.racha); navigator.vibrate?.(e.racha > 1 ? [15, 30, 15] : 15); guia.paso('toca');
        for (const i of [e.a, e.b]) botones[i].classList.add('va'); setTimeout(() => [e.a, e.b].forEach(i => { botones[i].hidden = true; botones[i].classList.remove('va'); }), 320);
        chispa(e.b, '+' + e.gana + (e.racha > 1 ? ' ×' + e.racha : ''));
        if (e.racha === AJ.RACHA_MAX) comenta(['¡Cuatro seguidas! Me va a dar algo.', 'Vas tan deprisa que la gata ha abierto un ojo.'], 'feliz');
      }
      else if (e.k === 'gata') { SON.gata(); gata.classList.remove('llega'); void gata.offsetWidth; gata.classList.add('llega'); }
      else if (e.k === 'miau') { SON.miau(); navigator.vibrate?.(50); guia.paso('gata'); comenta(['Miau, dice. Traducido: «cincuenta puntos, guapa».', 'La gata se va ofendidísima. A dos palmos.', 'He ladrado. Ni caso. Menos mal que tienes dedo.'], 'mareo', true); }
      else if (e.k === 'bosteza') { comenta(['La gata era la única jugada. Se aparta bostezando, sin cobrar.'], 'dormida', true); }
      else if (e.k === 'baraja') { SON.baraja(); monta(); }
      else if (e.k === 'tablero' || e.k === 'ganada') { SON[e.k](); fase = 'cartel'; setTimeout(() => acabaTablero(e.prisa), 500); }
      else if (e.k === 'atascado') { SON.atascado(); fase = 'cartel'; setTimeout(atasco, 600); }
      else if (e.k === 'perdida') { SON.perdida(); fase = 'cartel'; setTimeout(acaba, 700); }
    }
    repinta();
  }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  const boton = (va, txt, otro) => `<button type="button" class="${otro ? 'az-otro' : 'az-boton'}" data-va="${va}">${txt}</button>`;
  function atasco() { if (st.estado !== 'atascado') return; muestra(`<p class="az-sobre">Sin parejas a la vista</p>${K.escena('marruecos', 'mareo', 'Briska propone revolverlo todo con el rabo.')}<p>Te queda <b>${st.barajas}</b> baraja (cuesta ${AJ.BARAJA} puntos).</p>${boton('baraja', 'Barajar')}${boton('rinde', 'Dejarlo aquí', true)}`); }
  function acabaTablero(prisa) {
    if (st.estado === 'ganada') return acaba();
    if (st.estado !== 'tablero') return;
    guia.quita(); K.callaGlobo(marco); K.confeti(marco, 35, ['#1f5f9e', '#1f7a5a', '#c4841d', '#b3362a']);
    muestra(`<p class="az-sobre">${M.TABLEROS[st.tablero].nombre}</p><h2>¡Recogida!</h2>${K.escena('marruecos', 'feliz', K.uno(['La gata busca otra mesa donde estorbar.', 'Briska sirve el té. Se lo bebe ella.']))}<p><b>+${AJ.TABLERO}</b> por el tablero${prisa ? ` · <b>+${prisa}</b> por darte prisa` : ''}</p>${boton('sigue', 'Siguiente: ' + M.TABLEROS[st.tablero + 1].nombre)}`);
  }

  // ---------- el servidor ----------
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Azulejos?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
        if (r.ok && !r.redirected) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      if (k < veces - 1) await new Promise(ok => setTimeout(ok, 900 * (k + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { puntos: st.puntos, parejas: st.parejas, tableros: st.superados, seg: Math.max(1, Math.round(st.t)) };
    if (p.parejas < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    fase = 'final';
    const partida = st, n = st.puntos, todo = st.estado === 'ganada';
    const cab = `<p class="az-sobre">${todo ? '¡Las tres mesas!' : 'Hasta aquí'}</p><h2><span data-cuenta>${n}</span> puntos</h2>${K.escena('marruecos', todo ? 'feliz' : 'dormida', K.uno(todo ? ['El mercader quiere contratarte. Briska pregunta si pagan en croquetas.', 'Ni un azulejo suelto. La gata está indignada.'] : ['Briska se ha dormido encima de los que quedaban.', 'La gata dice que así está mejor la mesa.']))}<p>${st.parejas} parejas · ${st.superados} de ${M.TABLEROS.length} tableros</p>`;
    const pie = boton('otra', 'Otra partida') + boton('sal', 'Salir', true);
    guia.quita(); K.callaGlobo(marco); muestra(cab + '<p>Apuntando…</p>' + pie); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (todo) K.confeti(marco, 60, ['#1f5f9e', '#1f7a5a', '#c4841d', '#b3362a']);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (r === null && !st.parejas) return muestra(cab + pie);
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta partida no cuenta: al mercader no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras los azulejos.'}</p>` + pie);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (todo && !superado) lineas.push('Reto de los azulejos, <b>superado</b>.'); else if (!superado && !todo) lineas.push('El reto es recoger las tres mesas.');
    const fiesta = r.record || (todo && !superado);
    superado = superado || todo; mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="az-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    if (premio) lineas.push('Prueba del maestro, <b>superada</b>.');
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + pie);
    if (fiesta || premio) K.confeti(marco, 40);
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }

  // ---------- partidas ----------
  function nueva(semilla) { st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); enviada = false; fase = 'juego'; cartel.hidden = true; K.callaGlobo(marco); monta(); guia.empieza(); }
  function abre(semilla) {
    pantalla.hidden = false; document.documentElement.classList.add('az-jugando'); nueva(semilla);
    clearInterval(reloj); let antes = performance.now();
    reloj = setInterval(() => { const a = performance.now(); if (fase === 'juego') { M.paso(st, Math.min(1, (a - antes) / 1000)); hud(); } antes = a; }, 250);
  }
  const empezada = () => st && !enviada && st.parejas >= 3;
  function sal() {
    if (empezada()) envia(1);
    clearInterval(reloj); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('az-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; muestra('<h2>Pausa</h2><p>La gata sigue durmiendo. Ella siempre está en pausa.</p>' + boton('vuelve', 'Seguir') + boton('otra', 'Empezar de nuevo', true) + boton('sal', 'Salir', true)); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; }
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'vuelve') pausa(false);
    else if (va === 'sigue') { M.sigue(st); fase = 'juego'; cartel.hidden = true; monta(); }
    else if (va === 'baraja') { fase = 'juego'; cartel.hidden = true; M.baraja(st); eventos(); }
    else if (va === 'rinde') acaba();
    else if (va === 'sal') sal();
    else if (va === 'otra') { if (fase === 'pausa' && empezada()) envia(1); nueva(); }
  });
  mesa.addEventListener('click', e => {
    const b = e.target.closest('.az-ficha, .az-gata'); if (!b || fase !== 'juego') return;
    audio(); botones.forEach(x => x.classList.remove('pista'));
    M.toca(st, +b.dataset.i); eventos();
  });
  $('az-pista').addEventListener('click', () => {
    if (fase !== 'juego' || Date.now() - pistaT < 1500) return; pistaT = Date.now(); audio();
    const j = M.pista(st); if (!j) return;
    for (const i of j) { botones[i].classList.add('pista'); } setTimeout(() => j.forEach(i => botones[i].classList.remove('pista')), 2400); hud();
  });
  $('az-baraja').addEventListener('click', () => { if (fase !== 'juego') return; audio(); M.baraja(st); eventos(); });
  $('az-salir').addEventListener('click', sal);
  $('az-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('az-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('az-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  addEventListener('keydown', e => { if (fase !== 'fuera' && (e.key === 'p' || e.key === 'Escape')) pausa(fase === 'juego'); });
  $('az-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Azulejos = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    repinta: () => { monta(); },
    estado: () => (st ? { fase, tablero: st.tablero, quedan: M.vivas(st).length, puntos: st.puntos, estado: st.estado } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
