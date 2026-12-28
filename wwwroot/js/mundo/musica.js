// «La música del patio» (Pages/Mundo/Musica.cshtml): un solo <audio>, la lista de piezas y, al acabar una, la siguiente.
(() => {
  const $ = id => document.getElementById(id);
  const audio = $('ms-audio'), dale = $('ms-dale'), ahora = $('ms-ahora'), barra = $('ms-barra'), va = $('ms-va');
  const piezas = [...document.querySelectorAll('.ms-pieza')];
  const lista = document.getElementById('ms-lista');   // la página de cada país dice su nombre y el del disco (data-pais, data-album)
  if (!audio || !piezas.length) return;
  let actual = -1;
  const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function pinta() {
    const suena = actual >= 0 && !audio.paused;
    ahora.classList.toggle('suena', suena);
    dale.setAttribute('aria-label', suena ? 'Parar' : 'Tocar');
    piezas.forEach((li, i) => { li.classList.toggle('esta', i === actual); li.classList.toggle('suena', i === actual && suena); });
  }
  function pon(i, tocar) {
    actual = (i + piezas.length) % piezas.length;
    const li = piezas[actual];
    audio.src = li.dataset.src;
    $('ms-instr').textContent = li.dataset.instr;
    $('ms-tit').textContent = li.dataset.tit;
    $('ms-sub').textContent = 'Pieza ' + (actual + 1) + ' de ' + piezas.length;
    va.style.width = '0'; $('ms-t').textContent = '0:00'; $('ms-d').textContent = '0:00';
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: li.dataset.tit, artist: li.dataset.instr + ' · ' + (lista.dataset.pais || 'China'), album: lista.dataset.album || 'La música del patio' }); } catch { }
    }
    if (tocar) audio.play().catch(() => { });
    pinta();
  }
  const alterna = () => { if (actual < 0) pon(0, true); else if (audio.paused) audio.play().catch(() => { }); else audio.pause(); };

  dale.addEventListener('click', alterna);
  piezas.forEach((li, i) => li.querySelector('.ms-toca').addEventListener('click', () => { if (i === actual) alterna(); else pon(i, true); }));
  audio.addEventListener('play', pinta);
  audio.addEventListener('pause', pinta);
  audio.addEventListener('ended', () => pon(actual + 1, actual + 1 < piezas.length));   // tras la última, vuelve a la primera y se calla
  audio.addEventListener('error', () => { if (actual >= 0) { $('ms-sub').textContent = 'No se ha podido cargar. Prueba otra vez.'; pinta(); } });
  audio.addEventListener('timeupdate', () => {
    const d = audio.duration || 0;
    va.style.width = d ? (100 * audio.currentTime / d) + '%' : '0';
    barra.setAttribute('aria-valuenow', d ? Math.round(100 * audio.currentTime / d) : 0);
    $('ms-t').textContent = mmss(audio.currentTime); $('ms-d').textContent = mmss(d);
  });
  const salta = x => { const r = barra.getBoundingClientRect(); if (actual >= 0 && audio.duration) audio.currentTime = audio.duration * Math.min(1, Math.max(0, (x - r.left) / r.width)); };
  barra.addEventListener('pointerdown', e => { salta(e.clientX); barra.setPointerCapture(e.pointerId); });
  barra.addEventListener('pointermove', e => { if (e.buttons) salta(e.clientX); });
  barra.addEventListener('keydown', e => {
    if (actual < 0 || !audio.duration) return;
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
    else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 10);
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('nexttrack', () => pon(actual + 1, true));
      navigator.mediaSession.setActionHandler('previoustrack', () => pon(actual - 1, true));
    } catch { }
  }
})();
