// «Cruza, Briska»: todo lo que se dibuja. Sin imágenes: se pinta en el canvas, visto desde arriba, en unidades del motor
// (filas de 40 de alto y 360 de ancho). Tinta plana y colores de estampa: añil, bermellón, arroz y musgo.
(function (raiz) {
  const W = 360, C = 40, TAU = Math.PI * 2;
  const ruido = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const caja = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const TINTA = '#1d2433';

  // ---------- el suelo de cada fila ----------
  const SUELOS = {
    jardin: ['#7fa25a', '#779a54'], orilla: ['#cdb98a', '#c5b081'], acera: ['#b9b3a6', '#b0aa9d'],
    lonja: ['#8fa3a6', '#879b9e'], anden: ['#c9c4b8', '#c1bcb0'],
  };
  function fila(c, f, n, y, t, M) {
    if (f.tipo === 'suelo') {
      const [a, b] = SUELOS[f.tema] || SUELOS.jardin;
      c.fillStyle = n % 2 ? a : b; c.fillRect(0, y, W, C);
      if (f.tema === 'jardin') {   // matas de hierba y alguna flor de cerezo caída
        for (let i = 0; i < 7; i++) {
          const x = ruido(n, i) * W, yy = y + 6 + ruido(i, n) * 28;
          if (ruido(n + 5, i) < .22) { c.fillStyle = '#f3c6d0'; c.beginPath(); c.arc(x, yy, 2.2, 0, TAU); c.fill(); }
          else { c.strokeStyle = '#5f8344'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 3, yy + 3); c.lineTo(x - 1, yy - 2); c.moveTo(x, yy + 3); c.lineTo(x + 1, yy - 3); c.moveTo(x + 3, yy + 3); c.lineTo(x + 4, yy - 1); c.stroke(); }
        }
      } else if (f.tema === 'acera' || f.tema === 'anden') {
        c.strokeStyle = 'rgba(60,55,45,.16)'; c.lineWidth = 1;
        c.beginPath(); for (let x = (n % 2) * 20; x <= W; x += 40) { c.moveTo(x, y); c.lineTo(x, y + C); } c.moveTo(0, y + C / 2); c.lineTo(W, y + C / 2); c.stroke();
        if (f.tema === 'anden') {   // la banda amarilla de botones del andén
          c.fillStyle = '#e8c53a'; c.fillRect(0, y + 4, W, 9); c.fillStyle = 'rgba(120,90,0,.35)';
          for (let x = 5; x < W; x += 10) { c.beginPath(); c.arc(x, y + 8.5, 1.6, 0, TAU); c.fill(); }
        }
      } else if (f.tema === 'lonja') {   // suelo mojado del mercado
        for (let i = 0; i < 4; i++) { const x = ruido(n, i + 9) * W, yy = y + 8 + ruido(i, n + 3) * 24; c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(x, yy, 12 + ruido(i, n) * 10, 3.5, 0, 0, TAU); c.fill(); }
      } else if (f.tema === 'orilla') {
        for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(120,100,60,.3)'; c.beginPath(); c.arc(ruido(n, i + 20) * W, y + 5 + ruido(i, n + 7) * 30, 1.3, 0, TAU); c.fill(); }
      }
      for (const col of f.rocas) estorbo(c, f.tema, col * C + C / 2, y + C / 2, ruido(n, col));
    } else if (f.tipo === 'calle') {
      const mercado = f.tema === 'mercado';
      c.fillStyle = mercado ? (n % 2 ? '#6f8386' : '#687c7f') : (n % 2 ? '#4a4d57' : '#44474f'); c.fillRect(0, y, W, C);
      if (mercado) {   // raya amarilla de paso de carretillas
        c.fillStyle = 'rgba(232,197,58,.75)'; for (let x = 6; x < W; x += 30) c.fillRect(x, y + C - 2.5, 16, 2.5);
      } else {
        c.fillStyle = 'rgba(244,240,228,.9)';
        for (let x = 128; x < 232; x += 15) c.fillRect(x, y + 4, 8, C - 8);   // el paso de cebra, que cruza todos los carriles
        c.fillStyle = 'rgba(244,240,228,.55)'; for (let x = 4; x < W; x += 36) if (x < 108 || x > 236) c.fillRect(x, y + C - 1.5, 18, 2);
      }
    } else if (f.tipo === 'via') {
      c.fillStyle = n % 2 ? '#8b8478' : '#857e72'; c.fillRect(0, y, W, C);
      for (let i = 0; i < 26; i++) { c.fillStyle = ruido(n, i) < .5 ? 'rgba(60,55,48,.35)' : 'rgba(230,225,210,.3)'; c.fillRect(ruido(n, i + 40) * W, y + ruido(i, n) * C, 2.4, 2.4); }
      c.fillStyle = '#5c4a3a'; for (let x = 4; x < W; x += 16) c.fillRect(x, y + 6, 7, C - 12);   // traviesas
      const e = M.tren(f, t), rojo = e.estado !== 'libre';
      c.fillStyle = rojo && e.estado === 'aviso' ? '#e9b1a6' : '#d8dce2'; c.fillRect(0, y + 10, W, 3); c.fillRect(0, y + C - 13, W, 3);   // raíles
      // las dos luces del paso, una a cada lado: parpadean antes de que llegue el tren
      for (const [x, k] of [[9, 0], [W - 9, 1]]) {
        c.fillStyle = TINTA; caja(c, x - 7, y + 3, 14, 15, 3); c.fill();
        const enc = rojo && (e.estado === 'tren' || (Math.floor(t * 7) + k) % 2 === 0);
        c.fillStyle = enc ? '#ff5a3c' : '#5a2a26'; c.beginPath(); c.arc(x, y + 10.5, 4.6, 0, TAU); c.fill();
        if (enc) { c.fillStyle = 'rgba(255,90,60,.28)'; c.beginPath(); c.arc(x, y + 10.5, 11, 0, TAU); c.fill(); }
      }
      if (e.estado === 'aviso') { c.fillStyle = `rgba(226,71,58,${.1 + .12 * Math.abs(Math.sin(t * 11))})`; c.fillRect(0, y, W, C); }
    } else {   // agua: río de troncos y fila de nenúfares
      c.fillStyle = n % 2 ? '#3f7fa6' : '#3a789e'; c.fillRect(0, y, W, C);
      c.strokeStyle = 'rgba(214,236,244,.38)'; c.lineWidth = 1.3;   // ondas: medios arcos, como escamas
      const corre = f.tipo === 'rio' ? (f.v * t * .35) % 40 : Math.sin(t * .8 + n) * 3;
      c.beginPath();
      for (let k = 0; k < 2; k++) for (let x = -40 + corre + k * 20; x < W + 40; x += 40) { c.moveTo(x + 9, y + 12 + k * 18); c.arc(x, y + 12 + k * 18, 9, 0, Math.PI, true); }
      c.stroke();
      carpa(c, n, y, t);
      if (f.tipo === 'nenu') for (const col of f.pads) nenufar(c, col * C + C / 2, y + C / 2, ruido(n, col), t);
    }
  }

  // una carpa bajo el agua, de adorno: cada fila de agua tiene la suya, a su aire
  function carpa(c, n, y, t) {
    const dir = ruido(n, 77) < .5 ? 1 : -1, v = 9 + ruido(n, 78) * 9, x = (((ruido(n, 79) * 460 + dir * v * t) % 460) + 460) % 460 - 50;
    const yy = y + 12 + ruido(n, 80) * 16, col = ['#f08a4b', '#f6efe4', '#e2473a', '#f2c14e'][Math.floor(ruido(n, 81) * 4)];
    c.save(); c.translate(x, yy); c.scale(dir, 1); c.globalAlpha = .72;
    const cola = Math.sin(t * 5 + n) * 4;
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 11, 4.4, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(-18, -5 + cola); c.lineTo(-15, cola * .5); c.lineTo(-18, 5 + cola); c.closePath(); c.fill();
    if (col === '#f6efe4') { c.fillStyle = '#e2473a'; c.beginPath(); c.ellipse(2, -.5, 4, 2.6, 0, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(20,30,50,.7)'; c.beginPath(); c.arc(7.5, -1.4, .9, 0, TAU); c.fill();
    c.restore();
  }
  function nenufar(c, x, y, k, t) {
    const r = 15.5, g = k * TAU, m = Math.sin(t * 1.4 + k * 9) * .8;
    c.fillStyle = 'rgba(20,50,70,.28)'; c.beginPath(); c.arc(x + 1.5, y + 3 + m, r, 0, TAU); c.fill();
    c.fillStyle = '#5c9a4a'; c.beginPath(); c.moveTo(x, y + m); c.arc(x, y + m, r, g + .28, g + TAU - .28); c.closePath(); c.fill();
    c.strokeStyle = '#3f7436'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(40,90,45,.5)'; c.lineWidth = .9; c.beginPath();
    for (let i = 1; i < 6; i++) { const a = g + .28 + i * (TAU - .56) / 6; c.moveTo(x, y + m); c.lineTo(x + Math.cos(a) * (r - 3), y + m + Math.sin(a) * (r - 3)); }
    c.stroke();
    if (k < .4) {   // algunos, con su flor
      const fx = x + Math.cos(g + Math.PI) * 6, fy = y + m + Math.sin(g + Math.PI) * 6;
      c.fillStyle = '#f6b9c8'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.ellipse(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 3, 1.9, a, 0, TAU); c.fill(); }
      c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(fx, fy, 1.7, 0, TAU); c.fill();
    }
  }

  // ---------- lo que no deja pasar ----------
  function estorbo(c, tema, x, y, k) {
    c.fillStyle = 'rgba(20,25,35,.22)'; c.beginPath(); c.ellipse(x + 2, y + 13, 14, 4.5, 0, 0, TAU); c.fill();
    if (tema === 'acera') {   // máquina de bebidas
      const col = k < .5 ? '#d8402f' : '#2f6fb5';
      c.fillStyle = col; caja(c, x - 13, y - 16, 26, 31, 3); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#f4efe2'; caja(c, x - 10, y - 13, 20, 13, 1.5); c.fill();
      const latas = ['#e2473a', '#3a8f5f', '#f2c14e', '#2f6fb5', '#f08a4b'];
      for (let i = 0; i < 5; i++) { c.fillStyle = latas[(i + Math.floor(k * 5)) % 5]; c.fillRect(x - 8.5 + i * 3.7, y - 11, 2.6, 4); c.fillRect(x - 8.5 + i * 3.7, y - 5.5, 2.6, 4); }
      c.fillStyle = 'rgba(20,25,35,.75)'; c.fillRect(x - 8, y + 6, 16, 5);
    } else if (tema === 'lonja') {   // cajas de pescado con hielo
      for (const [dx, dy, w] of [[-13, -1, 15], [1, 1, 13], [-7, -13, 16]]) {
        c.fillStyle = '#f4f1e8'; caja(c, x + dx, y + dy, w, 11, 1.5); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.1; c.stroke();
        c.fillStyle = '#cfe4ea'; c.fillRect(x + dx + 1.5, y + dy + 1.5, w - 3, 3.4);
        c.fillStyle = '#e2473a'; c.beginPath(); c.ellipse(x + dx + w / 2, y + dy + 3.2, w / 2 - 3.5, 1.5, 0, 0, TAU); c.fill();
      }
    } else if (tema === 'jardin' && k < .55) {   // farol de piedra
      c.fillStyle = '#9a968c'; c.strokeStyle = TINTA; c.lineWidth = 1.3;
      caja(c, x - 9, y + 7, 18, 6, 1.5); c.fill(); c.stroke();
      c.fillRect(x - 3.5, y - 2, 7, 10); c.strokeRect(x - 3.5, y - 2, 7, 10);
      caja(c, x - 8, y - 11, 16, 10, 1.5); c.fill(); c.stroke();
      c.fillStyle = '#f2c14e'; c.fillRect(x - 3.5, y - 8.5, 7, 5);
      c.fillStyle = '#7f7b72'; c.beginPath(); c.moveTo(x - 13, y - 10); c.quadraticCurveTo(x, y - 20, x + 13, y - 10); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#9a968c'; c.beginPath(); c.arc(x, y - 17, 2.4, 0, TAU); c.fill(); c.stroke();
    } else if (tema === 'jardin') {   // mata recortada, redonda
      c.fillStyle = '#3f6e3a'; c.strokeStyle = '#2a4a2a'; c.lineWidth = 1.3;
      c.beginPath(); c.arc(x - 6, y + 3, 9, 0, TAU); c.arc(x + 6, y + 4, 8.5, 0, TAU); c.arc(x, y - 5, 10, 0, TAU); c.fill();
      c.fillStyle = '#5d8f4e'; c.beginPath(); c.arc(x - 3, y - 8, 4.5, 0, TAU); c.arc(x + 6, y + 1, 3.4, 0, TAU); c.fill();
      c.fillStyle = '#f3c6d0'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - 8 + i * 8 + k * 3, y - 3 + (i % 2) * 7, 1.6, 0, TAU); c.fill(); }
    } else {   // roca
      c.fillStyle = '#8d8a84'; c.strokeStyle = TINTA; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(x - 14, y + 10); c.lineTo(x - 11, y - 5); c.lineTo(x - 2, y - 13); c.lineTo(x + 9, y - 8); c.lineTo(x + 14, y + 10); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(x - 9, y - 4); c.lineTo(x - 2, y - 11); c.lineTo(x + 3, y - 8); c.lineTo(x - 4, y - 1); c.closePath(); c.fill();
      c.fillStyle = '#6f9a55'; c.beginPath(); c.ellipse(x + 4, y + 8, 7, 2.6, 0, 0, TAU); c.fill();
    }
  }

  // ---------- lo que se mueve ----------
  const COCHES = [['#2a2f3a', '#f2c14e'], ['#3a8f5f', '#f4efe2'], ['#f4efe2', null], ['#c9402f', null]];   // taxi negro, taxi verde, utilitario blanco, rojo
  function coche(c, x, y, w, k, dir) {
    c.save(); c.translate(x + w / 2, y + C / 2); c.scale(dir, 1);
    const a = w / 2, h = 13;
    c.fillStyle = 'rgba(15,18,25,.3)'; caja(c, -a + 1, -h + 4, w, h * 2, 6); c.fill();
    if (w > 80) {   // autobús
      c.fillStyle = '#e9e4d4'; caja(c, -a, -h - 1, w, h * 2 + 2, 5); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#3a8f5f'; c.fillRect(-a + 1, -3, w - 2, 6);
      c.fillStyle = '#b9c6cf'; caja(c, -a + 6, -h + 2, w - 22, h * 2 - 4, 3); c.fill();
      c.fillStyle = '#e9e4d4'; for (let i = 1; i < 5; i++) c.fillRect(-a + 6 + i * (w - 22) / 5 - 1, -h + 2, 2, h * 2 - 4);
      c.fillStyle = '#2a3a48'; caja(c, a - 13, -h + 2, 8, h * 2 - 4, 2); c.fill();
    } else {
      const [carro, luz] = COCHES[k % 4];
      c.fillStyle = carro; caja(c, -a, -h, w, h * 2, 7); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#2a3a48'; caja(c, a - 23, -h + 3, 9, h * 2 - 6, 2.5); c.fill();          // parabrisas
      caja(c, -a + 9, -h + 3, 6, h * 2 - 6, 2); c.fill();                                     // luna de atrás
      c.fillStyle = 'rgba(255,255,255,.14)'; caja(c, -a + 16, -h + 3, w - 40, h * 2 - 6, 2); c.fill();   // techo
      if (luz) { c.fillStyle = luz; caja(c, -4, -3.5, 8, 7, 2); c.fill(); c.strokeStyle = TINTA; c.lineWidth = .8; c.stroke(); }
      c.fillStyle = '#fff3c4'; c.fillRect(a - 2.5, -h + 3, 2.5, 4.5); c.fillRect(a - 2.5, h - 7.5, 2.5, 4.5);   // faros
      c.fillStyle = '#e2473a'; c.fillRect(-a, -h + 3, 2, 4); c.fillRect(-a, h - 7, 2, 4);
    }
    c.restore();
  }
  // la carretilla del mercado: motor redondo delante, conductor de pie y la carga detrás (cajas o un atún)
  function carretilla(c, x, y, w, k, dir) {
    c.save(); c.translate(x + w / 2, y + C / 2); c.scale(dir, 1);
    const a = w / 2;
    c.fillStyle = 'rgba(15,18,25,.3)'; caja(c, -a + 1, -9, w, 24, 4); c.fill();
    c.fillStyle = '#d9b93a'; caja(c, -a, -11, w - 11, 22, 2.5); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.3; c.stroke();
    if (w > 40) {   // un atún entero, que no cabe
      c.fillStyle = '#51607a'; c.beginPath(); c.ellipse(-a + 14, 0, 15, 7.5, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-a + 1, 0); c.lineTo(-a - 6, -7); c.lineTo(-a - 3, 0); c.lineTo(-a - 6, 7); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#cfd6e0'; c.beginPath(); c.ellipse(-a + 15, 3, 11, 3, 0, 0, Math.PI); c.fill();
    } else {
      for (const yy of [-9, 1]) { c.fillStyle = '#f4f1e8'; caja(c, -a + 2.5, yy, 15, 8, 1.2); c.fill(); c.lineWidth = .9; c.stroke(); c.fillStyle = k % 2 ? '#e2473a' : '#f08a4b'; c.fillRect(-a + 5, yy + 2, 10, 2.4); }
    }
    c.fillStyle = '#3a8f5f'; c.beginPath(); c.arc(a - 9, 0, 9.5, 0, TAU); c.fill(); c.lineWidth = 1.3; c.strokeStyle = TINTA; c.stroke();   // el motor
    c.fillStyle = '#2a2f3a'; c.beginPath(); c.arc(a - 9, 0, 3.6, 0, TAU); c.fill();
    c.fillStyle = '#2f6fb5'; c.beginPath(); c.arc(a - 21, 0, 5.2, 0, TAU); c.fill(); c.stroke();   // el conductor, con su gorra
    c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(a - 21, 0, 2.6, 0, TAU); c.fill();
    c.restore();
  }
  function tronco(c, x, y, w, k) {
    const h = 13, yy = y + C / 2;
    c.fillStyle = 'rgba(15,30,45,.3)'; caja(c, x + 1, yy - h + 4, w, h * 2, 9); c.fill();
    c.fillStyle = k % 2 ? '#8a5a36' : '#946440'; caja(c, x, yy - h, w, h * 2, 9); c.fill(); c.strokeStyle = '#4a2f1c'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = 'rgba(60,35,18,.45)'; c.lineWidth = 1.1; c.beginPath();
    for (let i = 0; i < 3; i++) { const yv = yy - 7 + i * 7; c.moveTo(x + 14 + i * 6, yv); c.lineTo(x + w - 18 - (2 - i) * 7, yv); }
    c.stroke();
    c.fillStyle = '#d9b587'; c.beginPath(); c.ellipse(x + w - 6.5, yy, 5, h - 2.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#4a2f1c'; c.lineWidth = 1.1; c.stroke();
    c.strokeStyle = 'rgba(110,70,35,.6)'; c.beginPath(); c.ellipse(x + w - 6.5, yy, 2.6, h - 6.5, 0, 0, TAU); c.stroke();
  }
  function moviles(c, f, y, t, M) {
    const dir = f.v > 0 ? 1 : -1;
    for (const o of M.cosas(f, t)) {
      if (o.x > W + 4 || o.x + o.w < -4) continue;
      if (f.tipo === 'rio') tronco(c, o.x, y, o.w, o.k);
      else if (f.tema === 'mercado') carretilla(c, o.x, y, o.w, o.k, dir);
      else coche(c, o.x, y, o.w, o.k, dir);
    }
  }
  // el tren bala: blanco, con su raya azul y el morro largo. «k» va de 0 a 1 mientras pasa.
  function trenBala(c, f, y, k) {
    const L = 760, x0 = f.dir > 0 ? -L + k * (W + L) : W - k * (W + L), yy = y + C / 2, h = 15;
    c.save(); c.translate(f.dir > 0 ? x0 + L : x0, yy); c.scale(f.dir, 1);   // el morro en x = 0, el tren hacia atrás
    c.fillStyle = 'rgba(15,18,25,.28)'; c.fillRect(-L, -h + 5, L - 30, h * 2);
    c.fillStyle = '#f6f4ee'; c.beginPath(); c.moveTo(-L, -h); c.lineTo(-58, -h); c.quadraticCurveTo(-18, -h + 1, 0, 0); c.quadraticCurveTo(-18, h - 1, -58, h); c.lineTo(-L, h); c.closePath(); c.fill();
    c.strokeStyle = TINTA; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#2f5fa8'; c.fillRect(-L, -2.5, L - 46, 5);
    c.fillStyle = '#2a3a48'; c.beginPath(); c.moveTo(-52, -6); c.quadraticCurveTo(-34, -5, -26, 0); c.quadraticCurveTo(-34, 5, -52, 6); c.closePath(); c.fill();   // la cabina
    c.fillStyle = 'rgba(42,58,72,.75)'; for (let x = -78; x > -L; x -= 13) { c.fillRect(x, -h + 3, 8, 3.2); c.fillRect(x, h - 6.2, 8, 3.2); }
    c.strokeStyle = 'rgba(29,36,51,.5)'; c.lineWidth = 1; c.beginPath(); for (let x = -190; x > -L; x -= 150) { c.moveTo(x, -h); c.lineTo(x, h); } c.stroke();
    c.restore();
  }

  function croqueta(c, x, y, t) {
    const b = Math.sin(t * 4 + x) * 1.5;
    c.fillStyle = 'rgba(20,25,35,.25)'; c.beginPath(); c.ellipse(x, y + 9, 8, 2.6, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, y - 1 + b); c.rotate(-.35);
    c.fillStyle = '#d99a3c'; c.beginPath(); c.ellipse(0, 0, 10, 6.6, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a5516'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = '#f0c36a'; c.beginPath(); c.ellipse(-2, -2, 5, 2.2, 0, 0, TAU); c.fill();
    c.fillStyle = '#a56a1e'; for (const [dx, dy] of [[3, 1.5], [-4, 2.4], [0, 3.4], [5, -1.6]]) c.fillRect(dx, dy, 1.3, 1.3);
    c.restore();
  }

  // ---------- Briska, vista desde arriba, con su cinta en la frente ----------
  // (x, y): centro de su casilla. «alto»: 0 a 1, lo alto que va en el salto. «verde»: ralentizada. «plana»: atropellada.
  function briska(c, x, y, mira, alto, t, verde, plana) {
    const giro = { arr: 0, der: Math.PI / 2, aba: Math.PI, izq: -Math.PI / 2 }[mira] || 0;
    c.fillStyle = `rgba(15,18,25,${.3 - alto * .12})`; c.beginPath(); c.ellipse(x + 1, y + 5, 12 - alto * 3, 9 - alto * 3, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, y - alto * 13); c.rotate(giro); const s = (1 + alto * .16) * (plana ? 1.25 : 1); c.scale(s, plana ? s * .9 : s);
    const pelo = verde ? '#3d6b2a' : '#1c1a1d', borde = verde ? '#cfe88a' : '#efe6d2';
    const cuerpo = () => {
      c.beginPath(); c.ellipse(0, 4, 9.5, 12.5, 0, 0, TAU);                                   // el lomo
      c.moveTo(8.2, -8); c.arc(0, -8, 8.2, 0, TAU);                                           // la cabeza
      c.moveTo(-6, -11); c.ellipse(-8.6, -7.5, 3.6, 6.4, .35, 0, TAU);                         // las orejas, caídas
      c.moveTo(6, -11); c.ellipse(8.6, -7.5, 3.6, 6.4, -.35, 0, TAU);
    };
    const cola = Math.sin(t * 9) * (alto > 0 ? .2 : .55);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = borde; c.lineWidth = 7.5; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(cola * 6, 19, cola * 11, 22); c.stroke();
    c.lineWidth = 3; cuerpo(); c.stroke();                                                    // un filo claro: es negra y hay suelos oscuros
    c.strokeStyle = pelo; c.lineWidth = 4.6; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(cola * 6, 19, cola * 11, 22); c.stroke();
    c.fillStyle = pelo; cuerpo(); c.fill();
    const pata = Math.sin(t * 22) * (alto > 0 ? 2.2 : 0);                                     // las patas asoman al saltar
    for (const [px, py, k] of [[-8.6, -1, 1], [8.6, -1, -1], [-8.2, 11, -1], [8.2, 11, 1]]) { c.beginPath(); c.ellipse(px, py + pata * k, 2.6, 3.4, 0, 0, TAU); c.fill(); }
    c.fillStyle = verde ? '#5b8a3a' : '#35323a'; c.beginPath(); c.ellipse(0, -14.5, 4.4, 3.6, 0, 0, TAU); c.fill();   // el hocico
    c.fillStyle = '#0c0b0d'; c.beginPath(); c.ellipse(0, -17, 1.9, 1.3, 0, 0, TAU); c.fill();
    c.fillStyle = '#f6f1e4'; c.fillRect(-7.6, -9.6, 15.2, 3.2);                               // la cinta blanca, con su sol
    c.fillStyle = '#e2473a'; c.beginPath(); c.arc(0, -8, 1.9, 0, TAU); c.fill();
    c.strokeStyle = '#f6f1e4'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7.6, -8); c.lineTo(-11.5, -4 + cola * 2); c.moveTo(-7.6, -8); c.lineTo(-12, -9 + cola * 2); c.stroke();
    c.restore();
  }

  // ---------- la ola que viene por detrás: de «y» para abajo, todo es mar ----------
  function ola(c, y, alto, t) {
    if (y > alto + 30) return;
    const g = c.createLinearGradient(0, y, 0, y + 160); g.addColorStop(0, '#2b4f86'); g.addColorStop(1, '#172c52');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, alto + 40); c.lineTo(0, y);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, y + Math.sin(x / 26 + t * 2.4) * 5 + Math.sin(x / 9 - t * 3.1) * 2);
    c.lineTo(W, alto + 40); c.closePath(); c.fill();
    // la espuma: garras blancas que se asoman por delante
    c.fillStyle = '#f4efe2';
    for (let i = 0; i < 9; i++) {
      const x = i * 45 + 22 + Math.sin(t * 1.7 + i) * 6, yy = y + Math.sin(x / 26 + t * 2.4) * 5, r = 13 + Math.sin(t * 3 + i * 2) * 3;
      c.beginPath(); c.arc(x, yy, r, Math.PI, TAU); c.arc(x + r * .5, yy - 2, r * .5, 0, Math.PI, true); c.arc(x - r * .5, yy - 2, r * .5, 0, Math.PI, true); c.closePath(); c.fill();
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x - 12 + k * 12 + Math.sin(t * 4 + k + i) * 2, yy - r - 5 - ((t * 22 + k * 9 + i * 5) % 14), 1.9, 0, TAU); c.fill(); }
    }
    c.strokeStyle = 'rgba(244,239,226,.4)'; c.lineWidth = 2; c.beginPath();
    for (let k = 1; k < 5; k++) { const yy = y + 16 + k * 26; for (let x = -20 + (k % 2) * 30; x < W + 30; x += 60) { c.moveTo(x + 18, yy); c.arc(x, yy, 18, 0, Math.PI, true); } }
    c.stroke();
  }

  raiz.CruzaPinta = { W, C, fila, moviles, trenBala, croqueta, briska, ola };
})(typeof self !== 'undefined' ? self : this);
