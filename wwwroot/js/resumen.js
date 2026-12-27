// «Nuestro 2026» (/Juegos/Resumen): historias a toque. Avanzan solas (entre 60 y 115 s en total), se paran al mantener el dedo y llevan música
// propia de cajita, hecha aquí con WebAudio, y una campanada por uva. Con «reducir movimiento», sin animación y a tu paso.
(() => {
  const raiz = document.getElementById('rs'); if (!raiz) return;
  const $ = id => document.getElementById(id), P = [...raiz.querySelectorAll('.rs-p')], U = [...$('rs-racimo').children], n = +raiz.dataset.uvas, fin = P.length - 1;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Lo que dura cada una, según lo que hay que leer; luego se ajusta al total
  const PESO = { cifra: 7.5, barras: 8, lista: 9, casa: 9, briskas: 9, adviento: 7.5, cuadros: 8, caras: 8, podio: 12 };
  const pesos = P.map(p => PESO[p.dataset.tipo] || 0), suma = pesos.reduce((a, b) => a + b, 0), ajuste = Math.min(1.35, Math.max(60, Math.min(112, suma)) / suma);
  const dura = pesos.map(s => s * ajuste * 1000);
  let en = 0, t = 0, antes = 0, pausa = false, dedo = false, cuenta = null, pedido = 0;
  raiz.dataset.en = '0';

  // ---------- Música ----------
  const S = { ctx: null, sale: null, si: false, sig: 0, paso: 0, reloj: 0 };
  try { S.recuerdo = localStorage.getItem('resumen-musica'); } catch { }
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function nota(m, cuando, largo, vol, tipo = 'sine', armonico = 0) {
    const g = S.ctx.createGain(); g.gain.setValueAtTime(0, cuando); g.gain.linearRampToValueAtTime(vol, cuando + .012); g.gain.exponentialRampToValueAtTime(.0004, cuando + largo); g.connect(S.sale);
    for (const [k, v] of armonico ? [[1, 1], [armonico, .22]] : [[1, 1]]) { const o = S.ctx.createOscillator(), a = S.ctx.createGain(); o.type = tipo; o.frequency.value = hz(m) * k; a.gain.value = v; o.connect(a).connect(g); o.start(cuando); o.stop(cuando + largo + .05); }
  }
  // Vals de cajita de música, en sol: ocho compases de acompañamiento y una melodía que se repite cambiada
  const ACORDES = [[43, 59, 62], [48, 60, 64], [45, 60, 64], [50, 57, 62], [40, 59, 64], [48, 60, 67], [45, 60, 66], [50, 60, 66]];
  const MELODIA = [79, 0, 83, 84, 0, 83, 81, 0, 76, 78, 0, 81, 83, 0, 79, 76, 0, 79, 81, 79, 76, 78, 0, 0, 83, 0, 86, 88, 0, 86, 84, 0, 81, 86, 0, 84, 83, 0, 79, 84, 0, 83, 81, 0, 78, 79, 0, 0];
  function sigue() {
    if (!S.si) return; const negra = .44;
    while (S.sig < S.ctx.currentTime + .5) {
      const i = S.paso % 48, c = ACORDES[Math.floor(i / 3) % 8], tercio = i % 3;
      if (!tercio) nota(c[0], S.sig, 1.5, .11, 'triangle'); else for (const x of c.slice(1)) nota(x, S.sig, .7, .03, 'triangle');
      if (MELODIA[i]) nota(MELODIA[i], S.sig + Math.random() * .008, 1.5, .062, 'sine', 4);
      S.sig += negra; S.paso++;
    }
  }
  function musica(si) {
    if (si && !S.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; S.ctx = new C(); S.sale = S.ctx.createGain(); S.sale.connect(S.ctx.destination); }
    S.si = si; $('rs-musica').setAttribute('aria-pressed', si); $('rs-musica').setAttribute('aria-label', si ? 'Quitar la música' : 'Poner música'); try { localStorage.setItem('resumen-musica', si ? '1' : '0'); } catch { }
    clearInterval(S.reloj); if (!S.ctx) return;
    S.sale.gain.cancelScheduledValues(S.ctx.currentTime); S.sale.gain.setTargetAtTime(si ? .8 : 0, S.ctx.currentTime, .12);
    if (si) { S.ctx.resume(); S.sig = S.ctx.currentTime + .1; S.reloj = setInterval(sigue, 120); sigue(); }
  }
  const campanada = () => { if (S.si) { const c = S.ctx.currentTime; nota(67, c, 2.2, .09, 'sine', 2.76); nota(55, c, 2.6, .07, 'sine', 5.4); } };

  // ---------- Fiesta: confeti y fuegos ----------
  const cv = $('rs-fiesta'), g = cv.getContext('2d'); let trozos = [];
  const COLOR = ['#8bbf3a', '#ffcf3f', '#ff7a59', '#4b9bff', '#c065e0', '#2fc193'];
  function confeti(cuantos) { if (quieto) return; for (let i = 0; i < cuantos; i++) trozos.push({ x: Math.random(), y: -.05 - Math.random() * .5, vx: (Math.random() - .5) * .0006, vy: .0022 + Math.random() * .002, r: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * .2, c: COLOR[i % 6] }); }
  function cohete() { if (quieto) return; const x = .15 + Math.random() * .7, y = .1 + Math.random() * .26, c = COLOR[Math.floor(Math.random() * 6)]; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, v = .003 + Math.random() * .0022; trozos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, r: 3, c, vida: 60 + Math.random() * 25, g: .00005 }); } }
  let sucio = false;
  function fiesta(k) {
    if (!trozos.length) { if (sucio) { g.clearRect(0, 0, cv.width, cv.height); sucio = false; } return; }
    const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); sucio = true;
    for (const p of trozos) { p.x += p.vx * k; p.y += p.vy * k; if (p.vida !== undefined) { p.vida -= k; p.vy += p.g * k; g.globalAlpha = Math.max(0, Math.min(1, p.vida / 30)); g.fillStyle = p.c; g.beginPath(); g.arc(p.x * w, p.y * h, p.r, 0, 7); g.fill(); }
      else { p.a += p.va * k; g.globalAlpha = 1; g.fillStyle = p.c; g.save(); g.translate(p.x * w, p.y * h); g.rotate(p.a); g.fillRect(-p.r, -p.r / 2.4, p.r * 2, p.r / 1.2); g.restore(); } }
    g.globalAlpha = 1; trozos = trozos.filter(p => p.vida !== undefined ? p.vida > 0 : p.y < 1.05);
  }

  // ---------- Pasar de una a otra ----------
  const escalonar = p => p.querySelectorAll('.rs-lista li, .rs-barras li, .rs-podio li, .rs-briskas li, .rs-cuadros img, .rs-caras li').forEach((x, i) => { const s = `${(.65 + i * (p.dataset.tipo === 'podio' ? .32 : .2)).toFixed(2)}s`; x.style.animationDelay = s; const u = x.querySelector('u'); if (u) u.style.animationDelay = s; });
  P.forEach(escalonar);
  function contar(p) {
    cuenta = null; const x = p.querySelector('[data-cuenta]'); if (!x) return; const a = +x.dataset.cuenta;
    if (quieto || a < 2) { x.textContent = a.toLocaleString('es-ES', { useGrouping: 'always' }); return; } x.textContent = '0'; cuenta = { x, a, t: -350 };
  }
  function ir(i, atras) {
    if (i < 0 || i > fin || i === en) return;
    const viejo = P[en], nuevo = P[i]; P.forEach(p => p.classList.remove('antes', 'entra', 'dentro')); viejo.classList.remove('activa'); viejo.classList.add('antes'); viejo.inert = true;
    nuevo.inert = false; nuevo.style.setProperty('--x', i && i <= n ? `${((i - .5) / n * 100).toFixed(1)}%` : '50%'); void nuevo.offsetWidth; nuevo.classList.add('activa', 'dentro'); if (!atras) nuevo.classList.add('entra');
    en = i; t = 0; raiz.dataset.en = i; raiz.classList.toggle('fin', i === fin);
    U.forEach((u, k) => { u.classList.toggle('hecha', k < i - 1 || i === fin); u.style.removeProperty('--v'); u.firstElementChild.style.removeProperty('--v'); });
    contar(nuevo); if (i && !atras) campanada();
    trozos = []; if (nuevo.dataset.tipo === 'podio') setTimeout(() => en === i && confeti(90), 2600); if (i === fin) { cohete(); confeti(50); }
  }
  const sigueSola = () => en > 0 && en < fin && !pausa && !dedo && !quieto && !document.hidden;
  let hastaCohete = 60;
  function cuadro(ahora) {
    pedido = requestAnimationFrame(cuadro); const dt = Math.min(100, ahora - (antes || ahora)); antes = ahora; fiesta(dt / 16.7);
    if (en === fin && !document.hidden && (hastaCohete -= dt / 16.7) < 0) { cohete(); hastaCohete = 55 + Math.random() * 60; }
    if (cuenta && !(dedo || pausa)) { cuenta.t += dt; const k = Math.max(0, Math.min(1, cuenta.t / 1300)); cuenta.x.textContent = Math.round(cuenta.a * (1 - (1 - k) ** 3)).toLocaleString('es-ES', { useGrouping: 'always' }); if (k === 1) cuenta = null; }
    if (!sigueSola()) return;
    t += dt; U[en - 1].firstElementChild.style.setProperty('--v', Math.min(1, t / dura[en]).toFixed(4)); if (t >= dura[en]) ir(en + 1);
  }
  function parar(si) { pausa = si; $('rs-pausa').setAttribute('aria-pressed', si); $('rs-pausa').setAttribute('aria-label', si ? 'Seguir' : 'Pausa'); congela(); }
  const congela = () => raiz.getAnimations?.({ subtree: true }).forEach(a => { if (pausa || dedo) { if (a.playState === 'running') a.pause(); } else if (a.playState === 'paused') a.play(); });

  raiz.querySelectorAll('[data-empezar]').forEach(b => b.addEventListener('click', () => { musica(b.dataset.empezar === '1'); ir(1); }));
  $('rs-musica').addEventListener('click', () => musica(!S.si)); $('rs-pausa').addEventListener('click', () => parar(!pausa)); $('rs-otra').addEventListener('click', () => { parar(false); ir(1); });
  // Toque: pasa. Dedo puesto: se para mientras dura
  let desde = 0;
  for (const [id, paso] of [['rs-ant', -1], ['rs-sig', 1]]) {
    const b = $(id); b.addEventListener('pointerdown', () => { desde = performance.now(); dedo = true; congela(); });
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { const largo = e.detail && performance.now() - desde > 350; if (largo) return; if (pausa) parar(false); ir(paso < 0 ? Math.max(1, en - 1) : en + 1, paso < 0); });
  }
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => { if (dedo) { dedo = false; congela(); } });
  addEventListener('keydown', e => { if (!en) return; if (e.key === 'ArrowRight') ir(en + 1); else if (e.key === 'ArrowLeft') ir(Math.max(1, en - 1), true); else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); parar(!pausa); } });
  document.addEventListener('visibilitychange', () => { antes = 0; if (!S.ctx) return; if (document.hidden) S.ctx.suspend(); else if (S.si) { S.ctx.resume(); S.sig = S.ctx.currentTime + .1; } });
  if (location.hash === '#prueba') window.resumenPrueba = { ir, dura, parar, get en() { return en; } };
  pedido = requestAnimationFrame(cuadro);
})();
