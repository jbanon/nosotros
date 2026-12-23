// Squishy Mullidito®: una muñeca blandita que se deforma de verdad. Los trazos del SVG se leen una vez y cada fotograma se recalculan sus
// puntos con unos muelles (el apretón, el tirón y el cuerpo entero). Los textos llegan en #sqm-datos: aquí no hay ninguno.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('sqm-datos').textContent), NS = 'http://www.w3.org/2000/svg';
  const cap = $('sqm'), svg = $('sqm-svg'), marcas = $('sqm-marcas'), ventana = $('sqm-ventana'), escena = $('sqm-escena');
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const azar = a => a[Math.floor(Math.random() * a.length)], tope = (v, a, b) => Math.max(a, Math.min(b, v));

  // Ajustes
  const AJ = {
    suelta: { k: 230, c: QUIETO ? 26 : 7 }, aprieta: { k: 520, c: 32 }, cuerpo: { k: 190, c: QUIETO ? 24 : 6.5 },   // muelles: k, fuerza; c, freno
    tiron: 76, chicle: 60, abrazo: 400, koala: 5000, combo: 15000, quieta: 15000, aburre: 7000, frase: 40, pista: 25,
  };
  const CENTRO = 195, SUELO = 548, RECETA = ['abrazo', 'beso', 'mordisco', 'chichita'];

  // ---------- Los trazos, como puntos ----------
  function curvas(d) {   // cualquier path sin arcos → lista de [letra, ...puntos] en absolutas, solo M, C y Z
    const t = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g); let i = 0, o = '', x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0, ant = ''; const sal = [];
    const num = () => parseFloat(t[i++]);
    const recta = (X, Y) => { sal.push(['C', x + (X - x) / 3, y + (Y - y) / 3, x + (X - x) * 2 / 3, y + (Y - y) * 2 / 3, X, Y]); x = X; y = Y; };
    const cuad = (a, b, X, Y) => { sal.push(['C', x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, X, Y]); cx = a; cy = b; x = X; y = Y; };
    while (i < t.length) {
      if (/[a-zA-Z]/.test(t[i])) o = t[i++];
      const r = o === o.toLowerCase(), O = o.toUpperCase(), bx = r ? x : 0, by = r ? y : 0;
      if (O === 'M') { x = bx + num(); y = by + num(); x0 = x; y0 = y; sal.push(['M', x, y]); o = r ? 'l' : 'L'; }
      else if (O === 'L') { const X = bx + num(), Y = by + num(); recta(X, Y); }
      else if (O === 'H') recta(bx + num(), y); else if (O === 'V') recta(x, by + num());
      else if (O === 'C') { const p = [bx + num(), by + num(), bx + num(), by + num(), bx + num(), by + num()]; sal.push(['C', ...p]); cx = p[2]; cy = p[3]; x = p[4]; y = p[5]; }
      else if (O === 'S') { const a = /[CS]/.test(ant) ? 2 * x - cx : x, b = /[CS]/.test(ant) ? 2 * y - cy : y, p = [bx + num(), by + num(), bx + num(), by + num()]; sal.push(['C', a, b, ...p]); cx = p[0]; cy = p[1]; x = p[2]; y = p[3]; }
      else if (O === 'Q') { const p = [bx + num(), by + num(), bx + num(), by + num()]; cuad(...p); }
      else if (O === 'T') { const a = /[QT]/.test(ant) ? 2 * x - cx : x, b = /[QT]/.test(ant) ? 2 * y - cy : y; const X = bx + num(), Y = by + num(); cuad(a, b, X, Y); }
      else if (O === 'Z') { sal.push(['Z']); x = x0; y = y0; }
      else throw new Error('trazo ' + o);
      ant = O;
    }
    return sal;
  }
  function leer(muneco) {
    const piezas = [];
    for (let el of [...muneco.querySelectorAll('path, ellipse, circle')]) {
      if (el.tagName !== 'path') {   // las elipses pasan a trazos para que también se aplasten
        const v = a => parseFloat(el.getAttribute(a)), X = v('cx'), Y = v('cy'), rx = v(el.tagName === 'circle' ? 'r' : 'rx'), ry = v(el.tagName === 'circle' ? 'r' : 'ry'), a = rx * .5523, b = ry * .5523, p = document.createElementNS(NS, 'path');
        for (const at of el.attributes) if (!/^(cx|cy|r|rx|ry)$/.test(at.name)) p.setAttribute(at.name, at.value);
        p.setAttribute('d', `M${X - rx} ${Y}C${X - rx} ${Y - b} ${X - a} ${Y - ry} ${X} ${Y - ry}C${X + a} ${Y - ry} ${X + rx} ${Y - b} ${X + rx} ${Y}C${X + rx} ${Y + b} ${X + a} ${Y + ry} ${X} ${Y + ry}C${X - a} ${Y + ry} ${X - rx} ${Y + b} ${X - rx} ${Y}Z`);
        el.replaceWith(p); el = p;
      }
      const t = (el.closest('.sqm-t')?.getAttribute('transform') || '').match(/translate\(([-\d.]+) ([-\d.]+)\)(?: scale\(([\d.]+)\))?/), tx = t ? +t[1] : 0, ty = t ? +t[2] : 0, s = t?.[3] ? +t[3] : 1;
      const letras = [], pts = [];
      for (const [l, ...n] of curvas(el.getAttribute('d'))) { letras.push([l, n.length]); for (let k = 0; k < n.length; k += 2) pts.push(n[k] * s + tx, n[k + 1] * s + ty); }
      piezas.push({ el, letras, pts, tx, ty, s, grupo: el.closest('.sqm-c, .sqm-j'), ve: true });
    }
    return piezas;
  }
  const MUNECOS = { raquel: { g: $('sqm-raquel'), calma: 'abierta' }, javi: { g: $('sqm-javi'), calma: 'normal' } };
  for (const m of Object.values(MUNECOS)) m.piezas = leer(m.g);
  let quien = 'raquel';
  const M = () => MUNECOS[quien], esJavi = () => quien === 'javi';

  // ---------- Muelles ----------
  const G = { sx: 1, vx: 0, tx: 1, in: 0, vin: 0 };   // el cuerpo entero: ancho (si se estrecha, crece) e inclinación
  let dedazos = [];   // cada apretón: dónde, cuánto (a) y hacia dónde tira (dx, dy)
  function dedazo(x, y, fuerza = 1) {
    const cy = y < 300 ? 195 : 420, ex = tope((CENTRO - x) / 105, -1, 1), ey = tope((cy - y) / 105, -1, 1);   // en el borde, el dedo empuja hacia dentro
    const d = { x, y, ux: ex * Math.abs(ex), uy: ey * Math.abs(ey), a: 0, va: 0, ta: fuerza, dx: 0, dy: 0, vx: 0, vy: 0, tx: 0, ty: 0, vivo: true };
    dedazos.push(d); if (dedazos.length > 8) dedazos.shift(); mover(); return d;
  }
  const soltar = d => { d.vivo = false; d.ta = d.tx = d.ty = 0; mover(); };
  function paso(h) {
    const c = AJ.cuerpo; G.vx += ((G.tx - G.sx) * c.k - G.vx * c.c) * h; G.sx += G.vx * h; G.vin += (-G.in * c.k * .7 - G.vin * c.c) * h; G.in += G.vin * h;
    for (const d of dedazos) {
      const m = d.vivo ? AJ.aprieta : AJ.suelta;
      d.va += ((d.ta - d.a) * m.k - d.va * m.c) * h; d.a += d.va * h; d.vx += ((d.tx - d.dx) * m.k - d.vx * m.c) * h; d.dx += d.vx * h; d.vy += ((d.ty - d.dy) * m.k - d.vy * m.c) * h; d.dy += d.vy * h;
    }
  }
  const quietud = () => Math.abs(G.vx) + Math.abs(G.tx - G.sx) < .004 && Math.abs(G.vin) + Math.abs(G.in) < .05
    && dedazos.every(d => Math.abs(d.va) + Math.abs(d.ta - d.a) < .02 && Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.tx - d.dx) + Math.abs(d.ty - d.dy) < .6);
  function pinta() {
    const sx = tope(G.sx, .6, 1.5), sy = 1 + (1 - sx) * .6;
    for (const p of M().piezas) {
      if (!p.ve) continue;
      const q = p.pts; let s = '', k = 0;
      for (const [l, n] of p.letras) {
        s += l;
        for (let j = 0; j < n; j += 2, k += 2) {
          const x0 = q[k], y0 = q[k + 1]; let x = x0, y = y0;
          for (const d of dedazos) {
            const rx = x0 - d.x, ry = y0 - d.y, r2 = rx * rx + ry * ry; if (r2 > 60000) continue;
            const g1 = Math.exp(-r2 / 2600), g2 = Math.exp(-r2 / 10400), gd = Math.exp(-r2 / 6700), f = d.a * (.3 * g2 - .42 * g1);
            x += rx * f + d.a * d.ux * 22 * g1 + d.dx * gd; y += ry * f + d.a * d.uy * 22 * g1 + d.dy * gd;
          }
          x = CENTRO + (x - CENTRO) * sx + G.in * (SUELO - y) / 500; y = SUELO + (y - SUELO) * sy;
          s += (j ? ' ' : '') + ((x - p.tx) / p.s).toFixed(1) + ' ' + ((y - p.ty) / p.s).toFixed(1);
        }
      }
      p.el.setAttribute('d', s);
    }
    $('sqm-sombra').setAttribute('rx', (140 * sx).toFixed(1));
  }
  let andando = false, antes = 0, resto = 0;
  function cuadro(t) {
    resto += Math.min(.05, (t - antes) / 1000); antes = t;
    while (resto > 1 / 120) { paso(1 / 120); resto -= 1 / 120; }
    dedazos = dedazos.filter(d => d.vivo || Math.abs(d.a) + Math.abs(d.va) * .1 > .01 || Math.abs(d.dx) + Math.abs(d.dy) > .4);
    const fin = quietud();
    if (fin) { G.sx = G.tx; G.vx = G.in = G.vin = 0; }
    pinta(); if (fin || !abierto) andando = false; else requestAnimationFrame(cuadro);
  }
  function mover() { if (!andando) { andando = true; antes = performance.now(); resto = 0; requestAnimationFrame(cuadro); } }

  // ---------- Caras ----------
  let caraHasta = 0;
  function cara(c, ms = 0) {
    const m = M(); caraHasta = ms ? Date.now() + ms : 0;
    if (m.g.dataset.cara === c) return;
    m.g.dataset.cara = c; ver(m); mover();
  }
  function ver(m) { const v = new Map(); for (const p of m.piezas) if (p.grupo) { if (!v.has(p.grupo)) v.set(p.grupo, getComputedStyle(p.grupo).display !== 'none'); p.ve = v.get(p.grupo); } }

  // ---------- Sonido (respeta el silencio general) ----------
  let ac, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('sqm-mudo').textContent = mudo ? '🔇' : '🔊'; $('sqm-mudo').setAttribute('aria-label', mudo ? 'Activar sonido' : 'Quitar sonido'); };
  const audio = () => { if (mudo) return null; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  function nota(f, d, o = {}) {   // o.a: a qué tono va; o.vib: temblor; o.q: por qué «boca» pasa
    const c = audio(); if (!c) return;
    const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + (o.en || 0);
    s.type = o.tipo || 'sine'; s.frequency.setValueAtTime(f, t); if (o.a) s.frequency.exponentialRampToValueAtTime(o.a, t + d);
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vel || 14; lg.gain.value = o.vib; l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.vol || .1, t + .012); g.gain.setValueAtTime(o.vol || .1, t + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    if (o.q) { const q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = o.q; q.Q.value = 2.2; s.connect(q).connect(g); } else s.connect(g);
    g.connect(c.destination); s.start(t); s.stop(t + d + .02);
  }
  function ruido(d, f, vol, en = 0) {
    const c = audio(); if (!c) return;
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.6; g.gain.value = vol; s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + en);
  }
  const SON = {
    nii: (alto = 1) => { const f = (560 + Math.random() * 120) * alto; nota(f, .09, { a: f * 1.5, tipo: 'triangle', vol: .09 }); nota(f * 1.5, .24 * alto, { a: f * 2.1, tipo: 'triangle', vol: .09, en: .08, vib: 26, vel: 19 }); },
    blop: () => nota(420, .13, { a: 170, vol: .13 }),
    boing: () => { nota(190, .5, { a: 330, tipo: 'triangle', vol: .13, vib: 60, vel: 17 }); },
    timbre: () => { nota(1320, .16, { vol: .08 }); nota(1050, .26, { vol: .08, en: .15 }); },
    muac: () => { const f = 500 + Math.random() * 160; nota(f * .6, .07, { a: f * 1.15, vol: .08 }); nota(f * 1.9, .05, { a: f * 1.1, vol: .07, en: .065 }); ruido(.045, 2600, .22, .065); },
    nam: () => [0, .13].forEach(t => { ruido(.09, 700, .4, t); nota(190, .1, { a: 110, vol: .16, tipo: 'triangle', en: t }); }),
    risa: () => [0, .13, .25, .36, .47].forEach((t, i) => nota(640 - i * 28, .1, { a: 820 - i * 34, vol: .06, tipo: 'triangle', en: t + .25 })),
    mmm: () => nota(230, .8, { a: 300, vol: .1, tipo: 'triangle' }),
    caja: () => { for (let i = 0; i < 7; i++) ruido(.06, 1500 + i * 260, .25, i * .1); },
    logro: () => [784, 988, 1175].forEach((f, i) => nota(f, .22, { vol: .06, en: i * .08 })),
    combo: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => nota(f, .35, { vol: .08, en: i * .1, tipo: 'triangle' })),
    // los de Javi
    bocina: () => { nota(311, .42, { tipo: 'sawtooth', vol: .14, q: 900 }); nota(392, .42, { tipo: 'sawtooth', vol: .12, q: 1100 }); },
    pato: () => [0, .2].forEach(t => nota(430, .15, { a: 250, tipo: 'sawtooth', vol: .22, q: 1250, en: t })),
    silbato: () => { nota(500, .35, { a: 2100, vol: .08 }); nota(2100, .5, { a: 380, vol: .08, en: .35 }); },
    trompeta: () => [[392, 0, .1], [392, .12, .1], [392, .24, .1], [523, .36, .4]].forEach(([f, t, d]) => nota(f, d, { tipo: 'square', vol: .1, q: 1400, en: t })),
    muelle: () => SON.boing(),
    puerta: () => [0, .42].forEach(t => nota(240, .36, { a: 620, tipo: 'sawtooth', vol: .16, q: 1700, vib: 45, vel: 31, en: t })),
    globo: () => { nota(300, .75, { a: 90, tipo: 'sawtooth', vol: .2, q: 520, vib: 70, vel: 27 }); ruido(.5, 500, .16); },
    chillido: () => nota(900, .45, { a: 1900, tipo: 'triangle', vol: .1, vib: 70, vel: 13 }),
    acordeon: () => [262, 330, 392].forEach(f => nota(f, .9, { a: f * .92, tipo: 'sawtooth', vol: .07, q: 1000 })),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Lo que se dice ----------
  let abierto = false, diceHasta = 0, libre = 0, fraseHasta = 0;
  function decir(t, ms = 2000, etiqueta = false) { const d = $('sqm-dice'); d.hidden = true; void d.offsetWidth; d.className = 'sqm-dice' + (etiqueta ? ' etiqueta' : ''); d.textContent = t; d.hidden = false; diceHasta = Date.now() + ms; libre = Date.now() + Math.min(ms, 900); }
  const ultima = {};
  function deLista(l, clave) { let t = azar(l); if (l.length > 1) while (t === ultima[clave]) t = azar(l); return ultima[clave] = t; }
  const suelta = (clave, siempre = true) => { if (siempre || Date.now() > libre) decir(deLista(D.dice[clave], clave)); };
  const cuenta = clave => decir(deLista(D.etiqueta[clave], 'e-' + clave), 2600, true);
  function frase(t) { const f = $('sqm-frase'); f.hidden = true; void f.offsetWidth; f.textContent = t; f.hidden = false; fraseHasta = Date.now() + 2900; }
  function pieza(html, x, y, ms) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.random() * 40 - 20).toFixed(0)})`); g.setAttribute('class', 'sqm-marca-g'); g.innerHTML = html; if (marcas.childElementCount > 30) marcas.firstElementChild.remove(); marcas.appendChild(g); setTimeout(() => g.remove(), ms); return g; }
  const BESO = '<path d="M0-4C-4-11-12-11-19-1C-12 11-5 13 0 13S12 11 19-1C12-11 4-11 0-4ZM-15 0Q-6 4 0 2T15 0" fill="#d81f45" stroke="#ffb3c2" stroke-width="1.6" stroke-linecap="round" />';
  const BOCADO = '<path d="M-24-8Q0-26 24-8M-24 9Q0 27 24 9" fill="none" stroke="#c43b4e" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9" />';
  function vuelan(emojis, cuantos) {
    for (let i = 0; i < cuantos; i++) setTimeout(() => {
      if (!abierto) return;
      const t = document.createElementNS(NS, 'text'); t.setAttribute('class', 'sqm-vuela'); t.textContent = azar(emojis);
      const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${(30 + Math.random() * 330).toFixed(0)} ${(260 + Math.random() * 250).toFixed(0)})`); g.appendChild(t); marcas.appendChild(g); setTimeout(() => g.remove(), 1800);
    }, i * 90);
  }

  // ---------- Cuentas, logros y guardar ----------
  const E = { n: D.n, combos: D.combos, venganzas: D.venganzas, logros: new Set(D.logros) };
  function marcador() { const b = $('sqm-n'); b.textContent = (esJavi() ? E.venganzas : E.n).toLocaleString('de-DE'); b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta'); }
  let avisos = [], avisando = false;
  function logro(id) { if (E.logros.has(id)) return; const l = D.lista.find(x => x.id === id); if (!l) return; E.logros.add(id); cambio(); avisos.push(l); avisar(); }
  function avisar() {
    if (avisando || !avisos.length) return; avisando = true;
    const l = avisos.shift(), a = $('sqm-aviso'), b = document.createElement('b'); b.textContent = `${l.emoji} ${l.nombre}`; a.replaceChildren(b, l.texto); a.hidden = false; SON.logro();
    setTimeout(() => { a.hidden = true; avisando = false; setTimeout(avisar, 250); }, 3000);
  }
  function pintaLista() {
    $('sqm-cuantos').textContent = `${E.logros.size} de ${D.lista.length}`;
    $('sqm-lista').replaceChildren(...D.lista.map(l => {
      const ya = E.logros.has(l.id), li = document.createElement('li'), s = document.createElement('span'), d = document.createElement('div'), b = document.createElement('b');
      s.textContent = ya ? l.emoji : '🔒'; b.textContent = l.nombre; d.append(b, ya ? l.texto : l.pista); li.className = ya ? '' : 'no'; li.append(s, d); return li;
    }));
  }
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const manda = (que, cuerpo) => fetch(`${D.url}?handler=${que}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(cuerpo) });
  let sucio = false, enviando = false, cuando = 0, quejado = false;
  const cambio = (ya = false) => { sucio = true; if (ya) guardar(); else cuando ||= Date.now() + 1500; };
  async function guardar() {
    if (!sucio || enviando || D.admin) return;
    enviando = true; sucio = false; cuando = 0; let bien = false;
    try {
      const r = await manda('Guardar', { n: E.n, combos: E.combos, venganzas: E.venganzas, logros: [...E.logros] });
      if (r.ok) { bien = true; const j = await r.json(); if (j.dado) setTimeout(() => window.dadoBriska?.(j.dado), 3600); }
    } catch { }
    enviando = false;
    if (!bien) { sucio = true; cuando = Date.now() + 8000; if (!quejado && abierto) { quejado = true; suelta('sinRed'); } } else if (sucio) cuando ||= Date.now() + 1500;
  }

  // ---------- El combo ----------
  let van = 0, comboT = 0;
  function pintaCombo() { document.querySelectorAll('.sqm-manos button').forEach((b, i) => b.classList.toggle('hecho', i < van)); }
  function ingrediente(que) {
    const t = Date.now(); if (van && t - comboT > AJ.combo) van = 0;
    if (que === RECETA[van]) { van++; comboT = t; }
    else if (que === RECETA[van - 1]) comboT = t;                                    // repetir el paso no estropea nada
    else if (que === 'apretar' && van === 3) { comboT = t; if (!esJavi()) suelta('casi'); }
    else van = que === RECETA[0] ? 1 : 0, comboT = t;
    pintaCombo();
    if (van === RECETA.length) { setTimeout(() => { van = 0; pintaCombo(); }, 1200); legendario(); return true; }
    return false;
  }
  function legendario() {
    SON.combo(); vibra([60, 40, 60, 40, 160]); G.tx = 1.24; mover(); setTimeout(() => { G.tx = 1; G.vin += 260; mover(); }, 900);
    if (esJavi()) {
      cuenta('combo'); cara('susto', 3600); vuelan(['🎺', '🎵', '😈', '💋'], 16); logro('orquesta');
      D.ruidos.forEach((r, i) => setTimeout(() => { if (!abierto || !esJavi()) return; SON[r.son](); G.vx += i % 2 ? 3 : -3; mover(); }, 900 + i * 420));
      cambio(true); return;
    }
    E.combos++; suelta('combo'); frase(D.combo); cara('risa', 2600); vuelan(['💗', '💋', '✨', '💖'], 20);
    logro('combo'); if (E.combos >= 3) logro('triple'); cambio(true);
  }

  // ---------- Dónde se toca ----------
  const ZONAS = [['nariz', 195, 218, 20, 18], ['moflete', 143, 226, 34, 30], ['moflete', 247, 226, 34, 30], ['chichita', 84, 422, 46, 42], ['chichita', 306, 422, 46, 42], ['barriguita', 195, 422, 70, 60], ['pies', 140, 546, 42, 24], ['pies', 250, 546, 42, 24]];
  function zonaDe(x, y) {
    const en = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    const z = ZONAS.find(([, ...e]) => en(...e)); if (z) return z[0];
    if (en(CENTRO, 205, 100, 100)) return y < 150 ? 'pelo' : 'cuerpo';
    if (!esJavi() && en(CENTRO, 210, 145, 150)) return 'pelo';
    return en(CENTRO, 415, 150, 155) || en(CENTRO, 318, 172, 30) ? 'cuerpo' : null;
  }

  // ---------- Las cuatro manos ----------
  let mano = 'apretar', timbres = 0, mordido = false, mordiscos = 0, ultimoToque = Date.now(), aburrida = false, fraseN = 0;
  const dedos = new Map();
  let abrazando = null;   // { id, t, a, b, contado, koala }

  function apretar(x, y, zona, dd) {
    dd.d = dedazo(x, y, zona === 'chichita' ? 1.5 : 1.15); G.vx += .5; vibra(12);
    const paso = zona === 'chichita' ? 'chichita' : 'apretar';
    if (esJavi()) {
      E.venganzas++; marcador(); cambio(); if (E.venganzas >= 10) logro('venganza');
      if (ingrediente(paso)) return;
      const r = deLista(D.ruidos, 'ruido'); SON[r.son](); decir(r.ruido, 1100); cara('susto', 900);
      if (Math.random() < .3) setTimeout(() => abierto && esJavi() && !dedos.size && cuenta('cuerpo'), 1200);
      return;
    }
    E.n++; marcador(); cambio(); logro('primero'); if (E.n >= 100) logro('cien'); if (E.n >= 1000) logro('mil');
    if (ingrediente(paso)) return;
    const otro = zona === 'moflete' && [...dedos.values()].some(o => o !== dd && o.zona === 'moflete' && (o.x0 < CENTRO) !== (x < CENTRO));
    if (zona === 'nariz') { SON.timbre(); cara('nariz', 700); if (++timbres >= 5) logro('nariz'); } else if (zona === 'moflete') { SON.nii(.85); cara('pez', 900); }
    else if (zona === 'chichita') { SON.nii(1.25); cara('risa', 1100); vibra([15, 30, 25]); } else if (zona === 'barriguita') { SON.nii(); SON.risa(); cara('risa', 1100); } else { Math.random() < .5 ? SON.nii(.8) : SON.blop(); cara('sonrie', 700); }
    if (otro) { suelta('mofletes'); logro('mofletes'); }
    else if (van === 3) { /* ya ha dado la pista del combo */ }
    else if (!E.combos && E.n % AJ.pista === 0) decir(D.dice.pista[0], 4200);
    else if (E.n % AJ.frase === 0 && Date.now() > fraseHasta) frase(D.javi[fraseN++ % D.javi.length]);
    else suelta(zona, /nariz|moflete|chichita/.test(zona));
    M().g.style.setProperty('--rubor', Math.min(1, (parseFloat(M().g.style.getPropertyValue('--rubor')) || 0) + .12).toFixed(2));
  }
  function tirar(dd, x, y) {
    let dx = x - dd.x0, dy = y - dd.y0; const l = Math.hypot(dx, dy) || 1, k = AJ.tiron * (1 - Math.exp(-l / AJ.tiron)) / l;   // cuanto más lejos, más cuesta
    dd.d.tx = dx * k; dd.d.ty = dy * k; dd.tira = Math.max(dd.tira || 0, l * k); mover();
    if (dd.zona !== 'chichita' || esJavi()) return;
    if (dd.tira > 34 && !dd.dicho) { dd.dicho = true; suelta('estira'); cara('risa', 1500); }
    if (dd.tira > AJ.chicle) logro('chicle');
  }
  function besar(x, y) {
    SON.muac(); pieza(BESO, x, y, 1800); const d = dedazo(x, y, .7); setTimeout(() => soltar(d), 110);
    if (esJavi()) { cara('amor', 2000); cuenta('beso'); } else { cara('sonrie', 1100); suelta('beso', false); }
    ingrediente('beso');
  }
  function morder(x, y) {
    SON.nam(); vibra([40, 40, 60]); pieza(BOCADO, x, y, 1800); const d = dedazo(x, y, 1.7); setTimeout(() => soltar(d), 170);
    if (esJavi()) { setTimeout(SON.chillido, 200); cara('susto', 1200); cuenta('mordisco'); }
    else { SON.risa(); cara('risa', 1300); suelta('mordisco', false); if (!mordido || ++mordiscos % 12 === 0) { mordido = true; if (Date.now() > fraseHasta) frase(D.mordisco); } }
    ingrediente('mordisco');
  }
  function abrazar(id) {
    if (abrazando) return;
    abrazando = { id, t: Date.now(), a: dedazo(78, 410, 1.3), b: dedazo(312, 410, 1.3) }; G.tx = .86; cap.classList.add('abraza'); vibra(30);
    if (esJavi()) { SON.acordeon(); cara('normal'); } else { SON.mmm(); cara('sonrie'); suelta('abrazo'); }
  }
  function abrazoSigue() {
    if (!abrazando) return; const ms = Date.now() - abrazando.t;
    if (ms >= AJ.abrazo && !abrazando.contado) {
      abrazando.contado = true; if (esJavi()) { E.venganzas++; cuenta('abrazo'); } else E.n++;
      marcador(); cambio(); ingrediente('abrazo');
    }
    if (ms >= AJ.koala && !abrazando.koala) { abrazando.koala = true; if (!esJavi()) logro('koala'); vuelan(['💗', '💖'], 6); }
  }
  function soltarAbrazo() {
    if (!abrazando) return; abrazoSigue(); soltar(abrazando.a); soltar(abrazando.b); abrazando = null; G.tx = 1; cap.classList.remove('abraza'); SON.blop(); cara(M().calma); mover();
  }

  // ---------- Dedos ----------
  function punto(e) { const m = svg.getScreenCTM(); return m ? [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] : [CENTRO, 420]; }
  svg.addEventListener('pointerdown', e => {
    if (!abierto) return;
    e.preventDefault(); audio();
    const [x, y] = punto(e), zona = zonaDe(x, y); if (!zona) return;
    ultimoToque = Date.now(); aburrida = false;
    const dd = { zona, x0: x, y0: y }; if (dedos.size > 3) return; dedos.set(e.pointerId, dd); try { svg.setPointerCapture(e.pointerId); } catch { }
    if (mano === 'abrazo') abrazar(e.pointerId); else if (mano === 'beso') besar(x, y); else if (mano === 'mordisco') morder(x, y); else apretar(x, y, zona, dd);
  });
  svg.addEventListener('pointermove', e => { const dd = dedos.get(e.pointerId); if (dd?.d) tirar(dd, ...punto(e)); });
  function levanta(e) {
    const dd = dedos.get(e.pointerId); if (!dd) return; dedos.delete(e.pointerId); ultimoToque = Date.now();
    if (abrazando?.id === e.pointerId) soltarAbrazo();
    if (!dd.d) return;
    soltar(dd.d); G.vin += tope((dd.d.dx || 0) * -5, -300, 300);
    if (dd.tira > 34) { SON.boing(); if (!esJavi() && Date.now() > libre) suelta('suelta'); }
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => svg.addEventListener(k, levanta));
  ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'dblclick'].forEach(k => cap.addEventListener(k, e => e.preventDefault()));
  cap.addEventListener('touchmove', e => { if (e.cancelable && !e.target.closest('#sqm-lista')) e.preventDefault(); }, { passive: false });

  function latido() {
    if (!abierto) return;
    const t = Date.now(); abrazoSigue();
    if (dedos.size) ultimoToque = t;
    if (caraHasta && t > caraHasta && !dedos.size) cara(M().calma);
    if (t > diceHasta) $('sqm-dice').hidden = true;
    if (t > fraseHasta) $('sqm-frase').hidden = true;
    if (van && t - comboT > AJ.combo) { van = 0; pintaCombo(); }
    if (cuando && t > cuando) guardar();
    if ($('sqm-panel').hidden && !document.querySelector('.dado-capa')) {
      if (t - ultimoToque > AJ.aburre && !aburrida) { aburrida = true; G.vx += .5; mover(); if (!esJavi()) suelta('quieta'); }
      if (t - ultimoToque > AJ.quieta) logro('quieta');
    } else ultimoToque = t;
    const r = M().g.style, ru = parseFloat(r.getPropertyValue('--rubor')) || 0; if (ru > 0 && !dedos.size) r.setProperty('--rubor', Math.max(0, ru - .006).toFixed(3));
  }

  // ---------- Botones, abrir y guardar en la caja ----------
  function elige(m) { mano = m; soltarAbrazo(); document.querySelectorAll('.sqm-manos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mano === m)); }
  document.querySelectorAll('.sqm-manos button').forEach(b => b.addEventListener('click', () => { audio(); ultimoToque = Date.now(); elige(b.dataset.mano); }));
  function pon(q) {
    soltarAbrazo(); dedos.clear(); dedazos = []; van = 0; pintaCombo(); M().g.dataset.cara = M().calma; quien = q; cap.dataset.quien = q;
    for (const [k, m] of Object.entries(MUNECOS)) m.g.toggleAttribute('hidden', k !== q);
    ver(M()); caraHasta = 0; Object.assign(G, { sx: 1.18, vx: 0, tx: 1, in: 0, vin: 0 }); marcador();
    $('sqm-que').textContent = q === 'javi' ? 'venganzas' : 'apretujones'; $('sqm-cambio').textContent = q === 'javi' ? '🧸 Volver a la edición Raquel' : '😈 Vengarse de Javi'; mover();
  }
  $('sqm-cambio').addEventListener('click', () => { audio(); ultimoToque = Date.now(); pon(esJavi() ? 'raquel' : 'javi'); SON.blop(); if (esJavi()) cuenta('hola'); else suelta('vuelve'); });
  $('sqm-medallas').addEventListener('click', () => { pintaLista(); $('sqm-panel').hidden = false; });
  $('sqm-cerrar').addEventListener('click', () => { $('sqm-panel').hidden = true; });
  $('sqm-panel').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });
  $('sqm-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });

  let abriendo = false, estrenada = D.abierta;
  function abrir() {
    if (abierto || abriendo) return; abriendo = true; audio(); SON.caja(); $('sqm-caja').classList.add('abriendo');
    setTimeout(() => {
      abriendo = false; $('sqm-caja').classList.remove('abriendo'); document.body.appendChild(cap); escena.appendChild(svg); cap.hidden = false; abierto = true; document.documentElement.style.overflow = 'hidden';
      ultimoToque = Date.now(); aburrida = false; elige('apretar'); pintaMudo(); pon('raquel'); G.sx = 1; escena.classList.add('cae');
      setTimeout(() => { escena.classList.remove('cae'); G.vx = 5.5; mover(); SON.boing(); suelta(estrenada ? 'vuelve' : 'hola'); estrenada = true; }, QUIETO ? 0 : 420);
      try { history.pushState({ sqm: 1 }, ''); } catch { }
      if (!D.admin) manda('Abrir', {}).catch(() => { });
    }, QUIETO ? 100 : 840);
  }
  function cerrar() {
    if (esJavi()) pon('raquel'); soltarAbrazo(); dedos.clear(); dedazos = []; Object.assign(G, { sx: 1, vx: 0, tx: 1, in: 0, vin: 0 }); cara('abierta'); pinta(); guardar();
    abierto = false; marcas.replaceChildren(); cap.hidden = true; $('sqm-panel').hidden = true; $('sqm-frase').hidden = true; ventana.prepend(svg); document.documentElement.style.overflow = ''; $('sqm-abrir').textContent = 'Sacarla de la caja';
  }
  $('sqm-abrir').addEventListener('click', abrir); ventana.addEventListener('click', abrir);
  $('sqm-salir').addEventListener('click', () => { if (history.state?.sqm) history.back(); else cerrar(); });
  window.addEventListener('popstate', () => { if (abierto) cerrar(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { soltarAbrazo(); for (const d of dedos.values()) if (d.d) soltar(d.d); dedos.clear(); guardar(); } });
  window.addEventListener('pagehide', guardar);
  for (const m of Object.values(MUNECOS)) ver(m);
  setInterval(latido, 60);
  $('sqm-abrir').disabled = false;
})();
