// «El pinball de la carretera»: la pantalla (la física y las reglas, en pinball-motor.js), los dibujos, el sonido y el aviso al
// servidor de cada partida. Queda `window.Pinball`.
(function () {
  const raiz = document.getElementById('pb'); if (!raiz) return;
  const M = window.PinballMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('pb-pantalla'), marco = $('pb-marco'), lienzo = $('pb-canvas'), cartel = $('pb-cartel'), c = lienzo.getContext('2d');
  const PENDIENTE = 'pb-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0, superada = raiz.dataset.superada === '1';
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'pb-guia', [['lanza', 'Mantén el dedo y suelta para lanzar.'], ['flip', 'Izquierda y derecha: una paleta cada lado.'], ['paradas', 'Gas, café, motel y cañón. ¡Buen viaje!', 4000]], 'eeuu');
  let charla = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charla < 9000)) return; charla = Date.now(); K.globo(marco, 'eeuu', K.uno(frases), 2200, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('pb-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = {
    bumper: n => nota([523, 659, 784][n] || 600, .09, 'square', .07), honda: () => nota(240, .08, 'sawtooth', .07), diana: () => arpegio([700, 930]), carril: () => nota(880, .09, 'sine', .07), mult: () => arpegio([660, 880, 1100]),
    lanza: () => nota(140, .25, 'sawtooth', .07), motel: () => arpegio([392, 494, 587]), sale: () => nota(330, .1, 'square', .06), premio: () => arpegio([784, 988, 1175, 1568]), parada: () => arpegio([523, 659, 784, 1047]), caravana: () => arpegio([523, 659, 784, 1047, 784, 1047, 1319]),
    grua: () => arpegio([220, 330, 440]), salvada: () => arpegio([440, 660]), perdida: () => arpegio([330, 247, 175]), flip: () => nota(95, .04, 'square', .05), empujon: () => nota(200, .1, 'square', .05), fin: () => arpegio([392, 330, 262]),
  };

  // ---------- estado ----------
  let st = null, fase = 'fuera', raf = 0, antes = 0, acum = 0, escala = 1, chispas = [], letreros = [], brillo = {}, temblor = 0, reloj = 0, carga = null, lanza = null, viajes = 0;
  const dedos = new Map(), teclas = [false, false];
  const pulsado = l => teclas[l] || [...dedos.values()].includes(l);
  const enCarril = () => st && st.bolas.some(b => b.en === 'carril');
  function medidas() {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    escala = Math.min(marco.clientWidth / W, marco.clientHeight / H);
    lienzo.style.width = W * escala + 'px'; lienzo.style.height = H * escala + 'px'; lienzo.width = W * escala * dpr; lienzo.height = H * escala * dpr; c.setTransform(dpr * escala, 0, 0, dpr * escala, 0, 0);
  }

  // ---------- dedos ----------
  function aprieta(id, l) { if (dedos.get(id) === l) return; dedos.set(id, l); audio(); if (fase === 'juego') { SON.flip(); guia.paso('flip'); if (enCarril() && carga === null) carga = 0; } pinchos(); }
  function suelta(id) { if (!dedos.delete(id)) return; if (carga !== null && !dedos.size && !teclas[0] && !teclas[1]) { lanza = carga; carga = null; guia.paso('lanza'); } pinchos(); }
  function pinchos() { for (const b of $('pb-paletas').children) b.classList.toggle('dado', pulsado(+b.dataset.l)); }
  const lado = e => e.target.closest('[data-l]') ? +e.target.closest('[data-l]').dataset.l : (e.clientX < lienzo.getBoundingClientRect().left + lienzo.offsetWidth / 2 ? 0 : 1);
  for (const el of [lienzo, $('pb-paletas')]) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } aprieta(e.pointerId, lado(e)); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, e => suelta(e.pointerId));
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  const TECLA = { ArrowLeft: 0, ArrowRight: 1, z: 0, m: 1, ' ': 1 };
  addEventListener('keydown', e => { const l = TECLA[e.key]; if (l === undefined || fase !== 'juego') return; e.preventDefault(); if (!teclas[l]) { teclas[l] = true; SON.flip(); guia.paso('flip'); if (enCarril() && carga === null) carga = 0; pinchos(); } });
  addEventListener('keyup', e => { const l = TECLA[e.key]; if (l === undefined || !teclas[l]) return; teclas[l] = false; if (carga !== null && !dedos.size && !teclas[0] && !teclas[1]) { lanza = carga; carga = null; guia.paso('lanza'); } pinchos(); });

  // ---------- dibujo ----------
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const raya = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const texto = (t, x, y, tam, col, borde) => { c.font = `900 ${tam}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; if (borde) { c.strokeStyle = borde; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };
  const luz = k => brillo[k] > 0;
  function fondo() {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1650'); g.addColorStop(.45, '#b8456a'); g.addColorStop(.62, '#f08a4b'); g.addColorStop(.621, '#7a4a3a'); g.addColorStop(1, '#2a1c28'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    bola(163, 372, 40, 'rgba(255,214,120,.55)');
    c.fillStyle = '#8a4a46'; c.beginPath(); c.moveTo(9, 400); for (const [x, y] of [[40, 360], [70, 360], [90, 392], [130, 396], [200, 396], [236, 350], [270, 350], [290, 388], [318, 380]]) c.lineTo(x, y); c.lineTo(318, 410); c.lineTo(9, 410); c.fill();
    // la carretera
    c.fillStyle = 'rgba(30,24,40,.75)'; c.beginPath(); c.moveTo(154, 397); c.lineTo(172, 397); c.lineTo(262, 640); c.lineTo(64, 640); c.fill();
    c.setLineDash([14, 16]); c.lineDashOffset = -(reloj * 40) % 30; raya('rgba(255,210,63,.55)', 3, 163, 400, 163, 640); c.setLineDash([]);
  }
  function cactus(x, y) { raya('#2f7d5a', 7, x, y, x, y - 30); raya('#2f7d5a', 5, x, y - 14, x - 9, y - 14, x - 9, y - 24); raya('#2f7d5a', 5, x, y - 19, x + 9, y - 19, x + 9, y - 30); }
  function pinta() {
    c.save(); if (temblor > 0) c.translate((Math.random() - .5) * temblor * 10, (Math.random() - .5) * temblor * 10);
    fondo(); cactus(92, 428); cactus(245, 420);
    // los cuatro carteles de las paradas
    [['gas', 'GAS'], ['cafe', 'CAFÉ'], ['motel', 'MOTEL'], ['canon', 'CAÑÓN']].forEach(([k, n], i) => {
      const x = 76 + (i % 2) * 118, y = 288 + Math.floor(i / 2) * 34, on = st.paradas[k] || (st.caravana && Math.floor(reloj * 6 + i) % 2 === 0);
      caja(x, y, 56, 24, 6, on ? '#ffd23f' : 'rgba(20,12,36,.7)'); c.strokeStyle = on ? '#fff' : '#ef6bd0'; c.lineWidth = 1.5; c.stroke(); texto(n, x + 28, y + 17, 12, on ? '#3a1c10' : '#ffc6ee');
    });
    if (!st.paradas.canon && st.golpes) texto(`${st.golpes}/${M.CANON}`, 222, 370, 11, '#ffe8b0');
    // luces de arriba
    M.CARRILES.forEach((q, i) => bola(q.x, q.y, 7, st.carril[i] ? '#ffd23f' : 'rgba(255,255,255,.18)'));
    // motel
    { const q = M.MOTEL; caja(q.x - 23, q.y - 33, 46, 14, 4, '#0f7f8f'); texto('MOTEL', q.x, q.y - 22.5, 10, '#fff'); bola(q.x, q.y, q.r + 3, st.caravana && Math.floor(reloj * 5) % 2 ? '#ffd23f' : '#ef6bd0'); bola(q.x, q.y, q.r, '#140c24'); }
    // paredes
    for (const m of M.MUROS) { if (m.puerta) { raya('#8fd8e0', 2, m.x1, m.y1, m.x2, m.y2); continue; } if (m.honda) continue; raya('#d9dff0', m.r * 2 - 1, m.x1, m.y1, m.x2, m.y2); }
    for (const m of M.MUROS.filter(m => m.honda)) { const on = luz('honda' + m.honda), s = m.honda === 'izq' ? [68, 446, 96, 522, 68, 500] : [260, 446, 232, 522, 260, 500]; c.fillStyle = on ? '#ffd23f' : '#d63a6a'; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.lineTo(s[4], s[5]); c.fill(); raya('#fff', on ? 5 : 3, m.x1, m.y1, m.x2, m.y2); }
    // setas
    M.BUMPERS.forEach((p, i) => { const on = luz('bumper' + i), r = p.r + (on ? 2.5 : 0); bola(p.x, p.y, r, on ? '#fff' : ['#ef6bd0', '#3fd0e0', '#ffd23f'][i]); bola(p.x, p.y, r - 6, '#2a1650'); texto(['★', '66', '★'][i] === '66' ? 'RUTA' : '★', p.x, p.y + 4, i === 1 ? 9 : 14, on ? '#ffd23f' : '#fff'); });
    // dianas
    for (const k of ['gas', 'cafe']) M.DIANAS[k].forEach((m, i) => raya(st[k][i] ? 'rgba(255,255,255,.2)' : k === 'gas' ? '#4fe07a' : '#ffb04a', st[k][i] ? 3 : 8, m.x1, m.y1, m.x2, m.y2));
    if (st.grua) texto('GRÚA', 25, 590, 9, '#ffd23f');
    // paletas
    M.FLIPPERS.forEach((F, i) => { const a = st.ang[i], x = F.x + Math.cos(a) * AJ.FL.largo, y = F.y + Math.sin(a) * AJ.FL.largo; raya('#ffd23f', AJ.FL.r * 2 + 1, F.x, F.y, x, y); raya('#d63a6a', 4, F.x, F.y, x, y); bola(F.x, F.y, 4, '#fff'); });
    // el lanzador
    { const q = carga ?? 0; raya('#d9dff0', 4, 334, 640, 334, 622 + q * 12); caja(326, 612 + q * 10, 16, 6, 2, '#ffd23f'); if (enCarril()) { caja(339, 470, 8, 130, 4, 'rgba(255,255,255,.15)'); caja(339, 600 - 130 * q, 8, 130 * q, 4, '#ffd23f'); } }
    for (const b of st.bolas) { if (b.en === 'motel') continue; const y = b.en === 'carril' ? b.y + (carga ?? 0) * 10 : b.y; const g = c.createRadialGradient(b.x - 3, y - 3, 1, b.x, y, AJ.R); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#c9d0e0'); g.addColorStop(1, '#5a6078'); bola(b.x, y, AJ.R, g); }
    for (const p of chispas) { c.globalAlpha = 1 - p.t / .5; bola(p.x + p.vx * p.t, p.y + p.vy * p.t, 2.5, p.col); }
    for (const l of letreros) { c.globalAlpha = 1 - l.t / l.dura; texto(l.txt, Math.max(50, Math.min(268, l.x)), l.y - l.t * 24, l.tam, '#fff', '#2a1650'); }
    c.globalAlpha = 1;
    if (enCarril() && fase === 'juego' && !guia.activa) texto('mantén y suelta', 163, 612, 12, '#ffe8b0', '#2a1650');
    c.restore();
  }
  const chispazo = (x, y, col, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 130; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col, t: 0 }); } };
  const letrero = (txt, x = 163, y = 260, tam = 24, dura = 1.3) => letreros.push({ txt, x, y, tam, dura, t: 0 });
  const PARADA = { gas: '¡Depósito lleno!', cafe: '¡Café y tortitas!', motel: '¡Habitación libre!', canon: '¡El cañón!' };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'bumper') { brillo['bumper' + e.n] = .12; const p = M.BUMPERS[e.n]; chispazo(p.x, p.y - p.r, '#fff', 6); SON.bumper(e.n); navigator.vibrate?.(8); continue; }
      SON[e.k]?.();
      if (e.k === 'honda') { brillo['honda' + e.lado] = .12; navigator.vibrate?.(10); }
      else if (e.k === 'pts') { if (e.v >= 800) letrero('+' + e.v, e.x, e.y, 14, .7); }
      else if (e.k === 'diana') chispazo(e.que === 'gas' ? 30 : 297, [296, 321, 346][e.i], '#ffd23f', 8);
      else if (e.k === 'parada') { letrero(PARADA[e.cual]); K.confeti(marco, 20, ['#ffd23f', '#ef6bd0', '#3fd0e0']); navigator.vibrate?.(40); }
      else if (e.k === 'mult') letrero('Multiplicador ×' + e.m, 163, 140, 18);
      else if (e.k === 'caravana') { viajes++; temblor = .8; letrero('¡CARAVANA!', 163, 250, 34, 2); K.confeti(marco, 70, ['#ffd23f', '#ef6bd0', '#3fd0e0', '#fff']); navigator.vibrate?.([60, 40, 60, 40, 120]); comenta(['¡Conduzco yo! (No tiene carné.)', 'Tres bolas. Briska quiere las tres.'], 'feliz', true); }
      else if (e.k === 'premio') { letrero('¡PREMIO GORDO!', 163, 240, 26); K.confeti(marco, 30, ['#ffd23f']); }
      else if (e.k === 'grua') { letrero('¡La grúa!', 80, 520, 18); }
      else if (e.k === 'salvada') letrero('Bola salvada', 163, 500, 20);
      else if (e.k === 'perdida') { temblor = .4; if (st.estado !== 'fin') { letrero(e.bono ? `Peaje +${e.bono}` : 'Se fue', 163, 500, 20, 1.6); comenta(['Briska ha ido a por la bola. No la va a devolver.', 'Se ha colado por la alcantarilla. Muy de película.', 'Yo la habría cogido con la boca.'], 'mareo'); } }
      else if (e.k === 'fin') { fase = 'final'; dedos.clear(); teclas[0] = teclas[1] = false; carga = null; pinchos(); setTimeout(acaba, 900); }
    }
  }
  function hud() { $('pb-puntos').textContent = st.puntos; $('pb-bola').textContent = `${st.bola}/${AJ.BOLAS}`; $('pb-mult').textContent = '×' + st.mult; }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (!st) return;
    if (fase === 'juego') {
      reloj += dt; acum += dt;
      if (carga !== null) carga = Math.min(1, carga + dt * 1.1);
      if (guia.activa) st.salva = Math.max(st.salva, 4);   // mientras se aprende, no se pierde la bola
      while (acum >= AJ.DT && fase === 'juego') { M.paso(st, { izq: pulsado(0), der: pulsado(1), lanza }); lanza = null; acum -= AJ.DT; eventos(); }
      hud();
    }
    if (fase !== 'pausa') {
      for (const p of chispas) p.t += dt; chispas = chispas.filter(p => p.t < .5);
      for (const l of letreros) l.t += dt; letreros = letreros.filter(l => l.t < l.dura);
      for (const k in brillo) brillo[k] -= dt; temblor = Math.max(0, temblor - dt * 2);
    }
    pinta();
  }

  // ---------- carteles y servidor ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function abre(semilla) {
    audio(); pantalla.hidden = false; document.documentElement.classList.add('pb-jugando');
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; chispas = []; letreros = []; brillo = {}; temblor = 0; carga = lanza = null; viajes = 0; dedos.clear(); teclas[0] = teclas[1] = false; pinchos();
    cartel.hidden = true; $('pb-pausa').classList.remove('puesta'); K.callaGlobo(marco); guia.quita(); guia.empieza(); medidas(); hud();
    cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro);
  }
  function sal() {
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('pb-jugando');
    if (sal.apuntada) location.reload();
  }
  $('pb-jugar').addEventListener('click', () => abre());
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Pinball?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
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
    if (fase !== 'final') return;
    guia.quita(); K.callaGlobo(marco);
    const partida = st, n = st.puntos, seg = Math.max(5, Math.round(st.t)), v = st.viajes;
    const frase = K.uno(v ? ['Costa a costa. Briska ha mandado una postal a cada maestro.', 'Viaje completo. El coche huele a perro y a tortitas.'] : n >= 10000 ? ['Buen tramo de carretera. Briska sigue con la cabeza fuera.', 'Kilómetros hechos. Falta el mar del otro lado.'] : ['Pinchazo nada más salir. Briska no tiene rueda de repuesto.', 'El viaje ha sido corto. El bocadillo, ya comido.']);
    const cab = `<p class="pb-sobre">Fin del trayecto</p><h2><span data-cuenta>${n}</span> puntos</h2>${K.escena('eeuu', v || n >= 10000 ? 'feliz' : 'mareo', frase)}<p>${v} ${v === 1 ? 'viaje completo' : 'viajes completos'}${st.salvadas ? ` · ${st.salvadas} ${st.salvadas === 1 ? 'bola salvada' : 'bolas salvadas'}` : ''}</p>`;
    const pie = '<button type="button" class="pb-boton" data-va="otra">Otra partida</button><button type="button" class="pb-otro" data-va="sal">Salir</button>';
    muestra(cab + '<p>Apuntando…</p>' + pie); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (n < 1) return muestra(cab + pie);
    guarda([...pendientes(), { puntos: n, viajes: v, segundos: seg }]);
    const r = await vacia(3); sal.apuntada = true;
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta partida no se ha podido apuntar.' : 'Sin conexión: se apuntará la próxima vez que abras el juego.'}</p>` + pie);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : '', !superada && r.superada ? 'Reto del pinball, <b>superado</b>.' : ''];
    const fiesta = r.record || (!superada && r.superada); superada = r.superada; mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="pb-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    if (premio) lineas.push('Prueba del maestro, <b>superada</b>.');
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + pie);
    if (fiesta) { K.confeti(marco, 50, ['#ffd23f', '#ef6bd0', '#3fd0e0']); arpegio([523, 659, 784, 1047]); }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'otra') abre(); else if (va === 'vuelve') pausa(false); else sal();
  });
  function pausa(v) {
    if (fase !== (v ? 'juego' : 'pausa')) return;
    fase = v ? 'pausa' : 'juego'; $('pb-pausa').classList.toggle('puesta', v); dedos.clear(); teclas[0] = teclas[1] = false; carga = null; pinchos();
    if (v) muestra('<p class="pb-sobre">En pausa</p><h2>Área de descanso</h2><button type="button" class="pb-boton" data-va="vuelve">Seguir</button><button type="button" class="pb-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="pb-otro" data-va="sal">Salir</button>');
    else cartel.hidden = true;
  }
  $('pb-salir').addEventListener('click', sal);
  $('pb-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('pb-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('pb-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Pinball = {
    empezar: semilla => abre(semilla),
    partida: () => st,
    puntos: () => (st ? st.puntos : 0),
    estado: () => (st ? { fase, puntos: st.puntos, bola: st.bola, bolas: st.bolas.length, viajes: st.viajes } : null),
  };
  if (pendientes().length) vacia(1);
})();
