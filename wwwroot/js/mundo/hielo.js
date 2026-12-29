// «Briska sobre hielo»: el juego en el navegador (las reglas, en hielo-motor.js): dibujo, dedo, sonido, carteles y el aviso
// al servidor de cada nivel resuelto (con sus jugadas, que allí se vuelven a jugar). Para el duelo queda `window.Hielo`.
(function () {
  const raiz = document.getElementById('hi'); if (!raiz) return;
  const M = window.HieloMotor, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('hi-pantalla'), marco = $('hi-marco'), lienzo = $('hi-canvas'), cartel = $('hi-cartel'), c = lienzo.getContext('2d');
  const D = JSON.parse($('hi-datos').textContent), NIVELES = D.niveles, hechos = D.hechos || {};
  const PRUEBA = +raiz.dataset.prueba || 8, PENDIENTE = 'hi-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'hi-guia', [['patina', 'Desliza el dedo: patino hasta chocar.'], ['pez', 'Pasa por los peces y luego, a la base.', 4500]], 'antartida');
  const guiaPingu = K.guia(marco, 'hi-guia-pingu', [['pingu', 'Choca con el pingüino: sale él patinando.', 4500]], 'antartida');
  const comenta = (frases, animo) => { if (guia.activa || guiaPingu.activa) return; K.globo(marco, 'antartida', K.uno(frases), 2200, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('hi-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { patina: () => { nota(520, .18, 'sine', .04); nota(390, .2, 'sine', .03, .08); }, pez: () => arpegio([988, 1319]), pingu: () => { nota(300, .08, 'square', .08); nota(450, .12, 'square', .07, .09); },
    tope: () => nota(110, .08, 'square', .05), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]) };

  // ---------- estado y dibujo ----------
  let st = null, nivel = 0, fase = 'fuera';   // fuera | juego | cartel
  let t = 40, raf = 0, reloj = 0, antes = 0, anima = null, dice = null;
  function medidas() {
    if (!st) return;
    const { w, h } = st.n, dpr = Math.min(3, window.devicePixelRatio || 1);
    t = Math.floor(Math.min(marco.clientWidth / w, marco.clientHeight / h, 66));
    lienzo.style.width = t * w + 'px'; lienzo.style.height = t * h + 'px';
    lienzo.width = t * w * dpr; lienzo.height = t * h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const xy = i => [(i % st.n.w) * t, Math.floor(i / st.n.w) * t];
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  function pez(x, y, k) {
    const b = Math.sin(reloj * 3 + k) * t * .05;
    c.save(); c.translate(x, y + b); c.rotate(-.25);
    elipse(0, 0, t * .28, t * .15, '#5f93c9'); c.fillStyle = '#5f93c9'; c.beginPath(); c.moveTo(t * .22, 0); c.lineTo(t * .4, -t * .16); c.lineTo(t * .4, t * .16); c.fill();
    elipse(-t * .02, t * .04, t * .18, t * .06, '#cfe6fb'); bola(-t * .16, -t * .04, t * .035, '#10263f'); c.restore();
  }
  /** La base: una caseta roja sobre patas, como las de las bases científicas. Con peces pendientes, cerrada. */
  function base(x, y, abierta) {
    c.save(); c.translate(x, y); c.scale(t / 60, t / 60);
    if (abierta) { c.fillStyle = 'rgba(255,200,80,.5)'; c.beginPath(); c.arc(0, 4, 30 + Math.sin(reloj * 5) * 2, 0, TAU); c.fill(); }
    c.fillStyle = '#3d5a7a'; for (const px of [-17, 13]) c.fillRect(px, 17, 4, 9);
    caja(-22, -9, 44, 28, 4, '#d6402f'); c.fillStyle = '#a52c1f'; c.fillRect(-22, 12, 44, 3);
    caja(-25, -17, 50, 10, 5, '#fff'); c.strokeStyle = '#8fb6dc'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-25, -17, 50, 10, 5); c.stroke();
    c.strokeStyle = '#10263f'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, -17); c.lineTo(14, -29); c.stroke(); c.fillStyle = '#ffd23f'; c.fillRect(14, -29, 11, 7);
    caja(-8, -1, 16, 20, 3, abierta ? '#ffd27a' : '#10263f');
    bola(-15, 2, 4.5, '#fff'); bola(15, 2, 4.5, '#fff'); bola(-15, 2, 3, abierta ? '#ffd27a' : '#6f93b8'); bola(15, 2, 3, abierta ? '#ffd27a' : '#6f93b8');
    if (!abierta) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-5, 4); c.lineTo(5, 14); c.moveTo(5, 4); c.lineTo(-5, 14); c.stroke(); }
    c.restore();
  }
  function pingu(x, y, k) {
    const b = Math.sin(reloj * 2.4 + k * 2) * .06;
    c.save(); c.translate(x, y); c.scale(t / 60, t / 60); c.rotate(b);
    elipse(0, 23, 17, 5, 'rgba(0,30,60,.2)');
    for (const s of [-1, 1]) { elipse(s * 8, 21, 7, 3.5, '#f29a2e'); elipse(s * 17, 3, 4.5, 13, '#1d2a3a', s * .35); }
    elipse(0, 2, 17, 21, '#1d2a3a'); elipse(0, 7, 11, 15, '#fff');
    bola(-5, -9, 3.4, '#fff'); bola(5, -9, 3.4, '#fff'); bola(-5, -9, 1.7, '#111'); bola(5, -9, 1.7, '#111');
    c.fillStyle = '#f29a2e'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.lineTo(0, 3); c.fill();
    c.restore();
  }
  function briska(x, y) {
    c.save(); c.translate(x, y); c.scale(t / 60, t / 60);
    elipse(0, 23, 17, 5, 'rgba(0,30,60,.22)');
    const lado = st.mira === 'L' ? -1 : st.mira === 'R' ? 1 : 0;
    elipse(0, 10, 15, 13, '#2b272e'); c.fillStyle = '#e8642f'; c.fillRect(-13, 3, 26, 6);
    elipse(lado * 5, -8, 15, 14, '#2b272e'); for (const s of [-1, 1]) elipse(lado * 5 + s * 15, -6, 5.5, 11, '#17151a', -s * .35);
    if (st.mira !== 'U') {
      for (const s of [-1, 1]) { bola(lado * 9 + s * 6, -11, 3.2, '#fff'); bola(lado * 10 + s * 6, -11, 1.8, '#3a200c'); }
      elipse(lado * 11, -2, 7, 5, '#3a353e'); elipse(lado * 12, -4, 3.4, 2.4, '#0b0a0d');
    }
    c.fillStyle = '#2b6cb8'; c.beginPath(); c.moveTo(lado * 5 - 11, -18); c.quadraticCurveTo(lado * 5, -36, lado * 5 + 11, -18); c.fill();
    c.fillStyle = '#fff'; c.fillRect(lado * 5 - 12, -21, 24, 4); bola(lado * 5, -30, 3.8, '#fff');
    c.restore();
  }
  function pinta() {
    const { n } = st;
    c.clearRect(0, 0, n.w * t, n.h * t);
    const dura = anima?.dura || .1, q = anima ? Math.min(1, (reloj - anima.t0) / dura) : 1;
    const entre = (a, b) => { const [x0, y0] = xy(a), [x1, y1] = xy(b); return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]; };
    for (let i = 0; i < n.w * n.h; i++) {
      const [x, y] = xy(i);
      if (n.roca[i]) { caja(x + 1, y + 1, t - 2, t - 2, t * .22, '#47617f'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + t * .12, y + t * .45); c.lineTo(x + t * .34, y + t * .1); c.lineTo(x + t * .5, y + t * .3); c.lineTo(x + t * .7, y + t * .14); c.lineTo(x + t * .9, y + t * .45); c.fill(); continue; }
      c.fillStyle = (i % n.w + Math.floor(i / n.w)) % 2 ? '#bfe0f6' : '#cfe9fb'; c.fillRect(x, y, t, t);
      if (n.nieve[i]) { caja(x + 3, y + 3, t - 6, t - 6, t * .3, '#fff'); for (const [dx, dy] of [[.3, .35], [.62, .55], [.42, .72], [.72, .28]]) bola(x + t * dx, y + t * dy, t * .035, '#cfe0f0'); }
      else { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + t * .2, y + t * .42); c.lineTo(x + t * .42, y + t * .2); c.stroke(); }
    }
    // los peces ya comidos siguen ahí hasta que Briska pasa por ellos
    const [bx, by] = anima && anima.quien === 'briska' ? entre(anima.de, anima.a) : xy(st.briska);
    n.peces.forEach((p, k) => { const [x, y] = xy(p); if (!st.comidos.includes(p) || (q < 1 && Math.hypot(x - xy(anima.de)[0], y - xy(anima.de)[1]) > Math.hypot(bx - xy(anima.de)[0], by - xy(anima.de)[1]))) pez(x + t / 2, y + t / 2, k); });
    const [ix, iy] = xy(n.iglu); base(ix + t / 2, iy + t / 2, st.comidos.length === n.peces.length);
    const cosas = st.pinguinos.map((p, k) => ({ i: p, p: () => { const [x, y] = anima && anima.quien === 'pingu' && anima.a === p ? entre(anima.de, anima.a) : xy(p); pingu(x + t / 2, y + t / 2, k); } }));
    cosas.push({ i: st.briska, p: () => briska(bx + t / 2, by + t / 2) });
    cosas.sort((a, b) => a.i - b.i).forEach(o => o.p());
    if (dice && reloj < dice.hasta) { const [x, y] = xy(dice.i); c.font = `800 ${Math.round(t * .34)}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#123a66'; const px = Math.max(t * .9, Math.min(n.w * t - t * .9, x + t / 2)), py = Math.max(t * .4, y + 4); c.strokeText(dice.txt, px, py); c.fillStyle = '#fff'; c.fillText(dice.txt, px, py); }
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    reloj += Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    pinta();
  }

  // ---------- jugar ----------
  function hud() { $('hi-jugadas').textContent = st.hechas.length; }
  function mueve(j) {
    if (fase !== 'juego') return;
    const vale = M.juega(st, j);
    anima = null;
    for (const e of st.ev) {
      SON[e.k]?.();
      if (e.k === 'patina' || e.k === 'pingu') {
        const celdas = Math.abs(e.a - e.de) < st.n.w ? Math.abs(e.a - e.de) : Math.abs(e.a - e.de) / st.n.w;
        anima = { quien: e.k === 'pingu' ? 'pingu' : 'briska', de: e.de, a: e.a, t0: reloj, dura: .06 + .045 * celdas };
        if (e.k === 'patina') guia.paso('patina'); else { guiaPingu.paso('pingu'); navigator.vibrate?.(25); dice = { i: e.a, txt: K.uno(['¡Yujuuu!', '¡Eh!', 'Cuac… digo, no.']), hasta: reloj + 1 }; }
      }
      else if (e.k === 'pez') { guia.paso('pez'); navigator.vibrate?.(12); dice = { i: e.i, txt: st.comidos.length === st.n.peces.length ? '¡A la base!' : '¡Ñam!', hasta: reloj + 1 }; }
      else if (e.k === 'tope') { if (Math.random() < .4) comenta(['Por ahí no hay sitio ni para un bigote.', 'Empujo y no patino. Raro.'], 'normal'); }
      else if (e.k === 'ganado') { fase = 'cartel'; setTimeout(acaba, 800); }
    }
    if (vale) hud();
  }
  function deshaz() { if (fase !== 'juego') return; anima = null; if (M.deshaz(st)) { nota(440, .06, 'sine', .05); hud(); } }
  let toque = null;
  marco.addEventListener('pointerdown', e => { if (e.target.closest('.hi-cartel')) return; e.preventDefault(); audio(); toque = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { marco.setPointerCapture(e.pointerId); } catch { } });
  marco.addEventListener('pointerup', e => {
    if (!toque || e.pointerId !== toque.id || fase !== 'juego') return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque = null;
    if (Math.hypot(dx, dy) > 18) mueve(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
  });
  marco.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase !== 'juego') return;
    const d = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key];
    if (d) { e.preventDefault(); audio(); mueve(d); } else if (e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); deshaz(); }
  });

  // ---------- niveles, carteles y servidor ----------
  const total = () => Object.entries(hechos).reduce((s, [k, v]) => s + (NIVELES[k] ? M.puntos(v, NIVELES[k].par) : 0), 0);
  const estrellas = k => '★'.repeat(M.estrellas(hechos[k], NIVELES[k].par));
  function lista() {
    $('hi-niveles').innerHTML = NIVELES.map((n, k) => `<li><button type="button" class="${hechos[k] ? 'hecho' : ''}" data-n="${k}"${k && !hechos[k - 1] ? ' disabled' : ''}>${k + 1}<small>${n.nombre}</small><i>${hechos[k] ? estrellas(k) : '&nbsp;'}</i></button></li>`).join('');
    $('hi-total').textContent = total(); $('hi-hechos').textContent = Object.keys(hechos).length + '/' + NIVELES.length;
  }
  $('hi-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; audio(); abre(+b.dataset.n); });
  function monta(k) {
    nivel = k; st = M.crear(NIVELES[k].filas); fase = 'juego'; anima = null; dice = null; cartel.hidden = true; K.callaGlobo(marco);
    $('hi-cual').textContent = `${k + 1} · ${NIVELES[k].nombre}`; $('hi-par').textContent = NIVELES[k].par; medidas(); hud();
    guia.quita(); guiaPingu.quita(); (st.pinguinos.length ? guiaPingu : guia).empieza();
  }
  function abre(k) { pantalla.hidden = false; document.documentElement.classList.add('hi-jugando'); monta(k); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() { cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('hi-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Hielo?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
        if (r.ok && !r.redirected) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      if (k < veces - 1) await new Promise(ok => setTimeout(ok, 900 * (k + 1)));
    }
    return null;
  }
  // lo que no llegó se manda por orden (cada nivel necesita el anterior)
  const pendientes = () => { try { return JSON.parse(localStorage.getItem(PENDIENTE)) || []; } catch { return []; } };
  const guarda = l => { try { localStorage.setItem(PENDIENTE, JSON.stringify(l)); } catch { } };
  async function vacia(veces) {
    let ultimo = null;
    for (const p of pendientes()) {
      const r = await manda1(p, veces); if (!r) return null;
      guarda(pendientes().filter(q => q.jugadas !== p.jugadas || q.nivel !== p.nivel)); ultimo = r;
    }
    return ultimo;
  }
  async function acaba() {
    guia.quita(); guiaPingu.quita(); K.callaGlobo(marco);
    const k = nivel, n = st.hechas.length, par = NIVELES[k].par, e = M.estrellas(n, par), antesHechos = Object.keys(hechos).length;
    hechos[k] = hechos[k] ? Math.min(hechos[k], n) : n;
    const ultimo = k === NIVELES.length - 1;
    const frase = K.uno(e === 3 ? ['Los pingüinos levantan cartelitos: diez, diez y un pez.', 'Briska pide patinar otra vez. Sin motivo.'] : e === 2 ? ['Muy bien. Un pingüino dice que él lo habría hecho de barriga.'] : ['Ha llegado. Después de visitar toda la Antártida.']);
    const cab = `<p class="hi-sobre">${NIVELES[k].nombre}</p><h2>${'★'.repeat(e)}${'☆'.repeat(3 - e)}</h2>${K.escena('antartida', e === 3 ? 'feliz' : 'normal', frase)}<p><b>${n}</b> jugadas (3 ★ con ${par}) · <b>+${M.puntos(n, par)}</b></p>`;
    const pie = (ultimo ? '' : '<button type="button" class="hi-boton" data-va="sigue">Siguiente nivel</button>') + '<button type="button" class="hi-otro" data-va="repite">Repetirlo</button><button type="button" class="hi-otro" data-va="sal">Los niveles</button>';
    muestra(cab + pie);
    if (e === 3) K.confeti(marco, 40, ['#2b6cb8', '#e8642f', '#fff', '#bfe0f6']);
    if (antesHechos < PRUEBA && Object.keys(hechos).length >= PRUEBA) K.confeti(marco, 60, ['#2b6cb8', '#e8642f', '#fff']);
    guarda([...pendientes(), { nivel: k, jugadas: st.hechas }]);
    const r = await vacia(3);
    if (fase !== 'cartel' || nivel !== k) return;
    const extra = !r ? 'Sin conexión: se apuntará la próxima vez que abras el hielo.' : r.rechazada ? 'Este no se ha podido apuntar.'
      : [r.record ? `<b>¡Récord!</b> ${r.total} puntos en total.` : `${r.total} puntos en total.`, antesHechos < PRUEBA && r.superada ? 'Reto del hielo, <b>superado</b>.' : ''].join(' ');
    const premio = r && !r.rechazada ? (r.briskas || []).map(b => `<p class="hi-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba del maestro, <b>superada</b>.</p>`).join('') : '';
    muestra(cab + premio + `<p>${extra}</p>` + pie);
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') monta(nivel + 1); else if (va === 'repite') monta(nivel); else sal();
  });
  $('hi-salir').addEventListener('click', sal);
  $('hi-deshaz').addEventListener('click', () => { audio(); deshaz(); });
    $('hi-repite').addEventListener('click', () => { if (fase === 'juego') monta(nivel); });
  const bMudo = $('hi-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('hi-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Hielo = {
    empezar: n => abre(Math.max(0, Math.min(NIVELES.length - 1, n | 0))),
    puntos: () => total(),
    partida: () => st,
    estado: () => (st ? { fase, nivel, jugadas: st.hechas.length, ganado: st.ganado } : null),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
