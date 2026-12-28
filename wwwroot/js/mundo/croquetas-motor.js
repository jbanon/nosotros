// «Croquetas al vapor» (Briska por el mundo · China): motor puro, sin DOM. Lo usan el juego (croquetas.js) y el simulador
// de tools/mundo (node). Mecánica del género de «bolas que se parten con un arpón»; reglas, medidas y pantallas, nuestras.
// Además de botar: tablas (algunas se rompen), pisos a los que se sube por una escalera, croquetas que caen del cielo a su hora
// y pantallas contrarreloj. Unidades: campo de 360 × 440, y hacia abajo, suelo en y = 440. Paso fijo de 1/120 s: mismo resultado en cualquier móvil.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.CroquetasMotor = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const AJ = {
    W: 360, H: 440, DT: 1 / 120, G: 560,
    R: [9, 15, 23, 33],              // radio de cada tamaño (0 = la más pequeña)
    ALTO: [112, 172, 236, 300],      // altura a la que bota cada tamaño, medida desde donde bota
    VX: [64, 59, 54, 49],            // velocidad de lado
    PUNTOS: [40, 30, 20, 10],        // por reventar una de cada tamaño
    SALTO: 215,                      // empujón hacia arriba de las dos mitades al partirse
    JUG: { w: 24, h: 32, v: 170, cw: 15, ch: 27, vs: 150, cae: 430 },   // cw × ch: lo que de verdad cuenta para que te den; vs: por la escalera
    ESCALERA: 13,                    // a esta distancia de una escalera (de lado) se puede agarrar
    AVISO: 1.3,                      // segundos de aviso antes de que caiga una croqueta del cielo
    PALILLO: 540,                    // velocidad a la que sube
    GANCHO: 2.6,                     // segundos que se queda clavado el palillo con gancho
    INVUL: 2.2, VIDAS: 3,
    PREMIO: { v: 95, vida: 7, r: 11 },
    TE: 6, TE_FRENO: .45,            // segundos de té y cuánto frena
    ROMPE: 25,                       // puntos por romper una tabla
  };
  const vBote = s => Math.sqrt(2 * AJ.G * AJ.ALTO[s]);

  function crear(nivel) {
    let id = 0;
    return {
      t: 0, n: nivel.n, estado: 'jugando',           // jugando | ganada | perdida
      bolas: (nivel.bolas || []).map(b => ({ id: ++id, s: b.t, x: b.x, y: b.y, vx: (b.d || 1) * AJ.VX[b.t], vy: b.vy || 0 })),
      tablas: (nivel.plataformas || []).map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h, rompe: !!p.rompe })),
      // Briska: «y» son los pies (el suelo o el piso al que haya subido); «esc», la escalera por la que va
      jug: { x: nivel.salida ?? AJ.W / 2, y: AJ.H, esc: null, invul: 0, escudo: false, doble: false, gancho: false, mira: 1 },
      escaleras: (nivel.escaleras || []).map(e => ({ x: e.x, y: e.y, b: e.b ?? AJ.H })),          // de «b» (abajo) a «y» (arriba)
      lluvia: (nivel.lluvia || []).map(l => ({ a: l.a, s: l.t, x: l.x, d: l.d || 1 })).sort((p, q) => p.a - q.a),   // croquetas que caen a los «a» segundos
      limite: nivel.limite || 0,     // contrarreloj: segundos para acabar (0 = sin límite)
      palillos: [], premios: [], regalos: Object.assign({}, nivel.premios || {}),
      vidas: AJ.VIDAS, golpes: 0, puntos: 0, reventadas: 0, te: 0, sig: id, ev: [],
    };
  }
  const clonar = st => ({
    ...st, bolas: st.bolas.map(b => ({ ...b })), tablas: st.tablas.map(p => ({ ...p })), jug: { ...st.jug },
    palillos: st.palillos.map(p => ({ ...p })), premios: st.premios.map(p => ({ ...p })), regalos: { ...st.regalos }, ev: [],
    lluvia: st.lluvia.map(l => ({ ...l })),
  });

  // Círculo contra rectángulo: si se tocan, saca la bola por el lado más corto y devuelve por dónde ('x' o 'y') y hacia dónde
  function chocaTabla(b, p) {
    const r = AJ.R[b.s], cx = Math.max(p.x, Math.min(b.x, p.x + p.w)), cy = Math.max(p.y, Math.min(b.y, p.y + p.h));
    const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;
    if (d2 > 1e-9) {                       // centro fuera: se empuja por la línea al punto más cercano
      const d = Math.sqrt(d2), k = (r - d) / d;
      b.x += dx * k; b.y += dy * k;
      return Math.abs(dx) > Math.abs(dy) ? { eje: 'x', s: Math.sign(dx) } : { eje: 'y', s: Math.sign(dy) };
    }
    const izq = b.x - p.x, der = p.x + p.w - b.x, arr = b.y - p.y, aba = p.y + p.h - b.y, m = Math.min(izq, der, arr, aba);
    if (m === arr) { b.y = p.y - r; return { eje: 'y', s: -1 }; }
    if (m === aba) { b.y = p.y + p.h + r; return { eje: 'y', s: 1 }; }
    if (m === izq) { b.x = p.x - r; return { eje: 'x', s: -1 }; }
    b.x = p.x + p.w + r; return { eje: 'x', s: 1 };
  }

  function mueveBola(st, b, dt) {
    const r = AJ.R[b.s];
    b.vy += AJ.G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); } else if (b.x > AJ.W - r) { b.x = AJ.W - r; b.vx = -Math.abs(b.vx); }
    if (b.y > AJ.H - r) { b.y = AJ.H - r; b.vy = -vBote(b.s); st.ev.push({ k: 'bote', x: b.x, s: b.s }); }
    else if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * .6; }
    for (const p of st.tablas) {
      const c = chocaTabla(b, p);
      if (!c) continue;
      if (c.eje === 'x') b.vx = c.s * Math.abs(b.vx);
      else if (c.s < 0) b.vy = -vBote(b.s);           // bota encima de la tabla como en el suelo
      else b.vy = Math.abs(b.vy) * .6;
    }
  }

  function parte(st, b, porPalillo) {
    st.bolas.splice(st.bolas.indexOf(b), 1);
    st.puntos += AJ.PUNTOS[b.s]; st.reventadas++;
    st.ev.push({ k: 'pum', x: b.x, y: b.y, s: b.s });
    if (b.s > 0) for (const d of [-1, 1]) st.bolas.push({ id: ++st.sig, s: b.s - 1, x: b.x + d * AJ.R[b.s - 1] * .6, y: b.y, vx: d * AJ.VX[b.s - 1], vy: -AJ.SALTO });
    // la ayuda que tocaba a estas alturas (la más antigua pendiente: si un petardo se saltó su número, sale ahora)
    const k = Object.keys(st.regalos).map(Number).filter(k => k <= st.reventadas).sort((x, y) => x - y)[0];
    if (k !== undefined && porPalillo) { st.premios.push({ tipo: st.regalos[k], x: Math.max(16, Math.min(AJ.W - 16, b.x)), y: b.y, suelo: false, vida: AJ.PREMIO.vida }); delete st.regalos[k]; }
  }

  // El petardo: todo lo grande revienta de golpe en croquetas pequeñas, repartidas
  function petardo(st) {
    const grandes = st.bolas.filter(b => b.s > 0);
    for (const b of grandes) {
      st.bolas.splice(st.bolas.indexOf(b), 1);
      st.puntos += AJ.PUNTOS[b.s]; st.reventadas++;   // cuenta como reventada: el petardo no baja la marca
      const n = 1 << b.s;
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : i / (n - 1) - .5;
        st.bolas.push({ id: ++st.sig, s: 0, x: Math.max(12, Math.min(AJ.W - 12, b.x + u * AJ.R[b.s] * 2.4)), y: Math.min(b.y, AJ.H - 150), vx: (i % 2 ? 1 : -1) * AJ.VX[0], vy: -AJ.SALTO * (.6 + .5 * Math.abs(u)) });
      }
      st.ev.push({ k: 'pum', x: b.x, y: b.y, s: b.s });
    }
    st.ev.push({ k: 'petardo' });
  }

  function coge(st, tipo) {
    const j = st.jug;
    if (tipo === 'doble') { j.doble = true; j.gancho = false; }
    else if (tipo === 'gancho') { j.gancho = true; j.doble = false; }
    else if (tipo === 'te') st.te = AJ.TE;
    else if (tipo === 'farol') j.escudo = true;
    else if (tipo === 'petardo') petardo(st);
    else if (tipo === 'vida') st.vidas = Math.min(AJ.VIDAS, st.vidas + 1);
    st.puntos += 15;
    st.ev.push({ k: 'premio', tipo });
  }

  // ¿Qué tiene Briska bajo los pies? El suelo o una tabla a su altura
  const apoyada = (st, j) => j.y >= AJ.H - .01 || st.tablas.some(t => Math.abs(t.y - j.y) < .5 && j.x >= t.x && j.x <= t.x + t.w);
  // La escalera que tiene a mano para subir (v < 0) o para bajar (v > 0) desde donde pisa
  const escaleraA = (st, v) => { const j = st.jug; return j.esc ? null : st.escaleras.find(e => Math.abs(e.x - j.x) <= AJ.ESCALERA && Math.abs((v < 0 ? e.b : e.y) - j.y) < .5) || null; };

  // Un paso de 1/120 s. ent = { izq, der, arr, aba, tira }: «tira» solo en el paso en que se pulsa.
  function paso(st, ent) {
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT, j = st.jug;
    const lento = st.lento > 0 ? .45 : 1;   // el pedo del reto: Briska y sus palillos van lentos; las croquetas, no
    if (st.lento > 0) st.lento -= dt;
    st.t += dt; st.ev.length = 0;
    // Briska
    const dir = (ent.der ? 1 : 0) - (ent.izq ? 1 : 0), ver = (ent.aba ? 1 : 0) - (ent.arr ? 1 : 0);
    let firme = false;
    if (j.esc) {                           // en la escalera solo se sube o se baja: ni andar ni tirar
      j.y += ver * AJ.JUG.vs * lento * dt;
      if (j.y <= j.esc.y) { j.y = j.esc.y; j.esc = null; } else if (j.y >= j.esc.b) { j.y = j.esc.b; j.esc = null; }
    } else {
      if (dir) j.mira = dir;
      j.x = Math.max(AJ.JUG.w / 2, Math.min(AJ.W - AJ.JUG.w / 2, j.x + dir * AJ.JUG.v * lento * dt));
      firme = apoyada(st, j);
      if (!firme) {                        // se acabó el piso (o lo han roto): cae hasta lo que haya debajo. No hace daño
        let base = AJ.H;
        for (const t of st.tablas) if (t.y >= j.y && j.x >= t.x && j.x <= t.x + t.w) base = Math.min(base, t.y);
        j.y = Math.min(base, j.y + AJ.JUG.cae * dt);
      } else if (ver) {
        const e = escaleraA(st, ver);
        if (e) { j.esc = e; j.x = e.x; j.y += ver * AJ.JUG.vs * dt; }
      }
    }
    if (j.invul > 0) j.invul -= dt;
    if (ent.tira && firme && !j.esc && st.palillos.filter(p => !p.clavado).length < (j.doble ? 2 : 1) && st.palillos.length < 2) {
      st.palillos.push({ x: j.x, y: j.y - AJ.JUG.h, pie: j.y, clavado: 0 });
      st.ev.push({ k: 'tira' });
    }
    // palillos
    for (let i = st.palillos.length - 1; i >= 0; i--) {
      const p = st.palillos[i];
      if (p.clavado > 0) { p.clavado -= dt; if (p.clavado <= 0) st.palillos.splice(i, 1); continue; }
      p.y -= AJ.PALILLO * lento * dt;
      let tope = p.y <= 0 ? 0 : null, rota = null;
      for (const t of st.tablas) if (p.x >= t.x && p.x <= t.x + t.w && p.y <= t.y + t.h && t.y + t.h <= p.pie - AJ.JUG.h + 1) { if (tope === null || t.y + t.h > tope) { tope = t.y + t.h; rota = t; } }
      if (tope !== null) {
        if (rota && rota.rompe) { st.tablas.splice(st.tablas.indexOf(rota), 1); st.puntos += AJ.ROMPE; st.ev.push({ k: 'crac', x: rota.x + rota.w / 2, y: rota.y }); st.palillos.splice(i, 1); }
        else if (j.gancho) { p.y = tope; p.clavado = AJ.GANCHO; }
        else st.palillos.splice(i, 1);
      }
    }
    // croquetas que caen del cielo: a su hora, o antes si el campo se ha quedado vacío (que nadie espere mirando)
    if (st.lluvia.length) {
      if (!st.bolas.length && st.lluvia[0].a > st.t + AJ.AVISO) { const adelanta = st.lluvia[0].a - st.t - AJ.AVISO; for (const l of st.lluvia) l.a -= adelanta; }
      while (st.lluvia.length && st.lluvia[0].a <= st.t) {
        const l = st.lluvia.shift();
        st.bolas.push({ id: ++st.sig, s: l.s, x: l.x, y: AJ.R[l.s] + 1, vx: l.d * AJ.VX[l.s], vy: 0 });
        st.ev.push({ k: 'cae', x: l.x, s: l.s });
      }
    }
    // croquetas
    const dtb = st.te > 0 ? dt * AJ.TE_FRENO : dt;
    if (st.te > 0) st.te -= dt;
    for (const b of st.bolas) mueveBola(st, b, dtb);
    // palillo contra croqueta (cada palillo, una)
    for (let i = st.palillos.length - 1; i >= 0; i--) {
      const p = st.palillos[i];
      const b = st.bolas.find(b => Math.abs(b.x - p.x) < AJ.R[b.s] && b.y + AJ.R[b.s] > p.y && b.y - AJ.R[b.s] < p.pie && (b.y >= p.y || Math.hypot(b.x - p.x, b.y - p.y) < AJ.R[b.s]));
      if (b) { parte(st, b, true); st.palillos.splice(i, 1); }
    }
    // premios
    for (let i = st.premios.length - 1; i >= 0; i--) {
      const q = st.premios[i];
      // cae hasta el suelo o hasta la tabla que tenga debajo (si la rompen, sigue cayendo); solo caduca en el suelo
      let base = AJ.H - AJ.PREMIO.r;
      for (const t of st.tablas) if (q.x >= t.x && q.x <= t.x + t.w && q.y <= t.y - AJ.PREMIO.r + .5) base = Math.min(base, t.y - AJ.PREMIO.r);
      q.y = Math.min(base, q.y + AJ.PREMIO.v * dt);
      q.suelo = q.y >= AJ.H - AJ.PREMIO.r - .01;
      if (q.suelo) q.vida -= dt;
      if (Math.abs(q.x - j.x) < AJ.JUG.w / 2 + AJ.PREMIO.r && q.y > j.y - AJ.JUG.h - AJ.PREMIO.r && q.y < j.y + AJ.PREMIO.r) { coge(st, q.tipo); st.premios.splice(i, 1); }
      else if (q.vida <= 0) st.premios.splice(i, 1);
    }
    // ¿le dan a Briska?
    if (j.invul <= 0) {
      const x0 = j.x - AJ.JUG.cw / 2, y0 = j.y - AJ.JUG.ch;
      for (const b of st.bolas) {
        const cx = Math.max(x0, Math.min(b.x, x0 + AJ.JUG.cw)), cy = Math.max(y0, Math.min(b.y, j.y)), r = AJ.R[b.s] - 1.5;
        if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < r * r) {
          if (j.escudo) { j.escudo = false; j.invul = 1.2; st.ev.push({ k: 'escudo' }); }
          else { st.vidas--; st.golpes++; j.invul = AJ.INVUL; j.doble = j.gancho = false; st.ev.push({ k: 'ay' }); if (st.vidas <= 0) { st.estado = 'perdida'; st.ev.push({ k: 'fin' }); } }
          break;
        }
      }
    }
    if (st.estado === 'jugando' && st.bolas.length === 0 && st.lluvia.length === 0) { st.estado = 'ganada'; st.ev.push({ k: 'ole' }); }
    if (st.estado === 'jugando' && st.limite && st.t >= st.limite) { st.estado = 'perdida'; st.ev.push({ k: 'tiempo' }); }
    return st;
  }

  // ---------- oleadas sin fin (el reto en vivo) ----------
  // La oleada n es la misma para todos los que jueguen con la misma semilla. Crecen: más y mayores; desde la 3.ª, tablas y lluvia.
  function oleada(n, semilla) {
    let z = ((semilla % 2147483646) + n * 7919) % 2147483646 + 1;
    const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 3; i++) r();
    const k = Math.min(n, 12), peso = 2 + Math.floor(k * .8), bolas = [], lluvia = [], plataformas = [];
    let queda = peso, lado = r() < .5 ? -1 : 1;
    while (queda > 0 && bolas.length < 4) {
      const t = Math.min(3, queda >= 4 && r() < .5 ? 3 : queda >= 3 && r() < .6 ? 2 : queda >= 2 ? 1 : 0);
      bolas.push({ t, x: lado < 0 ? 45 + r() * 80 : 235 + r() * 80, y: 130 + r() * 60, d: -lado }); lado = -lado; queda -= t + 1;
    }
    if (n >= 3 && r() < .6) plataformas.push({ x: 40 + r() * 190, y: 250 + r() * 40, w: 90, h: 12, rompe: r() < .5 });
    if (n >= 3) for (let i = 0; i < Math.min(3, Math.floor((n - 1) / 2)); i++) lluvia.push({ a: 5 + i * 4, t: r() < .5 ? 0 : 1, x: 40 + r() * 280, d: r() < .5 ? -1 : 1 });
    const tipos = ['doble', 'te', 'farol', 'gancho', 'petardo'];
    return { n, bolas, lluvia, plataformas, escaleras: [], premios: { 3: tipos[Math.floor(r() * tipos.length)] } };
  }

  // Estrellas: una por pasarla, otra por hacerlo dentro del tiempo y otra por no llevarse ni un croquetazo
  const estrellas = (nivel, seg, golpes) => 1 + (seg <= nivel.par ? 1 : 0) + (golpes === 0 ? 1 : 0);
  const puntosFinales = (nivel, st) => st.puntos + Math.max(0, Math.round((nivel.par * 2 - st.t) * 5)) + st.vidas * 100;

  return { AJ, crear, clonar, paso, oleada, estrellas, puntosFinales, vBote, apoyada, escaleraA };
});
