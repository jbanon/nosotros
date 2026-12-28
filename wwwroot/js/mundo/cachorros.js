// «Los cachorros de Briska»: el juego en el navegador (las reglas, en cachorros-motor.js): dibujo, órdenes, sonido, carteles y
// el aviso al servidor de cada nivel superado (con sus órdenes, que allí se vuelven a jugar). Queda `window.Cachorros`.
(function () {
  const raiz = document.getElementById('cx'); if (!raiz) return;
  const M = window.CachorrosMotor, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('cx-pantalla'), marco = $('cx-marco'), lienzo = $('cx-canvas'), cartel = $('cx-cartel'), c = lienzo.getContext('2d');
  const D = JSON.parse($('cx-datos').textContent), NIVELES = D.niveles, hechos = D.hechos || {};
  const PRUEBA = +raiz.dataset.prueba || 5, PENDIENTE = 'cx-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const NOMBRES = { S: ['🐾', 'Sentado'], D: ['⛏️', 'Escarba'], R: ['🦷', 'Roe'], E: ['🪜', 'Escalera'], P: ['☂️', 'Paraguas'], G: ['📣', '¡Guau!'] };

  const K = window.Mimo;
  const guia = K.guia(marco, 'cx-guia', [['orden', 'La orden elegida está abajo. Toca un cachorro.'], ['pausa', 'Con ❚❚ piensas tranquila y ordenas igual.', 5000]], 'londres');
  const comenta = (frases, animo) => { if (guia.activa) return; K.globo(marco, 'londres', K.uno(frases), 2200, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('cx-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { orden: () => arpegio([660, 880]), casa: () => arpegio([784, 1047, 1319]), chof: () => nota(160, .25, 'sine', .1), porrazo: () => nota(90, .25, 'sawtooth', .1), roe: () => nota(220, .05, 'square', .05), escarba: () => nota(180, .06, 'square', .05),
    peldano: () => nota(520, .07, 'triangle', .06), sale: () => nota(600, .08, 'sine', .04), guau: () => { nota(260, .09, 'square', .1); nota(220, .14, 'square', .1, .1); }, no: () => nota(120, .08, 'square', .05), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]), perdido: () => arpegio([330, 262, 196]) };

  // ---------- estado y dibujo ----------
  let st = null, nivel = 0, fase = 'fuera';   // fuera | juego | cartel
  let t = 28, raf = 0, reloj = 0, antes = 0, acum = 0, pausado = false, prisa = false, orden = 'D', previos = new Map(), chispas = [];
  const PASO = .34;
  function medidas() {
    if (!st) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    t = Math.floor(Math.min(marco.clientWidth / st.w, marco.clientHeight / st.h, 48));
    lienzo.style.width = t * st.w + 'px'; lienzo.style.height = t * st.h + 'px';
    lienzo.width = t * st.w * dpr; lienzo.height = t * st.h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const raya = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const PELOS = ['#d9a05a', '#8a5a34', '#f0e4cc', '#3a353e', '#c97b3a'];
  function cachorro(p, i, x, y) {
    const pelo = PELOS[i % PELOS.length], paso = Math.sin(reloj * 11 + i * 2) * 2.5, anda = p.e === 'anda' && !pausado;
    c.save(); c.translate(x, y); c.scale(t / 30, t / 30);
    if (p.e === 'sentado') { elipse(0, -8, 7, 8, pelo); bola(1, -19, 7.5, pelo); for (const s of [-1, 1]) elipse(1 + s * 7, -17, 3, 6, '#4a3220', -s * .3); raya(pelo, 3.5, -4, -2, -4, -1); raya(pelo, 3.5, 4, -2, 4, -1); bola(-1.5, -20, 1.5, '#111'); bola(4, -20, 1.5, '#111'); elipse(1.5, -16, 2.4, 1.8, '#111'); caja(-9, -34, 18, 7, 3, '#c8102e'); c.fillStyle = '#fff'; c.font = '800 6px sans-serif'; c.textAlign = 'center'; c.fillText('STOP', 0, -28.5); }
    else {
      c.scale(p.d, 1);
      for (const [px, q] of [[-7, 1], [-3, -1], [3, -1], [7, 1]]) raya(pelo, 3.2, px, -7, px + (anda ? paso * q : 0), -1);
      elipse(0, -9, 10, 6.5, pelo); raya(pelo, 3, -9, -11, -13, -15 + (anda ? paso : 0));
      bola(8, -15, 6.8, pelo); elipse(5, -15, 3, 5.5, '#4a3220', .25); bola(10, -16.5, 1.5, '#111'); elipse(13.5, -13, 2.6, 2.1, '#111');
      if (p.e === 'escarba' || p.e === 'roe') for (let k = 0; k < 3; k++) bola(10 + k * 3, -2 - ((reloj * 30 + k * 5) % 9), 1.6, '#8a5a34');
      if (p.e === 'escalera') raya('#d9b37a', 3, 8, -6, 18, -6);
    }
    if (p.paraguas) { const abierto = p.e === 'cae'; c.fillStyle = '#c8102e'; if (abierto) { c.beginPath(); c.arc(0, -28, 13, Math.PI, 0); c.fill(); raya('#4a3220', 1.5, 0, -28, 0, -16); } else raya('#c8102e', 3, -6, -22, -10, -28); }
    c.restore();
  }
  function pinta() {
    const { w, h } = st;
    const g = c.createLinearGradient(0, 0, 0, h * t); g.addColorStop(0, '#8fa9bd'); g.addColorStop(1, '#c6d3da'); c.fillStyle = g; c.fillRect(0, 0, w * t, h * t);
    // Londres al fondo
    c.fillStyle = 'rgba(60,76,100,.35)'; const b = h * t; c.fillRect(w * t * .08, b * .42, t * 1.6, b); c.fillRect(w * t * .72, b * .28, t * 1.1, b); c.beginPath(); c.moveTo(w * t * .72, b * .28); c.lineTo(w * t * .72 + t * .55, b * .18); c.lineTo(w * t * .72 + t * 1.1, b * .28); c.fill(); bola(w * t * .72 + t * .55, b * .33, t * .36, 'rgba(255,248,220,.75)'); c.fillRect(w * t * .36, b * .55, t * 3, b);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = st.g[y][x], px = x * t, py = y * t;
      if (k === '#') { c.fillStyle = '#a5533a'; c.fillRect(px, py, t, t); c.fillStyle = '#b86446'; const m = t / 2; for (const [dx, dy, an] of [[1, 1, t - 2], [1, m + 1, m - 2], [m + 1, m + 1, m - 2]]) c.fillRect(px + dx, py + dy, an, m - 2); }
      else if (k === 'X') { caja(px + .5, py + .5, t - 1, t - 1, 3, '#55606e'); caja(px + 3, py + 3, t - 6, t - 6, 3, '#6b7787'); }
      else if (k === '=') { caja(px, py + 1, t, t * .34, 3, '#d9b37a'); raya('#8a5a34', 2.5, px + t * .2, py + t * .34, px + t * .2, py + t); raya('#8a5a34', 2.5, px + t * .8, py + t * .34, px + t * .8, py + t); }
      else if (k === '~') { c.fillStyle = '#3f7fa8'; c.fillRect(px, py + t * .25, t, t * .75); raya('#bfe4f5', 2, px + 3, py + t * .3 + Math.sin(reloj * 3 + x) * 2, px + t - 3, py + t * .3 - Math.sin(reloj * 3 + x) * 2); }
      else if (k === 'H') { caja(px - 2, py + t * .18, t + 4, t * .82, 2, '#f2e3c6'); c.fillStyle = '#35516e'; c.beginPath(); c.moveTo(px - 6, py + t * .24); c.lineTo(px + t / 2, py - t * .42); c.lineTo(px + t + 6, py + t * .24); c.fill(); caja(px + t * .3, py + t * .45, t * .4, t * .55, t * .2, '#c8102e'); bola(px + t * .62, py + t * .74, 1.5, '#ffd23f'); }
    }
    // la cesta de donde salen
    { const px = st.cesta.x * t + t / 2, py = st.cesta.y * t; caja(px - t * .65, py - t * .1, t * 1.3, t * .55, t * .2, '#8a5a34'); raya('#d9b37a', 2, px - t * .5, py + t * .14, px + t * .5, py + t * .14); }
    const q = Math.min(1, acum / PASO);
    st.perros.forEach((p, i) => {
      if (p.e === 'casa' || p.e === 'fuera') return;
      const a = previos.get(p) || p, x = (a.x + (p.x - a.x) * q) * t + t / 2, y = (a.y + (p.y - a.y) * q) * t + t;
      cachorro(p, i, x, y);
      if (M.puede(st, i, orden) && orden !== 'G' && (pausado || guia.activa)) { c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - t * .4, t * .55, 0, TAU); c.stroke(); }
    });
    // lluvia
    c.strokeStyle = 'rgba(235,244,255,.45)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 46; i++) { const x = (i * 71 + reloj * 26) % (w * t), y = (i * 53 + reloj * 330) % (h * t); c.moveTo(x, y); c.lineTo(x + 2, y + 9); } c.stroke();
    for (const e of chispas) { c.globalAlpha = 1 - e.t / .9; c.font = `800 ${Math.round(t * .42)}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#1d2a3a'; const px = Math.max(t * 1.2, Math.min(w * t - t * 1.2, e.x)), py = Math.max(t * .6, e.y - e.t * t); c.strokeText(e.txt, px, py); c.fillStyle = '#fff'; c.fillText(e.txt, px, py); }
    c.globalAlpha = 1;
  }
  const flota = (x, y, txt) => chispas.push({ x: x * t + t / 2, y: y * t, txt, t: 0 });
  function eventos() {
    for (const e of st.ev) {
      SON[e.k]?.();
      if (e.k === 'casa') { flota(e.x, e.y, '¡En casa!'); navigator.vibrate?.(15); }
      else if (e.k === 'chof') { flota(e.x, e.y - 1, '¡Chof!'); comenta(['Uno se ha ido a nadar. Vuelve a la cesta chorreando.', 'Eso no era un charco pequeño.'], 'mareo'); }
      else if (e.k === 'porrazo') { flota(e.x, e.y, '¡Ay!'); navigator.vibrate?.(80); comenta(['Coscorrón. Se vuelve a la cesta, muy ofendido.', 'Sin paraguas y desde ahí… mal.'], 'mareo'); }
      else if (e.k === 'fin') { fase = 'cartel'; setTimeout(acaba, 700); }
    }
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.1, (ahora - antes) / 1000 || 0); antes = ahora; reloj += pausado ? 0 : dt;
    for (const e of chispas) e.t += dt; chispas = chispas.filter(e => e.t < .9);
    // mientras se aprende, el primero no pasa de la mitad del camino sin su primera orden
    const espera = guia.activa && st.hechas.length === 0 && st.t >= 5;
    if (fase === 'juego' && !pausado && !espera) {
      acum += dt * (prisa ? 3 : 1);
      while (acum >= PASO && fase === 'juego') { acum -= PASO; previos = new Map(st.perros.map(p => [p, { x: p.x, y: p.y }])); M.paso(st); eventos(); }
      hud();
    }
    pinta();
  }

  // ---------- órdenes ----------
  function hud() {
    $('cx-casa').textContent = `${st.salvados}/${st.nivel.meta}`; $('cx-faltan').textContent = st.nivel.cachorros - st.salidos;
    for (const b of $('cx-ordenes').children) { const k = b.dataset.k, n = st.quedan[k]; b.querySelector('span').textContent = n; b.disabled = n <= 0 && !(k === 'S' && st.perros.some(p => p.e === 'sentado')); b.classList.toggle('puesta', k === orden); }
  }
  function montaOrdenes() {
    $('cx-ordenes').innerHTML = M.ORDENES.filter(k => st.nivel.ordenes[k]).map(k => `<button type="button" data-k="${k}"><b>${NOMBRES[k][0]}</b>${NOMBRES[k][1]} <span></span></button>`).join('');
    orden = M.ORDENES.find(k => k !== 'G' && st.nivel.ordenes[k]) || 'G';
  }
  function da(i, k) {
    if (!M.ordena(st, i, k)) { SON.no(); return false; }
    guia.paso('orden'); SON[k === 'G' ? 'guau' : 'orden'](); navigator.vibrate?.(20);
    const p = k === 'G' ? null : st.perros[i];
    if (p) flota(p.x, p.y - .4, k === 'S' && p.e === 'anda' ? '¡Arriba!' : NOMBRES[k][1] + '!'); else flota(st.w / 2 - .5, st.h / 2, '¡GUAU!');
    hud(); return true;
  }
  $('cx-ordenes').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b || b.disabled || fase !== 'juego') return; audio();
    if (b.dataset.k === 'G') return void da(0, 'G');   // el guau es para todos: no hay que tocar a nadie
    orden = b.dataset.k; nota(500, .05, 'sine', .05); hud();
  });
  lienzo.addEventListener('pointerdown', e => {
    e.preventDefault(); if (fase !== 'juego') return; audio();
    const r = lienzo.getBoundingClientRect(), x = (e.clientX - r.left) / t, y = (e.clientY - r.top) / t;
    // el cachorro más cercano al dedo al que se le pueda dar la orden (con margen: son pequeños)
    let mejor = -1, d = 1.6;
    st.perros.forEach((p, i) => { if (!M.puede(st, i, orden)) return; const q = Math.hypot(p.x + .5 - x, p.y + .55 - y); if (q < d) { d = q; mejor = i; } });
    if (mejor >= 0) da(mejor, orden); else SON.no();
  });
  lienzo.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- niveles, carteles y servidor ----------
  const total = () => Object.values(hechos).reduce((a, b) => a + b, 0);
  function lista() {
    $('cx-niveles').innerHTML = NIVELES.map((n, k) => `<li><button type="button" class="${hechos[k] ? 'hecho' : ''}" data-n="${k}"${k && !hechos[k - 1] ? ' disabled' : ''}>${k + 1}<small>${n.nombre}</small><i>${hechos[k] ? '✓ ' + hechos[k] : '&nbsp;'}</i></button></li>`).join('');
    $('cx-total').textContent = total(); $('cx-hechos').textContent = Object.keys(hechos).length + '/' + NIVELES.length;
  }
  $('cx-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; audio(); abre(+b.dataset.n); });
  function pon(que, v) { if (que === 'pausa') { pausado = v; $('cx-pausa').classList.toggle('puesta', v); } else { prisa = v; $('cx-prisa').classList.toggle('puesta', v); } }
  function monta(k) {
    nivel = k; st = M.crear(NIVELES[k]); fase = 'juego'; acum = 0; previos = new Map(); chispas = []; cartel.hidden = true; K.callaGlobo(marco); pon('pausa', false); pon('prisa', false);
    $('cx-cual').textContent = `${k + 1} · ${NIVELES[k].nombre}`; montaOrdenes(); medidas(); hud();
    guia.quita(); if (k === 0) guia.empieza(); else K.globo(marco, 'londres', NIVELES[k].pista, 6000);
  }
  function abre(k) { pantalla.hidden = false; document.documentElement.classList.add('cx-jugando'); monta(k); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() { cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('cx-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Cachorros?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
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
      guarda(pendientes().filter(q => JSON.stringify(q) !== JSON.stringify(p))); ultimo = r;
    }
    return ultimo;
  }
  async function acaba() {
    guia.quita(); K.callaGlobo(marco);
    const k = nivel, gana = M.ganado(st), n = st.salvados, pts = M.puntos(st), antesHechos = Object.keys(hechos).length, ultimo = k === NIVELES.length - 1;
    const frase = K.uno(gana ? (n === st.nivel.cachorros ? ['Todos en casa. Briska los ha contado dos veces con el hocico.', 'Ni uno perdido. Hay té para todos.'] : ['Suficientes en casa. Los otros han pedido taxi.']) : ['Faltan cachorros. Briska dice que ella no ha sido.', 'La cesta vuelve a estar llena de cachorros mojados.']);
    const cab = `<p class="cx-sobre">${NIVELES[k].nombre}</p><h2>${n} de ${st.nivel.cachorros} en casa</h2>${K.escena('londres', gana ? 'feliz' : 'mareo', frase)}<p>${gana ? `<b>+${pts}</b> puntos` : `Hacen falta <b>${st.nivel.meta}</b>. ${NIVELES[k].pista}`}</p>`;
    const pie = (gana && !ultimo ? '<button type="button" class="cx-boton" data-va="sigue">Siguiente nivel</button>' : '') + `<button type="button" class="${gana ? 'cx-otro' : 'cx-boton'}" data-va="repite">${gana ? 'Repetirlo' : 'Otra vez'}</button><button type="button" class="cx-otro" data-va="sal">Los niveles</button>`;
    muestra(cab + pie); SON[gana ? 'ganado' : 'perdido']();
    if (!gana) return;
    hechos[k] = Math.max(hechos[k] || 0, pts);
    K.confeti(marco, 45, ['#c8102e', '#35516e', '#fff', '#ffd23f']);
    guarda([...pendientes(), { nivel: k, ordenes: st.hechas }]);
    const r = await vacia(3);
    if (fase !== 'cartel' || nivel !== k) return;
    const extra = !r ? 'Sin conexión: se apuntará la próxima vez que abras el juego.' : r.rechazada ? 'Este no se ha podido apuntar.'
      : [r.record ? `<b>¡Récord!</b> ${r.total} puntos en total.` : `${r.total} puntos en total.`, antesHechos < PRUEBA && r.superada ? 'Reto de los cachorros, <b>superado</b>.' : ''].join(' ');
    const premios = (r?.briskas || []).map(b => `<p class="cx-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    muestra(cab + premios + `<p>${extra}</p>` + pie);
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') monta(nivel + 1); else if (va === 'repite') monta(nivel); else sal();
  });
  $('cx-salir').addEventListener('click', sal);
  $('cx-pausa').addEventListener('click', () => { if (fase !== 'juego') return; audio(); pon('pausa', !pausado); guia.paso('pausa'); });
  $('cx-prisa').addEventListener('click', () => { if (fase !== 'juego') return; audio(); pon('prisa', !prisa); pon('pausa', false); });
  $('cx-repite').addEventListener('click', () => { if (fase === 'juego') monta(nivel); });
  $('cx-terminar').addEventListener('click', () => { if (fase !== 'juego') return; M.termina(st); eventos(); });
  const bMudo = $('cx-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('cx-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'juego') pon('pausa', true); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Cachorros = {
    empezar: n => abre(Math.max(0, Math.min(NIVELES.length - 1, n | 0))),
    puntos: () => total(),
    partida: () => st,
    da,
    estado: () => (st ? { fase, nivel, t: st.t, salvados: st.salvados, perdidos: st.perdidos } : null),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
