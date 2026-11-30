// Portada del calendario de adviento (Javier, 2026-11-30): un regalo que se abre, el vídeo de Javi adornado con
// rótulos, un pase de cuadros navideños con su villancico y la frase final. Sale sola la primera vez (desde el 1 de
// diciembre) y luego con el botón 🎬. Todo se sincroniza con el tiempo del vídeo y del audio.
(() => {
  const pt = document.getElementById('portada');
  if (!pt) return;
  const $ = id => document.getElementById(id);
  const video = $('pt-video'), audio = $('pt-audio');
  const clave = pt.dataset.clave, base = pt.dataset.base;
  const r = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Guion ----------
  // Rótulos sobre el vídeo (segundos del vídeo). La segunda mitad apenas tiene sonido: ahí van los chistes.
  const ROTULOS = [
    { t: 0.6, f: 3.4, c: 'creditos', txt: 'Javi Producciones presenta…' },
    { t: 3.8, f: 7.8, c: 'titulo', txt: 'Adviento ' + (pt.dataset.clave.match(/\d{4}/) || [''])[0] },
    { t: 23.0, f: 26.6, txt: 'Ese gorro tiene vida propia 🎅' },
    { t: 27.4, f: 31.4, txt: '🔇 Versión acústica… muy acústica' },
    { t: 32.4, f: 36.6, txt: 'Sentimiento: 10 · Volumen: 0' },
    { t: 39.0, f: 41.4, txt: 'Atención: artista invitado 👀' },
    { t: 41.6, f: 44.4, c: 'estrella', txt: '⭐ Artista invitado ⭐' },
    { t: 44.7, f: 99, c: 'serio', txt: 'Y ahora, en serio… ❤' },
  ];
  // Pase de cuadros (segundos del villancico, que dura 28 s): 7 cuadros de 3,3 s y la frase final a los 23,3 s.
  const PASO = 3.3, FINAL = 23.3;
  const DIAPOS = [
    { img: base + '1.jpg', txt: 'Llega diciembre…', desde: 10, hasta: 75 },
    { img: base + '2.jpg', txt: '24 días por delante', desde: 70, hasta: 30 },
    { img: base + '3.jpg', txt: '24 casillas con sorpresa', desde: 30, hasta: 75 },
    { img: base + '4.jpg', txt: 'Enigmas, fotos, juegos y vales', desde: 80, hasta: 35 },
    { img: base + '5.jpg', txt: 'Cada enigma esconde una letra', desde: 15, hasta: 60 },
    { img: base + '6.jpg', txt: 'Y las letras, una frase secreta', desde: 85, hasta: 55 },
    { img: base + '7.jpg', txt: 'Lo ha preparado alguien con barba y gorro rojo… ¿te suena? 🎅', desde: 50, hasta: 50 },
  ];

  // ---------- Sonidos sintetizados (campanitas) ----------
  let AC = null;
  const iniciaAudio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } };
  function campana(f, t, vol) {
    if (!AC) return;
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + (t || 0);
    o.type = 'sine'; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 1);
  }
  const ding = () => { campana(1568, 0, 0.05); campana(2093, 0.07, 0.035); };
  const abrirSon = () => [784, 988, 1175, 1568, 1976].forEach((f, i) => campana(f, i * 0.07, 0.06));

  // ---------- Decorado: guirnalda y nieve ----------
  const colores = ['#ff5a5f', '#ffd166', '#5ee08a', '#5aa9ff', '#ff8fc7', '#fff1a8'];
  let decorado = false;
  function decorar() {
    const g = pt.querySelector('.pt-guirnalda'), w = g.clientWidth || innerWidth;
    const ondas = Math.max(3, Math.round(w / 78)), p = w / ondas, caida = 16, y0 = 4;
    let d = `M0 ${y0}`, bombillas = '';
    for (let k = 0; k < ondas; k++) {
      d += ` Q${k * p + p / 2} ${y0 + 2 * caida} ${(k + 1) * p} ${y0}`;
      for (const t of [.25, .5, .75]) {
        const x = k * p + t * p, y = y0 + 2 * (1 - t) * t * 2 * caida, c = colores[(k * 3 + t * 4 - 1) % colores.length];
        bombillas += `<i style="left:${x}px;top:${y}px;color:${c};background:${c};animation-delay:${r(0, 1.8).toFixed(2)}s"></i>`;
      }
    }
    g.innerHTML = `<svg width="${w}" height="${y0 + 2 * caida}"><path d="${d}" fill="none" stroke="#2c3b2f" stroke-width="2" /></svg>` + bombillas;
    if (decorado) return;
    decorado = true;
    const nieve = pt.querySelector('.pt-nieve');
    for (let i = 0; i < 50; i++) {
      const s = document.createElement('span'); s.className = 'p-nieve';
      const dur = r(9, 18);
      s.style.left = r(0, 100) + 'vw';
      s.style.animationDuration = dur + 's, ' + r(2, 5) + 's';
      s.style.animationDelay = -r(0, dur) + 's, ' + -r(0, 3) + 's';
      s.style.scale = r(.4, 1.1); s.style.opacity = r(.35, .9);
      nieve.appendChild(s);
    }
    const est = pt.querySelector('.pt-estrellas');
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('i');
      s.style.left = r(0, 100) + '%'; s.style.top = r(0, 75) + '%'; s.style.scale = r(.4, 1.3);
      s.style.animationDelay = -r(0, 3) + 's'; s.style.animationDuration = r(1.8, 3.6) + 's';
      est.appendChild(s);
    }
  }
  function corazones() {
    const nieve = pt.querySelector('.pt-nieve');
    for (let i = 0; i < 22; i++) {
      const h = document.createElement('span'); h.className = 'p-corazon'; h.textContent = '♥';
      h.style.left = r(5, 95) + 'vw'; h.style.color = i % 3 ? '#ff5a7a' : '#ffd166';
      h.style.animationDuration = r(4, 7) + 's, ' + r(2, 4) + 's';
      h.style.animationDelay = r(0, 2) + 's, 0s';
      h.style.scale = r(.8, 1.7);
      nieve.appendChild(h); setTimeout(() => h.remove(), 10000);
    }
  }

  // ---------- Escenas ----------
  let escena = null, reloj = 0, rotuloActual = -1, diapoActual = -1, finalHecho = false, inicioSinAudio = 0;
  function ir(e) {
    escena = e;
    pt.dataset.escena = e;
    pt.querySelectorAll('.pt-escena').forEach(s => s.classList.toggle('activa', s.dataset.e === e));
  }

  function abrir(conRegalo) {
    pt.hidden = false;
    document.documentElement.classList.add('pt-abierta');
    decorar();
    video.preload = 'auto'; audio.preload = 'auto';   // solo se baja al abrirla, no en cada visita al calendario
    // Precarga de los cuadros mientras se ve el regalo o el vídeo
    const cont = $('pt-diapos');
    if (!cont.children.length)
      cont.innerHTML = DIAPOS.map((d, i) => `<img src="${d.img}" alt="" data-i="${i}" style="--desde:${d.desde}%;--hasta:${d.hasta}%" />`).join('');
    if (conRegalo) { pt.classList.remove('abierto'); ir('regalo'); }
    else empiezaVideo();
  }

  function cerrar() {
    cancelAnimationFrame(reloj);
    video.pause(); audio.pause();
    pt.hidden = true;
    document.documentElement.classList.remove('pt-abierta');
    try { (pt.dataset.admin === '1' ? sessionStorage : localStorage).setItem(clave, '1'); } catch { }
  }

  function empiezaVideo() {
    ir('video');
    rotuloActual = -1; $('pt-rotulos').innerHTML = '';
    try { video.currentTime = 0; } catch { }
    video.muted = false;
    const p = video.play();
    if (p && p.catch) p.catch(() => { video.muted = true; video.play().catch(() => empiezaPase()); });
    cancelAnimationFrame(reloj); reloj = requestAnimationFrame(tic);
  }

  function empiezaPase() {
    video.pause();
    ir('pase');
    diapoActual = -1; finalHecho = false;
    $('pt-diapos').querySelectorAll('img').forEach(i => i.classList.remove('activa', 'sale'));
    $('pt-texto').classList.remove('ver');
    pt.classList.remove('final-dentro');
    try { audio.currentTime = 0; } catch { }
    inicioSinAudio = performance.now();
    const p = audio.play();
    if (p && p.catch) p.catch(() => { });
    cancelAnimationFrame(reloj); reloj = requestAnimationFrame(tic);
  }

  // Tiempo del pase: el del audio si suena; si no (sin audio o bloqueado), el reloj del navegador.
  const tiempoPase = () => (!audio.paused && audio.currentTime > 0) ? audio.currentTime : (performance.now() - inicioSinAudio) / 1000;

  function tic() {
    if (escena === 'video') {
      const t = video.currentTime;
      const i = ROTULOS.findIndex(x => t >= x.t && t < x.f);
      if (i !== rotuloActual) {
        rotuloActual = i;
        const cont = $('pt-rotulos');
        cont.querySelectorAll('.pt-rotulo').forEach(el => { el.classList.add('sale'); setTimeout(() => el.remove(), 500); });
        if (i >= 0) {
          const x = ROTULOS[i], el = document.createElement('div');
          el.className = 'pt-rotulo ' + (x.c || 'cartel'); el.innerHTML = esc(x.txt);
          if (!x.c) el.style.rotate = r(-4, 4).toFixed(1) + 'deg';
          cont.appendChild(el);
          if (!x.c || x.c === 'estrella') ding();
        }
      }
      if (video.ended || (video.duration && t >= video.duration - 0.05)) { empiezaPase(); return; }
    } else if (escena === 'pase') {
      const t = tiempoPase();
      const i = Math.min(DIAPOS.length - 1, Math.floor(t / PASO));
      if (i > diapoActual && t < FINAL) {   // solo hacia delante (el reloj puede saltar un poco al arrancar el audio)
        const imgs = $('pt-diapos').querySelectorAll('img');
        imgs.forEach(im => { if (im.classList.contains('activa')) { im.classList.remove('activa'); im.classList.add('sale'); setTimeout(() => im.classList.remove('sale'), 1400); } });
        imgs[i].classList.add('activa');
        diapoActual = i;
        const tx = $('pt-texto');
        tx.classList.remove('ver'); void tx.offsetWidth;
        setTimeout(() => { if (diapoActual === i && escena === 'pase') { tx.textContent = DIAPOS[i].txt; tx.classList.add('ver'); } }, 350);
      }
      if (t >= FINAL && !finalHecho) {
        finalHecho = true;
        $('pt-texto').classList.remove('ver');
        ir('final');
        setTimeout(corazones, 4600);
      }
    } else return;
    reloj = requestAnimationFrame(tic);
  }

  // ---------- Controles ----------
  $('pt-abrir').addEventListener('click', () => {
    iniciaAudio(); abrirSon();
    // Desbloquea el audio del villancico con este mismo toque (iOS solo deja sonar lo que arranca un toque)
    try { const p = audio.play(); if (p && p.then) p.then(() => { if (escena !== 'pase') { audio.pause(); audio.currentTime = 0; } }).catch(() => { }); } catch { }
    pt.classList.add('abierto');
    empiezaVideo();
  });
  $('pt-saltar').addEventListener('click', empiezaPase);
  $('pt-cerrar').addEventListener('click', cerrar);
  $('pt-calendario').addEventListener('click', cerrar);
  $('pt-otra').addEventListener('click', () => { iniciaAudio(); audio.pause(); empiezaVideo(); });
  video.addEventListener('error', () => { if (escena === 'video') empiezaPase(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pt.hidden) cerrar(); });
  document.addEventListener('visibilitychange', () => {
    if (pt.hidden) return;
    if (document.hidden) { video.pause(); audio.pause(); }
    else if (escena === 'video') video.play().catch(() => { });
  });
  addEventListener('resize', () => { if (!pt.hidden) decorar(); });

  window.portada = { abrir };   // para abrirla a mano (y en las pruebas)
  const ver = $('pt-ver');
  if (ver) ver.addEventListener('click', () => abrir(true));
  // Raquel: la primera vez (localStorage). Javi en vista previa: una vez por sesión; con ?portada=1, siempre.
  const admin = pt.dataset.admin === '1', almacen = admin ? sessionStorage : localStorage;
  let vista = false; try { vista = almacen.getItem(clave) === '1'; } catch { }
  if (pt.dataset.sola === '1' && (!vista || location.search.includes('portada'))) abrir(true);
})();
