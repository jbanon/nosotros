// «Serpiente golosa» (India): el dibujo. Todo en unidades del tablero: 360 de ancho (15 casillas de 24) y, encima, una tira de 44
// con Briska y su flauta, las pieles que quedan y los laddus de la pantalla. Sin estado propio: pinta lo que le dan.
(function () {
  const M = window.SerpienteMotor, AJ = M.AJ, C = 24, TIRA = 44, W = AJ.COLS * C, H = TIRA + AJ.FILAS * C;
  const TOLDOS = [['#d94f70', '#fbe3ea'], ['#17786c', '#dff3ee'], ['#e0a21a', '#fff3cf'], ['#2f3f9a', '#e3e7fb']];
  const cx = c => c * C + C / 2, cy = r => TIRA + r * C + C / 2;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- el suelo del bazar y los puestos ----------
  function suelo(c) {
    c.fillStyle = '#f2d7a4'; c.fillRect(0, TIRA, W, H - TIRA);
    c.fillStyle = '#eac98c';
    for (let r = 0; r < AJ.FILAS; r++) for (let k = 0; k < AJ.COLS; k++) if ((r + k) % 2) c.fillRect(k * C, TIRA + r * C, C, C);
    c.strokeStyle = 'rgba(150, 100, 40, .12)'; c.lineWidth = 1;
    for (let r = 0; r < AJ.FILAS; r += 2) for (let k = (r / 2) % 2; k < AJ.COLS; k += 2) { c.beginPath(); c.arc(cx(k), cy(r), 4, 0, Math.PI * 2); c.stroke(); }
  }
  function puestos(c, n) {
    M.plano(n).muros.forEach(([k, r, w, h], i) => {
      const x = k * C, y = TIRA + r * C, an = w * C, al = h * C, [col, claro] = TOLDOS[(i + n) % TOLDOS.length];
      c.fillStyle = 'rgba(90, 45, 20, .22)'; rr(c, x + 2, y + 4, an - 2, al - 2, 5); c.fill();          // sombra
      c.fillStyle = '#7a4a2a'; rr(c, x + 1, y + 1, an - 2, al - 2, 5); c.fill();                         // madera
      c.save(); rr(c, x + 2.5, y + 2.5, an - 5, al - 5, 4); c.clip();                                    // toldo a rayas
      c.fillStyle = col; c.fillRect(x, y, an, al); c.fillStyle = claro;
      if (w >= h) for (let u = x + 6; u < x + an; u += 12) c.fillRect(u, y, 6, al); else for (let u = y + 6; u < y + al; u += 12) c.fillRect(x, u, an, 6);
      c.fillStyle = 'rgba(255, 255, 255, .18)'; c.fillRect(x, y, an, 5);
      c.restore();
    });
  }

  // ---------- los dulces ----------
  function laddu(c, x, y, t, esc = 1) {
    const b = 1 + Math.sin(t * 5) * .05, r = 8.2 * b * esc;
    c.fillStyle = 'rgba(90, 45, 20, .2)'; c.beginPath(); c.ellipse(x, y + 8 * esc, 7 * esc, 2.6 * esc, 0, 0, Math.PI * 2); c.fill();
    const g = c.createRadialGradient(x - 3 * esc, y - 3 * esc, 1, x, y, r); g.addColorStop(0, '#ffd66b'); g.addColorStop(1, '#e08a12');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#9a5206'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#b86a08'; for (const [dx, dy] of [[-3, 1], [2, -3], [3, 3], [-1, 4.5], [-4.5, -2.5]]) { c.beginPath(); c.arc(x + dx * esc, y + dy * esc, .9 * esc, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#3f8f3a'; c.beginPath(); c.ellipse(x + .5 * esc, y - 1 * esc, 2.2 * esc, 1.2 * esc, -.5, 0, Math.PI * 2); c.fill();   // un pistacho
  }
  function jalebi(c, x, y, t, queda) {
    if (queda < 2 && Math.sin(t * 22) > 0) return;   // parpadea: se va
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * .15);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const espiral = () => { c.beginPath(); for (let a = 0; a <= Math.PI * 5.2; a += .25) { const r = 1.4 + a * .56; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } };
    c.strokeStyle = '#9c3c05'; c.lineWidth = 4.6; espiral(); c.stroke();
    c.strokeStyle = '#f5861f'; c.lineWidth = 3; espiral(); c.stroke();
    c.strokeStyle = 'rgba(255, 230, 150, .8)'; c.lineWidth = 1; espiral(); c.stroke();
    c.restore();
  }
  function guindilla(c, x, y, t, queda) {
    if (queda < 1.6 && Math.sin(t * 22) > 0) return;
    c.save(); c.translate(x, y); c.rotate(-.5 + Math.sin(t * 6) * .08);
    c.fillStyle = '#d62419'; c.strokeStyle = '#7d0e08'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(-2, -6, 7, -4); c.quadraticCurveTo(10, -1, 7, 2); c.quadraticCurveTo(0, 5, -9, 2); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#2f7d2a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(7, -2); c.quadraticCurveTo(10, -5, 9, -8); c.stroke();
    c.restore();
  }

  // ---------- la cobra ----------
  // `pts`: del morro a la punta de la cola, ya en píxeles. `mira`: hacia dónde va la cabeza (radianes).
  function cobra(c, pts, mira, t, susto, plana) {
    if (pts.length < 2) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const traza = () => { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); };
    c.strokeStyle = 'rgba(70, 40, 10, .22)'; c.lineWidth = 17; c.save(); c.translate(1.5, 3); traza(); c.stroke(); c.restore();
    c.strokeStyle = '#4a3a12'; c.lineWidth = 17; traza(); c.stroke();
    c.strokeStyle = susto ? '#c9861a' : '#a9862c'; c.lineWidth = 14; traza(); c.stroke();
    c.strokeStyle = '#f3e3a8'; c.lineWidth = 4; c.setLineDash([1, 9]); traza(); c.stroke(); c.setLineDash([]);   // las manchas del lomo
    // la cabeza, con el capuchón abierto
    const h = pts[0];
    c.save(); c.translate(h.x, h.y); c.rotate(mira);
    c.fillStyle = '#a9862c'; c.strokeStyle = '#4a3a12'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(-3, 0, 9, 11.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();                 // capuchón
    c.strokeStyle = '#f3e3a8'; c.lineWidth = 1.4; c.beginPath(); c.arc(-5, -3.5, 2.6, 0, Math.PI * 2); c.moveTo(-2.4, 3.5); c.arc(-5, 3.5, 2.6, 0, Math.PI * 2); c.stroke();   // las «gafas» de la cobra
    c.fillStyle = '#bd9a3c'; c.strokeStyle = '#4a3a12'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(3, 0, 8, 6.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();                   // cabeza
    if (plana) { c.strokeStyle = '#2b1b0a'; c.lineWidth = 1.5; for (const y of [-3, 3]) { c.beginPath(); c.moveTo(3, y - 1.5); c.lineTo(6, y + 1.5); c.moveTo(6, y - 1.5); c.lineTo(3, y + 1.5); c.stroke(); } }
    else {
      const o = susto ? 2.6 : 2;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(4.5, -3, o, 0, Math.PI * 2); c.arc(4.5, 3, o, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d1408'; c.beginPath(); c.arc(5.2, -3, 1.1, 0, Math.PI * 2); c.arc(5.2, 3, 1.1, 0, Math.PI * 2); c.fill();
      if (Math.sin(t * 9) > .55) { c.strokeStyle = '#d6243a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(10, 0); c.lineTo(14, 0); c.lineTo(16.5, -2); c.moveTo(14, 0); c.lineTo(16.5, 2); c.stroke(); }
    }
    c.restore();
  }

  // ---------- la tira de arriba: Briska con la flauta, las pieles y la cuota ----------
  function briska(c, x, y, t, sopla) {
    c.save(); c.translate(x, y + (sopla ? Math.sin(t * 40) * 1.2 : Math.sin(t * 3) * .8));
    c.fillStyle = '#17171b';
    c.beginPath(); c.ellipse(-9, -1, 5, 9, .35, 0, Math.PI * 2); c.ellipse(9, -1, 5, 9, -.35, 0, Math.PI * 2); c.fill();   // orejas
    c.beginPath(); c.ellipse(0, -2, 10, 10.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a2a31'; c.beginPath(); c.ellipse(0, 3, 6, 5, 0, 0, Math.PI * 2); c.fill();                           // hocico
    c.fillStyle = '#0b0b0d'; c.beginPath(); c.ellipse(0, 1, 2.4, 1.7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -4.5, 2.2, 0, Math.PI * 2); c.arc(4, -4.5, 2.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#17171b'; c.beginPath(); c.arc(-3.6, -4.2, 1.1, 0, Math.PI * 2); c.arc(4.4, -4.2, 1.1, 0, Math.PI * 2); c.fill();
    // la flauta travesera de bambú (bansuri), cruzada delante del hocico
    c.strokeStyle = '#5c3a12'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, 7); c.lineTo(22, 4); c.stroke();
    c.strokeStyle = '#d9a951'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-3, 7); c.lineTo(22, 4); c.stroke();
    c.fillStyle = '#5c3a12'; for (const u of [.35, .52, .69, .86]) { c.beginPath(); c.arc(-3 + 25 * u, 7 - 3 * u, .9, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  function nota(c, x, y, col, torcida) {
    c.save(); c.translate(x, y); if (torcida) c.rotate(.5);
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(0, 0, 3.2, 2.4, -.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(2.8, -.6); c.lineTo(2.8, -10); c.lineTo(7, -8); c.stroke();
    c.restore();
  }
  // e: { pantalla, nombre, comidos, cuota, pieles, aviso (0..1), susto (bool), fuera (bool) }
  function tira(c, e, t) {
    c.fillStyle = '#5a2d45'; c.fillRect(0, 0, W, TIRA);
    c.fillStyle = '#e0a21a'; c.fillRect(0, TIRA - 2, W, 2);
    briska(c, 22, 22, t, e.aviso > 0 || e.susto);
    // las notas: tranquilas casi siempre; torcidas y rojas cuando desafina
    const mal = e.aviso > 0 || e.susto;
    for (let i = 0; i < 3; i++) { const u = (t * (mal ? 1.6 : .5) + i / 3) % 1; c.globalAlpha = 1 - u; nota(c, 50 + u * 34, 20 - u * 10 + Math.sin(u * 9 + i) * (mal ? 5 : 2), mal ? '#ff6b4a' : '#f6dca0', mal); }
    c.globalAlpha = 1;
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fbeed6'; c.font = "600 15px 'Cormorant Garamond', Georgia, serif";
    c.fillText(`${e.pantalla}. ${e.nombre}`, 96, 13);
    // la cuota: un laddu por cada uno que pide la pantalla
    for (let i = 0; i < e.cuota; i++) {
      const x = 102 + i * 13, y = 31;
      if (i < e.comidos) laddu(c, x, y - 1, 0, .55);
      else { c.strokeStyle = 'rgba(251, 238, 214, .5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.stroke(); }
    }
    // las pieles: una cobrita enroscada por cada una
    for (let i = 0; i < AJ.PIELES; i++) {
      const x = W - 16 - i * 22, y = 22, viva = i < e.pieles;
      c.globalAlpha = viva ? 1 : .25; c.strokeStyle = viva ? '#e6c45a' : '#fbeed6'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); for (let a = 0; a <= Math.PI * 3.4; a += .3) { const r = 1.5 + a * .62; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
    }
    c.globalAlpha = 1;
  }

  window.SerpientePinta = { C, TIRA, W, H, cx, cy, suelo, puestos, laddu, jalebi, guindilla, cobra, tira };
})();
