// Bot de tiros automáticos para equilibrar pantallas del tirachinas (lo lanza probar.py dentro de Chromium sin interfaz).
// Entrada: window.NIVEL (JSON) y window.OPC = { validar, bot, ruido, semillas }. Salida: JSON en <pre id="r">.
(() => {
  const F = Tirachinas.Fisica, N = window.NIVEL, O = window.OPC || {};
  const out = { nivel: N.id, nombre: N.nombre };
  const t0 = performance.now();
  const est = p => p >= N.estrellas[1] ? 3 : p >= N.estrellas[0] ? 2 : 1;

  if (O.validar) out.validar = F.validar(N);

  if (O.bot) {
    // Voraz: en cada tiro prueba una rejilla de ángulos y fuerzas (gruesa y luego fina) y se queda con el que más puntúa.
    const plan = [], mejores = [];
    let res = null;
    const total = (N.proyectiles || []).length;
    for (let i = 0; i < total; i++) {
      let mejor = null;
      const prueba = (a, k) => {
        const r = F.simular(N, [...plan, [a, k]]);
        const v = r.puntos + (r.gana ? 1e6 : 0) - r.vivos.length * 1000;
        if (!mejor || v > mejor.v) mejor = { a, k, v, r };
      };
      for (let a = 2; a <= 74; a += 4) for (let k = .5; k <= 1.001; k += .1) prueba(a, +k.toFixed(2));
      const { a: a0, k: k0 } = mejor;
      for (let a = a0 - 2; a <= a0 + 2; a += 1) for (let k = k0 - .06; k <= k0 + .061; k += .03) if (k <= 1 && k > .3) prueba(a, +k.toFixed(2));
      plan.push([mejor.a, mejor.k]); res = mejor.r;
      mejores.push({ tiro: i + 1, ang: mejor.a, fuerza: mejor.k, puntos: mejor.r.puntos, quedan: mejor.r.vivos });
      if (res.gana) break;
    }
    out.voraz = { tiros: plan.length, gana: res.gana, puntos: res.puntos, estrellas: res.gana ? est(res.puntos) : 0, plan: mejores };

    out.unSoloTiro = { gana: mejores[0].quedan.length === 0, quedan: mejores[0].quedan.length };

    // Jugador «normal»: en cada tiro elige el mejor de una rejilla gruesa (como quien mira y apunta) y falla un poco al
    // soltar: ± ruido grados y ± ruido/40 de fuerza.
    const n = O.semillas || 12, err = O.ruido ?? 3;
    let gana = 0, tirosMedia = 0, puntosMedia = 0; const estrellas = [0, 0, 0, 0], quedan = {};
    let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
    for (let s = 0; s < n; s++) {
      const tiros = []; let r = null;
      for (let i = 0; i < total; i++) {
        let mejor = null;
        for (let a = 4; a <= 72; a += 6) for (let k = .55; k <= 1.001; k += .15) {
          const q = F.simular(N, [...tiros, [a, +k.toFixed(2)]]), v = q.puntos + (q.gana ? 1e6 : 0) - q.vivos.length * 1000;
          if (!mejor || v > mejor.v) mejor = { a, k, v };
        }
        tiros.push([mejor.a + (azar() * 2 - 1) * err, Math.min(1, Math.max(.3, mejor.k + (azar() * 2 - 1) * err / 40))]);
        r = F.simular(N, tiros);
        if (r.gana) break;
      }
      if (r.gana) { gana++; tirosMedia += r.tiros; puntosMedia += r.puntos; } else for (const q of r.vivos) quedan[q] = (quedan[q] || 0) + 1;
      estrellas[r.gana ? est(r.puntos) : 0]++;
    }
    out.normal = { partidas: n, ruido: err, ganadas: gana, tirosMedia: gana ? +(tirosMedia / gana).toFixed(2) : null, puntosMedia: gana ? Math.round(puntosMedia / gana) : null, estrellas: { '0': estrellas[0], '1': estrellas[1], '2': estrellas[2], '3': estrellas[3] }, quedanAlPerder: quedan };
  }
  out.segundos = +((performance.now() - t0) / 1000).toFixed(1);
  document.getElementById('r').textContent = JSON.stringify(out, null, 1);
})();
