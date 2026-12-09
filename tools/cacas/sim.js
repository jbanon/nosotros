// Bot de «Cacas al cubo» que juega con el motor real (window.cacasMotor) y mide cuánto aguanta y cuántos puntos hace.
// Modelo del jugador: «msMov» ms por pulsación (en cada tic puede hacer msTic/msMov acciones, acumulando lo que sobra);
// conoce el ritmo de los ascensores (planifica la ruta con ellos) y no se tira nunca al hueco.
// Política: si un depósito de arriba va a desbordarse (lleno + caca en camino o perro agachado/llegando), libera la columna
// desde abajo; si no, vacía el depósito que más rinde (más cacas, más abajo) teniendo en cuenta lo que tarda en llegar.
(() => {
  const M = window.cacasMotor, AJ = M.AJ;
  const clon = o => JSON.parse(JSON.stringify(o));

  // Avanza solo los ascensores y a Raquel (para planificar). Devuelve false si Raquel acaba fuera del recorrido.
  function ticAsc(st) {
    for (const lado of ['s', 'b']) st.asc[lado] = st.asc[lado].map(c => (c + 1) % AJ.ciclo);
    if (st.r.lado) { const h = M.altura(st.r.lado, st.asc[st.r.lado][st.r.cab]); if (h === null) return false; st.r.f = h; }
    return true;
  }
  function paso(st, dir) {   // como M.mover, sin efectos; null si sería caerse o bloqueado
    const r = st.r, d = dir === 'izq' ? -1 : 1;
    if (r.lado) {
      if ((r.lado === 's' && d < 0) || (r.lado === 'b' && d > 0) || !Number.isInteger(r.f)) return null;
      r.x = r.lado === 's' ? 1 : AJ.ancho - 2; r.lado = null; r.cab = -1; return st;
    }
    const nx = r.x + d;
    if (nx === 0 || nx === AJ.ancho - 1) {
      const lado = nx === 0 ? 's' : 'b', cab = st.asc[lado].findIndex(c => M.altura(lado, c) === r.f);
      if (cab < 0) return null;
      r.x = nx; r.lado = lado; r.cab = cab; return st;
    }
    if (nx < 0 || nx >= AJ.ancho) return null;
    r.x = nx; return st;
  }
  const clave = st => [st.r.f, st.r.x, st.r.lado, st.r.cab, st.asc.s.join(), st.asc.b.join()].join('|');

  // BFS por tics: en cada tic hasta B pasos. Devuelve { tics, primeros (pasos de este tic) } para llegar a (f, x) de pie.
  function ruta(e, f, x, B) {
    const ini = { r: { ...e.r }, asc: clon(e.asc) };
    if (!ini.r.lado && ini.r.f === f && ini.r.x === x) return { tics: 0, primeros: [] };
    let frontera = [{ st: ini, primeros: null }], vistos = new Set([clave(ini)]);
    for (let t = 0; t < 40; t++) {
      const sig = [];
      for (const { st, primeros } of frontera) {
        // secuencias de 0..B pasos en este tic
        const pila = [{ s: st, seq: [] }];
        while (pila.length) {
          const { s, seq } = pila.pop();
          if (!s.r.lado && s.r.f === f && s.r.x === x) return { tics: t, primeros: primeros ?? seq };
          // pasa el tic
          const n = { r: { ...s.r }, asc: clon(s.asc) };
          if (ticAsc(n)) { const k = clave(n); if (!vistos.has(k)) { vistos.add(k); sig.push({ st: n, primeros: primeros ?? seq }); } }
          if (seq.length < B) for (const d of ['izq', 'der']) { const c = paso({ r: { ...s.r }, asc: s.asc }, d); if (c) pila.push({ s: c, seq: [...seq, d] }); }
        }
      }
      frontera = sig;
    }
    return null;
  }

  function enCamino(e, f, k) { return e.caen.filter(c => c.f + 1 === f && c.k === k).reduce((a, c) => a + c.n, 0); }
  function amenazaArriba(e, k) { return e.perros.some(p => p.k === k && p.estado !== 'vete') ? 1 : 0; }
  function objetivo(e, B) {
    const seguro = (f, k) => f === 2 || e.dep[f + 1][k] + enCamino(e, f + 1, k) + e.dep[f][k] <= AJ.cap;
    const cands = [];
    for (let f = 0; f < 3; f++) for (const k of [0, 1]) {
      if (!e.dep[f][k] || !seguro(f, k)) continue;
      const rt = ruta(e, f, AJ.dep[k], B); if (!rt) continue;
      // urgencia: liberar la columna que se va a desbordar por arriba
      const arriba = e.dep[0][k] + enCamino(e, 0, k) + amenazaArriba(e, k);
      let urg = 0;
      if (arriba >= AJ.cap) { let g = 0; while (g < 2 && !seguro(g, k)) g++; if (g === f) urg = 100; }
      if (e.dep[f][k] + enCamino(e, f, k) >= AJ.cap && f > 0) urg = Math.max(urg, 60);
      cands.push({ f, k, rt, v: urg + e.dep[f][k] * (1 + f * 0.6) - rt.tics * 0.8 });
    }
    cands.sort((a, b) => b.v - a.v);
    return cands[0];
  }

  function partida(semilla, msMov, maxMin, aTope) {
    const e = M.nuevo(semilla); if (aTope) e.puntos = 600;
    let ms = 0, credito = 0, fallos = [];
    const p0 = e.puntos;
    while (!e.fin && ms < maxMin * 60000) {
      const mt = M.msTic(e);
      credito = Math.min(3, credito + mt / msMov);
      const B = Math.max(1, Math.floor(credito));
      const ob = objetivo(e, B);
      let usados = 0;
      const puede = () => usados < Math.floor(credito);
      if (ob) for (const d of ob.rt.primeros) { if (!puede()) break; M.mover(e, d); usados++; }
      // en su sitio: palanca
      if (ob && !e.r.lado && e.r.f === ob.f && e.r.x === AJ.dep[ob.k] && e.dep[ob.f][ob.k] && puede()) { M.vaciar(e); usados++; }
      // sin nada que hacer y dentro de una cabina: se baja en cuanto puede (para no acabar en el techo o el sótano)
      if (!ob && e.r.lado && Number.isInteger(e.r.f) && puede()) { M.mover(e, e.r.lado === 's' ? 'der' : 'izq'); usados++; }
      credito -= usados;
      M.tic(e); ms += mt;
      for (const ev of e.ev) if (ev.startsWith('fallo:')) fallos.push({ t: e.t, min: +(ms / 60000).toFixed(1), tipo: ev.split(':')[1], pts: e.puntos });
    }
    return { min: +(ms / 60000).toFixed(1), puntos: e.puntos - p0, fallos };
  }

  window.cacasBot = { ruta, objetivo, partida };
  if (location.search.includes('depura')) return;
  const res = [];
  // configuración en el hash: #ms,aTope(0/1),minutos  (por defecto, todas)
  const confs = location.hash ? [location.hash.slice(1).split(',').map((v, i) => i === 1 ? v === '1' : +v)] : [[170, false, 15], [250, false, 15], [350, false, 15], [500, false, 15], [170, true, 8], [250, true, 8]];
  for (const [msMov, aTope, maxMin] of confs) {
    const pr = [];
    for (let s = 1; s <= 8; s++) pr.push(partida(s * 7919, msMov, maxMin, aTope));
    const media = k => (pr.reduce((a, p) => a + p[k], 0) / pr.length).toFixed(1);
    const primer = pr.map(p => p.fallos[0]?.min ?? '-').join(' ');
    const tipos = {}; pr.forEach(p => p.fallos.forEach(f => tipos[f.tipo] = (tipos[f.tipo] || 0) + 1));
    console.log(`${msMov} ms/mov${aTope ? ' A TOPE' : ''}: dura ${media('min')} min (máx ${maxMin}), ${media('puntos')} pts · 1.er fallo (min): ${primer} · fallos: ${JSON.stringify(tipos)}`);
  }
})();
