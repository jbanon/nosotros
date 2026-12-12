// Caos familiar (ruta /Juegos/Pelotazo, ids «pelotazo»): la página. El juego es el motor de tirachinas
// (js/tirachinas/fisica.js + motor.js) con el tema de Elsa (js/tirachinas/tema-elsa.js) y un nivel en JSON por pantalla
// (js/tirachinas/niveles/elsa-N.json). Aquí: elegir tirador, HUD, pantalla de fin (con «¡Nuevo tirador!» al superar la
// pantalla que lo abre), récord y botones.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const caja = $('pz-juego'); if (!caja || !window.Tirachinas?.crear) return;
  const gente = {}; for (const g of JSON.parse(caja.dataset.gente || '[]')) gente[g.slug] = g;
  const tiradores = JSON.parse(caja.dataset.tiradores || '{}'), nuevos = JSON.parse(caja.dataset.nuevos || '{}');
  const tema = Tirachinas.temaElsa({ tiradores, gente });
  let juego = null, nivel = null, n = 1, mudo = false, tirador = 'elsa';
  // Elegir tirador (los cerrados no son botones)
  document.querySelectorAll('button.pz-tir').forEach(b => b.onclick = () => {
    tirador = b.dataset.id;
    document.querySelectorAll('button.pz-tir').forEach(o => { o.classList.toggle('si', o === b); o.setAttribute('aria-pressed', o === b); });
  });
  try { mudo = localStorage.getItem('pz-mudo') === '1'; } catch { }

  const hud = {
    proyectiles(lista, quedan) {
      const el = $('pz-bolas');
      if (el.children.length !== lista.length) el.innerHTML = lista.map(t => `<i class="b-${t}"></i>`).join('');
      [...el.children].forEach((e, i) => e.classList.toggle('gastada', i < lista.length - quedan));
    },
    puntos: n => { $('pz-puntos').textContent = n.toLocaleString('es-ES'); },
    rotulo(t, sub) {
      const r = $('pz-rotulo'); r.hidden = true; void r.offsetWidth;
      r.innerHTML = ''; r.append(t); if (sub) { const sm = document.createElement('small'); sm.textContent = sub; r.append(sm); }
      r.hidden = false; clearTimeout(hud.t); hud.t = setTimeout(() => r.hidden = true, 2500);
    },
  };
  async function alTerminar({ gana, puntos, estrellas: est, vivos, umbrales }) {
    $('pz-fin-t').textContent = gana ? ['', '¡Todos al suelo!', '¡Qué puntería!', '¡Caos perfecto!'][est] : '¡Quedan en pie!';
    const es = $('pz-fin-e').children;
    for (let k = 0; k < 3; k++) { es[k].className = ''; void es[k].offsetWidth; es[k].className = k < est ? 'si' : ''; }
    $('pz-fin-p').textContent = gana ? puntos.toLocaleString('es-ES') + ' puntos' : `${vivos === 1 ? 'Queda 1' : 'Quedan ' + vivos} en pie`;
    $('pz-fin-r').textContent = gana ? (est < 3 ? `Para ${est + 1} estrellas: ${umbrales[est - 1].toLocaleString('es-ES')} puntos (cada balón que sobra, 10.000)` : '') : 'Prueba con parábolas altas: lo que cae desde arriba hace más daño.';
    const nv = nuevos[n], caj = $('pz-fin-nuevo');
    caj.hidden = !(gana && nv);
    if (gana && nv) { caj.querySelector('img').src = nv.url; caj.querySelector('b').textContent = `¡Nuevo tirador: ${nv.nombre}!`; }
    $('pz-fin').hidden = false;
    if (gana) {
      const r = await window.marcaJuego?.(nivel.id, puntos, est === 3, 1500);
      if (r?.record) $('pz-fin-r').textContent = '🏆 ¡Récord nuevo!';
      else if (r?.mejor) $('pz-fin-r').textContent += (est < 3 ? ' · ' : '') + `Tu récord: ${Number(r.mejor).toLocaleString('es-ES')}`;
    }
  }

  async function empezar(cual, quien) {
    n = cual; if (quien) tirador = quien;
    caja.hidden = false; document.body.style.overflow = 'hidden';
    try { await caja.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { }
    try { await document.fonts?.load('40px Bangers'); } catch { }
    nivel = await (await fetch(`/js/tirachinas/niveles/elsa-${n}.json?v=${caja.dataset.v || ''}`)).json();
    juego?.parar();
    tema.usar(tirador);
    // El tirador no sale de rival: si está en el nivel, ocupa su sitio Elsa.
    const cambia = tirador !== 'elsa' ? { [tirador]: 'elsa' } : {};
    juego = Tirachinas.crear({ canvas: $('pz-canvas'), nivel, tema, hud, alTerminar, cambia });
    juego.mudo(mudo); pintarMudo();
    $('pz-fin').hidden = true;
    juego.empezar();
    window.__pz = juego;
  }
  function pintarMudo() { $('pz-mudo').textContent = mudo ? '🔇' : '🔊'; }
  $('pz-mudo').onclick = () => { mudo = !mudo; juego?.mudo(mudo); try { localStorage.setItem('pz-mudo', mudo ? '1' : '0'); } catch { } pintarMudo(); };
  // ⤢ ver todo: vista general (lanzador y torres) ↔ zoom automático. También con pellizco o rueda.
  $('pz-todo').onclick = () => { const si = juego?.verTodo(); $('pz-todo').setAttribute('aria-pressed', !!si); $('pz-todo').classList.toggle('si', !!si); };
  const otra = () => { $('pz-fin').hidden = true; juego?.reiniciar(); };
  $('pz-otra').onclick = otra; $('pz-fin-otra').onclick = otra;
  const salir = () => {
    juego?.parar(); caja.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
    location.reload();
  };
  $('pz-salir').onclick = salir; $('pz-fin-salir').onclick = salir;
  window.addEventListener('resize', () => { if (!caja.hidden) juego?.redimensionar(); });
  document.querySelectorAll('button.pz-pant').forEach(b => b.onclick = () => empezar(Number(b.dataset.n)));
  window.__pzEmpezar = empezar;
})();
