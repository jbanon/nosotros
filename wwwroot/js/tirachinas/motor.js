// Tirachinas · motor de juego (sin personajes ni fondo: eso lo pone el tema). Necesita planck.js y tirachinas/fisica.js.
//
//   const juego = Tirachinas.crear({
//     canvas,                      // <canvas> a pantalla completa (el motor ajusta su tamaño al del padre)
//     nivel,                       // nivel en JSON (ver fisica.js y tools/tirachinas/LEEME.md)
//     tema,                        // dibujo y frases (ver tema-elsa.js para la interfaz)
//     hud: { proyectiles(lista, quedan), puntos(n), rotulo(titulo, sub) },
//     alTerminar({ gana, puntos, estrellas, vivos }),
//     cambia: { quien: otro },     // rivales que se cambian (el tirador no sale de rival)
//   });
//   Con el proyectil en el aire, tocar la pantalla usa el poder del tirador (tema.poder; ver fisica.js › PODERES).
//   juego.empezar(); juego.reiniciar(); juego.parar(); juego.mudo(sí/no); juego.redimensionar();
//   juego.verTodo() alterna la vista general (lanzador y última estructura con margen) ↔ zoom automático; juego.zoom(f).
//
// Hace: bucle a 60 Hz, cámara (barrido inicial por las torres, zoom al apuntar, sigue al proyectil, se puede arrastrar el
// paisaje para mirar; pellizco y rueda para acercar o alejar, hasta ver el nivel entero), el tirón (en píxeles: no depende del zoom), puntería corta y rastro del tiro anterior, puntos,
// propina por proyectil sobrante, estrellas, partículas, textos flotantes, bocadillos y sonido sintetizado.
(() => {
  'use strict';
  const T = window.Tirachinas;
  const Fz = T.Fisica;

  T.crear = function (o) {
    const cv = o.canvas, ctx = cv.getContext('2d'), padre = cv.parentElement, tema = o.tema, nivel = o.nivel, hud = o.hud || {};
    const L = { tiron: 1.75, vmax: 23, base: 0, ...nivel.lanzador };
    const [MX0, MX1] = nivel.ancho || [-3, 52];
    const ESTRELLAS = nivel.estrellas || [1e9, 1e9];
    const PROY = nivel.proyectiles || ['bola', 'bola', 'bola'];
    const MONTON = { x: L.x - 2.5, paso: -.72, y: L.base, ...nivel.monton };
    const ex = Fz.expandir(nivel, o.cambia);
    const todas = [...ex.piezas, ...ex.rivales.map(r => ({ cx: r.cx, w: r.r * 2 }))];
    const TORRES = { x0: Math.min(...todas.map(p => p.cx - p.w / 2)), x1: Math.max(...todas.map(p => p.cx + p.w / 2)) };
    // Lo más alto del nivel (piezas, rivales, suelo y el tirador), para que la vista general quepa también en vertical.
    const ALTO = Math.max(L.y + 1.2, ...ex.piezas.map(p => p.cy + Math.abs(Math.sin(p.ang)) * p.w / 2 + Math.abs(Math.cos(p.ang)) * p.h / 2),
      ...ex.rivales.map(r => r.cy + r.r), ...(nivel.suelo || []).map(([, y, , h]) => y + h), ...(nivel.globos || []).map(([, y, c = 1.4]) => y + c + .9));
    const REPOSO = tema.manosEnReposo?.(L) || { x: L.x - .8, y: L.y - .5 };
    let zoomU = null;  // zoom elegido por el jugador (píxeles por metro) o null = automático  // dónde está la bolsa cuando nadie tira

    let F, estado, introT, quietoT, esperaT, tiro = null, bolsa = { ...REPOSO }, panear = null, panT = 0;
    let rastro = [], rastroViejo = [], parts = [], textos = [], bocadillo = null, temblor = 0, salto = 0, fiesta = 0, cargaAnim = null;
    let W = 0, H = 0, dpr = 1, gy = 0, ultimoGolpe = 0, mudo = false, corriendo = false;
    const cam = { x: 0, s: 30 }, obj = { x: 0, s: 30, k: 3 };
    const X = x => W / 2 + (x - cam.x) * cam.s, Y = y => gy - y * cam.s;
    const V = { X, Y, cam, get W() { return W; }, get H() { return H; }, get gy() { return gy; }, get t() { return F ? F.t : 0; }, get lw() { return Math.max(1.6, cam.s * .065); } };

    // ---------- Sonido ----------
    let ac = null;
    const audio = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { } } if (ac?.state === 'suspended') ac.resume(); return ac; };
    function tono(f0, f1, dur, tipo = 'sine', vol = .2, retraso = 0) {
      if (mudo || !audio()) return;
      const t = ac.currentTime + retraso, os = ac.createOscillator(), g = ac.createGain();
      os.type = tipo; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      os.connect(g).connect(ac.destination); os.start(t); os.stop(t + dur + .02);
    }
    function ruido(dur, frec, vol = .25, q = 1) {
      if (mudo || !audio()) return;
      const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = b; f.type = 'bandpass'; f.frequency.value = frec; f.Q.value = q; g.gain.value = vol;
      src.connect(f).connect(g).connect(ac.destination); src.start(t);
    }
    const SON = {
      estira: k => tono(180 + k * 240, 200 + k * 260, .05, 'triangle', .05),
      suelta: () => { tono(520, 160, .22, 'triangle', .22); ruido(.15, 900, .12); },
      golpe: f => { tono(140 + Math.random() * 40, 60, .12, 'sine', Math.min(.35, .06 + f * .012)); ruido(.08, 500, Math.min(.2, f * .01)); },
      plof: () => { ruido(.08, 2600, .35, .8); tono(900, 220, .1, 'triangle', .12); },
      rompe: t => t === 'cristal' ? (ruido(.3, 5200, .22, 1.2), tono(2400, 1800, .12, 'sine', .05)) : t === 'carton' ? ruido(.3, 900, .2, .7) : ruido(.3, t === 'ladrillo' ? 400 : 1300, .3, .9),
      ay: () => tono(700, 1100, .1, 'triangle', .08),
      pum: () => { ruido(.6, 160, .5, .6); ruido(.35, 2400, .2, .8); tono(90, 35, .5, 'sine', .4); [0, .08, .17, .24].forEach(r => setTimeout(() => ruido(.05, 3000 + Math.random() * 2000, .12, 2), (.25 + r) * 1000)); },
      puf: () => { ruido(.35, 1800, .25, .5); tono(500, 200, .2, 'sine', .15); [880, 1175, 1568].forEach((f, i) => tono(f, f, .1, 'triangle', .06, .12 + i * .06)); },
      carga: () => tono(400, 700, .12, 'sine', .08),
      poder: () => { tono(300, 1400, .25, 'sawtooth', .08); ruido(.2, 2500, .12); },
      bonus: i => tono(660 + i * 110, 880 + i * 110, .14, 'square', .06),
      gana: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .22, 'triangle', .14, i * .13)),
      pierde: () => [392, 330, 262].forEach((f, i) => tono(f, f * .97, .3, 'triangle', .14, i * .2)),
    };

    // ---------- Cámara ----------
    const sDe = ancho => Math.min(W / ancho * (H > W ? 1.45 : 1), H / 6.5);
    const vista = (ancho, cx, k = 3) => { obj.s = sDe(ancho); obj.x = cx; obj.k = k; };
    function limitar(c) {
      const a = W / c.s, lo = MX0 + a / 2, hi = MX1 - a / 2;
      c.x = lo > hi ? (TODO.x0 + TODO.x1) / 2 : Math.max(lo, Math.min(hi, c.x));
    }
    const izq = MX0 + 1;
    // Vista general: del borde izquierdo a la última estructura con 2,5 m de margen, y de alto todo lo que hay.
    const TODO = { x0: MX0, x1: Math.min(MX1, TORRES.x1 + 2.5) };
    const sTodo = () => Math.min(W / (TODO.x1 - TODO.x0), (gy - Math.max(30, H * .1)) / (ALTO + 1));
    const sMin = () => sTodo() * .92, sMax = () => sDe(12);
    const fijaZoom = z => { zoomU = Math.max(sMin(), Math.min(sMax(), z)); };
    // Con zoom del jugador, el lanzador queda a la izquierda (limitar lo pega al borde del nivel).
    const V_JUGADOR = (k = 3) => { obj.s = zoomU; obj.x = MX0 + W / zoomU / 2; obj.k = k; };
    const V_BASE = () => zoomU ? V_JUGADOR() : vista(20, izq + 10), V_APUNTA = () => zoomU ? V_JUGADOR(2.5) : vista(30, izq + 15, 2.5);
    const V_TORRES = () => { const a = Math.max(22, TORRES.x1 - TORRES.x0 + 6); vista(a, (TORRES.x0 + TORRES.x1) / 2, 2.5); };
    function camara(dt) {
      if (panear || pellizco) return;
      if (estado === 'intro') { introT < 1.5 ? V_TORRES() : V_BASE(); }
      else if (tiro) V_APUNTA();
      else if (F.bola && estado === 'vuela') {
        // En vuelo se ve a la vez el lanzador y el objetivo (y el balón, si sube mucho o se pasa).
        const q = F.bola.body.getPosition(), x1 = Math.max(TODO.x1, q.x + 3);
        obj.s = Math.min(zoomU || 1e9, sDe(14), W / (x1 - MX0), (gy - 30) / Math.max(1, q.y + 2, ALTO + 1));
        obj.x = Math.max(MX0 + W / obj.s / 2, q.x + 3 - W / obj.s / 2); obj.k = 3;
      } else if (estado === 'fin') V_TORRES();
      else if (estado === 'espera') { }
      else if (panT > 0) panT -= dt;
      else V_BASE();
      const lim = { ...obj }; limitar(lim);
      const k = Math.min(1, dt * obj.k);
      cam.s *= Math.exp((Math.log(lim.s) - Math.log(cam.s)) * k);
      cam.x += (lim.x - cam.x) * k;
      limitar(cam);
    }

    function redimensionar() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = padre.clientWidth; H = padre.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      gy = H - Math.max(26, H * .09);
      tema.redimensionar?.(V, cv, dpr);
      if (zoomU) fijaZoom(zoomU);
    }

    // ---------- Partida ----------
    const tipoDe = j => PROY[j % PROY.length];
    const usados = () => PROY.length - F.quedan;
    const avisos = {
      herir(p, d) {
        if (p.m.malo && d > .8 && p.hp > 0 && F.t - (p.ay || -9) > .9) {
          p.ay = F.t; SON.ay();
          const q = p.body.getPosition();
          texto(q.x, q.y + p.r + .5, tema.frases?.ay?.() || '¡Ay!', '#fff', .8);
        }
      },
      golpe(n) {
        const ahora = performance.now();
        if (n > 2 && ahora - ultimoGolpe > 70) { ultimoGolpe = ahora; SON.golpe(n); if (n > 12) temblor = Math.min(.5, temblor + n * .01); }
      },
      romper(p) {
        hud.puntos?.(F.puntos);
        const { x, y, ang } = p.fin;
        if (p.m.globo) {  // ¡plof!: trocitos de goma de su color
          SON.plof();
          texto(x, y + .3, '+' + p.m.pts.toLocaleString('es-ES'), '#fff', .7);
          for (let i = 0; i < 10; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 3; parts.push({ tipo: 'confeti', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, vida: 1, dur: .8 + Math.random() * .4, tam: .08 + Math.random() * .06, c: tema.colorGlobo?.(p) || '#ff5c8a' }); }
          return;
        }
        if (p.m.propina) texto(x, y + p.h + .9, tema.frases?.propina?.() || '¡Propina!', '#9dff6a', 1.1);
        if (p.m.malo || !textos.some(t => t.v < .5 && Math.hypot(t.x - x, t.y - y) < 1.6)) texto(x, y + p.h * .3, '+' + p.m.pts.toLocaleString('es-ES'), p.m.malo ? '#ffd23f' : '#fff', p.m.malo ? 1.25 : .7);
        if (p.m.malo) {
          SON.puf(); fiesta = Math.max(fiesta, .9);
          for (let i = 0; i < 10; i++) parts.push({ tipo: 'polvo', x: x + (Math.random() - .5) * p.r * 2, y: y + (Math.random() - .5) * p.r * 2, vx: (Math.random() - .5) * 2.4, vy: Math.random() * 1.6, vida: 1, dur: .9, tam: .3 + Math.random() * .35 });
          for (let i = 0; i < 9; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 3; parts.push({ tipo: 'estrella', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, rot: Math.random() * 6, vr: (Math.random() - .5) * 8, vida: 1, dur: 1 + Math.random() * .5, tam: .12 + Math.random() * .1 }); }
          for (let i = 0; i < 22; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 4; parts.push({ tipo: 'confeti', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, vida: 1, dur: 1.5 + Math.random(), tam: .07 + Math.random() * .05, c: ['#ffd23f', '#ff5c8a', '#5ce1ff', '#9dff6a', '#ffffff'][i % 5] }); }
          texto(x, y + p.h * .3 + .8, '¡PUF!', '#fff', 1.4);
          if (F.vivos() > 0) { const f = tema.frases?.ko?.(p.quien); if (f) decir(f, 1.8); }
        } else {
          SON.rompe(p.t);
          const k = { cristal: 14 }[p.t] || 9;
          for (let i = 0; i < k; i++) {
            const lx = (Math.random() - .5) * p.w, ly = (Math.random() - .5) * p.h, v = 1.5 + Math.random() * 3.5, a = Math.random() * Math.PI * 2;
            parts.push({ tipo: p.t, x: x + lx * Math.cos(ang) - ly * Math.sin(ang), y: y + lx * Math.sin(ang) + ly * Math.cos(ang), vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, rot: Math.random() * 6, vr: (Math.random() - .5) * 12, vida: 1, dur: .9 + Math.random() * .6, tam: .06 + Math.random() * .1 });
          }
          for (let i = 0; i < 4; i++) parts.push({ tipo: 'polvo', x: x + (Math.random() - .5) * p.w, y: y + (Math.random() - .5) * p.h, vx: (Math.random() - .5) * 1.5, vy: Math.random(), vida: 1, dur: .7, tam: .2 + Math.random() * .2 });
        }
      },
      explota(x, y, r) {
        SON.pum(); temblor = Math.min(.9, temblor + .6); fiesta = Math.max(fiesta, .6);
        parts.push({ tipo: 'onda', x, y, vx: 0, vy: 0, vida: 1, dur: .45, tam: r });
        for (let i = 0; i < 46; i++) { const a = Math.random() * 7, v = 3 + Math.random() * 7; parts.push({ tipo: 'confeti', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, rot: Math.random() * 6, vr: (Math.random() - .5) * 16, vida: 1, dur: 1.6 + Math.random(), tam: .08 + Math.random() * .06, c: ['#ffd23f', '#ff5c8a', '#5ce1ff', '#9dff6a', '#ffffff', '#ff9a3c'][i % 6] }); }
        for (let i = 0; i < 12; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 5; parts.push({ tipo: 'estrella', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, rot: Math.random() * 6, vr: (Math.random() - .5) * 8, vida: 1, dur: .9 + Math.random() * .5, tam: .14 + Math.random() * .12 }); }
        for (let i = 0; i < 8; i++) parts.push({ tipo: 'polvo', x: x + (Math.random() - .5) * 1.2, y: y + (Math.random() - .5) * 1.2, vx: (Math.random() - .5) * 3, vy: Math.random() * 2, vida: 1, dur: 1.1, tam: .5 + Math.random() * .5 });
        texto(x, y + 1.2, tema.frases?.pum?.() || '¡PUM!', '#ffd23f', 1.8);
      },
      fuera(b) {
        const q = b.body.getPosition();
        for (let i = 0; i < 7; i++) parts.push({ tipo: 'polvo', x: q.x + (Math.random() - .5) * .5, y: q.y, vx: (Math.random() - .5) * 1.4, vy: Math.random() * .8, vida: 1, dur: .6, tam: .2 + Math.random() * .2 });
        estado = 'espera'; esperaT = 0;
      },
    };
    const texto = (x, y, t, c, tam) => textos.push({ x, y, t, c, v: 0, tam });
    const decir = (txt, dur) => { bocadillo = { txt, t: dur }; };

    function reiniciar() {
      F = Fz.crear(nivel, avisos, o.cambia);
      estado = 'intro'; introT = 0; quietoT = 0; esperaT = 0; tiro = null; panear = null; panT = 0; cargaAnim = null;
      rastro = []; rastroViejo = []; parts = []; textos = []; bocadillo = null; temblor = 0; salto = 0; fiesta = 0; bolsa = { ...REPOSO };
      V_TORRES(); cam.s = obj.s; cam.x = obj.x; limitar(cam);
      hud.proyectiles?.(PROY, F.quedan); hud.puntos?.(0);
      hud.rotulo?.(nivel.nombre, nivel.textos?.rotulo);
    }
    function cargar() {
      if (F.quedan <= 0) return;
      estado = 'carga'; cargaAnim = { t: 0 }; SON.carga();
    }
    const monton = j => ({ x: MONTON.x + j * MONTON.paso, y: MONTON.y + Fz.PROYECTIL.r });
    function disparar() {
      const t = tiro; tiro = null;
      if (!t || !F.lanzarDesde(t.b.x, t.b.y, tipoDe(usados()))) return;
      rastroViejo = rastro; rastro = [];
      estado = 'vuela'; esperaT = 0; quietoT = 0; salto = 1;
      hud.proyectiles?.(PROY, F.quedan); SON.suelta();
      if (F.quedan === 0 && F.vivos() > 0) setTimeout(() => { const f = tema.frases?.ultimo?.(); if (f) decir(f, 1.8); }, 300);
    }

    // ---------- Bucle ----------
    let ultimo = 0, acum = 0;
    function bucle(t) {
      if (!corriendo) return;
      const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
      acum += dt;
      while (acum >= Fz.PASO) { paso(Fz.PASO); acum -= Fz.PASO; }
      animar(dt); dibujar();
      requestAnimationFrame(bucle);
    }
    function paso(h) {
      F.paso(h);
      const b = F.bola;
      if (b && estado === 'vuela' && b.vida < 6) {
        const q = b.body.getPosition(), u = rastro[rastro.length - 1];
        if (!u || Math.hypot(q.x - u.x, q.y - u.y) > .6) rastro.push({ x: q.x, y: q.y, g: rastro.length % 3 === 0 });
      }
      if (estado === 'intro') {
        introT += h;
        if (introT > 3) { const f = tema.frases?.inicio?.() || nivel.textos?.inicio; if (f) decir(f, 2.6); cargar(); }
        return;
      }
      if (estado === 'vuela' || estado === 'espera') {
        esperaT += h;
        quietoT = F.quieto() ? quietoT + h : 0;
        if (F.vivos() === 0 && (quietoT > .5 || esperaT > 2.5) && (estado === 'espera' || esperaT > 1.2)) ganar();
        else if (estado === 'espera' && (quietoT > .7 || esperaT > 5)) {
          if (F.quedan > 0) { if (Math.random() < .55) { const f = tema.frases?.fallo?.(); if (f) decir(f, 1.6); } cargar(); }
          else perder();
        }
      }
    }
    function animar(dt) {
      if (cargaAnim) { cargaAnim.t += dt / .55; if (cargaAnim.t >= 1) { cargaAnim = null; estado = 'listo'; } }
      salto = Math.max(0, salto - dt * 2.2);
      if (estado !== 'fin') fiesta = Math.max(0, fiesta - dt);
      temblor = Math.max(0, temblor - dt * 1.6);
      const meta = tiro ? tiro.b : REPOSO, km = tiro ? 1 : Math.min(1, dt * 7);
      bolsa.x += (meta.x - bolsa.x) * km; bolsa.y += (meta.y - bolsa.y) * km;
      for (const p of F.piezas) if (p.vivo) p.golpe = Math.max(0, p.golpe - dt);
      for (const q of parts) {
        q.vida -= dt / q.dur;
        if (q.tipo === 'onda') continue;
        if (q.tipo === 'polvo') { q.vx *= .95; q.vy *= .95; }
        else if (q.tipo === 'confeti') { q.vx *= .97; q.vy = q.vy * .96 - 4 * dt; q.vx += Math.sin(q.vida * 9 + q.rot) * dt * 3; }
        else if (q.tipo === 'estrella') { q.vx *= .96; q.vy = q.vy * .96 - 3 * dt; }
        else q.vy -= 14 * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.rot += (q.vr || 0) * dt;
        if (q.y < .04 && q.tipo !== 'polvo') { q.y = .04; q.vy *= -.3; q.vx *= .6; }
      }
      parts = parts.filter(q => q.vida > 0);
      for (const t of textos) { t.v += dt; t.y += dt * .7; }
      textos = textos.filter(t => t.v < 1.3);
      if (bocadillo) { bocadillo.t -= dt; if (bocadillo.t <= 0) bocadillo = null; }
      camara(dt);
    }
    function ganar() {
      if (estado === 'fin') return;
      estado = 'fin'; fiesta = 1;
      const extra = F.quedan; F.quedan = 0;
      const f = tema.frases?.gana?.(); if (f) decir(f, 3);
      let i = 0;
      const propina = () => {
        if (i < extra) {
          F.puntos += Fz.PROPINA; hud.puntos?.(F.puntos); SON.bonus(i);
          hud.proyectiles?.(PROY, extra - i - 1);
          texto(monton(i).x, MONTON.y + 1.4, '+' + Fz.PROPINA.toLocaleString('es-ES'), '#c6ff4a', 1.1);
          i++; setTimeout(propina, 420);
        } else setTimeout(() => { SON.gana(); fin(true); }, 500);
      };
      setTimeout(propina, 700);
    }
    function perder() {
      if (estado === 'fin') return;
      estado = 'fin'; SON.pierde();
      const f = tema.frases?.pierde?.(); if (f) decir(f, 3);
      setTimeout(() => fin(false), 900);
    }
    function fin(gana) {
      const p = F.puntos, est = !gana ? 0 : p >= ESTRELLAS[1] ? 3 : p >= ESTRELLAS[0] ? 2 : 1;
      o.alTerminar?.({ gana, puntos: p, estrellas: est, vivos: F.vivos(), umbrales: ESTRELLAS });
    }

    // ---------- Dibujo ----------
    function esperando() {
      if (estado === 'fin') return [];
      const desde = usados() + (estado === 'listo' || cargaAnim || tiro ? 1 : 0), out = [];
      for (let j = desde; j < PROY.length; j++) out.push({ ...monton(j - desde), tipo: tipoDe(j) });
      return out;
    }
    function enBolsa() {
      const tipo = tipoDe(usados());
      if (cargaAnim) {
        const k = Math.min(1, cargaAnim.t), e = k * k * (3 - 2 * k), d = monton(0);
        return { x: d.x + (bolsa.x - d.x) * e, y: d.y + (bolsa.y - d.y) * e + Math.sin(k * Math.PI) * 1.4, a: -k * 6, tipo };
      }
      if (estado === 'listo' || tiro) return { x: bolsa.x, y: bolsa.y, a: 0, tipo };
      return null;
    }
    function dibujar() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const tx = temblor > 0 ? (Math.random() - .5) * temblor * cam.s * .4 : 0, ty = temblor > 0 ? (Math.random() - .5) * temblor * cam.s * .4 : 0;
      ctx.save(); ctx.translate(tx, ty);
      tema.fondo(ctx, V);
      if (nivel.suelo) tema.suelo?.(ctx, V, nivel.suelo);
      const lw = V.lw;
      ctx.fillStyle = '#05030c55';
      for (const p of F.piezas) if (p.vivo) { const q = p.body.getPosition(); if (q.y < p.h + .5) { ctx.beginPath(); ctx.ellipse(X(q.x), gy + cam.s * .03, p.w * cam.s * .55, cam.s * .07, 0, 0, 7); ctx.fill(); } }
      rastroDe(rastroViejo, .3); rastroDe(rastro, .8);
      const r = Fz.PROYECTIL.r * cam.s;
      const proyectil = (x, y, a, tipo) => { ctx.save(); ctx.translate(X(x), Y(y)); tema.proyectil(ctx, tipo, r, a, lw); ctx.restore(); };
      for (const e of esperando()) proyectil(e.x, e.y, 0, e.tipo);
      const eb = enBolsa();
      const L2 = { reposo: L, base: L.base, bolsa: { ...bolsa }, cargado: !!eb && !cargaAnim, salto: Math.sin(salto * Math.PI) * .25 + (estado === 'fin' && fiesta > 0 ? Math.abs(Math.sin(F.t * 7)) * .35 : 0) };
      const pose = tema.lanzador(ctx, V, L2, () => { if (eb) proyectil(eb.x, eb.y, eb.a, eb.tipo); });
      // Cuerdas de los globos (del nudo al punto donde está atado)
      ctx.strokeStyle = '#f4ead8cc'; ctx.lineWidth = Math.max(1, lw * .35);
      for (const g of F.globos) if (g.vivo && g.de.vivo) {
        const a = g.junta.getAnchorA(), b = g.junta.getAnchorB(), mx = (a.x + b.x) / 2 + Math.sin(F.t * 2 + g.fase) * .08;
        ctx.beginPath(); ctx.moveTo(X(a.x), Y(a.y)); ctx.quadraticCurveTo(X(mx), Y((a.y + b.y) / 2), X(b.x), Y(b.y)); ctx.stroke();
      }
      for (const p of F.piezas) if (p.vivo) {
        const q = p.body.getPosition(), a = p.body.getAngle(), dano = 1 - Math.max(0, p.hp) / p.m.hp;
        ctx.save(); ctx.translate(X(q.x), Y(q.y));
        if (p.m.malo) tema.rival(ctx, V, p, p.r * cam.s, a, dano);
        else if (p.m.globo) tema.globo(ctx, V, p, p.r * cam.s);
        else { ctx.rotate(-a); tema.pieza(ctx, V, p.t, p.w * cam.s, p.h * cam.s, dano, p.forma); if (p.golpe > 0 && !p.forma) { ctx.globalAlpha = p.golpe * 2; ctx.fillStyle = '#fff'; ctx.fillRect(-p.w * cam.s / 2, -p.h * cam.s / 2, p.w * cam.s, p.h * cam.s); ctx.globalAlpha = 1; } }
        ctx.restore();
      }
      for (const b of [F.bola, ...F.extras]) if (b) { const q = b.body.getPosition(); ctx.save(); ctx.translate(X(q.x), Y(q.y)); tema.proyectil(ctx, b.tipo, b.r * cam.s, b.body.getAngle(), lw); ctx.restore(); }
      if (tiro) punteria();
      particulas(lw);
      textosDe();
      if (bocadillo && pose?.ancla) globo(pose.ancla, lw);
      ctx.restore();
    }
    function rastroDe(lista, alfa) {
      ctx.fillStyle = `rgba(255,240,210,${alfa})`;
      for (const p of lista) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), cam.s * (p.g ? .1 : .065), 0, 7); ctx.fill(); }
    }
    // Solo el principio de la parábola: lo demás, a ojo y con el rastro del tiro anterior.
    function punteria() {
      const b = tiro.b, dx = L.x - b.x, dy = L.y - b.y, len = Math.hypot(dx, dy);
      if (len < .2) return;
      const k = Math.min(1, len / L.tiron), v = L.vmax * k, vx = dx / len * v, vy = dy / len * v;
      for (let i = 1; i <= 12; i++) {
        const t = i * .05, x = b.x + vx * t, y = b.y + vy * t - 5 * t * t;
        ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(2, cam.s * (.11 - i * .005)), 0, 7);
        ctx.fillStyle = `rgba(255,248,230,${.95 - i * .06})`; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(22,15,34,${.6 - i * .04})`; ctx.stroke();
      }
      const fx = X(b.x) - cam.s * 1.1, fy = Y(b.y) + cam.s * .3, bw = Math.max(8, cam.s * .22), bh = Math.max(40, cam.s * 1.4);
      const rr = (x, y, w, h) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, bw / 2) : ctx.rect(x, y, w, h); };
      rr(fx, fy - bh, bw, bh); ctx.fillStyle = '#160f22aa'; ctx.fill();
      rr(fx, fy - bh * k, bw, bh * k); ctx.fillStyle = k > .9 ? '#ff5c5c' : k > .6 ? '#ffb02e' : '#9dff6a'; ctx.fill();
      rr(fx, fy - bh, bw, bh); ctx.lineWidth = 2; ctx.strokeStyle = '#fff8ee'; ctx.stroke();
    }
    function particulas(lw) {
      for (const q of parts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, q.vida * 1.6));
        const x = X(q.x), y = Y(q.y), t = q.tam * cam.s;
        if (q.tipo === 'onda') {
          const e = 1 - q.vida, rr = t * (.35 + e * .75);
          const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, '#fff6c8'); g.addColorStop(.45, '#ffcf4a99'); g.addColorStop(1, '#ff7a2f00');
          ctx.globalAlpha = q.vida; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = Math.max(2, cam.s * .12 * q.vida); ctx.beginPath(); ctx.arc(x, y, rr * 1.05, 0, 7); ctx.stroke();
        }
        else if (q.tipo === 'polvo') { ctx.fillStyle = '#efe6ff'; ctx.beginPath(); ctx.arc(x, y, t * (1.6 - q.vida * .6), 0, 7); ctx.fill(); }
        else if (q.tipo === 'estrella') estrella(ctx, x, y, t * 1.3, q.rot);
        else { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); if (q.tipo === 'confeti') { ctx.fillStyle = q.c; ctx.fillRect(-t, -t * .45, t * 2, t * .9); } else tema.trozo(ctx, q.tipo, t, lw); ctx.restore(); }
      }
      ctx.globalAlpha = 1;
    }
    function textosDe() {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const base = Math.max(14, Math.min(40, cam.s * .62));
      for (const t of textos) {
        const k = t.v < .15 ? t.v / .15 : 1;
        ctx.globalAlpha = Math.max(0, t.v > .9 ? 1 - (t.v - .9) / .4 : 1);
        ctx.font = `${Math.round(base * t.tam * (.6 + .4 * k))}px Bangers, Fredoka, sans-serif`;
        ctx.lineWidth = Math.max(3, base * .22); ctx.strokeStyle = tema.trazo || '#160f22'; ctx.lineJoin = 'round';
        ctx.strokeText(t.t, X(t.x), Y(t.y)); ctx.fillStyle = t.c; ctx.fillText(t.t, X(t.x), Y(t.y));
      }
      ctx.globalAlpha = 1;
    }
    function globo(ancla, lw) {
      const c = ctx, cab = { x: X(ancla.x), y: Y(ancla.y) };
      if (cab.x < -40 || cab.x > W + 40) return;
      const fs = Math.max(13, Math.min(19, cam.s * .5)), TR = tema.trazo || '#160f22';
      c.font = `600 ${fs}px Fredoka, Nunito, sans-serif`;
      const tw = c.measureText(bocadillo.txt).width, pad = fs * .7, bw = tw + pad * 2, bh = fs * 2.1;
      const bx = Math.max(6, Math.min(W - bw - 6, cab.x - bw * .15)), by = Math.max(56, cab.y - bh - fs * 1.1);
      c.globalAlpha = Math.min(1, bocadillo.t * 3);
      const l2 = Math.max(2.5, lw);
      c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, bh, bh * .45) : c.rect(bx, by, bw, bh); c.fillStyle = '#fff8ee'; c.fill(); c.lineWidth = l2; c.strokeStyle = TR; c.stroke();
      const px = Math.max(bx + fs, Math.min(bx + bw - fs * 2, cab.x));
      c.beginPath(); c.moveTo(px + fs * .2, by + bh - l2 / 2); c.lineTo(px, by + bh + fs * .8); c.lineTo(px + fs * 1.1, by + bh - l2 / 2); c.closePath();
      c.fillStyle = '#fff8ee'; c.fill(); c.stroke();
      c.fillRect(px + fs * .2 + l2 * .5, by + bh - l2 * 1.5, fs * .9 - l2, l2 * 2);
      c.fillStyle = TR; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(bocadillo.txt, bx + pad, by + bh / 2 + 1);
      c.globalAlpha = 1;
    }

    // ---------- Entrada ----------
    // Se apunta arrastrando cerca del lanzador (el tirón va en píxeles, no depende del zoom); en otro sitio se arrastra
    // el paisaje para mirar las torres.
    const pxPorM = () => Math.max(70, Math.min(130, Math.min(W, H) * .28)) / L.tiron;
    let ultimoK = 0;
    const quitar = new AbortController(), sig = { signal: quitar.signal };
    const punto = e => { const r = cv.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; };
    // Dos dedos: pellizco (zoom alrededor del punto medio). Rueda: lo mismo en el ordenador.
    const dedos = new Map();
    let pellizco = null;
    const zoomEn = (z, sx) => { const wx = cam.x + (sx - W / 2) / cam.s; fijaZoom(z); cam.s = obj.s = zoomU; cam.x = wx - (sx - W / 2) / cam.s; limitar(cam); obj.x = cam.x; panT = 1.6; };
    function empiezaPellizco() {
      const [a, b] = [...dedos.values()];
      tiro = null; panear = null;
      pellizco = { d0: Math.max(20, Math.hypot(a.sx - b.sx, a.sy - b.sy)), s0: cam.s };
    }
    cv.addEventListener('wheel', e => {
      if (!F || estado === 'intro' || tiro) return;
      e.preventDefault();
      zoomEn(cam.s * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .002), punto(e).sx);
    }, { ...sig, passive: false });
    cv.addEventListener('pointerdown', e => {
      audio();
      if (!F) return;
      const { sx, sy } = punto(e);
      dedos.set(e.pointerId, { sx, sy });
      if (dedos.size === 2 && estado !== 'intro' && estado !== 'fin') { cv.setPointerCapture(e.pointerId); empiezaPellizco(); return; }
      if (dedos.size > 1) return;
      if (estado === 'intro') { introT = 3.1; return; }
      if (estado === 'fin') return;
      if (estado === 'vuela' && F.bola) { usarPoder(); return; }
      const cerca = Math.hypot(sx - X(bolsa.x), sy - Y(bolsa.y)) < Math.max(80, cam.s * 2.2) || (sx > X(L.x - 3.2) && sx < X(L.x + .8) && sy > Y(L.y + 1));
      cv.setPointerCapture(e.pointerId);
      if (estado === 'listo' && cerca) { tiro = { sx, sy, b: { ...REPOSO } }; mover(e); }
      else panear = { sx, cx: cam.x };
    }, sig);
    function usarPoder() {
      if (!F.bola || !F.poder(tema.poder)) return false;
      SON.poder(); const f = tema.frases?.poder?.(); if (f) decir(f, 1.2);
      const q = F.bola.body.getPosition();
      for (let i = 0; i < 12; i++) { const a = Math.random() * 7; parts.push({ tipo: 'estrella', x: q.x, y: q.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, rot: 0, vr: 6, vida: 1, dur: .6, tam: .1 }); }
      return true;
    }
    function mover(e) {
      const { sx, sy } = punto(e);
      if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { sx, sy });
      if (pellizco) {
        if (dedos.size < 2) return;
        const [a, b] = [...dedos.values()];
        zoomEn(pellizco.s0 * Math.hypot(a.sx - b.sx, a.sy - b.sy) / pellizco.d0, (a.sx + b.sx) / 2);
        return;
      }
      if (panear) { cam.x = panear.cx - (sx - panear.sx) / cam.s; limitar(cam); obj.x = cam.x; return; }
      if (!tiro) return;
      const k0 = pxPorM();
      let px = REPOSO.x - L.x + (sx - tiro.sx) / k0, py = REPOSO.y - L.y - (sy - tiro.sy) / k0;
      const l = Math.hypot(px, py); if (l > L.tiron) { px *= L.tiron / l; py *= L.tiron / l; }
      tiro.b = { x: L.x + px, y: Math.max(L.base + Fz.PROYECTIL.r + .6, Math.min(L.y + .4, L.y + py)) };
      const k = Math.min(1, Math.hypot(tiro.b.x - L.x, tiro.b.y - L.y) / L.tiron);
      if (Math.abs(k - ultimoK) > .1) { SON.estira(k); ultimoK = k; }
    }
    cv.addEventListener('pointermove', mover, sig);
    cv.addEventListener('pointerup', e => {
      dedos.delete(e.pointerId);
      if (pellizco) { if (!dedos.size) { pellizco = null; panT = 1.6; } return; }
      if (panear) { panear = null; panT = 1.6; return; }
      if (tiro) { disparar(); ultimoK = 0; }
    }, sig);
    cv.addEventListener('pointercancel', e => { dedos.delete(e.pointerId); tiro = null; panear = null; if (!dedos.size) pellizco = null; }, sig);

    return {
      empezar() { audio(); redimensionar(); reiniciar(); if (!corriendo) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(bucle); } },
      reiniciar, redimensionar,
      parar() { corriendo = false; quitar.abort(); },
      mudo(m) { mudo = m; },
      // Para pruebas: tiros automáticos y estado.
      tirar(ang, k) { if (estado !== 'listo') return false; tiro = { b: F.desde(ang, k) }; bolsa = { ...tiro.b }; disparar(); return true; },
      apuntar(ang, k) { tiro = { b: F.desde(ang, k), sx: 0, sy: 0 }; bolsa = { ...tiro.b }; },
      poder: () => estado === 'vuela' && usarPoder(),
      // Vista general ↔ zoom automático. Devuelve si queda la vista general.
      verTodo() { if (zoomU && zoomU <= sTodo() * 1.02) { zoomU = null; return false; } zoomU = sTodo(); panT = 0; return true; },
      zoom(f) { fijaZoom((zoomU || cam.s) * f); panT = 0; return zoomU; },
      estado: () => ({ estado, puntos: F.puntos, quedan: F.quedan, vivos: F.vivos(), cam: { ...cam } }),
      pantalla: (x, y) => ({ x: X(x), y: Y(y) }),
    };
  };

  function estrella(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.closePath();
    c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = Math.max(1, r * .18); c.strokeStyle = '#160f22'; c.stroke();
    c.restore();
  }
  T.estrella = estrella;
})();
