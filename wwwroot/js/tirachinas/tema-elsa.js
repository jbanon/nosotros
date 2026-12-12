// Tirachinas · tema «Caos familiar»: noche con luna y capas de paralaje, materiales de viñeta, Elsa con el tirachinas
// gigante de madera (su caricatura) y las caras de los demás como rivales. Interfaz de un tema (la usa motor.js):
//   trazo                                   color del trazo grueso
//   manosEnReposo(lanzador) → {x, y}        dónde espera el proyectil (la bolsa) cuando nadie tira
//   redimensionar(V)                        al cambiar el tamaño
//   fondo(ctx, V)                           cielo, capas y suelo (V: X, Y, cam {x, s}, W, H, gy, t)
//   suelo(ctx, V, lista)                    plataformas fijas del nivel: cajas = tarima, con wArriba = montículo de tierra;
//                                           estilo "roca" = roca gris con grietas (caja o trapecio)
//   lanzador(ctx, V, L, dibujarProyectil)   L: { reposo, bolsa, cargado, salto, base } → { ancla } (punto para el bocadillo)
//   pieza(ctx, V, material, w, h, daño, forma?)  ya trasladado y girado al centro de la pieza (forma: tri, rampa, rampaI, hueco)
//   rival(ctx, V, p, r, ángulo, daño)       trasladado al centro, sin girar
//   globo(ctx, V, p, r) / colorGlobo(p)     globo trasladado a su centro (la cuerda la pinta el motor)
//   proyectil(ctx, tipo, r, ángulo, lw)     trasladado al centro
//   trozo(ctx, material, tamaño, lw)        trocito que sale volando al romperse
//   frases: { ko(quien), fallo(), ultimo(), gana(), pierde(), ay(), pum(), propina() }
//
//   Tirachinas.temaElsa({ elsa: url, gente: { slug: { nombre, color, cara } } }) → tema
(() => {
  'use strict';
  const T = window.Tirachinas;
  const TRAZO = '#160f22';
  const ok = im => im && im.complete && im.naturalWidth > 0;
  const carga = src => { const i = new Image(); if (src) i.src = src; return i; };
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const azar = a => a[Math.floor(Math.random() * a.length)];
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

  // Tiradores: recortes de sus caricaturas tirando de la goma (460 px de alto). Medidas en píxeles de la imagen: pies,
  // bolsa (donde agarran la goma), dónde se ve cada goma salir de las manos y la cabeza (para el bocadillo). alto = metros de
  // los pies a la coronilla. poder: lo que pasa al tocar la pantalla con el balón en el aire (ver fisica.js › PODERES).
  const TIRADORES = {
    elsa: { nombre: 'Elsa', alto: 2.45, pie: { x: 231, y: 452 }, bolsa: { x: 236, y: 164 }, gomaA: { x: 219, y: 148 }, gomaB: { x: 257, y: 153 }, cabeza: { x: 131, y: 28 }, poder: 'aceleron',
      frases: { inicio: '¡Esto es el Caos familiar!', gana: '¡Caos total!', pierde: '¡Mañana, revancha!', ultimo: '¡El último, a tope!', poder: '¡Acelerón!' } },
    aroa: { nombre: 'Aroa', alto: 2.25, pie: { x: 226, y: 448 }, bolsa: { x: 236, y: 171 }, gomaA: { x: 220, y: 160 }, gomaB: { x: 258, y: 165 }, cabeza: { x: 130, y: 30 }, poder: 'plomo',
      frases: { inicio: '¡Ahora tiro yo!', gana: '¡Lo sabía!', pierde: '¡Otra, otra!', ultimo: '¡Este no falla!', poder: '¡En picado!' } },
    naia: { nombre: 'Naia', alto: 2.5, pie: { x: 110, y: 449 }, bolsa: { x: 242, y: 207 }, gomaA: { x: 230, y: 197 }, gomaB: { x: 256, y: 203 }, cabeza: { x: 190, y: 22 }, poder: 'rebote',
      frases: { inicio: '¡Ahora verás!', gana: '¡Ni uno en pie!', pierde: '¡Casi!', ultimo: '¡Allá va el último!', poder: '¡Boing!' } },
    marcos: { nombre: 'Marcos', alto: 2.5, pie: { x: 94, y: 448 }, bolsa: { x: 219, y: 216 }, gomaA: { x: 207, y: 206 }, gomaB: { x: 233, y: 212 }, cabeza: { x: 190, y: 20 }, poder: 'triple',
      frases: { inicio: '¡Triple desde mi casa!', gana: '¡Canasta!', pierde: '¡Tiempo muerto!', ultimo: '¡Último cuarto!', poder: '¡Triple!' } },
    miranda: { nombre: 'Miranda', alto: 2.4, pie: { x: 126, y: 446 }, bolsa: { x: 253, y: 169 }, gomaA: { x: 241, y: 160 }, gomaB: { x: 267, y: 166 }, cabeza: { x: 190, y: 16 }, poder: 'gigante',
      frases: { inicio: '¡Me toca a mí!', gana: '¡Qué arte!', pierde: '¡Revancha ya!', ultimo: '¡Con estilo!', poder: '¡Balón gigante!' } },
  };
  const SOBRE = .3;  // el balón asoma por encima de las manos

  T.tiradores = TIRADORES;
  T.temaElsa = function ({ tiradores, gente }) {
    const IMGS = {}; for (const [k, u] of Object.entries(tiradores || {})) IMGS[k] = carga(u);
    let quien = 'elsa', SPR = TIRADORES.elsa;
    const medidas = () => { const PXM = (SPR.pie.y) / SPR.alto, MANO = { x: (SPR.bolsa.x - SPR.pie.x) / PXM, y: (SPR.pie.y - SPR.bolsa.y) / PXM }; return { PXM, MANO, LMANO: Math.hypot(MANO.x, MANO.y) }; };
    let M = medidas();
    const GENTE = {}; for (const [k, g] of Object.entries(gente || {})) GENTE[k] = { ...g, img: carga(g.cara) };
    let cielo = null;

    // ---------- Fondo ----------
    const ESTRELLITAS = Array.from({ length: 110 }, (_, i) => ({ u: hash(i), v: hash(i + 500) ** 1.4 * .8, r: .6 + hash(i + 900) * 1.3, f: hash(i + 1300) * 6 }));
    function pintarCielo(V) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cielo = document.createElement('canvas'); cielo.width = Math.round(V.W * dpr); cielo.height = Math.round(V.H * dpr);
      const c = cielo.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, V.gy);
      g.addColorStop(0, '#070a22'); g.addColorStop(.45, '#151745'); g.addColorStop(.8, '#2e2158'); g.addColorStop(1, '#5a2d55');
      c.fillStyle = g; c.fillRect(0, 0, V.W, V.H);
      const h = c.createRadialGradient(V.W * .3, V.gy, 10, V.W * .3, V.gy, Math.max(V.W, V.H) * .8);
      h.addColorStop(0, '#ff9a5c40'); h.addColorStop(.4, '#ff7a5c18'); h.addColorStop(1, '#ff7a5c00');
      c.fillStyle = h; c.fillRect(0, 0, V.W, V.H);
    }
    function fondo(c, V) {
      const { W, H, gy, cam } = V;
      if (!cielo) pintarCielo(V);
      c.drawImage(cielo, 0, 0, W, H);
      const off = -cam.x * cam.s * .02;
      for (const e of ESTRELLITAS) {
        const x = ((e.u * W * 1.2 + off) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, y = e.v * gy;
        c.globalAlpha = .45 + .55 * Math.abs(Math.sin(V.t * 1.3 + e.f)); c.fillStyle = e.r > 1.6 ? '#fff4d6' : '#dfe6ff';
        c.beginPath(); c.arc(x, y, e.r, 0, 7); c.fill();
        if (e.r > 1.75) { c.fillRect(x - e.r * 2.2, y - .4, e.r * 4.4, .8); c.fillRect(x - .4, y - e.r * 2.2, .8, e.r * 4.4); }
      }
      c.globalAlpha = 1;
      // luna
      const lr = Math.min(W, H) * .085, lx = W * .76 - cam.x * cam.s * .03, ly = Math.min(H * .2, gy * .3);
      let g = c.createRadialGradient(lx, ly, lr * .8, lx, ly, lr * 3.2);
      g.addColorStop(0, '#fff2c455'); g.addColorStop(1, '#fff2c400'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, lr * 3.2, 0, 7); c.fill();
      g = c.createRadialGradient(lx - lr * .3, ly - lr * .3, lr * .1, lx, ly, lr); g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#f3dc9a');
      c.fillStyle = g; c.beginPath(); c.arc(lx, ly, lr, 0, 7); c.fill();
      c.fillStyle = '#d9bf7a66';
      [[.3, -.2, .2], [-.35, .25, .14], [.1, .45, .1], [-.2, -.4, .09]].forEach(([a, b, r]) => { c.beginPath(); c.arc(lx + a * lr, ly + b * lr, r * lr, 0, 7); c.fill(); });
      c.lineWidth = Math.max(2, lr * .06); c.strokeStyle = TRAZO; c.beginPath(); c.arc(lx, ly, lr, 0, 7); c.stroke();
      colinas(c, V, .12, .5, '#241c4a', '#3b2f6a', x => 7 + 2.6 * Math.sin(x * .09) + 1.6 * Math.sin(x * .23 + 1.3));
      colinas(c, V, .25, .6, '#1d1840', '#30285c', x => 4.2 + 1.6 * Math.sin(x * .15 + 2) + .9 * Math.sin(x * .41));
      casas(c, V, .42, .72);
      arboles(c, V, .68, .88);
      // suelo: césped de noche
      g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#22402c'); g.addColorStop(1, '#14261b');
      c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
      c.fillStyle = '#3f7a4c'; c.fillRect(0, gy - 1, W, Math.max(3, cam.s * .1));
      c.strokeStyle = '#2f5e3a'; c.lineWidth = Math.max(1.5, cam.s * .04); c.lineCap = 'round';
      const i0 = Math.floor((cam.x - W / 2 / cam.s) / .9) - 1, i1 = Math.ceil((cam.x + W / 2 / cam.s) / .9) + 1;
      for (let i = i0; i <= i1; i++) {
        const sx = V.X(i * .9 + hash(i) * .5), hh = (.12 + hash(i + 7) * .14) * cam.s;
        c.beginPath(); c.moveTo(sx - hh * .3, gy); c.lineTo(sx - hh * .45, gy - hh); c.moveTo(sx, gy); c.lineTo(sx + hh * .1, gy - hh * 1.2); c.moveTo(sx + hh * .3, gy); c.lineTo(sx + hh * .6, gy - hh * .9); c.stroke();
      }
      c.strokeStyle = TRAZO; c.lineWidth = Math.max(2, cam.s * .05); c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
    }
    // Una capa lejana se mueve f veces lo que la cámara y se ve z veces más pequeña.
    const capaX = (V, wx, f, z) => V.W / 2 + (wx - V.cam.x * f) * V.cam.s * z;
    function colinas(c, V, f, z, color, borde, alto) {
      const sz = V.cam.s * z, base = V.gy - V.H * .02 * (1 - f);
      c.beginPath(); c.moveTo(0, V.H);
      for (let sx = -10; sx <= V.W + 10; sx += 8) c.lineTo(sx, base - alto((sx - V.W / 2) / sz + V.cam.x * f) * sz);
      c.lineTo(V.W + 10, V.H); c.closePath(); c.fillStyle = color; c.fill();
      c.lineWidth = Math.max(1.5, sz * .05); c.strokeStyle = borde; c.stroke();
    }
    function casas(c, V, f, z) {
      const sz = V.cam.s * z, base = V.gy - V.H * .01, paso = 4.2;
      const wx0 = (-V.W / 2) / sz + V.cam.x * f, wx1 = (V.W / 2) / sz + V.cam.x * f;
      for (let i = Math.floor(wx0 / paso) - 1; i <= Math.ceil(wx1 / paso) + 1; i++) {
        const x = capaX(V, i * paso + hash(i + 40) * 1.2, f, z);
        if (hash(i * 3.1) < .2) { // farola con su luz cálida
          const ht = 3.4 * sz, g = c.createRadialGradient(x, base - ht, 2, x, base - ht, sz * 2.6);
          g.addColorStop(0, '#ffcf7a66'); g.addColorStop(1, '#ffcf7a00'); c.fillStyle = g; c.beginPath(); c.arc(x, base - ht, sz * 2.6, 0, 7); c.fill();
          c.fillStyle = '#120e26'; c.fillRect(x - sz * .07, base - ht, sz * .14, ht);
          c.fillStyle = '#ffdf96'; c.beginPath(); c.arc(x, base - ht, sz * .22, 0, 7); c.fill();
          continue;
        }
        const w = (2.4 + hash(i + 11) * 1.4) * sz, h = (2.6 + hash(i + 19) * 2.8) * sz, y = base - h;
        c.fillStyle = '#17132f'; c.fillRect(x, y, w, h);
        if (hash(i + 23) < .6) { c.beginPath(); c.moveTo(x - sz * .2, y); c.lineTo(x + w / 2, y - sz * 1.1); c.lineTo(x + w + sz * .2, y); c.closePath(); c.fill(); }
        else c.fillRect(x - sz * .1, y - sz * .15, w + sz * .2, sz * .2);
        if (hash(i + 29) < .5) c.fillRect(x + w * .7, y - sz * .9, sz * .35, sz * .9);
        const cols = Math.max(1, Math.floor(w / (sz * .9))), filas = Math.max(1, Math.floor(h / (sz * 1.1)));
        for (let a = 0; a < cols; a++) for (let b = 0; b < filas; b++) {
          const vx = x + (a + .5) * w / cols - sz * .2, vy = y + (b + .45) * h / filas - sz * .25;
          if (hash(i * 7 + a * 13 + b * 31) < .38) {
            const g = c.createRadialGradient(vx + sz * .2, vy + sz * .25, 1, vx + sz * .2, vy + sz * .25, sz * .9);
            g.addColorStop(0, '#ffc96a44'); g.addColorStop(1, '#ffc96a00'); c.fillStyle = g; c.fillRect(vx - sz * .7, vy - sz * .65, sz * 1.8, sz * 1.8);
            c.fillStyle = '#ffd27a';
          } else c.fillStyle = '#262049';
          c.fillRect(vx, vy, sz * .4, sz * .5);
        }
      }
    }
    function arboles(c, V, f, z) {
      const sz = V.cam.s * z, base = V.gy, paso = 5.5;
      const wx0 = (-V.W / 2) / sz + V.cam.x * f, wx1 = (V.W / 2) / sz + V.cam.x * f;
      c.fillStyle = '#0f0c22'; c.strokeStyle = '#2a2350'; c.lineWidth = Math.max(1.5, sz * .04);
      for (let i = Math.floor(wx0 / paso) - 1; i <= Math.ceil(wx1 / paso) + 1; i++) {
        if (hash(i + 101) < .35) continue;
        const x = capaX(V, i * paso + hash(i + 77) * 2, f, z), h = (2.4 + hash(i + 55) * 2) * sz, r = (1 + hash(i + 66) * .6) * sz;
        c.fillRect(x - sz * .12, base - h, sz * .24, h);
        c.beginPath(); c.arc(x, base - h, r, 0, 7); c.arc(x - r * .7, base - h + r * .45, r * .75, 0, 7); c.arc(x + r * .7, base - h + r * .4, r * .7, 0, 7); c.fill();
        c.beginPath(); c.arc(x, base - h, r, Math.PI * 1.05, Math.PI * 1.75); c.stroke();
      }
      c.beginPath();
      for (let sx = -20; sx <= V.W + 20; sx += 6) { const wx = (sx - V.W / 2) / sz + V.cam.x * f; c.lineTo(sx, base - (.35 + .25 * Math.abs(Math.sin(wx * 1.3))) * sz); }
      c.lineTo(V.W + 20, base + 2); c.lineTo(-20, base + 2); c.closePath(); c.fill();
    }

    // ---------- Lanzador: tirachinas gigante de madera y Elsa tirando ----------
    // Geometría relativa al punto de reposo de la goma (L.x, L.y).
    const geo = L => ({
      puntaA: { x: L.x - .5, y: L.y + .12 }, puntaB: { x: L.x + .5, y: L.y + .06 },
      horquilla: { x: L.x + .06, y: L.y - 1.0 }, base: { x: L.x + .15, y: 0 },
    });
    function poseElsa(L) {
      const { PXM, MANO, LMANO } = M;
      const T0 = { x: L.bolsa.x, y: L.bolsa.y - SOBRE };
      let k = 1, phi = 0, fx = T0.x - MANO.x, fy = 0;
      const d = T0.y;
      if (d >= LMANO * .9 && d <= LMANO * 1.08) k = d / LMANO;
      else if (d > LMANO * 1.08) { k = 1.08; fy = d - LMANO * k; }
      else { k = .9; const l = LMANO * k; phi = Math.acos(Math.max(-1, Math.min(1, d / l))); fx = T0.x + Math.sin(phi) * l; }
      fy += L.salto || 0;
      const aMundo = (px, py) => {
        const a = (px - SPR.pie.x) / PXM * k, b = (SPR.pie.y - py) / PXM * k;
        return { x: fx + a * Math.cos(phi) - b * Math.sin(phi), y: fy + a * Math.sin(phi) + b * Math.cos(phi) };
      };
      return { fx, fy, k, phi, gA: aMundo(SPR.gomaA.x, SPR.gomaA.y), gB: aMundo(SPR.gomaB.x, SPR.gomaB.y), ancla: aMundo(SPR.cabeza.x, SPR.cabeza.y) };
    }
    function palo(c, V, pts, ancho, lw) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      const s = V.cam.s;
      const camino = () => { c.beginPath(); c.moveTo(V.X(pts[0].x), V.Y(pts[0].y)); for (let i = 1; i < pts.length; i++) c.lineTo(V.X(pts[i].x), V.Y(pts[i].y)); };
      camino(); c.lineWidth = ancho * s + lw * 2; c.strokeStyle = TRAZO; c.stroke();
      camino(); c.lineWidth = ancho * s; c.strokeStyle = '#8b5a32'; c.stroke();
      c.save(); c.translate(-ancho * s * .2, 0); camino(); c.lineWidth = ancho * s * .32; c.strokeStyle = '#a8713f'; c.stroke(); c.restore();
      c.save(); c.translate(ancho * s * .22, 0); camino(); c.lineWidth = ancho * s * .2; c.strokeStyle = '#5f3a1c'; c.stroke(); c.restore();
    }
    function tirachinas(c, V, g, lw) {
      const s = V.cam.s, h = g.horquilla;
      [[g.base.x - .5, .32, -.25], [g.base.x + .43, .3, .3]].forEach(([x, hh, a]) => palo(c, V, [{ x, y: 0 }, { x: x + a * hh, y: hh }], .09, lw * .8));
      palo(c, V, [g.base, { x: g.base.x - .05, y: .8 }, h], .4, lw);
      palo(c, V, [h, { x: h.x - .31, y: h.y + .6 }, g.puntaA], .28, lw);
      palo(c, V, [h, { x: h.x + .29, y: h.y + .55 }, g.puntaB], .26, lw);
      c.strokeStyle = '#4b2c14'; c.lineWidth = lw * .6;
      [[g.base.x - .02, .5], [h.x - .24, h.y + .45]].forEach(([x, y]) => { c.beginPath(); c.ellipse(V.X(x), V.Y(y), s * .05, s * .09, 0, 0, 7); c.stroke(); });
      [g.puntaA, g.puntaB].forEach((p, i) => {
        const w = (i ? .26 : .28) * s;
        c.beginPath(); c.ellipse(V.X(p.x), V.Y(p.y), w * .55, w * .22, 0, 0, 7); c.fillStyle = '#c99a62'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.stroke();
        rr(c, V.X(p.x) - w * .62, V.Y(p.y - .22) - s * .09, w * 1.24, s * .2, s * .04); c.fillStyle = '#e3c58b'; c.fill(); c.stroke();
        c.strokeStyle = '#b8955a'; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(V.X(p.x) - w * .55, V.Y(p.y - .22)); c.lineTo(V.X(p.x) + w * .55, V.Y(p.y - .22)); c.stroke();
      });
    }
    function goma(c, V, punta, mano, lw) {
      const a = { x: punta.x, y: punta.y - .22 };
      const p = () => { c.beginPath(); c.moveTo(V.X(a.x), V.Y(a.y)); c.lineTo(V.X(mano.x), V.Y(mano.y)); };
      const ancho = (.13 - Math.min(1, Math.hypot(a.x - mano.x, a.y - mano.y) / 2.4) * .04) * V.cam.s;
      c.lineCap = 'round';
      p(); c.lineWidth = ancho + lw * 1.6; c.strokeStyle = TRAZO; c.stroke();
      p(); c.lineWidth = ancho; c.strokeStyle = '#d8b679'; c.stroke();
      p(); c.lineWidth = ancho * .3; c.strokeStyle = '#f1dcae'; c.stroke();
    }
    function lanzador(c, V0, L0, dibujarProyectil) {
      // Sobre una tarima (L.base > 0) se dibuja igual, todo subido esa altura.
      const b = L0.base || 0;
      const V = b ? { X: V0.X, Y: y => V0.Y(y + b), cam: V0.cam, W: V0.W, H: V0.H, gy: V0.gy, t: V0.t, lw: V0.lw } : V0;
      const L = b ? { ...L0, reposo: { ...L0.reposo, y: L0.reposo.y - b }, bolsa: { x: L0.bolsa.x, y: L0.bolsa.y - b } } : L0;
      const g = geo(L.reposo), pose = poseElsa(L), lw = V.lw;
      tirachinas(c, V, g, lw);
      goma(c, V, g.puntaB, pose.gB, lw);
      const im = IMGS[quien];
      if (ok(im)) {
        const e = V.cam.s / M.PXM * pose.k;
        c.save(); c.translate(V.X(pose.fx), V.Y(pose.fy)); c.rotate(-pose.phi); c.scale(e, e);
        c.drawImage(im, -SPR.pie.x, -SPR.pie.y);
        c.restore();
      }
      dibujarProyectil();
      goma(c, V, g.puntaA, pose.gA, lw);
      return { ancla: { x: pose.ancla.x, y: pose.ancla.y + b } };
    }

    // ---------- Suelo del nivel: tarimas (cajas) y montículos de tierra con césped (trapecios) ----------
    function suelo(c, V, lista) {
      const s = V.cam.s, lw = V.lw;
      for (const [x, y, w, h, wa, estilo] of lista) {
        if (estilo === 'roca') { roca(c, V, x, y, w, h, wa ?? w); continue; }
        if (wa == null) {
          // tarima de tablones sobre patas
          const x0 = V.X(x - w / 2), y0 = V.Y(y + h), ww = w * s, hh = h * s, tb = Math.min(hh, .3 * s);
          c.fillStyle = '#3a2440'; c.fillRect(x0 + ww * .06, y0 + tb, ww * .88, hh - tb);
          c.fillStyle = '#6b4226';
          for (const f of [.1, .5, .9]) { const px = x0 + ww * f - s * .12; c.fillRect(px, y0 + tb, s * .24, hh - tb); c.strokeStyle = TRAZO; c.lineWidth = lw * .8; c.strokeRect(px, y0 + tb, s * .24, hh - tb); }
          c.strokeStyle = '#6b4226'; c.lineWidth = Math.max(1.5, s * .07);
          c.beginPath(); c.moveTo(x0 + ww * .1, y0 + hh); c.lineTo(x0 + ww * .5, y0 + tb); c.lineTo(x0 + ww * .9, y0 + hh); c.stroke();
          rr(c, x0 - s * .05, y0, ww + s * .1, tb, s * .05); c.fillStyle = '#b0773f'; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
          c.strokeStyle = '#7d4f27'; c.lineWidth = lw * .5;
          for (let k = 1; k < Math.round(w / .7); k++) { const px = x0 + ww * k / Math.round(w / .7); c.beginPath(); c.moveTo(px, y0 + 2); c.lineTo(px, y0 + tb - 2); c.stroke(); }
          continue;
        }
        // montículo: tierra oscura con piedras, césped arriba
        const pts = [[x - w / 2, y], [x - wa / 2, y + h], [x + wa / 2, y + h], [x + w / 2, y]].map(([a, b]) => [V.X(a), V.Y(b)]);
        const camino = () => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); };
        camino();
        const g = c.createLinearGradient(0, pts[1][1], 0, pts[0][1]); g.addColorStop(0, '#5a3d33'); g.addColorStop(1, '#2e1f26');
        c.fillStyle = g; c.fill();
        c.save(); camino(); c.clip();
        for (let i = 0; i < Math.round(w * h * 1.4); i++) {
          const px = V.X(x + (hash(i + x * 7) - .5) * w), py = V.Y(y + hash(i * 3 + 11 + x) * h * .9), rr2 = (.12 + hash(i + 40) * .16) * s;
          c.fillStyle = i % 3 ? '#6e5148' : '#4a3a42'; c.beginPath(); c.ellipse(px, py, rr2 * 1.3, rr2, 0, 0, 7); c.fill();
        }
        c.restore();
        camino(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
        // césped
        const cg = Math.max(4, s * .22);
        c.beginPath(); c.moveTo(pts[1][0] - cg * .3, pts[1][1] - 1);
        c.lineTo(pts[2][0] + cg * .3, pts[2][1] - 1); c.lineTo(pts[2][0] + cg * .3 + (pts[3][0] - pts[2][0]) * .12, pts[2][1] + cg);
        c.lineTo(pts[1][0] - cg * .3 + (pts[0][0] - pts[1][0]) * .12, pts[1][1] + cg); c.closePath();
        c.fillStyle = '#3f7a4c'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.stroke();
        c.strokeStyle = '#2f5e3a'; c.lineWidth = Math.max(1.2, s * .035); c.lineCap = 'round';
        for (let t = x - wa / 2 + .3; t < x + wa / 2 - .2; t += .7) { const px = V.X(t), py = V.Y(y + h), hh = (.12 + hash(t * 9) * .12) * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px - hh * .3, py - hh); c.moveTo(px + hh * .3, py); c.lineTo(px + hh * .5, py - hh * .9); c.stroke(); }
      }
    }

    // Roca: trapecio (o caja) gris con bloques, grietas y un poco de musgo arriba.
    function roca(c, V, x, y, w, h, wa) {
      const s = V.cam.s, lw = V.lw;
      const pts = [[x - w / 2, y], [x - wa / 2, y + h], [x + wa / 2, y + h], [x + w / 2, y]].map(([a, b]) => [V.X(a), V.Y(b)]);
      const camino = () => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); };
      camino();
      const g = c.createLinearGradient(0, pts[1][1], 0, pts[0][1]); g.addColorStop(0, '#7d7890'); g.addColorStop(1, '#3d3850');
      c.fillStyle = g; c.fill();
      c.save(); camino(); c.clip();
      const n = Math.min(60, Math.round(w * h * 1.2) + 4);
      for (let i = 0; i < n; i++) {
        const px = V.X(x + (hash(i + x * 5) - .5) * w), py = V.Y(y + hash(i * 3 + 7 + x) * h), r2 = (.2 + hash(i + 21) * .3) * s;
        c.fillStyle = i % 3 ? '#6a6580' : '#8f8aa3'; c.beginPath(); c.ellipse(px, py, r2 * 1.4, r2, hash(i) * 2, 0, 7); c.fill();
      }
      c.strokeStyle = '#2a2638'; c.lineWidth = Math.max(1, lw * .5);
      for (let i = 0; i < Math.min(8, Math.round(h * 1.5)); i++) {
        const px = x + (hash(i * 9 + x) - .5) * wa * .8, py = y + h * (.15 + hash(i * 5 + 2) * .8);
        c.beginPath(); c.moveTo(V.X(px), V.Y(py)); c.lineTo(V.X(px + .2), V.Y(py - .35)); c.lineTo(V.X(px + .05), V.Y(py - .7)); c.stroke();
      }
      c.restore();
      camino(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      c.fillStyle = '#4f7a4c'; rr(c, pts[1][0], pts[1][1] - Math.max(2, s * .05), pts[2][0] - pts[1][0], Math.max(4, s * .14), s * .05); c.fill(); c.lineWidth = lw * .6; c.stroke();
    }

    // ---------- Materiales ----------
    function grietas(c, w, h, dano, lw, color = '#2b1606') {
      if (dano < .3) return;
      c.strokeStyle = color; c.lineWidth = lw * .5; c.lineCap = 'round';
      const l = w > h;
      c.beginPath();
      if (l) { c.moveTo(-w * .1, -h / 2); c.lineTo(-w * .04, -h * .05); c.lineTo(-w * .12, h * .2); c.lineTo(-w * .05, h / 2); }
      else { c.moveTo(-w / 2, -h * .1); c.lineTo(-w * .05, -h * .04); c.lineTo(w * .2, -h * .12); c.lineTo(w / 2, -h * .05); }
      c.stroke();
      if (dano > .6) { c.beginPath(); if (l) { c.moveTo(w * .25, -h / 2); c.lineTo(w * .2, 0); c.lineTo(w * .3, h / 2); } else { c.moveTo(-w / 2, h * .2); c.lineTo(0, h * .26); c.lineTo(w / 2, h * .18); } c.stroke(); }
    }
    const MATS = {
      madera(c, V, w, h, lw, dano) {
        const s = V.cam.s;
        rr(c, -w / 2, -h / 2, w, h, s * .04); c.fillStyle = '#c98a4b'; c.fill();
        c.save(); c.clip();
        const l = w > h;
        c.fillStyle = '#ffffff30'; l ? c.fillRect(-w / 2, -h / 2, w, h * .3) : c.fillRect(-w / 2, -h / 2, w * .3, h);
        c.fillStyle = '#3b1a0630'; l ? c.fillRect(-w / 2, h * .2, w, h * .3) : c.fillRect(w * .2, -h / 2, w * .3, h);
        c.strokeStyle = '#8f5a2c'; c.lineWidth = Math.max(1, lw * .4);
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          if (l) { c.moveTo(-w / 2, -h * .2 + i * h * .18); c.bezierCurveTo(-w * .2, -h * .35 + i * h * .2, w * .1, h * .05 + i * h * .1, w / 2, -h * .15 + i * h * .16); }
          else { c.moveTo(-w * .2 + i * w * .18, -h / 2); c.bezierCurveTo(-w * .35 + i * w * .2, -h * .2, w * .05 + i * w * .1, h * .1, -w * .15 + i * w * .16, h / 2); }
          c.stroke();
        }
        c.fillStyle = '#5e5a66';
        (l ? [[-.44, 0], [.44, 0]] : [[0, -.44], [0, .44]]).forEach(([a, b]) => { c.beginPath(); c.arc(w * a, h * b, Math.max(1.5, s * .04), 0, 7); c.fill(); });
        grietas(c, w, h, dano, lw);
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, s * .04); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      },
      cristal(c, V, w, h, lw, dano) {
        rr(c, -w / 2, -h / 2, w, h, V.cam.s * .03);
        const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#c9f3ffdd'); g.addColorStop(1, '#6cc6eebb');
        c.fillStyle = g; c.fill();
        c.save(); c.clip();
        const m = Math.max(w, h);
        c.strokeStyle = '#ffffffcc'; c.lineWidth = Math.max(1.5, lw * .6); c.beginPath(); c.moveTo(-w / 2 + m * .1, h / 2); c.lineTo(w / 2, -h / 2 + m * .1); c.stroke();
        c.lineWidth = Math.max(1, lw * .35); c.beginPath(); c.moveTo(-w / 2 + m * .3, h / 2); c.lineTo(w / 2, -h / 2 + m * .3); c.stroke();
        grietas(c, w, h, dano, lw, '#ffffff');
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, V.cam.s * .03); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      },
      ladrillo(c, V, w, h, lw, dano) {
        const s = V.cam.s;
        rr(c, -w / 2, -h / 2, w, h, s * .03); c.fillStyle = '#b5523a'; c.fill();
        c.save(); c.clip();
        const fila = Math.min(h, .25 * s), largo = .5 * s;
        c.strokeStyle = '#6e2a1c'; c.lineWidth = Math.max(1, lw * .45);
        for (let y = -h / 2, k = 0; y < h / 2; y += fila, k++) {
          c.fillStyle = k % 2 ? '#c0603f' : '#a9482f'; c.fillRect(-w / 2, y, w, fila);
          c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke();
          for (let x = -w / 2 + (k % 2 ? largo / 2 : 0); x < w / 2; x += largo) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + fila); c.stroke(); }
        }
        c.fillStyle = '#ffffff26'; c.fillRect(-w / 2, -h / 2, w, Math.min(h * .2, s * .08));
        grietas(c, w, h, dano, lw, '#2a0c06');
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, s * .03); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      },
      carton(c, V, w, h, lw, dano) {
        const s = V.cam.s;
        rr(c, -w / 2, -h / 2, w, h, s * .04); c.fillStyle = '#d6a064'; c.fill();
        c.save(); c.clip();
        c.fillStyle = '#2b123022'; c.fillRect(-w / 2, -h / 2, w * .22, h); c.fillRect(-w / 2, h / 2 - h * .16, w, h * .16);
        c.fillStyle = '#ecd29c'; c.fillRect(-w * .12, -h / 2, w * .24, h * .42);
        c.strokeStyle = '#a8743f'; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(-w / 2, -h * .08); c.lineTo(w / 2, -h * .08); c.stroke();
        c.strokeStyle = '#8a5a2e'; c.lineWidth = lw * .55; c.lineCap = 'round';
        [-.2, .05].forEach(dx => { c.beginPath(); c.moveTo(w * dx, h * .32); c.lineTo(w * dx, h * .08); c.moveTo(w * dx - w * .06, h * .15); c.lineTo(w * dx, h * .07); c.lineTo(w * dx + w * .06, h * .15); c.stroke(); });
        grietas(c, w, h, dano, lw);
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, s * .04); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      },
      piedra(c, V, w, h, lw, dano) {
        const s = V.cam.s;
        rr(c, -w / 2, -h / 2, w, h, s * .06); c.fillStyle = '#8d8aa0'; c.fill();
        c.save(); c.clip();
        c.fillStyle = '#ffffff2e'; c.fillRect(-w / 2, -h / 2, w, Math.min(h * .3, s * .1));
        c.fillStyle = '#2a223844'; c.fillRect(-w / 2, h / 2 - Math.min(h * .3, s * .1), w, Math.min(h * .3, s * .1));
        const n = Math.min(40, Math.max(2, Math.round(w * h / (s * s) * 12)));
        for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#6f6c84' : '#a9a6bb'; c.beginPath(); c.arc((hash(i + w * 13) - .5) * w * .9, (hash(i * 7 + h * 5) - .5) * h * .8, Math.max(1, s * (.03 + hash(i + 3) * .03)), 0, 7); c.fill(); }
        grietas(c, w, h, dano, lw, '#2a2238');
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, s * .06); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      },
      // Caja de petardos: roja, con banda amarilla, «PUM» y mechas asomando.
      petardos(c, V, w, h, lw, dano) {
        const s = V.cam.s, t = V.t || 0;
        rr(c, -w / 2, -h / 2, w, h, s * .05); c.fillStyle = '#d8323c'; c.fill();
        c.save(); c.clip();
        c.fillStyle = '#a81f2b'; c.fillRect(-w / 2, h * .25, w, h * .25);
        c.fillStyle = '#ffd23f'; c.fillRect(-w / 2, -h * .14, w, h * .3);
        c.fillStyle = '#ffffff40'; c.fillRect(-w / 2, -h / 2, w, h * .12);
        c.fillStyle = TRAZO; c.font = `${Math.max(7, Math.round(Math.min(w * .3, h * .25)))}px Bangers, Fredoka, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PUM!', 0, h * .02);
        // petardos asomando por arriba
        for (const f of [-.28, 0, .28]) {
          rr(c, w * f - w * .07, -h / 2 - 1, w * .14, h * .26, 2); c.fillStyle = f ? '#5ce1ff' : '#9dff6a'; c.fill(); c.lineWidth = lw * .5; c.strokeStyle = TRAZO; c.stroke();
        }
        grietas(c, w, h, dano, lw, '#3a0610');
        c.restore();
        rr(c, -w / 2, -h / 2, w, h, s * .05); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
        // mecha con chispa
        c.strokeStyle = '#3b2a1a'; c.lineWidth = Math.max(1.2, lw * .5); c.beginPath(); c.moveTo(0, -h / 2); c.quadraticCurveTo(w * .12, -h / 2 - s * .18, w * .05, -h / 2 - s * .3); c.stroke();
        const ch = s * (.07 + .04 * Math.abs(Math.sin(t * 17)));
        c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(w * .05, -h / 2 - s * .3, ch, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .05, -h / 2 - s * .3, ch * .45, 0, 7); c.fill();
      },
    };
    // Zapatilla de Elsa (objeto de propina): rosa, suela blanca, cordones y una estrella.
    MATS.zapatilla = (c, V, w, h, lw) => {
      const s = V.cam.s, x0 = -w / 2, y0 = -h / 2, suela = h * .24;
      c.beginPath();
      c.moveTo(x0 + w * .04, h / 2 - suela); c.lineTo(x0 + w * .04, y0 + h * .12); c.quadraticCurveTo(x0 + w * .2, y0, x0 + w * .36, y0 + h * .1);
      c.lineTo(x0 + w * .5, y0 + h * .36); c.quadraticCurveTo(x0 + w * .78, y0 + h * .38, x0 + w * .96, h / 2 - suela * 1.4); c.lineTo(x0 + w, h / 2 - suela); c.closePath();
      c.fillStyle = '#ff6fae'; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      rr(c, x0, h / 2 - suela, w, suela, suela * .45); c.fillStyle = '#fbf7ef'; c.fill(); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, lw * .45);
      for (let i = 0; i < 3; i++) { const px = x0 + w * (.3 + i * .08), py = y0 + h * (.2 + i * .1); c.beginPath(); c.moveTo(px - w * .05, py); c.lineTo(px + w * .05, py + h * .06); c.stroke(); }
      T.estrella?.(c, x0 + w * .68, y0 + h * .58, Math.min(w, h) * .14, 0);
      c.fillStyle = '#ffffff55'; c.beginPath(); c.ellipse(x0 + w * .2, y0 + h * .3, w * .05, h * .12, 0, 0, 7); c.fill();
      void s;
    };
    // Formas no rectangulares: el material, recortado a la forma, y el trazo de la forma.
    function camino(c, w, h, forma) {
      c.beginPath();
      for (const f of T.Fisica.formas(w, h, forma === 'hueco' ? null : forma)) { c.moveTo(f[0][0], -f[0][1]); for (const [x, y] of f.slice(1)) c.lineTo(x, -y); c.closePath(); }
      if (forma === 'hueco') { const g = Math.min(w, h) * .2; c.rect(-w / 2 + g, -h / 2 + g, w - g * 2, h - g * 2); }
    }
    function pieza(c, V, m, w, h, dano, forma) {
      const f = MATS[m] || MATS.carton;
      if (!forma) return f(c, V, w, h, V.lw, dano);
      c.save(); camino(c, w, h, forma); c.clip('evenodd');
      f(c, V, w, h, V.lw, dano);
      c.restore();
      camino(c, w, h, forma); c.lineWidth = V.lw; c.lineJoin = 'round'; c.strokeStyle = TRAZO; c.stroke();
    }
    // Globos: de colores (o el que diga el nivel), con brillo, nudo y un leve vaivén.
    const COLORES_GLOBO = ['#ff5c8a', '#ffd23f', '#5ce1ff', '#9dff6a', '#c77dff', '#ff9a3c'];
    const colorGlobo = p => p.color || COLORES_GLOBO[Math.floor(p.x0 * 7 + p.y0 * 3) % COLORES_GLOBO.length];
    function globo(c, V, p, r) {
      const col = colorGlobo(p), lw = V.lw, sq = p.golpe > 0 ? 1 - p.golpe * .4 : 1;
      c.save(); c.rotate(Math.sin(V.t * 1.6 + p.fase) * .06); c.scale(1 / sq, sq);
      c.beginPath(); c.moveTo(0, r * 1.12); c.bezierCurveTo(r * 1.35, r * .55, r * 1.05, -r * 1.05, 0, -r * 1.05); c.bezierCurveTo(-r * 1.05, -r * 1.05, -r * 1.35, r * .55, 0, r * 1.12);
      c.fillStyle = col; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      c.fillStyle = '#ffffff70'; c.beginPath(); c.ellipse(-r * .38, -r * .45, r * .17, r * .3, -.5, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-r * .15, r * 1.25); c.lineTo(r * .15, r * 1.25); c.lineTo(0, r * 1.08); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = lw * .6; c.stroke();
      c.restore();
    }
    function trozo(c, m, t, lw) {
      if (m === 'cristal') { c.fillStyle = '#d9f6ffcc'; c.beginPath(); c.moveTo(-t, t * .6); c.lineTo(t * .2, -t); c.lineTo(t, t * .4); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); return; }
      c.fillStyle = { zapatilla: '#ff6fae', petardos: '#d8323c', piedra: '#8d8aa0', madera: '#b97a40', carton: '#c48a50', ladrillo: '#a9482f' }[m] || '#a8693a';
      c.fillRect(-t, -t * .5, t * 2, t); c.strokeStyle = TRAZO; c.lineWidth = Math.max(1, lw * .4); c.strokeRect(-t, -t * .5, t * 2, t);
    }

    // ---------- Rivales: la caricatura en un círculo con trazo grueso; tiritas y mareo al recibir, nunca sangre ----------
    function rival(c, V, p, r, a, dano) {
      const g = GENTE[p.quien] || { color: '#888', nombre: '?' }, lw = V.lw, jefe = p.t === 'jefe';
      const sq = p.golpe > 0 ? 1 - p.golpe * .5 : 1 + Math.sin(V.t * 2.2 + (p.fase || 0)) * .02;
      c.save(); c.rotate(-a); c.scale(2 - sq, sq);
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g.color; c.fill();
      if (ok(g.img)) { c.save(); c.clip(); c.drawImage(g.img, -r * 1.06, -r * 1.06, r * 2.12, r * 2.12); c.restore(); }
      else { c.fillStyle = '#fff'; c.font = `700 ${Math.round(r)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g.nombre[0], 0, r * .06); }
      if (p.golpe > 0) { c.globalAlpha = p.golpe * 1.8; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.beginPath(); c.arc(0, 0, r - lw * .35, 0, 7); c.lineWidth = lw * .7; c.strokeStyle = g.color; c.stroke();
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = lw * 1.25; c.strokeStyle = TRAZO; c.stroke();
      if (dano > .25) tirita(c, -r * .42, -r * .5, r * .62, -.6, lw);
      if (dano > .6) tirita(c, r * .45, r * .1, r * .5, .7, lw);
      if (jefe) corona(c, r, lw);
      c.restore();
      if (dano > .45) for (let i = 0; i < 3; i++) {
        const t = V.t * 4 + i * 2.1;
        c.globalAlpha = Math.sin(t) > 0 ? 1 : .55; T.estrella(c, Math.cos(t) * r * .9, -r * 1.15 + Math.sin(t) * r * .22, r * .17, t); c.globalAlpha = 1;
      }
    }
    function tirita(c, x, y, largo, ang, lw) {
      c.save(); c.translate(x, y); c.rotate(ang);
      const h = largo * .34;
      rr(c, -largo / 2, -h / 2, largo, h, h / 2); c.fillStyle = '#f2c79b'; c.fill(); c.lineWidth = Math.max(1.2, lw * .5); c.strokeStyle = TRAZO; c.stroke();
      rr(c, -largo * .17, -h / 2, largo * .34, h, h * .2); c.fillStyle = '#fbe6cf'; c.fill(); c.stroke();
      c.fillStyle = '#c99a6e'; [[-.32, -.15], [-.32, .15], [.32, -.15], [.32, .15]].forEach(([a, b]) => { c.beginPath(); c.arc(largo * a, h * b * 2, Math.max(.8, h * .08), 0, 7); c.fill(); });
      c.restore();
    }
    function corona(c, r, lw) {
      const w = r * 1.05, h = r * .55;
      c.save(); c.translate(0, -r * .82); c.rotate(-.12);
      c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h); c.lineTo(-w / 4, -h * .45); c.lineTo(0, -h * 1.1); c.lineTo(w / 4, -h * .45); c.lineTo(w / 2, -h); c.lineTo(w / 2, 0); c.closePath();
      c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = Math.max(1.5, lw * .8); c.strokeStyle = TRAZO; c.stroke();
      [['#ff5c8a', -w / 4], ['#5ce1ff', 0], ['#9dff6a', w / 4]].forEach(([col, x]) => { c.beginPath(); c.arc(x, -h * .22, h * .12, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 1; c.stroke(); });
      c.restore();
    }

    // ---------- Proyectiles: balones de fútbol, baloncesto y voleibol ----------
    function proyectil(c, tipo, r, a, lw) {
      c.save(); c.rotate(-a);
      c.beginPath(); c.arc(0, 0, r, 0, 7);
      if (tipo === 'basket') {
        const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#ffb066'); g.addColorStop(1, '#d9601e');
        c.fillStyle = g; c.fill(); c.save(); c.clip();
        c.strokeStyle = TRAZO; c.lineWidth = Math.max(1.2, r * .1);
        c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
        c.beginPath(); c.arc(-r * 1.25, 0, r * .9, -1, 1); c.stroke(); c.beginPath(); c.arc(r * 1.25, 0, r * .9, Math.PI - 1, Math.PI + 1); c.stroke();
        c.restore();
      } else if (tipo === 'voley') {
        c.fillStyle = '#fdfbf3'; c.fill(); c.save(); c.clip();
        [['#ffd23f', 0], ['#2f7fd1', 2.1], ['#fdfbf3', 4.2]].forEach(([col, ang]) => {
          c.save(); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .9, -r * .2, r * 1.1, r * .9); c.lineTo(-r, r * 1.2); c.closePath(); c.fillStyle = col; c.fill();
          c.strokeStyle = TRAZO; c.lineWidth = Math.max(1, r * .08); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .9, -r * .2, r * 1.1, r * .9); c.stroke(); c.restore();
        });
        c.restore();
      } else {
        c.fillStyle = '#fbfbf6'; c.fill(); c.save(); c.clip();
        c.fillStyle = '#1d1b26';
        const pent = (px, py, pr) => { c.beginPath(); for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * .4; c.lineTo(px + Math.cos(t) * pr, py + Math.sin(t) * pr); } c.closePath(); c.fill(); };
        pent(0, 0, r * .36);
        for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * .4; pent(Math.cos(t) * r * 1.02, Math.sin(t) * r * 1.02, r * .3); }
        c.strokeStyle = '#1d1b26'; c.lineWidth = Math.max(1, r * .06);
        for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * .4; c.beginPath(); c.moveTo(Math.cos(t) * r * .36, Math.sin(t) * r * .36); c.lineTo(Math.cos(t) * r * .75, Math.sin(t) * r * .75); c.stroke(); }
        c.restore();
      }
      c.rotate(a);
      c.fillStyle = '#ffffff70'; c.beginPath(); c.ellipse(-r * .38, -r * .42, r * .22, r * .13, -.6, 0, 7); c.fill();
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      c.restore();
    }

    const nombre = q => GENTE[q]?.nombre || q;
    const KO = {
      javi: ['¡Perdona, Javi!', '¡Javi, al suelo!'], raquel: ['¡Lo siento, Raquel!', '¡Raquel, cuidado!'], naia: ['¡Esa iba por ti, Naia!'],
      marcos: ['¡Marcos, agáchate!'], miranda: ['¡Uy, Miranda!'], aroa: ['¡Aroa, fuera!'], elsa: ['¡Elsa, te toca!'],
    };
    const fr = k => SPR.frases[k];
    return {
      trazo: TRAZO,
      // Cambia de tirador (su imagen, medidas, frases y poder).
      usar(id) { quien = TIRADORES[id] ? id : 'elsa'; SPR = TIRADORES[quien]; M = medidas(); },
      get tirador() { return quien; },
      get poder() { return SPR.poder; },
      manosEnReposo: L => ({ x: L.x - .8, y: (L.base || 0) + M.LMANO * 1.03 + SOBRE }),
      redimensionar() { cielo = null; },
      fondo, suelo, lanzador, pieza, rival, globo, colorGlobo, proyectil, trozo,
      frases: {
        inicio: () => fr('inicio'),
        ko: q => Math.random() < .7 && KO[q] ? azar(KO[q]) : azar(['¡Toma ya!', '¡Caos!', `¡Adiós, ${nombre(q)}!`]),
        fallo: () => azar(['¡Casi!', '¡Más alto!', '¡Uf, por poco!', '¡Ahora sí que sí!', 'Apunta a los de arriba']),
        ultimo: () => fr('ultimo'), gana: () => fr('gana'), pierde: () => fr('pierde'), poder: () => fr('poder'),
        ay: () => azar(['¡Ay!', '¡Uy!', '¡Ouch!']),
        pum: () => azar(['¡PUM!', '¡BUM!', '¡PATAPUM!']),
        propina: () => azar(['¡Propina!', '¡La zapatilla de Elsa!']),
      },
    };
  };
})();
