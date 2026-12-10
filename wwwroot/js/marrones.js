// «Marrones de casa»: portada (fichas, disfrazados, álbum) y el juego de cada marrón (pillar, grupo, dilema, escala,
// ráfaga) con la pantalla final. Estilo cómic del boceto aprobado (Seed/pensar/boceto.html).
window.marrones = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const COLORES = ['#2e9e5b', '#3d7bd9', '#e23d3d', '#9b59b6', '#e67e22', '#16a3a3', '#d1497a', '#5d6d7e'];
  const color = n => COLORES[(n - 1) % COLORES.length];
  const BRISKA = '/img/briska/presentadora.webp';

  async function post(handler, cuerpo, pagina = 'Jugar') {
    const id = document.querySelector('[data-id]')?.dataset.id;
    const r = await fetch(`/Juegos/Marrones/${pagina}/${encodeURIComponent(id)}?handler=${handler}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(cuerpo)
    });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }

  // ---------- velo (cartas, álbum, pistas) ----------
  function velo(html, alCerrar) {
    const v = $('mr-velo');
    v.innerHTML = html; v.classList.add('on');
    const cerrar = () => { v.classList.remove('on'); v.innerHTML = ''; alCerrar?.(); };
    v.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = cerrar);
    v.onclick = e => { if (e.target === v && !v.querySelector('.mr-carta')) cerrar(); };
    return cerrar;
  }

  function htmlCarta(c, id, total, boton, t) {
    return `<div class="mr-carta"><div class="dentro"><div class="arriba" style="--cc:${color(c.n)}"><span class="n">Nº ${c.n}/${total}</span><span class="tipo">${(t ?? c.t) === 1 ? 'Trampa' : 'Hallazgo'}</span><div class="emo">${esc(c.emo)}</div></div>
      <div class="nomc">${esc(c.nom)}</div><p>${esc(c.txt)}</p>${c.ej ? `<div class="ej"><b>Por ejemplo</b>${esc(c.ej)}</div>` : ''}<div class="pie"><button type="button" class="mr-btn" data-cerrar>${esc(boton)}</button></div></div></div>`;
  }

  function album(cartas, titulo) {
    const porT = {};
    cartas.forEach(c => (porT[c.t] ??= []).push(c));
    const mias = cartas.filter(c => c.mia).length;
    const filas = Object.keys(porT).map(t => `<h4>Temporada ${t}</h4><div class="fila">${porT[t].map(c =>
      `<button type="button" class="mc${c.mia ? '' : c.nom ? ' vista' : ' no'}" style="--cc:${color(c.n)}" data-k="${esc(c.id)}">${c.nom ? esc(c.emo) : '?'}<small>${esc(c.nom ?? '')}</small></button>`).join('')}</div>`).join('');
    const cerrar = velo(`<div class="mr-album"><div class="mr-album-cab"><b class="mr-comic">🃏 ${esc(titulo ?? 'Tu álbum')}</b><small>${mias} de ${cartas.length}</small></div><div class="mr-album-dentro">${filas}</div><button type="button" class="mr-btn" data-cerrar>Cerrar</button></div>`);
    $('mr-velo').querySelector('.mr-album').addEventListener('click', e => {
      const b = e.target.closest('.mc'); if (!b) return;
      const c = cartas.find(x => x.id === b.dataset.k); if (!c?.nom) return;
      cerrar();
      velo(htmlCarta(c, c.id, cartas.length, '← Al álbum'), () => album(cartas, titulo));
    });
  }

  function confeti() {
    const col = ['#ff6b35', '#ffd23f', '#1f9e68', '#6c4cd6', '#e23d3d', '#3d7bd9'];
    for (let i = 0; i < 44; i++) {
      const d = document.createElement('i'); d.className = 'mr-confeti';
      d.style.cssText = `left:${Math.random() * 100}vw;background:${col[i % 6]};animation-duration:${1.8 + Math.random() * 1.6}s;animation-delay:${Math.random() * .5}s;border-radius:${i % 3 ? 2 : 50}px`;
      document.body.appendChild(d); setTimeout(() => d.remove(), 4200);
    }
  }

  function fichas(raiz) {
    raiz.querySelectorAll('.mr-ficha:not(.cerrada)').forEach(f => {
      const girar = () => f.classList.toggle('vuelta');
      f.addEventListener('click', girar);
      f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); girar(); } });
    });
  }

  // ================= PORTADA =================
  function portada() {
    fichas(document);
    const cartas = JSON.parse($('mr-album').textContent);
    $('mr-album-btn').onclick = () => album(cartas);
    document.querySelectorAll('.mr-silueta').forEach(s => s.onclick = () => {
      const pistas = JSON.parse(s.dataset.pistas || '[]');
      velo(`<div class="mr-pistas"><div class="mr-sil-grande"><span class="q">?</span></div>
        <b class="mr-comic">${pistas.length ? esc(s.dataset.apodo) : 'Temporada ' + s.dataset.t}</b>
        ${pistas.length ? `<p class="mr-sub">Lo que se sabe de él (o de ella):</p><ul>${pistas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
          : '<p class="mr-sub">Todavía no ha asomado. Aparecerá cuando llegues a su temporada.</p>'}
        <button type="button" class="mr-btn" data-cerrar>Cerrar</button></div>`);
    });
  }

  // ================= JUGAR =================
  function jugar() {
    const D = JSON.parse($('mr-datos').textContent);
    const M = D.marron, G = D.gente, CARTAS = D.cartas;
    const paso = $('mr-paso');
    const ganadas = new Set();
    let cocos = 0, grupoPrim = 0, rafagaOk = 0, iPaso = 0;
    const T1 = D.temporada === 1;

    const cara = q => G[q]?.cara ? `<img class="mr-cara" src="${G[q].cara}" alt="${esc(G[q].n)}">`
      : q === 'briska' ? `<img class="mr-cara mr-briska" src="${BRISKA}" alt="Briska">`
      : `<span class="mr-cara">${esc((G[q]?.n ?? q)[0].toUpperCase())}</span>`;
    const nombre = q => q === 'briska' ? 'Briska' : G[q]?.n ?? q;
    const colorDe = q => q === 'briska' ? '#3b3b3b' : G[q]?.c ?? '#7d7084';
    const sumar = n => { cocos += n; $('mr-cont').textContent = '🥥 ' + cocos; $('mr-cont').classList.remove('bota'); void $('mr-cont').offsetWidth; $('mr-cont').classList.add('bota'); };
    const subir = () => scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

    // Botón «Siguiente» que espera según lo que hay que leer (el grupo va despacio, como en el boceto)
    function botonEspera(cont, texto, alPulsar, largo) {
      const ms = Math.max(2500, Math.min(14000, (largo || 0) * 50));
      cont.insertAdjacentHTML('beforeend', `<button type="button" class="mr-btn mr-siguiente carga" disabled style="--t:${ms}ms"><span>Léelo con calma…</span><span class="mr-sbarra"></span></button>`);
      const b = cont.lastElementChild;
      setTimeout(() => { b.disabled = false; b.firstElementChild.textContent = texto; }, ms);
      b.onclick = () => { b.disabled = true; alPulsar(); };
      setTimeout(() => b.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60);
      return b;
    }

    function siguientePaso() {
      iPaso++;
      if (iPaso < M.pasos.length) pintarPaso(); else terminar();
    }

    function pintarPaso() {
      const p = M.pasos[iPaso];
      paso.innerHTML = '';
      subir();
      ({ pillar, grupo, dilema, escala, rafaga }[p.tipo] ?? siguientePaso)(p, iPaso);
    }

    // ---------- pillar: escena de cómic; tocar las frases que esconden algo ----------
    function pillar(p, i) {
      const conCarta = p.lineas.filter(l => l.carta && CARTAS[l.carta]);
      const izq = p.lineas.find(l => l.q)?.q;
      let encontradas = 0;
      paso.innerHTML = `${i === 0 ? `<div class="mr-narra"><img src="${BRISKA}" alt="Briska"><p>${esc(M.narra)}</p></div>` : ''}
        <div class="mr-escena">${p.lineas.map((l, k) => l.acot ? `<div class="mr-acot">${esc(l.acot)}</div>` :
          `<div class="mr-linea${l.q === izq ? '' : ' der'}"><span class="mr-av">${cara(l.q)}</span><button type="button" class="mr-bocadillo" style="--c:${colorDe(l.q)}" data-k="${k}"><span class="nom">${esc(nombre(l.q))}</span>${esc(l.t)}</button></div>`).join('')}</div>
        <div class="mr-aviso" id="mr-aviso">${esc(p.aviso)}</div>`;
      const aviso = $('mr-aviso');
      const quedan = () => `🔎 Te quedan <b>${conCarta.length - encontradas}</b> por pillar.`;
      let tAviso;
      const avisar = t => { aviso.innerHTML = t; clearTimeout(tAviso); tAviso = setTimeout(() => aviso.innerHTML = quedan(), 1700); };
      if (!conCarta.length) { botonEspera(paso, 'Seguir →', siguientePaso, 0); return; }
      paso.querySelector('.mr-escena').addEventListener('click', e => {
        const b = e.target.closest('.mr-bocadillo'); if (!b) return;
        const l = p.lineas[b.dataset.k];
        if (!l.carta || !CARTAS[l.carta]) {
          b.classList.remove('legal'); void b.offsetWidth; b.classList.add('legal');
          avisar(T1 ? 'Esa cuela 👍 Sigue buscando.' : 'Esa no esconde nada gordo. Sigue mirando 👀');
          return;
        }
        if (b.classList.contains('pillada')) return;
        b.classList.add('pillada');
        encontradas++;
        if (!ganadas.has(l.carta)) { ganadas.add(l.carta); sumar(2); }
        const ultima = encontradas === conCarta.length;
        setTimeout(() => velo(htmlCarta(CARTAS[l.carta], l.carta, D.totalCartas, ultima ? '¡Seguimos! →' : '¡Me la quedo!'),
          () => { if (ultima) siguientePaso(); else aviso.innerHTML = quedan(); }), 420);
      });
    }

    // ---------- grupo: el chat de la familia; se contesta con cartas ----------
    function grupo(p) {
      const mano = (p.mano ?? Object.keys(CARTAS)).filter(k => CARTAS[k]);
      let im = 0, intentos = 0, hora = 10 * 60 + 2;
      paso.innerHTML = `<div class="mr-cab2"><small>Mientras tanto…</small><b>En el grupo de la familia</b><span class="mr-contador" id="mr-g-cont">1/${p.mensajes.length}</span></div>
        <p class="mr-sub">${esc(p.intro)}</p>
        <div class="mr-movil"><div class="mr-gbarra"><span class="g">🏠</span><div><b>Los 7 + Briska</b><small id="mr-escribe">Raquel, Javi, Naia, Marcos…</small></div></div><div class="mr-chat" id="mr-chat"></div></div>
        <div class="mr-res" id="mr-res"></div><div class="mr-mano" id="mr-mano" hidden></div><div id="mr-g-sig"></div>`;
      const chat = $('mr-chat'), res = $('mr-res'), manoEl = $('mr-mano'), sig = $('mr-g-sig');

      function mensaje() {
        const m = p.mensajes[im]; intentos = 0;
        $('mr-g-cont').textContent = `${im + 1}/${p.mensajes.length}`;
        $('mr-escribe').textContent = nombre(m.q) + ' está escribiendo…';
        res.textContent = ''; res.className = 'mr-res'; manoEl.hidden = true; sig.innerHTML = '';
        hora += 2 + (im * 3) % 7;
        setTimeout(() => {
          $('mr-escribe').textContent = 'Raquel, Javi, Naia, Marcos…';
          chat.insertAdjacentHTML('beforeend', `<div class="mr-msg"><span class="mr-av">${cara(m.q)}</span><div class="t" style="--c:${colorDe(m.q)}"><b>${esc(nombre(m.q))}</b>${esc(m.t)}<span class="h">${Math.floor(hora / 60)}:${String(hora % 60).padStart(2, '0')}</span></div></div>`);
          manoEl.innerHTML = mano.map(k => `<button type="button" class="mr-mini" style="--cc:${color(CARTAS[k].n)}" data-k="${esc(k)}">${esc(CARTAS[k].emo)} ${esc(CARTAS[k].nom)}</button>`).join('')
            + `<button type="button" class="mr-mini vale" data-k="legal">✅ Es legal</button>`;
          manoEl.hidden = false;
          manoEl.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, im ? 800 : 350);
      }

      manoEl.addEventListener('click', e => {
        const b = e.target.closest('.mr-mini'); if (!b || b.disabled) return;
        const m = p.mensajes[im];
        intentos++;
        if (b.dataset.k !== m.ok) {
          b.disabled = true;
          res.className = 'mr-res mal';
          res.innerHTML = `${intentos === 1 ? '✘ Esa no.' : '✘ Tampoco.'} <span>💡 ${esc(m.pista)}</span>`;
          return;
        }
        if (intentos === 1) { grupoPrim++; sumar(1); }
        res.className = 'mr-res bien'; res.textContent = intentos === 1 ? '✔ ¡A la primera! +1 🥥' : '✔ Esa es.';
        manoEl.hidden = true;
        chat.insertAdjacentHTML('beforeend', `<div class="mr-expl"><img src="${BRISKA}" alt=""><div>${esc(m.por)}</div></div>`);
        botonEspera(sig, im < p.mensajes.length - 1 ? 'Siguiente mensaje →' : 'Seguir →', () => {
          im++;
          if (im < p.mensajes.length) mensaje(); else siguientePaso();
        }, m.por.length);
      });
      mensaje();
    }

    // ---------- dilema: sin respuesta buena; réplica, giro y lo que eligió la familia ----------
    function dilema(p, i) {
      let a = '';
      paso.innerHTML = `<div class="mr-cab2"><small>Sin trampa ni cartón</small><b>¿Tú qué harías?</b></div><div id="mr-d"></div>`;
      const caja = $('mr-d');
      const ronda = (sit, opciones, etiqueta, despues) => {
        caja.insertAdjacentHTML('beforeend', `<div class="mr-dilema">${etiqueta ? `<span class="mr-giro-sello mr-comic">${etiqueta}</span>` : ''}<p>${esc(sit)}</p>
          <div class="mr-opciones">${opciones.map(o => `<button type="button" data-o="${esc(o.id)}">${esc(o.t)}</button>`).join('')}</div></div>`);
        const bloque = caja.lastElementChild;
        bloque.scrollIntoView({ behavior: 'smooth', block: 'start' });
        bloque.querySelector('.mr-opciones').addEventListener('click', e => {
          const b = e.target.closest('button[data-o]'); if (!b || bloque.dataset.hecho) return;
          bloque.dataset.hecho = '1';
          bloque.querySelectorAll('button').forEach(x => x.classList.toggle('elegida', x === b));
          bloque.querySelectorAll('button').forEach(x => x.disabled = true);
          const o = opciones.find(x => x.id === b.dataset.o);
          sumar(1);
          bloque.insertAdjacentHTML('beforeend', `<div class="mr-replica"><span class="lc">🥸</span><div>${esc(o.replica)}</div></div>`);
          despues(o.id, bloque, o.replica.length);
        });
      };
      ronda(p.situacion, p.opciones, '', (id, bloque, largo) => {
        a = id;
        if (!p.giro) { cerrar(''); return; }
        botonEspera(bloque, 'Vale… ¿y ahora? →', () => ronda(p.giro.situacion, p.giro.opciones, '¡Giro!', (b, bloque2, largo2) =>
          botonEspera(bloque2, 'Ver qué eligió la familia →', () => cerrar(b), largo2)), largo);
      });

      async function cerrar(b) {
        let familia = [];
        try { familia = await post('Elegir', { paso: i, a, b }); } catch { }
        const fila = (opciones, campo, tit) => `<h4>${tit}</h4>${opciones.map(o => {
          const quien = familia.filter(f => f[campo] === o.id);
          return `<div class="mr-voto"><span class="txt">${esc(o.t)}</span><span class="caras">${quien.map(f => `<span class="mr-av" title="${esc(nombre(f.q))}">${cara(f.q)}</span>`).join('') || '<small>nadie aún</small>'}</span></div>`;
        }).join('')}`;
        caja.insertAdjacentHTML('beforeend', `<div class="mr-familia"><b class="mr-comic">👨‍👩‍👧‍👦 Lo que eligió la familia</b>
          ${fila(p.opciones, 'a', 'Primero')}${p.giro ? fila(p.giro.opciones, 'b', 'Después del giro') : ''}
          <p class="mr-sub">${familia.length <= 1 ? 'De momento nadie más se ha mojado. Ya irán cayendo.' : 'Ni bien ni mal: cada uno con sus razones. Buena pregunta para la cena… o para liarla.'}</p></div>`);
        botonEspera(caja, 'Seguir →', siguientePaso, 0);
      }
    }

    // ---------- escala: deslizador 0–10 en varios pasos; al final, la curva propia y la de la familia ----------
    function escala(p, i) {
      const vals = [];
      let k = 0;
      paso.innerHTML = `<div class="mr-cab2"><small>Del 0 al 10</small><b>${esc(p.pregunta)}</b></div>
        <div class="mr-extremos"><span>${esc(p.extremos?.[0] ?? '0')}</span><span>${esc(p.extremos?.[1] ?? '10')}</span></div><div id="mr-e"></div>`;
      const caja = $('mr-e');
      const uno = () => {
        caja.innerHTML = `<div class="mr-escala"><span class="mr-cinta2 mr-comic">${k + 1}/${p.pasos.length}</span><p>${esc(p.pasos[k])}</p>
          <div class="mr-num" id="mr-num">5</div><input type="range" min="0" max="10" step="1" value="${vals[k - 1] ?? 5}" id="mr-rango" aria-label="Del 0 al 10">
          <div class="mr-rango-ext"><span>0</span><span>10</span></div><button type="button" class="mr-btn" id="mr-e-ok">${k < p.pasos.length - 1 ? 'Siguiente →' : 'Ya está'}</button></div>`;
        const r = $('mr-rango'); $('mr-num').textContent = r.value;
        r.oninput = () => $('mr-num').textContent = r.value;
        $('mr-e-ok').onclick = () => { vals.push(+r.value); k++; if (k < p.pasos.length) uno(); else fin(); };
      };
      async function fin() {
        sumar(2);
        let familia = [];
        try { familia = await post('Escala', { paso: i, valores: vals }); } catch { }
        const otros = familia.filter(f => f.v && f.q !== D.yo);
        caja.innerHTML = `<div class="mr-curva"><b class="mr-comic">📈 Tu curva y la de la familia</b>${p.pasos.map((t, j) => `<div class="mr-pista-e"><small>${j + 1}. ${esc(t.length > 70 ? t.slice(0, 68) + '…' : t)}</small><div class="riel">${
          otros.filter(f => f.v[j] != null).map(f => `<span class="punto" style="left:${f.v[j] * 10}%" title="${esc(nombre(f.q))}: ${f.v[j]}">${cara(f.q)}</span>`).join('')
        }<span class="yo" style="left:${vals[j] * 10}%">${vals[j]}</span></div></div>`).join('')}</div>
          <div class="mr-expl solo"><img src="${BRISKA}" alt=""><div>${esc(p.por)}</div></div>`;
        botonEspera(caja, 'Seguir →', siguientePaso, p.por.length);
      }
      uno();
    }

    // ---------- ráfaga: verdad / trola / depende ----------
    function rafaga(p) {
      let k = 0;
      paso.innerHTML = `<div class="mr-cab2"><small>¡Ráfaga!</small><b>¿Verdad, trola o depende?</b><span class="mr-contador" id="mr-r-cont"></span></div><div id="mr-r"></div>`;
      const caja = $('mr-r');
      const ETQ = { verdad: '✅ Verdad', trola: '🤥 Trola', depende: '🤔 Depende' };
      const una = () => {
        const f = p.frases[k];
        $('mr-r-cont').textContent = `${k + 1}/${p.frases.length}`;
        caja.innerHTML = `<div class="mr-rafaga"><p class="frase">«${esc(f.t)}»</p><div class="mr-tres">${Object.keys(ETQ).map(x => `<button type="button" data-r="${x}">${ETQ[x]}</button>`).join('')}</div><div id="mr-r-sig"></div></div>`;
        caja.querySelector('.mr-tres').addEventListener('click', e => {
          const b = e.target.closest('button[data-r]'); if (!b || caja.dataset.r) return;
          caja.dataset.r = '1';
          const bien = b.dataset.r === f.ok;
          caja.querySelectorAll('.mr-tres button').forEach(x => { x.disabled = true; x.classList.toggle('ok', x.dataset.r === f.ok); x.classList.toggle('mal', x === b && !bien); });
          if (bien) { rafagaOk++; sumar(1); }
          $('mr-r-sig').insertAdjacentHTML('beforebegin', `<div class="mr-res ${bien ? 'bien' : 'mal'}">${bien ? '✔ ¡Eso es! +1 🥥' : `✘ Era «${ETQ[f.ok].slice(2).trim()}»`}</div><div class="mr-expl solo"><img src="${BRISKA}" alt=""><div>${esc(f.por)}</div></div>`);
          botonEspera($('mr-r-sig'), k < p.frases.length - 1 ? 'Otra →' : 'Seguir →', () => { delete caja.dataset.r; k++; if (k < p.frases.length) una(); else siguientePaso(); }, f.por.length * .8);
        });
      };
      una();
    }

    // ---------- final del marrón ----------
    async function terminar() {
      paso.innerHTML = '<p class="mr-sub" style="text-align:center;margin-top:40px">Apuntándolo… 🐾</p>';
      let r;
      try { r = await post('Terminar', { cartas: [...ganadas], grupoPrim, rafagaOk }); }
      catch { paso.innerHTML = '<p class="mr-sub">No se ha podido guardar. ¿Hay conexión? <button type="button" class="mr-btn" id="mr-reint">Reintentar</button></p>'; $('mr-reint').onclick = terminar; return; }
      pantallaFinal(r, true);
    }

    // Pantalla final: recién terminado o, con ?fin=1, la «casa» de un marrón ya hecho (Liante, papel, escrito)
    async function pantallaFinal(r, recien) {
      subir();
      const misCartas = Object.entries(CARTAS).filter(([k]) => M.cartas.some(c => c.id === k)).map(([id, c]) => ({ id, ...c, mia: recien ? ganadas.has(id) : D.mias.includes(id) }));
      const nCartas = misCartas.filter(c => c.mia).length;
      const L = M.liante || {}, J = M.lia_jueces || {}, url = encodeURIComponent(M.id);
      const lianteTxt = D.liante?.mejor != null ? (D.liante.mejor >= 3 ? '🛡️ Ya le has aguantado una vez. ¿Repetimos?' : D.liante.mejor >= 1 ? '🤝 La última quedó en empate. ¿La revancha?' : '🌀 La última vez te lió. ¿La revancha?') : 'Nadie sabe quién es. Aparece cuando todo parece clarísimo y lo enreda todo. Ya te ha dejado esto:';
      paso.innerHTML = `<div class="mr-fin">
        <div class="trofeo">🏆</div><h2 class="mr-comic">${recien ? '¡Marrón resuelto!' : 'Marrón resuelto'}</h2>
        ${recien && D.ya ? '<p class="mr-sub">Ya lo tenías hecho: te quedas con tu mejor marca.</p>' : ''}
        <div class="mr-premios"><div><b>${r.cocos}</b>🥥 cocos</div><div><b>${nCartas}</b>🃏 cartas</div><div><b>${r.prim}/${r.tot}</b>🎯 a la primera</div></div>
        <button type="button" class="mr-btn mr-claro" id="mr-ver-cartas">🃏 Ver las cartas de este marrón</button>
        <div id="mr-ficha-nueva"></div>

        <div class="mr-bloque liante"><span class="gordo">🥸</span><h3>El Liante quiere hablar contigo</h3>
          <p>${esc(lianteTxt)}</p>
          ${L.apertura && D.liante?.mejor == null ? `<div class="mr-lmsg">${esc(L.apertura)}</div>` : ''}
          <a class="mr-btn mr-lila" href="/Juegos/Marrones/Liante/${url}">${D.liante?.mejor != null ? 'Otra charla' : 'Venga, que se atreva'}</a></div>

        <div class="mr-bloque papel"><h3>📝 Misión de papel</h3><p>${esc(M.papel)}</p>
          <div id="mr-papel"></div>
          <p class="mr-mini-txt">⚖️ Los jueces son Javi y Raquel. Papel con su visto bueno = 🎁 más cerca.</p></div>

        <div class="mr-bloque jueces"><h3>✍️ Lía a los jueces</h3><p>${esc(J.consigna)}</p>
          ${J.rubrica ? `<details><summary>¿Qué miran los jueces?</summary><ul class="mr-rubrica">${[1, 2, 3].map(n => `<li><b>${'⭐'.repeat(n)}</b> ${esc(J.rubrica[n])}</li>`).join('')}</ul></details>` : ''}
          <div id="mr-escrito"></div></div>

        ${r.todo ? '<a class="mr-btn mr-lila" href="/Juegos/Marrones/Final">🎭 ¡Los disfrazados se quitan el disfraz!</a>' : ''}
        ${D.sig && !r.todo ? `<a class="mr-btn" href="/Juegos/Marrones/Jugar/${encodeURIComponent(D.sig.id)}">Siguiente: ${esc(D.sig.emoji)} ${esc(D.sig.titulo)} →</a>` : ''}
        ${recien ? '' : `<a class="mr-btn mr-claro" href="/Juegos/Marrones/Jugar/${url}">🔁 Volver a jugarlo</a>`}
        <a class="mr-btn mr-claro" href="/Juegos/Marrones">Volver a los marrones</a></div>`;
      $('mr-ver-cartas').onclick = () => album(misCartas, 'Cartas de este marrón');
      $('mr-cont').textContent = '🥥 ' + r.cocos;
      entregas(D, M);
      if (!recien) return;
      confeti();
      if (r.temporada) {
        try {
          const h = await (await fetch(`/Juegos/Marrones/Jugar/${url}?handler=Ficha`)).text();
          const c = $('mr-ficha-nueva');
          c.innerHTML = `<div class="mr-ficha-sello mr-comic">¡Temporada completa! Ficha nueva 🗂️</div><div class="mr-fichas solo">${h}</div>
            <a class="mr-btn mr-lila" href="/Juegos/Marrones/Cierre/${D.temporada}">🎬 Lo que te llevas de esta temporada</a>`;
          fichas(c);
        } catch { }
      }
    }

    if (D.fin && D.hecho) { pantallaFinal({ ...D.hecho, todo: false }, false); return; }
    pintarPaso();
  }

  // ================= ¿TE ACUERDAS…? =================
  function repaso() {
    const paso = $('mr-paso');
    let preguntas = JSON.parse($('mr-preguntas').textContent), i = 0, aciertos = 0, ronda = 1;
    const BIEN = ['¡Eso es!', '¡Clavada!', '¡Memoria de Briska oliendo salchichas!', '¡Bingo!', '¡Exacto!'];
    const una = () => {
      const p = preguntas[i];
      $('mr-cont').textContent = `${i + 1}/${preguntas.length}`;
      paso.innerHTML = `<div class="mr-rafaga mr-preg"><p class="mr-preg-t">${esc(p.texto)}</p>${p.cita ? `<div class="mr-cita">«${esc(p.cita)}»</div>` : ''}
        <div class="mr-opciones mr-preg-op${p.tipo === 'desc' ? ' largas' : ''}">${p.opciones.map(o => `<button type="button" data-o="${esc(o.id)}">${esc(o.t)}</button>`).join('')}</div><div id="mr-p-sig"></div></div>`;
      paso.querySelector('.mr-opciones').addEventListener('click', e => {
        const b = e.target.closest('button[data-o]'); if (!b || paso.dataset.r) return;
        paso.dataset.r = '1';
        const bien = b.dataset.o === p.ok;
        if (bien) aciertos++;
        paso.querySelectorAll('.mr-opciones button').forEach(x => { x.disabled = true; x.classList.toggle('acierto', x.dataset.o === p.ok); x.classList.toggle('fallo', x === b && !bien); });
        $('mr-p-sig').insertAdjacentHTML('beforebegin', `<div class="mr-res ${bien ? 'bien' : 'mal'}">${bien ? '✔ ' + BIEN[Math.floor(Math.random() * BIEN.length)] : '✘ Era la que está en verde.'}</div>${p.por ? `<div class="mr-expl solo"><img src="${BRISKA}" alt=""><div>${esc(p.por)}</div></div>` : ''}`);
        const sig = document.createElement('button');
        sig.type = 'button'; sig.className = 'mr-btn'; sig.textContent = i < preguntas.length - 1 ? 'Siguiente →' : 'Ver cómo ha ido →';
        sig.onclick = () => { delete paso.dataset.r; i++; if (i < preguntas.length) una(); else fin(); };
        $('mr-p-sig').appendChild(sig);
      });
    };
    async function fin() {
      paso.innerHTML = '<p class="mr-sub" style="text-align:center;margin-top:30px">Contando… 🐾</p>';
      let r = { superado: aciertos >= 4, cocos: 0 };
      try { r = await (await fetch('/Juegos/Marrones/Repaso?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify({ ronda, aciertos }) })).json(); } catch { }
      if (r.superado) {
        paso.innerHTML = `<div class="mr-fin"><div class="trofeo">🐘</div><h2 class="mr-comic">¡Memoria de elefante!</h2>
          <p class="mr-sub">${aciertos} de ${preguntas.length}. ${r.cocos ? `+${r.cocos} 🥥. ` : ''}Los marrones nuevos ya están abiertos.</p>
          <a class="mr-btn" href="/Juegos/Marrones">A por los marrones nuevos →</a></div>`;
        confeti();
      } else {
        paso.innerHTML = `<div class="mr-fin"><div class="trofeo">🤏</div><h2 class="mr-comic">Casi…</h2>
          <p class="mr-sub">${aciertos} de ${preguntas.length}. ${r.cocos ? `Te llevas ${r.cocos} 🥥 igual. ` : ''}¿Otra ronda? Son preguntas nuevas.</p>
          <button type="button" class="mr-btn" id="mr-otra">🔁 Otra ronda</button><a class="mr-btn mr-claro" href="/Juegos/Marrones">Luego</a></div>`;
        $('mr-otra').onclick = async () => {
          $('mr-otra').disabled = true;
          try { preguntas = await (await fetch('/Juegos/Marrones/Repaso?handler=Preguntas')).json(); } catch { $('mr-otra').disabled = false; return; }
          ronda++; i = 0; aciertos = 0; una();
        };
      }
    }
    if (preguntas.length) una(); else paso.innerHTML = '<p class="mr-sub">Todavía no hay nada que recordar. 🐾</p>';
  }

  // ================= EL LIANTE =================
  function liante() {
    const D = JSON.parse($('mr-datos').textContent);
    const chat = $('mr-lchat'), pie = $('mr-lpie');
    let c = D.charla, quedan = D.quedanHoy, sondeo = null;
    const FIN = {
      aguanta: ['🛡️', '¡No te ha liado!', 'Has aguantado con razones. +3 🥥'],
      empate: ['🤝', 'Empate', 'Ni tú a él ni él a ti. +1 🥥'],
      liado: ['🌀', 'Te ha liado… esta vez', 'Le has comprado la trampa. La próxima la hueles de lejos.'],
    };
    function pintar() {
      const ms = c ? c.mensajes : [{ quien: 'liante', t: D.apertura }];
      chat.innerHTML = ms.map(m => `<div class="mr-lmsg2 ${m.quien === 'liante' ? 'el' : 'yo'}">${esc(m.t)}</div>`).join('')
        + (c?.pensando ? '<div class="mr-lmsg2 el pensando">El Liante está pensando una de las suyas<span class="puntos"><i>.</i><i>.</i><i>.</i></span></div>' : '');
      if (c?.fin) {
        const f = FIN[c.estado] ?? FIN.empate;
        pie.innerHTML = c.alerta
          ? `<div class="mr-lfin"><p>Charla cerrada. Gracias por contarlo 💛</p></div><a class="mr-btn mr-claro" href="/Juegos/Marrones/Jugar/${encodeURIComponent(D.id)}?fin=1">Volver al marrón</a>`
          : `<div class="mr-lfin"><div class="ico">${f[0]}</div><b class="mr-comic">${f[1]}</b><p>${f[2]}</p></div>
            ${quedan > 0 ? '<button type="button" class="mr-btn mr-lila" id="mr-otra">🥸 Otra charla</button>' : '<p class="mr-sub mr-centro">Por hoy ya está bien de liarse. Mañana más.</p>'}
            <a class="mr-btn mr-claro" href="/Juegos/Marrones/Jugar/${encodeURIComponent(D.id)}?fin=1">Volver al marrón</a>`;
        if (!c.alerta && c.estado === 'aguanta') confeti();
        $('mr-otra')?.addEventListener('click', () => { c = null; pintar(); });
      } else if (c?.error) {
        pie.innerHTML = `<p class="mr-res mal">${esc(c.error)}</p><button type="button" class="mr-btn mr-lila" id="mr-reint">Otra vez</button>`;
        $('mr-reint').onclick = async () => { try { c = (await post('Reintentar&n=' + c.n, {}, 'Liante')).charla; } catch { } pintar(); vigilar(); };
      } else {
        const cuenta = c ? `${c.respuestas}/${c.max}` : `0/6`;
        pie.innerHTML = `<form class="mr-escribe" id="mr-form"><input id="mr-in" maxlength="400" autocomplete="off" placeholder="${c?.pensando ? 'Espera, que está pensando…' : 'Contéstale con tus palabras…'}" ${c?.pensando ? 'disabled' : ''}><button ${c?.pensando ? 'disabled' : ''} aria-label="Enviar">➤</button></form>
          <p class="mr-nota2">Respuestas: ${cuenta}${!c && quedan < 5 ? ` · charlas que te quedan hoy: ${quedan}` : ''}</p><p class="mr-res mal" id="mr-motivo"></p>`;
        $('mr-form').onsubmit = async e => {
          e.preventDefault();
          const t = $('mr-in').value.trim(); if (!t) return;
          $('mr-in').disabled = true;
          try {
            const r = await post('Decir', { t }, 'Liante');
            if (r.motivo) { $('mr-motivo').textContent = r.motivo; $('mr-in').disabled = false; return; }
            c = r.charla; quedan = r.quedanHoy;
          } catch { $('mr-motivo').textContent = 'No hay conexión. Prueba otra vez.'; $('mr-in').disabled = false; return; }
          pintar(); vigilar();
        };
        if (!c?.pensando) setTimeout(() => $('mr-in')?.focus({ preventScroll: true }), 50);
      }
      chat.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    function vigilar() {
      clearTimeout(sondeo);
      if (!c?.pensando) return;
      sondeo = setTimeout(async () => {
        try { const r = await (await fetch(`/Juegos/Marrones/Liante/${encodeURIComponent(D.id)}?handler=Estado&n=${c.n}`)).json(); if (r.charla) c = r.charla; } catch { }
        if (!c.pensando) pintar();
        vigilar();
      }, 1000);
    }
    pintar(); vigilar();
  }

  // ================= ENTREGAS A LOS JUECES (papel y escrito) =================
  async function reducir(f) {
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.84)) || f;
    } catch { return f; }
  }

  function veredicto(e) {
    if (!e?.juzgada) return '<p class="mr-espera">⚖️ En manos de los jueces. Cuando lo lean, aquí verás sus estrellas.</p>';
    return `<div class="mr-veredicto">${e.votos.map(v => `<div class="fila"><b>${esc(v.juez)}</b><span class="est">${'★'.repeat(v.e)}<i>${'★'.repeat(3 - v.e)}</i></span>${v.c ? `<p>«${esc(v.c)}»</p>` : ''}</div>`).join('')}
      ${e.currada ? '<p class="sello mr-comic">⭐⭐⭐ de los dos: ¡currado de verdad!</p>' : e.aprobada ? '<p class="sello ok mr-comic">✅ ¡Visto bueno de los jueces!</p>' : '<p class="sello no">Esta vez no ha colado. ¡El próximo!</p>'}</div>`;
  }

  const papelera = e => e?.tirada ? `<div class="mr-papelera"><p class="mr-comic">🗑️ Los jueces lo han tirado a la papelera</p>
      <p><b>${esc(e.tirada.juez)}</b>: «${esc(e.tirada.c)}»</p><p class="otra">¡Otra vez! Esta vez, de verdad.</p></div>` : '';

  function entregas(D, M) {
    const id = encodeURIComponent(M.id);
    // --- papel ---
    const pp = $('mr-papel');
    const pintarPapel = (e, msg) => {
      pp.innerHTML = `${papelera(e)}${e?.foto ? `<div class="mr-polaroid"><img src="${esc(e.foto)}" alt="Tu papel"></div>` : ''}
        ${e?.foto ? veredicto(e) : ''}
        ${!e?.juzgada ? `<label class="mr-btn mr-marron-btn">${e?.foto ? '📷 Cambiar la foto' : '📷 Subir la foto del papel'}<input type="file" accept="image/*" capture="environment" hidden id="mr-foto"></label>` : ''}
        <p class="mr-res mal" id="mr-papel-msg">${esc(msg ?? '')}</p>`;
      $('mr-foto')?.addEventListener('change', async ev => {
        const f = ev.target.files?.[0]; if (!f) return;
        pp.querySelector('label').classList.add('cargando'); pp.querySelector('label').firstChild.textContent = 'Subiendo… 🐾';
        const fd = new FormData(); fd.append('foto', await reducir(f), 'papel.jpg');
        try {
          const r = await (await fetch(`/Juegos/Marrones/Jugar/${id}?handler=Papel`, { method: 'POST', headers: { 'RequestVerificationToken': token() }, body: fd })).json();
          pintarPapel(r.entrega ?? e, r.motivo);
        } catch { pintarPapel(e, 'No se ha podido subir. ¿Hay conexión?'); }
      });
    };
    if (pp) pintarPapel(D.entregas?.papel);

    // --- escrito ---
    const pe = $('mr-escrito');
    const pintarEscrito = (e, editar, msg) => {
      if (e?.texto && !editar) {
        pe.innerHTML = `<div class="mr-escrito-papel">${esc(e.texto)}</div>${veredicto(e)}
          ${!e.juzgada ? '<button type="button" class="mr-btn mr-claro" id="mr-esc-cambiar">✏️ Cambiarlo</button>' : ''}`;
        $('mr-esc-cambiar')?.addEventListener('click', () => pintarEscrito(e, true));
        return;
      }
      pe.innerHTML = `${papelera(e)}<textarea class="mr-area" id="mr-esc-t" rows="5" maxlength="700" placeholder="Entre 2 y 5 líneas. Que se note que es tuyo.">${esc(e?.texto ?? '')}</textarea>
        <button type="button" class="mr-btn" id="mr-esc-ok">✍️ Mandárselo a los jueces</button><p class="mr-res mal" id="mr-esc-msg">${esc(msg ?? '')}</p>`;
      $('mr-esc-ok').onclick = async () => {
        const t = $('mr-esc-t').value.trim();
        $('mr-esc-ok').disabled = true;
        try {
          const r = await post('Escrito', { t });
          if (r.motivo && !r.entrega?.juzgada) { pintarEscrito(e, true, r.motivo); $('mr-esc-t').value = t; return; }
          pintarEscrito(r.entrega, false);
        } catch { $('mr-esc-ok').disabled = false; $('mr-esc-msg').textContent = 'No se ha podido mandar. ¿Hay conexión?'; }
      };
    };
    if (pe) pintarEscrito(D.entregas?.escrito, false);
  }

  // ================= JUECES: opinión de la IA (propone, no vota) =================
  function jueces() {
    document.querySelectorAll('.mr-jia').forEach(caja => {
      const btn = caja.querySelector('.mr-jia-btn'), res = caja.querySelector('.mr-jia-res');
      const com = caja.closest('.mr-jentrega').querySelector('form.mr-jform .mr-jcom');
      let puesto = null;   // el comentario que precargó la IA (si el juez lo cambia, no se pisa)
      const pintar = (o, precargar) => {
        const r = o.r;
        res.innerHTML = `<div class="mr-jia-op">
          ${r.transcripcion ? `<p class="tr"><b>Lo que pone:</b> ${esc(r.transcripcion)}</p>` : ''}
          ${r.trampas.length ? `<ul>${r.trampas.map(t => `<li class="${t.bien ? 'si' : 'no'}">${t.bien ? '✔' : '✗'} <b>${esc(t.carta)}</b>: «${esc(t.frase)}»</li>`).join('')}</ul>` : '<p>No ve ninguna trampa de las cartas.</p>'}
          <p><b>Propone ${'⭐'.repeat(r.estrellas)}</b> · ${esc(r.motivo)}</p>
          <p class="suave">Comentario propuesto, ya puesto abajo para que lo retoques. La IA puede equivocarse: las estrellas las pones tú.</p></div>`;
        if (precargar && com && (!com.value.trim() || com.value === puesto)) { com.value = r.comentario; puesto = r.comentario; }
        btn.textContent = '🤖 Otra opinión';
        btn.dataset.otra = '1';
      };
      if (caja.dataset.opinion) { const o = JSON.parse(caja.dataset.opinion); pintar(o, false); res.querySelector('.suave').textContent = `Comentario propuesto: «${o.r.comentario}». La IA puede equivocarse: las estrellas las pones tú.`; }
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const antes = res.innerHTML;
        res.innerHTML = '<p class="mr-jia-pensando">🤖 Pensando<span class="mr-puntos"><i>.</i><i>.</i><i>.</i></span></p>';
        try {
          const r = await (await fetch('/Juegos/Marrones/Jueces?handler=Opinion', { method: 'POST',
            headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() },
            body: JSON.stringify({ u: +caja.dataset.u, m: caja.dataset.m, tipo: caja.dataset.tipo, otra: !!btn.dataset.otra }) })).json();
          if (r.opinion) pintar(r.opinion, true);
          else res.innerHTML = antes + `<p class="mr-res mal">${esc(r.error ?? 'No ha salido.')}</p>`;
        } catch { res.innerHTML = antes + '<p class="mr-res mal">No ha salido. ¿Hay conexión?</p>'; }
        btn.disabled = false;
      });
    });
  }

  return { portada, jugar, repaso, liante, entregas, jueces };
})();
