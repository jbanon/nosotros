// Briskabola: editor de pantallas (solo Javi, ?editor=1). No guarda en el servidor: se prueba, se comprueba y se copia el JSON.
(() => {
  'use strict';
  const B = window.Bumpy, $ = id => document.getElementById(id); if (!B?.juego || !$('bb-editor')) return;
  const canvas = $('bbe-canvas'), dice = $('bbe-dice'); let n, pincel = ['suelo', '='];
  const vacia = (c = 6, f = 6) => ({ id: '0-1', nombre: 'Pantalla nueva', pista: '', suelo: Array(f).fill('.'.repeat(c)), barras: Array(f).fill('.'.repeat(c)), cosas: Array(f).fill('.'.repeat(c)), salida: [c - 1, 0] });
  const pon = (l, c, f, x) => { l[f] = l[f].slice(0, c) + x + l[f].slice(c + 1); };
  try { n = JSON.parse(localStorage.getItem('bb-editor')); if (!n?.suelo?.length) n = null; } catch { n = null; }
  n ??= vacia();

  const PINCELES = [['borrar', '.', 'Borrar'], ...Object.entries(B.SUELOS).map(([k, v]) => ['suelo', k, v.nombre]), ...Object.entries(B.BARRAS).map(([k, v]) => ['barras', k, v.nombre + ' (a la derecha de la casilla)']), ...Object.entries(B.COSAS).map(([k, v]) => ['cosas', k, v.nombre]), ['salida', 'S', 'La puerta de salida']];
  for (const p of PINCELES) {
    const b = document.createElement('button'); b.type = 'button'; b.title = p[2]; b.setAttribute('aria-label', p[2]);
    if (p[0] === 'borrar') b.textContent = '🧽'; else b.append(B.muestra(p[0], p[1]));
    b.onclick = () => { pincel = p; document.querySelectorAll('#bbe-paleta button').forEach(o => o.classList.toggle('si', o === b)); $('bbe-que').textContent = p[2]; };
    $('bbe-paleta').append(b);
  }
  $('bbe-paleta').children[1].click();

  function pintar() {
    // Una pantalla a medias puede no tener inicio: se pinta igualmente, con Briska fuera del dibujo.
    const falta = !n.cosas.some(l => l.includes('B')), copia = falta ? { ...n, cosas: ['B' + n.cosas[0].slice(1), ...n.cosas.slice(1)] } : n;
    const m = B.crear(copia); if (falta) m.y = -100;
    canvas.width = m.cols * B.W; canvas.height = m.filas * B.H; B.crearDibujo(m).pintar(canvas.getContext('2d'), 0, 0, { rejilla: true });
    canvas.style.width = Math.max(300, m.cols * 50) + 'px';
    $('bbe-cols').value = m.cols; $('bbe-filas').value = m.filas; document.querySelectorAll('[data-lleva]').forEach(i => i.value = n.lleva?.[i.dataset.lleva] || 0);
    try { localStorage.setItem('bb-editor', JSON.stringify(n)); } catch { }
  }
  canvas.onclick = e => {
    const r = canvas.getBoundingClientRect(), cols = n.suelo[0].length, x = (e.clientX - r.left) / r.width * cols; let c = Math.floor(x); const f = Math.floor((e.clientY - r.top) / r.height * n.suelo.length), [t, v] = pincel;
    if (f < 0 || f >= n.suelo.length) return;
    if (t === 'barras') { c = Math.max(0, Math.min(cols - 2, Math.round(x) - 1)); pon(n.barras, c, f, n.barras[f][c] === v ? '.' : v); }
    else if (t === 'borrar') for (const k of ['suelo', 'barras', 'cosas']) pon(n[k], c, f, '.');
    else if (t === 'salida') n.salida = [c, f];
    else { if (v === 'B') n.cosas = n.cosas.map(l => l.replace('B', '.')); pon(n[t], c, f, n[t][f][c] === v ? '.' : v); if (v === '#') pon(n.cosas, c, f, '.'); }
    dice.textContent = ''; pintar();
  };
  const medidas = () => {
    const lim = (el, d) => Math.max(6, Math.min(24, parseInt(el.value) || d)), c = lim($('bbe-cols'), 6), f = lim($('bbe-filas'), 6);
    for (const k of ['suelo', 'barras', 'cosas']) n[k] = Array.from({ length: f }, (_, i) => { const l = (n[k][i] || '').padEnd(c, '.').slice(0, c); return k === 'barras' ? l.slice(0, c - 1) + '.' : l; });
    n.salida = [Math.min(c - 1, n.salida[0]), Math.min(f - 1, n.salida[1])]; pintar();
  };
  $('bbe-cols').onchange = medidas; $('bbe-filas').onchange = medidas;
  document.querySelectorAll('[data-lleva]').forEach(i => i.onchange = () => { const v = Math.max(0, Math.min(9, parseInt(i.value) || 0)); n.lleva = { ...n.lleva, [i.dataset.lleva]: v }; if (!v) delete n.lleva[i.dataset.lleva]; if (!Object.keys(n.lleva).length) delete n.lleva; pintar(); });
  $('bbe-abrir').onchange = async e => {
    const id = e.target.value;
    try { n = id ? structuredClone((await B.juego.mundo(id.split('-')[0])).pantallas.find(p => p.id === id)) : vacia(); delete n.origen; dice.textContent = ''; pintar(); } catch { dice.textContent = 'No se ha podido abrir.'; }
  };
  const bien = () => { const e = B.revisar(n); if (e.length) dice.textContent = '⚠ ' + e.join('. ') + '.'; return !e.length; };
  $('bbe-probar').onclick = () => { if (bien()) B.juego.empezar(structuredClone(n), true); };
  $('bbe-comprobar').onclick = () => {
    if (!bien()) return; dice.textContent = 'Jugándola…';
    setTimeout(() => {
      const r = B.resolverRapido(n, { max: 40000, peso: 2 });
      if (r.ok) { n.botes = r.solucion.length; pintar(); dice.textContent = `✅ Se puede, en ${r.solucion.length} botes: ${r.solucion.map(B.textoJugada).join(' ')}`; }
      else dice.textContent = r.cortado ? '🤷 Es grande y aquí no me da para saberlo: node tools/bumpy/comprobar.js' : '❌ No tiene solución.';
    }, 50);
  };
  const json = () => {
    const f = a => '[\n' + a.map(l => '        ' + JSON.stringify(l)).join(',\n') + '\n      ]';
    return `    {\n      "id": ${JSON.stringify(n.id)}, "nombre": ${JSON.stringify(n.nombre)}, "botes": ${n.botes || 0},\n      "pista": ${JSON.stringify(n.pista || '')},\n      "suelo": ${f(n.suelo)},\n      "barras": ${f(n.barras)},\n      "cosas": ${f(n.cosas)},\n      "salida": ${JSON.stringify(n.salida)}${n.lleva ? `, "lleva": ${JSON.stringify(n.lleva)}` : ''}\n    }`;
  };
  $('bbe-copiar').onclick = async () => { try { await navigator.clipboard.writeText(json()); dice.textContent = 'Copiado. Va dentro de «pantallas» en Seed/bumpy/mundo-N.json.'; } catch { dice.textContent = json(); } };
  pintar();
})();
