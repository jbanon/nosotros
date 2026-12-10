// Briska rascándose el culo contra el suelo: en un momento aleatorio (entre 2 y 8 minutos) cruza la pantalla por el medio, sentada en esa
// postura, avanzando a empujoncitos durante unos 8 segundos. No dice nada: solo pasa, y estorba (es un handicap de los juegos: sale también
// en plena partida, aunque no recibe toques). Dibujo en img/briska/rasca.webp (de tools/briskas/rasca.html).
// No sale en Juegos › Marrones («¿Tú qué harías?»): ahí se lee y se piensa.
// Prueba rápida: window.briskaRasca() o ?rasca=1 en la dirección.
(() => {
  if (window.briskaRasca) return;
  const MIN = 2 * 60 * 1000, MAX = 8 * 60 * 1000, CLAVE = 'briska-rasca-proxima';
  let activa = false, AC = null, ruido = null;

  // Sonido de rascarse: ráfagas cortas de ruido filtrado («frrrt-frrt»), una por empujón y con el balance según por dónde va.
  // Si el navegador aún no deja sonar (nadie ha tocado la página) o está el sonido de los juegos en mudo, no suena.
  function sonidoRasca(pan) {
    try {
      if (localStorage.getItem('gl-mudo') === '1') return;
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
      if (AC.state !== 'running') return;
      const t0 = AC.currentTime, n = 5;
      const fuente = AC.createBufferSource(); fuente.buffer = ruido; fuente.loop = true;
      const alto = AC.createBiquadFilter(); alto.type = 'highpass'; alto.frequency.value = 1400;
      const banda = AC.createBiquadFilter(); banda.type = 'bandpass'; banda.frequency.value = 2600 + Math.random() * 900; banda.Q.value = 0.9;
      const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t0);
      for (let i = 0; i < n; i++) { const t = t0 + i * 0.095 + Math.random() * 0.02; g.gain.linearRampToValueAtTime(0.5, t + 0.025); g.gain.linearRampToValueAtTime(0.08, t + 0.07); banda.frequency.setValueAtTime(2300 + Math.random() * 1500, t); }
      g.gain.linearRampToValueAtTime(0.0001, t0 + n * 0.095 + 0.08);
      let sal = g; if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); sal = p; }
      fuente.connect(alto); alto.connect(banda); banda.connect(g); sal.connect(AC.destination);
      fuente.start(t0); fuente.stop(t0 + n * 0.095 + 0.12);
    } catch { }
  }

  function lanza() {
    if (activa || document.hidden) return;
    if (/^\/juegos\/marrones/i.test(location.pathname)) return;   // en «¿Tú qué harías?» se piensa: Briska no cruza (Javier, 10-12-2026)
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch { }
    activa = true;
    const W = innerWidth, H = innerHeight, ancho = Math.min(180, Math.round(W * 0.44));
    const dir = Math.random() < 0.5 ? 1 : -1;   // 1: de izquierda a derecha (el dibujo mira a la derecha)
    const img = new Image(); img.src = '/img/briska/rasca.webp'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = `position:fixed;left:0;top:0;width:${ancho}px;height:auto;pointer-events:none;z-index:9000;will-change:transform;transform-origin:30% 96%;filter:drop-shadow(0 0 2px rgba(255,255,255,.6)) drop-shadow(0 6px 6px rgba(0,0,0,.3))`;
    const N = 8, T = 1.0, x0 = -ancho * 1.1, x1 = W + ancho * 0.1, paso = (x1 - x0) / N, total = N * T;
    const ease = u => u * u * (3 - 2 * u);
    let t0 = 0, raf = 0, ultN = -1;
    const frame = ahora => {
      if (!t0) t0 = ahora;
      const t = (ahora - t0) / 1000;
      if (t >= total) { img.remove(); activa = false; return; }
      const n = Math.floor(t / T), f = t / T - n, emp = f < 0.5 ? f / 0.5 : -1;   // medio segundo empujando y medio quieta
      const x = x0 + (n + (emp >= 0 ? ease(emp) : 1)) * paso;
      const e = emp >= 0 ? Math.sin(emp * Math.PI) : 0;
      const px = dir === 1 ? x : W - x - ancho;
      if (emp >= 0 && n !== ultN) { ultN = n; sonidoRasca((px + ancho / 2) / W * 2 - 1); }   // un «frrt-frrt» por empujón
      const tiembla = emp < 0 ? Math.sin(t * 40) * 0.8 : 0;
      img.style.transform = `translate(${px + tiembla}px,${-3 * e}px) scaleX(${dir}) rotate(${-4 * e}deg) scaleY(${1 - 0.04 * e})`;
      raf = requestAnimationFrame(frame);
    };
    img.style.transform = `translate(${dir === 1 ? x0 : W - x0 - ancho}px,0) scaleX(${dir})`;
    document.body.appendChild(img);
    const arranca = () => { img.style.top = Math.round(H / 2 - img.getBoundingClientRect().height / 2) + 'px'; raf = requestAnimationFrame(frame); };
    img.complete ? arranca() : (img.onload = arranca, img.onerror = () => { img.remove(); activa = false; });
  }

  // La hora de la próxima salida se guarda en el móvil (si no, cada cambio de página la reiniciaría): al azar entre 2 y 8 minutos
  const lee = () => { try { return +localStorage.getItem(CLAVE) || 0; } catch { return 0; } };
  const guarda = v => { try { localStorage.setItem(CLAVE, String(v)); } catch { } };
  function siguiente() {
    let cuando = lee();
    if (!cuando) { cuando = Date.now() + MIN + Math.random() * (MAX - MIN); guarda(cuando); }
    const espera = Math.max(4000, cuando - Date.now());   // si ya tocaba mientras estaba cerrada, sale a los pocos segundos
    setTimeout(() => {
      if (!document.hidden) { guarda(Date.now() + MIN + Math.random() * (MAX - MIN)); lanza(); }
      else guarda(Date.now() + 15000);   // pestaña oculta: lo vuelve a intentar enseguida
      siguiente();
    }, espera);
  }
  window.briskaRasca = lanza;
  siguiente();
  if (/[?&]rasca=1/.test(location.search)) setTimeout(lanza, 800);
})();
