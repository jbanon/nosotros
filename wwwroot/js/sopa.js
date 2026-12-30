// «Sopa de Briska» (idea de Aroa). La rejilla llega hecha del servidor, casilla a casilla (así un emoji es siempre una casilla
// entera); aquí se selecciona (arrastrando, tocando principio y fin, o con teclado) y al acabar se manda dónde estaba cada
// palabra para que el servidor lo compruebe. Sin sonido y sin más movimiento que el tachado.
(() => {
  const D = JSON.parse(document.getElementById('sp-datos').textContent), $ = id => document.getElementById(id);
  const caja = $('sp-rejilla'), voz = $('sp-voz'), filas = [...$('sp-lista').children], reloj = $('sp-reloj');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];   // de 45 en 45 grados desde «a la derecha»
  let rejilla = D.rejilla, semilla = D.semilla, hallados = new Map(), cur = { f: 0, c: 0 }, ancla = null, sel = [], pista = null, pistas = 0;
  let arrastre = null, fin = false, seg = 0, celdas = [];

  const tiempo = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  setInterval(() => { if (!fin && !document.hidden) { seg++; reloj.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`; } }, 1000);
  const di = t => { voz.textContent = t; };

  function pinta() {
    caja.textContent = ''; celdas = [];
    rejilla.forEach((fila, f) => fila.forEach((x, c) => {
      const s = document.createElement('span'); s.className = 'sp-c'; s.textContent = x; s.dataset.f = f; s.dataset.c = c;
      caja.append(s); (celdas[f] ||= [])[c] = s;
    }));
    marca();
  }
  // Clases de cada casilla según lo encontrado en esta rejilla, la selección, la pista y el cursor del teclado
  function marca() {
    const hechas = new Set(), enSel = new Set(sel.map(x => x.f + ',' + x.c));
    for (const h of hallados.values()) if (h.s === semilla) for (let i = 0; i < D.palabras[h.p].length; i++) hechas.add((h.f + h.df * i) + ',' + (h.c + h.dc * i));
    celdas.forEach((fila, f) => fila.forEach((s, c) => {
      const k = f + ',' + c;
      s.classList.toggle('hecha', hechas.has(k)); s.classList.toggle('sel', enSel.has(k));
      s.classList.toggle('ancla', !!ancla && ancla.f === f && ancla.c === c);
      s.classList.toggle('pista', !!pista && pista.f === f && pista.c === c);
      s.classList.toggle('cur', cur.f === f && cur.c === c);
    }));
    filas.forEach((li, p) => li.classList.toggle('hecha', hallados.has(p)));
  }

  const dentro = (f, c) => f >= 0 && c >= 0 && f < D.lado && c < D.lado;
  // De «a» hacia «b», en la más cercana de las ocho direcciones
  function linea(a, b) {
    const df = b.f - a.f, dc = b.c - a.c; if (!df && !dc) return [a];
    const [uf, uc] = DIRS[(Math.round(Math.atan2(df, dc) / (Math.PI / 4)) + 8) % 8], l = [];
    for (let i = 0, n = Math.max(Math.abs(df), Math.abs(dc)); i <= n && dentro(a.f + uf * i, a.c + uc * i); i++) l.push({ f: a.f + uf * i, c: a.c + uc * i });
    return l;
  }
  const recta = (a, b) => a.f === b.f || a.c === b.c || Math.abs(a.f - b.f) === Math.abs(a.c - b.c);

  function prueba(l) {
    if (l.length < 2) return false;
    const lee = l.map(x => rejilla[x.f][x.c]), igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    for (let p = 0; p < D.palabras.length; p++) {
      if (hallados.has(p)) continue;
      const w = D.palabras[p], del = igual(lee, w), rev = !del && igual([...lee].reverse(), w); if (!del && !rev) continue;
      const a = del ? l[0] : l[l.length - 1], b = del ? l[1] : l[l.length - 2];
      hallados.set(p, { p, s: semilla, f: a.f, c: a.c, df: b.f - a.f, dc: b.c - a.c });
      if (pista && pista.p === p) pista = null;
      const quedan = D.palabras.length - hallados.size;
      di(`Encontrada: ${filas[p].textContent}. ${quedan === 0 ? 'Ya están todas.' : quedan === 1 ? 'Queda una.' : `Quedan ${quedan}.`}`);
      if (quedan === 0) acaba();
      return true;
    }
    return false;
  }

  // Tocar (o Enter): la primera vez marca el principio; la segunda, el final
  function toca(x) {
    cur = x;
    if (!ancla) { ancla = x; sel = [x]; }
    else if (ancla.f === x.f && ancla.c === x.c) { ancla = null; sel = []; }
    else if (!recta(ancla, x)) { ancla = x; sel = [x]; }
    else { prueba(linea(ancla, x)); ancla = null; sel = []; }
    marca();
  }

  const casilla = e => { const s = document.elementFromPoint(e.clientX, e.clientY); return s?.classList.contains('sp-c') && caja.contains(s) ? { f: +s.dataset.f, c: +s.dataset.c } : null; };
  caja.addEventListener('pointerdown', e => {
    if (fin || e.button > 0) return; const x = casilla(e); if (!x) return;
    e.preventDefault(); caja.focus({ preventScroll: true }); caja.classList.remove('teclado');
    try { caja.setPointerCapture(e.pointerId); } catch { }
    arrastre = { ini: x, movido: false };
  });
  caja.addEventListener('pointermove', e => {
    if (!arrastre) return; const x = casilla(e); if (!x) return;
    if (x.f !== arrastre.ini.f || x.c !== arrastre.ini.c) arrastre.movido = true;
    if (arrastre.movido) { ancla = null; sel = linea(arrastre.ini, x); cur = x; marca(); }
  });
  const suelta = e => {
    if (!arrastre) return; const a = arrastre; arrastre = null;
    if (e.type === 'pointercancel') { sel = []; marca(); return; }
    if (a.movido) { prueba(sel); sel = []; marca(); } else toca(a.ini);
  };
  caja.addEventListener('pointerup', suelta); caja.addEventListener('pointercancel', suelta);

  const MUEVE = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1] };
  caja.addEventListener('keydown', e => {
    if (fin || e.ctrlKey || e.metaKey || e.altKey) return;
    const m = MUEVE[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (m) {
      e.preventDefault(); caja.classList.add('teclado');
      const f = cur.f + m[0], c = cur.c + m[1]; if (dentro(f, c)) cur = { f, c };
      sel = ancla ? (recta(ancla, cur) ? linea(ancla, cur) : [ancla]) : [];
      marca();
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); caja.classList.add('teclado'); toca(cur); }
  });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') { if (ancla || sel.length) { ancla = null; sel = []; marca(); } }
    else if (k === 'r') reinicia();
    else if (fin) return;
    else if (k === 'h') daPista();
    else if (k === 'm') mezcla();
  });

  function daPista() {
    if (fin) return;
    const p = D.palabras.findIndex((_, i) => !hallados.has(i)); if (p < 0) return;
    const w = D.palabras[p];
    for (let f = 0; f < D.lado; f++) for (let c = 0; c < D.lado; c++) for (const [df, dc] of DIRS) {
      if (!dentro(f + df * (w.length - 1), c + dc * (w.length - 1)) || !w.every((x, i) => rejilla[f + df * i][c + dc * i] === x)) continue;
      if (!pista || pista.p !== p) pistas++;
      pista = { p, f, c }; marca();
      di(`Pista: ${filas[p].textContent} empieza en la fila ${f + 1}, columna ${c + 1}.`); return;
    }
  }

  let mezclando = false;
  // Trae otra rejilla del nivel; false si no hay conexión (se queda la que había)
  async function otraRejilla() {
    if (mezclando) return false; mezclando = true;
    try {
      const r = await fetch(`/Juegos/Sopa?handler=Rejilla&nivel=${D.nivel}`); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); rejilla = j.rejilla; semilla = j.semilla; ancla = null; sel = []; pista = null; pinta(); return true;
    } catch { return false; } finally { mezclando = false; }
  }
  async function mezcla() {
    if (fin) return;
    di(await otraRejilla() ? 'Sopa mezclada. Lo que ya habías encontrado sigue tachado.' : 'No se ha podido mezclar. Mira la conexión.');
  }

  // Reiniciar: con algo ya encontrado hay que pedirlo dos veces; la sopa sale mezclada, para que el tiempo no se baje de memoria
  let pideR = 0;
  async function reinicia() {
    if (!fin && hallados.size > 0 && Date.now() - pideR > 4000) { pideR = Date.now(); di('Pulsa Reiniciar otra vez para empezar de cero.'); return; }
    pideR = 0; hallados = new Map(); ancla = null; sel = []; pista = null; pistas = 0; seg = 0; fin = false; reloj.textContent = '0:00';
    $('sp-fin').hidden = true; caja.classList.remove('acabada'); marca(); di('Nivel reiniciado.');
    await otraRejilla();
  }

  let partida = 0;
  async function acaba() {
    fin = true; caja.classList.add('acabada'); const esta = ++partida;
    $('sp-reintentar').hidden = true; $('sp-resumen').textContent = 'Guardando…'; $('sp-fin').hidden = false;
    const cuerpo = JSON.stringify({ nivel: D.nivel, segundos: Math.max(seg, D.palabras.length), hallazgos: [...hallados.values()] });
    let j = null;
    for (let k = 0; k < 3 && !j; k++) {
      try {
        const r = await fetch('/Juegos/Sopa?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: cuerpo });
        if (r.ok) j = await r.json(); else if (r.status === 400) break; else throw new Error(r.status);
      } catch { await new Promise(t => setTimeout(t, 1500)); }
    }
    if (!fin || esta !== partida) return;   // ha reiniciado mientras se guardaba
    const res = $('sp-resumen'), partes = [`Tiempo: ${tiempo(seg)}.`, pistas === 0 ? 'Sin pistas.' : pistas === 1 ? 'Con una pista.' : `Con ${pistas} pistas.`];
    if (!j) partes.push('No se ha podido guardar. Mira la conexión.');
    else {
      if (j.record) partes.push('Es tu mejor tiempo en este nivel.'); else if (!j.primera) partes.push(`Tu mejor tiempo: ${tiempo(j.mejor)}.`);
      if (j.medallas > 0) partes.push(`${j.medallas === 1 ? 'Una medalla nueva' : `${j.medallas} medallas nuevas`}: llevas ${j.total}.`);
    }
    res.textContent = partes.join(' ');
    const sig = document.querySelector('#sp-fin a.sp-principal'); if (sig) sig.hidden = !j;
    $('sp-reintentar').hidden = !!j; $('sp-fin').scrollIntoView({ block: 'nearest' });
    if (j?.dado && window.dadoBriska) window.dadoBriska(j.dado);
  }

  $('sp-pista').addEventListener('click', daPista); $('sp-mezclar').addEventListener('click', mezcla);
  $('sp-reiniciar').addEventListener('click', reinicia); $('sp-otra').addEventListener('click', () => location.reload());
  $('sp-reintentar').addEventListener('click', () => { if (fin) acaba(); });
  pinta();
})();
