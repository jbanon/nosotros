// El mapa del pasaporte: se abre centrado en la parada actual y enseña el nombre de un punto al tocarlo.
(() => {
  const m = document.getElementById('mu-mapa'); if (!m) return;
  const centra = () => { m.scrollLeft = Math.max(0, m.scrollWidth * +m.dataset.x - m.clientWidth / 2); };
  centra(); addEventListener('load', centra, { once: true });
  m.addEventListener('click', e => {
    // puntos casi montados (Londres y París): manda el más cercano al dedo, no el que se pinta encima
    const lejos = x => { const r = x.querySelector('.mu-pt-toca').getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
    const g = [...m.querySelectorAll('.mu-pt')].sort((p, q) => lejos(p) - lejos(q))[0]; if (!g || lejos(g) > 18) return;
    const ya = g.classList.contains('ve');
    m.querySelectorAll('.mu-pt.ve').forEach(x => x.classList.remove('ve'));
    if (!ya) { g.classList.add('ve'); g.parentNode.appendChild(g); }   // el tocado, encima de los vecinos
  });
})();
