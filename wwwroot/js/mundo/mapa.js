// El mapa del pasaporte: se abre centrado en la parada actual y enseña el nombre de un punto al tocarlo.
(() => {
  const m = document.getElementById('mu-mapa'); if (!m) return;
  const centra = () => { m.scrollLeft = Math.max(0, m.scrollWidth * +m.dataset.x - m.clientWidth / 2); };
  centra(); addEventListener('load', centra, { once: true });
  m.addEventListener('click', e => {
    const g = e.target.closest('.mu-pt'); if (!g) return;
    const ya = g.classList.contains('ve');
    m.querySelectorAll('.mu-pt.ve').forEach(x => x.classList.remove('ve'));
    if (!ya) { g.classList.add('ve'); g.parentNode.appendChild(g); }   // el tocado, encima de los vecinos
  });
})();
