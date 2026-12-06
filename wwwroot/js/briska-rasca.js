// Briska rascándose el culo contra el suelo: cada 5 minutos (en punto, para que toda la casa la vea a la vez) cruza la pantalla
// sentada, empujándose a trompicones con las patas delanteras, polvo y «¡ñic!». A mitad de camino se para y suelta una frase.
// Cuerpo: dibujo cartoon recortado (img/briska/rasca-cuerpo.webp, mira a la izquierda) + la cabeza de siempre (img/briska/cabeza.png).
// No estorba: no recibe toques. Prueba rápida: window.briskaRasca() o ?rasca=1 en la dirección.
(() => {
  if (window.briskaRasca) return;
  const CADA = 5 * 60 * 1000;
  const FRASES = ['¿Qué miras? 😌', 'Ahhh… qué alivio', 'Pica, pica, pica…', 'Cinco minutitos más', 'Esto es cosa de pulgas', 'Sin mirar, ¿eh?', 'Fisioterapia canina', 'Hoy toca alfombra'];
  const ONOMAT = ['¡ñic!', '¡ñac!', '¡ñiiic!', '¡frrt!', '¡ñec!'];
  let activa = false;
  const VW = 500, VH = 540, VY = -150;   // caja del dibujo (el cuerpo mide 397×370 y la cabeza sobresale por arriba)

  // El cuerpo mira a la izquierda. La pata levantada (a la izquierda) es una copia recortada que se mueve; el resto, un recorte con hueco.
  const SVG = `<svg viewBox="0 ${VY} ${VW} ${VH}" width="100%" aria-hidden="true" style="overflow:visible;display:block">
    <defs>
      <clipPath id="br-sin-pata"><path clip-rule="evenodd" d="M-20,-200 H520 V420 H-20 Z M-20,195 H128 V305 H-20 Z"/></clipPath>
      <clipPath id="br-solo-pata"><rect x="-20" y="195" width="148" height="110"/></clipPath>
    </defs>
    <ellipse cx="205" cy="368" rx="200" ry="10" fill="rgba(0,0,0,.22)"/>
    <g id="br-cuerpo">
      <g id="br-cola"><path d="M392,330 C430,344 470,340 500,316" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round"/><path d="M392,330 C430,344 470,340 500,316" fill="none" stroke="#2b2b30" stroke-width="13" stroke-linecap="round"/></g>
      <image href="/img/briska/rasca-cuerpo.webp" width="397" height="370" clip-path="url(#br-sin-pata)"/>
      <g id="br-pata"><image href="/img/briska/rasca-cuerpo.webp" width="397" height="370" clip-path="url(#br-solo-pata)"/></g>
      <g id="br-cabeza"><g transform="translate(262,-132) scale(-.98,.98)">
        <image href="/img/briska/cabeza.png" width="240" height="200"/>
        <g id="br-lengua"><path d="M168,136 C166,160 176,172 186,164 C194,156 192,144 188,132 Z" fill="#fb7185" stroke="#151515" stroke-width="4" stroke-linejoin="round"/><path d="M179,138 L180,156" stroke="#be123c" stroke-width="2.5" stroke-linecap="round"/></g>
      </g></g>
    </g>
    <g id="br-polvo"></g>
  </svg>`;

  function lanza() {
    if (activa || document.hidden || document.body.classList.contains('gl-jugando') || document.querySelector('.dado-capa, .pp-pantalla:not([hidden])')) return;
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch { }
    activa = true;
    const W = innerWidth, ancho = Math.min(120, Math.round(W * 0.3)), k = ancho / VW, alto = VH * k;
    const nav = document.querySelector('nav.barra'), navH = nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0;
    const suelo = navH + 6;
    const dir = Math.random() < 0.5 ? 1 : -1;   // 1: de izquierda a derecha (el dibujo mira a la izquierda: se voltea)
    const raiz = document.createElement('div');
    raiz.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:70;overflow:hidden';
    const rastro = document.createElement('div');
    rastro.style.cssText = `position:absolute;bottom:${suelo + 2}px;height:${Math.max(3, 8 * k)}px;border-radius:4px;background:rgba(60,40,20,.22);width:0;transition:opacity 1.2s`;
    const dog = document.createElement('div');
    dog.style.cssText = `position:absolute;bottom:${suelo - (VH + VY - 372) * k}px;left:0;width:${ancho}px;will-change:transform`;
    dog.innerHTML = `<div style="transform:scaleX(${-dir});filter:drop-shadow(0 0 2px rgba(255,255,255,.7)) drop-shadow(0 3px 4px rgba(0,0,0,.3))">${SVG}</div>`;
    const globo = document.createElement('div');
    globo.style.cssText = `position:absolute;bottom:${suelo + alto * 0.95}px;left:0;max-width:210px;padding:8px 14px;border-radius:16px;background:#fff;color:#1f2937;font:800 15px/1.2 system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.28);opacity:0;transition:opacity .25s;white-space:nowrap`;
    globo.textContent = FRASES[Math.floor(Math.random() * FRASES.length)];
    raiz.append(rastro, dog, globo); document.body.appendChild(raiz);
    const $ = id => dog.querySelector('#' + id);
    const el = { cuerpo: $('br-cuerpo'), cola: $('br-cola'), cabeza: $('br-cabeza'), pata: $('br-pata'), lengua: $('br-lengua'), polvo: $('br-polvo') };

    // El recorrido: N empujoncitos de 1 s (0,5 s empujando y 0,5 s quieta); en el PARA-ésimo, parada con frase
    const N = 16, PARA = 7, T = 1.0, DESCANSO = 2.4;
    const x0 = -ancho * 0.9, x1 = W - ancho * 0.1, paso = (x1 - x0) / N;
    const total = N * T + DESCANSO;
    let particulas = [], ultimoEmp = -1, t0 = performance.now(), ondas = [];
    const ease = u => u * u * (3 - 2 * u);

    function pos(t) {
      const tm = PARA * T;
      let ts = t, parada = false;
      if (t > tm && t < tm + DESCANSO) { ts = tm; parada = true; }
      else if (t >= tm + DESCANSO) ts = t - DESCANSO;
      const n = Math.min(N - 1, Math.floor(ts / T)), f = ts / T - n;
      const emp = f < 0.5 ? f / 0.5 : -1;
      const dist = n + (f < 0.5 ? ease(f / 0.5) : 1);
      return { x: x0 + (ts >= N * T ? N : dist) * paso, emp, parada, n };
    }

    function frame(ahora) {
      const t = (ahora - t0) / 1000;
      if (t >= total) { fin(); return; }
      const { x, emp, parada, n } = pos(t);
      const px = dir === 1 ? x : W - x - ancho;   // en pantalla
      dog.style.transform = `translate(${px}px,0)`;
      const a = dir === 1 ? x0 + ancho * 0.15 : W - x0 - ancho * 0.85, b = px + (dir === 1 ? ancho * 0.28 : ancho * 0.72);
      rastro.style.left = Math.min(a, b) + 'px'; rastro.style.width = Math.abs(b - a) + 'px';
      // un movimiento pequeño: al empujar se inclina un poco hacia delante y vuelve; quieta, tiembla de gusto
      const e = emp < 0 ? 0 : Math.sin(emp * Math.PI);
      const tiembla = emp < 0 ? Math.sin(t * 38) * (parada ? 1.6 : 0.7) : 0;
      el.cuerpo.setAttribute('transform', `translate(${tiembla},${-2 * e}) rotate(${3.2 * e + (parada ? Math.sin(t * 6) * 1 : 0)} 330 368)`);
      el.cola.setAttribute('transform', `rotate(${Math.sin(t * (parada ? 24 : 12)) * (parada ? 16 : 8)} 392 330)`);
      el.cabeza.setAttribute('transform', `rotate(${(parada ? Math.sin(t * 4) * 4 : -2.5 * e + Math.sin(t * 7) * 1.5)} 200 -20)`);
      el.lengua.setAttribute('transform', `translate(0,${Math.sin(t * 14) * 2}) rotate(${Math.sin(t * 11) * 5} 180 134)`);
      // la patita levantada se menea sin parar (más al empujar)
      el.pata.setAttribute('transform', `rotate(${Math.sin(t * (emp < 0 ? 8 : 14)) * (emp < 0 ? 4 : 8)} 118 262)`);
      // al arrancar cada empujón: nube de polvo y onomatopeya, detrás (a la derecha del dibujo)
      if (emp >= 0 && n !== ultimoEmp && !parada) {
        ultimoEmp = n;
        for (let i = 0; i < 4; i++) particulas.push({ x: 330 + Math.random() * 50, y: 362, vx: 30 + Math.random() * 60, vy: -(20 + Math.random() * 40), r: 7 + Math.random() * 9, v: 0 });
        ondas.push({ txt: ONOMAT[Math.floor(Math.random() * ONOMAT.length)], x: 380 + Math.random() * 30, y: 300, v: 0 });
      }
      let svgp = '';
      for (const p of particulas) { p.v += 1 / 60; p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 12 / 60; p.r += 0.12; svgp += `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#d6c7a8" opacity="${Math.max(0, 0.75 - p.v * 1.1)}"/>`; }
      particulas = particulas.filter(p => p.v < 0.7);
      for (const o of ondas) { o.v += 1 / 60; svgp += `<text text-anchor="middle" font-size="32" font-weight="900" font-family="system-ui,sans-serif" fill="#fde047" stroke="#7c2d12" stroke-width="3" paint-order="stroke" opacity="${Math.max(0, 1 - o.v * 1.1)}" transform="translate(${o.x + o.v * 30},${o.y - o.v * 36}) scale(${-dir},1) rotate(${-12 * -dir})">${o.txt}</text>`; }
      ondas = ondas.filter(o => o.v < 0.9);
      el.polvo.innerHTML = svgp;
      globo.style.opacity = parada ? 1 : 0;
      globo.style.left = Math.max(8, Math.min(W - 220, px + ancho * 0.25)) + 'px';
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    function fin() { cancelAnimationFrame(raf); rastro.style.opacity = 0; setTimeout(() => { raiz.remove(); activa = false; }, 1300); dog.style.display = 'none'; globo.style.display = 'none'; }
  }

  function siguiente() { setTimeout(() => { lanza(); siguiente(); }, CADA - (Date.now() % CADA) + 50); }
  window.briskaRasca = lanza;
  siguiente();
  if (/[?&]rasca=1/.test(location.search)) setTimeout(lanza, 800);
})();
