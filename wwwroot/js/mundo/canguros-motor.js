// Reglas de «La batalla de los canguros» (parada Australia), sin pantalla: las usan canguros.js y la comprobación
// (tools/mundo/canguros-sim.js). Guerra de globos de agua por turnos: se apunta, se cuenta con el viento y el agua se come
// la arena. Nadie se hace daño: se empapa. Mesa de 360 × 440, suelo por columnas.
(function (raiz) {
  const AJ = { W: 360, H: 440, G: 300, DT: 1 / 120, VMIN: 90, VMAX: 430, VIENTO: 70, CUERPO: 11 };
  const ARMAS = {
    globo: { nombre: 'Globo', radio: 30, dano: 42, usos: Infinity },
    sandia: { nombre: 'Sandía', radio: 48, dano: 60, usos: 2 },
    boomerang: { nombre: 'Bumerán', radio: 22, dano: 50, usos: 3 },   // sale, frena y vuelve: alcanza por detrás
  };
  // canguros: cuántos; punteria: error de la máquina (rad y % de fuerza); viento máximo; forma del terreno
  const NIVELES = [
    { nombre: 'El primer chapuzón', canguros: 1, fallo: .34, viento: 0, forma: 'llano' },
    { nombre: 'Sopla', canguros: 1, fallo: .3, viento: .3, forma: 'llano' },
    { nombre: 'La duna', canguros: 1, fallo: .27, viento: .3, forma: 'duna' },
    { nombre: 'Dos contra una', canguros: 2, fallo: .24, viento: .5, forma: 'llano' },
    { nombre: 'El barranco', canguros: 2, fallo: .2, viento: .6, forma: 'barranco' },
    { nombre: 'Las tres rocas', canguros: 2, fallo: .18, viento: .7, forma: 'rocas' },
    { nombre: 'La cuadrilla', canguros: 3, fallo: .19, viento: .7, forma: 'duna' },
    { nombre: 'El jefe de la manada', canguros: 3, fallo: .14, viento: 1, forma: 'rocas' },
  ];
  function azar(s) { let z = (s % 2147483646) + 1; return () => (z = (z * 48271) % 2147483647) / 2147483647; }

  function terreno(forma, r) {
    const h = new Array(AJ.W), a = r() * 6, b = r() * 6;
    for (let x = 0; x < AJ.W; x++) {
      let y = 340 + 14 * Math.sin(x / 47 + a) + 8 * Math.sin(x / 19 + b);
      const centro = Math.max(0, 1 - Math.abs(x - 180) / 90);
      if (forma === 'duna') y -= 110 * centro * centro * (3 - 2 * centro);
      if (forma === 'barranco') y += 62 * Math.min(1, centro * 1.8);
      if (forma === 'rocas') for (const [c, alto] of [[115, 62], [180, 96], [245, 62]]) if (Math.abs(x - c) < 17) y -= alto * Math.min(1, (17 - Math.abs(x - c)) / 6);
      h[x] = Math.round(Math.max(150, Math.min(AJ.H - 20, y)));
    }
    return h;
  }
  const suelo = (st, x) => st.h[Math.max(0, Math.min(AJ.W - 1, Math.round(x)))];

  function crear(nivel, semilla) {
    const N = NIVELES[nivel], r = azar(semilla * 977 + nivel * 131 + 5);
    const st = { nivel, r, h: terreno(N.forma, r), bichos: [], turno: 0, viento: 0, usos: { globo: Infinity, sandia: ARMAS.sandia.usos, boomerang: ARMAS.boomerang.usos }, tiros: 0, fin: null, siguiente: 1 };
    st.bichos.push({ x: 38 + Math.floor(r() * 26), mio: true, seco: 100 });
    const sitios = { 1: [308], 2: [268, 330], 3: [236, 290, 338] }[N.canguros];
    for (const x of sitios) st.bichos.push({ x: x + Math.floor(r() * 16) - 8, mio: false, seco: N.canguros === 3 ? 70 : N.canguros === 2 ? 80 : 100 });
    for (const b of st.bichos) b.y = suelo(st, b.x);
    sopla(st);
    return st;
  }
  function sopla(st) { st.viento = Math.round((st.r() * 2 - 1) * AJ.VIENTO * NIVELES[st.nivel].viento); }

  /** Vuela un disparo sin tocar nada: devuelve la trayectoria y dónde revienta (o null si se va fuera). */
  function vuelo(st, quien, arma, ang, fuerza, pasos) {
    const o = st.bichos[quien], v = AJ.VMIN + (AJ.VMAX - AJ.VMIN) * Math.max(0, Math.min(1, fuerza));
    let x = o.x, y = o.y - 20, vx = Math.cos(ang) * v, vy = -Math.sin(ang) * v, t = 0;
    const camino = [[x, y]], vuelta = arma === 'boomerang' ? -Math.sign(vx || 1) * Math.abs(vx) * 1.25 : 0;
    for (let i = 0; i < (pasos || 1800); i++) {
      t += AJ.DT; vx += (st.viento + vuelta) * AJ.DT; vy += AJ.G * (arma === 'boomerang' ? .72 : 1) * AJ.DT; x += vx * AJ.DT; y += vy * AJ.DT;
      if (i % 3 === 2) camino.push([x, y]);
      if (x < -30 || x > AJ.W + 30 || y > AJ.H) return { camino, fin: null };
      let toca = x >= 0 && x < AJ.W && y >= suelo(st, x);
      if (!toca) toca = st.bichos.some((b, k) => b.seco > 0 && (k !== quien || t > .45) && Math.hypot(b.x - x, b.y - 12 - y) < AJ.CUERPO);
      if (toca) return { camino, fin: { x, y } };
    }
    return { camino, fin: null };
  }
  /** Revienta: moja a los de alrededor, se come la arena y los bichos caen a lo que quede. */
  function revienta(st, arma, p) {
    const A = ARMAS[arma], mojados = [];
    st.bichos.forEach((b, i) => {
      if (b.seco <= 0) return;
      const d = Math.hypot(b.x - p.x, b.y - 12 - p.y), alcance = A.radio + AJ.CUERPO;
      if (d >= alcance) return;
      const v = Math.round(A.dano * Math.min(1, 1.25 - d / alcance));
      b.seco = Math.max(0, b.seco - v); mojados.push({ i, v });
    });
    const R = A.radio * .8;
    for (let x = Math.max(0, Math.floor(p.x - R)); x <= Math.min(AJ.W - 1, Math.ceil(p.x + R)); x++) {
      const dx = x - p.x, medio = Math.sqrt(Math.max(0, R * R - dx * dx)), arriba = p.y - medio, abajo = p.y + medio;
      // la columna pierde el trozo del círculo que era arena; lo de encima se cae
      const quita = Math.max(0, abajo - Math.max(arriba, st.h[x]));
      st.h[x] = Math.min(AJ.H - 8, Math.round(st.h[x] + quita));
    }
    for (const b of st.bichos) b.y = suelo(st, b.x);
    return mojados;
  }
  /** Tira el bicho al que le toca. Devuelve { camino, fin, mojados, quien, arma }. */
  function tira(st, arma, ang, fuerza) {
    if (st.fin) return null;
    const quien = st.turno, mio = st.bichos[quien].mio;
    if (mio) { if (!(st.usos[arma] > 0)) return null; st.usos[arma]--; st.tiros++; }
    const v = vuelo(st, quien, arma, ang, fuerza);
    const mojados = v.fin ? revienta(st, arma, v.fin) : [];
    if (st.bichos[0].seco <= 0) st.fin = 'perdido';
    else if (st.bichos.slice(1).every(b => b.seco <= 0)) st.fin = 'ganado';
    else {
      // turnos: Briska, un canguro, Briska, el siguiente canguro…
      if (mio) { const vivos = st.bichos.map((b, i) => i).filter(i => i && st.bichos[i].seco > 0); st.turno = vivos.find(i => i >= st.siguiente) ?? vivos[0]; st.siguiente = st.turno + 1; }
      else st.turno = 0;
      sopla(st);
    }
    return { quien, arma, ang, fuerza, camino: v.camino, fin: v.fin, mojados };
  }
  /** El mejor tiro contra quien se quiera, probando muchos; lo usa la máquina (y el bot de la comprobación). */
  function apunta(st, quien, armas) {
    const yo = st.bichos[quien], rivales = st.bichos.filter(b => b.seco > 0 && b.mio !== yo.mio);
    let mejor = { d: 1e9, ang: Math.PI / 4, fuerza: .5, arma: armas[0] };
    const dir = rivales[0].x > yo.x ? 1 : -1;
    for (const arma of armas) for (let a = 20; a <= 82; a += 4) for (let f = .08; f <= 1.001; f += .04) {
      const ang = dir > 0 ? a * Math.PI / 180 : Math.PI - a * Math.PI / 180, v = vuelo(st, quien, arma, ang, f);
      if (!v.fin) continue;
      let d = 1e9; for (const b of rivales) d = Math.min(d, Math.hypot(b.x - v.fin.x, b.y - 12 - v.fin.y) - ARMAS[arma].radio * .3);
      if (Math.hypot(yo.x - v.fin.x, yo.y - 12 - v.fin.y) < ARMAS[arma].radio + 16) d += 200;   // no mojarse a sí mismo
      if (d < mejor.d) mejor = { d, ang, fuerza: f, arma };
    }
    return mejor;
  }
  /** El tiro de la máquina: el bueno, torcido según el nivel; mejora con cada tiro que hace. */
  function tiroMaquina(st) {
    const q = st.turno, b = st.bichos[q], N = NIVELES[st.nivel];
    const m = apunta(st, q, ['globo']); b.tiros = (b.tiros || 0) + 1;
    const f = N.fallo * Math.max(.45, 1.25 - b.tiros * .2), e = () => (st.r() * 2 - 1) * f;
    return { arma: 'globo', ang: m.ang + e(), fuerza: Math.max(.05, Math.min(1, m.fuerza * (1 + e() * .7))) };
  }
  /** Puntos de una batalla ganada: lo seca que acabe Briska y los tiros que ahorre. */
  const puntos = st => (st.fin === 'ganado' ? 500 + st.bichos[0].seco * 5 + Math.max(0, 12 - st.tiros) * 50 : 0);
  const TOPE = 500 + 500 + 11 * 50;

  const M = { AJ, ARMAS, NIVELES, TOPE, crear, vuelo, tira, apunta, tiroMaquina, puntos, suelo };
  if (typeof module !== 'undefined') module.exports = M; else raiz.CangurosMotor = M;
})(this);
