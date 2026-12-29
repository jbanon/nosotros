// «La llama de Briska»: el juego en el navegador (las reglas, en llama-motor.js): dibujo, dedo, sonido, carteles y el aviso
// al servidor de cada nivel resuelto (con sus jugadas, que allí se vuelven a jugar). Para el duelo queda `window.Llama`.
(function () {
  const raiz = document.getElementById('ll'); if (!raiz) return;
  const M = window.LlamaMotor, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('ll-pantalla'), marco = $('ll-marco'), lienzo = $('ll-canvas'), cartel = $('ll-cartel'), c = lienzo.getContext('2d');
  const D = JSON.parse($('ll-datos').textContent), NIVELES = D.niveles, hechos = D.hechos || {};
  const PRUEBA = +raiz.dataset.prueba || 6, PENDIENTE = 'll-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'll-guia', [['anda', 'Toca una casilla o desliza el dedo.'], ['empuja', 'Empuja la piedra hasta el sol.', 4500]], 'peru');
  const guiaLlama = K.guia(marco, 'll-guia-llama', [['ladra', 'La llama no se empuja. Ponte en línea y toca «¡Guau!».', 5500]], 'peru');
  const comenta = (frases, animo) => { if (guia.activa || guiaLlama.activa) return; K.globo(marco, 'peru', K.uno(frases), 2200, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('ll-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { anda: () => nota(330, .05, 'sine', .05), empuja: () => nota(120, .12, 'sawtooth', .06), sol: () => arpegio([659, 880, 1047]), ladra: () => { nota(260, .09, 'square', .1); nota(220, .12, 'square', .1, .11); },
    atasco: () => nota(90, .12, 'square', .06), muro: () => nota(140, .06, 'sine', .05), llama: () => nota(700, .2, 'sine', .05), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]) };

  // ---------- estado y dibujo ----------
  let st = null, nivel = 0, fase = 'fuera';   // fuera | juego | cartel
  let t = 40, ox = 0, oy = 0, raf = 0, reloj = 0, antes = 0, camino = [], caminoT = 0, anima = null, dice = null;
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
  function sol(x, y, encendido) {
    c.save(); c.translate(x, y); c.strokeStyle = encendido ? '#fff3a8' : '#e2a020'; c.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, -t * .2); c.lineTo(0, -t * (encendido ? .46 : .34)); c.stroke(); }
    bola(0, 0, t * .15, encendido ? '#fff3a8' : '#e2a020'); c.restore();
  }
  function llama(x, y) {
    const b = Math.sin(reloj * 2) * t * .015;
    c.save(); c.translate(x, y); c.scale(t / 60, t / 60);
    elipse(2, 24, 24, 5, 'rgba(0,0,0,.28)');
    elipse(5, 9, 21, 14, '#f2e3c6');
    c.fillStyle = '#f2e3c6'; c.beginPath(); c.roundRect(-20, -18 + b, 14, 30, 7); c.fill();
    elipse(-14, -16 + b, 11, 9, '#f2e3c6');
    for (const s of [-19, -9]) elipse(s, -27 + b, 2.8, 7, '#e0c99c', s < -14 ? -.25 : .25);
    c.strokeStyle = '#3a220c'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-18, -17 + b); c.quadraticCurveTo(-16, -15 + b, -14, -17 + b); c.stroke();
    elipse(-21, -12 + b, 5.5, 4, '#e0c99c'); bola(-23, -13 + b, 1.4, '#3a220c');
    c.fillStyle = '#c8362f'; c.fillRect(-1, -3, 17, 14); c.fillStyle = '#ffd23f'; c.fillRect(-1, 1, 17, 3); c.fillStyle = '#1e8a8a'; c.fillRect(-1, 6, 17, 3);
    bola(-9, -23 + b, 2.6, '#c8362f');
    c.restore();
  }
  function briska(x, y) {
    c.save(); c.translate(x, y); c.scale(t / 60, t / 60);
    elipse(0, 23, 17, 5, 'rgba(0,0,0,.28)');
    const lado = st.mira === 'L' ? -1 : st.mira === 'R' ? 1 : 0;
    elipse(0, 10, 15, 13, '#2b272e');
    elipse(lado * 5, -8, 15, 14, '#2b272e'); for (const s of [-1, 1]) elipse(lado * 5 + s * 15, -6, 5.5, 11, '#17151a', -s * .35);
    if (st.mira !== 'U') {
      for (const s of [-1, 1]) { bola(lado * 9 + s * 6, -11, 3.2, '#fff'); bola(lado * 10 + s * 6, -11, 1.8, '#3a200c'); }
      elipse(lado * 11, -2, 7, 5, '#3a353e'); elipse(lado * 12, -4, 3.4, 2.4, '#0b0a0d');
    }
    c.fillStyle = '#c8362f'; c.beginPath(); c.moveTo(lado * 5 - 11, -18); c.quadraticCurveTo(lado * 5, -36, lado * 5 + 11, -18); c.fill();
    c.fillStyle = '#ffd23f'; c.fillRect(lado * 5 - 11, -21, 22, 3); bola(lado * 5, -30, 3.4, '#ffd23f');
    c.restore();
  }
  function piedra(x, y, puesta) {
    caja(x + t * .1, y + t * .16, t * .8, t * .76, t * .14, 'rgba(0,0,0,.3)');
    caja(x + t * .1, y + t * .1, t * .8, t * .76, t * .14, puesta ? '#e8b64c' : '#8f8a80');
    caja(x + t * .17, y + t * .17, t * .66, t * .58, t * .1, puesta ? '#ffd978' : '#aaa498');
    if (puesta) sol(x + t * .5, y + t * .46, false);
    else { c.strokeStyle = '#77726a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + t * .3, y + t * .3); c.lineTo(x + t * .45, y + t * .45); c.lineTo(x + t * .42, y + t * .62); c.moveTo(x + t * .45, y + t * .45); c.lineTo(x + t * .68, y + t * .4); c.stroke(); }
  }
  function pinta() {
    const { n } = st;
    c.clearRect(0, 0, n.w * t, n.h * t);
    // el dibujo se desliza de donde estaba a donde está
    const q = anima ? Math.min(1, (reloj - anima.t0) / .12) : 1;
    const pos = (ahora, previo) => { const [x1, y1] = xy(ahora); if (q >= 1 || previo == null || previo === ahora) return [x1, y1]; const [x0, y0] = xy(previo); return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]; };
    for (let i = 0; i < n.w * n.h; i++) {
      const [x, y] = xy(i);
      if (n.muro[i]) { if (n.filas[Math.floor(i / n.w)][i % n.w] === '#') { caja(x + 1, y + 1, t - 2, t - 2, 6, '#6f5a48'); caja(x + 4, y + 4, t - 8, t / 2 - 5, 4, '#8a735d'); caja(x + 4, y + t / 2 + 1, t / 2 - 5, t / 2 - 5, 4, '#836d58'); caja(x + t / 2 + 1, y + t / 2 + 1, t / 2 - 5, t / 2 - 5, 4, '#947c64'); } continue; }
      c.fillStyle = (i % n.w + Math.floor(i / n.w)) % 2 ? '#d8c49a' : '#e3d2ab'; c.fillRect(x, y, t, t);
    }
    for (const m of n.marcas) { const [x, y] = xy(m); sol(x + t / 2, y + t / 2, false); }
    const cosas = [...st.piedras.map((p, k) => ({ i: p, p: () => { const [x, y] = pos(p, anima?.piedras[k]); piedra(x, y, n.marcas.includes(p)); } })),
      { i: st.briska, p: () => { const [x, y] = pos(st.briska, anima?.briska); briska(x + t / 2, y + t / 2); } }];
    if (st.llama >= 0) cosas.push({ i: st.llama, p: () => { const [x, y] = pos(st.llama, anima?.llama); llama(x + t / 2, y + t / 2); } });
    cosas.sort((a, b) => a.i - b.i).forEach(o => o.p());
    if (dice && reloj < dice.hasta) { const [x, y] = xy(dice.i); c.font = `800 ${Math.round(t * .34)}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#3a220c'; const px = Math.max(t * .7, Math.min(n.w * t - t * .7, x + t / 2)), py = Math.max(t * .4, y + 4); c.strokeText(dice.txt, px, py); c.fillStyle = '#fff'; c.fillText(dice.txt, px, py); }
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    reloj += Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (camino.length && fase === 'juego' && reloj >= caminoT) { caminoT = reloj + .11; mueve(camino.shift(), true); }
    pinta();
  }

  // ---------- jugar ----------
  function hud() { $('ll-jugadas').textContent = st.hechas.length; $('ll-guau').classList.toggle('puede', !!M.alcance(st)); $('ll-guau').hidden = st.n.llama < 0; }
  function mueve(j, delCamino) {
    if (fase !== 'juego') return;
    if (!delCamino) camino = [];
    const antesDe = { briska: st.briska, llama: st.llama, piedras: st.piedras.slice(), t0: reloj };
    const vale = M.juega(st, j);
    for (const e of st.ev) {
      SON[e.k]?.();
      if (e.k === 'anda') guia.paso('anda');
      else if (e.k === 'empuja' || e.k === 'sol') { guia.paso('anda'); guia.paso('empuja'); navigator.vibrate?.(e.k === 'sol' ? [20, 30, 20] : 15); if (e.k === 'sol') { const [x, y] = xy(e.i); dice = { i: e.i, txt: '¡Al sol!', hasta: reloj + 1 }; } }
      else if (e.k === 'ladra') { guiaLlama.paso('ladra'); dice = { i: st.llama, txt: K.uno(['Meee…', '¿Hmm?', 'Vaaale.']), hasta: reloj + 1.1 }; navigator.vibrate?.(30); }
      else if (e.k === 'sordo') { nota(150, .1, 'square', .05); comenta(['He ladrado a la nada. La nada no se ha movido.', 'Desde aquí no me oye. O se hace la sorda.'], 'normal'); }
      else if (e.k === 'terca') { comenta(['La llama mira la pared y luego a mí. No cabe.', 'No tiene a dónde ir. Y lo disfruta.'], 'mareo'); }
      else if (e.k === 'llama') { dice = { i: st.llama, txt: 'No.', hasta: reloj + .9 }; comenta(['Le he dado con el hocico. Me ha escupido.', 'Pesa lo que ella quiere.'], 'mareo'); }
      else if (e.k === 'atasco') camino = [];
      else if (e.k === 'ganado') { camino = []; fase = 'cartel'; setTimeout(acaba, 500); }
    }
    if (vale) anima = antesDe; else camino = [];
    hud();
  }
  function deshaz() { if (fase !== 'juego') return; camino = []; anima = null; if (M.deshaz(st)) { nota(440, .06, 'sine', .05); hud(); } }
  /** El camino más corto andando (sin empujar nada) hasta la casilla. */
  function ve(destino) {
    const previo = new Map([[st.briska, null]]), cola = [st.briska];
    for (let k = 0; k < cola.length; k++) for (const [d, [dx, dy]] of Object.entries(M.DIRS)) {
      const a = cola[k] + dx + dy * st.n.w;
      if (previo.has(a) || st.n.muro[a] || st.piedras.includes(a) || a === st.llama) continue;
      previo.set(a, [cola[k], d]); cola.push(a);
    }
    if (!previo.has(destino)) return false;
    const r = []; for (let i = destino; previo.get(i); i = previo.get(i)[0]) r.unshift(previo.get(i)[1]);
    camino = r; caminoT = reloj; return true;
  }
  let toque = null;
  lienzo.addEventListener('pointerdown', e => { e.preventDefault(); audio(); toque = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { lienzo.setPointerCapture(e.pointerId); } catch { } });
  lienzo.addEventListener('pointerup', e => {
    if (!toque || e.pointerId !== toque.id || fase !== 'juego') return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque = null;
    if (Math.hypot(dx, dy) > 22) return mueve(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    const r = lienzo.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / t), y = Math.floor((e.clientY - r.top) / t), i = y * st.n.w + x;
    const d = Object.keys(M.DIRS).find(k => i === st.briska + M.DIRS[k][0] + M.DIRS[k][1] * st.n.w);
    if (d) mueve(d); else if (i !== st.briska && !ve(i)) nota(140, .06, 'sine', .05);
  });
  lienzo.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase !== 'juego') return;
    const d = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', ' ': 'B' }[e.key];
    if (d) { e.preventDefault(); audio(); mueve(d); } else if (e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); deshaz(); }
  });

  // ---------- niveles, carteles y servidor ----------
  const total = () => Object.entries(hechos).reduce((s, [k, v]) => s + (NIVELES[k] ? M.puntos(v, NIVELES[k].par) : 0), 0);
  const estrellas = k => '★'.repeat(M.estrellas(hechos[k], NIVELES[k].par));
  function lista() {
    $('ll-niveles').innerHTML = NIVELES.map((n, k) => `<li><button type="button" class="${hechos[k] ? 'hecho' : ''}" data-n="${k}"${k && !hechos[k - 1] ? ' disabled' : ''}>${k + 1}<small>${n.nombre}</small><i>${hechos[k] ? estrellas(k) : '&nbsp;'}</i></button></li>`).join('');
    $('ll-total').textContent = total(); $('ll-hechos').textContent = Object.keys(hechos).length + '/' + NIVELES.length;
  }
  $('ll-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; audio(); abre(+b.dataset.n); });
  function monta(k) {
    nivel = k; st = M.crear(NIVELES[k].filas); fase = 'juego'; camino = []; anima = null; dice = null; cartel.hidden = true; K.callaGlobo(marco);
    $('ll-cual').textContent = `${k + 1} · ${NIVELES[k].nombre}`; $('ll-par').textContent = NIVELES[k].par; medidas(); hud();
    guia.quita(); guiaLlama.quita(); (st.n.llama >= 0 ? guiaLlama : guia).empieza();
  }
  function abre(k) { pantalla.hidden = false; document.documentElement.classList.add('ll-jugando'); monta(k); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() { cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('ll-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Llama?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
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
    guia.quita(); guiaLlama.quita(); K.callaGlobo(marco);
    const k = nivel, n = st.hechas.length, par = NIVELES[k].par, e = M.estrellas(n, par), antesHechos = Object.keys(hechos).length;
    hechos[k] = hechos[k] ? Math.min(hechos[k], n) : n;
    const ultimo = k === NIVELES.length - 1;
    const frase = K.uno(e === 3 ? ['La llama aplaude. Con las orejas.', 'Briska pide que le pongan su nombre a la piedra.'] : e === 2 ? ['Muy bien. La llama opina que ella habría tardado menos. No se ha movido.'] : ['Colocadas. Con excursión incluida.']);
    const cab = `<p class="ll-sobre">${NIVELES[k].nombre}</p><h2>${'★'.repeat(e)}${'☆'.repeat(3 - e)}</h2>${K.escena('peru', e === 3 ? 'feliz' : 'normal', frase)}<p><b>${n}</b> jugadas (3 ★ con ${par}) · <b>+${M.puntos(n, par)}</b></p>`;
    const pie = (ultimo ? '' : '<button type="button" class="ll-boton" data-va="sigue">Siguiente nivel</button>') + '<button type="button" class="ll-otro" data-va="repite">Repetirlo</button><button type="button" class="ll-otro" data-va="sal">Los niveles</button>';
    muestra(cab + pie);
    if (e === 3) K.confeti(marco, 40, ['#c8362f', '#ffd23f', '#1e8a8a', '#fff']);
    if (antesHechos < PRUEBA && Object.keys(hechos).length >= PRUEBA) K.confeti(marco, 60, ['#c8362f', '#ffd23f', '#1e8a8a']);
    guarda([...pendientes(), { nivel: k, jugadas: st.hechas }]);
    const r = await vacia(3);
    if (fase !== 'cartel' || nivel !== k) return;
    const extra = !r ? 'Sin conexión: se apuntará la próxima vez que abras la llama.' : r.rechazada ? 'Este no se ha podido apuntar.'
      : [r.record ? `<b>¡Récord!</b> ${r.total} puntos en total.` : `${r.total} puntos en total.`, antesHechos < PRUEBA && r.superada ? 'Reto de la llama, <b>superado</b>.' : ''].join(' ');
    const premio = r && !r.rechazada ? (r.briskas || []).map(b => `<p class="ll-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba de la maestra, <b>superada</b>.</p>`).join('') : '';
    muestra(cab + premio + `<p>${extra}</p>` + pie);
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') monta(nivel + 1); else if (va === 'repite') monta(nivel); else sal();
  });
  $('ll-salir').addEventListener('click', sal);
  $('ll-deshaz').addEventListener('click', () => { audio(); deshaz(); });
  $('ll-guau').addEventListener('click', () => { audio(); mueve('B'); });
  $('ll-repite').addEventListener('click', () => { if (fase === 'juego') monta(nivel); });
  const bMudo = $('ll-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('ll-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Llama = {
    empezar: n => abre(Math.max(0, Math.min(NIVELES.length - 1, n | 0))),
    puntos: () => total(),
    partida: () => st,
    estado: () => (st ? { fase, nivel, jugadas: st.hechas.length, ganado: st.ganado } : null),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
