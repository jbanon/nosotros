// «Alfombra voladora» (Briska por el mundo · Arabia): las reglas, sin dibujo ni DOM. Vale igual en el navegador
// (window.AlfombraMotor) y en node (tools/mundo/alfombra-sim.js). El recorrido sale de la semilla y no depende de cómo se
// vuele: misma semilla, mismos obstáculos en los mismos sitios (para el duelo).
//
// Briska va en una alfombra sobre el desierto. Con el dedo apoyado la alfombra sube; al soltarlo, baja. Hay torres que salen
// de abajo, faroles que cuelgan de arriba, halcones que van y vienen, dátiles que coger y, de vez en cuando, una lámpara: quien
// la lleva aguanta un golpe. No hay final: cada vez más deprisa y con los huecos más justos.
(function (raiz) {
  const AJ = {
    W: 360, H: 600, X: 92, DT: 1 / 60,
    SUELO: 556, TECHO: 0,                     // la arena está en 556; por arriba no se choca, se frena
    SUBE: 760, BAJA: 620, VMAX: 300,          // aceleraciones con y sin el dedo, y tope de velocidad vertical
    RX: 27, RY: 14,                           // lo que ocupa la alfombra con Briska, para los golpes (algo menos que el dibujo)
    VEL: 132, VEL_MAX: 232, VEL_SUBE: 2.0,    // velocidad de avance: inicial, tope y lo que gana por cada 100 m
    PASO: 250,                                // distancia entre obstáculos
    PX_METRO: 10,
    PUNTOS_DATIL: 10,
    GRACIA: 1.4,                              // segundos sin golpes tras gastar la lámpara
  };
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // mulberry32: el azar del recorrido, todo de la semilla
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const metros = st => Math.floor(st.x / AJ.PX_METRO);
  const puntos = st => metros(st) + st.datiles * AJ.PUNTOS_DATIL;
  /** Velocidad de avance según lo recorrido. */
  const velocidad = m => Math.min(AJ.VEL_MAX, AJ.VEL + m / 100 * AJ.VEL_SUBE * 6);
  /** Alto del hueco del obstáculo número n: empieza muy ancho y se va cerrando. */
  const hueco = n => Math.max(158, 250 - n * 3);

  /** Pone el siguiente obstáculo del recorrido (y lo que haya que coger antes). */
  function nuevo(st) {
    const n = st.n++, x = st.proximo, alto = hueco(n);
    // el centro del hueco se mueve como mucho lo que da tiempo a subir o bajar entre uno y otro
    const salto = Math.min(150, 60 + n * 6);
    const min = 40 + alto / 2, max = AJ.SUELO - 26 - alto / 2;
    const centro = lim(st.centro + (azar(st) * 2 - 1) * salto, min, max);
    const r = azar(st);
    let tipo = n < 2 ? 'torre' : r < .34 ? 'puerta' : r < .57 ? 'torre' : r < .8 ? 'farol' : 'halcon';
    const o = { n, x, tipo, centro, pasado: false };
    if (tipo === 'puerta') { o.ancho = 52; o.arriba = centro - alto / 2; o.abajo = centro + alto / 2; }
    else if (tipo === 'torre') { o.ancho = 52; o.arriba = 0; o.abajo = lim(centro + alto / 2 - 20, 250, AJ.SUELO - 60); o.centro = o.abajo - alto / 2; }
    else if (tipo === 'farol') { o.ancho = 46; o.abajo = AJ.H; o.arriba = lim(centro - alto / 2 + 20, 90, 330); o.centro = o.arriba + alto / 2; }
    else { o.ancho = 40; o.radio = 17; o.base = centro; o.amp = Math.min(70, 20 + n * 2); o.fase = azar(st) * Math.PI * 2; o.y = centro; }
    st.obs.push(o);
    // dátiles en el hueco, a medio camino hacia este obstáculo: marcan por dónde ir
    if (n > 0 && azar(st) < .7) {
      const cy = (st.centro + o.centro) / 2;
      for (let i = -1; i <= 1; i++) st.cosas.push({ k: 'datil', x: x - AJ.PASO / 2 + i * 26, y: lim(cy - Math.abs(i) * 8, 40, AJ.SUELO - 40) });
    }
    if (n > 4 && n % 11 === 5) st.cosas.push({ k: 'lampara', x: x + AJ.PASO * .32, y: lim(o.centro + (azar(st) * 2 - 1) * 60, 60, AJ.SUELO - 60) });
    st.centro = o.centro;
    st.proximo += AJ.PASO + Math.floor(azar(st) * 60);
  }

  function crear(op = {}) {
    const st = {
      semilla: (op.semilla ?? 1) | 0, t: 0, x: 0, y: 300, vy: 0, n: 0, proximo: AJ.W + 140, centro: 300,
      obs: [], cosas: [], datiles: 0, lampara: false, gracia: 0, rafaga: 0, estado: 'espera', causa: null, ev: [], usadas: 0,
    };
    st.rng = st.semilla;
    rellena(st);
    return st;
  }
  function rellena(st) { while (st.proximo < st.x + AJ.W * 2) nuevo(st); }

  /** Distancia al cuadrado, ya escalada a la elipse de la alfombra, entre su centro y un rectángulo. */
  function toca(cx, cy, x0, y0, x1, y1) {
    const dx = (lim(cx, x0, x1) - cx) / AJ.RX, dy = (lim(cy, y0, y1) - cy) / AJ.RY;
    return dx * dx + dy * dy < 1;
  }
  /** Con qué choca la alfombra en la altura y (con el mundo como está ahora), o null. */
  function golpe(st, y) {
    if (y + AJ.RY >= AJ.SUELO) return { causa: 'arena' };
    for (const o of st.obs) {
      const x = o.x - st.x + AJ.X;
      if (x - o.ancho / 2 > AJ.X + AJ.RX || x + o.ancho / 2 < AJ.X - AJ.RX) continue;
      if (o.tipo === 'halcon') {
        const dx = (x - AJ.X) / (AJ.RX + o.radio), dy = (o.y - y) / (AJ.RY + o.radio * .7);
        if (dx * dx + dy * dy < 1) return { causa: 'halcon', o };
      } else {
        if (o.arriba > 0 && toca(AJ.X, y, x - o.ancho / 2, -200, x + o.ancho / 2, o.arriba)) return { causa: 'farol', o };
        if (o.abajo < AJ.H && toca(AJ.X, y, x - o.ancho / 2, o.abajo, x + o.ancho / 2, AJ.H)) return { causa: 'torre', o };
      }
    }
    return null;
  }

  /** Un tic de 1/60 s. `m.sube`: el dedo está apoyado. Los sucesos quedan en st.ev. */
  function paso(st, m) {
    st.ev.length = 0;
    const sube = !!(m && m.sube);
    if (st.estado === 'espera') { if (!sube) return st; st.estado = 'volando'; }
    if (st.estado !== 'volando') return st;
    const dt = AJ.DT; st.t += dt;
    if (st.gracia > 0) st.gracia = Math.max(0, st.gracia - dt);
    let a = sube ? -AJ.SUBE : AJ.BAJA;
    if (st.rafaga > 0) { st.rafaga = Math.max(0, st.rafaga - dt); a += 420; }   // el viento del duelo empuja hacia abajo
    st.vy = lim(st.vy + a * dt, -AJ.VMAX, AJ.VMAX);
    st.y += st.vy * dt;
    if (st.y - AJ.RY < AJ.TECHO) { st.y = AJ.TECHO + AJ.RY; st.vy = 0; }
    st.x += velocidad(metros(st)) * dt;
    for (const o of st.obs) if (o.tipo === 'halcon') o.y = o.base + Math.sin(o.fase + st.t * 2.1) * o.amp;

    for (const c of st.cosas) {
      if (c.cogida) continue;
      const dx = (c.x - st.x) / (AJ.RX + 12), dy = (c.y - st.y) / (AJ.RY + 18);
      if (dx * dx + dy * dy >= 1) continue;
      c.cogida = true;
      if (c.k === 'datil') { st.datiles++; st.ev.push({ k: 'datil', c }); }
      else { st.lampara = true; st.ev.push({ k: 'lampara', c }); }
    }
    for (const o of st.obs) if (!o.pasado && o.x + o.ancho / 2 < st.x - AJ.RX) { o.pasado = true; st.ev.push({ k: 'pasado', o }); }

    if (st.y + AJ.RY >= AJ.SUELO && (st.lampara || st.gracia > 0)) {   // con lámpara, la arena te rebota
      st.y = AJ.SUELO - AJ.RY - 1; st.vy = -AJ.VMAX * .8;
      if (st.gracia <= 0) gasta(st);
    } else if (st.gracia <= 0) {
      const g = golpe(st, st.y);
      if (g) {
        if (st.lampara) gasta(st);
        else { st.estado = 'caida'; st.causa = g.causa; st.ev.push({ k: 'golpe', causa: g.causa }); }
      }
    }
    st.obs = st.obs.filter(o => o.x - st.x + AJ.X > -80);
    st.cosas = st.cosas.filter(c => !c.cogida && c.x - st.x + AJ.X > -30);
    rellena(st);
    return st;
  }
  function gasta(st) { st.lampara = false; st.usadas++; st.gracia = AJ.GRACIA; st.ev.push({ k: 'genio' }); }
  /** El viento desde fuera (el duelo): empuja hacia abajo `seg` segundos. */
  function rafaga(st, seg) { if (st.estado === 'volando') st.rafaga = Math.max(st.rafaga, seg); }

  const api = { AJ, crear, paso, rafaga, metros, puntos, velocidad, hueco, golpe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.AlfombraMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
