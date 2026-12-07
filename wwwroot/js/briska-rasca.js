// Briska rascándose el culo contra el suelo: cada 5 minutos (en punto, para que toda la casa la vea a la vez) cruza la pantalla por
// el medio, sentada en esa postura, avanzando a empujoncitos. Sin más: es un dibujo al estilo BriskaBird (img/briska/rasca.webp,
// de tools/briskas/rasca.html: silueta y luces de un cartoon de referencia, en 4 tonos y con trazo grueso, más la cabeza habitual). Sale también durante las partidas; no recibe toques.
// Prueba rápida: window.briskaRasca() o ?rasca=1 en la dirección.
(() => {
  if (window.briskaRasca) return;
  const CADA = 5 * 60 * 1000;
  let activa = false;

  function lanza() {
    if (activa || document.hidden) return;
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch { }
    activa = true;
    const W = innerWidth, H = innerHeight, ancho = Math.min(130, Math.round(W * 0.32));
    const dir = Math.random() < 0.5 ? 1 : -1;   // 1: de izquierda a derecha (el dibujo mira a la derecha)
    const img = new Image(); img.src = '/img/briska/rasca.webp'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = `position:fixed;left:0;top:0;width:${ancho}px;height:auto;pointer-events:none;z-index:9000;will-change:transform;transform-origin:30% 96%;filter:drop-shadow(0 0 2px rgba(255,255,255,.6)) drop-shadow(0 6px 6px rgba(0,0,0,.3))`;
    const N = 14, T = 1.0, x0 = -ancho * 1.1, x1 = W + ancho * 0.1, paso = (x1 - x0) / N, total = N * T;
    const ease = u => u * u * (3 - 2 * u);
    let t0 = 0, raf = 0;
    const frame = ahora => {
      if (!t0) t0 = ahora;
      const t = (ahora - t0) / 1000;
      if (t >= total) { img.remove(); activa = false; return; }
      const n = Math.floor(t / T), f = t / T - n, emp = f < 0.5 ? f / 0.5 : -1;   // medio segundo empujando y medio quieta
      const x = x0 + (n + (emp >= 0 ? ease(emp) : 1)) * paso;
      const e = emp >= 0 ? Math.sin(emp * Math.PI) : 0;
      const px = dir === 1 ? x : W - x - ancho;
      const tiembla = emp < 0 ? Math.sin(t * 40) * 0.8 : 0;
      img.style.transform = `translate(${px + tiembla}px,${-3 * e}px) scaleX(${dir}) rotate(${-4 * e}deg) scaleY(${1 - 0.04 * e})`;
      raf = requestAnimationFrame(frame);
    };
    img.style.transform = `translate(${dir === 1 ? x0 : W - x0 - ancho}px,0) scaleX(${dir})`;
    document.body.appendChild(img);
    const arranca = () => { img.style.top = Math.round(H / 2 - img.getBoundingClientRect().height / 2) + 'px'; raf = requestAnimationFrame(frame); };
    img.complete ? arranca() : (img.onload = arranca, img.onerror = () => { img.remove(); activa = false; });
  }

  function siguiente() { setTimeout(() => { lanza(); siguiente(); }, CADA - (Date.now() % CADA) + 50); }
  window.briskaRasca = lanza;
  siguiente();
  if (/[?&]rasca=1/.test(location.search)) setTimeout(lanza, 800);
})();
