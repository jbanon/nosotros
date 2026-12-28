// «Croquetas al vapor»: todo lo que se dibuja (fondos de las diez pantallas, croquetas, tablas, escaleras, palillos y ayudas).
// Sin imágenes: se pinta en el canvas, en unidades del motor (campo de 360 × 440 y, debajo, una franja de suelo de 24).
(function (raiz) {
  const W = 360, H = 440, SUELO = 24, TAU = Math.PI * 2;
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const degr = (c, x0, y0, x1, y1, paradas) => { const g = c.createLinearGradient(x0, y0, x1, y1); paradas.forEach(([p, col]) => g.addColorStop(p, col)); return g; };
  const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

  // Una sierra: suma de ondas, de x = 0 a W, con su base en «y» y su altura «a»
  function sierra(c, y, a, semilla, color, base = H) {
    const r = azar(semilla), f = [r() * 6, r() * 6, r() * 6];
    const alto = x => y - a * (.55 * Math.sin(x / 61 + f[0]) + .3 * Math.sin(x / 27 + f[1]) + .15 * Math.sin(x / 11 + f[2]) + 1) / 2;
    c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W; x += 4) c.lineTo(x, alto(x));
    c.lineTo(W, base); c.closePath(); c.fillStyle = color; c.fill();
    return alto;
  }
  // Tejado de alero curvo, centrado en cx, con la base en y
  function tejado(c, cx, y, ancho, alto, color, borde) {
    const a = ancho / 2, v = ancho * .09;
    c.beginPath();
    c.moveTo(cx - a - v, y - alto * .16);
    c.quadraticCurveTo(cx - a * .78, y - alto * .1, cx - a * .52, y - alto);
    c.lineTo(cx + a * .52, y - alto);
    c.quadraticCurveTo(cx + a * .78, y - alto * .1, cx + a + v, y - alto * .16);
    c.quadraticCurveTo(cx + a * .9, y + 1, cx + a * .8, y);
    c.lineTo(cx - a * .8, y);
    c.quadraticCurveTo(cx - a * .9, y + 1, cx - a - v, y - alto * .16);
    c.closePath(); c.fillStyle = color; c.fill();
    if (borde) { c.strokeStyle = borde; c.lineWidth = 1; c.stroke(); }
    c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 1;   // las tejas, en abanico
    for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(cx + i * a * .037, y - alto); c.lineTo(cx + i * a * .068, y + 2); c.stroke(); }
    c.restore();
    c.fillStyle = borde || color; c.fillRect(cx - a * .56, y - alto - 3, a * 1.12, 4);   // el caballete
  }
  function farolillo(c, x, y, r, brillo = .5) {
    halo(c, x, y, r * 3.2, `rgba(255,170,90,${brillo})`);
    c.fillStyle = '#c62f25'; c.beginPath(); c.ellipse(x, y, r * .82, r, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,214,140,.55)'; c.beginPath(); c.ellipse(x - r * .2, y - r * .1, r * .3, r * .6, 0, 0, TAU); c.fill();
    c.fillStyle = '#c9a227'; c.fillRect(x - r * .45, y - r - 1.5, r * .9, 2); c.fillRect(x - r * .45, y + r - .5, r * .9, 2);
    c.fillRect(x - .5, y + r + 1, 1, r * .9);
  }

  const FONDOS = {
    // 1 · Amanecer en la Gran Muralla
    muralla(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#e9b98c'], [.4, '#f4d2a2'], [.75, '#f6e3c0'], [1, '#e8cfa6']]); c.fillRect(0, 0, W, H + SUELO);
      halo(c, 262, 112, 120, 'rgba(255,240,205,.75)');
      c.fillStyle = '#c8372b'; c.beginPath(); c.arc(262, 112, 27, 0, TAU); c.fill();
      sierra(c, 250, 96, 11, '#d9bfa3');
      sierra(c, 292, 110, 23, '#b9ab93');
      c.fillStyle = 'rgba(251,245,230,.5)'; c.fillRect(0, 262, W, 34);
      const cresta = sierra(c, 338, 104, 37, '#7f8e79');
      // la muralla, por la cresta: lienzo, almenas y torres
      c.fillStyle = '#c9ad7d';
      for (let x = 0; x < W; x += 4) { const y = cresta(x + 2); c.fillRect(x, y - 7, 4.4, 8); if ((x / 4) % 3 !== 2) c.fillRect(x, y - 10, 3, 3.4); }
      c.fillStyle = 'rgba(70,50,30,.28)';
      for (let x = 0; x < W; x += 4) c.fillRect(x, cresta(x + 2) - 1, 4.4, 2);
      for (const x of [52, 168, 296]) {
        const y = cresta(x);
        c.fillStyle = '#d2b888'; c.fillRect(x - 9, y - 26, 18, 27);
        c.fillStyle = '#b3976a'; c.fillRect(x + 4, y - 26, 5, 27);
        c.fillStyle = '#d2b888'; for (let i = -2; i <= 1; i++) c.fillRect(x - 11 + (i + 2) * 6, y - 30, 4, 5);
        c.fillStyle = '#5a4630'; c.fillRect(x - 3, y - 19, 4, 7);
      }
      sierra(c, 398, 62, 51, '#5f7260');
      c.fillStyle = 'rgba(251,245,230,.35)'; c.fillRect(0, 360, W, 30);
      // el adarve por el que corre Briska: almenas al fondo y losas
      c.fillStyle = '#b89d72'; c.fillRect(0, 414, W, 26);
      for (let x = -8; x < W; x += 40) { c.fillStyle = '#c7ad80'; c.fillRect(x, 398, 26, 18); c.fillStyle = 'rgba(70,50,30,.2)'; c.fillRect(x + 21, 398, 5, 18); }
      c.strokeStyle = 'rgba(70,50,30,.22)'; c.lineWidth = 1;
      for (let y = 421; y < 440; y += 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (y % 2) * 9; x < W; x += 18) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 7); c.stroke(); } }
    },
    // 2 · La Ciudad Prohibida
    ciudad(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#9cc3cf'], [.5, '#cfe2de'], [1, '#efe6cc']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(5);
      c.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 5; i++) { const x = r() * W, y = 30 + r() * 110, a = 34 + r() * 30; c.beginPath(); c.ellipse(x, y, a, 7, 0, 0, TAU); c.ellipse(x + a * .3, y - 6, a * .5, 7, 0, 0, TAU); c.fill(); }
      // pabellones del fondo
      for (const [x, a] of [[42, 96], [318, 96]]) { c.fillStyle = '#b2493c'; c.fillRect(x - a * .36, 262, a * .72, 60); tejado(c, x, 264, a, 26, '#d2a23a', '#a67a1f'); }
      // el gran salón: dos aleros dorados sobre columnas rojas
      c.fillStyle = '#a8281f'; c.fillRect(64, 250, 232, 140);
      tejado(c, 180, 214, 232, 44, '#dba62e', '#a8791a');
      c.fillStyle = '#2f6f73'; c.fillRect(74, 214, 212, 13);
      c.fillStyle = '#d8b24a'; for (let x = 78; x < 284; x += 9) c.fillRect(x, 217, 5, 7);
      c.fillStyle = '#9c231b'; c.fillRect(70, 227, 220, 24);
      tejado(c, 180, 262, 290, 40, '#e0ad33', '#a8791a');
      c.fillStyle = '#2f6f73'; c.fillRect(56, 262, 248, 12);
      c.fillStyle = '#d8b24a'; for (let x = 60; x < 300; x += 9) c.fillRect(x, 265, 5, 6);
      c.fillStyle = '#1f4e8c'; c.fillRect(160, 228, 40, 20); c.strokeStyle = '#d8b24a'; c.lineWidth = 1.5; c.strokeRect(160, 228, 40, 20);
      for (let i = 0; i < 9; i++) { const x = 60 + i * 30; c.fillStyle = '#8c1c16'; c.fillRect(x - 4, 274, 8, 120); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - 4, 274, 2.5, 120); }
      c.fillStyle = '#6f1611'; for (let i = 0; i < 8; i++) { const x = 68 + i * 30; c.fillRect(x, 292, 14, 100); }
      c.fillStyle = '#d8b24a'; for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) for (let m = 0; m < 2; m++) c.fillRect(71 + i * 30 + m * 6, 302 + k * 20, 2, 2);
      // terraza de mármol con su balaustrada
      c.fillStyle = '#e9e3d3'; c.fillRect(0, 388, W, 52);
      c.fillStyle = '#d5cdb9'; c.fillRect(0, 388, W, 3); c.fillRect(0, 409, W, 2);
      for (let x = 6; x < W; x += 24) { c.fillStyle = '#f3eee1'; c.fillRect(x, 376, 6, 34); c.beginPath(); c.arc(x + 3, 375, 4, 0, TAU); c.fill(); c.fillStyle = '#d5cdb9'; c.fillRect(x + 4.5, 380, 1.5, 30); }
      c.fillStyle = '#f3eee1'; c.fillRect(0, 392, W, 4);
      c.strokeStyle = 'rgba(90,80,60,.18)'; c.lineWidth = 1;
      for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, 412); c.lineTo(x - 8, 440); c.stroke(); }
    },
    // 3 · Los arrozales de Guilin
    guilin(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#bcd6cf'], [.45, '#e3ecd9'], [1, '#eef0d2']]); c.fillRect(0, 0, W, H + SUELO);
      halo(c, 96, 92, 90, 'rgba(255,250,225,.8)');
      c.fillStyle = '#f2c7a0'; c.beginPath(); c.arc(96, 92, 20, 0, TAU); c.fill();
      // los montes de azúcar: jorobas estrechas, cada fila más oscura, con niebla entre filas
      const r = azar(8);
      for (const [base, alto, col, n] of [[250, 150, '#a9c4bf', 7], [276, 150, '#7fa59d', 6], [300, 120, '#517f77', 6]]) {
        c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
        for (let i = 0; i < n; i++) {
          const x = (i + .2 + r() * .6) * W / n, a = 26 + r() * 16, h = alto * (.5 + r() * .5);
          c.lineTo(x - a, base); c.bezierCurveTo(x - a * .75, base - h * .9, x - a * .35, base - h, x, base - h); c.bezierCurveTo(x + a * .4, base - h, x + a * .7, base - h * .8, x + a, base);
        }
        c.lineTo(W, H); c.closePath(); c.fill();
        c.fillStyle = 'rgba(244,246,232,.55)'; c.fillRect(0, base - 12, W, 26);
      }
      // el río
      c.fillStyle = degr(c, 0, 300, 0, 330, [[0, '#dfe9df'], [1, '#b8d2cb']]); c.fillRect(0, 300, W, 32);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const x = r() * W, y = 306 + r() * 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 20, y); c.stroke(); }
      // las terrazas de arroz: bancales que bajan, del verde tierno al dorado
      const tonos = ['#8fb56a', '#a3c06a', '#b9c96a', '#cdcf70', '#b4c468', '#93b660'];
      for (let i = 0; i < 6; i++) {
        const y = 326 + i * 19;
        c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) c.lineTo(x, y + 7 * Math.sin(x / 47 + i * 1.3) + 4 * Math.sin(x / 19 + i));
        c.lineTo(W, H); c.closePath(); c.fillStyle = tonos[i]; c.fill();
        c.strokeStyle = 'rgba(54,84,52,.45)'; c.lineWidth = 1.2; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
        for (let x = 4 + i * 3; x < W; x += 9) { const yy = y + 7 * Math.sin(x / 47 + i * 1.3) + 4 * Math.sin(x / 19 + i); c.beginPath(); c.moveTo(x, yy + 5); c.lineTo(x, yy + 11); c.stroke(); }
      }
    },
    // 4 · El bosque de bambú
    bambu(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#e4efc2'], [.45, '#a9cf8a'], [1, '#4f8a55']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(21);
      const cana = (x, ancho, claro, oscuro, nudo) => {
        const incl = (r() - .5) * 14;
        c.save(); c.translate(x, H); c.rotate(incl * .003);
        c.fillStyle = degr(c, -ancho / 2, 0, ancho / 2, 0, [[0, oscuro], [.35, claro], [1, oscuro]]); c.fillRect(-ancho / 2, -H - 20, ancho, H + 30);
        c.fillStyle = nudo; for (let y = -r() * 40; y > -H - 20; y -= 44 + r() * 26) c.fillRect(-ancho / 2 - .6, y, ancho + 1.2, 2);
        c.restore();
      };
      for (let i = 0; i < 16; i++) cana(r() * W, 3 + r() * 3, '#b7d79a', '#93bd7d', 'rgba(70,110,60,.35)');
      c.fillStyle = 'rgba(236,246,214,.35)'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) cana(18 + i * 40 + r() * 16, 7 + r() * 4, '#86b96e', '#5e9552', 'rgba(40,80,40,.5)');
      // rayos de sol entre las cañas
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [x, a] of [[70, 34], [190, 46], [300, 28]]) { c.fillStyle = degr(c, 0, 0, 0, 360, [[0, 'rgba(255,250,200,.2)'], [1, 'rgba(255,250,200,0)']]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + a, 0); c.lineTo(x + a - 90, 380); c.lineTo(x - 110, 380); c.closePath(); c.fill(); }
      c.restore();
      for (const x of [4, 124, 236, 352]) cana(x, 15 + r() * 4, '#5d9a52', '#35683a', 'rgba(20,50,25,.6)');
      // hojas
      const hoja = (x, y, l, g, col) => { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -l * .16, l, 0); c.quadraticCurveTo(l * .5, l * .16, 0, 0); c.fill(); c.restore(); };
      for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * 250; for (let k = 0; k < 3; k++) hoja(x, y, 16 + r() * 12, .5 + k * .45 + r() * .3 + (r() < .5 ? 0 : 1.6), r() < .5 ? '#3f7a45' : '#5e9a55'); }
      // el suelo: musgo y hojas caídas
      c.fillStyle = degr(c, 0, 408, 0, 440, [[0, 'rgba(47,92,56,0)'], [1, '#2f5c38']]); c.fillRect(0, 408, W, 32);
      for (let i = 0; i < 18; i++) hoja(r() * W, 428 + r() * 10, 9 + r() * 6, (r() - .5) * .8, r() < .5 ? '#c2c46a' : '#8fb062');
    },
    // 5 · El mercado de Año Nuevo, de noche
    mercado(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#17103a'], [.5, '#3d1b46'], [.85, '#7d2f3a'], [1, '#93403a']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(64);
      c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = .25 + r() * .6; c.fillRect(r() * W, r() * 200, 1.2, 1.2); } c.globalAlpha = 1;
      // fuegos artificiales
      for (const [x, y, rad, col] of [[76, 82, 44, '#f6c343'], [262, 62, 52, '#f0705e'], [182, 138, 30, '#7fd3b5'], [326, 150, 24, '#f6c343']]) {
        halo(c, x, y, rad * 1.5, 'rgba(255,220,160,.16)');
        c.strokeStyle = col; c.lineCap = 'round';
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + r() * .2, l = rad * (.7 + r() * .3); c.lineWidth = 1.6; c.globalAlpha = .9; c.beginPath(); c.moveTo(x + Math.cos(a) * l * .45, y + Math.sin(a) * l * .45); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l + l * .1); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#fff6d8'; c.fillRect(x + Math.cos(a) * l - 1, y + Math.sin(a) * l + l * .1 - 1, 2, 2); }
      }
      // tejados contra el cielo, con ventanas encendidas
      c.fillStyle = '#231226';
      for (const [x, y, a] of [[40, 300, 110], [150, 286, 96], [250, 302, 104], [338, 290, 90]]) { c.fillRect(x - a * .38, y, a * .76, H - y); tejado(c, x, y + 2, a, 22, '#2d1730'); }
      c.fillStyle = '#f6b84a'; for (let i = 0; i < 22; i++) { const x = 8 + r() * 344, y = 312 + r() * 60; c.globalAlpha = .5 + r() * .5; c.fillRect(x, y, 5, 7); } c.globalAlpha = 1;
      // ristras de farolillos
      for (const [y, caida, n, rad] of [[196, 30, 8, 7], [238, 22, 10, 5.5]]) {
        c.strokeStyle = 'rgba(20,10,20,.8)'; c.lineWidth = 1; c.beginPath();
        for (let x = 0; x <= W; x += 6) { const yy = y + caida * 4 * (x / W) * (1 - x / W); x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
        for (let i = 0; i < n; i++) { const x = (i + .5) * W / n; farolillo(c, x, y + caida * 4 * (x / W) * (1 - x / W) + rad + 3, rad, .32); }
      }
      // los puestos
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * 90, col = ['#b3261e', '#2f6f73', '#c9a227', '#b3261e'][i];
        c.fillStyle = '#3a1d22'; c.fillRect(x + 4, 376, 70, 64);
        c.fillStyle = 'rgba(255,190,110,.5)'; c.fillRect(x + 10, 392, 58, 26);
        c.fillStyle = col; c.beginPath(); c.moveTo(x - 2, 380); c.lineTo(x + 80, 380); c.lineTo(x + 74, 364); c.lineTo(x + 4, 364); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,244,220,.5)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + 4 + k * 20, 380); c.lineTo(x + 14 + k * 20, 380); c.lineTo(x + 13.5 + k * 17.5, 364); c.lineTo(x + 5 + k * 17.5, 364); c.closePath(); c.fill(); }
        c.fillStyle = '#f3e3c2'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + 22 + k * 17, 414, 7, 4.5, 0, 0, TAU); c.fill(); }
      }
      c.fillStyle = degr(c, 0, 420, 0, 440, [[0, 'rgba(20,10,24,0)'], [1, 'rgba(20,10,24,.75)']]); c.fillRect(0, 418, W, 22);
    },

    // 6 · Los jardines de Suzhou: tapia blanca con su puerta de luna, pabellón y estanque
    jardin(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#cfe0d6'], [.5, '#e6ecdc'], [1, '#dfe6cf']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(31);
      sierra(c, 238, 70, 4, '#b9cfc2'); sierra(c, 262, 54, 9, '#9dbba9');
      c.fillStyle = 'rgba(244,247,236,.6)'; c.fillRect(0, 232, W, 30);
      // la tapia encalada, con su albardilla de teja oscura que sube y baja como el lomo de un dragón
      const lomo = x => 262 + 7 * Math.sin(x / 38 + 1);
      c.beginPath(); c.moveTo(0, 392); for (let x = 0; x <= W; x += 6) c.lineTo(x, lomo(x)); c.lineTo(W, 392); c.closePath(); c.fillStyle = '#f4f1e6'; c.fill();
      c.strokeStyle = '#3c4a48'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let x = 0; x <= W; x += 6) x ? c.lineTo(x, lomo(x)) : c.moveTo(x, lomo(x)); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (let x = 4; x < W; x += 7) { c.beginPath(); c.moveTo(x, lomo(x) - 3); c.lineTo(x, lomo(x) + 3); c.stroke(); }
      c.fillStyle = 'rgba(120,130,110,.12)'; for (let i = 0; i < 14; i++) c.fillRect(r() * W, 290 + r() * 90, 20 + r() * 40, 2);
      // la puerta de luna: al otro lado, bambú y una roca
      c.save(); c.beginPath(); c.arc(112, 332, 46, 0, TAU); c.clip();
      c.fillStyle = degr(c, 0, 286, 0, 378, [[0, '#dbe9cf'], [1, '#9cc08c']]); c.fillRect(60, 280, 110, 110);
      for (let i = 0; i < 9; i++) { const x = 70 + i * 10 + r() * 5; c.fillStyle = i % 2 ? '#6fa15f' : '#89b673'; c.fillRect(x, 280, 3, 100); c.fillStyle = 'rgba(40,80,40,.4)'; for (let y = 290 + r() * 14; y < 378; y += 22) c.fillRect(x - .5, y, 4, 1.4); }
      c.fillStyle = '#8a958c'; c.beginPath(); c.moveTo(118, 378); c.lineTo(124, 344); c.lineTo(134, 352); c.lineTo(140, 336); c.lineTo(152, 378); c.closePath(); c.fill();
      c.restore();
      c.strokeStyle = '#59645f'; c.lineWidth = 5; c.beginPath(); c.arc(112, 332, 46, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.arc(112, 332, 43, 3.6, 5.4); c.stroke();
      // ventanas de celosía
      for (const x of [14, 196]) { c.fillStyle = '#59645f'; c.fillRect(x, 304, 34, 34); c.fillStyle = '#cfe0c4'; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) c.fillRect(x + 3 + i * 10, 307 + k * 10, 8, 8); c.fillStyle = '#59645f'; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { c.save(); c.translate(x + 7 + i * 10, 311 + k * 10); c.rotate(.785); c.fillRect(-2, -2, 4, 4); c.restore(); } }
      // el pabellón, a la derecha, sobre el agua
      c.fillStyle = '#7d2c22'; for (const x of [262, 292, 322, 348]) c.fillRect(x, 300, 5, 96);
      c.fillStyle = '#8f3a2c'; c.fillRect(258, 352, 100, 5); c.fillStyle = 'rgba(125,44,34,.55)'; for (let x = 264; x < 352; x += 8) c.fillRect(x, 357, 2, 16); c.fillStyle = '#8f3a2c'; c.fillRect(258, 372, 100, 3);
      tejado(c, 307, 302, 124, 34, '#4a5856', '#2f3a39');
      c.fillStyle = '#2f3a39'; c.beginPath(); c.arc(307, 264, 4, 0, TAU); c.fill();
      // el sauce: ramas que cuelgan por la izquierda
      c.strokeStyle = '#6f9a62'; c.lineWidth = 1.3; c.lineCap = 'round';
      for (let i = 0; i < 15; i++) { const x = 6 + i * 9 + r() * 5, l = 96 + r() * 96; c.globalAlpha = .55 + r() * .4; c.beginPath(); c.moveTo(x, -4); c.bezierCurveTo(x + 12, l * .4, x - 8, l * .7, x + 3 * Math.sin(i), l); c.stroke(); }
      c.globalAlpha = 1;
      // el estanque: agua quieta, lotos y el reflejo del pabellón
      c.fillStyle = degr(c, 0, 392, 0, 440, [[0, '#bcd3c6'], [1, '#86ab9c']]); c.fillRect(0, 392, W, 48);
      c.fillStyle = 'rgba(125,44,34,.2)'; for (const x of [262, 292, 322, 348]) c.fillRect(x, 394, 5, 30);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const x = r() * W, y = 398 + r() * 34; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12 + r() * 22, y); c.stroke(); }
      for (let i = 0; i < 9; i++) { const x = 12 + r() * 336, y = 400 + r() * 20, a = 7 + r() * 6; c.fillStyle = i % 3 ? '#5f9468' : '#78aa78'; c.beginPath(); c.ellipse(x, y, a, a * .38, 0, .25, TAU - .25); c.lineTo(x, y); c.fill(); if (i % 3 === 0) { c.fillStyle = '#f2b6c3'; c.beginPath(); c.ellipse(x + a * .5, y - 4, 3, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#fbe3e8'; c.beginPath(); c.ellipse(x + a * .5, y - 5, 1.4, 3.4, 0, 0, TAU); c.fill(); } }
      // la pasarela de losas sobre el agua, por donde anda Briska
      c.fillStyle = degr(c, 0, 426, 0, 440, [[0, '#c3c9bc'], [1, '#9aa396']]); c.fillRect(0, 427, W, 13);
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, 427, W, 1.4);
      c.strokeStyle = 'rgba(60,74,72,.3)'; c.lineWidth = 1; for (let x = 14; x < W; x += 36) { c.beginPath(); c.moveTo(x, 428); c.lineTo(x, 440); c.stroke(); }
    },
    // 7 · La caravana de Dunhuang: dunas al anochecer, en la Ruta de la Seda
    dunhuang(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#3b2a5c'], [.34, '#8a4a6e'], [.6, '#e08a55'], [.8, '#f3c27a'], [1, '#d99a58']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(77);
      c.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { c.globalAlpha = .2 + r() * .6; c.fillRect(r() * W, r() * 150, 1.2, 1.2); } c.globalAlpha = 1;
      halo(c, 84, 96, 70, 'rgba(255,236,200,.4)');
      c.fillStyle = '#fbeed2'; c.beginPath(); c.arc(84, 96, 22, 0, TAU); c.fill();
      c.fillStyle = 'rgba(226,200,160,.5)'; for (const [x, y, a] of [[76, 90, 5], [92, 102, 4], [86, 84, 2.4]]) { c.beginPath(); c.arc(x, y, a, 0, TAU); c.fill(); }
      // las dunas: cada una con su cara al sol y su cara en sombra
      const duna = (y, a, semilla, luz, sombra) => {
        const alto = sierra(c, y, a, semilla, luz);
        c.save(); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, alto(x)); c.lineTo(W, H); c.closePath(); c.clip();
        c.fillStyle = sombra; c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) c.lineTo(x, alto(x) + 10 + 26 * (1 + Math.sin(x / 33 + semilla)) / 2);
        c.lineTo(W, H); c.closePath(); c.fill(); c.restore();
        return alto;
      };
      duna(262, 70, 13, '#e9a765', '#b56f4c');
      // la torre de adobe de una atalaya, medio comida por el viento
      c.fillStyle = '#9a5b3f'; c.beginPath(); c.moveTo(286, 262); c.lineTo(292, 214); c.lineTo(298, 218); c.lineTo(303, 208); c.lineTo(312, 212); c.lineTo(320, 262); c.closePath(); c.fill();
      c.fillStyle = 'rgba(60,28,30,.35)'; c.beginPath(); c.moveTo(306, 262); c.lineTo(304, 210); c.lineTo(312, 212); c.lineTo(320, 262); c.closePath(); c.fill();
      const cresta = duna(318, 62, 29, '#dd9658', '#9c5a44');
      // la caravana, a contraluz por la cresta
      const camello = (x, k) => {
        const y = cresta(x) + 1; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#3a2233';
        c.beginPath(); c.ellipse(0, -15, 11, 5.5, 0, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(-4, -21, 3.6, 4.4, 0, 0, TAU); c.ellipse(4, -21, 3.6, 4.4, 0, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(9, -16); c.quadraticCurveTo(15, -18, 15, -27); c.lineTo(20, -28); c.lineTo(20, -25); c.lineTo(17.5, -24.5); c.quadraticCurveTo(17, -14, 10, -12); c.closePath(); c.fill();
        for (const p of [-8, -4, 5, 8.5]) c.fillRect(p, -13, 1.8, 13);
        c.fillStyle = '#b3261e'; c.fillRect(-6, -19.5, 12, 3.4);
        c.restore();
      };
      [[66, 1], [112, .94], [156, 1], [202, .9]].forEach(([x, k]) => camello(x, k));
      c.strokeStyle = '#3a2233'; c.lineWidth = 1; c.beginPath(); c.moveTo(66, cresta(66) - 20); c.lineTo(202, cresta(202) - 20); c.stroke();
      // quien guía, con su sombrero de paja y su vara
      { const x = 240, y = cresta(240); c.fillStyle = '#3a2233'; c.fillRect(x - 2.5, y - 17, 5, 17); c.beginPath(); c.arc(x, y - 20, 3.2, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 8, y - 21); c.lineTo(x, y - 26); c.lineTo(x + 8, y - 21); c.closePath(); c.fill(); c.fillRect(x + 6, y - 22, 1.2, 22); }
      duna(388, 54, 43, '#cf8a50', '#8c4f40');
      // arena del primer término, con sus ondas
      c.fillStyle = degr(c, 0, 400, 0, 440, [[0, 'rgba(190,120,70,0)'], [1, '#b9743f']]); c.fillRect(0, 400, W, 40);
      c.strokeStyle = 'rgba(110,60,40,.28)'; c.lineWidth = 1;
      for (let y = 412; y < 440; y += 6) { c.beginPath(); for (let x = 0; x <= W; x += 6) { const yy = y + 2 * Math.sin(x / 17 + y); x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); }
    },
    // 8 · El Templo del Cielo: la rotonda de tres aleros azules sobre su terraza de mármol
    cielo(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#4f8fc4'], [.55, '#a9cfe6'], [1, '#e6f0ea']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(18);
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (const [x, y, a] of [[58, 70, 44], [292, 112, 52], [200, 44, 30]]) { c.beginPath(); c.ellipse(x, y, a, 9, 0, 0, TAU); c.ellipse(x - a * .3, y - 8, a * .45, 9, 0, 0, TAU); c.ellipse(x + a * .25, y - 5, a * .4, 8, 0, 0, TAU); c.fill(); }
      // cipreses viejos a los lados
      for (const [x, a, h] of [[26, 26, 120], [70, 20, 92], [334, 26, 124], [292, 18, 86]]) {
        c.fillStyle = '#5a4634'; c.fillRect(x - 2, 380 - h * .3, 4, h * .3);
        c.fillStyle = '#2f5f4a'; c.beginPath(); c.ellipse(x, 380 - h * .62, a * .62, h * .44, 0, 0, TAU); c.fill();
        c.fillStyle = '#3f7a5c'; c.beginPath(); c.ellipse(x - a * .16, 380 - h * .7, a * .36, h * .3, 0, 0, TAU); c.fill();
      }
      // los tres aleros redondos: cada uno más pequeño que el de debajo
      const alero = (y, ancho, alto) => {
        const a = ancho / 2;
        c.beginPath(); c.moveTo(180 - a - 8, y); c.quadraticCurveTo(180 - a * .8, y - alto * .25, 180 - a * .56, y - alto); c.lineTo(180 + a * .56, y - alto); c.quadraticCurveTo(180 + a * .8, y - alto * .25, 180 + a + 8, y);
        c.quadraticCurveTo(180, y + 9, 180 - a - 8, y); c.closePath();
        c.fillStyle = degr(c, 180 - a, 0, 180 + a, 0, [[0, '#1f4b86'], [.4, '#3f79bd'], [.6, '#3a72b4'], [1, '#183c6e']]); c.fill();
        c.save(); c.clip(); c.strokeStyle = 'rgba(8,24,54,.3)'; c.lineWidth = 1;
        for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(180 + i * a * .034, y - alto); c.lineTo(180 + i * a * .066, y + 8); c.stroke(); }
        c.restore();
        c.strokeStyle = '#d8b24a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(180 - a - 8, y); c.quadraticCurveTo(180, y + 9, 180 + a + 8, y); c.stroke();
      };
      const cuerpo = (y, ancho, alto) => {
        c.fillStyle = degr(c, 180 - ancho / 2, 0, 180 + ancho / 2, 0, [[0, '#7d1a14'], [.45, '#b8372b'], [1, '#6f1611']]); c.fillRect(180 - ancho / 2, y, ancho, alto);
        c.fillStyle = '#2f6f73'; c.fillRect(180 - ancho / 2, y, ancho, 5); c.fillStyle = '#d8b24a'; for (let x = 180 - ancho / 2 + 3; x < 180 + ancho / 2 - 3; x += 7) c.fillRect(x, y + 1.2, 4, 2.6);
      };
      cuerpo(318, 150, 58);
      c.fillStyle = '#5e100c'; for (let i = 0; i < 9; i++) c.fillRect(110 + i * 17.5, 330, 9, 46);
      c.fillStyle = '#d8b24a'; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) c.fillRect(113.5 + i * 17.5, 338 + k * 12, 2, 2);
      alero(318, 190, 34); cuerpo(266, 118, 22); alero(266, 146, 32); cuerpo(216, 86, 20); alero(216, 106, 40);
      c.fillStyle = '#1f4e8c'; c.fillRect(168, 228, 24, 12); c.strokeStyle = '#d8b24a'; c.lineWidth = 1.2; c.strokeRect(168, 228, 24, 12);
      halo(c, 180, 164, 26, 'rgba(255,230,150,.6)');
      c.fillStyle = '#e2b93f'; c.beginPath(); c.ellipse(180, 170, 6.5, 8, 0, 0, TAU); c.fill(); c.fillRect(178.6, 152, 2.8, 12); c.beginPath(); c.arc(180, 152, 3, 0, TAU); c.fill();
      // la terraza de mármol, en tres gradas con su balaustrada
      for (let i = 0; i < 3; i++) {
        const y = 376 + i * 14, m = 40 - i * 20;
        c.fillStyle = ['#f6f2e6', '#efeadb', '#e7e1cf'][i]; c.fillRect(m, y, W - m * 2, 16);
        c.fillStyle = '#d2cab5'; c.fillRect(m, y + 13, W - m * 2, 2);
        c.fillStyle = '#fbf8ef'; for (let x = m + 4; x < W - m - 4; x += 13) { c.fillRect(x, y - 7, 3, 8); c.beginPath(); c.arc(x + 1.5, y - 8, 2.2, 0, TAU); c.fill(); }
        c.fillRect(m, y - 3, W - m * 2, 1.6);
      }
      c.fillStyle = '#e7e1cf'; c.fillRect(0, 418, W, 22);
      c.fillStyle = '#dcd5c0'; c.beginPath(); c.moveTo(150, 376); c.lineTo(210, 376); c.lineTo(226, 440); c.lineTo(134, 440); c.closePath(); c.fill();   // la escalinata, por el centro
      c.strokeStyle = 'rgba(90,80,60,.25)'; c.lineWidth = 1; for (let y = 384; y < 440; y += 8) { const u = (y - 376) / 64; c.beginPath(); c.moveTo(150 - 16 * u, y); c.lineTo(210 + 16 * u, y); c.stroke(); }
      for (let i = 0; i < 12; i++) c.fillRect(r() * W, 424 + r() * 14, 10 + r() * 14, .8);
    },
    // 9 · Las montañas Amarillas (Huangshan): riscos de granito, pinos torcidos y mar de nubes, como en una tinta
    huangshan(c) {
      c.fillStyle = degr(c, 0, 0, 0, H, [[0, '#e9e2cf'], [.5, '#f1ecdc'], [1, '#dcd8c8']]); c.fillRect(0, 0, W, H + SUELO);
      const r = azar(52);
      halo(c, 276, 84, 80, 'rgba(240,170,150,.35)');
      c.fillStyle = '#c8544a'; c.beginPath(); c.arc(276, 84, 17, 0, TAU); c.fill();
      // un risco: columna de granito con la cima partida
      const risco = (x, base, ancho, alto, col) => {
        c.fillStyle = col; c.beginPath(); c.moveTo(x - ancho * .62, base);
        c.lineTo(x - ancho * .5, base - alto * .5); c.lineTo(x - ancho * .34, base - alto * .58); c.lineTo(x - ancho * .28, base - alto * .86);
        c.lineTo(x - ancho * .08, base - alto); c.lineTo(x + ancho * .1, base - alto * .93); c.lineTo(x + ancho * .2, base - alto * .7);
        c.lineTo(x + ancho * .4, base - alto * .62); c.lineTo(x + ancho * .5, base - alto * .3); c.lineTo(x + ancho * .66, base); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(30,34,40,.16)'; c.lineWidth = 1;
        for (let i = 0; i < 5; i++) { const u = (i + .5) / 5 - .5; c.beginPath(); c.moveTo(x + u * ancho * .7, base - alto * (.2 + r() * .1)); c.lineTo(x + u * ancho * .5, base - alto * (.6 + r() * .3) * (1 - Math.abs(u))); c.stroke(); }
      };
      const pino = (x, y, k, lado) => {
        c.save(); c.translate(x, y); c.scale(k * lado, k);
        c.strokeStyle = '#2a2c2e'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(3, -12, 12, -17); c.quadraticCurveTo(20, -20, 27, -19); c.stroke();
        c.lineWidth = 1.3; c.beginPath(); c.moveTo(7, -14); c.lineTo(2, -22); c.stroke();
        c.fillStyle = '#34503f'; for (const [px, py, a] of [[23, -22, 13], [9, -25, 10], [-1, -24, 7], [33, -18, 8]]) { c.beginPath(); c.ellipse(px, py, a, 3.2, 0, 0, TAU); c.fill(); }
        c.fillStyle = '#49695a'; for (const [px, py, a] of [[21, -24, 8], [8, -27, 6]]) { c.beginPath(); c.ellipse(px, py, a, 1.8, 0, 0, TAU); c.fill(); }
        c.restore();
      };
      const niebla = (y, alto, a) => { c.fillStyle = degr(c, 0, y, 0, y + alto, [[0, 'rgba(244,241,230,0)'], [.5, `rgba(244,241,230,${a})`], [1, 'rgba(244,241,230,0)']]); c.fillRect(0, y, W, alto); };
      for (const [x, a, h] of [[40, 60, 150], [118, 44, 190], [214, 70, 160], [318, 56, 200]]) risco(x, 300, a, h, '#c2c4c2');
      niebla(232, 80, .85);
      for (const [x, a, h] of [[80, 70, 190], [176, 54, 250], [270, 80, 210], [352, 50, 170]]) risco(x, 356, a, h, '#989d9f');
      pino(170, 110, .9, 1); pino(262, 150, .8, -1);
      niebla(292, 84, .9);
      // el mar de nubes: lomos blancos
      c.fillStyle = 'rgba(250,248,240,.92)';
      for (let i = 0; i < 9; i++) { const x = i * 46 + r() * 20 - 10, y = 344 + r() * 14; c.beginPath(); c.ellipse(x, y, 40 + r() * 16, 11, 0, 0, TAU); c.fill(); }
      for (const [x, a, h] of [[26, 90, 150], [328, 104, 170]]) risco(x, 440, a, h, '#5d6468');
      pino(4, 296, 1.25, 1); pino(338, 272, 1.2, -1);
      // el sendero de losas, tallado en la roca
      c.fillStyle = degr(c, 0, 406, 0, 440, [[0, 'rgba(110,116,116,0)'], [1, '#7f8686']]); c.fillRect(0, 406, W, 34);
      c.strokeStyle = 'rgba(40,44,48,.25)'; c.lineWidth = 1; for (let x = -6; x < W; x += 30) { c.beginPath(); c.moveTo(x, 426); c.lineTo(x + 22, 426); c.lineTo(x + 26, 440); c.stroke(); }
    },
    // 10 · El puerto de los juncos, al atardecer
    puerto(c) {
      c.fillStyle = degr(c, 0, 0, 0, 300, [[0, '#5a4a86'], [.45, '#c96f7e'], [.8, '#f4a968'], [1, '#fbd590']]); c.fillRect(0, 0, W, 300);
      const r = azar(93);
      halo(c, 176, 286, 150, 'rgba(255,225,150,.7)');
      c.fillStyle = '#fbe9b0'; c.beginPath(); c.arc(176, 290, 30, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(120,70,110,.5)'; for (const [x, y, a] of [[70, 96, 60], [270, 70, 76], [318, 150, 40], [130, 170, 36]]) { c.beginPath(); c.ellipse(x, y, a, 6, 0, 0, TAU); c.ellipse(x + a * .3, y - 5, a * .5, 5, 0, 0, TAU); c.fill(); }
      // la costa del fondo, con su pagoda
      c.fillStyle = '#6a4a7a'; c.beginPath(); c.moveTo(0, 300); c.lineTo(0, 268); c.quadraticCurveTo(40, 240, 84, 262); c.quadraticCurveTo(110, 276, 140, 300); c.closePath(); c.fill();
      for (let i = 0; i < 5; i++) { const y = 246 - i * 9, a = 17 - i * 2.4; c.fillStyle = '#4c3460'; c.fillRect(44 - a * .32, y - 7, a * .64, 8); c.beginPath(); c.moveTo(44 - a, y + 1); c.quadraticCurveTo(44 - a * .6, y - 1, 44 - a * .4, y - 4); c.lineTo(44 + a * .4, y - 4); c.quadraticCurveTo(44 + a * .6, y - 1, 44 + a, y + 1); c.closePath(); c.fill(); }
      c.fillStyle = '#4c3460'; c.fillRect(43.4, 196, 1.2, 10);
      c.fillStyle = '#7a5586'; c.beginPath(); c.moveTo(W, 300); c.lineTo(W, 276); c.quadraticCurveTo(320, 262, 286, 284); c.quadraticCurveTo(270, 294, 256, 300); c.closePath(); c.fill();
      // el mar
      c.fillStyle = degr(c, 0, 300, 0, 440, [[0, '#f0b278'], [.3, '#b77a8c'], [1, '#3f3f72']]); c.fillRect(0, 300, W, 140 + SUELO);
      c.fillStyle = 'rgba(255,236,170,.5)'; for (let i = 0; i < 26; i++) { const y = 304 + i * 4.4, a = 6 + i * 1.5 + r() * 10; c.fillRect(176 - a / 2 + (r() - .5) * 10, y, a, 1.4); }
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (let i = 0; i < 22; i++) { const x = r() * W, y = 310 + r() * 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 22, y); c.stroke(); }
      // un junco: casco panzudo, popa alta y velas de varillas
      const junco = (x, y, k, col, vela) => {
        c.save(); c.translate(x, y); c.scale(k, k);
        c.fillStyle = 'rgba(30,20,50,.25)'; c.beginPath(); c.ellipse(0, 4, 40, 4, 0, 0, TAU); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(-38, -10); c.quadraticCurveTo(-30, 4, -10, 5); c.lineTo(22, 5); c.quadraticCurveTo(36, 3, 40, -20); c.lineTo(28, -18); c.lineTo(24, -9); c.lineTo(-26, -9); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-26, -9, 50, 2);
        const palo = (px, alto, ancho) => {
          c.fillStyle = col; c.fillRect(px - .9, -9 - alto, 1.8, alto);
          c.fillStyle = vela; c.beginPath(); c.moveTo(px - ancho * .5, -12); c.lineTo(px + ancho * .5, -14); c.quadraticCurveTo(px + ancho * .62, -12 - alto * .5, px + ancho * .36, -8 - alto); c.lineTo(px - ancho * .4, -10 - alto * .92); c.quadraticCurveTo(px - ancho * .62, -12 - alto * .5, px - ancho * .5, -12); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(40,16,20,.4)'; c.lineWidth = .8; for (let i = 1; i < 6; i++) { const yy = -12 - alto * .92 * i / 6; c.beginPath(); c.moveTo(px - ancho * .56, yy); c.lineTo(px + ancho * .56, yy - 1.5); c.stroke(); }
        };
        palo(-14, 44, 24); palo(8, 58, 30); palo(30, 30, 14);
        c.restore();
      };
      junco(282, 316, .5, '#4a3256', '#7d4a66');
      junco(96, 330, .78, '#3c2646', '#a8483f');
      junco(256, 366, 1.2, '#2e1c36', '#b8443a');
      // el muelle: tablones, norays y una maroma
      c.fillStyle = degr(c, 0, 410, 0, 440, [[0, '#6b4a3a'], [1, '#4e3428']]); c.fillRect(0, 412, W, 28);
      c.fillStyle = 'rgba(255,220,170,.18)'; c.fillRect(0, 412, W, 1.6);
      c.strokeStyle = 'rgba(20,10,10,.35)'; c.lineWidth = 1; for (let x = 10; x < W; x += 34) { c.beginPath(); c.moveTo(x, 413); c.lineTo(x - 5, 440); c.stroke(); }
      for (const x of [22, 126, 236, 338]) { c.fillStyle = '#3a2620'; c.fillRect(x - 5, 394, 10, 22); c.fillStyle = '#5a3c30'; c.fillRect(x - 6.5, 392, 13, 4.5); c.fillStyle = 'rgba(255,220,170,.25)'; c.fillRect(x - 5, 396.5, 2, 19); }
      c.strokeStyle = '#d9b88a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(22, 400); c.quadraticCurveTo(74, 416, 126, 400); c.moveTo(236, 400); c.quadraticCurveTo(287, 416, 338, 400); c.stroke();
    },
  };
  const SUELOS = {
    muralla: ['#a48a61', '#8c734f'], ciudad: ['#d9d2c0', '#b9b09a'], guilin: ['#7a6748', '#5f4f36'], bambu: ['#2a4f32', '#1d3b25'], mercado: ['#2a1a26', '#1a0f18'],
    jardin: ['#8f9a8c', '#6f7a70'], dunhuang: ['#a8683a', '#83502c'], cielo: ['#d6cfba', '#b3ab94'], huangshan: ['#6a7172', '#4f5657'], puerto: ['#46301f', '#2f1f14'],
  };

  // El fondo entero de una pantalla (campo + franja de suelo)
  function fondo(c, id) {
    c.save();
    (FONDOS[id] || FONDOS.muralla)(c);
    const [luz, sombra] = SUELOS[id] || SUELOS.muralla;
    c.fillStyle = degr(c, 0, H, 0, H + SUELO, [[0, luz], [1, sombra]]); c.fillRect(0, H, W, SUELO);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, H, W, 1.5);
    c.fillStyle = 'rgba(0,0,0,.16)';
    const r = azar(id.length * 7);
    for (let i = 0; i < 26; i++) c.fillRect(r() * W, H + 5 + r() * 16, 6 + r() * 12, 1.2);
    c.restore();
  }

  // La croqueta al vapor (un jiaozi redondo, diga lo que diga el maestro): masa clara, pliegues en remolino y un borde de tinta
  function croqueta(c, x, y, r, giro) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(40,24,10,.2)'; c.beginPath(); c.arc(1.5, 2.5, r, 0, TAU); c.fill();
    const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05);
    g.addColorStop(0, '#fffdf4'); g.addColorStop(.55, '#f6e7c6'); g.addColorStop(1, '#d9b982');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = '#5b3d22'; c.lineWidth = Math.max(1.2, r * .09); c.stroke();
    c.rotate(giro);
    c.strokeStyle = 'rgba(132,92,48,.75)'; c.lineWidth = Math.max(1, r * .07); c.lineCap = 'round';
    const n = r < 12 ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      c.beginPath(); c.moveTo(Math.cos(a) * r * .12, Math.sin(a) * r * .12);
      c.quadraticCurveTo(Math.cos(a + .7) * r * .45, Math.sin(a + .7) * r * .45, Math.cos(a + .95) * r * .72, Math.sin(a + .95) * r * .72); c.stroke();
    }
    c.fillStyle = '#e7cf9f'; c.beginPath(); c.arc(0, 0, r * .13, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - r * .42, y - r * .5, r * .2, r * .11, -.7, 0, TAU); c.fill();
  }

  // Tablas: la viga de laca roja no se rompe; la de bambú, sí
  function tabla(c, p) {
    c.save();
    c.fillStyle = 'rgba(30,16,8,.22)'; c.fillRect(p.x + 2, p.y + 3, p.w, p.h);
    if (p.rompe) {
      c.fillStyle = degr(c, 0, p.y, 0, p.y + p.h, [[0, '#e6cc8a'], [.5, '#cfae66'], [1, '#a98445']]); c.fillRect(p.x, p.y, p.w, p.h);
      c.strokeStyle = '#6f5226'; c.lineWidth = 1.2; c.strokeRect(p.x + .6, p.y + .6, p.w - 1.2, p.h - 1.2);
      c.strokeStyle = 'rgba(111,82,38,.7)'; c.lineWidth = 1;
      for (let x = p.x + 14; x < p.x + p.w - 4; x += 14) { c.beginPath(); c.moveTo(x, p.y + 1); c.lineTo(x, p.y + p.h - 1); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(p.x + 2, p.y + 2.5); c.lineTo(p.x + p.w - 2, p.y + 2.5); c.stroke();
    } else {
      c.fillStyle = degr(c, 0, p.y, 0, p.y + p.h, [[0, '#d2493b'], [.45, '#b3261e'], [1, '#7d1610']]); c.fillRect(p.x, p.y, p.w, p.h);
      c.fillStyle = '#d8b24a'; c.fillRect(p.x, p.y, 6, p.h); c.fillRect(p.x + p.w - 6, p.y, 6, p.h); c.fillRect(p.x + 6, p.y + p.h - 2.5, p.w - 12, 1.2);
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(p.x, p.y + 1, p.w, 1.5);
      c.strokeStyle = '#5e100c'; c.lineWidth = 1; c.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
    }
    c.restore();
  }

  // La escalera de bambú: dos largueros con sus nudos y un peldaño cada 14
  function escalera(c, e) {
    const a = 9, alto = e.b - e.y;
    c.save(); c.lineCap = 'round';
    c.fillStyle = 'rgba(30,16,8,.2)'; c.fillRect(e.x - a + 2, e.y + 2, a * 2, alto);
    for (let y = e.b - 9; y > e.y + 4; y -= 14) { c.strokeStyle = '#6f5226'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(e.x - a, y); c.lineTo(e.x + a, y); c.stroke(); c.strokeStyle = '#e0c583'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(e.x - a + 1, y - .6); c.lineTo(e.x + a - 1, y - .6); c.stroke(); }
    for (const d of [-a, a]) {
      c.strokeStyle = '#6f5226'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(e.x + d, e.b); c.lineTo(e.x + d, e.y - 9); c.stroke();
      c.strokeStyle = '#cfae66'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(e.x + d, e.b); c.lineTo(e.x + d, e.y - 9); c.stroke();
      c.strokeStyle = 'rgba(111,82,38,.8)'; c.lineWidth = 1; for (let y = e.b - 16; y > e.y - 6; y -= 28) { c.beginPath(); c.moveTo(e.x + d - 2, y); c.lineTo(e.x + d + 2, y); c.stroke(); }
    }
    c.restore();
  }

  // Aviso de que va a caer una croqueta: una vaporera de bambú asomada arriba, que se abre; «u» va de 0 (acaba de asomar) a 1 (cae ya)
  function vaporera(c, x, r, u, t) {
    const a = Math.max(20, r + 9), y = -22 + 26 * Math.min(1, u * 3);
    c.save(); c.translate(x, y);
    c.globalAlpha = .5 + .5 * Math.abs(Math.sin(t * 9)); halo(c, 0, 16, a * 2, 'rgba(255,255,255,.75)'); c.globalAlpha = 1;
    c.fillStyle = '#b98a4a'; c.fillRect(-a, 0, a * 2, 13); c.fillStyle = '#e2c488'; c.fillRect(-a, 0, a * 2, 3); c.fillRect(-a, 9, a * 2, 2);
    c.strokeStyle = '#6f5226'; c.lineWidth = 1.2; c.strokeRect(-a + .6, .6, a * 2 - 1.2, 11.8);
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * a * .5, 20 + 5 * Math.sin(t * 6 + i) + u * 8, 3 + u * 2.5, 0, TAU); c.fill(); }
    c.fillStyle = '#b3261e'; c.beginPath(); c.moveTo(-6, 16); c.lineTo(6, 16); c.lineTo(0, 24 + 3 * Math.sin(t * 12)); c.closePath(); c.fill();
    c.restore();
  }

  // El palillo: de madera, con la punta lacada. Si está clavado (gancho), tiembla un poco y lleva su garfio dorado
  function palillo(c, p, pie, t) {
    const tiembla = p.clavado > 0 ? Math.sin(t * 40) * .5 : 0, x = p.x + tiembla;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#4a2c14'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, pie); c.lineTo(x, p.y + 2); c.stroke();
    c.strokeStyle = '#c99657'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, pie); c.lineTo(x, p.y + 2); c.stroke();
    c.strokeStyle = '#b3261e'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, Math.min(pie, p.y + 14)); c.lineTo(x, p.y + 2); c.stroke();
    if (p.clavado > 0) { c.strokeStyle = '#d8b24a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, p.y + 7); c.lineTo(x, p.y + 1.5); c.lineTo(x + 6, p.y + 7); c.stroke(); }
    c.restore();
  }

  // Las ayudas: una ficha de jade claro con su dibujo
  const DIBUJOS = {
    doble(c) { for (const d of [-3, 3]) { c.strokeStyle = '#7a4a26'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(d, 6); c.lineTo(d, -6); c.stroke(); c.strokeStyle = '#b3261e'; c.beginPath(); c.moveTo(d, -2); c.lineTo(d, -6); c.stroke(); } },
    gancho(c) { c.strokeStyle = '#7a4a26'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 6.5); c.lineTo(0, -3); c.stroke(); c.strokeStyle = '#b8860b'; c.beginPath(); c.moveTo(-5, 0); c.lineTo(0, -6); c.lineTo(5, 0); c.stroke(); },
    te(c) { c.fillStyle = '#2f6f73'; c.beginPath(); c.moveTo(-5.5, -1.5); c.lineTo(5.5, -1.5); c.quadraticCurveTo(5, 5.5, 0, 5.5); c.quadraticCurveTo(-5, 5.5, -5.5, -1.5); c.fill(); c.strokeStyle = '#2f6f73'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-2, -4); c.quadraticCurveTo(-3.5, -6, -2, -7.5); c.moveTo(2, -4); c.quadraticCurveTo(.5, -6, 2, -7.5); c.stroke(); },
    farol(c) { c.fillStyle = '#c62f25'; c.beginPath(); c.ellipse(0, .5, 5, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#b8860b'; c.fillRect(-2.6, -7, 5.2, 1.8); c.fillRect(-2.6, 6, 5.2, 1.6); c.fillStyle = 'rgba(255,220,150,.7)'; c.beginPath(); c.ellipse(-1.4, 0, 1.4, 3.4, 0, 0, TAU); c.fill(); },
    petardo(c) { c.save(); c.rotate(.5); c.fillStyle = '#c62f25'; c.fillRect(-3, -4.5, 6, 10.5); c.fillStyle = '#b8860b'; c.fillRect(-3, -4.5, 6, 1.6); c.fillRect(-3, 4.4, 6, 1.6); c.strokeStyle = '#5b3d22'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -4.5); c.quadraticCurveTo(2.5, -7, .5, -8.5); c.stroke(); c.restore(); c.fillStyle = '#e8862a'; c.beginPath(); c.arc(-3.4, -7.6, 1.5, 0, TAU); c.fill(); },
    vida(c) { c.fillStyle = '#c62f25'; c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-9, -1, -5, -8, 0, -3); c.bezierCurveTo(5, -8, 9, -1, 0, 6); c.fill(); },
  };
  function ayuda(c, tipo, x, y, r, t, parpadea) {
    if (parpadea && Math.floor(t * 8) % 2) return;
    c.save(); c.translate(x, y + Math.sin(t * 5 + x) * 1.2);
    halo(c, 0, 0, r * 2.2, 'rgba(255,236,170,.5)');
    c.fillStyle = '#f6f1dc'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = '#c9a227'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(58,125,107,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r - 2.6, 0, TAU); c.stroke();
    c.lineCap = 'round'; c.lineJoin = 'round';
    (DIBUJOS[tipo] || DIBUJOS.farol)(c);
    c.restore();
  }

  raiz.CroquetasPinta = { W, H, SUELO, fondo, croqueta, tabla, escalera, vaporera, palillo, ayuda, farolillo, halo };
})(typeof self !== 'undefined' ? self : this);
