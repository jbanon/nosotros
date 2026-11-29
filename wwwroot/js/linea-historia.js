// Historia con guasa: 6 momentos históricos que se colocan uno a uno en la línea del tiempo; acertar una pregunta de curiosidad da un punto extra.
// El año no se ve hasta colocarlo.
// Presenta BriskaBird historiadora. Una partida por semana (el servidor la apunta al empezar). Primo de linea-arte.js.
(() => {
  const D = JSON.parse(document.getElementById('la-datos').textContent);
  const $ = id => document.getElementById(id);
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value;
  const post = (h, body) => fetch(`${location.pathname}?handler=${h}`, { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token }, body: JSON.stringify(body || {}) }).then(r => r.json()).catch(() => ({ ok: true }));
  const img = id => `/Juegos/Historia?handler=Imagen&id=${encodeURIComponent(id)}`;
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Lo que dice BriskaBird ----------
  const DICE = {
    hola: [
      '¡Bienvenida a mi máquina del tiempo! Soy BriskaBird, historiadora titulada por la Universidad del Parque. Especialidad: huesos antiguos.',
      'Buenas. He estado en todas las épocas: en todas había algo rico que oler.',
      'Hoy viajamos por la historia. Agárrate las orejas, que el tiempo despeina.',
    ],
    reglas: 'Te enseño seis momentos de la historia, uno a uno. Primero te hago una pregunta de curiosidad (punto extra) y luego lo pones en su sitio en la línea del tiempo, sin chivarte el año. ¿Vamos?',
    anio: ['Pregunta de historiadora. Yo lo sé porque estaba allí. Bueno, mi tatarabuela.', 'A ver esa cultura general…', 'Esta me la sé. La respuesta, digo; el año, me lo guardo.', 'Piensa, piensa. Yo, mientras, me rasco la oreja.'],
    anioBien: ['¡Exacto! Sabes más historia que mi abuela, que enterraba huesos de la Edad Media.', '¡Correcto! Me dan ganas de mover la cola… la de pájaro.', '¡Bravo! Eso es tener memoria de elefante. Bueno, de perro-pájaro.', '¡Eso es! Te pondría un diez, pero me lo he comido.'],
    anioMal: ['Nooo. No pasa nada: Colón también se equivocó, y mucho más.', 'Casi… bueno, no. A mí también se me mezcla todo cuando tengo hambre.', 'Pues no. Pero lo has dicho con mucha seguridad, y eso cuenta.'],
    primera: 'Este lo pongo yo, gratis: fue en {anio}. Soy muy generosa con el tiempo de los demás.',
    donde: ['¿Dónde lo pongo? Toca el hueco: antes, entre o después.', 'Ahora, a la línea del tiempo. ¿Más antiguo o más moderno?', '¿En qué hueco va? Piensa como una historiadora. O como yo: a olfato.'],
    sitioBien: ['¡En su sitio! {anio}. Ni el mejor libro de texto.', '¡Perfecto! {anio}. Eso es saber de dónde venimos.', '¡Clavado! {anio}. Me quito el sombrero (no tengo, pero me lo quito).'],
    sitioMal: ['Uy, fue en {anio}. El tiempo vuela, como yo.', 'Se te ha colado algún siglo: {anio}. Pasa en las mejores familias.', 'Era de {anio}. Te lo coloco yo, que para algo tengo alas.'],
    fin: [
      [11, '¡Pleno! Te nombro catedrática de Historia. La clase la das tú y yo me echo la siesta.'],
      [8, '¡Tremendo! Si Napoleón te hubiera tenido de asesora, otro gallo le habría cantado en Waterloo.'],
      [5, 'Nada mal. Un par de documentales más y me quitas el puesto.'],
      [0, 'Bueno… la historia la escriben los que ganan, y esta semana he ganado yo. El lunes, revancha.'],
    ],
  };
  const fmt = (s, c) => s.replace('{anio}', c ? c.fecha : '');
  function habla(txt, alegre) {
    const d = $('la-dice'); d.textContent = txt; d.classList.remove('nuevo'); void d.offsetWidth; d.classList.add('nuevo');
    const b = $('la-briska'); b.classList.remove('salta', 'triste'); void b.offsetWidth; if (alegre != null) b.classList.add(alegre ? 'salta' : 'triste');
  }

  // ---------- Sonidos sintetizados (guau, acierto, fallo) ----------
  let AC = null;
  const audio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } };
  function tono(f, t, dur, tipo, vol) {
    if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, AC.currentTime + t);
    g.gain.setValueAtTime(vol || 0.2, AC.currentTime + t); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + t + dur);
    o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + t); o.stop(AC.currentTime + t + dur + 0.02);
  }
  function guau(t) {
    if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), t0 = AC.currentTime + (t || 0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t0); o.frequency.exponentialRampToValueAtTime(190, t0 + 0.16);
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.22);
  }
  const bien = () => { tono(660, 0, 0.12, 'triangle'); tono(880, 0.1, 0.18, 'triangle'); guau(0.3); };
  const mal = () => { tono(220, 0, 0.25, 'square', 0.08); tono(165, 0.18, 0.3, 'square', 0.08); };

  // ---------- Partida ----------
  const cartas = D.cartas;
  let i = 0, puntos = 0;
  const linea = [];   // momentos colocados, ordenados por año: { c, res: 'ok'|'mal'|'gratis' }

  function pintaLinea(huecos) {
    const ol = $('la-linea');
    if (!linea.length) { ol.innerHTML = ''; return; }
    const hueco = k => huecos ? `<li class="la-hueco"><button type="button" data-k="${k}">${k === 0 ? '⬆ Más antiguo' : k === linea.length ? '⬇ Más moderno' : '↔ Aquí, entre medias'}</button></li>` : '';
    ol.innerHTML = linea.map((x, k) => hueco(k) + `<li class="la-item ${x.res} ${x.nueva ? 'nueva' : ''}"><img src="${img(x.c.id)}" alt="" /><span><b>${esc(x.c.fecha)}</b> · ${esc(x.c.titulo)}</span></li>`).join('') + hueco(linea.length);
    linea.forEach(x => x.nueva = false);
    if (huecos) ol.querySelectorAll('.la-hueco button').forEach(b => b.addEventListener('click', () => coloca(+b.dataset.k)));
  }

  function escena(html) { $('la-escena').innerHTML = html; }

  function intro() {
    habla(azar(DICE.hola));
    escena(`<p class="la-reglas">${DICE.reglas}</p><button class="btn primario ancho" id="la-empezar" type="button">⏳ Arrancar la máquina del tiempo</button>`);
    $('la-empezar').addEventListener('click', async () => {
      audio(); guau(0); guau(0.25);
      const r = await post('Empezar');
      if (r && r.ok === false) { habla(r.mensaje, false); return; }
      carta();
    });
  }

  function carta() {
    const c = cartas[i];
    habla(azar(DICE.anio));
    escena(`<div class="la-cuadro hi-cuadro"><span class="la-num">${i + 1} / ${cartas.length}</span><img src="${img(c.id)}" alt="" /></div>
      <p class="la-titulo">${esc(c.titulo)}</p>
      <p class="la-pregunta">${esc(c.pregunta)}</p>
      <div class="la-autores">${c.opciones.map(a => `<button type="button" class="chip" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div>`);
    $('la-escena').querySelectorAll('.la-autores button').forEach(b => b.addEventListener('click', () => anio(b)));
    pintaLinea(false);
  }

  function anio(b) {
    const c = cartas[i], ok = b.dataset.a === c.respuesta;
    $('la-escena').querySelectorAll('.la-autores button').forEach(x => { x.disabled = true; if (x.dataset.a === c.respuesta) x.classList.add('on'); else if (x === b) x.classList.add('mal'); });
    if (ok) { puntos++; bien(); habla(azar(DICE.anioBien), true); } else { mal(); habla(fmt(azar(DICE.anioMal), c), false); }
    const p = document.createElement('p'); p.className = 'hi-texto'; p.textContent = c.texto;
    $('la-escena').querySelector('.la-autores').after(p);
    setTimeout(() => {
      if (i === 0) {   // el primero se coloca solo
        linea.push({ c, res: 'gratis', nueva: true });
        habla(fmt(DICE.primera, c));
        siguienteBoton();
        pintaLinea(false);
      } else {
        habla(azar(DICE.donde));
        $('la-escena').querySelector('.la-autores').remove();
        $('la-escena').querySelector('.la-pregunta').textContent = '¿Dónde lo pongo?';
        pintaLinea(true);
        $('la-linea').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 1500);
  }

  function coloca(k) {
    const c = cartas[i];
    const antes = k > 0 ? linea[k - 1].c.anio : -Infinity, despues = k < linea.length ? linea[k].c.anio : Infinity;
    const ok = c.anio >= antes && c.anio <= despues;
    if (ok) { puntos++; bien(); habla(fmt(azar(DICE.sitioBien), c), true); } else { mal(); habla(fmt(azar(DICE.sitioMal), c), false); }
    linea.push({ c, res: ok ? 'ok' : 'mal', nueva: true });
    linea.sort((a, b) => a.c.anio - b.c.anio);
    pintaLinea(false);
    siguienteBoton();
  }

  function siguienteBoton() {
    const ultima = i === cartas.length - 1;
    const p = $('la-escena').querySelector('.la-pregunta'); if (p) p.remove();
    const a = $('la-escena').querySelector('.la-autores'); if (a) a.remove();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primario ancho'; b.textContent = ultima ? '🏁 Ver mi nota' : 'Siguiente momento →';
    b.addEventListener('click', () => { i++; if (ultima) fin(); else carta(); });
    $('la-escena').appendChild(b);
    $('la-escena').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function fin() {
    const frase = DICE.fin.find(([m]) => puntos >= m)[1];
    habla(frase, puntos >= 5);
    if (puntos >= 8) { guau(0); guau(0.25); guau(0.5); }
    const otros = (D.otros || []).map(o => `<p class="centrado">${esc(o.nombre)}: <b>${o.puntos}</b> de ${D.maximo}</p>`).join('');
    escena(`<div class="la-nota"><span>${puntos}</span> de ${D.maximo}</div>
      <p class="suave peq centrado">1 punto por cada momento bien colocado y 1 por cada pregunta acertada.</p>${otros}
      ${D.admin ? '<button class="btn ancho" type="button" onclick="location.reload()">Otra vez</button>' : '<p class="centrado suave">El lunes, seis momentos nuevos.</p>'}`);
    pintaLinea(false);
    await post('Terminar', { puntos });
  }

  intro();
})();
