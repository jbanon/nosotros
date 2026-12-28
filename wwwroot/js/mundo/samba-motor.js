// Reglas de «Ritmo de samba»: cuánto vale cada golpe. Las usan la pantalla (samba.js), la comprobación (tools/mundo/samba-sim.js)
// y, repetidas en Services/SambaBrasil.cs, el servidor.
(function (raiz) {
  const BIEN = 70, CASI = 150, APROBADO = .65;
  const vale = d => (d === null ? 0 : Math.abs(d) <= BIEN ? 100 : Math.abs(d) <= CASI ? 60 : 0);
  const por = combo => Math.min(4, 1 + Math.floor(combo / 10));
  /** golpes: por cada nota, los ms de adelanto o retraso (null si se escapó). rotos: notas antes de las cuales hubo un golpe al aire. */
  function cuenta(n, golpes, rotos) {
    let puntos = 0, combo = 0, mejor = 0, aciertos = 0, clavadas = 0;
    const r = new Set(rotos);
    for (let i = 0; i < n; i++) {
      if (r.has(i)) combo = 0;
      const v = vale(golpes[i] ?? null);
      if (!v) { combo = 0; continue; }
      aciertos++; if (v === 100) clavadas++;
      puntos += v * por(combo); combo++; mejor = Math.max(mejor, combo);
    }
    return { puntos, aciertos, clavadas, mejor, aprobado: aciertos >= n * APROBADO && rotos.length <= n * .5 };
  }
  const M = { BIEN, CASI, APROBADO, vale, por, cuenta };
  if (typeof module !== 'undefined') module.exports = M; else raiz.SambaMotor = M;
})(this);
