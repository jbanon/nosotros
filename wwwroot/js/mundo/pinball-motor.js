// Física y reglas de «El pinball de la carretera» (parada Estados Unidos), sin pantalla: las usan pinball.js y la
// comprobación (tools/mundo/pinball-sim.js). Mesa propia de 360×640: cuatro paradas de carretera (gasolinera, cafetería,
// motel y cañón) y, hechas las cuatro, la caravana (tres bolas a la vez).
(function (raiz) {
  const AJ = { W: 360, H: 640, R: 8, G: 640, DT: 1 / 600, VMAX: 1350, BOLAS: 3, SALVA: 9,
    FL: { largo: 58, r: 6.5, reposo: .52, arriba: -.46, sube: 22, baja: 13 } };
  const seg = (x1, y1, x2, y2, o) => ({ x1, y1, x2, y2, r: 3, e: .42, ...o });

  // ---------- la mesa ----------
  const MUROS = [];
  // bóveda (medio círculo de arriba)
  for (let i = 0; i < 28; i++) { const a = Math.PI + (i * Math.PI) / 28, b = a + Math.PI / 28; MUROS.push(seg(180 + 171 * Math.cos(a), 180 + 171 * Math.sin(a), 180 + 171 * Math.cos(b), 180 + 171 * Math.sin(b), { e: .3 })); }
  MUROS.push(seg(9, 180, 9, 660), seg(351, 180, 351, 660));
  MUROS.push(seg(318, 205, 318, 660), seg(318, 614, 351, 614, { e: .15 }));            // carril del lanzador
  MUROS.push(seg(315, 200, 353, 166, { puerta: true, e: .3 }));                         // puerta de un solo sentido
  // carriles de abajo: por fuera se pierde la bola, por dentro llega al flipper
  MUROS.push(seg(40, 448, 40, 516), seg(40, 516, 95, 564, { e: .25 }), seg(288, 448, 288, 516), seg(288, 516, 233, 564, { e: .25 }));
  // hondas
  MUROS.push(seg(68, 446, 68, 500), seg(68, 500, 96, 522), seg(96, 522, 68, 446, { honda: 'izq', e: .5 }));
  MUROS.push(seg(260, 446, 260, 500), seg(260, 500, 232, 522), seg(232, 522, 260, 446, { honda: 'der', e: .5 }));
  // separadores de los carriles de arriba
  for (const x of [112, 146, 180, 214]) MUROS.push(seg(x, 74, x, 104, { r: 3.5 }));
  // hombros para que nada se quede quieto contra las paredes
  MUROS.push(seg(9, 262, 24, 280), seg(9, 380, 24, 362), seg(318, 262, 303, 280), seg(318, 380, 303, 362));

  const BUMPERS = [{ x: 118, y: 165, r: 19 }, { x: 208, y: 158, r: 19 }, { x: 163, y: 226, r: 19 }];
  const DIANAS = { gas: [296, 321, 346].map(y => seg(27, y - 9, 27, y + 9, { r: 4, e: .55 })), cafe: [296, 321, 346].map(y => seg(300, y - 9, 300, y + 9, { r: 4, e: .55 })) };
  const CARRILES = [{ x: 129, y: 90 }, { x: 163, y: 90 }, { x: 197, y: 90 }];
  const MOTEL = { x: 58, y: 138, r: 13 };
  const FLIPPERS = [{ x: 95, y: 566, lado: 1 }, { x: 233, y: 566, lado: -1 }];

  function azar(s) { let z = (s % 2147483646) + 1; return () => (z = (z * 48271) % 2147483647) / 2147483647; }
  const bolaNueva = () => ({ x: 334, y: 604, vx: 0, vy: 0, en: 'carril', t: 0, quieta: 0 });
  function crear({ semilla = 1 } = {}) {
    const st = { r: azar(semilla), t: 0, puntos: 0, mult: 1, bola: 1, bolas: [bolaNueva()], estado: 'jugando', salva: 0, grua: true,
      gas: [false, false, false], cafe: [false, false, false], carril: [false, false, false], golpes: 0, paradas: { gas: false, cafe: false, motel: false, canon: false }, viajes: 0, caravana: false,
      ang: [AJ.FL.reposo, Math.PI - AJ.FL.reposo], vel: [0, 0], ev: [], salvadas: 0 };
    return st;
  }
  const ev = (st, k, extra) => st.ev.push({ k, ...extra });
  const suma = (st, v, x, y) => { const p = v * st.mult; st.puntos += p; if (x !== undefined) ev(st, 'pts', { x, y, v: p }); };
  const CANON = 18;
  function parada(st, cual) {
    if (st.paradas[cual] || st.caravana) return;
    st.paradas[cual] = true; suma(st, 5000); ev(st, 'parada', { cual });
    if (Object.values(st.paradas).every(Boolean)) {
      st.caravana = true; st.viajes++; st.salva = 12; suma(st, 15000 * st.viajes); ev(st, 'caravana');
      st.pendientes = 2; st.sale = .4;
    }
  }

  // ---------- choques ----------
  function contra(b, x1, y1, x2, y2, r, e, vp) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / l2)), px = x1 + dx * t, py = y1 + dy * t;
    let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny), min = AJ.R + r;
    if (d >= min) return 0;
    if (d < 1e-6) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
    b.x = px + nx * min; b.y = py + ny * min;
    const v = vp ? vp(px, py) : null, rvx = b.vx - (v ? v[0] : 0), rvy = b.vy - (v ? v[1] : 0), vn = rvx * nx + rvy * ny;
    if (vn >= 0) return 0;
    const bote = -vn < 45 ? 0 : e;   // los toques flojos no rebotan: rueda
    b.vx -= (1 + bote) * vn * nx; b.vy -= (1 + bote) * vn * ny;
    b.vx *= .9995; b.vy *= .9995;
    return -vn;
  }
  function puertaPasa(b, m) {
    const dx = m.x2 - m.x1, dy = m.y2 - m.y1, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;   // normal hacia arriba-izquierda
    return (b.x - m.x1) * nx + (b.y - m.y1) * ny < 0 || b.vx * nx + b.vy * ny > 0;
  }

  function mueveBola(st, b) {
    const dt = AJ.DT;
    if (b.en === 'motel') {
      b.t -= dt; if (b.t <= 0) { b.en = 'juego'; b.x = MOTEL.x + 16; b.y = MOTEL.y + 8; b.vx = 250 + st.r() * 120; b.vy = 60 + st.r() * 80; b.libre = .8; ev(st, 'sale'); }
      return true;
    }
    if (b.en === 'carril') return true;
    b.vy += AJ.G * dt;
    const v = Math.hypot(b.vx, b.vy); if (v > AJ.VMAX) { b.vx *= AJ.VMAX / v; b.vy *= AJ.VMAX / v; }
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.libre > 0) b.libre -= dt;
    for (const m of MUROS) {
      if (m.puerta && puertaPasa(b, m)) continue;
      const golpe = contra(b, m.x1, m.y1, m.x2, m.y2, m.r, m.e);
      if (m.honda && golpe > 90) { const l = Math.hypot(m.x2 - m.x1, m.y2 - m.y1), s = m.honda === 'izq' ? 1 : -1; b.vx += s * Math.abs(m.y2 - m.y1) / l * 300; b.vy -= Math.abs(m.x2 - m.x1) / l * 300; suma(st, 110, b.x, b.y); ev(st, 'honda', { lado: m.honda }); }
    }
    for (const p of BUMPERS) {
      const nx = b.x - p.x, ny = b.y - p.y, d = Math.hypot(nx, ny), min = p.r + AJ.R;
      if (d >= min || d < 1e-6) continue;
      const ux = nx / d, uy = ny / d; b.x = p.x + ux * min; b.y = p.y + uy * min;
      const vn = b.vx * ux + b.vy * uy, sale = Math.max(330, -vn * .7);
      b.vx += (sale - vn) * ux + (st.r() - .5) * 40; b.vy += (sale - vn) * uy + (st.r() - .5) * 40;
      suma(st, 250, p.x, p.y - p.r); ev(st, 'bumper', { n: BUMPERS.indexOf(p) });
      if (++st.golpes >= CANON) parada(st, 'canon');
    }
    for (const k of ['gas', 'cafe']) DIANAS[k].forEach((m, i) => {
      if (st[k][i]) return;
      if (contra(b, m.x1, m.y1, m.x2, m.y2, m.r, m.e) > 30) {
        st[k][i] = true; suma(st, 800, b.x, b.y); ev(st, 'diana', { que: k, i });
        if (st[k].every(Boolean)) { parada(st, k); st.reponer = { ...(st.reponer || {}), [k]: 2.5 }; }
      }
    });
    CARRILES.forEach((c, i) => {
      const dentro = Math.abs(b.x - c.x) < 12 && Math.abs(b.y - c.y) < 8;
      if (dentro && b.carril !== i) {
        b.carril = i; suma(st, 300, c.x, c.y); if (!st.carril[i]) { st.carril[i] = true; ev(st, 'carril', { i }); }
        if (st.carril.every(Boolean)) { st.carril = [false, false, false]; st.mult = Math.min(5, st.mult + 1); st.grua = true; ev(st, 'mult', { m: st.mult }); }
      } else if (!dentro && b.carril === i) b.carril = -1;
    });
    if (!(b.libre > 0) && Math.hypot(b.x - MOTEL.x, b.y - MOTEL.y) < MOTEL.r && Math.hypot(b.vx, b.vy) < 900) {
      b.en = 'motel'; b.t = 1.1; b.x = MOTEL.x; b.y = MOTEL.y; b.vx = b.vy = 0;
      if (st.caravana) { suma(st, 10000, MOTEL.x + 30, MOTEL.y); ev(st, 'premio'); } else { suma(st, 1500, MOTEL.x + 30, MOTEL.y); ev(st, 'motel'); parada(st, 'motel'); }
      return true;
    }
    for (let i = 0; i < 2; i++) {
      const F = FLIPPERS[i], a = st.ang[i], w = st.vel[i];
      contra(b, F.x, F.y, F.x + Math.cos(a) * AJ.FL.largo, F.y + Math.sin(a) * AJ.FL.largo, AJ.FL.r, .28, w ? (px, py) => [-w * (py - F.y), w * (px - F.x)] : null);
    }
    // la grúa: una vez, devuelve la bola del carril de fuera izquierdo
    if (st.grua && b.x < 38 && b.y > 560 && b.vy > 0) { st.grua = false; b.x = 24; b.vy = -820; b.vx = 40; ev(st, 'grua'); }
    // en el carril del lanzador, abajo y parada: se vuelve a lanzar
    if (b.x > 320 && b.y > 590 && Math.hypot(b.vx, b.vy) < 30) { b.en = 'carril'; b.x = 334; b.y = 604; b.vx = b.vy = 0; return true; }
    // si se queda encallada lejos de los flippers, un empujón
    b.quieta = Math.hypot(b.vx, b.vy) < 22 && b.y < 500 ? b.quieta + dt : 0;
    if (b.quieta > 1.5) { b.quieta = 0; b.vx = (st.r() - .5) * 300; b.vy = -260; ev(st, 'empujon'); }
    return b.y < AJ.H + 14;
  }

  /** Un tic. `m`: { izq, der: bool; lanza: 0..1 o null }. */
  function paso(st, m = {}) {
    st.ev = [];
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT, F = AJ.FL; st.t += dt;
    for (let i = 0; i < 2; i++) {
      const pide = i ? m.der : m.izq, s = i ? -1 : 1, rep = i ? Math.PI - F.reposo : F.reposo, arr = i ? Math.PI - F.arriba : F.arriba;
      const meta = pide ? arr : rep, vel = pide ? F.sube : F.baja, falta = meta - st.ang[i];
      if (Math.abs(falta) <= vel * dt) { st.ang[i] = meta; st.vel[i] = 0; } else { st.vel[i] = Math.sign(falta) * vel; st.ang[i] += st.vel[i] * dt; }
    }
    if (m.lanza != null) {
      const b = st.bolas.find(b => b.en === 'carril');
      if (b) { b.en = 'juego'; b.vy = -(930 + 320 * Math.max(0, Math.min(1, m.lanza))); b.vx = 0; if (!st.lanzada) { st.lanzada = true; st.salva = AJ.SALVA; } ev(st, 'lanza'); }
    }
    if (st.salva > 0 && !st.bolas.some(b => b.en === 'carril')) st.salva -= dt;
    if (st.pendientes > 0 && (st.sale -= dt) <= 0 && !st.bolas.some(b => b.en === 'carril' || (b.x > 318 && b.y > 200))) {
      st.pendientes--; st.sale = .7; const b = bolaNueva(); b.en = 'juego'; b.vy = -1100 - st.r() * 100; st.bolas.push(b); ev(st, 'lanza');
    }
    for (const k in st.reponer || {}) if ((st.reponer[k] -= dt) <= 0) { st[k] = [false, false, false]; delete st.reponer[k]; ev(st, 'repone', { que: k }); }
    for (let i = st.bolas.length - 1; i >= 0; i--) if (!mueveBola(st, st.bolas[i])) st.bolas.splice(i, 1);
    // bolas entre sí (solo en la caravana)
    for (let i = 0; i < st.bolas.length; i++) for (let j = i + 1; j < st.bolas.length; j++) {
      const a = st.bolas[i], b = st.bolas[j]; if (a.en !== 'juego' || b.en !== 'juego') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * AJ.R || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d, sep = (2 * AJ.R - d) / 2; a.x -= nx * sep; a.y -= ny * sep; b.x += nx * sep; b.y += ny * sep;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn < 0) { a.vx += vn * nx * .95; a.vy += vn * ny * .95; b.vx -= vn * nx * .95; b.vy -= vn * ny * .95; }
    }
    if (st.caravana && st.bolas.length <= 1 && !(st.pendientes > 0)) {   // se acabó la caravana: a por otro viaje
      st.caravana = false; st.paradas = { gas: false, cafe: false, motel: false, canon: false }; st.golpes = 0; st.gas = [false, false, false]; st.cafe = [false, false, false]; ev(st, 'fincaravana');
    }
    if (!st.bolas.length) {
      if (st.salva > 0) { st.bolas.push(bolaNueva()); st.salvadas++; st.salva = 0; ev(st, 'salvada'); }
      else {
        const bono = 1000 * st.mult * Object.values(st.paradas).filter(Boolean).length; st.puntos += bono; ev(st, 'perdida', { bono, bola: st.bola });
        if (st.bola >= AJ.BOLAS) { st.estado = 'fin'; ev(st, 'fin'); }
        else { st.bola++; st.mult = 1; st.grua = true; st.lanzada = false; st.bolas.push(bolaNueva()); }
      }
    }
    return st;
  }

  const M = { AJ, MUROS, BUMPERS, DIANAS, CARRILES, MOTEL, FLIPPERS, CANON, crear, paso };
  if (typeof module !== 'undefined') module.exports = M; else raiz.PinballMotor = M;
})(this);
