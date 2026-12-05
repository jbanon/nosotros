// Minijuegos de los duelos de la Gran Fiesta de Briska. Cada uno recibe la misma semilla en los dos móviles (mismo reto)
// y expone: empezar(yaPasado), valor() (marca actual, para el directo), parar() → { valor, ms } y destruir().
// Cuando el juego acaba solo (cifras clavadas, secuencia fallada…) llama a ctx.alAcabar().
(() => {
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ahora = () => performance.now();
  const tiembla = el => { el.classList.remove('fd-mal'); void el.offsetWidth; el.classList.add('fd-mal'); };

  // ---------- 🔢 Cifras relámpago ----------
  function cifras(cont, { datos, alAcabar, S, vibra }) {
    const obj = datos.objetivo;
    let fichas = datos.numeros.map((v, i) => ({ v, id: i })), sel = null, op = null, pasos = [], sigId = 6;
    let mejor = Infinity, msMejor = 0, t0 = 0, activo = false, mejorValor = null;
    cont.innerHTML = `<div class="fd-cifras">
      <div class="fd-obj"><small>Objetivo</small><b>${obj}</b></div>
      <div class="fd-fichas" data-fichas></div>
      <div class="fd-ops">${['+', '−', '×', '÷'].map(o => `<button type="button" data-op="${o}">${o}</button>`).join('')}</div>
      <div class="fd-fila"><button type="button" class="fd-sec" data-deshacer>↶ Deshacer</button><span class="fd-mejor" data-mejor></span><button type="button" class="fd-sec" data-planto>Me planto ✋</button></div>
    </div>`;
    const $f = cont.querySelector('[data-fichas]'), $m = cont.querySelector('[data-mejor]');
    const repasa = () => {
      for (const f of fichas) { const d = Math.abs(f.v - obj); if (d < mejor) { mejor = d; mejorValor = f.v; msMejor = ahora() - t0; } }
    };
    function pinta() {
      $f.innerHTML = fichas.map(f => `<button type="button" class="fd-ficha ${sel === f.id ? 'sel' : ''} ${f.v === mejorValor ? 'mejor' : ''}" data-id="${f.id}">${activo ? f.v : '?'}</button>`).join('');
      cont.querySelectorAll('[data-op]').forEach(b => b.classList.toggle('sel', b.dataset.op === op));
      $m.innerHTML = !activo ? '' : mejor === 0 ? '¡Clavado! 🎯' : `Mejor: <b>${mejorValor}</b> (a ${mejor})`;
    }
    cont.addEventListener('click', e => {
      if (!activo) return;
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.planto != null) { alAcabar(); return; }
      if (b.dataset.deshacer != null) { const p = pasos.pop(); if (p) { fichas = p; sel = null; op = null; S.tic(); pinta(); } return; }
      if (b.dataset.op) { if (sel == null) return; op = op === b.dataset.op ? null : b.dataset.op; S.tic(); pinta(); return; }
      const id = +b.dataset.id; if (Number.isNaN(id)) return;
      if (sel == null || op == null) { sel = sel === id ? null : id; op = null; S.tic(); pinta(); return; }
      if (id === sel) { sel = null; op = null; pinta(); return; }
      const a = fichas.find(f => f.id === sel), c = fichas.find(f => f.id === id);
      let r = null;
      if (op === '+') r = a.v + c.v;
      else if (op === '−') r = a.v - c.v;
      else if (op === '×') r = a.v * c.v;
      else if (op === '÷') r = c.v !== 0 && a.v % c.v === 0 ? a.v / c.v : null;
      if (r == null || r <= 0) { tiembla(b); S.mec(); vibra(30); return; }
      pasos.push(fichas.map(f => ({ ...f })));
      fichas = fichas.filter(f => f.id !== sel && f.id !== id);
      const nueva = { v: r, id: sigId++ };
      fichas.push(nueva);
      sel = nueva.id; op = null;
      repasa(); S.pop();
      pinta();
      if (mejor === 0) { S.ding(); vibra([20, 40, 20]); setTimeout(alAcabar, 700); }
    });
    pinta();
    return {
      empezar(ya = 0) { activo = true; t0 = ahora() - ya; repasa(); pinta(); },
      valor: () => (mejor === Infinity ? 999 : mejor),
      parar() { activo = false; return { valor: mejor === Infinity ? 999 : mejor, ms: msMejor }; },
    };
  }

  // ---------- 🎈 Globos relámpago ----------
  function globos(cont, { semilla, ms, S, vibra }) {
    const rnd = mulberry(semilla);
    // Todos los globos de la partida, decididos por la semilla (los mismos para los dos)
    const lista = [];
    for (let t = 400; t < ms - 600;) {
      const r = rnd(), tipo = r < 0.09 ? 'd' : r < 0.31 ? 'n' : 'c';
      const prog = t / ms;
      lista.push({ t, x: 0.1 + rnd() * 0.8, tipo, dur: 3300 - 1300 * prog + rnd() * 400, bamboleo: rnd() * 6.28 });
      t += 330 + rnd() * 330 - 120 * prog;
    }
    cont.innerHTML = `<div class="fd-globos"><canvas></canvas><div class="fd-globos-pts" data-pts>0</div></div>`;
    const cv = cont.querySelector('canvas'), g = cv.getContext('2d'), $p = cont.querySelector('[data-pts]');
    let W = 0, H = 0, t0 = 0, activo = false, raf = 0, pts = 0;
    const vivos = new Set(), efectos = [];
    function medir() { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
    medir();
    const pos = (b, t) => { const k = (t - b.t) / b.dur; return { x: b.x * W + Math.sin(b.bamboleo + k * 6) * 10, y: H + 40 - k * (H + 90), k }; };
    const R = () => Math.max(24, Math.min(36, W / 11));
    function dibuja(t) {
      g.clearRect(0, 0, W, H);
      const r = R();
      for (const b of lista) {
        if (b.t > t || b.roto) continue;
        const p = pos(b, t); if (p.k > 1) continue;
        const col = b.tipo === 'c' ? '#f43f5e' : b.tipo === 'd' ? '#facc15' : '#1f2937';
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.x, p.y + r); g.quadraticCurveTo(p.x - 6, p.y + r + 16, p.x + 2, p.y + r + 30); g.stroke();
        const gr = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r * 1.1);
        gr.addColorStop(0, b.tipo === 'n' ? '#6b7280' : '#fff'); gr.addColorStop(0.25, col); gr.addColorStop(1, b.tipo === 'n' ? '#030712' : col);
        g.fillStyle = gr; g.beginPath(); g.ellipse(p.x, p.y, r * 0.9, r, 0, 0, 7); g.fill();
        g.fillStyle = col; g.beginPath(); g.moveTo(p.x - 5, p.y + r + 6); g.lineTo(p.x + 5, p.y + r + 6); g.lineTo(p.x, p.y + r - 2); g.fill();
        g.font = `${r * 0.85}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(b.tipo === 'c' ? '❤️' : b.tipo === 'd' ? '⭐' : '💀', p.x, p.y + 1);
      }
      for (let i = efectos.length - 1; i >= 0; i--) {
        const e = efectos[i], k = (t - e.t) / 700;
        if (k > 1) { efectos.splice(i, 1); continue; }
        g.globalAlpha = 1 - k; g.fillStyle = e.col; g.font = `900 ${22 + 10 * k}px system-ui`; g.textAlign = 'center';
        g.fillText(e.txt, e.x, e.y - 40 * k); g.globalAlpha = 1;
      }
    }
    function bucle() { const t = ahora() - t0; dibuja(t); raf = requestAnimationFrame(bucle); }
    function toque(e) {
      if (!activo) return;
      e.preventDefault();
      const rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top, t = ahora() - t0 - 60;
      let mejor = null, md = Infinity;
      for (const b of lista) {
        if (b.t > t || b.roto) continue;
        const p = pos(b, t); if (p.k > 1) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < md) { md = d; mejor = { b, p }; }
      }
      if (!mejor || md > R() * 1.35) return;
      const { b, p } = mejor; b.roto = true;
      const v = b.tipo === 'c' ? 1 : b.tipo === 'd' ? 3 : -2;
      pts += v; $p.textContent = pts;
      efectos.push({ t: ahora() - t0, x: p.x, y: p.y, txt: v > 0 ? `+${v}` : `${v}`, col: v > 0 ? '#fde047' : '#f87171' });
      if (v > 0) S.pop(); else { S.mec(); vibra(40); }
    }
    cv.addEventListener('pointerdown', toque, { passive: false });
    const alCambiar = () => medir();
    addEventListener('resize', alCambiar);
    return {
      empezar(ya = 0) { t0 = ahora() - ya; activo = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(bucle); },
      valor: () => pts,
      parar() { activo = false; return { valor: pts, ms: ahora() - t0 }; },
      destruir() { cancelAnimationFrame(raf); removeEventListener('resize', alCambiar); },
    };
  }

  // ---------- 🎄 Secuencia a muerte ----------
  function secuencia(cont, { semilla, alAcabar, S, vibra }) {
    const rnd = mulberry(semilla), sec = Array.from({ length: 60 }, () => Math.floor(rnd() * 4));
    const PADS = [['🎄', '#16a34a'], ['🔔', '#eab308'], ['⭐', '#3b82f6'], ['🎁', '#dc2626']];
    const NOTAS = [392, 523, 659, 784];
    cont.innerHTML = `<div class="fd-sec-juego"><p class="fd-sec-txt" data-txt>Mira bien…</p>
      <div class="fd-pads">${PADS.map(([e, c], i) => `<button type="button" class="fd-pad" data-i="${i}" style="--c:${c}"><span>${e}</span><small>${i + 1}</small></button>`).join('')}</div></div>`;
    const pads = [...cont.querySelectorAll('.fd-pad')], $t = cont.querySelector('[data-txt]');
    let nivel = 0, paso = 0, fase = 'parado', t0 = 0, msNivel = 0, timers = [], acabado = false;
    const luz = (i, d) => { pads[i].classList.add('luz'); S.nota?.(NOTAS[i]); timers.push(setTimeout(() => pads[i].classList.remove('luz'), d)); };
    function mostrar() {
      fase = 'mira'; paso = 0;
      const largo = nivel + 3, d = Math.max(260, 560 - nivel * 28);
      $t.textContent = `Nivel ${nivel + 1}: mira bien…`;
      for (let k = 0; k < largo; k++) timers.push(setTimeout(() => luz(sec[k], d), 500 + k * (d + 160)));
      timers.push(setTimeout(() => { fase = 'turno'; $t.textContent = '¡Tu turno!'; }, 500 + largo * (d + 160)));
    }
    function pulsa(i) {
      if (fase !== 'turno') return;
      if (sec[paso] !== i) {
        fase = 'fin'; pads[i].classList.add('mal'); tiembla(pads[i]); S.mec(); vibra(80);
        $t.textContent = `¡Fallo! Llegaste al nivel ${nivel}`;
        acabado = true; timers.push(setTimeout(alAcabar, 900)); return;
      }
      luz(i, 200); paso++;
      if (paso === nivel + 3) { nivel++; msNivel = ahora() - t0; fase = 'bien'; $t.textContent = '¡Bien! 🎉'; S.ding(); timers.push(setTimeout(mostrar, 700)); }
    }
    cont.addEventListener('pointerdown', e => { const b = e.target.closest('.fd-pad'); if (!b) return; e.preventDefault(); pulsa(+b.dataset.i); });
    const tecla = e => { if (/^[1-4]$/.test(e.key)) { e.preventDefault(); pulsa(+e.key - 1); } };
    document.addEventListener('keydown', tecla);
    return {
      empezar(ya = 0) { t0 = ahora() - ya; mostrar(); },
      valor: () => nivel,
      parar() { fase = 'fin'; timers.forEach(clearTimeout); return { valor: nivel, ms: msNivel }; },
      destruir() { timers.forEach(clearTimeout); document.removeEventListener('keydown', tecla); },
    };
  }

  // ---------- 🤠 ¡Desenfunda! ----------
  function desenfunda(cont, { semilla, alAcabar, S, vibra }) {
    const rnd = mulberry(semilla), esperas = [0, 1, 2].map(() => 1400 + rnd() * 2600);
    const MAX = 1500, CASTIGO = 1000;
    cont.innerHTML = `<div class="fd-oeste" data-zona><p class="fd-oeste-ronda" data-ronda></p><p class="fd-oeste-txt" data-txt>Prepárate…</p><p class="fd-oeste-sub" data-sub></p><div class="fd-oeste-tiempos" data-tiempos></div></div>`;
    const zona = cont.querySelector('[data-zona]'), $t = cont.querySelector('[data-txt]'), $s = cont.querySelector('[data-sub]'), $r = cont.querySelector('[data-ronda]'), $ti = cont.querySelector('[data-tiempos]');
    let ronda = 0, estado = 'parado', tYa = 0, total = 0, tiempos = [], timers = [], t0 = 0;
    function nuevaRonda() {
      if (ronda >= 3) { estado = 'fin'; $t.textContent = '¡Listo!'; $s.textContent = `Total: ${(total / 1000).toFixed(2)} s`; timers.push(setTimeout(alAcabar, 600)); return; }
      estado = 'espera'; zona.className = 'fd-oeste espera';
      $r.textContent = `Ronda ${ronda + 1} de 3`; $t.textContent = 'Espera…'; $s.textContent = 'No toques hasta que se ponga verde';
      timers.push(setTimeout(() => {
        if (estado !== 'espera') return;
        estado = 'ya'; tYa = ahora(); zona.className = 'fd-oeste ya'; $t.textContent = '¡YA!'; $s.textContent = ''; S.platillo?.(); vibra(30);
        timers.push(setTimeout(() => { if (estado === 'ya') apunta(MAX, 'Demasiado lento 🐢'); }, MAX));
      }, esperas[ronda]));
    }
    function apunta(ms, txt) {
      estado = 'entre'; tiempos.push(ms); total += ms; ronda++;
      zona.className = 'fd-oeste entre'; $t.textContent = txt; $s.textContent = `${(ms / 1000).toFixed(3)} s`;
      $ti.innerHTML = tiempos.map(x => `<span>${(x / 1000).toFixed(2)} s</span>`).join('');
      timers.push(setTimeout(nuevaRonda, 1300));
    }
    function toque(e) {
      e?.preventDefault?.();
      if (estado === 'espera') { timers.forEach(clearTimeout); timers = []; S.mec(); vibra(80); apunta(CASTIGO + MAX, '¡Demasiado pronto! 🙈'); }
      else if (estado === 'ya') { const ms = Math.round(ahora() - tYa); S.ding(); apunta(ms, ms < 300 ? '¡Rapidísimo! ⚡' : ms < 450 ? '¡Bien! 🤠' : 'Un poco lento…'); }
    }
    zona.addEventListener('pointerdown', toque, { passive: false });
    const tecla = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toque(); } };
    document.addEventListener('keydown', tecla);
    return {
      empezar() { t0 = ahora(); nuevaRonda(); },
      valor: () => total,
      parar() {
        // las rondas que no ha llegado a jugar cuentan como lentas
        const faltan = 3 - tiempos.length; estado = 'fin'; timers.forEach(clearTimeout);
        return { valor: total + Math.max(0, faltan) * MAX, ms: ahora() - t0 };
      },
      destruir() { timers.forEach(clearTimeout); document.removeEventListener('keydown', tecla); },
    };
  }

  // ---------- 🐾 ¿Dónde está Briska? ----------
  function briska(cont, { semilla, alAcabar, S, vibra }) {
    const rnd = mulberry(semilla);
    const TAMS = [[4, 5], [5, 6], [6, 6], [6, 7], [7, 8]];
    const COSAS = ['🎄', '🎁', '⭐', '🔔', '🦌', '⛄', '🍪', '🧦', '🎅', '🕯️', '❄️', '🍭'];
    const PERROS = ['🐶', '🐕', '🐩', '🦮', '🐺', '🦊'];
    // Las cinco rondas: tablero y dónde está Briska (igual para los dos)
    const rondas = TAMS.map(([c, f], k) => {
      const n = c * f, pos = Math.floor(rnd() * n);
      const celdas = Array.from({ length: n }, () => {
        const perro = k >= 2 && rnd() < 0.18 + 0.06 * k;
        return { e: (perro ? PERROS : COSAS)[Math.floor(rnd() * (perro ? PERROS.length : COSAS.length))], giro: Math.round((rnd() - 0.5) * 40) };
      });
      return { c, f, pos, celdas };
    });
    cont.innerHTML = `<div class="fd-briska"><p class="fd-briska-txt" data-txt></p><div class="fd-rejilla" data-rejilla></div><div class="fd-congelado" data-hielo hidden>🥶 ¡Esa no es Briska!</div></div>`;
    const $r = cont.querySelector('[data-rejilla]'), $t = cont.querySelector('[data-txt]'), $h = cont.querySelector('[data-hielo]');
    let i = 0, encontradas = 0, ms = 0, t0 = 0, activo = false, congelado = false, timers = [];
    function pinta() {
      const r = rondas[i];
      $t.textContent = `Ronda ${i + 1} de 5 · ¡Encuentra a Briska!`;
      $r.style.setProperty('--c', r.c);
      $r.innerHTML = r.celdas.map((x, k) => k === r.pos
        ? `<button type="button" class="fd-celda" data-k="${k}"><img src="/img/briska/briskabird.png" alt="" style="transform:rotate(${x.giro}deg)" /></button>`
        : `<button type="button" class="fd-celda" data-k="${k}"><span style="transform:rotate(${x.giro}deg)">${x.e}</span></button>`).join('');
    }
    $r.addEventListener('pointerdown', e => {
      const b = e.target.closest('.fd-celda'); if (!b || !activo || congelado) return;
      e.preventDefault();
      if (+b.dataset.k === rondas[i].pos) {
        encontradas++; ms = ahora() - t0; b.classList.add('bien'); S.ding(); vibra(20);
        activo = false;
        timers.push(setTimeout(() => { i++; if (i >= rondas.length) { $t.textContent = '¡Las cinco! 🐾'; alAcabar(); } else { activo = true; pinta(); } }, 450));
      } else {
        tiembla(b); S.mec(); vibra(60); congelado = true; $h.hidden = false;
        timers.push(setTimeout(() => { congelado = false; $h.hidden = true; }, 1000));
      }
    });
    $t.textContent = '¿Preparado?';
    return {
      empezar(ya = 0) { t0 = ahora() - ya; activo = true; pinta(); },
      valor: () => encontradas,
      parar() { activo = false; timers.forEach(clearTimeout); return { valor: encontradas, ms }; },
      destruir() { timers.forEach(clearTimeout); },
    };
  }

  window.FiestaDuelos = { cifras, globos, secuencia, desenfunda, briska };
})();
