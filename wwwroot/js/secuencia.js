// Secuencia navideña: 9 adornos de colores se encienden en orden y hay que repetirlos. Cada nivel, un paso más.
// Para despistar, cada 3-5 niveles Briskanguro cruza la pantalla dando saltos mientras se enseña la secuencia.
// Sirve para la zona Juegos (récord en este móvil) y para la casilla del adviento que da un vale al batir el
// récord N veces (data-url: el servidor guarda récord y récords batidos; el admin solo juega, no guarda).
(() => {
  const R = document.getElementById('sq');
  if (!R) return;
  const $ = s => R.querySelector(s);
  const D = R.dataset;
  const adviento = !!D.url, admin = D.admin === '1', meta = +D.meta || 0;
  const ADORNOS = [
    ['🎄', '#22c55e'], ['⭐', '#facc15'], ['🎁', '#ef4444'],
    ['🔔', '#fb923c'], ['❄️', '#22d3ee'], ['🦌', '#a855f7'],
    ['🍪', '#f472b6'], ['🧦', '#3b82f6'], ['☃️', '#e2e8f0'],
  ];
  const NOTAS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];   // pentatónica: siempre suena bonito

  // ---------- Récord ----------
  const claveLocal = 'sq-record:' + (D.uid || '');
  const claveAdmin = 'sq-adv-admin:' + (D.dia || '');
  let record = 0, batidos = 0;
  if (adviento) {
    record = +D.record || 0; batidos = +D.batidos || 0;
    if (admin) try { const s = JSON.parse(sessionStorage.getItem(claveAdmin) || 'null'); if (s) { record = s.record; batidos = s.batidos; } } catch { }
  } else {
    try { record = +localStorage.getItem(claveLocal) || 0; } catch { }
  }

  // ---------- Sonido (sintetizado) ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const audio = () => {
    try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; }
  };
  // Campanita: seno + armónico que se apaga despacio
  function campana(f, dur = 0.5, vol = 0.28, retraso = 0) {
    if (!AC || mudo) return;
    const t = AC.currentTime + retraso;
    for (const [k, v] of [[1, 1], [2.01, 0.35], [3.98, 0.12]]) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = f * k;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * (k === 1 ? 1 : 0.5));
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function fallo() {
    if (!AC || mudo) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.45);
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.52);
  }
  function boing(retraso) {
    if (!AC || mudo) return;
    const t = AC.currentTime + retraso, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.12); o.frequency.exponentialRampToValueAtTime(380, t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.25);
  }
  const fanfarria = () => [0, 2, 4, 5].forEach((n, i) => campana(NOTAS[n] , 0.6, 0.22, i * 0.11));
  const botonSonido = $('#sq-sonido');
  const pintaSonido = () => { if (botonSonido) botonSonido.textContent = mudo ? '🔇' : '🔊'; };
  pintaSonido();
  botonSonido?.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } audio(); pintaSonido(); });

  // ---------- Tablero ----------
  const rejilla = $('#sq-rejilla');
  rejilla.innerHTML = ADORNOS.map(([e, c], i) => `<button type="button" class="sq-celda" data-i="${i}" style="--c:${c}" aria-label="Adorno ${i + 1}"><span>${e}</span></button>`).join('');
  const celdas = [...rejilla.children];
  const titulo = $('#sq-titulo'), sub = $('#sq-sub'), nivelEl = $('#sq-nivel'), recordEl = $('#sq-record');
  const inicio = $('#sq-inicio'), fin = $('#sq-fin'), escena = $('#sq-escena');

  let secuencia = [], paso = 0, fase = 'parado', nivel = 0, proximoCanguro = 0, partida = 0;
  const espera = ms => new Promise(r => setTimeout(r, ms));

  function enciende(i, ms) {
    const c = celdas[i];
    c.classList.remove('luz'); void c.offsetWidth; c.classList.add('luz');
    campana(NOTAS[i], Math.max(0.35, ms / 1000 + 0.15));
    setTimeout(() => c.classList.remove('luz'), ms);
  }

  function pintaMarcador() {
    nivelEl.textContent = nivel;
    recordEl.textContent = record;
    const est = $('#sq-estrellas');
    if (est && meta) est.innerHTML = Array.from({ length: meta }, (_, k) => `<i class="${k < batidos ? 'si' : ''}">★</i>`).join('');
  }

  // Briskanguro cruza la pantalla dando saltos (solo despista: no se puede tocar)
  function canguro(duracion) {
    const k = document.createElement('img');
    k.src = '/img/briska/briskanguro.png'; k.alt = ''; k.className = 'sq-canguro';
    const izq = Math.random() < 0.5;
    k.style.setProperty('--desde', izq ? '-30vw' : '110vw');
    k.style.setProperty('--hasta', izq ? '110vw' : '-30vw');
    k.style.setProperty('--gira', izq ? '1' : '-1');
    k.style.setProperty('--alto', (15 + Math.random() * 45) + '%');
    k.style.setProperty('--dur', duracion + 'ms');
    const saltos = Math.max(3, Math.round(duracion / 520));
    k.style.setProperty('--saltos', saltos);
    escena.appendChild(k);
    for (let s = 0; s < saltos; s++) boing(s * duracion / saltos / 1000);
    setTimeout(() => k.remove(), duracion + 100);
  }

  async function ensenar() {
    fase = 'mira';
    const p = partida;
    titulo.textContent = 'Mira 👀';
    sub.textContent = nivel === 1 ? 'Fíjate en qué adorno se enciende' : `Nivel ${nivel}: ${secuencia.length} pasos`;
    R.classList.add('mirando');
    await espera(nivel === 1 ? 700 : 550);
    const on = Math.max(260, 520 - nivel * 14), off = Math.max(140, 230 - nivel * 6);
    if (nivel >= 3 && nivel >= proximoCanguro) {
      canguro(Math.max(1600, secuencia.length * (on + off) + 600));
      proximoCanguro = nivel + 3 + Math.floor(Math.random() * 3);   // cada 3-5 niveles
    }
    for (const i of secuencia) {
      if (p !== partida) return;
      enciende(i, on);
      await espera(on + off);
    }
    if (p !== partida) return;
    R.classList.remove('mirando');
    fase = 'turno'; paso = 0;
    titulo.textContent = 'Tu turno';
    sub.textContent = `Repite ${secuencia.length === 1 ? '1 paso' : secuencia.length + ' pasos'} en el mismo orden`;
  }

  function siguiente() {
    nivel++;
    let n;
    do n = Math.floor(Math.random() * 9); while (secuencia.length && n === secuencia[secuencia.length - 1] && Math.random() < 0.7);
    secuencia.push(n);
    pintaMarcador();
    ensenar();
  }

  function empezar() {
    audio();
    partida++;
    secuencia = []; nivel = 0;
    proximoCanguro = 3 + Math.floor(Math.random() * 3);
    inicio.hidden = true; fin.hidden = true;
    R.classList.add('jugando');
    siguiente();
  }

  rejilla.addEventListener('pointerdown', e => {
    const c = e.target.closest('.sq-celda');
    if (!c || fase !== 'turno') return;
    e.preventDefault();
    audio();
    const i = +c.dataset.i;
    if (i !== secuencia[paso]) { perder(i); return; }
    enciende(i, 260);
    paso++;
    if (paso === secuencia.length) {
      fase = 'bien';
      titulo.textContent = ['¡Bien!', '¡Eso es!', '¡Perfecto!', '¡Toma ya!', '¡Crack!'][Math.floor(Math.random() * 5)];
      sub.textContent = nivel + 1 > record && record > 0 ? '¡Vas a por el récord! 🔥' : 'Un paso más…';
      R.classList.add('acierto'); setTimeout(() => R.classList.remove('acierto'), 500);
      setTimeout(siguiente, 750);
    }
  });

  async function perder(tocada) {
    fase = 'fin';
    fallo();
    const buena = secuencia[paso];
    celdas[tocada].classList.add('mal');
    R.classList.add('temblor');
    setTimeout(() => { celdas[tocada].classList.remove('mal'); R.classList.remove('temblor'); }, 500);
    await espera(450);
    for (let k = 0; k < 2; k++) { celdas[buena].classList.add('era'); await espera(330); celdas[buena].classList.remove('era'); await espera(200); }
    const puntos = nivel - 1;
    const nuevo = puntos > record && puntos > 0;
    let sinGuardar = false;
    if (adviento && nuevo) {
      if (admin) { record = puntos; batidos++; try { sessionStorage.setItem(claveAdmin, JSON.stringify({ record, batidos })); } catch { } }
      else {
        // Lo cuenta el servidor: si no se puede guardar, no se da por batido
        sinGuardar = true;
        for (let k = 0; k < 3 && sinGuardar; k++) {
          try {
            const r = await fetch(D.url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': document.querySelector('input[name="__RequestVerificationToken"]')?.value || '' },
              body: JSON.stringify({ nivel: puntos }),
            });
            if (r.ok) { const j = await r.json(); record = j.record; batidos = j.batidos; sinGuardar = false; }
          } catch { }
          if (sinGuardar) await espera(1200);
        }
      }
    } else if (nuevo) {
      record = puntos;
      try { localStorage.setItem(claveLocal, record); } catch { }
    }
    pintaMarcador();
    mostrarFin(puntos, nuevo && !sinGuardar);
    window.marcaJuego?.('secuencia', puntos);   // récords de la casa (y dado del día si llega al nivel 7)
    if (sinGuardar) sub.textContent = 'No se ha podido guardar el récord (¿sin cobertura?). Vuelve a intentarlo.';
  }

  function mostrarFin(puntos, nuevo) {
    R.classList.remove('jugando', 'mirando');
    titulo.textContent = nuevo ? '¡Nuevo récord! 🏆' : 'Uy, ese no era';
    sub.textContent = puntos === 0 ? 'A la primera… ¡otra vez!' : `Llegaste al nivel ${puntos}`;
    const ganado = adviento && meta && batidos >= meta;
    let txt;
    if (ganado) txt = `<p class="sq-grande">🎟️</p><p><b>¡Vale conseguido!</b></p><p class="suave2">${meta} récords batidos. Te lo has ganado.</p>
      <button type="button" class="btn sq-btn" id="sq-ver">Ver mi vale</button>`;
    else {
      const frases = nuevo
        ? ['¡Esa memoria está on fire! 🔥', 'Briskanguro no ha podido contigo 🦘', 'Papá Noel toma nota 🎅']
        : ['Briskanguro te ha despistado, ¿eh? 🦘', 'Ni Rudolph se acordaría de tanto 🦌', 'Respira, polvorón, y otra vez 🍪', 'La próxima es la buena ✨'];
      txt = `<p class="sq-frase">${frases[Math.floor(Math.random() * frases.length)]}</p>`;
      if (adviento && meta) txt += `<p class="suave2">${batidos} de ${meta} récords batidos · tu récord: ${record}</p>`;
      txt += `<button type="button" class="btn sq-btn" id="sq-otra">Otra vez</button>`;
      if (nuevo) fanfarria();
    }
    if (ganado) fanfarria();
    fin.innerHTML = txt;
    fin.hidden = false;
    fin.querySelector('#sq-otra')?.addEventListener('click', empezar);
    fin.querySelector('#sq-ver')?.addEventListener('click', () => {
      if (admin) { document.getElementById('sq-vale')?.scrollIntoView({ behavior: 'smooth' }); return; }
      location.reload();
    });
  }

  $('#sq-empezar').addEventListener('click', empezar);
  window.cursorTeclas?.('.sq-celda');   // ordenador: flechas + Intro
  window.secuencia = { canguro };   // para las capturas de prueba
  document.addEventListener('visibilitychange', () => { try { if (document.hidden) AC?.suspend(); else AC?.resume(); } catch { } });
  pintaMarcador();
})();
