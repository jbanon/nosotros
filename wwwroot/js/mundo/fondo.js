// Música de fondo de la portada de un país (China; las demás dicen su clave en data-clave). Apagada mientras nadie la pida: el botón de la cabecera la enciende y
// la elección se recuerda en este móvil (localStorage). La pista ya viene grabada suave (Seed/mundo/china/musica/fondo.m4a),
// porque el iPhone no deja bajar el volumen desde la página. Se calla con el corto abierto y al salir de la pestaña.
(() => {
  const boton = document.getElementById('mu-fondo');
  if (!boton) return;
  const CLAVE = boton.dataset.clave || 'mundo-china-musica', SITIO = CLAVE + '-seg';
  const lee = (alm, k) => { try { return alm.getItem(k); } catch { return null; } };
  const pon = (alm, k, v) => { try { alm.setItem(k, v); } catch { } };
  const sala = document.getElementById('mu-sala');
  let audio = null, quiere = lee(localStorage, CLAVE) === '1', esperaGesto = false;

  const tapada = () => document.hidden || (sala && !sala.hidden);
  function pinta() {
    boton.classList.toggle('suena', quiere);
    boton.setAttribute('aria-pressed', quiere ? 'true' : 'false');
    boton.setAttribute('aria-label', quiere ? 'Quitar la música de fondo' : 'Poner música de fondo');
  }
  function crea() {
    if (audio) return;
    audio = new Audio();
    audio.loop = true; audio.preload = 'auto';
    audio.src = boton.dataset.src;
    const seg = parseFloat(lee(sessionStorage, SITIO) || '0');   // al volver a la portada sigue por donde iba
    if (seg > 0) audio.addEventListener('loadedmetadata', () => { if (seg < audio.duration - 5) audio.currentTime = seg; }, { once: true });
    const este = audio;
    // sin pista no se deja el botón encendido (lo guardado no se toca); el elemento roto se tira para que el siguiente toque empiece de cero
    audio.addEventListener('error', () => { if (audio === este) audio = null; quiere = false; esperaGesto = false; pinta(); });
  }
  function ajusta() {
    if (!quiere || tapada()) { if (audio) audio.pause(); return; }
    crea();
    const p = audio.play();
    // el navegador no deja sonar sin un toque: arranca con el primero (un play() cortado por una pausa no es eso)
    if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') esperaGesto = true; });
  }
  boton.addEventListener('click', () => {
    quiere = !quiere; esperaGesto = false;
    pon(localStorage, CLAVE, quiere ? '1' : '0');
    pinta(); ajusta();
  });
  const gesto = e => {
    if (!esperaGesto || boton.contains(e.target)) return;
    esperaGesto = false; ajusta();
  };
  document.addEventListener('pointerup', gesto, true);
  document.addEventListener('keydown', gesto, true);
  document.addEventListener('visibilitychange', ajusta);
  if (sala) new MutationObserver(ajusta).observe(sala, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('pagehide', () => { if (audio && audio.currentTime > 0) pon(sessionStorage, SITIO, String(audio.currentTime)); });
  addEventListener('pageshow', e => { if (e.persisted) ajusta(); });
  pinta(); ajusta();
})();
