// El Borrón (ver Services/Borron.cs, que lo decide todo, y borron-arte.js, que lo dibuja). Aquí: contar la historia, el
// teclado propio (sin campos de texto, para que no salga el del móvil con su corrector), la tinta, la voz y los efectos.
(() => {
  const $ = id => document.getElementById(id), A = window.BorronArte;
  const D = JSON.parse($('bo2-datos').textContent);
  let J = D.juego, parar = () => { }, escenaPintada = null, vivo = 0;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const papel = $('bo2-papel'), abajo = $('bo2-abajo'), dibujo = $('bo2-dibujo');
  const svg = () => dibujo.querySelector('svg');

  // ---------- Servidor ----------
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  async function pedir(h, datos) {
    const url = `/Juegos/Borron?handler=${h}`;
    for (let k = 0; k < 2; k++) {
      try {
        const r = await fetch(url + (datos ? '' : `&escena=${J.escena?.id || ''}`), datos
          ? { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(datos) } : {});
        if (r.ok) return await r.json();
        if (r.status === 403) { location.href = '/Juegos'; return null; }
      } catch { }
      if (h === 'Escribir') break;   // una respuesta no se manda dos veces: contaría doble
      await espera(700);
    }
    aviso('La tinta no llega. ¿Hay cobertura?');
    return null;
  }
  let tAviso;
  function aviso(t) {
    let e = document.querySelector('.bo2-aviso');
    if (!e) { e = document.createElement('div'); e.className = 'bo2-aviso'; $('bo2').appendChild(e); }
    e.textContent = t; e.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => e.classList.remove('ver'), 2600);
  }

  // ---------- Sonido (respeta el silencio general) ----------
  let ac, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('bo2-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('bo2-mudo').onclick = () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } if (mudo) window.speechSynthesis?.cancel(); pintaMudo(); };
  const audio = () => { if (mudo) return null; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  function nota(f, d = .2, o = {}) {
    const c = audio(); if (!c) return;
    const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + (o.en || 0);
    s.type = o.tipo || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.a) s.frequency.exponentialRampToValueAtTime(o.a, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.vol || .12, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(g).connect(c.destination); s.start(t); s.stop(t + d + .02);
  }
  function ruido(d, f, vol = .2, en = 0) {
    const c = audio(); if (!c) return;
    const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .9; g.gain.value = vol;
    s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + en);
  }
  const SON = {
    tecla: () => { nota(210 + Math.random() * 50, .07, { a: 120, vol: .1 }); ruido(.04, 1900, .05); },
    borra: () => ruido(.07, 900, .08),
    bien: () => [659, 784, 988, 1319].forEach((f, i) => nota(f, .35, { en: i * .07, vol: .09, tipo: 'sine' })),
    mal: () => { ruido(.45, 420, .35); nota(260, .4, { a: 70, vol: .12 }); },
    gag: () => { nota(180, .3, { a: 520, vol: .1 }); nota(520, .3, { a: 200, vol: .08, en: .22 }); },
    cae: () => { nota(900, .35, { a: 130, vol: .07, tipo: 'sine' }); ruido(.18, 240, .4, .34); },
    otra: () => { nota(300, .13, { vol: .06 }); nota(250, .2, { en: .12, vol: .06 }); },
    alarma: () => [0, .3, .6, .9].forEach((t, i) => nota(i % 2 ? 520 : 700, .28, { en: t, vol: .05, tipo: 'square' })),
    fin: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => nota(f, .4, { en: i * .13, vol: .09 })),
  };

  // ---------- Tinta y chispas (un lienzo por encima de todo que no se toca) ----------
  const cv = $('bo2-tinta'), cx = cv.getContext('2d');
  let P = [], girando = false;
  const medir = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  medir(); addEventListener('resize', medir);
  function gira() {
    if (girando) return; girando = true;
    let a = performance.now();
    const paso = t => {
      const dt = Math.min(.04, (t - a) / 1000); a = t;
      cx.clearRect(0, 0, innerWidth, innerHeight);
      P = P.filter(p => (p.v -= dt) > 0);
      for (const p of P) {
        if (p.oro) { const k = 1 - p.v / p.v0, e = k * k * (3 - 2 * k); p.x = p.x0 + (p.xf - p.x0) * e + Math.sin(k * 9 + p.f) * 12 * (1 - k); p.y = p.y0 + (p.yf - p.y0) * e - Math.sin(k * Math.PI) * p.alto; }
        else { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
        cx.globalAlpha = Math.min(1, p.v / p.v0 * 2);
        cx.fillStyle = p.c; cx.beginPath();
        if (p.oro) { const r = p.r * (.6 + .4 * Math.sin(t / 60 + p.f)); cx.moveTo(p.x, p.y - r * 2); cx.quadraticCurveTo(p.x, p.y, p.x + r * 2, p.y); cx.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 2); cx.quadraticCurveTo(p.x, p.y, p.x - r * 2, p.y); cx.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 2); }
        else cx.ellipse(p.x, p.y, p.r, p.r * (1 + Math.min(1, Math.abs(p.vy) / 700)), 0, 0, 6.3);
        cx.fill();
      }
      cx.globalAlpha = 1;
      if (P.length) requestAnimationFrame(paso); else { girando = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    requestAnimationFrame(paso);
  }
  function salpica(x, y, n = 26) {
    if (quieto) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 80 + Math.random() * 300, t = .5 + Math.random() * .6; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 1.5 + Math.random() * 6, c: azar(['#0b0f33', '#1a2160', '#39459c']), v: t, v0: t }); }
    gira();
  }
  function chispas(desde, hasta, n = 14) {
    if (quieto) return;
    for (let i = 0; i < n; i++) { const t = .55 + Math.random() * .55, x0 = desde[0] + (Math.random() - .5) * 60, y0 = desde[1] + (Math.random() - .5) * 20; P.push({ oro: 1, x: x0, y: y0, x0, y0, xf: hasta[0] + (Math.random() - .5) * 70, yf: hasta[1] + (Math.random() - .5) * 60, alto: 20 + Math.random() * 60, f: Math.random() * 6, r: 2 + Math.random() * 3.5, c: azar(['#ffe08a', '#ffce6b', '#fff6d8', '#ffb03c']), v: t, v0: t }); }
    gira();
  }
  const centro = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ---------- Voz ----------
  let voz = null, mirado = false;
  async function buscaVoz() {
    if (mirado) return voz;
    const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) { mirado = true; return null; }
    const coge = () => { const v = S.getVoices().filter(x => /^es([-_]|$)/i.test(x.lang)); return v.find(x => /^es[-_]ES/i.test(x.lang) && x.localService) || v.find(x => /^es[-_]ES/i.test(x.lang)) || v[0] || null; };
    voz = coge();
    for (let i = 0; i < 8 && !voz; i++) { await espera(150); voz = coge(); }
    mirado = true; return voz;
  }
  function habla(t, quien, drama = 0) {
    return new Promise(r => {
      if (!voz) return r(false);
      const S = speechSynthesis, u = new SpeechSynthesisUtterance(t);
      S.cancel(); u.voice = voz; u.lang = voz.lang;
      u.rate = Math.max(.6, .85 - drama * .07); u.pitch = quien === 'loro' ? Math.min(1.8, 1.35 + drama * .15) : quien === 'briska' ? .85 : .7;
      svg()?.classList.add('habla-' + quien);
      let hecho = false;
      const fin = ok => { if (hecho) return; hecho = true; svg()?.classList.remove('habla-' + quien); r(ok); };
      u.onend = () => fin(true); u.onerror = () => fin(false); setTimeout(() => fin(true), 14000);
      S.speak(u);
    });
  }

  // ---------- Escenario ----------
  const QUIEN = { narra: '', borron: 'El Borrón', briska: 'Briska', marquesa: 'La Marquesa', guardia: 'El Guardia', lobo: 'El lobo', fantasma: 'El fantasma', puerta: 'La puerta', loro: 'El loro', hache: 'La hache', cobrador: 'El señor del maletín', explorador: 'Un explorador', arbol: 'El árbol', contable: 'Un contable', pitonisa: 'Una pitonisa', gusanos: 'Dos gusanos' };
  async function pintaEscena(E) {
    if (escenaPintada === E.id) return;
    const cambia = escenaPintada !== null; escenaPintada = E.id;
    const tapa = $('bo2-escena');
    if (cambia && !quieto) { tapa.classList.add('tapada'); await espera(520); }
    parar();
    dibujo.innerHTML = A.escena(E.fondo, E.actores, { caras: D.caras, cara: D.cara }) + `<img class="bo2-yo" src="${esc(D.retrato)}" alt="" />`;
    parar = A.mancha(dibujo);
    tapa.dataset.fondo = E.fondo;
    tapa.classList.remove('tapada');
    if (cambia && !quieto) await espera(350);
  }
  const suceso = ev => {
    if (!ev) return;
    svg()?.classList.add('ev-' + ev);
    ({ alarma: SON.alarma, abre: SON.cae, seva: SON.borra, pluma: SON.gag, encoge: SON.gag, estornuda: SON.mal, rie: SON.gag, cola: SON.bien, luz: SON.bien, piezas: SON.cae }[ev])?.();
    if (ev === 'estornuda' || ev === 'rie') { const b = dibujo.querySelector('.bo2-borron'); if (b) salpica(...centro(b), 50); }
    if (ev === 'piezas') { const b = dibujo.querySelector('.bo2-borron'); if (b) chispas(centro(b), centro(papel), 40); }
  };

  // ---------- Contar ----------
  /** Enseña líneas de una en una; se pasa tocando (el primer toque acaba la línea que se está escribiendo). */
  async function contar(lineas) {
    const yo = vivo;
    for (const l of lineas) {
      if (yo !== vivo) return false;
      suceso(l.ev);
      await linea(l);
    }
    return yo === vivo;
  }
  function linea(l) {
    return new Promise(listo => {
      $('bo2-juego').dataset.modo = 'cuenta';
      papel.className = 'bo2-papel ' + (l.q && l.q !== 'narra' ? 'dice' : 'narra');
      papel.innerHTML = `${QUIEN[l.q] ? `<b class="bo2-quien">${QUIEN[l.q]}</b>` : ''}<p class="bo2-txt"><span class="ya"></span><span class="aun"></span></p>`;
      abajo.innerHTML = '<button type="button" class="bo2-sigue">Seguir <i>›</i></button>';
      const ya = papel.querySelector('.ya'), aun = papel.querySelector('.aun'), L = [...l.t];
      let i = quieto ? L.length : 0, t;
      svg()?.classList.add('habla-' + l.q);
      const pon = () => { ya.textContent = L.slice(0, i).join(''); aun.textContent = L.slice(i).join(''); };
      const avanza = () => { pon(); if (i >= L.length) { svg()?.classList.remove('habla-' + l.q); return; } i++; t = setTimeout(avanza, /[.,…!?]/.test(L[i - 1]) ? 110 : 21); };
      avanza();
      const nace = performance.now();
      const toca = e => {
        if (performance.now() - nace < 140) return;   // el toque que cerró la anterior
        if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
        if (i < L.length) { clearTimeout(t); i = L.length; avanza(); return; }
        clearTimeout(t); $('bo2-juego').removeEventListener('click', toca); removeEventListener('keydown', toca);
        listo();
      };
      $('bo2-juego').addEventListener('click', toca); addEventListener('keydown', toca);
    });
  }

  // ---------- Teclado ----------
  const FILAS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
  const TILDE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
  const T = { l: [], c: 0, tilde: false, dier: false, may: false, max: 60, activo: false, nuevo: -1, listo: null, cambia: null };
  function montaTeclado(o) {
    Object.assign(T, { l: [], c: 0, tilde: false, dier: false, may: !!o.frase, frase: !!o.frase, max: o.max || 60, activo: true, nuevo: -1, listo: o.listo, cambia: o.cambia });
    const k = (t, d = t, cls = '', aria = '') => `<button type="button" class="bo2-k ${cls}" data-k="${esc(d)}"${aria ? ` aria-label="${aria}"` : ''}>${t}</button>`;
    abajo.innerHTML = `<div class="bo2-teclado">
      ${o.frase || o.punt ? `<div class="bo2-f signos">${['¿', '?', '¡', '!', ',', '.'].map(x => k(x)).join('')}</div>` : ''}
      <div class="bo2-f">${[...FILAS[0]].map(x => k(x)).join('')}</div><div class="bo2-f">${[...FILAS[1]].map(x => k(x)).join('')}</div>
      <div class="bo2-f">${k('⇧', 'may', 'ancha', 'Mayúscula')}${[...FILAS[2]].map(x => k(x)).join('')}${k('⌫', 'borra', 'ancha', 'Borrar')}</div>
      <div class="bo2-f">${k('´', 'tilde', 'tilde', 'Tilde')}${k('ü', 'ü', '')}${k('espacio', ' ', 'espacio', 'Espacio')}${k('✓', 'ok', 'ok', 'Hecho')}</div></div>`;
    pintaTexto();
  }
  function quitaTeclado() { T.activo = false; abajo.innerHTML = ''; }
  function pintaTexto() {
    const e = papel.querySelector('.bo2-escribe'); if (!e) return;
    e.innerHTML = '';
    const pluma = (T.tilde ? '<i class="bo2-espera">´</i>' : '') + '<i class="bo2-cursor"></i>';
    T.l.forEach((c, i) => {
      if (i === T.c) e.insertAdjacentHTML('beforeend', pluma);
      const s = document.createElement('span'); s.textContent = c; s.dataset.i = i; if (i === T.nuevo) s.className = 'cae'; e.appendChild(s);
    });
    if (T.c >= T.l.length) e.insertAdjacentHTML('beforeend', pluma);
    e.querySelector('.bo2-cursor')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const t = abajo.querySelector('.bo2-teclado');
    if (t) {
      t.classList.toggle('may', T.may); t.classList.toggle('con-tilde', T.tilde);
      t.querySelector('[data-k="ok"]').disabled = !T.l.some(c => c.trim());
    }
    T.nuevo = -1; T.cambia?.(T.l.join(''));
  }
  // La tilde va a la vocal que venga detrás, como en un teclado de verdad («devu´e»); si no viene ninguna, a la de antes («tu´»).
  function asienta() {
    const a = TILDE[T.l[T.c - 1]];
    if (T.tilde && a) { T.l[T.c - 1] = a; T.nuevo = T.c - 1; }
    T.tilde = false;
  }
  function escribe(c) {
    if (T.l.length >= T.max) return;
    if (T.tilde) {
      if (TILDE[c]) { c = TILDE[c]; T.tilde = false; } else asienta();
    } else if (T.dier) { T.dier = false; if (c === 'u') c = 'ü'; if (c === 'U') c = 'Ü'; }
    if (c === ' ' && (T.c === 0 || T.l[T.c - 1] === ' ')) return;
    T.l.splice(T.c, 0, c); T.nuevo = T.c++;
    SON.tecla(); navigator.vibrate?.(8);
    if (T.frase) T.may = /[.!?]\s*$/.test(T.l.slice(0, T.c).join('')) && c === ' ';
    else T.may = false;
    pintaTexto();
  }
  function tecla(k) {
    if (!T.activo) return;
    if (k === 'ok') { asienta(); pintaTexto(); if (T.l.some(c => c.trim())) T.listo?.(T.l.join('').trim()); return; }
    if (k === 'borra') { if (T.tilde || T.dier) T.tilde = T.dier = false; else if (T.c > 0) { T.l.splice(--T.c, 1); SON.borra(); } return pintaTexto(); }
    if (k === 'may') { T.may = !T.may; return pintaTexto(); }
    if (k === 'tilde') {
      T.tilde = !T.tilde; if (T.tilde) SON.tecla();
      return pintaTexto();
    }
    escribe(T.may ? k.toUpperCase() : k);
  }
  // Pulsación: responde al bajar el dedo. Dejar pulsada una vocal le pone la tilde (como en el móvil).
  let larga;
  abajo.addEventListener('pointerdown', e => {
    const b = e.target.closest('.bo2-k'); if (!b || b.disabled) return;
    e.preventDefault(); b.classList.add('baja');
    const k = b.dataset.k;
    if (k === 'ok') return;   // este, al soltar (click), para no tocar lo que salga debajo
    tecla(k);
    clearTimeout(larga);
    if (k === 'borra') { const rep = () => { tecla('borra'); larga = setTimeout(rep, 70); }; larga = setTimeout(rep, 420); }
    else if ('aeiou'.includes(k)) larga = setTimeout(() => { const a = T.l[T.c - 1]; if (TILDE[a]) { T.l[T.c - 1] = TILDE[a]; T.nuevo = T.c - 1; navigator.vibrate?.(16); pintaTexto(); } }, 430);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) abajo.addEventListener(ev, () => { clearTimeout(larga); abajo.querySelectorAll('.baja').forEach(x => x.classList.remove('baja')); }, true);
  abajo.addEventListener('click', e => { const b = e.target.closest('.bo2-k'); if (!b) return; if (b.dataset.k === 'ok' || e.detail === 0) tecla(b.dataset.k); });   // detail 0: lector de pantalla o teclado
  abajo.addEventListener('contextmenu', e => { if (e.target.closest('.bo2-k')) e.preventDefault(); });
  // Teclado de verdad, en el ordenador
  addEventListener('keydown', e => {
    if (!T.activo || e.ctrlKey || e.metaKey || e.isComposing && e.key !== 'Dead') return;
    if (e.key === 'Enter') { e.preventDefault(); tecla('ok'); }
    else if (e.key === 'Backspace') { e.preventDefault(); tecla('borra'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); T.c = Math.max(0, T.c - 1); pintaTexto(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); T.c = Math.min(T.l.length, T.c + 1); pintaTexto(); }
    else if (e.key === 'Dead' || e.key === '´' || e.key === '¨') { e.preventDefault(); if (e.shiftKey || e.key === '¨') T.dier = true; else T.tilde = true; pintaTexto(); }
    else if ([...e.key].length === 1 && /[\p{L}\d .,;:¿?¡!'"()-]/u.test(e.key)) { e.preventDefault(); if (/[áéíóúüÁÉÍÓÚÜ]/.test(e.key)) T.tilde = T.dier = false; T.may = false; escribe(e.key); }
  });
  // Tocar el texto mueve la pluma
  papel.addEventListener('click', e => {
    if (!T.activo) return;
    const s = e.target.closest('.bo2-escribe span'); if (!s) return;
    const r = s.getBoundingClientRect(); T.c = +s.dataset.i + (e.clientX > r.left + r.width / 2 ? 1 : 0); pintaTexto();
  });

  // ---------- Retos ----------
  const segmentos = r => (r.frase || []).map(s => s.h === undefined ? `<span>${esc(s.t)}</span>`
    : s.t ? `<b class="bo2-puesta">${esc(s.t)}</b>` : s.ahora ? '<span class="bo2-hueco"><span class="bo2-escribe"></span></span>' : '<span class="bo2-borrada"></span>').join('');

  function pintaReto(E, o = {}) {
    const r = E.reto;
    $('bo2-juego').dataset.modo = r.modo === 'libre' ? 'libre' : 'escribe';
    papel.className = 'bo2-papel reto m-' + r.modo;
    const oir = r.dicta ? `<div class="bo2-oir"><button type="button" data-oir>🔊 Otra vez</button><button type="button" data-novoz>No lo oigo</button></div>` : '';
    const pista = o.pista ?? r.pista;
    const alto = pista ? `<p class="bo2-pista">${esc(pista)}</p>` : r.enunciado ? `<p class="bo2-enunciado">${esc(r.enunciado)}</p>` : r.invita ? `<p class="bo2-enunciado">${esc(r.invita)}</p>` : '';
    const frase = r.frase ? `<p class="bo2-frase">${segmentos(r)}</p>` : '<div class="bo2-hoja"><span class="bo2-escribe"></span></div>';
    const ayuda = (r.runa ? `<span class="bo2-runa">${esc(r.runa)}</span>` : '') + (r.dibujo ? A.objeto(r.dibujo, 'silueta') : '') + (r.modo === 'libre' ? '<span class="bo2-cuenta"></span>' : '');
    papel.innerHTML = alto + frase + (ayuda || oir ? `<div class="bo2-ayuda">${ayuda}${oir}</div>` : '');
    if (o.zona) papel.querySelector('.bo2-hueco')?.insertAdjacentHTML('beforeend', `<span class="bo2-zona">${Array.from({ length: o.letras }, (_, i) => `<i class="${o.zona.includes(i) ? 'luz' : ''}"></i>`).join('')}</span>`);
  }
  const encoge = r => { if (!r?.encoge) return; const g = dibujo.querySelector('.bo2-esc'); if (g) g.style.setProperty('--esc', r.total ? (1 - .45 * r.i / r.total).toFixed(2) : 1); };

  /** Un reto entero: hasta que lo que tocaba escribir está bien escrito. */
  async function reto() {
    const yo = vivo;
    let drama = 0, extra = {};
    if (J.escena.reto.modo === 'libre') { if (!await libre()) return false; }
    if (J.escena.hecho) return yo === vivo;
    if (J.escena.reto.dicta) {
      await buscaVoz();
      if (!voz) { const j = await pedir('SinVoz', { escena: J.escena.id }); if (j) J = j.juego; }
    }
    let suena = true;
    while (yo === vivo && !J.escena.hecho) {
      const E = J.escena, r = E.reto;
      pintaReto(E, extra); encoge(r);
      const dice = () => habla(r.dicta, r.quien, drama);
      papel.querySelector('[data-oir]')?.addEventListener('click', e => { e.stopPropagation(); dice(); });
      if (r.dicta && suena && !mudo) { suena = false; dice(); }
      const res = await new Promise(sale => {
        papel.querySelector('[data-novoz]')?.addEventListener('click', async () => { window.speechSynthesis?.cancel(); const j = await pedir('SinVoz', { escena: E.id }); if (j) { J = j.juego; sale({ res: 'novoz' }); } });
        let ocupado = false;
        montaTeclado({
          frase: !r.frase, punt: r.punt, max: r.frase ? 40 : 160,
          listo: async t => {
            if (ocupado) return; ocupado = true; T.activo = false;
            const x = await pedir('Escribir', { escena: E.id, texto: t, voz: !!voz && !mudo });
            if (x) sale({ ...x, escrito: t }); else { ocupado = false; T.activo = true; }
          },
        });
        if (extra.texto) { T.l = [...extra.texto]; T.c = T.l.length; T.may = false; pintaTexto(); }
      });
      if (yo !== vivo) return false;
      extra = {};
      if (res.res === 'novoz') continue;
      window.speechSynthesis?.cancel();
      if (res.res === 'bien') { await acierto(r, res); J = res.juego; }
      else if (res.res === 'mal') {
        drama++; suena = true;
        await fallo(r, res); J = res.juego;
        extra = { pista: res.pista, zona: res.zona, letras: res.letras };
        if (res.solucion) await dorada(res.solucion, res.pista);
      } else if (res.res === 'otra') {
        SON.otra(); J = res.juego;
        extra = { pista: res.pista, texto: res.solucion || res.decir ? '' : res.escrito };
        if (res.decir) { pintaReto(J.escena, extra); quitaTeclado(); await espera(500); await habla(res.decir, r.quien || 'puerta'); }
        if (res.solucion) await dorada(res.solucion, 'Psst. Es esta. Mírala bien, que se seca enseguida.');
      } else J = res.juego;
    }
    return yo === vivo;
  }

  /** Lo escrito se vuelve de oro, sale del papel y pasa en la escena. */
  async function acierto(r, res) {
    const e = papel.querySelector('.bo2-escribe'); if (!e) return;
    quitaTeclado(); SON.bien(); navigator.vibrate?.([12, 40, 20]);
    if (r.frase) e.innerHTML = [...res.bueno].map(c => `<span>${esc(c)}</span>`).join(''); else e.querySelector('.bo2-cursor')?.remove();
    e.classList.add('oro');
    const obj = r.modo === 'dibujo' || r.modo === 'acertijo' ? { llave: 'llave', hacha: 'hacha', 'ganzúa': 'ganzua', huevo: 'huevo', ombligo: 'ombligo', bostezo: 'bostezo' }[res.bueno.toLowerCase()]
      : r.modo === 'voz' && /barco/.test(r.dicta || '') && res.juego.escena.hecho ? 'vacabarco' : null;
    const box = $('bo2-escena').getBoundingClientRect(), meta = [box.left + box.width * .5, box.top + box.height * .48];
    await espera(quieto ? 300 : 420);
    if (!quieto) {
      const sp = [...e.querySelectorAll('span')].slice(0, 40);
      sp.forEach((s, i) => {
        const q = s.getBoundingClientRect(), f = document.createElement('span');
        f.className = 'bo2-vuela'; f.textContent = s.textContent; f.style.left = q.left + 'px'; f.style.top = q.top + 'px'; f.style.fontSize = getComputedStyle(s).fontSize;
        document.body.appendChild(f);
        const dx = meta[0] - q.left, dy = meta[1] - q.top;
        f.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35 + (i % 2 ? 24 : -24)}px,${dy * .6}px) rotate(${i % 2 ? 40 : -40}deg) scale(1.5)`, opacity: 1, offset: .55 }, { transform: `translate(${dx}px,${dy}px) rotate(${i % 2 ? 200 : -200}deg) scale(.2)`, opacity: .2 }],
          { duration: 760, delay: i * 28, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' }).onfinish = () => f.remove();
      });
      chispas(centro(e), meta, 22);
      await espera(700 + sp.length * 20);
    }
    if (obj) {
      const o = document.createElement('div'); o.className = 'bo2-sale'; o.innerHTML = A.objeto(obj); dibujo.appendChild(o);
      SON.cae(); chispas(meta, meta, 16); await espera(quieto ? 900 : 1500); o.classList.add('fuera'); setTimeout(() => o.remove(), 600);
    }
  }

  /** Lo escrito se deshace en tinta y pasa otra cosa. */
  async function fallo(r, res) {
    const e = papel.querySelector('.bo2-escribe'); quitaTeclado();
    SON.mal(); navigator.vibrate?.([30, 40, 60]);
    if (e) {
      salpica(...centro(e), 34); e.classList.add('mal');
      e.querySelectorAll('span').forEach(s => { s.style.setProperty('--x', (Math.random() * 30 - 15) + 'px'); s.style.setProperty('--y', (20 + Math.random() * 50) + 'px'); s.style.setProperty('--r', (Math.random() * 90 - 45) + 'deg'); s.style.animationDelay = Math.random() * .15 + 's'; });
    }
    await espera(quieto ? 250 : 620);
    const s = svg(), frente = s?.querySelector('.bo2-frente'), g = res.gag || 'borronazo', txt = J.gags[g] || J.gags.borronazo;
    if (s) {
      s.classList.add('gag-' + g);
      frente.innerHTML = A.gag(g, { dibujo: r.dibujo });
      SON.gag();
      await linea({ q: txt.quien, t: txt.txt });
      s.classList.remove('gag-' + g); frente.innerHTML = '';
    }
  }

  /** La solución, dos segundos en tinta dorada; luego se escribe de memoria. */
  async function dorada(palabra, pista) {
    pintaReto(J.escena, { pista }); quitaTeclado();
    const e = papel.querySelector('.bo2-escribe'); if (!e) return;
    e.className = 'bo2-escribe oro seca'; e.textContent = palabra; SON.bien();
    await espera(2000);
    e.classList.add('se-borra'); await espera(quieto ? 0 : 450);
  }

  // ---------- Texto libre ----------
  async function libre() {
    const yo = vivo, E = J.escena, r = E.reto;
    const recoge = async x => {
      svg()?.classList.remove('lee');
      if (x.respuesta) { await linea({ q: 'guardia', t: x.respuesta }); if (x.arreglo) await linea({ q: 'guardia', t: x.arreglo }); }
      J = x.juego; return yo === vivo;
    };
    const lee = async () => {
      svg()?.classList.add('lee'); quitaTeclado();
      $('bo2-juego').dataset.modo = 'cuenta';
      papel.className = 'bo2-papel narra';
      papel.innerHTML = `<p class="bo2-txt">${azar(['El Guardia lee. El bigote va de lado a lado, como un limpiaparabrisas.', 'El Guardia lee despacito. El bigote se le ríe antes que la boca.', 'El Guardia lee y relee. Una punta del bigote ya está de tu parte.'])}</p>`;
      for (let i = 0; i < 60 && yo === vivo; i++) {
        await espera(1000);
        const x = await pedir('Lectura');
        if (x && !x.leyendo) return recoge(x);
      }
      return false;
    };
    // ¿Se quedó leyendo al salir?
    const antes = await pedir('Lectura');
    if (antes?.leyendo) return lee();
    if (antes?.respuesta) return recoge(antes);
    let pista = null, texto = '';
    while (yo === vivo) {
      pintaReto(E, { pista });
      const n = await new Promise(sale => {
        const cuenta = t => { const k = t.split(/\s+/).filter(x => /\p{L}/u.test(x)).length, c = papel.querySelector('.bo2-cuenta'); if (c) { c.textContent = k >= r.min ? 'El bigote está satisfecho' : `Faltan ${r.min - k} ${r.min - k === 1 ? 'palabra' : 'palabras'}`; c.classList.toggle('si', k >= r.min); } };
        let ocupado = false;
        montaTeclado({ frase: true, max: 600, cambia: cuenta, listo: async t => { if (ocupado) return; ocupado = true; const x = await pedir('Libre', { escena: E.id, texto: t }); ocupado = false; if (x) { texto = t; sale(x); } } });
        if (texto) { T.l = [...texto]; T.c = T.l.length; T.may = false; pintaTexto(); }
      });
      if (n.corto) { SON.otra(); pista = n.corto === 1 ? 'Al bigote le sabe a poco. Una palabra más.' : `Al bigote le sabe a poco. ${n.corto} palabras más.`; continue; }
      if (n.juego) { J = n.juego; return yo === vivo; }
      return lee();
    }
    return false;
  }

  // ---------- Decisiones, piezas y fin ----------
  function decide(E) {
    return new Promise(listo => {
      $('bo2-juego').dataset.modo = 'decide';
      papel.className = 'bo2-papel narra'; papel.innerHTML = '<p class="bo2-txt">¿Qué haces?</p>';
      abajo.innerHTML = `<div class="bo2-decide">${E.decision.map(o => `<button type="button" data-op="${esc(o.id)}">${A.objeto(o.ico)}<b>${esc(o.t)}</b></button>`).join('')}</div>`;
      abajo.querySelectorAll('[data-op]').forEach(b => b.onclick = e => { e.stopPropagation(); SON.bien(); abajo.querySelectorAll('button').forEach(x => x.disabled = true); b.classList.add('si'); setTimeout(() => listo(b.dataset.op), 380); });
    });
  }
  const motor = (cont, alPoner) => window.PuzzleMotor.crear({
    cont, src: D.retrato, cols: J.puzzle.cols, filas: J.puzzle.filas, semilla: J.puzzle.semilla, puestas: J.puzzle.puestas, bandeja: J.puzzle.mias,
    alPoner: async i => { const j = await pedir('Pieza', { id: i }); if (!j?.ok) return false; J.puzzle.puestas = [...J.puzzle.puestas, i]; J.puzzle.mias = J.puzzle.mias.filter(x => x !== i); setTimeout(alPoner, 350); return true; },
  });
  function piezas() {
    return new Promise(listo => {
      const c = document.createElement('div'); c.className = 'bo2-capa pz';
      c.innerHTML = `<h2>Tu retrato</h2><p>Arrastra cada pieza a su sitio.</p><div class="bo2-pz"></div><button type="button" class="bo2-btn claro">Luego</button>`;
      $('bo2').appendChild(c);
      const b = c.querySelector('button');
      const m = motor(c.querySelector('.bo2-pz'), () => { if (J.puzzle.mias.length) return; SON.fin(); b.textContent = 'Seguir'; b.classList.remove('claro'); c.querySelector('p').textContent = J.puzzle.puestas.length === J.puzzle.cols * J.puzzle.filas ? '¡Retrato completo! Eres tú. Con cara y todo.' : `Ya llevas ${J.puzzle.puestas.length} de ${J.puzzle.cols * J.puzzle.filas}.`; });
      b.onclick = () => { m.destruir(); c.remove(); listo(); };
    });
  }

  // ---------- La historia ----------
  async function historia() {
    const yo = ++vivo;
    $('bo2-portada').hidden = true; $('bo2-juego').hidden = false;
    while (yo === vivo && J.escena) {
      const E = J.escena;
      $('bo2-tit').textContent = E.cap;
      await pintaEscena(E);
      const medias = E.reto && (E.hecho || E.empezada);
      if (medias) E.antes.forEach(l => l.ev && svg()?.classList.add('ev-' + l.ev)); else if (!await contar(E.antes)) return;
      if (E.reto && !E.hecho) { if (!await reto()) return; }
      if (E.final) {
        SON.fin();
        if (J.puzzle.mias.length) await piezas();
        if (!await contar(E.despues)) return;
        if (J.dado) await window.dadoBriska?.(J.dado);
        const j = await pedir('Seguir', { escena: E.id }); if (!j) return portada();
        J = j.juego; return portada(true);
      }
      if (!await contar(J.escena.despues)) return;
      const op = E.decision ? await decide(E) : null;
      let j = null;
      while (!j && yo === vivo) { j = await pedir('Seguir', { escena: E.id, opcion: op }); if (!j) await espera(1500); }
      if (yo !== vivo) return;
      J = j.juego;
    }
    if (yo === vivo) portada();
  }

  // ---------- Portada ----------
  let mPortada = null;
  function portada(recien) {
    vivo++; T.activo = false; parar(); escenaPintada = null;
    $('bo2-juego').hidden = true; $('bo2-tit').textContent = 'El Borrón';
    const p = $('bo2-portada'), n = J.puzzle.puestas.length, tot = J.puzzle.cols * J.puzzle.filas, c = J.caps[0], sigue = !!J.escena;
    p.hidden = false;
    p.innerHTML = `<div class="bo2-cartel"><div class="bo2-dibujo">${A.escena('museo', ['borron', 'briska'], { caras: D.caras })}</div><h1>El Borrón</h1></div>
      <div class="bo2-cuerpo"><p class="bo2-lema">${recien ? 'Continuará. Él dice que no, pero continuará.' : sigue ? 'Lo dejaste a medias. La tinta sigue fresca.' : c.veces ? 'La historia cambia si tú cambias.' : 'Se ha comido tu cara. Y dice que estaba riquísima.'}</p>
      <button type="button" class="bo2-btn" id="bo2-ir">${sigue ? 'Seguir' : c.veces ? `Otra vez «${esc(c.titulo)}»` : 'Entrar en el cuento'}</button>
      ${sigue ? '<button type="button" class="bo2-btn claro" id="bo2-cero">Desde el principio</button>' : ''}
      ${D.mayor ? `<div class="bo2-nivel"><span>Probar como:</span>${[['', `yo (${D.salida})`], ['A', 'A · 10 años'], ['B', 'B · 11-12'], ['C', 'C · 13 o más']].map(([v, t], i) => `<button type="button" data-n="${v}" class="${i ? '' : 'si'}">${t}</button>`).join('')}</div>` : ''}
      <div class="bo2-retrato pz"><h2>Tu retrato <small>${n} de ${tot} piezas</small></h2><div class="bo2-pz ${J.puzzle.mias.length ? '' : 'sin-bandeja'}"></div></div></div>`;
    parar = A.mancha(p);
    mPortada?.destruir(); mPortada = motor(p.querySelector('.bo2-pz'), () => { p.querySelector('h2 small').textContent = `${J.puzzle.puestas.length} de ${tot} piezas`; if (!J.puzzle.mias.length) SON.fin(); });
    let nivel = '';
    p.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { nivel = b.dataset.n; p.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('si', x === b)); if (sigue) aviso('Vale para «Desde el principio».'); });
    const ir = async cero => {
      audio(); buscaVoz();
      if (cero || !J.escena) { const j = await pedir('Empezar', { cap: c.id, nivel }); if (!j) return; J = j.juego; }
      mPortada?.destruir(); mPortada = null; p.innerHTML = ''; historia();
    };
    $('bo2-ir').onclick = () => ir(false);
    $('bo2-cero')?.addEventListener('click', () => { if (confirm('¿Empezar la historia desde el principio?')) ir(true); });
  }
  addEventListener('pagehide', () => window.speechSynthesis?.cancel());
  portada();
})();
