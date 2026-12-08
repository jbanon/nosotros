// Simulador de «Cacas al cubo»: un bot que juega con el motor real (cacas.js) a un ritmo humano fijo (ms por movimiento).
// Se ejecuta en Chromium con la herramienta de capturas en modo --html; imprime por consola.
window.salida = async () => { window.DETALLE = /detalle/.test(location.search);
  const M = window.cacasMotor, { AJ, CUBO } = M;
  const log = (...a) => console.log(a.join(' '));

  // Plan del bot: con la bolsita llena, al cubo; si no, la caca más urgente (menor holgura: plazo − viaje); sin cacas, al cubo si lleva algo
  function objetivo(e) {
    if (e.bolsa >= AJ.bolsa) return CUBO;
    if (!e.cacas.length) return e.bolsa > 0 ? CUBO : null;
    const am = M.amenazas(e), ms = M.msTic(e);
    let mejor = null, mejorV = Infinity;
    for (const c of e.cacas) {
      const a = am.find(a => a.c === c);
      const d = M.dist(e.r.f, e.r.x, c.f, c.x);
      if (d === 2 && c.f === e.r.f && c.x === e.r.x && e.bolsa >= AJ.bolsa) continue;   // debajo con la bolsita llena: primero al cubo
      const v = a ? a.tics * ms : 1e6 + d;   // amenazadas primero (por plazo, como el plan del motor), luego la más cercana
      if (v < mejorV) { mejorV = v; mejor = c; }
    }
    // si no hay amenazas y la bolsita va a medias y el cubo queda cerca de camino, vaciar antes
    return mejor;
  }
  function paso(e, o) {
    const r = e.r;
    if (r.x === -1) return 'der';
    if (r.f === o.f) return o.x < r.x ? 'izq' : o.x > r.x ? 'der' : null;
    if (r.x < 5) return 'der';
    return o.f < r.f ? 'arr' : 'aba';
  }

  function partida({ semilla, botMs, puntosInicio = 0, maxSeg = 600 }) {
    const e = M.nuevo(semilla); e.puntos = puntosInicio;
    let t = 0, proxTic = 600, proxMov = 0, perdidas = [], holMin = Infinity, ventMin = Infinity, holMinTic = 0, hitos = {}, picos = 0;
    const congelaMs = AJ.congelaMs;
    while (t < maxSeg * 1000 && !e.fin) {
      if (t >= proxTic) {
        M.tic(e);
        proxTic += M.msTic(e);
        for (const ev of e.ev) {
          if (ev.startsWith('pisoton')) { perdidas.push(Math.round(t / 1000)); proxTic += congelaMs; if (window.DETALLE) log('    PISOTÓN t=' + Math.round(t/1000) + ' ' + ev + ' raquel=' + JSON.stringify(e.r) + ' bolsa=' + e.bolsa + ' cacas=' + JSON.stringify(e.cacas.map(c => [c.f, c.x])) + ' ninos=' + JSON.stringify(e.ninos.map(n => [n.f, n.x, n.t])) + ' briska=' + JSON.stringify([e.b.f, e.b.x, e.b.agacha]) + ' ms=' + M.msTic(e)); }
          if (ev === 'nino') {
            const h = M.holgura(e); if (h < holMin) { holMin = h; holMinTic = e.tics; }
            for (const a of M.amenazas(e)) ventMin = Math.min(ventMin, a.tics * M.msTic(e));
          }
        }
        picos = Math.max(picos, e.cacas.length);
      }
      if (t >= proxMov) {
        proxMov = t + botMs;
        const o = objetivo(e); const d = o && paso(e, o);
        if (d) M.mover(e, d);
      }
      for (const s of [60, 120, 180, 240, 300]) if (t >= s * 1000 && !hitos[s]) hitos[s] = e.puntos - puntosInicio;
      t += 5;
    }
    return { seg: Math.round(t / 1000), puntos: e.puntos - puntosInicio, perdidas, retrasos: e.retrasos || 0, holMin, ventMin, hitos, picos, tics: e.tics, msFinal: M.msTic(e) };
  }

  const res = (titulo, cfgs) => {
    log('== ' + titulo);
    let perd = 0, hol = Infinity, vent = Infinity, retr = 0, tics = 0;
    for (const c of cfgs) {
      const r = partida(c);
      perd += r.perdidas.length; hol = Math.min(hol, r.holMin); vent = Math.min(vent, r.ventMin); retr += r.retrasos; tics += r.tics;
      log(`  semilla ${c.semilla}: ${r.seg}s, ${r.puntos} pts, pisotones ${r.perdidas.length} [${r.perdidas.join(',')}], retrasos ${r.retrasos}, holgura mín ${Math.round(r.holMin)} ms, ventana mín ${Math.round(r.ventMin)} ms, máx cacas ${r.picos}, tic final ${r.msFinal} ms, pts@60/120/180/240/300: ${[60,120,180,240,300].map(s => r.hitos[s] ?? '-').join('/')}`);
    }
    log(`  TOTAL: pisotones ${perd}, holgura mín ${Math.round(hol)} ms, ventana mín ${Math.round(vent)} ms, retrasos ${retr} en ${tics} tics`);
  };
  const semillas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  res('Progresión natural, bot 150 ms/mov, 10 min', semillas.map(s => ({ semilla: s, botMs: 150 })));
  res('A tope (600 pts de salida, tic 230 ms), bot 150 ms/mov, 5 min', semillas.map(s => ({ semilla: s, botMs: 150, puntosInicio: 600, maxSeg: 300 })));
  res('A tope, bot 170 ms/mov (= AJ.msMov), 5 min', semillas.map(s => ({ semilla: s, botMs: 170, puntosInicio: 600, maxSeg: 300 })));
  res('A tope, bot 200 ms/mov, 5 min', semillas.map(s => ({ semilla: s, botMs: 200, puntosInicio: 600, maxSeg: 300 })));
  res('A tope, bot 250 ms/mov, 5 min', semillas.map(s => ({ semilla: s, botMs: 250, puntosInicio: 600, maxSeg: 300 })));
  res('Progresión natural, bot lento 300 ms/mov (jugador flojo), 10 min', semillas.slice(0, 5).map(s => ({ semilla: s, botMs: 300 })));
  res('Progresión natural, bot 400 ms/mov (muy flojo), 10 min', semillas.slice(0, 5).map(s => ({ semilla: s, botMs: 400 })));
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
};
