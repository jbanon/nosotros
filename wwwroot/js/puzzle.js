// Puzzles (ver Pages/Juegos/Puzzle.cshtml.cs). Un motor de piezas con pestañas de verdad (dibujadas en canvas),
// para el puzzle de la casa (compartido, piezas ganadas jugando) y para los rápidos (16/36/64 contra el reloj).
// Las piezas se arrastran al tablero o se tocan y luego se toca su sitio. Solo encajan en su sitio.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('pz-datos').textContent);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const post = (h, body) => fetch(`/Juegos/Puzzle?handler=${h}`, { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(body) })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  const nombre = u => D.nombres[u] || '¿?';

  // ---------- Sonido (respeta el silencio general) ----------
  let ac;
  const mudo = () => { try { return localStorage.getItem('gl-mudo') === '1'; } catch { return false; } };
  function nota(f, d, tipo = 'triangle', vol = .14) {
    if (mudo()) return;
    try {
      ac ??= new AudioContext();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
    } catch { }
  }
  const sEncaja = () => { nota(660, .07); setTimeout(() => nota(990, .1), 55); navigator.vibrate?.(12); };
  const sFalla = () => { nota(150, .14, 'sawtooth', .06); navigator.vibrate?.([10, 40, 10]); };
  const sFin = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => nota(f, .25), i * 130));

  // ---------- Formas ----------
  function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Pestaña simétrica: u a lo largo del borde (0-1), v hacia fuera (en unidades del lado corto de la pieza)
  const TAB = [[.38, 0], [.42, .02, .44, .06, .40, .12], [.34, .22, .42, .27, .50, .27], [.58, .27, .66, .22, .60, .12], [.56, .06, .58, .02, .62, 0]];
  function borde(x, x0, y0, x1, y1, s, k) {
    if (!s) { x.lineTo(x1, y1); return; }
    const L = Math.hypot(x1 - x0, y1 - y0), ax = (x1 - x0) / L, ay = (y1 - y0) / L, nx = ay, ny = -ax;
    const P = (u, v) => [x0 + ax * u * L + nx * v * k * s, y0 + ay * u * L + ny * v * k * s];
    x.lineTo(...P(TAB[0][0], TAB[0][1]));
    for (let i = 1; i < TAB.length; i++) { const t = TAB[i]; x.bezierCurveTo(...P(t[0], t[1]), ...P(t[2], t[3]), ...P(t[4], t[5])); }
    x.lineTo(x1, y1);
  }
  function camino(x, px, py, w, h, l, k) {   // l = [arriba, derecha, abajo, izquierda]: 1 pestaña fuera, -1 hueco, 0 liso
    x.beginPath(); x.moveTo(px, py);
    borde(x, px, py, px + w, py, l[0], k); borde(x, px + w, py, px + w, py + h, l[1], k);
    borde(x, px + w, py + h, px, py + h, l[2], k); borde(x, px, py + h, px, py, l[3], k);
    x.closePath();
  }

  // ---------- Motor ----------
  function crear(op) {
    const { cont, cols, filas } = op, T = cols * filas;
    const r = rng(op.semilla | 0), H = [], V = [];
    for (let f = 0; f < filas; f++) { H.push([]); V.push([]); for (let c = 0; c < cols; c++) { H[f].push(r() < .5 ? 1 : -1); V[f].push(r() < .5 ? 1 : -1); } }
    const fc = i => [Math.floor(i / cols), i % cols];
    const lados = i => { const [f, c] = fc(i); return [f ? -H[f][c] : 0, c < cols - 1 ? V[f][c + 1] : 0, f < filas - 1 ? H[f + 1][c] : 0, c ? -V[f][c] : 0]; };
    const esBorde = i => { const [f, c] = fc(i); return !f || !c || f === filas - 1 || c === cols - 1; };
    cont.innerHTML = `<div class="pz-marco"><div class="pz-tablero"><canvas class="pz-rejilla"></canvas><img class="pz-guia" alt="" /></div></div><div class="pz-bandeja"></div>`;
    const marco = cont.querySelector('.pz-marco'), tab = cont.querySelector('.pz-tablero'), bandeja = cont.querySelector('.pz-bandeja'), rej = cont.querySelector('.pz-rejilla');
    cont.querySelector('.pz-guia').src = op.src;
    const img = new Image(); img.src = op.src;
    const puestas = new Set(op.puestas || []);
    let mano = [...(op.bandeja || [])], zoom = 1, soloBordes = false, sel = null, arr = null, ocupado = false, listo = false;
    let w, h, k, p, BW, BH;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    function medidas() {
      const ancho = Math.max(240, marco.clientWidth - 20 || 320), ratio = img.naturalWidth / img.naturalHeight;
      // en pantalla ancha y apaisada la bandeja va al lado (ver puzzle.css) y el tablero puede ocupar casi todo el alto
      const lado = matchMedia('(min-width: 980px) and (orientation: landscape)').matches;
      BW = Math.min(ancho, window.innerHeight * (lado ? .8 : .52) * ratio, lado ? 1100 : 860) * zoom; BH = BW / ratio;
      w = BW / cols; h = BH / filas; k = Math.min(w, h); p = Math.ceil(k * .3);
    }
    function lienzo(i) {
      const [f, c] = fc(i), l = lados(i), cw = w + 2 * p, ch = h + 2 * p, cv = document.createElement('canvas');
      cv.width = Math.ceil(cw * dpr); cv.height = Math.ceil(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      const x = cv.getContext('2d'); x.scale(dpr, dpr);
      x.save(); camino(x, p, p, w, h, l, k); x.clip(); x.drawImage(img, p - c * w, p - f * h, BW, BH); x.restore();
      x.lineJoin = 'round';
      x.save(); x.translate(.7, .7); camino(x, p, p, w, h, l, k); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.2; x.stroke(); x.restore();
      x.save(); x.translate(-.5, -.5); camino(x, p, p, w, h, l, k); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = .8; x.stroke(); x.restore();
      cv.className = 'pz-pieza'; cv.dataset.i = i;
      return cv;
    }
    function aTablero(i, recien) {
      const [f, c] = fc(i), cv = lienzo(i);
      cv.classList.add('puesta'); if (recien) cv.classList.add('recien');
      cv.style.left = (c * w - p) + 'px'; cv.style.top = (f * h - p) + 'px';
      tab.appendChild(cv);
    }
    function pintaBandeja() {
      bandeja.innerHTML = '';
      for (const i of mano) {
        const cv = lienzo(i);
        if (soloBordes && !esBorde(i)) cv.hidden = true;
        if (sel === i) cv.classList.add('sel');
        bandeja.appendChild(cv);
      }
      bandeja.classList.toggle('vacia', !mano.length);
    }
    function pintar() {
      if (!listo) return;
      medidas();
      tab.style.width = BW + 'px'; tab.style.height = BH + 'px';
      rej.width = Math.ceil(BW * dpr); rej.height = Math.ceil(BH * dpr);
      const x = rej.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, BW, BH);
      x.strokeStyle = getComputedStyle(cont).getPropertyValue('--pz-linea').trim() || 'rgba(0,0,0,.12)'; x.lineWidth = 1;
      x.beginPath();
      for (let c = 1; c < cols; c++) { x.moveTo(c * w, 0); x.lineTo(c * w, BH); }
      for (let f = 1; f < filas; f++) { x.moveTo(0, f * h); x.lineTo(BW, f * h); }
      x.stroke();
      tab.querySelectorAll('.pz-pieza').forEach(e => e.remove());
      for (const i of puestas) aTablero(i, false);
      pintaBandeja();
    }
    img.onload = () => { listo = true; pintar(); op.alCargar?.(); };
    let rt; const alCambiar = () => { clearTimeout(rt); rt = setTimeout(pintar, 200); };
    addEventListener('resize', alCambiar);

    async function colocar(i) {
      if (ocupado) return false;
      ocupado = true;
      let ok = false;
      try { ok = await (op.alPoner ? op.alPoner(i) : true); } finally { ocupado = false; }
      if (!ok) { sFalla(); return false; }
      mano = mano.filter(x => x !== i); puestas.add(i); sel = null;
      bandeja.querySelector(`.pz-pieza[data-i="${i}"]`)?.remove();
      bandeja.classList.toggle('vacia', !mano.length);
      aTablero(i, true); sEncaja();
      if (puestas.size === T) op.alAcabar?.();
      return true;
    }
    const sacudir = i => { const cv = bandeja.querySelector(`.pz-pieza[data-i="${i}"]`); if (!cv) return; cv.classList.remove('mal'); void cv.offsetWidth; cv.classList.add('mal'); };
    function marcaMal(f, c) {
      const m = document.createElement('i'); m.className = 'pz-malsitio';
      Object.assign(m.style, { left: c * w + 'px', top: f * h + 'px', width: w + 'px', height: h + 'px' });
      tab.appendChild(m); setTimeout(() => m.remove(), 450);
    }

    // Arrastrar desde la bandeja (o tocar para elegir)
    bandeja.addEventListener('pointerdown', e => {
      const cv = e.target.closest('.pz-pieza'); if (!cv || arr || ocupado) return;
      e.preventDefault();
      const rc = cv.getBoundingClientRect();
      arr = { cv, i: +cv.dataset.i, x0: e.clientX, y0: e.clientY, dx: e.clientX - rc.left, dy: e.clientY - rc.top, mov: false, id: e.pointerId };
      try { cv.setPointerCapture(e.pointerId); } catch { }
    });
    bandeja.addEventListener('pointermove', e => {
      if (!arr || e.pointerId !== arr.id) return;
      if (!arr.mov) {
        if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 6) return;
        arr.mov = true;
        arr.ph = document.createElement('span'); arr.ph.className = 'pz-hueco';
        arr.ph.style.width = arr.cv.style.width; arr.ph.style.height = arr.cv.style.height;
        arr.cv.before(arr.ph); arr.cv.classList.add('vuela');
      }
      arr.cv.style.left = (e.clientX - arr.dx) + 'px'; arr.cv.style.top = (e.clientY - arr.dy) + 'px';
    });
    const devolver = a => { a.cv.classList.remove('vuela'); a.cv.style.left = a.cv.style.top = ''; a.ph?.remove(); };
    bandeja.addEventListener('pointerup', async e => {
      if (!arr || e.pointerId !== arr.id) return;
      const a = arr; arr = null;
      if (!a.mov) {
        sel = sel === a.i ? null : a.i;
        bandeja.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
        if (sel !== null) a.cv.classList.add('sel');
        return;
      }
      const tr = tab.getBoundingClientRect(), [f, c] = fc(a.i);
      const px = e.clientX - a.dx + p - tr.left, py = e.clientY - a.dy + p - tr.top;
      const tol = Math.max(14, k * .42);
      const cerca = Math.abs(px - c * w) < tol && Math.abs(py - f * h) < tol;
      const dentro = e.clientX >= tr.left && e.clientX <= tr.right && e.clientY >= tr.top && e.clientY <= tr.bottom;
      if (cerca && await colocar(a.i)) { a.ph?.remove(); return; }
      devolver(a);
      if (dentro && !cerca) { sFalla(); sacudir(a.i); }
    });
    bandeja.addEventListener('pointercancel', e => { if (arr && e.pointerId === arr.id) { devolver(arr); arr = null; } });
    // Tocar el sitio con una pieza elegida
    tab.addEventListener('click', async e => {
      const tr = tab.getBoundingClientRect(), c = Math.floor((e.clientX - tr.left) / w), f = Math.floor((e.clientY - tr.top) / h);
      if (c < 0 || f < 0 || c >= cols || f >= filas) return;
      const aqui = f * cols + c;
      if (sel === null) { if (puestas.has(aqui)) op.alTocar?.(aqui); return; }
      if (puestas.has(aqui)) return;
      const i = sel;
      if (aqui === i) await colocar(i);
      else { sFalla(); sacudir(i); marcaMal(f, c); }
    });

    return {
      pintar,
      get zoom() { return zoom; },
      fijaZoom(z) { zoom = z; pintar(); },
      guia(v) { tab.classList.toggle('con-guia', v); },
      bordes(v) { soloBordes = v; pintaBandeja(); },
      /** Refresco desde el servidor (puzzle de la casa): piezas que han puesto otros y mi bandeja. */
      actualizar(nuevas, nuevaMano) {
        if (arr || ocupado || !listo) return;
        for (const i of nuevas) if (!puestas.has(i)) { puestas.add(i); aTablero(i, true); }
        if (nuevaMano.join() !== mano.join()) { mano = [...nuevaMano]; if (!mano.includes(sel)) sel = null; pintaBandeja(); }
      },
      destruir() { removeEventListener('resize', alCambiar); cont.innerHTML = ''; },
    };
  }

  // ---------- Avisos ----------
  function aviso(html) {
    const a = document.createElement('div'); a.className = 'pz-aviso';
    a.innerHTML = `<div>${html}<button type="button" class="btn primario ancho" style="margin-top:12px">¡Vale!</button></div>`;
    a.querySelector('button').onclick = () => a.remove();
    document.body.appendChild(a);
  }
  let tt;
  function toast(t) {
    let e = document.querySelector('.pz-toast');
    if (!e) { e = document.createElement('div'); e.className = 'pz-toast'; document.body.appendChild(e); }
    e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 2200);
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ---------- Pestañas ----------
  let pest = location.hash === '#rapido' ? 'rapido' : 'casa';
  function verPestana(p) {
    pest = p;
    document.querySelectorAll('[data-pest]').forEach(b => b.classList.toggle('activa', b.dataset.pest === p));
    $('pz-casa').hidden = p !== 'casa'; $('pz-rapido').hidden = p !== 'rapido';
    history.replaceState(null, '', p === 'rapido' ? '#rapido' : location.pathname);
    if (p === 'casa') casa?.pintar(); else R?.pintar();
  }
  document.querySelectorAll('[data-pest]').forEach(b => b.addEventListener('click', () => verPestana(b.dataset.pest)));
  document.querySelectorAll('[data-guia]').forEach(b => b.addEventListener('click', () => {
    const on = !b.classList.contains('activo'); b.classList.toggle('activo', on);
    (b.closest('#pz-casa') ? casa : R)?.guia(on);
  }));

  // ---------- El puzzle de la casa ----------
  let C = D.casa, casa = null;
  const puestasDe = () => Object.keys(C.puestas).map(Number);
  function textoCasa() {
    const n = Object.keys(C.puestas).length, T = C.cols * C.filas;
    $('pz-barra').style.width = (100 * n / T) + '%';
    $('pz-cuenta').textContent = `${n} de ${T} piezas puestas`;
    $('pz-mias').innerHTML = C.fin ? '' : C.mias.length ? `🧩 Tienes <b>${C.mias.length}</b> ${C.mias.length === 1 ? 'pieza' : 'piezas'} por poner`
      : C.repartidas >= T ? 'Ya están repartidas todas: ¡a ver quién pone la última!'
      : C.hoy >= C.max ? `Hoy ya has ganado tus ${C.max} piezas. Mañana, más 🐾` : 'Termina una partida de cualquier juego y te llega una pieza 🎮';
    const cuenta = {};
    Object.values(C.puestas).forEach(u => cuenta[u] = (cuenta[u] || 0) + 1);
    const lista = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([u, c]) => `${esc(nombre(+u))} <b>${c}</b>`).join(' · ');
    $('pz-quien').innerHTML = lista ? `Han puesto piezas: ${lista}` : 'Aún no ha puesto nadie ninguna pieza. ¿Empiezas tú?';
    if (C.fin) $('pz-casa-txt').innerHTML = `¡Terminado! 🎉 Ganaron la <b>Briska Socorrista</b>: ${C.premiados.map(u => esc(nombre(u))).join(', ')}.`;
    document.querySelector('#pz-casa [data-zoom]').hidden = !!C.fin;
  }
  function celebrar() {
    sFin();
    aviso(`<img src="/img/briska/premios/socorrista.webp" alt="" /><h2>¡Puzzle de la casa terminado!</h2><p>Todos los que habéis puesto alguna pieza ganáis la <b>Briska Socorrista</b>. Ya está en vuestro Salón de la BriskaFama 🏛️</p>`);
  }
  casa = crear({
    cont: $('pz-casa-juego'), src: C.img, cols: C.cols, filas: C.filas, semilla: C.semilla, puestas: puestasDe(), bandeja: C.mias,
    alTocar: i => toast(`Esta pieza la puso ${nombre(C.puestas[i])}`),
    alPoner: async i => {
      const j = await post('Colocar', { id: i });
      if (!j) { toast('No se ha podido guardar: ¿hay cobertura?'); return false; }
      C = j.casa; textoCasa();
      if (j.terminado) celebrar();
      return j.ok;
    },
  });
  textoCasa();
  document.querySelector('#pz-casa [data-zoom]').addEventListener('click', e => {
    const z = casa.zoom === 1 ? 2 : 1; casa.fijaZoom(z);
    e.currentTarget.textContent = z === 1 ? '🔍 Acercar' : '🔍 Alejar';
  });
  setInterval(async () => {
    if (document.hidden || pest !== 'casa' || C.fin) return;
    const j = await fetch('/Juegos/Puzzle?handler=Casa').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!j) return;
    const antes = C.fin; C = j; casa.actualizar(puestasDe(), C.mias); textoCasa();
    if (!antes && C.fin && C.premiados.includes(D.yo)) celebrar();
  }, 20000);

  // ---------- Rápidos ----------
  let elegida = D.imagenes[0].id, n = 36, R = null, t0 = 0, reloj = 0, acabado = false;
  $('pz-imgs').innerHTML = D.imagenes.map(i => `<button type="button" data-img="${i.id}"><img src="${i.src}" alt="" loading="lazy" /><small>${esc(i.nombre)}</small></button>`).join('');
  const pintaEleccion = () => {
    document.querySelectorAll('[data-img]').forEach(b => b.classList.toggle('activa', b.dataset.img === elegida));
    document.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('activa', +b.dataset.n === n));
    document.querySelectorAll('[data-mejor]').forEach(e => { const m = D.mejores[e.dataset.mejor]; e.textContent = m ? `récord ${mmss(m)}` : ''; });
  };
  document.querySelectorAll('[data-img]').forEach(b => b.addEventListener('click', () => { elegida = b.dataset.img; pintaEleccion(); }));
  document.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; pintaEleccion(); }));
  pintaEleccion();

  function empezar() {
    const im = D.imagenes.find(i => i.id === elegida), lado = Math.round(Math.sqrt(n));
    const todas = [...Array(n).keys()];
    for (let i = todas.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [todas[i], todas[j]] = [todas[j], todas[i]]; }
    $('pz-elegir').hidden = true; $('pz-partida').hidden = false; acabado = false;
    document.querySelectorAll('#pz-partida .pz-btn.activo').forEach(b => b.classList.remove('activo'));
    R = crear({
      cont: $('pz-rapido-juego'), src: im.src, cols: lado, filas: lado, semilla: Math.floor(Math.random() * 1e9), bandeja: todas,
      alCargar: () => { t0 = performance.now(); },
      alAcabar: terminar,
    });
    $('pz-reloj').textContent = '0:00';
    clearInterval(reloj);
    reloj = setInterval(() => { if (t0 && !acabado) $('pz-reloj').textContent = mmss(Math.floor((performance.now() - t0) / 1000)); }, 500);
  }
  async function terminar() {
    acabado = true; clearInterval(reloj);
    const seg = Math.max(1, Math.round((performance.now() - t0) / 1000));
    $('pz-reloj').textContent = mmss(seg);
    sFin();
    const j = await post('Rapido', { n, seg });
    const antes = D.mejores[n];
    if (j?.mejor) D.mejores[n] = j.mejor;
    aviso(`<p class="pz-grande">🧩</p><h2>¡Hecho en ${mmss(seg)}!</h2>
      <p>${j?.record ? `🏆 <b>¡Récord tuyo!</b>${antes ? ` (antes: ${mmss(antes)})` : ''}` : antes ? `Tu récord sigue en ${mmss(antes)}.` : ''}</p>
      ${j?.socorrista ? `<img src="/img/briska/premios/socorrista.webp" alt="" /><p>¡Has ganado la <b>Briska Socorrista</b>! Ya está en tu Salón de la BriskaFama 🏛️</p>` : ''}`);
    if (j?.dado) setTimeout(() => window.dadoBriska?.(j.dado), 1800);
  }
  $('pz-empezar').addEventListener('click', empezar);
  $('pz-salir').addEventListener('click', () => {
    if (!acabado && !confirm('¿Dejas este puzzle a medias?')) return;
    clearInterval(reloj); R?.destruir(); R = null;
    $('pz-partida').hidden = true; $('pz-elegir').hidden = false; pintaEleccion();
  });
  document.querySelector('#pz-partida [data-bordes]').addEventListener('click', e => {
    const on = !e.currentTarget.classList.contains('activo'); e.currentTarget.classList.toggle('activo', on); R?.bordes(on);
  });

  verPestana(pest);
})();
