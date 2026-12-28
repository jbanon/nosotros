// El «mimo» común de los juegos de las paradas: la guía de la primera partida (frases cortas que avanzan cuando haces el
// gesto), la cara de Briska disfrazada según el país (dibujo propio), sus comentarios a media partida, el confeti y el
// marcador que sube solo al final. Cada juego le dice en qué caja pintar.
(function (raiz) {
  // ---------- Briska: cabeza de labrador negro, con el disfraz de cada sitio ----------
  const TRAJES = {
    arabia: '<path d="M22 33Q24 8 50 8t28 25Q64 24 50 24T22 33z" fill="#f4efe2" stroke="#2a1420" stroke-width="2.5"/><path d="M27 26q23-12 46 0M33 17q18-6 34 2" fill="none" stroke="#c2417a" stroke-width="2.5"/><circle cx="50" cy="22" r="4.5" fill="#2c9c92" stroke="#2a1420" stroke-width="2"/>',
    egipto: '<path d="M22 34q28-14 56-6M24 24q24-6 50 2M31 66q20 8 40-3M36 16q16-4 30 3" fill="none" stroke="#eee3c4" stroke-width="7" stroke-linecap="round"/><path d="M76 66q9 8 6 20" fill="none" stroke="#eee3c4" stroke-width="6" stroke-linecap="round"/>',
    rusia: '<path d="M24 30Q24 6 50 6t26 24z" fill="#8a5a3a" stroke="#2a1420" stroke-width="2.5"/><rect x="20" y="25" width="60" height="12" rx="6" fill="#d9c3a0" stroke="#2a1420" stroke-width="2.5"/><path d="M20 34q-8 6-6 24 8 2 10-6z M80 34q8 6 6 24-8 2-10-6z" fill="#8a5a3a" stroke="#2a1420" stroke-width="2.5"/>',
    italia: '<path d="M24 22q2-20 26-20t26 20z" fill="#f4f1ea" stroke="#333" stroke-width="2"/><rect x="22" y="20" width="56" height="8" rx="4" fill="#c8452c"/><path d="M43 4h5v16h-5z" fill="#2f8a4a"/><path d="M52 4h5v16h-5z" fill="#c8452c"/><path d="M27 82q23 16 46 0l3 12q-26 13-52 0z" fill="#2f8a4a" stroke="#14502a" stroke-width="2"/>',
    australia: '<path d="M22 24q4-22 28-22t28 22z" fill="#c99a5a" stroke="#6b4a20" stroke-width="2.5"/><ellipse cx="50" cy="26" rx="46" ry="8" fill="#c99a5a" stroke="#6b4a20" stroke-width="2.5"/><path d="M26 20q24 6 48 0" fill="none" stroke="#6b4a20" stroke-width="3"/><path d="M10 29v9M24 33v9M76 33v9M90 29v9" stroke="#6b4a20" stroke-width="1.5"/><g fill="#8a2f12"><circle cx="10" cy="40" r="3"/><circle cx="24" cy="44" r="3"/><circle cx="76" cy="44" r="3"/><circle cx="90" cy="40" r="3"/></g><path d="M27 82q23 16 46 0l3 12q-26 13-52 0z" fill="#d2601a" stroke="#6a2a10" stroke-width="2"/>',
    eeuu: '<path d="M22 24q6-24 30-23 22 1 26 21z" fill="#c8102e" stroke="#6a0818" stroke-width="2.5"/><path d="M70 22q22 0 28 10-18 3-34-4z" fill="#8a0c20"/><circle cx="50" cy="12" r="5" fill="#fff"/><path d="M27 82q23 16 46 0l-6 18q-17 10-34 0z" fill="#1f4fa0" stroke="#0f2a5a" stroke-width="2"/><circle cx="42" cy="90" r="2" fill="#fff"/><circle cx="58" cy="90" r="2" fill="#fff"/><circle cx="50" cy="95" r="2" fill="#fff"/>',
    etiopia: '<path d="M14 34q2-32 36-32t36 32q-6 2-9 0-4-22-27-22T23 34q-3 2-9 0z" fill="#fff8e8" stroke="#8a7a5a" stroke-width="2"/><path d="M20 24q30-18 60 0" fill="none" stroke="#1f7a4a" stroke-width="3"/><path d="M22 28q28-16 56 0" fill="none" stroke="#d2321e" stroke-width="2.5"/><path d="M26 82q24 18 48 0l5 14q-29 16-58 0z" fill="#fff8e8" stroke="#8a7a5a" stroke-width="2"/><path d="M24 92q26 14 52 0" fill="none" stroke="#1f7a4a" stroke-width="3"/>',
    brasil: '<path d="M22 24q-12-16-2-24 10 6 8 22zM78 24q12-16 2-24-10 6-8 22z" fill="#2fd17f" stroke="#0b6b3a" stroke-width="2"/><circle cx="36" cy="18" r="10" fill="#ff5a3c" stroke="#8a1f10" stroke-width="2"/><circle cx="64" cy="18" r="10" fill="#ffb300" stroke="#8a5a00" stroke-width="2"/><circle cx="50" cy="10" r="10" fill="#7ac943" stroke="#3d6b1f" stroke-width="2"/><path d="M20 29q30-12 60 0l-3 7q-27-9-54 0z" fill="#ffd23f" stroke="#6b5208" stroke-width="2"/><path d="M27 82q23 16 46 0l3 12q-26 13-52 0z" fill="#ef6bd0" stroke="#6b1f5a" stroke-width="2"/>',
    londres: '<path d="M14 30q4-27 36-27t36 27q-9-7-18 0-9-7-18 0-9-7-18 0-9-7-18 0z" fill="#c8102e" stroke="#5a0712" stroke-width="2.5"/><path d="M50 3V0M50 30v8" stroke="#5a0712" stroke-width="3" stroke-linecap="round"/><path d="M27 82q23 16 46 0l3 12q-26 13-52 0z" fill="#e8c53a" stroke="#6b5208" stroke-width="2"/>',
    kenia: '<path d="M29 26q21-20 42 0" fill="none" stroke="#b5271d" stroke-width="7" stroke-linecap="round"/><path d="M33 22l4-12M50 16V2M67 22l-4-12" stroke="#f2a51e" stroke-width="5" stroke-linecap="round"/><path d="M26 80q24 18 48 0" fill="none" stroke="#b5271d" stroke-width="8" stroke-linecap="round"/><path d="M28 84q22 16 44 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="3 5"/><path d="M30 89q20 14 40 0" fill="none" stroke="#1f6fb0" stroke-width="4" stroke-linecap="round"/>',
    sudafrica: '<path d="M28 31q0-27 22-27t22 27z" fill="#b59a62" stroke="#4f3d1c" stroke-width="2.5"/><ellipse cx="50" cy="31" rx="36" ry="7" fill="#cdb37a" stroke="#4f3d1c" stroke-width="2.5"/><path d="M29 24h42v6H29z" fill="#5a4a26"/><path d="M28 82q22 14 44 0" fill="none" stroke="#3a3a3a" stroke-width="4"/><rect x="38" y="84" width="24" height="15" rx="3" fill="#2b2b30" stroke="#111" stroke-width="1.5"/><circle cx="50" cy="92" r="5" fill="#9fd0e8" stroke="#111" stroke-width="1.5"/>',
    madagascar: '<ellipse cx="50" cy="29" rx="37" ry="8" fill="#e8c46a" stroke="#7a5418" stroke-width="2.5"/><path d="M30 29q0-25 20-25t20 25z" fill="#f2d589" stroke="#7a5418" stroke-width="2.5"/><path d="M31 23h38v6H31z" fill="#2f7d4f"/><path d="M29 84q21 13 42 0" fill="none" stroke="#2f7d4f" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="93" r="6" fill="#f29a2e" stroke="#7a3a08" stroke-width="2"/>',
    antartida: '<path d="M24 34q0-30 26-30t26 30z" fill="#2b6cb8" stroke="#123456" stroke-width="2.5"/><rect x="22" y="29" width="56" height="9" rx="4.5" fill="#fff" stroke="#123456" stroke-width="2"/><circle cx="50" cy="6" r="6.5" fill="#fff" stroke="#123456" stroke-width="2"/><path d="M26 82q24 14 48 0l2 9q-26 14-52 0z" fill="#e8642f" stroke="#123456" stroke-width="2"/>',
    peru: '<path d="M25 34q2-28 25-28t25 28z" fill="#c8362f" stroke="#4a140e" stroke-width="2.5"/><path d="M28 24h44" stroke="#ffd23f" stroke-width="4"/><path d="M31 17l5 6 5-6 5 6 5-6 5 6 5-6 5 6" fill="none" stroke="#1e8a8a" stroke-width="2.5"/><path d="M27 32q-6 14-3 30M73 32q6 14 3 30" fill="none" stroke="#c8362f" stroke-width="5"/><circle cx="24" cy="65" r="5" fill="#ffd23f"/><circle cx="76" cy="65" r="5" fill="#ffd23f"/><circle cx="50" cy="6" r="6" fill="#ffd23f"/>',
    mexico: '<ellipse cx="50" cy="28" rx="36" ry="8" fill="#e0ab45" stroke="#6b4510" stroke-width="2.5"/><path d="M36 27q2-25 14-25t14 25z" fill="#e0ab45" stroke="#6b4510" stroke-width="2.5"/><path d="M37 22h26" stroke="#c8362f" stroke-width="5"/><path d="M20 30q30 9 60 0" fill="none" stroke="#19a974" stroke-width="2.5"/>',
    senegal: '<path d="M27 30q2-24 23-24t23 24z" fill="#0f8a5f" stroke="#06402c" stroke-width="2.5"/><path d="M30 22h40" stroke="#f4c430" stroke-width="5"/><path d="M34 14l5 5 5-5 6 5 6-5 5 5 5-5" fill="none" stroke="#c8362f" stroke-width="2.5"/><rect x="25" y="28" width="50" height="7" rx="3.5" fill="#f4c430" stroke="#06402c" stroke-width="2"/>',
    marruecos: '<path d="M32 26q3-22 18-23t18 23z" fill="#b3362a" stroke="#4a140e" stroke-width="2.5"/><ellipse cx="50" cy="26" rx="19" ry="4" fill="#8f2a20"/><path d="M50 5q18 0 25 18" fill="none" stroke="#2b2430" stroke-width="2.5"/><circle cx="76" cy="26" r="4.5" fill="#2b2430"/>',
    grecia: '<g fill="#6f9a3c" stroke="#2a3a14" stroke-width="1.5"><ellipse cx="27" cy="33" rx="9" ry="4.5" transform="rotate(-55 27 33)"/><ellipse cx="34" cy="24" rx="9" ry="4.5" transform="rotate(-35 34 24)"/><ellipse cx="44" cy="19" rx="9" ry="4.5" transform="rotate(-12 44 19)"/><ellipse cx="56" cy="19" rx="9" ry="4.5" transform="rotate(12 56 19)"/><ellipse cx="66" cy="24" rx="9" ry="4.5" transform="rotate(35 66 24)"/><ellipse cx="73" cy="33" rx="9" ry="4.5" transform="rotate(55 73 33)"/></g>',
    laponia: '<path d="M24 32Q26 6 55 6q24 0 30 20-12-8-22-2z" fill="#c4362f" stroke="#2a1420" stroke-width="2.5"/><circle cx="85" cy="29" r="7" fill="#fff" stroke="#2a1420" stroke-width="2"/><rect x="20" y="27" width="60" height="10" rx="5" fill="#fff" stroke="#2a1420" stroke-width="2"/><path d="M26 82q24 14 48 0l2 9q-26 14-52 0z" fill="#2f7d4f" stroke="#2a1420" stroke-width="2"/>',
    noruega: '<path d="M25 31Q25 10 50 10t25 21z" fill="#b9c4cc" stroke="#2a1420" stroke-width="2.5"/><rect x="23" y="27" width="54" height="7" rx="3" fill="#8a6a3a" stroke="#2a1420" stroke-width="2"/><path d="M27 22Q8 20 10 2q4 12 20 11z M73 22q19-2 17-20-4 12-20 11z" fill="#f4e6c4" stroke="#2a1420" stroke-width="2.5"/>',
  };
  const OJOS = {
    feliz: '<path d="M32 46q6-8 12 0M56 46q6-8 12 0" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
    normal: '<g fill="#fff"><circle cx="38" cy="45" r="6.5"/><circle cx="62" cy="45" r="6.5"/></g><g fill="#5a3416"><circle cx="39" cy="46" r="4"/><circle cx="61" cy="46" r="4"/></g><g fill="#fff"><circle cx="40.5" cy="44" r="1.4"/><circle cx="62.5" cy="44" r="1.4"/></g>',
    mareo: '<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M33 41l10 10M43 41l-10 10M57 41l10 10M67 41l-10 10"/></g>',
    dormida: '<path d="M32 46q6 6 12 0M56 46q6 6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  };
  function cara(traje, animo = 'normal') {
    return '<svg class="mm-cara mm-' + animo + '" viewBox="0 0 100 100" aria-hidden="true">'
      + '<path d="M24 34Q4 36 8 62q3 14 18 6z M76 34q20 2 16 28-3 14-18 6z" fill="#17151a" stroke="#000" stroke-width="2"/>'
      + '<path d="M22 46Q22 20 50 20t28 26q0 16-8 24-4 20-20 20t-20-20q-8-8-8-24z" fill="#2b272e" stroke="#000" stroke-width="2"/>'
      + '<ellipse cx="50" cy="70" rx="17" ry="14" fill="#3a353e"/><ellipse cx="50" cy="63" rx="8" ry="5.5" fill="#0b0a0d"/>'
      + (animo === 'feliz' || animo === 'mareo' ? '<path d="M44 75q6 4 12 0-1 12-6 12t-6-12z" fill="#e86a7a" stroke="#000" stroke-width="1.5"/>' : '<path d="M42 76q8 6 16 0" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>')
      + OJOS[animo] + (TRAJES[traje] || '') + '</svg>';
  }
  const uno = lista => lista[Math.floor(Math.random() * lista.length)];

  // ---------- Briska comenta a media partida ----------
  let globoT = 0;
  function globo(caja, traje, texto, ms = 2200, animo = 'normal') {
    let g = caja.querySelector(':scope > .mm-globo');
    if (!g) { g = document.createElement('div'); g.className = 'mm-globo'; g.setAttribute('role', 'status'); caja.appendChild(g); }
    g.innerHTML = cara(traje, animo) + '<p></p>'; g.lastChild.textContent = texto;
    g.hidden = false; g.classList.remove('sale'); void g.offsetWidth; g.classList.add('sale');
    clearTimeout(globoT); globoT = setTimeout(() => g.hidden = true, ms);
  }
  const callaGlobo = caja => { clearTimeout(globoT); const g = caja.querySelector(':scope > .mm-globo'); if (g) g.hidden = true; };

  // ---------- la primera partida, guiada ----------
  /** `pasos`: [[id, texto]]. `paso(id)` avanza si ese es el que toca. Solo la primera vez (se apunta en el móvil). */
  function guia(caja, clave, pasos, traje) {
    let i = 0, el = null, ocupada = false;
    try { if (localStorage.getItem(clave)) i = pasos.length; } catch { }
    function pinta() {
      if (i >= pasos.length) return quita();
      if (!el) { el = document.createElement('div'); el.className = 'mm-guia'; el.setAttribute('role', 'status'); caja.appendChild(el); }
      if (pasos[i][2]) { const id = pasos[i][0]; setTimeout(() => api.paso(id), pasos[i][2]); }
      el.innerHTML = cara(traje, 'feliz') + '<p></p>'; el.children[1].textContent = pasos[i][1];
      el.classList.remove('sale'); void el.offsetWidth; el.classList.add('sale');
    }
    function quita() { el?.remove(); el = null; }
    function fin() { try { localStorage.setItem(clave, '1'); } catch { } }
    const api = {
      empieza() { ocupada = false; if (i < pasos.length) pinta(); },
      get actual() { return pasos[i]?.[0] ?? null; },
      get activa() { return i < pasos.length; },
      paso(id) {
        if (ocupada || pasos[i]?.[0] !== id) return false;
        ocupada = true; el?.classList.add('bien');
        setTimeout(() => { ocupada = false; if (++i >= pasos.length) { fin(); quita(); } else { el?.classList.remove('bien'); pinta(); } }, 650);
        return true;
      },
      quita,
    };
    return api;
  }

  // ---------- fiesta ----------
  function confeti(caja, n = 36, colores = ['#ffd65c', '#ff7a59', '#5fd6b0', '#7fb4ff', '#f27ac0']) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const capa = document.createElement('div'); capa.className = 'mm-confeti'; capa.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${colores[i % colores.length]};animation-delay:${Math.random() * .5}s;animation-duration:${1.4 + Math.random()}s;--x:${(Math.random() - .5) * 90}px;--g:${(Math.random() - .5) * 900}deg`; capa.appendChild(s); }
    caja.appendChild(capa); setTimeout(() => capa.remove(), 3000);
  }
  /** La cifra grande sube sola. */
  function cuenta(el, hasta, ms = 700) {
    if (!el) return;
    const t0 = performance.now();
    const va = t => { const q = Math.min(1, (t - t0) / ms); el.textContent = Math.round(hasta * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(va); };
    requestAnimationFrame(va);
  }
  /** La escena del cartel final: Briska y lo que dice. */
  const escena = (traje, animo, frase) => `<div class="mm-fin">${cara(traje, animo)}<p>${frase}</p></div>`;

  raiz.Mimo = { cara, uno, globo, callaGlobo, guia, confeti, cuenta, escena };
})(window);
