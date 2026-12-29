// «La batalla de los canguros»: la pantalla (las reglas, en canguros-motor.js), los dibujos, el sonido y el aviso al servidor de
// cada batalla ganada. Queda `window.Canguros`.
(function () {
  const raiz = document.getElementById('cg'); if (!raiz) return;
  const M = window.CangurosMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('cg-pantalla'), marco = $('cg-marco'), lienzo = $('cg-canvas'), cartel = $('cg-cartel'), c = lienzo.getContext('2d');
  const D = JSON.parse($('cg-datos').textContent), hechos = D.hechos || {}, N = M.NIVELES;
  const PRUEBA = +raiz.dataset.prueba || 3, PENDIENTE = 'cg-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'cg-guia', [['apunta', 'Arrastra hacia atrás, como un tirachinas, y suelta.'], ['viento', 'Ojo a la flecha del viento, arriba.', 4000]], 'australia');

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('cg-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { tensa: () => nota(200, .05, 'triangle', .05), lanza: () => nota(420, .18, 'sine', .08), chof: () => { nota(120, .3, 'sawtooth', .08); nota(600, .15, 'sine', .04, .03); }, mojado: () => arpegio([500, 380]), canguro: () => arpegio([300, 420]), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]), perdido: () => arpegio([330, 262, 196]) };

  // ---------- estado ----------
  let st = null, nivel = 0, fase = 'fuera', arma = 'globo', raf = 0, antes = 0, reloj = 0, escala = 1, tiro = null, vista = null, gotas = [], letreros = [], tira = null, espera = 0, temblor = 0;
  function medidas() {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    escala = Math.min(marco.clientWidth / W, marco.clientHeight / H);
    lienzo.style.width = W * escala + 'px'; lienzo.style.height = H * escala + 'px'; lienzo.width = W * escala * dpr; lienzo.height = H * escala * dpr; c.setTransform(dpr * escala, 0, 0, dpr * escala, 0, 0);
  }
  const foto = () => ({ h: st.h.slice(), bichos: st.bichos.map(b => ({ ...b })) });
  const dice = t => { $('cg-dice').textContent = t; };
  const mioAhora = () => fase === 'apunta' && st.turno === 0;

  // ---------- apuntar ----------
  const punto = e => { const r = lienzo.getBoundingClientRect(); return { x: (e.clientX - r.left) / escala, y: (e.clientY - r.top) / escala }; };
  const tiroDe = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy); return l < 12 ? null : { ang: Math.atan2(-dy, dx), fuerza: Math.min(1, (l - 12) / 130) }; };
  lienzo.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (!mioAhora()) return; try { lienzo.setPointerCapture(e.pointerId); } catch { } tira = { id: e.pointerId, de: punto(e), t: null }; SON.tensa(); });
  lienzo.addEventListener('pointermove', e => { if (tira?.id === e.pointerId) tira.t = tiroDe(tira.de, punto(e)); });
  lienzo.addEventListener('pointerup', e => { if (tira?.id !== e.pointerId) return; const t = tiroDe(tira.de, punto(e)); tira = null; if (t) dispara(arma, t.ang, t.fuerza); });
  lienzo.addEventListener('pointercancel', () => (tira = null));
  lienzo.addEventListener('contextmenu', e => e.preventDefault());

  function dispara(a, ang, fuerza) {
    if (!st || st.fin || fase !== 'apunta') return false;
    const antesDe = foto(), q = st.turno, r = M.tira(st, a, ang, fuerza); if (!r) return false;
    vista = antesDe; tiro = { ...r, t: 0 }; fase = 'vuela'; SON.lanza(); navigator.vibrate?.(15); if (q === 0) { guia.paso('apunta'); guia.paso('viento'); }
    dice(''); hud(); return true;
  }
  function revienta() {
    const p = tiro.fin;
    if (p) {
      SON.chof(); temblor = .45; navigator.vibrate?.(50);
      for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI, v = 50 + Math.random() * 190; gotas.push({ x: p.x, y: p.y, vx: Math.cos(a) * v * (Math.random() < .5 ? 1 : -1), vy: -Math.sin(a) * v, t: 0, col: tiro.arma === 'sandia' && i % 3 === 0 ? '#ff4f6a' : i % 2 ? '#7fd4f5' : '#3fa9dd' }); }
      for (const m of tiro.mojados) { const b = vista.bichos[m.i]; letreros.push({ x: b.x, y: b.y - 40, txt: `−${m.v}%`, t: 0 }); }
      if (tiro.mojados.some(m => m.i === 0)) { SON.mojado(); dice(K.uno(['Briska, mojada. No le hace ninguna gracia. (Le hace.)', '¡Chof! Briska huele a perro mojado.'])); }
      else if (tiro.mojados.length) { SON.canguro(); dice(K.uno(['¡En toda la bolsa!', 'El canguro sacude las orejas, muy indignado.', 'Diana. Briska mueve el rabo.'])); }
      else dice(tiro.quien === 0 ? K.uno(['Arena mojada. Algo es algo.', 'Casi. El desierto agradece el agua.']) : 'El canguro ha fallado. Se hace el despistado.');
    } else dice(tiro.quien === 0 ? 'Se ha ido a otro estado.' : 'El canguro ha tirado a Nueva Zelanda.');
    vista = null; hud(); fase = 'chof'; espera = .9;
  }
  function turno() {
    if (st.fin) { fase = 'final'; setTimeout(acaba, 500); return; }
    hud();
    if (st.turno === 0) { fase = 'apunta'; }
    else { fase = 'piensa'; espera = .7; dice('Le toca al canguro…'); }
  }
  function hud() {
    $('cg-seco').textContent = st.bichos[0].seco + '%'; $('cg-tiros').textContent = st.tiros;
    const v = st.viento; $('cg-viento').textContent = v === 0 ? '0' : (v > 0 ? '→ ' : '← ') + Math.round(Math.abs(v) / 7);
    for (const b of $('cg-armas').children) { const n = st.usos[b.dataset.a]; b.querySelector('b').textContent = n === Infinity ? '∞' : n; b.disabled = !(n > 0); b.classList.toggle('puesta', b.dataset.a === arma); }
  }
  $('cg-armas').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !st) return; audio(); arma = b.dataset.a; nota(520, .06, 'sine', .05); hud(); if (arma === 'boomerang') dice('Sale, frena y vuelve: tíralo más allá.'); else if (arma === 'sandia') dice('La sandía moja mucho más ancho.'); else dice(''); });

  // ---------- dibujo ----------
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const raya = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  function briska(x, y, mojada, salta) {
    c.save(); c.translate(x, y - (salta ? Math.abs(Math.sin(reloj * 9)) * 6 : 0));
    for (const px of [-7, -2, 3, 8]) raya('#26222a', 3.5, px, -8, px, -1);
    elipse(0, -11, 12, 8, '#26222a'); raya('#26222a', 3.5, -10, -13, -16, -20 + Math.sin(reloj * 7) * 3);
    bola(9, -20, 8, '#26222a'); elipse(4, -19, 3.5, 7, '#161318', .3); bola(11, -22, 2.4, '#fff'); bola(11.6, -22, 1.3, '#000'); elipse(16, -17, 3, 2.3, '#000');
    c.fillStyle = '#c99a5a'; c.beginPath(); c.moveTo(1, -26); c.quadraticCurveTo(8, -38, 16, -27); c.fill(); raya('#8a5a2a', 2.5, -1, -26, 19, -27);
    if (mojada) for (const [dx, k] of [[-8, 0], [2, 1], [12, 2]]) elipse(dx, -4 - ((reloj * 26 + k * 7) % 12), 1.5, 2.4, '#7fd4f5');
    c.restore();
  }
  function canguro(x, y, mojado, fuera, salta) {
    c.save(); c.translate(x, y - (salta ? Math.abs(Math.sin(reloj * 8)) * 8 : Math.abs(Math.sin(reloj * 2 + x)) * 2)); if (fuera) { c.rotate(-.25); c.globalAlpha = .55; }
    c.scale(-1, 1);
    c.strokeStyle = '#b5652f'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5, -8); c.quadraticCurveTo(-18, -4, -22, -1); c.stroke();
    elipse(0, -14, 9, 13, '#c8763a', -.25); elipse(3, -12, 5, 8, '#efd3ad', -.25); elipse(1, -5, 8, 5, '#b5652f'); raya('#b5652f', 4, 4, -3, 14, -1);
    raya('#c8763a', 3, 6, -19, 11, -15); bola(7, -29, 7, '#c8763a'); elipse(13, -27, 5, 3.5, '#c8763a'); bola(17, -28, 1.8, '#2a140a'); bola(9, -31, 1.4, '#140a06');
    elipse(2, -40, 2.6, 8, '#c8763a', -.3); elipse(9, -40, 2.6, 8, '#c8763a', .15); elipse(9, -40, 1.1, 5, '#efb0a0', .15);
    if (mojado) for (const [dx, k] of [[-8, 0], [6, 2]]) elipse(dx, -4 - ((reloj * 26 + k * 9) % 14), 1.5, 2.4, '#7fd4f5');
    c.restore(); c.globalAlpha = 1;
  }
  function proyectil(a, x, y, giro) {
    c.save(); c.translate(x, y); c.rotate(giro);
    if (a === 'globo') { elipse(0, 0, 6, 7.5, '#ef4f7a'); bola(-2, -2.5, 2, 'rgba(255,255,255,.7)'); raya('#ef4f7a', 2, 0, 7, 2, 10); }
    else if (a === 'sandia') { elipse(0, 0, 10, 8.5, '#2f8f4a'); for (const d of [-5, 0, 5]) raya('#1c5a2c', 2, d, -7, d * .8, 7); }
    else { raya('#8a4a1c', 6, -10, -5, 0, 4, 10, -5); raya('#ffd23f', 1.6, -9, -5, 0, 3, 9, -5); }
    c.restore();
  }
  function pinta(dt) {
    c.save(); if (temblor > 0) c.translate((Math.random() - .5) * temblor * 9, (Math.random() - .5) * temblor * 9);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb4e8'); g.addColorStop(.7, '#f6d9a8'); c.fillStyle = g; c.fillRect(-6, -6, W + 12, H + 12);
    bola(300, 58, 24, '#ffd23f');
    c.fillStyle = 'rgba(176,82,44,.55)'; c.beginPath(); c.moveTo(0, 330); for (const [x, y] of [[50, 322], [70, 272], [150, 268], [168, 320], [232, 318], [252, 290], [292, 292], [312, 326], [360, 322]]) c.lineTo(x, y); c.lineTo(360, H); c.lineTo(0, H); c.fill();
    // viento: nubes y flecha
    for (let i = 0; i < 3; i++) { const x = (((i * 137 + reloj * st.viento * .8) % (W + 80)) + W + 80) % (W + 80) - 40, y = 40 + i * 34; for (const [dx, dy, r] of [[0, 0, 13], [14, -5, 16], [30, 0, 12]]) bola(x + dx, y + dy, r, 'rgba(255,255,255,.75)'); }
    if (st.viento) { const d = Math.sign(st.viento), l = 14 + Math.abs(st.viento) * .7, x = 180 - d * l / 2; raya('#1c4a66', 4, x, 24, x + d * l, 24); raya('#1c4a66', 4, x + d * (l - 8), 17, x + d * l, 24, x + d * (l - 8), 31); }
    const v = vista || st;
    c.fillStyle = '#c4541f'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x < W; x += 2) c.lineTo(x, v.h[x]); c.lineTo(W, v.h[W - 1]); c.lineTo(W, H); c.fill();
    raya('#e8823a', 4, ...[].concat(...Array.from({ length: 91 }, (_, i) => { const x = Math.min(W - 1, i * 4); return [x, v.h[x] + 1]; })));
    v.bichos.forEach((b, i) => {
      const fuera = b.seco <= 0;
      if (i === 0) briska(b.x, b.y, b.seco < 100, st.fin === 'ganado' && !vista); else canguro(b.x, b.y, b.seco < 100, fuera, st.fin === 'perdido' && !vista);
      const ancho = 30, y = b.y - 52; c.fillStyle = 'rgba(20,12,8,.45)'; c.fillRect(b.x - ancho / 2, y, ancho, 6); c.fillStyle = b.seco > 55 ? '#ffd23f' : b.seco > 25 ? '#ff9a2a' : '#3fa9dd'; c.fillRect(b.x - ancho / 2 + 1, y + 1, (ancho - 2) * b.seco / 100, 4);
      if (!vista && !st.fin && i === st.turno) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(b.x - 6, y - 11); c.lineTo(b.x + 6, y - 11); c.lineTo(b.x, y - 3 + Math.sin(reloj * 6) * 2); c.fill(); }
    });
    // la mira: la goma y el principio del camino
    if (mioAhora() && tira?.t) {
      const o = st.bichos[0], t = tira.t, l = 20 + t.fuerza * 36, ox = o.x, oy = o.y - 20;
      raya('rgba(40,20,10,.7)', 3, ox, oy, ox - Math.cos(t.ang) * l, oy + Math.sin(t.ang) * l); proyectil(arma, ox - Math.cos(t.ang) * l, oy + Math.sin(t.ang) * l, 0);
      const cam = M.vuelo(st, 0, arma, t.ang, t.fuerza).camino, n = Math.min(cam.length, Math.max(8, Math.round(cam.length * .3)));
      for (let i = 3; i < n; i += 3) bola(cam[i][0], cam[i][1], 2.4, `rgba(255,255,255,${1 - i / n * .7})`);
    }
    if (mioAhora() && !tira && !guia.activa) { c.font = '900 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = '#6a2a10'; c.strokeText('arrastra hacia atrás y suelta', 180, H - 14); c.fillStyle = '#fff6d8'; c.fillText('arrastra hacia atrás y suelta', 180, H - 14); }
    if (tiro && fase === 'vuela') { const i = Math.min(tiro.camino.length - 1, Math.floor(tiro.t * 40)), [x, y] = tiro.camino[i]; proyectil(tiro.arma, x, Math.max(10, y), tiro.t * (tiro.arma === 'boomerang' ? 18 : 4)); if (y < 0) bola(x, 6, 3, '#fff'); }
    for (const p of gotas) { c.globalAlpha = Math.max(0, 1 - p.t / .8); bola(p.x + p.vx * p.t, p.y + p.vy * p.t + 190 * p.t * p.t, 3, p.col); }
    c.textAlign = 'center'; c.font = '900 17px Nunito, system-ui, sans-serif';
    for (const l of letreros) { c.globalAlpha = 1 - l.t / 1.3; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#0f3a55'; c.strokeText(l.txt, l.x, l.y - l.t * 22); c.fillStyle = '#fff'; c.fillText(l.txt, l.x, l.y - l.t * 22); }
    c.globalAlpha = 1; c.restore();
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora; if (!st) return; reloj += dt;
    for (const p of gotas) p.t += dt; gotas = gotas.filter(p => p.t < .8); for (const l of letreros) l.t += dt; letreros = letreros.filter(l => l.t < 1.3); temblor = Math.max(0, temblor - dt * 1.6);
    if (fase === 'vuela') { tiro.t += dt * 1.25; if (tiro.t * 40 >= tiro.camino.length - 1) revienta(); }
    else if (fase === 'chof' && (espera -= dt) <= 0) turno();
    else if (fase === 'piensa' && (espera -= dt) <= 0) { const q = M.tiroMaquina(st); fase = 'apunta'; dispara(q.arma, q.ang, q.fuerza); }
    pinta(dt);
  }

  // ---------- batallas, carteles y servidor ----------
  const total = () => Object.values(hechos).reduce((a, b) => a + b, 0);
  function lista() {
    $('cg-niveles').innerHTML = N.map((n, k) => `<li><button type="button" class="${k in hechos ? 'hecho' : ''}" data-n="${k}"${k && !(k - 1 in hechos) ? ' disabled' : ''}>${k + 1}<small>${n.nombre}</small><i>${k in hechos ? '✓ ' + hechos[k] : '&nbsp;'}</i></button></li>`).join('');
    $('cg-total').textContent = total(); $('cg-hechos').textContent = Object.keys(hechos).length + '/' + N.length;
  }
  $('cg-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; audio(); abre(+b.dataset.n); });
  let intento = 0;
  function monta(k) {
    nivel = k; st = M.crear(k, 7 + k * 3 + intento++); fase = 'apunta'; arma = 'globo'; tiro = vista = tira = null; gotas = []; letreros = []; temblor = 0; cartel.hidden = true; dice('');
    $('cg-cual').textContent = `${k + 1} · ${N[k].nombre}`; K.callaGlobo(marco); guia.quita(); if (k === 0) guia.empieza(); else K.globo(marco, 'australia', ['Hoy sopla. Apunta contando con ello.', 'Con una duna en medio. Por arriba.', 'Son dos. Yo, una. Me parece justo.', 'Un barranco. Que no se caiga nadie más de lo necesario.', 'Rocas. O alto, o bumerán.', 'Tres. Sin comentarios.', 'El jefe tiene mucha puntería. Y muy mal perder.'][k - 1], 2800);
    medidas(); hud();
  }
  function abre(k) { pantalla.hidden = false; document.documentElement.classList.add('cg-jugando'); monta(k); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() { cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('cg-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Canguros?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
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
    const k = nivel, gana = st.fin === 'ganado', pts = M.puntos(st), tiros = st.tiros, antesHechos = Object.keys(hechos).length, ultimo = k === N.length - 1;
    const frase = K.uno(gana ? ['La manada se rinde. Briska acepta la toalla.', 'Victoria. Los canguros piden la revancha en la piscina.'] : ['Briska, empapada, se sacude encima del público.', 'Han ganado los canguros. Lo celebran a saltos, como todo.']);
    const cab = `<p class="cg-sobre">${N[k].nombre}</p><h2>${gana ? pts + ' puntos' : 'Empapada'}</h2>${K.escena('australia', gana ? 'feliz' : 'mareo', frase)}<p>${tiros} ${tiros === 1 ? 'tiro' : 'tiros'}${gana ? ` · Briska acaba un ${st.bichos[0].seco}% seca` : '. Prueba con otro ángulo, o por arriba.'}</p>`;
    const pie = (gana && !ultimo ? '<button type="button" class="cg-boton" data-va="sigue">Siguiente batalla</button>' : '') + `<button type="button" class="${gana ? 'cg-otro' : 'cg-boton'}" data-va="repite">${gana ? 'Repetirla' : 'Revancha'}</button><button type="button" class="cg-otro" data-va="sal">Las batallas</button>`;
    muestra(cab + pie); SON[gana ? 'ganado' : 'perdido']();
    if (!gana) return;
    hechos[k] = Math.max(hechos[k] || 0, pts);
    K.confeti(marco, 50, ['#ffd23f', '#3fa9dd', '#ef4f7a', '#fff']);
    guarda([...pendientes(), { batalla: k, puntos: pts, tiros }]);
    const r = await vacia(3);
    if (fase !== 'final' || nivel !== k) return;
    const extra = !r ? 'Sin conexión: se apuntará la próxima vez que abras el juego.' : r.rechazada ? 'Esta no se ha podido apuntar.'
      : [r.record ? `<b>¡Récord!</b> ${r.total} puntos en total.` : `${r.total} puntos en total.`, antesHechos < PRUEBA && r.superada ? 'Reto de los canguros, <b>superado</b>.' : ''].join(' ');
    const premio = r && !r.rechazada ? (r.briskas || []).map(b => `<p class="cg-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba de la maestra, <b>superada</b>.</p>`).join('') : '';
    muestra(cab + premio + `<p>${extra}</p>` + pie);
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') monta(nivel + 1); else if (va === 'repite') monta(nivel); else sal();
  });
  $('cg-salir').addEventListener('click', sal);
  const bMudo = $('cg-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('cg-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Canguros = {
    empezar: n => abre(Math.max(0, Math.min(N.length - 1, n | 0))),
    puntos: () => total(),
    partida: () => st,
    dispara,
    estado: () => (st ? { fase, nivel, turno: st.turno, tiros: st.tiros, fin: st.fin } : null),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
