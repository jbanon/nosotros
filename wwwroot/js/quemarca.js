/* «¿Qué marca es?» (idea de Aroa). Los emblemas son composiciones propias: colores que recuerdan a la marca y formas sueltas,
   nunca su logotipo. El móvil lleva la partida y al acabar el servidor la puntúa (Pages/Juegos/Marcas). */
(function () {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('qm-datos').textContent);

  /* ---------- emblemas (lienzo 200×200) ---------- */
  const fondo = c => `<rect width="200" height="200" fill="${c}"/>`;
  const caja = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const disco = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const forma = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const trazo = (d, c, g) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round"/>`;
  const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const chispa = (x, y, r, c) => forma(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, c);

  const EMBLEMAS = {
    netflix: () => fondo('#0d0b0b') + caja(30, 45, 140, 90, '#e50914', 4) + caja(42, 57, 116, 66, '#0d0b0b') + veces(5, i => caja(34 + i * 28, 150, 20, 18, '#8d060d', 8)),
    disney: () => fondo('#0b1f5c') + chispa(70, 70, 38, '#f6d77a') + chispa(140, 112, 24, '#fff') + chispa(72, 146, 14, '#9fc2ff') + disco(150, 50, 6, '#f6d77a') + disco(120, 165, 4, '#fff') + disco(35, 120, 4, '#f6d77a'),
    xbox: () => fondo('#107c10') + disco(100, 55, 24, '#e9f5e9') + disco(145, 100, 24, '#9bd19b') + disco(100, 145, 24, '#e9f5e9') + disco(55, 100, 24, '#9bd19b'),
    youtube: () => fondo('#fff') + veces(6, i => caja(22 + (i % 2) * 82, 24 + Math.floor(i / 2) * 50, 74, 36, i === 2 ? '#ff0000' : '#c9c9c9', 6)) + caja(22, 178, 156, 6, '#d8d8d8', 3) + caja(22, 178, 92, 6, '#ff0000', 3) + disco(114, 181, 7, '#ff0000'),
    pringles: () => fondo('#c8102e') + veces(6, i => `<ellipse cx="100" cy="${152 - i * 21}" rx="62" ry="17" fill="${i % 2 ? '#f6d365' : '#ffe59a'}" stroke="#b9871e" stroke-width="3"/>`),
    lays: () => fondo('#ffd100') + veces(5, i => trazo(`M10 ${45 + i * 28}q24-18 48 0t48 0t48 0t48 0`, i % 2 ? '#d5202a' : '#fff6c8', 11)),
    gta: () => fondo('#111') + disco(100, 80, 42, '#f08a24') + [[10, 90, 30], [42, 60, 26], [70, 105, 34], [106, 75, 24], [132, 115, 30], [164, 85, 28]].map(([x, y, w]) => caja(x, y, w, 160 - y, '#2f6b3a')).join('') + forma('M70 200L92 160h16l22 40z', '#555') + trazo('M100 168v6M100 184v10', '#f4f4f4', 4),
    burgerking: () => fondo('#f5ebdc') + veces(5, i => caja(30, 40 + i * 24, 140, 9, '#502314', 4)) + forma('M100 196c-26 0-36-24-18-46 2 12 8 14 12 12-6-18 4-30 16-40-2 18 24 30 24 50 0 14-14 24-34 24z', '#d62300') + forma('M100 192c-12 0-18-12-8-24 2 8 10 6 10-6 12 8 16 30-2 30z', '#ff8732'),
    mcdonalds: () => fondo('#da291c') + [[52, 30], [70, 18], [88, 40], [104, 22], [122, 34], [138, 48]].map(([x, y]) => caja(x, y, 12, 110, '#ffc72c', 2)).join('') + forma('M40 100q60 30 120 0l-14 76H54z', '#a81f14'),
    dominos: () => fondo('#006491') + disco(100, 100, 68, '#fff') + forma('M100 100V32a68 68 0 0 1 59 34z', '#e31837') + forma('M100 100l59 34a68 68 0 0 1-59 34z', '#e31837') + forma('M100 100l-59 34a68 68 0 0 1 0-68z', '#e31837') + disco(100, 100, 9, '#006491'),
    telepizza: () => fondo('#f4f1ea') + forma('M40 50q60-30 120 0l-60 110z', '#f2b134') + trazo('M40 50q60-30 120 0', '#c8102e', 14) + [[78, 68], [118, 66], [99, 104]].map(([x, y]) => disco(x, y, 11, '#c8102e')).join('') + disco(130, 88, 5, '#2e7d32') + trazo('M25 182h18M58 182h18M91 182h18', '#2e7d32', 7) + forma('M140 185v-22l17-15 17 15v22z', '#c8102e'),
    fortnite: () => fondo('#4b2a8f') + veces(3, i => caja(28, 122 + i * 24, 144, 20, '#c58a4a', 2) + trazo(`M${66 + (i % 2) * 34} ${122 + i * 24}v20`, '#7a4f22', 4)) + forma('M58 52a42 34 0 0 1 84 0q-21-12-42 0q-21-12-42 0z', '#35d0e0') + trazo('M60 54l40 46M140 54l-40 46M100 52v48', '#e9e3ff', 2) + caja(88, 98, 24, 18, '#ffd23f', 4),
    duolingo: () => fondo('#58cc02') + forma('M28 40h92a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H68l-26 22 4-22H28a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14z', '#fff') + forma('M96 112h76a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14h-14l4 20-26-20h-40a14 14 0 0 1-14-14v-26a14 14 0 0 1 14-14z', '#ffd900') + veces(3, i => disco(50 + i * 24, 72, 7, '#58cc02')),
    roblox: () => fondo('#e3e4e6') + [[80, 34, '#1d1f22'], [52, 72, '#8b9096'], [108, 72, '#4a4e54'], [80, 110, '#d9372c'], [52, 148, '#4a4e54'], [108, 148, '#1d1f22']].map(([x, y, c]) => caja(x, y, 40, 34, c, 3)).join(''),
  };

  function emblema(id) {
    const variante = Math.floor(Math.random() * 3);   // normal · fondo oscuro · encuadre
    const vista = variante === 2 ? `${20 + Math.random() * 30} ${20 + Math.random() * 30} 130 130` : '0 0 200 200';
    return `<svg viewBox="${vista}" role="img" aria-label="Emblema de colores de la marca misteriosa">${variante === 1 ? fondo('#121212') + `<svg x="26" y="26" width="148" height="148" viewBox="0 0 200 200">${EMBLEMAS[id]()}</svg>` : EMBLEMAS[id]()}</svg>`;
  }

  /* ---------- partida ---------- */
  let orden = [], n = 0, vistas = 1, puntos = 0, resp = [], respondida = false, confirmaR = 0, confirmaEsc = 0;
  const baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ver = s => ['qm-inicio', 'qm-ronda', 'qm-final'].forEach(id => { $(id).hidden = id !== s; });
  const elem = (tipo, texto, clase) => { const e = document.createElement(tipo); e.textContent = texto; if (clase) e.className = clase; return e; };
  $('qm-medallas').textContent = D.medallas;

  function nueva() {
    const fijo = document.querySelector('input[name="orden"]:checked').value === 'fijo';
    orden = fijo ? D.marcas : baraja(D.marcas);
    n = 0; puntos = 0; resp = []; confirmaR = confirmaEsc = 0;
    ver('qm-ronda'); ronda();
  }

  function ronda() {
    const m = orden[n];
    vistas = 1; respondida = false;
    $('qm-num').textContent = `Ronda ${n + 1} de ${orden.length}`;
    $('qm-puntos').textContent = `${puntos} ${puntos === 1 ? 'punto' : 'puntos'}`;
    $('qm-emblema').innerHTML = emblema(m.id);
    $('qm-cuadro').hidden = true;
    $('qm-pistas').textContent = ''; $('qm-pistas').append(elem('li', m.pistas[0]));
    $('qm-pista').disabled = false; $('qm-pista').hidden = false;
    $('qm-aviso').textContent = ''; $('qm-seguir').hidden = true;
    const caja = $('qm-opciones'); caja.textContent = '';
    baraja([m.nombre, ...m.otras]).forEach((op, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.op = op;
      b.append(elem('small', i + 1), op); b.onclick = () => responde(op); caja.append(b);
    });
    caja.firstChild.focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  function pista() {
    if (respondida || vistas >= 3) return;
    $('qm-pistas').append(elem('li', orden[n].pistas[vistas++]));
    $('qm-pista').disabled = vistas >= 3;
  }

  function responde(op) {
    if (respondida) return;
    respondida = true;
    const m = orden[n], bien = op === m.nombre;
    $('qm-cuadro').hidden = m.id !== 'netflix';   // el guiño de Aroa: Briska junto a su cuadro, ya resuelta la ronda
    if (bien) puntos += 4 - vistas;
    resp.push({ r: m.id, e: op, p: vistas });
    for (const b of $('qm-opciones').children) {
      b.setAttribute('aria-disabled', 'true');
      if (b.dataset.op === m.nombre) { b.classList.add('bien'); b.append(' ✓'); }
      else if (b.dataset.op === op) { b.classList.add('mal'); b.append(' ✗'); }
    }
    let texto = bien ? `Bien: ${m.nombre}. +${4 - vistas}` : `Era ${m.nombre}.`;
    if ((n + 1) % D.bloque === 0) {
      const a = resp.slice(n + 1 - D.bloque).filter(x => nombre(x.r) === x.e).length;
      texto += ` Bloque ${(n + 1) / D.bloque}: ${a} de ${D.bloque}${a >= D.deBloque ? ', vale medalla' : ''}.`;
    }
    $('qm-aviso').textContent = texto;
    $('qm-puntos').textContent = `${puntos} ${puntos === 1 ? 'punto' : 'puntos'}`;
    $('qm-pista').hidden = true;
    $('qm-seguir').textContent = n + 1 < orden.length ? 'Siguiente' : 'Ver el resumen';
    $('qm-seguir').hidden = false;
    $('qm-seguir').focus({ preventScroll: true });
    $('qm-seguir').scrollIntoView({ block: 'nearest' });
  }
  const nombre = id => D.marcas.find(m => m.id === id).nombre;

  function sigue() { if (!respondida) return; if (++n < orden.length) ronda(); else final(); }

  function final() {
    ver('qm-final');
    const aciertos = resp.filter(x => nombre(x.r) === x.e).length;
    $('qm-titulo').textContent = `${aciertos} de ${orden.length} · ${puntos} puntos`;
    const lista = $('qm-resumen'); lista.textContent = '';
    for (let k = 0; k * D.bloque < resp.length; k++) {
      const a = resp.slice(k * D.bloque, (k + 1) * D.bloque).filter(x => nombre(x.r) === x.e).length;
      const li = document.createElement('li'); li.append(elem('span', `Bloque ${k + 1}`), elem('b', `${a} de ${D.bloque}${a >= D.deBloque ? ' · medalla' : ''}`)); lista.append(li);
    }
    const repaso = $('qm-repaso'); repaso.textContent = '';
    for (const x of resp) repaso.append(elem('li', nombre(x.r) === x.e ? `${x.e} ✓ (+${4 - x.p})` : `${nombre(x.r)} ✗ (dijiste ${x.e})`));
    $('qm-titulo').focus({ preventScroll: true }); scrollTo(0, 0);
    apunta();
  }

  async function apunta() {
    const enviada = resp;
    $('qm-reintentar').hidden = true;
    $('qm-cobro').textContent = 'Apuntando…';
    try {
      const r = await fetch('/Juegos/Marcas?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': document.querySelector('input[name="__RequestVerificationToken"]').value }, body: JSON.stringify(enviada) });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      $('qm-medallas').textContent = j.total;
      if (enviada !== resp) return;   // ya hay otra partida en marcha
      const hayBloque = j.aciertos === D.marcas.length || j.porBloque.some(a => a >= D.deBloque);
      $('qm-cobro').textContent = (j.ganadas > 0 ? `Te llevas ${j.ganadas} ${j.ganadas === 1 ? 'medalla' : 'medallas'}.` : hayBloque ? 'Esas medallas ya las tenías cobradas hoy.' : 'Esta vez, sin medallas.') + (j.record ? ' Récord tuyo.' : '');
      if (j.dado) window.dadoBriska?.(j.dado);
    } catch {
      if (enviada !== resp) return;
      $('qm-cobro').textContent = 'No se ha podido apuntar.';
      $('qm-reintentar').hidden = false;
    }
  }

  function salir() { resp = []; ver('qm-inicio'); $('qm-empezar').focus(); }

  $('qm-empezar').onclick = nueva;
  $('qm-otra').onclick = nueva;
  $('qm-pista').onclick = pista;
  $('qm-seguir').onclick = sigue;
  $('qm-reintentar').onclick = apunta;

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.dado-capa')) return;
    const k = e.key.toLowerCase(), enRonda = !$('qm-ronda').hidden;
    if (k === 'escape') {
      if (!enRonda) return;
      if (resp.length && Date.now() - confirmaEsc > 3000) { confirmaEsc = Date.now(); $('qm-aviso').textContent = 'Pulsa Esc otra vez para salir.'; return; }
      salir(); return;
    }
    if (k === 'r' && !$('qm-inicio').hidden) return;
    if (k === 'r') {
      if (enRonda && resp.length && Date.now() - confirmaR > 3000) { confirmaR = Date.now(); $('qm-aviso').textContent = 'Pulsa R otra vez para reiniciar.'; return; }
      nueva(); return;
    }
    if (!enRonda) return;
    const ops = [...$('qm-opciones').children];
    if (k === 'h') pista();
    else if (k >= '1' && k <= '4') responde(ops[+k - 1].dataset.op);
    else {
      const paso = { arrowleft: -1, a: -1, arrowright: 1, d: 1, arrowup: -2, w: -2, arrowdown: 2, s: 2 }[k];
      if (!paso || respondida) return;
      const i = ops.indexOf(document.activeElement);
      ops[i < 0 ? 0 : (i + paso + 4) % 4].focus();
      e.preventDefault();
    }
  });
})();
