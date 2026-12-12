// Tirachinas · física (sin DOM: la usan el juego y las herramientas de tools/tirachinas).
// Necesita Planck.js (window.planck). Unidades: metros, eje Y hacia arriba, suelo en y = 0, gravedad 10 m/s².
//
//   Tirachinas.Fisica.expandir(nivel)        → { piezas, rivales } con centro (cx, cy), w, h, ang (prefabricados ya hechos)
//   Tirachinas.Fisica.crear(nivel, avisos, cambia)
//                                            → partida: { mundo, piezas, bola, puntos, quedan, paso(h), lanzar(ang, k, tipo),
//                                               lanzarDesde(x, y, tipo), poder(nombre), vivos(), quieto(), desde(ang, k) }
//       cambia: { quien: otro } cambia rivales (el tirador no puede ser a la vez rival)
//       avisos: { romper(p), herir(p, d), golpe(n), explota(x, y, r) } (opcionales; el motor los usa para partículas y sonido)
//   Tirachinas.Fisica.simular(nivel, tiros)  → tiros = [[ángulo°, fuerza 0-1], …] → { puntos, gana, vivos, tiros, porTiro }
//   Tirachinas.Fisica.validar(nivel)         → { errores: [...], avisos: [...] } (solapes, cosas flotando, que aguante sola)
//
// Formato del nivel (JSON, pensado para escribirlo a mano a partir de un boceto; ver tools/tirachinas/LEEME.md):
//   { id, nombre, ancho: [x0, x1], lanzador: { x, y, tiron, vmax }, monton: { x, paso }, proyectiles: [tipo…],
//     estrellas: [pts2, pts3], textos: {…}, jefes: [quien…] (más grandes y duros),
//     suelo: [[x, y, w, h, wArriba?, estilo?], …]  ← plataformas fijas apoyadas por su base; con wArriba, montículo en
//            trapecio (wArriba null = caja); estilo "roca" = saliente o pilar de roca (solo cambia el dibujo)
//     lanzador.base: altura de la tarima donde está el tirador (la tarima, como suelo),
//     piezas: [[material, x, y, w, h, ang?, forma?], …]   ← (x, y) = centro de la base; ang en grados
//            forma: "tri" (triángulo con la punta arriba), "rampa" (sube hacia la derecha), "rampaI" (hacia la izquierda),
//            "hueco" (cuadro hueco, paredes de un 20 % del lado menor)
//     rivales: [[quien, x, y, "jefe" | "peque"?], …]  ← (x, y) = punto donde se apoya
//     globos: [[x, y, cuerda?, color?], …]       ← (x, y) = punto de la pieza o rival que sujeta (su parte de arriba);
//            el globo queda cuerda metros más arriba y la mantiene en el aire; al pincharlo, cae lo que sostiene
//     prefabs: [{ tipo: "torre" | "tejado" | "puente" | "caja" | "pila", … }] }
(() => {
  'use strict';
  const T = window.Tirachinas = window.Tirachinas || {};

  // um = cambio de velocidad (m/s) que aguanta sin hacerse daño; hp = daño total (en m/s por encima de um) hasta romperse.
  const MATERIALES = {
    madera: { dens: .6, fric: .7, rest: .05, hp: 9, um: 3, pts: 500 },
    cristal: { dens: .8, fric: .3, rest: .05, hp: 4, um: 2.5, pts: 300 },
    carton: { dens: .3, fric: .8, rest: .1, hp: 7, um: 4, pts: 200 },
    ladrillo: { dens: 2.2, fric: .9, rest: .02, hp: 10, um: 2.5, pts: 800 },
    piedra: { dens: 2.4, fric: .9, rest: .02, hp: 12, um: 3, pts: 600 },
    // Caja de petardos: frágil; al romperse explota (confeti) y empuja y hiere lo que tiene a menos de r metros.
    petardos: { dens: .5, fric: .7, rest: .1, hp: 3, um: 2.5, pts: 1500, explota: { r: 3.0, dv: 8 } },
    rival: { dens: .9, fric: .6, rest: .25, hp: 5, um: 2.5, pts: 5000, malo: true, r: .46 },
    jefe: { dens: 1.1, fric: .6, rest: .2, hp: 10, um: 2.5, pts: 10000, malo: true, r: .62 },
    peque: { dens: .9, fric: .6, rest: .25, hp: 3, um: 2.5, pts: 5000, malo: true, r: .32 },
    // Globo: se pincha con casi nada; tira hacia arriba de lo que tiene atado (ver globos() en crear).
    globo: { dens: .55, fric: .3, rest: .5, hp: .4, um: 1.2, pts: 500, globo: true, r: .42 },
    // Objetos de propina: no hace falta romperlos para ganar, pero dan puntos.
    zapatilla: { dens: .5, fric: .8, rest: .2, hp: 2.5, um: 2.5, pts: 3000, propina: true },
  };
  const PROYECTIL = { r: .32, dens: 4, fric: .5, rest: .3 };
  const PROPINA = 10000;
  const G = 10, PASO = 1 / 60;

  // ---------- Prefabricados ----------
  // Todos con (x, y) = centro de la base. Materiales por defecto: madera.
  const PREFABS = {
    // Torre de N pisos: dos pilares por piso (o tres con centro: true) y una viga encima. rivales: [quién por piso o null].
    torre(o, out) {
      const pisos = o.pisos || 2, an = o.ancho || 3, al = o.alto || 2, g = o.grosor || .26, gv = o.viga_grosor || .26;
      let y = o.y || 0;
      for (let i = 0; i < pisos; i++) {
        const pm = Array.isArray(o.pilar) ? o.pilar[i % o.pilar.length] : (o.pilar || 'madera');
        const vm = Array.isArray(o.viga) ? o.viga[i % o.viga.length] : (o.viga || 'madera');
        const a = Array.isArray(al) ? al[i] : al, w = an * Math.pow(o.estrecha || 1, i);
        pieza(out, pm, o.x - w / 2 + g / 2, y, g, a);
        pieza(out, pm, o.x + w / 2 - g / 2, y, g, a);
        if (o.centro) pieza(out, pm, o.x, y, g, a);
        const q = o.rivales?.[i];
        if (q) rival(out, q, o.centro ? o.x - w / 4 : o.x, y);
        y += a;
        pieza(out, vm, o.x, y, w + (o.vuelo ?? .2), gv);
        y += gv;
      }
      if (o.tejado) PREFABS.tejado({ x: o.x, y, ancho: an * Math.pow(o.estrecha || 1, pisos - 1), alto: o.tejado === true ? an * .45 : o.tejado, material: o.tejado_material, rival: o.arriba }, out);
      else if (o.arriba) rival(out, o.arriba, o.x, y);
    },
    // Tejado en A: dos tablas inclinadas que se apoyan una en otra.
    tejado(o, out) {
      const an = o.ancho || 3, al = o.alto || 1.4, g = o.grosor || .22, m = o.material || 'madera';
      // Cada tabla va de su esquina de abajo (apoyada) a la cumbre, donde casi se toca con la otra.
      const y0 = o.y || 0;
      [-1, 1].forEach(s => {
        const b = { x: o.x + s * (an / 2 - g * .6), y: y0 + g * .62 }, a = { x: o.x + s * g * .62, y: y0 + al };
        const ang = Math.atan2(a.y - b.y, a.x - b.x);
        out.piezas.push({ m, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, w: Math.hypot(a.x - b.x, a.y - b.y), h: g, ang });
      });
      if (o.rival) rival(out, o.rival, o.x, o.y || 0);
    },
    // Puente: dos pilares y una viga larga (luz = distancia entre pilares).
    puente(o, out) { PREFABS.torre({ ...o, pisos: 1, ancho: (o.luz || 4) + (o.grosor || .26), alto: o.alto || 2, rivales: [o.debajo], arriba: o.encima }, out); },
    // Caja: un rival dentro de una caseta (pilares, viga) con tejado opcional.
    caja(o, out) { PREFABS.torre({ ...o, pisos: 1, ancho: o.ancho || 1.6, alto: o.alto || 1.4, rivales: [o.rival] }, out); },
    // Pila de bloques iguales.
    pila(o, out) { let y = o.y || 0; for (let i = 0; i < (o.n || 3); i++) { pieza(out, o.material || 'carton', o.x, y, o.w || .8, o.h || .8); y += o.h || .8; } if (o.arriba) rival(out, o.arriba, o.x, y); },
  };
  function pieza(out, m, x, y, w, h, angG = 0, forma = null) {
    const a = angG * Math.PI / 180;
    // (x, y) es el centro de la base: el centro de la pieza queda h/2 «hacia arriba» de la pieza girada.
    out.piezas.push({ m, cx: x - Math.sin(a) * h / 2, cy: y + Math.cos(a) * h / 2, w, h, ang: a, forma });
  }
  // Polígonos convexos de una pieza en coordenadas locales (centro de la caja que la envuelve): uno, o cuatro si es hueca.
  function formas(w, h, forma) {
    const a = w / 2, b = h / 2;
    if (forma === 'tri') return [[[-a, -b], [a, -b], [0, b]]];
    if (forma === 'rampa') return [[[-a, -b], [a, -b], [a, b]]];
    if (forma === 'rampaI') return [[[-a, -b], [a, -b], [-a, b]]];
    const caja = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (forma === 'hueco') { const g = Math.min(w, h) * .2; return [caja(-a, -b, a, -b + g), caja(-a, b - g, a, b), caja(-a, -b + g, -a + g, b - g), caja(a - g, -b + g, a, b - g)]; }
    return [caja(-a, -b, a, b)];
  }
  function rival(out, q, x, y) {
    let [quien, tipo] = Array.isArray(q) ? q : [q, false];
    if (out.cambia?.[quien]) quien = out.cambia[quien];
    const t = tipo === 'peque' ? 'peque' : tipo || out.jefes.has(quien) ? 'jefe' : 'rival';
    const r = MATERIALES[t].r;
    out.rivales.push({ quien, t, cx: x, cy: y + r, r });
  }
  function expandir(nivel, cambia = {}) {
    const out = { piezas: [], rivales: [], jefes: new Set(nivel.jefes || []), cambia };
    for (const p of nivel.prefabs || []) { const f = PREFABS[p.tipo]; if (!f) throw new Error('Prefabricado desconocido: ' + p.tipo); f(p, out); }
    for (const p of nivel.piezas || []) Array.isArray(p) ? pieza(out, ...p) : pieza(out, p.m, p.x, p.y, p.w, p.h, p.ang || 0, p.forma);
    for (const r of nivel.rivales || []) Array.isArray(r) ? rival(out, [r[0], r[3]], r[1], r[2]) : rival(out, [r.quien, r.peque ? 'peque' : r.jefe], r.x, r.y);
    return out;
  }

  // ---------- Partida ----------
  // Poderes de los tiradores: se usan una vez por tiro, con el balón en el aire.
  const PODERES = {
    // Elsa corre: el balón acelera en la dirección que lleva.
    aceleron(b) { const v = b.body.getLinearVelocity(); b.body.setLinearVelocity(window.planck.Vec2(v.x * 1.7, v.y * 1.7)); },
    // Aroa: el balón se hace de plomo y cae en picado.
    plomo(b) {
      const v = b.body.getLinearVelocity(), f = b.body.getFixtureList();
      f.setDensity(f.getDensity() * 3); b.body.resetMassData();
      b.body.setLinearVelocity(window.planck.Vec2(v.x * .25, Math.min(v.y, 0) - 16));
    },
  };
  // Naia: el balón se vuelve saltarín (rebota mucho y no se frena).
  PODERES.rebote = b => {
    const f = b.body.getFixtureList(); f.setRestitution(.92); f.setFriction(.05); b.body.setAngularDamping(0);
    const v = b.body.getLinearVelocity(); b.body.setLinearVelocity(window.planck.Vec2(v.x * 1.15, v.y));
  };
  // Marcos: el balón se parte en tres, abiertos en abanico.
  PODERES.triple = (b, F) => {
    const P = window.planck, q = b.body.getPosition(), v = b.body.getLinearVelocity(), a = Math.atan2(v.y, v.x), m = Math.hypot(v.x, v.y);
    for (const d of [-.2, .2]) {
      const e = F.mundo.createBody({ type: 'dynamic', position: P.Vec2(q.x, q.y), bullet: true });
      e.createFixture(P.Circle(b.r * .85), { density: 4, friction: .5, restitution: .3 });
      e.setLinearVelocity(P.Vec2(Math.cos(a + d) * m, Math.sin(a + d) * m));
      const x = { t: 'bola', tipo: b.tipo, r: b.r * .85, body: e, lenta: 0, vida: b.vida, extra: true };
      e.setUserData(x); F.extras.push(x);
    }
  };
  // Miranda: el balón se hace gigante (el doble de grande y bastante más pesado).
  PODERES.gigante = b => {
    const P = window.planck, f = b.body.getFixtureList(), d = f.getDensity(), v = b.body.getLinearVelocity();
    b.body.destroyFixture(f); b.r *= 2;
    b.body.createFixture(P.Circle(b.r), { density: d * .5, friction: .5, restitution: .2 });
    b.body.setLinearVelocity(v);
  };
  function crear(nivel, avisos = {}, cambia = {}) {
    const P = window.planck, L = { tiron: 1.75, vmax: 23, ...nivel.lanzador };
    const mundo = new P.World({ gravity: P.Vec2(0, -G) });
    const suelo = mundo.createBody();
    suelo.createFixture(P.Edge(P.Vec2(-60, 0), P.Vec2(200, 0)), { friction: .9 });
    for (const [x, y, w, h, wa] of nivel.suelo || [])
      suelo.createFixture(wa == null ? P.Box(w / 2, h / 2, P.Vec2(x, y + h / 2), 0)
        : P.Polygon([P.Vec2(x - w / 2, y), P.Vec2(x + w / 2, y), P.Vec2(x + wa / 2, y + h), P.Vec2(x - wa / 2, y + h)]), { friction: .9 });
    const ex = expandir(nivel, cambia), piezas = [];
    for (const d of ex.piezas) {
      const m = MATERIALES[d.m]; if (!m) throw new Error('Material desconocido: ' + d.m);
      const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(d.cx, d.cy + .002), angle: d.ang });
      for (const f of formas(d.w, d.h, d.forma))
        b.createFixture(P.Polygon(f.map(([x, y]) => P.Vec2(x, y))), { density: m.dens, friction: m.fric, restitution: m.rest });
      const p = { t: d.m, forma: d.forma, w: d.w, h: d.h, m, body: b, hp: m.hp, golpe: 0, vivo: true, x0: d.cx, y0: d.cy };
      b.setUserData(p); piezas.push(p);
    }
    for (const d of ex.rivales) {
      const m = MATERIALES[d.t];
      const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(d.cx, d.cy + .002) });
      b.createFixture(P.Circle(d.r), { density: m.dens, friction: m.fric, restitution: m.rest });
      b.setAngularDamping(1.8);
      const p = { t: d.t, quien: d.quien, r: d.r, w: d.r * 2, h: d.r * 2, m, body: b, hp: m.hp, golpe: 0, vivo: true, x0: d.cx, y0: d.cy, fase: Math.random() * 6 };
      b.setUserData(p); piezas.push(p);
    }
    // Globos: cada uno, atado con una cuerda (RopeJoint) a lo que hay en su punto, y empujado hacia arriba para mantener
    // su altura (proporcional + derivada + integral, con un tope): aguanta lo que sujeta y un poco de lo que le caiga encima.
    const globos = [];
    for (const [gx, gy, cuerda = 1.4, color] of nivel.globos || []) {
      let de = null;
      mundo.queryAABB(P.AABB(P.Vec2(gx - .02, gy - .08), P.Vec2(gx + .02, gy - .04)), f => {
        if (f.getBody().isDynamic() && f.testPoint(P.Vec2(gx, gy - .06))) { de = f.getBody().getUserData(); return false; }
        return true;
      });
      if (!de) throw new Error(`El globo de (${gx}, ${gy}) no sujeta nada`);
      const m = MATERIALES.globo, y0 = gy + cuerda + m.r;
      const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(gx, y0), fixedRotation: true, linearDamping: .6 });
      b.createFixture(P.Circle(m.r), { density: m.dens, friction: m.fric, restitution: m.rest });
      const junta = mundo.createJoint(P.RopeJoint({ maxLength: cuerda, localAnchorA: P.Vec2(0, -m.r), localAnchorB: de.body.getLocalPoint(P.Vec2(gx, gy)) }, b, de.body));
      const M = b.getMass() + de.body.getMass();
      const p = { t: 'globo', w: m.r * 2, h: m.r * 2, r: m.r, m, body: b, hp: m.hp, golpe: 0, vivo: true, x0: gx, y0, fase: Math.random() * 6,
        color, de, junta, y: y0, ff: M * G, kp: 25 * M, kd: Math.min(8 * M, 90 * b.getMass()), ki: 10 * M, I: 0, tope: M * G + 12 };
      b.setUserData(p); piezas.push(p); globos.push(p);
    }
    function subirGlobos(h) {
      for (const g of globos) if (g.vivo) {
        const b = g.body, y = b.getPosition().y;
        if (!g.de.vivo) {  // lo que sujetaba ya no está: se va volando y explota más arriba
          b.applyForceToCenter(P.Vec2(0, b.getMass() * G * 1.8), true);
          if (y > g.y + 5) { g.hp = 0; romper(g); }
          continue;
        }
        const e = g.y - y;
        g.I = Math.max(-g.tope, Math.min(g.tope, g.I + g.ki * e * h));
        const f = Math.max(0, Math.min(g.tope, g.ff + g.kp * e - g.kd * b.getLinearVelocity().y + g.I));
        b.applyForceToCenter(P.Vec2(0, f), true);
      }
    }
    const [x0, x1] = nivel.ancho || [-3, 52];
    const F = {
      nivel, mundo, piezas, globos, bola: null, extras: [], puntos: 0, quedan: (nivel.proyectiles || [1, 1, 1]).length, t: 0, gracia: 99, lanzador: L,
      vivos: () => piezas.filter(p => p.vivo && p.m.malo).length,
      quieto() {
        for (let b = mundo.getBodyList(); b; b = b.getNext()) {
          if (!b.isDynamic() || !b.isAwake()) continue;
          if (b.getLinearVelocity().length() > .12 || Math.abs(b.getAngularVelocity()) > .25) return false;
        }
        return true;
      },
      // Dónde queda el proyectil (la bolsa) para un tiro de ángulo ang (grados) y fuerza k.
      desde(ang, k) { const a = ang * Math.PI / 180, l = Math.max(.25, k * L.tiron); return { x: L.x - Math.cos(a) * l, y: L.y - Math.sin(a) * l }; },
      // Lanza desde la bolsa en (bx, by) hacia el punto de reposo de la goma. Devuelve false si apenas se ha estirado.
      lanzarDesde(bx, by, tipo) {
        const dx = L.x - bx, dy = L.y - by, len = Math.hypot(dx, dy);
        if (len < .2 || F.quedan <= 0) return false;
        const k = Math.min(1, len / L.tiron), v = L.vmax * k, pr = { ...PROYECTIL, ...nivel.proyectil };
        const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(bx, by), bullet: true });
        b.createFixture(P.Circle(pr.r), { density: pr.dens, friction: pr.fric, restitution: pr.rest });
        b.setAngularDamping(.8);
        b.setLinearVelocity(P.Vec2(dx / len * v, dy / len * v));
        b.setAngularVelocity(-v * .5);
        F.bola = { t: 'bola', tipo, r: pr.r, body: b, lenta: 0, vida: 0 };
        b.setUserData(F.bola);
        F.quedan--;
        return true;
      },
      poder(nombre) {
        const b = F.bola;
        if (!b || b.poder || !PODERES[nombre] || b.vida > 6) return false;
        b.poder = nombre; PODERES[nombre](b, F); return true;
      },
      lanzar(ang, k, tipo) { const d = F.desde(ang, k); return F.lanzarDesde(d.x, d.y, tipo); },
      paso(h = PASO) {
        F.t += h;
        if (F.gracia > 0) F.gracia -= h;
        subirGlobos(h);
        mundo.step(h, 10, 8);
        for (const p of rotos.splice(0)) romper(p);
        for (const p of piezas) if (p.vivo) { const q = p.body.getPosition(); if (q.x > x1 + 8 || q.x < x0 - 6 || q.y < -3 || q.y > 80) { p.hp = 0; romper(p); } }
        for (const e of F.extras.slice()) {
          const q = e.body.getPosition();
          e.vida += h; e.lenta = e.body.getLinearVelocity().length() < .4 ? e.lenta + h : 0;
          if (q.x > x1 + 6 || q.x < x0 - 4 || e.lenta > 1.0 || e.vida > 9) { mundo.destroyBody(e.body); F.extras.splice(F.extras.indexOf(e), 1); }
        }
        const b = F.bola;
        if (b) {
          const q = b.body.getPosition();
          b.vida += h;
          b.lenta = b.body.getLinearVelocity().length() < .4 ? b.lenta + h : 0;
          if (q.x > x1 + 6 || q.x < x0 - 4 || b.lenta > 1.0 || b.vida > 9) { avisos.fuera?.(b); mundo.destroyBody(b.body); F.bola = null; }
        }
      },
    };
    const rotos = [];
    function herir(p, dv) {
      if (!p || p.t === 'bola' || !p.vivo) return;
      const d = dv - p.m.um;
      if (d <= 0) return;
      p.hp -= d;
      if (d > .6) p.golpe = .22;
      avisos.herir?.(p, d);
      if (p.hp <= 0 && !rotos.includes(p)) rotos.push(p);
    }
    function romper(p) {
      if (!p.vivo) return;
      p.vivo = false;
      p.fin = { x: p.body.getPosition().x, y: p.body.getPosition().y, ang: p.body.getAngle() };
      mundo.destroyBody(p.body);
      F.puntos += p.m.pts;
      avisos.romper?.(p);
      if (p.m.explota) explotar(p.fin.x, p.fin.y, p.m.explota);
    }
    // Onda: cambio de velocidad hacia fuera que baja con la distancia, y el mismo daño que un choque de ese tamaño.
    function explotar(x, y, { r, dv }) {
      avisos.explota?.(x, y, r);
      for (let b = mundo.getBodyList(); b; b = b.getNext()) {
        if (!b.isDynamic()) continue;
        const q = b.getPosition(), dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy);
        if (d > r || d < 1e-3) continue;
        const f = 1 - d / r, v = b.getLinearVelocity(), k = dv * f / d;
        b.setLinearVelocity(P.Vec2(v.x + dx * k, v.y + dy * k + dv * f * .25));
        b.setAngularVelocity(b.getAngularVelocity() + (Math.random() - .5) * dv * f);
        b.setAwake(true);
        herir(b.getUserData(), dv * f * 1.1);
      }
    }
    // El daño es el cambio de velocidad del choque (impulso / masa): una caída de 2 m duele como un balonazo flojo,
    // y lo pesado aguanta más que lo ligero con el mismo golpe.
    mundo.on('post-solve', (c, imp) => {
      if (F.gracia > 0) return;
      let n = 0; for (const v of imp.normalImpulses) n += v || 0;
      if (n < .3) return;
      const ba = c.getFixtureA().getBody(), bb = c.getFixtureB().getBody();
      herir(ba.getUserData(), n / Math.max(.05, ba.getMass() || 1e9));
      herir(bb.getUserData(), n / Math.max(.05, bb.getMass() || 1e9));
      avisos.golpe?.(n);
    });
    // Se asienta sin daño antes de empezar.
    for (let i = 0; i < 120; i++) { subirGlobos(PASO); mundo.step(PASO, 10, 8); }
    F.gracia = .5;
    return F;
  }

  // Juega una lista de tiros sin dibujar y espera a que todo se pare entre tiro y tiro.
  function simular(nivel, tiros) {
    const F = crear(nivel), porTiro = [];
    let n = 0;
    for (const [ang, k] of tiros) {
      if (F.quedan <= 0 || F.vivos() === 0) break;
      F.lanzar(ang, k); n++;
      let t = 0, q = 0;
      while (t < 14) { F.paso(); t += PASO; if (!F.bola) { q = F.quieto() ? q + PASO : 0; if (q > .7 || t > 12) break; } }
      if (F.bola) { F.mundo.destroyBody(F.bola.body); F.bola = null; }
      porTiro.push({ puntos: F.puntos, vivos: F.vivos() });
    }
    const gana = F.vivos() === 0;
    return { puntos: F.puntos + (gana ? F.quedan * PROPINA : 0), gana, tiros: n, vivos: F.piezas.filter(p => p.vivo && p.m.malo).map(p => p.quien), porTiro };
  }

  // Comprueba el nivel: piezas que se solapan, cosas en el aire y que aguante en pie sola 6 s.
  function validar(nivel) {
    const errores = [], avisos = [];
    let ex;
    try { ex = expandir(nivel); } catch (e) { return { errores: [e.message], avisos }; }
    const cajas = [...ex.piezas.map((p, i) => ({ ...p, id: `${p.m} #${i}` })), ...ex.rivales.map(r => ({ m: 'rival', cx: r.cx, cy: r.cy, w: r.r * 2, h: r.r * 2, ang: 0, id: r.quien, circ: true })),
      ...(nivel.globos || []).map(([x, y, c = 1.4], i) => { const r = MATERIALES.globo.r; return { m: 'globo', cx: x, cy: y + c + r, w: r * 2, h: r * 2, ang: 0, id: `globo #${i}`, circ: true, globo: true }; })];
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
      const s = solape(cajas[i], cajas[j]);
      if (s > .02) errores.push(`Se solapan ${cajas[i].id} y ${cajas[j].id} (${s.toFixed(2)} m)`);
    }
    const colgada = c => (nivel.globos || []).some(([x, y]) => Math.abs(y - (c.cy + c.h / 2)) < .05 && Math.abs(x - c.cx) < c.w / 2);
    for (const c of cajas) if (c.ang === 0 && !c.circ && !c.globo && !colgada(c)) {
      const base = c.cy - c.h / 2;
      if (base > .01 && !cajas.some(o => o !== c && Math.abs((o.cy + (o.circ ? o.h / 2 : esquinaY(o))) - base) < .03 && Math.abs(o.cx - c.cx) < (o.w + c.w) / 2) && !(nivel.suelo || []).some(([x, y, w, h, wa]) => Math.abs(y + h - base) < .03 && Math.abs(x - c.cx) < ((wa ?? w) + c.w) / 2))
        avisos.push(`${c.id} parece flotar (base en y = ${base.toFixed(2)})`);
    }
    let F;
    try { F = crear(nivel); } catch (e) { errores.push(e.message); return { errores, avisos }; }
    F.gracia = 0;
    for (let t = 0; t < 6; t += PASO) F.paso();
    const caidos = F.piezas.filter(p => !p.vivo).map(p => p.quien || p.t);
    if (caidos.length) errores.push(`Se rompe o cae sola: ${caidos.join(', ')}`);
    for (const p of F.piezas) if (p.vivo) {
      const q = p.body.getPosition(), d = Math.hypot(q.x - p.x0, q.y - p.y0);
      if (d > .15) avisos.push(`${p.quien || p.t} en (${p.x0.toFixed(2)}, ${p.y0.toFixed(2)}) se mueve ${d.toFixed(2)} m al asentarse`);
    }
    if (!F.quieto()) avisos.push('A los 6 s todavía se mueve algo');
    return { errores, avisos, piezas: ex.piezas.length, rivales: ex.rivales.length };
  }
  const esquinaY = o => Math.abs(Math.sin(o.ang)) * o.w / 2 + Math.abs(Math.cos(o.ang)) * o.h / 2;
  // Solape (eje separador) entre dos piezas (sus polígonos convexos girados; los rivales, como cuadrados);
  // devuelve la mayor penetración entre sus partes.
  function solape(a, b) {
    const pol = o => formas(o.w, o.h, o.forma).map(f => f.map(([x, y]) => [o.cx + x * Math.cos(o.ang) - y * Math.sin(o.ang), o.cy + x * Math.sin(o.ang) + y * Math.cos(o.ang)]));
    let max = 0;
    for (const pa of pol(a)) for (const pb of pol(b)) {
      let min = Infinity;
      for (const q of [pa, pb]) for (let i = 0; i < q.length; i++) {
        const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % q.length], l = Math.hypot(x1 - x0, y1 - y0), ux = -(y1 - y0) / l, uy = (x1 - x0) / l;
        const pr = v => { const d = v.map(([x, y]) => x * ux + y * uy); return [Math.min(...d), Math.max(...d)]; };
        const [a0, a1] = pr(pa), [b0, b1] = pr(pb), s = Math.min(a1, b1) - Math.max(a0, b0);
        if (s <= 0) { min = 0; break; }
        min = Math.min(min, s);
      }
      max = Math.max(max, min);
    }
    return max;
  }

  T.Fisica = { MATERIALES, PROYECTIL, PROPINA, PASO, PREFABS, PODERES, expandir, formas, crear, simular, validar };
})();
