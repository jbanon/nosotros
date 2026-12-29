// «Ritmo de samba»: la pantalla (las reglas, en samba-motor.js). La grabación manda: las notas se miden con el reloj del audio.
(function () {
  const raiz = document.getElementById('sb'); if (!raiz) return;
  const M = window.SambaMotor, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('sb-pantalla'), marco = $('sb-marco'), lienzo = $('sb-canvas'), cartel = $('sb-cartel'), c = lienzo.getContext('2d');
  const D = JSON.parse($('sb-datos').textContent), TEMAS = D.temas, hechos = D.hechos || {};
  const PRUEBA = +raiz.dataset.prueba || 2, PENDIENTE = 'sb-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const COL = ['#2fd17f', '#ffc21f', '#ef6bd0'], VIAJE = 1.7;   // segundos que tarda una nota en bajar

  const K = window.Mimo;
  const guia = K.guia(marco, 'sb-guia', [['toca', 'Cuando la nota llegue a su tambor, tócalo.', 6000], ['combo', '¡Eso! Sin fallar, la comparsa crece.', 3500]], 'brasil');

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('sb-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));

  // ---------- estado ----------
  let tema = 0, fase = 'fuera';   // fuera | carga | juego | cartel
  let fuente = null, cero = 0, golpes = [], rotos = [], siguiente = 0, puntos = 0, combo = 0, raf = 0, pausado = false, ahoraMs = 0, carga = 0;
  let destellos = [], letreros = [], tropiezo = 0, W = 0, H = 0;
  const buffers = {};
  const retraso = () => { try { return +localStorage.getItem('sb-retraso') || 0; } catch { return 0; } };
  /** El momento de la grabación que está sonando ahora mismo, en ms. */
  const reloj = () => (ctx.currentTime - cero - (ctx.outputLatency || 0)) * 1000;

  async function trae(t) {
    if (buffers[t.id]) return buffers[t.id];
    const r = await fetch('/Juegos/Samba?handler=Tema&id=' + t.id); if (!r.ok) throw new Error(r.status);
    const b = await r.arrayBuffer();
    return (buffers[t.id] = await new Promise((si, no) => ctx.decodeAudioData(b, si, no)));
  }
  function para() { if (fuente) { try { fuente.onended = null; fuente.stop(); } catch { } fuente = null; } }
  async function abre(k) {
    audio(); tema = k; fase = 'carga'; const esta = ++carga; para();
    pantalla.hidden = false; document.documentElement.classList.add('sb-jugando');
    $('sb-cual').textContent = `${k + 1} · ${TEMAS[k].nombre}`; golpes = TEMAS[k].notas.map(() => undefined); rotos = []; siguiente = 0; puntos = 0; combo = 0; ahoraMs = 0; destellos = []; letreros = []; pausado = false; $('sb-pausa').classList.remove('puesta');
    guia.quita(); K.callaGlobo(marco); medidas(); hud(); muestra('<p class="sb-sobre">Un momento</p><h2>Afinando los tambores…</h2>');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro);
    let buf;
    try { await ctx.resume(); buf = await trae(TEMAS[k]); }
    catch { if (esta === carga) muestra('<h2>No suena</h2><p>No se ha podido cargar la música. Revisa la conexión.</p><button type="button" class="sb-boton" data-va="repite">Otra vez</button><button type="button" class="sb-otro" data-va="sal">Los temas</button>'); fase = 'cartel'; return; }
    if (esta !== carga || fase !== 'carga') return;
    cartel.hidden = true; fuente = ctx.createBufferSource(); fuente.buffer = buf; fuente.connect(ctx.destination);
    cero = ctx.currentTime + .25; fuente.start(cero); fase = 'juego';
    fuente.onended = () => { if (fase === 'juego') acaba(); };
    if (k === 0) guia.empieza(); else K.globo(marco, 'brasil', ['Más deprisa. La fruta aguanta, de momento.', 'El remate. Briska se ha sujetado el frutero.'][k - 1], 2600);
  }

  // ---------- golpes ----------
  const letrero = (k, txt) => letreros.push({ k, txt, t: 0 });
  function hud() { $('sb-puntos').textContent = puntos; $('sb-combo').textContent = '×' + M.por(combo); }
  function falla(k) {
    if (combo >= 5) { tropiezo = 1; SON.tropiezo(); if (!guia.activa) K.globo(marco, 'brasil', K.uno(['¡El mango! Se ha caído el mango.', 'Uno de la comparsa se ha ido a por churros.', 'Briska ha perdido el paso. Y un plátano.']), 1800, 'mareo'); }
    combo = 0; letrero(k, 'Uy'); hud();
  }
  function toca(k) {
    const b = $('sb-tambores').children[k]; b.classList.add('dado'); setTimeout(() => b.classList.remove('dado'), 90);
    if (fase !== 'juego' || pausado) return;
    const t = reloj() - retraso(), notas = TEMAS[tema].notas;
    let mejor = -1, d = M.CASI + 1;
    for (let i = siguiente; i < notas.length && notas[i][0] - t <= M.CASI; i++) {
      if (notas[i][1] !== k || golpes[i] !== undefined) continue;
      if (Math.abs(t - notas[i][0]) < d) { d = Math.abs(t - notas[i][0]); mejor = i; }
    }
    SON.tambor(k);
    if (mejor < 0) { if (t > notas[0][0] - 600) { rotos.push(siguiente); falla(k); } return; }
    golpes[mejor] = Math.round(t - notas[mejor][0]);
    const v = M.vale(golpes[mejor]), x = M.por(combo);
    puntos += v * x; combo++; destellos.push({ k, t: 0, bien: v === 100 }); letrero(k, v === 100 ? '¡Eso!' : 'Casi'); navigator.vibrate?.(v === 100 ? 14 : 8);
    if (combo % 10 === 0 && combo <= 30) { SON.sube(); letrero(1, `¡×${M.por(combo)}!`); K.confeti(marco, 18, COL); }
    guia.paso('toca'); if (combo === 4) guia.paso('combo'); hud();
  }
  const SON = {
    tambor: k => nota([110, 330, 880][k], k ? .05 : .09, k === 1 ? 'triangle' : 'sine', .06),
    tropiezo: () => nota(90, .2, 'sawtooth', .07), sube: () => arpegio([784, 988, 1175]), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]), perdido: () => arpegio([330, 262, 196]),
  };
  const toque = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k !== undefined) { e.preventDefault(); toca(+k); } };
  $('sb-tambores').addEventListener('pointerdown', toque);
  $('sb-tambores').addEventListener('contextmenu', e => e.preventDefault());
  lienzo.addEventListener('pointerdown', e => { e.preventDefault(); const r = lienzo.getBoundingClientRect(); toca(Math.max(0, Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3)))); });
  addEventListener('keydown', e => { const k = { a: 0, s: 1, d: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[e.key]; if (k !== undefined && fase === 'juego' && !e.repeat) { e.preventDefault(); toca(k); } });

  // ---------- dibujo ----------
  function medidas() {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    W = Math.min(marco.clientWidth, 460); H = marco.clientHeight;
    lienzo.style.width = W + 'px'; lienzo.style.height = H + 'px'; lienzo.width = W * dpr; lienzo.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  function bailarin(x, y, s, fase2, jefa, mal) {
    const bpm = TEMAS[tema].bpm, q = ahoraMs / 60000 * bpm * TAU / 2 + fase2, salto = fase === 'juego' ? Math.abs(Math.sin(q)) * 7 : 0;
    c.save(); c.translate(x, y - salto); c.rotate(mal ? -.5 * mal : Math.sin(q) * .12); c.scale(s, s);
    const pelo = jefa ? '#26222a' : ['#d9a05a', '#8a5a34', '#f0e4cc', '#c97b3a'][Math.round(fase2) % 4];
    c.strokeStyle = pelo; c.lineWidth = 4; c.lineCap = 'round';
    for (const [px, k] of [[-7, 1], [7, -1]]) { c.beginPath(); c.moveTo(px, -8); c.lineTo(px + Math.sin(q) * 4 * k, 0); c.stroke(); }
    elipse(0, -13, 11, 10, pelo); bola(0, -28, 10, pelo);
    for (const l of [-1, 1]) elipse(l * 10, -26, 4, 8, jefa ? '#161318' : '#4a3220', -l * .3);
    bola(-3.5, -30, 1.8, '#fff'); bola(3.5, -30, 1.8, '#fff'); bola(-3.5, -30, 1, '#000'); bola(3.5, -30, 1, '#000'); elipse(0, -24, 3, 2.2, '#000');
    if (jefa) { bola(-6, -40, 5, '#ff5a3c'); bola(6, -40, 5, '#ffb300'); bola(0, -45, 5.5, '#7ac943'); elipse(0, -37, 12, 4, '#ffd23f'); elipse(-9, -46, 3, 9, '#2fd17f', -.6); elipse(9, -46, 3, 9, '#ef6bd0', .6); if (!mal) elipse(0, -20.5, 2.4, 3.4, '#ff7f9e'); }
    else elipse(0, -39, 2.5, 8, COL[Math.round(fase2) % 3], Math.sin(q) * .3);
    c.restore();
  }
  const carril = k => (k + .5) * W / 3;
  function pinta() {
    const meta = H - 40, alto = Math.min(96, H * .24);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1050'); g.addColorStop(1, '#0b1f3a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) bola((i * 97) % W, (i * 53) % H * .9, 1.3, `rgba(255,240,200,${.25 + .25 * Math.sin(ahoraMs / 300 + i)})`);
    // la comparsa: un cachorro más cada cinco seguidas
    const n = Math.min(8, Math.floor(combo / 5));
    for (let i = n - 1; i >= 0; i--) bailarin(W / 2 + (i % 2 ? 1 : -1) * (38 + Math.floor(i / 2) * 32), alto, .7, i + 1, false, 0);
    bailarin(W / 2, alto + 4, 1.15, 0, true, tropiezo);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, alto + 6, W, 2);
    const t = fase === 'juego' ? ahoraMs - retraso() : -1e9;
    for (let k = 0; k < 3; k++) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.07)'; c.fillRect(k * W / 3, alto + 8, W / 3, H);
      c.strokeStyle = COL[k]; c.lineWidth = 4; c.beginPath(); c.ellipse(carril(k), meta, 30, 20, 0, 0, TAU); c.stroke();
    }
    const notas = TEMAS[tema].notas;
    for (let i = siguiente; i < notas.length; i++) {
      const falta = (notas[i][0] - t) / 1000; if (falta > VIAJE) break;
      if (golpes[i] !== undefined) continue;
      const y = alto + 12 + (meta - alto - 12) * (1 - falta / VIAJE), k = notas[i][1], x = carril(k);
      elipse(x, y, 25, 17, COL[k]); elipse(x, y - 3, 19, 10, '#fff6d8'); c.fillStyle = '#2a1a10'; c.font = '900 14px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['●', '◆', '▲'][k], x, y - 3); c.textBaseline = 'alphabetic';
    }
    for (const d of destellos) { c.globalAlpha = 1 - d.t / .35; c.strokeStyle = d.bien ? '#fff' : COL[d.k]; c.lineWidth = 5; c.beginPath(); c.ellipse(carril(d.k), meta, 30 + d.t * 90, 20 + d.t * 60, 0, 0, TAU); c.stroke(); if (d.bien) for (let i = 0; i < 6; i++) bola(carril(d.k) + Math.cos(i * TAU / 6) * (20 + d.t * 130), meta + Math.sin(i * TAU / 6) * (14 + d.t * 90), 3, COL[(d.k + i) % 3]); }
    c.textAlign = 'center';
    for (const l of letreros) { c.globalAlpha = 1 - l.t / .6; c.font = '900 17px Nunito, system-ui, sans-serif'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#150a2a'; c.strokeText(l.txt, carril(l.k), meta - 34 - l.t * 40); c.fillStyle = '#fff'; c.fillText(l.txt, carril(l.k), meta - 34 - l.t * 40); }
    c.globalAlpha = 1;
    if (fase === 'juego') { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, W * Math.max(0, Math.min(1, ahoraMs / TEMAS[tema].dura)), 4); }
  }
  let antes = 0;
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.1, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase === 'juego' && !pausado) {
      ahoraMs = reloj();
      const t = ahoraMs - retraso(), notas = TEMAS[tema].notas;
      while (siguiente < notas.length && t - notas[siguiente][0] > M.CASI) { if (golpes[siguiente] === undefined) { golpes[siguiente] = null; falla(notas[siguiente][1]); } siguiente++; }
      for (const d of destellos) d.t += dt; for (const l of letreros) l.t += dt; destellos = destellos.filter(d => d.t < .35); letreros = letreros.filter(l => l.t < .6);
      tropiezo = Math.max(0, tropiezo - dt * 1.4);
    }
    pinta();
  }

  // ---------- carteles y servidor ----------
  const total = () => Object.values(hechos).reduce((a, b) => a + b, 0);
  function lista() {
    $('sb-niveles').innerHTML = TEMAS.map((t, k) => `<li><button type="button" class="${k in hechos ? 'hecho' : ''}" data-n="${k}"${k && !(k - 1 in hechos) ? ' disabled' : ''}>${k + 1}<small>${t.nombre}</small><i>${k in hechos ? '✓ ' + hechos[k] : '&nbsp;'}</i></button></li>`).join('');
    $('sb-total').textContent = total(); $('sb-hechos').textContent = Object.keys(hechos).length + '/' + TEMAS.length;
  }
  $('sb-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; abre(+b.dataset.n); });
  function sal() { carga++; para(); cancelAnimationFrame(raf); fase = 'fuera'; ctx?.resume(); pantalla.hidden = true; document.documentElement.classList.remove('sb-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Samba?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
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
    fase = 'cartel'; para(); guia.quita(); K.callaGlobo(marco);
    const k = tema, T = TEMAS[k], todos = golpes.map(g => g ?? null), r = M.cuenta(T.notas.length, todos, rotos);
    const antesHechos = Object.keys(hechos).length, ultimo = k === TEMAS.length - 1;
    // si va siempre pronto o siempre tarde, se corrige para la próxima (auriculares sin cable y compañía)
    const desv = todos.filter(g => g !== null).sort((a, b) => a - b);
    if (desv.length >= 20) { const med = desv[desv.length >> 1]; if (Math.abs(med) > 25) try { localStorage.setItem('sb-retraso', Math.max(-250, Math.min(350, Math.round(retraso() + med * .7)))); } catch { } }
    const frase = K.uno(r.aprobado ? (r.aciertos === T.notas.length ? ['Ni una fuera. El jurado llora y Briska se come la fruta.', 'Perfecto. La escuela quiere ficharte.'] : ['La comparsa llega al final. La fruta, casi toda.', 'El jurado mueve la pata. Eso es buena señal.']) : ['La comparsa se ha sentado a merendar.', 'Briska sigue bailando otra canción. Una que solo oye ella.']);
    const cab = `<p class="sb-sobre">${T.nombre}</p><h2>${r.puntos} puntos</h2>${K.escena('brasil', r.aprobado ? 'feliz' : 'mareo', frase)}<p><b>${r.aciertos}</b> de ${T.notas.length} notas · ${r.clavadas} clavadas · ${r.mejor} seguidas${r.aprobado ? '' : `. Para aprobar, ${Math.ceil(T.notas.length * M.APROBADO)} notas y sin aporrear.`}</p>`;
    const pie = (r.aprobado && !ultimo ? '<button type="button" class="sb-boton" data-va="sigue">Siguiente tema</button>' : '') + `<button type="button" class="${r.aprobado ? 'sb-otro' : 'sb-boton'}" data-va="repite">${r.aprobado ? 'Repetirlo' : 'Otra vez'}</button><button type="button" class="sb-otro" data-va="sal">Los temas</button>`;
    muestra(cab + pie); SON[r.aprobado ? 'ganado' : 'perdido']();
    if (!r.aprobado) return;
    hechos[k] = Math.max(hechos[k] || 0, r.puntos);
    K.confeti(marco, 60, COL);
    guarda([...pendientes(), { tema: k, golpes: todos, rotos: [...rotos] }]);
    const s = await vacia(3);
    if (fase !== 'cartel' || tema !== k) return;
    const extra = !s ? 'Sin conexión: se apuntará la próxima vez que abras el juego.' : s.rechazada ? 'Este no se ha podido apuntar.'
      : [s.record ? `<b>¡Récord!</b> ${s.total} puntos en total.` : `${s.total} puntos en total.`, antesHechos < PRUEBA && s.superada ? 'Reto de la samba, <b>superado</b>.' : ''].join(' ');
    const premio = s && !s.rechazada ? (s.briskas || []).map(b => `<p class="sb-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba del maestro, <b>superada</b>.</p>`).join('') : '';
    muestra(cab + premio + `<p>${extra}</p>` + pie);
    if (s?.dado) setTimeout(() => window.dadoBriska?.(s.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    if (va === 'sigue') abre(tema + 1); else if (va === 'repite') abre(tema); else if (va === 'vuelve') pausa(false); else sal();
  });
  function pausa(v) {
    if (fase !== 'juego') return;
    pausado = v; $('sb-pausa').classList.toggle('puesta', v);
    if (v) { ctx.suspend(); muestra('<p class="sb-sobre">En pausa</p><h2>La comparsa espera</h2><button type="button" class="sb-boton" data-va="vuelve">Seguir</button><button type="button" class="sb-otro" data-va="repite">Empezar de nuevo</button><button type="button" class="sb-otro" data-va="sal">Los temas</button>'); }
    else { cartel.hidden = true; ctx.resume(); }
  }
  $('sb-salir').addEventListener('click', sal);
  $('sb-pausa').addEventListener('click', () => pausa(!pausado));
  document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'juego') pausa(true); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.Samba = {
    empezar: n => abre(Math.max(0, Math.min(TEMAS.length - 1, n | 0))),
    puntos: () => total(),
    toca,
    partida: () => (fase === 'juego' ? { ms: reloj() - retraso(), notas: TEMAS[tema].notas, golpes } : null),
    estado: () => ({ fase, tema, puntos, combo, rotos: rotos.length }),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
