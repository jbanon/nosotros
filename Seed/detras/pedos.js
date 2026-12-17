// Sintetizador de cuescos de «¡Elsa, detrás!» (2026-12-17). Sin grabaciones: un tren de pulsos irregulares (el esfínter vibrando, con su
// temblor), dos o tres resonancias, saturación y ruido húmedo para los finales. Devuelve muestras (Float32Array), así sirve igual en el
// móvil que en Node (tools/cuescos/sinte.js). Cada cuesco del catálogo es una receta de parámetros; «nivel» (0-1, lo que se ha aguantado)
// lo hace más largo, más grave y más bestia, y cada vez sale un poco distinto.
(g => {
  const SR = 44100;
  /** Un trozo: d (s), f (Hz al principio y al final, o una lista), j (temblor del tono), tr ([Hz, cuánto] de la vibración), w (humedad 0-1),
   *  duty (lo que dura abierto cada pulso: menos = más zumbón), F (resonancias), v (volumen), ata (s de arranque), crack (chasquidos/s). */
  const BASE = { d: .8, f: [95, 75], j: .12, tr: [11, .25], w: .2, duty: .38, F: [180, 520, 1150], v: 1, ata: .015, crack: 0, eco: 0, drive: 2.2 };
  const T = (o, x) => ({ ...BASE, ...o, ...x });
  const nota = (f, d, x) => ({ ...BASE, f: [f, f], d, j: .02, tr: [5, .05], w: 0, ata: .012, duty: .3, F: [220, 640, 1400], ...x });
  const R = {
    clasico: [T({ d: .95, f: [100, 68], w: .25 })],
    timido: [T({ d: .26, f: [160, 140], j: .06, w: 0, v: .75, ata: .04 })],
    trompetilla: [T({ d: .72, f: [130, 240], j: .04, duty: .22, F: [260, 900, 1500], w: .05 })],
    croqueta: [T({ d: .85, f: [115, 85], w: .55, crack: 90, j: .2 })],
    pato: [0, 1, 2, 3].map(i => T({ d: .17, f: [190 + i * 8, 150], j: .05, duty: .2, F: [600, 1150, 2300], w: 0, pausa: .09 }, i === 3 ? { d: .3, f: [210, 140] } : {})),
    globo: [T({ d: 1.8, f: [300, 460], j: .02, tr: [14, .45], duty: .25, F: [700, 1400, 2600], w: 0 })],
    hipo: [0, 1, 2].map(i => T({ d: .11, f: [90 + i * 10, 170 + i * 10], j: .05, w: 0, pausa: .34 })).concat([T({ d: .5, f: [120, 80] })]),
    pregunta: [T({ d: .7, f: [85, 80], w: .1 }), T({ d: .45, f: [85, 230], j: .05, w: 0 })],
    moto: [0, 1, 2].map(i => T({ d: .34, f: [62, 48], tr: [24, .7], j: .15, pausa: .16, w: .05 })).concat([T({ d: 1.1, f: [55, 125], tr: [26, .6], j: .1, w: .1 })]),
    puerta: [T({ d: 1.6, f: [20, 40, 26], j: .3, duty: .08, F: [900, 2100, 3200], tr: [3, .3], w: 0 })],
    zapatilla: [0, 1, 2].map(i => T({ d: .22, f: [120, 175], w: .95, crack: 140, pausa: .16, j: .2 })),
    telegrama: [...'···———···'].map(c => T({ d: c === '·' ? .09 : .27, f: [125, 120], j: .03, w: 0, pausa: .07, ata: .008 })),
    tuba: [T({ d: 1.6, f: [56, 47], duty: .52, F: [110, 330, 700], tr: [5, .2], j: .08, drive: 3.2, w: .1 })],
    abuela: [T({ d: .09, f: [140, 130], w: 0, v: .6, pausa: .42 }), T({ d: .12, f: [130, 120], w: 0, v: .6, pausa: .5 }), T({ d: .55, f: [115, 92], v: .75, w: .1 })],
    portazo: [T({ d: .15, f: [72, 60], drive: 4, w: .35, crack: 60, ata: .004 })],
    jacuzzi: [T({ d: 2.1, f: [62, 54], w: .95, crack: 45, tr: [7, .5], j: .3, F: [150, 380, 900] })],
    metralleta: Array.from({ length: 14 }, (_, i) => T({ d: .05, f: [100 + (i % 3) * 15, 95], j: .1, pausa: .035, ata: .004, w: 0 })),
    motosierra: [T({ d: 1.8, f: [95, 120, 85, 115], tr: [31, .75], duty: .3, j: .06, w: 0, drive: 3 })],
    elefante: [T({ d: 1.25, f: [170, 520, 330], j: .03, duty: .25, F: [800, 1600, 2600], tr: [6, .15], w: 0 })],
    mosquito: [T({ d: 1.4, f: [300, 340, 310], tr: [7, .5], duty: .18, F: [1200, 2500, 3600], j: .02, v: .7, w: 0 })],
    flauta: [[523, .16], [659, .16], [784, .16], [1047, .34], [784, .15], [1047, .7]].map(([f, d]) => nota(f / 2, d, { F: [700, 1400, 2400], duty: .2, pausa: .02 })),
    tunel: [T({ d: 1.1, f: [92, 78], eco: .62 })],
    terremoto: [T({ d: 2.2, f: [42, 33], duty: .6, j: .3, tr: [9, .6], drive: 4, F: [90, 260, 600], w: .2 })],
    cohete: [T({ d: 2.2, f: [55, 120, 420], j: .05, duty: .28, tr: [12, .2], w: 0 }), T({ d: .18, f: [80, 50], drive: 5, w: .8, crack: 150, ata: .003 })],
    villancico: [[165, .2], [165, .2], [165, .42], [165, .2], [165, .2], [165, .42], [165, .2], [196, .2], [131, .3], [147, .11], [165, .75]].map(([f, d]) => nota(f * .75, d * .92, { pausa: d * .08 + .015 })),
    eterno: [1.1, .8, .9, .5].map((d, i) => T({ d, f: [100 - i * 8, 75 - i * 6], pausa: [.35, .55, .65, 0][i] })).concat([T({ d: .12, f: [120, 110], w: 0, v: .7 })]),
    volcan: [T({ d: 2.3, f: [38, 66], j: .25, tr: [6, .4], drive: 3.5, F: [100, 300, 800], w: .3, crece: 1 }), T({ d: .55, f: [70, 45], w: 1, crack: 160, drive: 5, ata: .003 })],
    letal: [{ ...BASE, d: 1.4, soplo: 1, v: .22 }],
  };

  function rnd(s) { return () => ((s = s * 16807 % 2147483647) / 2147483647); }
  // biquad paso banda / paso alto, coeficientes RBJ
  function filtro(tipo, f, q) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a; let b0, b1, b2; if (tipo === 'bp') { b0 = a; b1 = 0; b2 = -a; } else if (tipo === 'hp') { b0 = (1 + c) / 2; b1 = -1 - c; b2 = b0; } else { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const A1 = -2 * c / a0, A2 = (1 - a) / a0; b0 /= a0; b1 /= a0; b2 /= a0; return x => { const y = b0 * x + b1 * x1 + b2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; }
  const curva = (f, t) => { if (f.length === 2) return f[0] * Math.pow(f[1] / f[0], t); const p = t * (f.length - 1), i = Math.min(f.length - 2, Math.floor(p)), u = p - i; return f[i] * Math.pow(f[i + 1] / f[i], u); };

  function trozo(p, nivel, r) {
    const est = .72 + .7 * nivel, d = p.d * (p.pausa != null || p.f[0] > 400 ? 1 : est) * (.92 + r() * .16), n = Math.max(1, Math.round(d * SR)), out = new Float32Array(n);
    const tono = (1.1 - .22 * nivel) * (.94 + r() * .12), w = Math.min(1, p.w * (.8 + .6 * nivel)), F = p.F.map(f => f * (.92 + r() * .16));
    const res = F.map((f, i) => filtro('bp', f, [2.2, 4, 5][i])), gan = [.55, 1.05, .75], hp = filtro('hp', 150, .7), hp2 = filtro('hp', 150, .7), brillo = filtro('bp', 1250, .6), agua = filtro('bp', 1700 + r() * 900, 1.2), agua2 = filtro('bp', 420, 1.5);
    let fase = 0, periodo = SR / (p.f[0] * tono), amp = 1, tem = r() * 6, deriva = 0, chas = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, s = i / SR;
      if (p.soplo) { const e = Math.sin(Math.PI * t) ** 1.4; out[i] = agua((r() * 2 - 1)) * e * 3; continue; }
      deriva += (r() - .5) * .002; deriva *= .999;
      const f = curva(p.f, t) * tono * (1 + deriva + p.tr[1] * .35 * Math.sin(2 * Math.PI * p.tr[0] * s + tem));
      // el pulso: se abre de golpe y se cierra (muchos armónicos, como un labio que aletea)
      fase += 1; if (fase >= periodo) { fase -= periodo; periodo = SR / f * (1 + p.j * (r() - .5) * 2); amp = 1 - p.j * r() * .8; }
      const u = fase / (periodo * p.duty); let x = u < 1 ? amp * (1 - u) * (1 - u) * Math.sin(Math.PI * Math.min(1, u * 3)) : 0;
      x -= p.duty * .33;
      let y = 0; for (let k = 0; k < res.length; k++) y += res[k](x) * gan[k]; y = y * 1.6 + x * .35;
      // humedad: ruido modulado por el propio pulso, chasquidos y un poco de borboteo al final
      const fin = Math.max(0, (t - .55) / .45), mojado = w * (.25 + fin * 1.3);
      if (mojado > 0) { const nz = r() * 2 - 1; y += agua(nz * (u < 1 ? 1 : .3)) * mojado * .9 + agua2(nz) * mojado * .5; }
      const cr = (p.crack || 0) * (.4 + fin * 1.6); if (cr && r() < cr / SR) chas = 1; if (chas > .01) { y += (r() * 2 - 1) * chas * w * 1.4; chas *= .92; }
      const env = Math.min(1, s / Math.max(.003, p.ata)) * Math.min(1, (n - i) / (SR * .02)) * (p.crece ? .25 + .75 * t * t : 1) * (1 - p.tr[1] * .5 + p.tr[1] * .5 * Math.sin(2 * Math.PI * p.tr[0] * s * .5 + tem) ** 2);
      // el altavoz del móvil no da graves: se quitan, y la saturación deja los armónicos que hacen creer que están
      const z = hp2(hp(Math.tanh(y * p.drive * (1 + nivel * .6))));
      out[i] = (z + brillo(z) * .9) * env * p.v;
    }
    if (p.eco) { const l = Math.round(.21 * SR), o = new Float32Array(n + l * 6); o.set(out); for (let k = 1; k <= 6; k++) { const gk = p.eco ** k; for (let i = 0; i < n; i++) o[i + l * k] += out[i] * gk; } return o; }
    return out;
  }

  /** Muestras de un cuesco. Devuelve null si no hay receta. */
  function cuesco(id, nivel = .5, semilla = Math.floor(Math.random() * 1e9) + 1) {
    const rec = R[id]; if (!rec) return null; const r = rnd(semilla), partes = [];
    for (const p of rec) { partes.push(trozo(p, nivel, r)); if (p.pausa) partes.push(new Float32Array(Math.round(p.pausa * SR * (.85 + r() * .3)))); }
    // un final de propina si se ha aguantado mucho
    if (nivel > .8 && rec.length < 3 && !rec[0].soplo) partes.push(new Float32Array(Math.round(.07 * SR)), trozo({ ...rec[rec.length - 1], d: .22, f: [rec[rec.length - 1].f.at(-1) * .9, rec[rec.length - 1].f.at(-1) * .7], w: .9, crack: 120 }, .3, r));
    const n = partes.reduce((a, x) => a + x.length, 0), y = new Float32Array(n); let o = 0; for (const x of partes) { y.set(x, o); o += x.length; }
    // máster: a -1 dB de pico, con rampas para que no chasquee
    let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); const g = (rec[0].soplo ? .35 : .89) / (pk || 1), rampa = Math.round(SR * .004);
    for (let i = 0; i < n; i++) y[i] *= g * Math.min(1, i / rampa, (n - 1 - i) / rampa);
    return y;
  }
  g.Pedos = { cuesco, SR, ids: Object.keys(R) };
})(typeof window !== 'undefined' ? window : globalThis);
