// Reglas de «Rally a lo loco» (parada Italia), sin pantalla: las usan rally.js y el bot (tools/mundo/rally-sim.js). Carreras de
// cuatro cochecitos vistos desde arriba: se acelera solo, se gira, se frena y se tiran croquetas, cacas y el pedo de Briska.
// El circuito es una línea cerrada con su anchura; a los lados hay pared. Paso fijo de 1/60 s y azar con semilla.
(function (raiz) {
  const AJ = { DT: 1 / 60, ANCHO: 62, PARED: 92, R: 13, VMAX: 250, ACEL: 190, FRENO: 340, GIRO: 3.1, AGARRE: 7.5, VUELTAS: 3, TALLER: 2.6, PEDO: 18, CROQ: 8, CACAS: 3 };
  const CIRCUITOS = [
    { id: 'roma', nombre: 'Roma: la vuelta al Coliseo', puntos: [[300, 1250], [260, 850], [330, 480], [560, 280], [900, 260], [1080, 430], [1000, 640], [1130, 830], [1450, 780], [1620, 980], [1500, 1280], [1150, 1360], [900, 1180], [640, 1220], [520, 1400], [360, 1400]] },
  ];
  // los coches: «maña» (cómo de fino traza), «punta» (velocidad), «lio» (ganas de tirar cosas), «lado» (por dónde le gusta ir)
  const PILOTOS = {
    javi: { nombre: 'Javi', color: '#c0392b', maña: .9, punta: 1, lio: .5, lado: 0 }, raquel: { nombre: 'Raquel', color: '#8e44ad', maña: .96, punta: .97, lio: .35, lado: -.3 },
    naia: { nombre: 'Naia', color: '#b9770e', maña: .82, punta: 1.02, lio: .4, lado: .4 }, marcos: { nombre: 'Marcos', color: '#1f5fa8', maña: .86, punta: 1.01, lio: .7, lado: -.45 },
    elsa: { nombre: 'Elsa', color: '#16856b', maña: .84, punta: 1.05, lio: .45, lado: .15 }, miranda: { nombre: 'Miranda', color: '#d1497a', maña: .8, punta: .99, lio: .9, lado: .5 },
    aroa: { nombre: 'Aroa', color: '#c2621a', maña: .85, punta: .98, lio: .55, lado: -.15 }, jefe: { nombre: 'BRISKA', color: '#15151a', maña: .98, punta: 1.07, lio: .9, lado: 0 },
  };
  function azar(s) { let z = (Math.abs(s | 0) % 2147483646) + 1; return () => (z = (z * 48271) % 2147483647) / 2147483647; }
  const ang = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  /** La línea del circuito (curva suave por los puntos), muestreada cada ~10 px. */
  function traza(c) {
    const P = c.puntos, n = P.length, fino = [];
    for (let i = 0; i < n; i++) {
      const [a, b, d, e] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
      for (let k = 0; k < 40; k++) {
        const t = k / 40, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3);
        fino.push([f(0), f(1)]);
      }
    }
    const L = [fino[0]]; let resto = 0;
    for (let i = 1; i < fino.length; i++) { resto += Math.hypot(fino[i][0] - fino[i - 1][0], fino[i][1] - fino[i - 1][1]); if (resto >= 10) { L.push(fino[i]); resto = 0; } }
    return L.map((p, i) => { const q = L[(i + 1) % L.length]; return { x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) }; });
  }

  function crear(op = {}) {
    const c = CIRCUITOS[op.circuito || 0], L = traza(c), r = azar(op.semilla ?? 1), N = L.length;
    const yo = PILOTOS[op.yo] ? op.yo : 'javi';
    const otros = Object.keys(PILOTOS).filter(k => k !== yo && k !== 'jefe').map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const rivales = op.jefe ? ['jefe', otros[0], otros[1]] : otros.slice(0, 3);
    const mejoras = { motor: 0, ruedas: 0, blindaje: 0, armas: 0, ...(op.mejoras || {}) };
    const coches = [...rivales, yo].map((quien, i) => {
      const k = (N - 4 - Math.floor(i / 2) * 5 + N) % N, p = L[k], lado = (i % 2 ? 1 : -1) * 24, mio = i === 3, M = mio ? mejoras : { motor: 0, ruedas: 0, blindaje: 0, armas: 0 };
      return { i, quien, mio, x: p.x - Math.sin(p.a) * lado, y: p.y + Math.cos(p.a) * lado, a: p.a, vx: 0, vy: 0, k, vuelta: -1, avance: (k - N), vida: 100, taller: 0, trompo: 0, lento: 0,
        croquetas: AJ.CROQ + M.armas * 4, cacas: AJ.CACAS + M.armas, pedo: AJ.PEDO * .5, recarga: 0, M, dinero: 0, llegado: 0, freno: false, giro: 0, semilla: r() * 100 };
    });
    const cosas = [];
    for (let j = 1; j <= 9; j++) { const k = Math.floor(N * j / 10), p = L[k], lado = (r() * 2 - 1) * 40; cosas.push({ tipo: j % 3 === 0 ? 'caja' : 'moneda', x: p.x - Math.sin(p.a) * lado, y: p.y + Math.cos(p.a) * lado, k, vuelve: 0 }); }
    return { c, L, N, r, coches, cosas, tiros: [], minas: [], nubes: [], t: -3, estado: 'salida', ev: [], orden: coches.map(x => x.i), llegadas: 0, vueltas: op.vueltas || AJ.VUELTAS, dureza: op.dureza ?? 1 };
  }

  function dana(st, o, cuanto, de) {
    if (o.taller > 0) return;
    o.vida -= cuanto * (1 - o.M.blindaje * .18);
    if (o.vida <= 0) { o.vida = 0; o.taller = AJ.TALLER; o.vx = o.vy = 0; st.ev.push({ k: 'taller', i: o.i, de }); }
  }
  function dispara(st, o) {
    if (o.croquetas <= 0 || o.recarga > 0 || o.taller > 0) return false;
    o.croquetas--; o.recarga = .28;
    st.tiros.push({ x: o.x + Math.cos(o.a) * 18, y: o.y + Math.sin(o.a) * 18, vx: Math.cos(o.a) * 560, vy: Math.sin(o.a) * 560, t: 0, de: o.i });
    st.ev.push({ k: 'croqueta', i: o.i }); return true;
  }
  function caca(st, o) {
    if (o.cacas <= 0 || o.taller > 0) return false;
    o.cacas--; st.minas.push({ x: o.x - Math.cos(o.a) * 24, y: o.y - Math.sin(o.a) * 24, de: o.i, t: 0 }); st.ev.push({ k: 'caca', i: o.i }); return true;
  }
  /** El pedo de Briska: deja una nube detrás que frena a quien la cruce, y alcanza de golpe al que venga pegado. */
  function pedo(st, o) {
    if (o.pedo < AJ.PEDO || o.taller > 0) return false;
    o.pedo = 0; st.nubes.push({ x: o.x - Math.cos(o.a) * 46, y: o.y - Math.sin(o.a) * 46, r: 46, t: 0, de: o.i }); st.ev.push({ k: 'pedo', i: o.i }); return true;
  }

  /** Lo que pide un rival: seguir la trazada, frenar antes de las curvas cerradas y hacer trastadas cuando toca. */
  function piensa(st, o) {
    const P = PILOTOS[o.quien], v = Math.hypot(o.vx, o.vy), mira = 6 + Math.floor(v / 28), p = st.L[(o.k + mira) % st.N];
    const vaiven = Math.sin(st.t * .7 + o.semilla) * (1 - P.maña) * 70, lado = P.lado * 30 + vaiven;
    const meta = Math.atan2(p.y + Math.cos(p.a) * lado - o.y, p.x - Math.sin(p.a) * lado - o.x), dif = ang(meta - o.a);
    const curva = Math.abs(ang(st.L[(o.k + mira + 12) % st.N].a - st.L[o.k].a));
    const res = { giro: Math.max(-1, Math.min(1, dif * 2.6)), freno: curva > 2.25 - (1 - P.maña) && v > 175 };
    for (const b of st.coches) {
      if (b === o || b.taller > 0) continue;
      const d = Math.hypot(b.x - o.x, b.y - o.y), de = Math.abs(ang(Math.atan2(b.y - o.y, b.x - o.x) - o.a));
      if (d < 260 && de < .22 && st.r() < P.lio * .03 * st.dureza) res.croqueta = true;
      if (d < 110 && de > 2.4) { if (st.r() < P.lio * .012 * st.dureza) res.caca = true; if (st.r() < P.lio * .03) res.pedo = true; }
    }
    return res;
  }

  function mueve(st, o, ent) {
    const dt = AJ.DT, P = PILOTOS[o.quien];
    o.recarga = Math.max(0, o.recarga - dt); o.pedo = Math.min(AJ.PEDO, o.pedo + dt);
    if (o.taller > 0) { o.taller -= dt; if (o.taller <= 0) { o.vida = 100; const p = st.L[o.k]; o.x = p.x; o.y = p.y; o.a = p.a; } return; }
    o.giro = Math.max(-1, Math.min(1, ent.giro || 0)); o.freno = !!ent.freno;
    if (ent.croqueta) dispara(st, o); if (ent.caca) caca(st, o); if (ent.pedo) pedo(st, o);
    let dentro = Math.cos(o.a) * o.vx + Math.sin(o.a) * o.vy, lado = -Math.sin(o.a) * o.vx + Math.cos(o.a) * o.vy;
    let tope = AJ.VMAX * (1 + o.M.motor * .07);
    if (!o.mio) {
      // los rivales: cada cual su punta, y la goma para que la carrera no se rompa
      const yo = st.coches[3], lejos = o.avance - yo.avance; tope *= P.punta * (.84 + .08 * st.dureza) * (lejos > 25 ? .88 : lejos < -70 ? 1.07 : 1);
    }
    const punto = st.L[o.k], fuera = Math.hypot(o.x - punto.x, o.y - punto.y);
    if (fuera > AJ.ANCHO) tope *= .62;
    if (o.lento > 0) { o.lento -= dt; tope *= .55; }
    if (o.trompo > 0) { o.trompo -= dt; o.a += 11 * dt; dentro *= .96; }
    else o.a = ang(o.a + o.giro * AJ.GIRO * (1 + o.M.ruedas * .08) * Math.min(1, .25 + Math.abs(dentro) / 120) * (1 - .22 * Math.min(1, Math.abs(dentro) / AJ.VMAX)) * dt);
    if (o.llegado) tope *= .4;
    dentro += (o.freno ? (dentro > 90 ? -AJ.FRENO : 0) : dentro < tope ? AJ.ACEL * (1 + o.M.motor * .1) : -AJ.ACEL) * dt;
    lado *= Math.exp(-AJ.AGARRE * (1 + o.M.ruedas * .18) * dt);
    o.vx = Math.cos(o.a) * dentro - Math.sin(o.a) * lado; o.vy = Math.sin(o.a) * dentro + Math.cos(o.a) * lado;
    o.x += o.vx * dt; o.y += o.vy * dt;
    // por dónde va del circuito: se busca solo cerca de donde estaba (así no se puede atajar)
    let mejor = o.k, d0 = 1e12;
    for (let j = -4; j <= 10; j++) { const k = (o.k + j + st.N) % st.N, d = (st.L[k].x - o.x) ** 2 + (st.L[k].y - o.y) ** 2; if (d < d0) { d0 = d; mejor = k; } }
    let paso = mejor - o.k; if (paso > st.N / 2) paso -= st.N; if (paso < -st.N / 2) paso += st.N;
    o.k = mejor; o.avance += paso;
    const q = st.L[o.k], dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy);
    if (d > AJ.PARED) {   // la pared: rebota hacia dentro y pierde fuelle
      const nx = dx / d, ny = dy / d, vn = o.vx * nx + o.vy * ny;
      o.x = q.x + nx * AJ.PARED; o.y = q.y + ny * AJ.PARED;
      if (vn > 0) { o.vx -= nx * vn * 1.5; o.vy -= ny * vn * 1.5; o.vx *= .86; o.vy *= .86; if (vn > 90) { st.ev.push({ k: 'pared', i: o.i }); dana(st, o, vn / 40); } }
      o.a = ang(o.a + ang(q.a - o.a) * .12);   // y la endereza un poco, que con el dedo se agradece
    }
    const vuelta = Math.floor(o.avance / st.N);
    if (vuelta > o.vuelta) {
      o.vuelta = vuelta; if (vuelta > 0) st.ev.push({ k: 'vuelta', i: o.i, n: vuelta });
      if (vuelta >= st.vueltas && !o.llegado) { o.llegado = ++st.llegadas; st.ev.push({ k: 'meta', i: o.i, puesto: o.llegado }); }
    }
  }

  /** Un paso de 1/60 s. `ent`: { giro: -1..1, freno, croqueta, caca, pedo } de quien juega. */
  function paso(st, ent) {
    st.ev = []; const dt = AJ.DT;
    if (st.estado === 'fin') return st;
    st.t += dt;
    if (st.estado === 'salida') { if (st.t < 0) return st; st.estado = 'carrera'; st.ev.push({ k: 'ya' }); }
    for (const o of st.coches) mueve(st, o, o.mio && !o.llegado ? ent || {} : piensa(st, o));
    // entre coches: se empujan
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = st.coches[i], b = st.coches[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < AJ.R * 2 && !a.taller && !b.taller) {
        const nx = dx / d, ny = dy / d, sep = (AJ.R * 2 - d) / 2, vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        a.x -= nx * sep; a.y -= ny * sep; b.x += nx * sep; b.y += ny * sep;
        if (vr < 0) { a.vx += nx * vr * .6; a.vy += ny * vr * .6; b.vx -= nx * vr * .6; b.vy -= ny * vr * .6; if (vr < -60) st.ev.push({ k: 'choque', i, j }); }
      }
    }
    for (const q of st.tiros) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt;
      for (const o of st.coches) if (o.i !== q.de && !o.taller && Math.hypot(o.x - q.x, o.y - q.y) < AJ.R + 6) { q.t = 9; o.vx *= .7; o.vy *= .7; st.ev.push({ k: 'pum', i: o.i, de: q.de, x: q.x, y: q.y }); dana(st, o, 17 * (1 + st.coches[q.de].M.armas * .2), q.de); break; }
    }
    st.tiros = st.tiros.filter(q => q.t < .75);
    for (const m of st.minas) {
      m.t += dt;
      for (const o of st.coches) if ((o.i !== m.de || m.t > 1.2) && !o.taller && Math.hypot(o.x - m.x, o.y - m.y) < AJ.R + 7) { m.t = 99; o.trompo = .75; st.ev.push({ k: 'plof', i: o.i, de: m.de, x: m.x, y: m.y }); dana(st, o, 14, m.de); break; }
    }
    st.minas = st.minas.filter(m => m.t < 40);
    for (const n of st.nubes) {
      n.t += dt;
      for (const o of st.coches) if (o.i !== n.de && Math.hypot(o.x - n.x, o.y - n.y) < n.r + AJ.R) { if (o.lento <= 0) st.ev.push({ k: 'olor', i: o.i, de: n.de }); o.lento = 2.2; }
    }
    st.nubes = st.nubes.filter(n => n.t < 3);
    const yo = st.coches[3];
    for (const c of st.cosas) {
      if (c.vuelve > st.t || Math.hypot(yo.x - c.x, yo.y - c.y) > AJ.R + 12) continue;
      c.vuelve = st.t + 14;
      if (c.tipo === 'moneda') { yo.dinero += 50; st.ev.push({ k: 'moneda', x: c.x, y: c.y }); }
      else { yo.croquetas += 3; yo.cacas += 1; yo.vida = Math.min(100, yo.vida + 20); st.ev.push({ k: 'caja', x: c.x, y: c.y }); }
    }
    st.orden = st.coches.slice().sort((a, b) => (a.llegado || 9) - (b.llegado || 9) || b.avance - a.avance).map(o => o.i);
    if (yo.llegado) st.estado = 'fin';
    if (st.t > 420) st.estado = 'fin';
    return st;
  }

  const PREMIOS = [500, 300, 180, 100];
  const puesto = st => st.orden.indexOf(3) + 1;

  const M = { AJ, CIRCUITOS, PILOTOS, PREMIOS, traza, crear, paso, puesto, dispara, caca, pedo, piensa };
  if (typeof module !== 'undefined') module.exports = M; else raiz.RallyMotor = M;
})(this);
