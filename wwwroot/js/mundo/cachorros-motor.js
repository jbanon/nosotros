// «Los cachorros de Briska» (Briska por el mundo · Reino Unido): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.CachorrosMotor) y en node (tools/mundo/cachorros-sim.js); Services/CachorrosLondres.cs las repite para comprobar cada
// solución. Los cachorros salen de una cesta y andan solos; no hay reloj de dedos: se puede dar órdenes en pausa.
// Filas: '#' tierra, 'X' piedra, '.' aire, '~' agua, 'E' la cesta, 'H' casa. Fuera del dibujo es piedra; por abajo, agua.
// Órdenes: S sentarse (frena a los demás; otra vez, se levanta), D escarbar hacia abajo, R roer de frente, E escalera de tres
// peldaños, P paraguas, G el «¡guau!» de Briska (todos los que andan dan la vuelta). Una caída de más de 4 casillas sin paraguas
// no se aguanta: el cachorro se vuelve a la cesta llorando (cuenta como perdido).
(function (raiz) {
  const AJ = { CAIDA: 4, PELDANOS: 3, CADA: 7, TOPE: 900, PUNTOS_CACHORRO: 100, PUNTOS_ORDEN: 20 };
  const ORDENES = ['S', 'D', 'R', 'E', 'P', 'G'];

  function crear(nivel) {
    const g = nivel.filas.map(f => f.split('')), h = g.length, w = g[0].length;
    let cesta = null;
    g.forEach((f, y) => f.forEach((c, x) => { if (c === 'E') { cesta = { x, y }; g[y][x] = '.'; } }));
    return { nivel, g, w, h, cesta, t: 0, perros: [], salidos: 0, salvados: 0, perdidos: 0, quedan: { S: 0, D: 0, R: 0, E: 0, P: 0, G: 0, ...nivel.ordenes }, hechas: [], fin: false, ev: [] };
  }
  const celda = (st, x, y) => y >= st.h ? '~' : (x < 0 || x >= st.w || y < 0) ? 'X' : st.g[y][x];
  const solida = (st, x, y) => { const c = celda(st, x, y); return c === '#' || c === 'X' || c === '='; };
  const roible = (st, x, y) => { const c = celda(st, x, y); return c === '#' || c === '='; };
  const activo = p => p.e !== 'casa' && p.e !== 'fuera';

  /** ¿Se le puede dar esta orden a este cachorro ahora? */
  function puede(st, i, k) {
    const p = st.perros[i]; if (st.fin) return false;
    if (k === 'G') return st.quedan.G > 0;
    if (!p || !activo(p)) return false;
    if (k === 'S' && p.e === 'sentado') return true;
    if (!(st.quedan[k] > 0)) return false;
    if (k === 'P') return !p.paraguas;
    if (k === 'E' && p.e === 'escalera') return true;   // alargar la que está poniendo
    if (p.e !== 'anda' && p.e !== 'sentado') return false;
    if (k === 'S') return !st.perros.some(q => q !== p && q.e === 'sentado' && q.x === p.x && q.y === p.y);
    if (k === 'D') return roible(st, p.x, p.y + 1);
    return true;
  }
  /** Da una orden (antes del paso `t`). Se apunta para que el servidor pueda rehacer la partida. */
  function ordena(st, i, k) {
    if (!puede(st, i, k)) return false;
    st.hechas.push([st.t, k === 'G' ? 0 : i, k]);
    if (k === 'G') { st.quedan.G--; for (const p of st.perros) if (p.e === 'anda') p.d = -p.d; return true; }
    const p = st.perros[i];
    if (k === 'S' && p.e === 'sentado') { p.e = 'anda'; return true; }
    st.quedan[k]--;
    if (k === 'E' && p.e === 'escalera') { p.pasos += AJ.PELDANOS; return true; }
    if (k === 'P') p.paraguas = true;
    else if (k === 'S') p.e = 'sentado';
    else { p.e = k === 'D' ? 'escarba' : k === 'R' ? 'roe' : 'escalera'; p.n = 0; p.pasos = AJ.PELDANOS; p.espera = 0; }
    return true;
  }
  const pierde = (st, p, como) => { p.e = 'fuera'; st.perdidos++; st.ev.push({ k: como, x: p.x, y: p.y }); };

  function mueve(st, p) {
    if (celda(st, p.x, p.y) === '~') return pierde(st, p, 'chof');
    if (celda(st, p.x, p.y) === 'H') { p.e = 'casa'; st.salvados++; st.ev.push({ k: 'casa', x: p.x, y: p.y }); return; }
    if (!solida(st, p.x, p.y + 1)) {
      if (p.e !== 'cae') { p.e = 'cae'; p.caida = 0; p.espera = 0; }
      if (p.paraguas && (p.espera ^= 1)) return;   // con paraguas baja la mitad de deprisa
      p.y++; p.caida++;
      if (celda(st, p.x, p.y) === '~') return pierde(st, p, 'chof');
      return;
    }
    if (p.e === 'cae') { p.e = 'anda'; if (p.caida > AJ.CAIDA && !p.paraguas) return pierde(st, p, 'porrazo'); return; }
    if (p.e === 'sentado') return;
    if (p.e === 'escarba') {
      if (!roible(st, p.x, p.y + 1)) { p.e = 'anda'; return; }
      if ((p.espera ^= 1)) return;
      st.g[p.y + 1][p.x] = '.'; p.y++; st.ev.push({ k: 'escarba', x: p.x, y: p.y });
      return;
    }
    const x = p.x + p.d;
    if (p.e === 'roe') {
      if (roible(st, x, p.y)) { if ((p.espera ^= 1)) return; st.g[p.y][x] = '.'; p.x = x; p.n++; st.ev.push({ k: 'roe', x, y: p.y }); return; }
      if (p.n > 0 || celda(st, x, p.y) === 'X') p.e = 'anda';   // acabó el túnel, o topa con piedra
    }
    if (p.e === 'escalera') {
      if ((p.espera ^= 1)) return;
      if (celda(st, x, p.y) !== 'H' && !solida(st, x, p.y - 1) && !solida(st, p.x, p.y - 1)) {
        if (!solida(st, x, p.y)) { st.g[p.y][x] = '='; st.ev.push({ k: 'peldano', x, y: p.y }); }
        p.x = x; p.y--; if (--p.pasos <= 0) p.e = 'anda';
        return;
      }
      p.e = 'anda';
    }
    const tope = st.perros.some(q => q !== p && q.e === 'sentado' && q.x === x && q.y === p.y);
    if (tope) p.d = -p.d;
    else if (!solida(st, x, p.y)) p.x = x;
    else if (!solida(st, x, p.y - 1) && !solida(st, p.x, p.y - 1)) { p.x = x; p.y--; }   // sube un escalón
    else p.d = -p.d;
  }
  function paso(st) {
    st.ev = [];
    if (st.fin) return st;
    if (st.salidos < st.nivel.cachorros && st.t % (st.nivel.cada || AJ.CADA) === 0) { st.perros.push({ x: st.cesta.x, y: st.cesta.y, d: st.nivel.mira || 1, e: 'anda', paraguas: false }); st.salidos++; st.ev.push({ k: 'sale', x: st.cesta.x, y: st.cesta.y }); }
    for (const p of st.perros) if (activo(p)) mueve(st, p);
    st.t++;
    if ((st.salidos === st.nivel.cachorros && !st.perros.some(activo)) || st.t >= AJ.TOPE) termina(st);
    return st;
  }
  function termina(st) { if (!st.fin) { st.fin = true; st.ev.push({ k: 'fin' }); } }
  const ganado = st => st.salvados >= st.nivel.meta;
  /** Puntos de un nivel superado: los que llegan a casa y las órdenes que no se han gastado. */
  const puntos = st => ganado(st) ? st.salvados * AJ.PUNTOS_CACHORRO + Object.values(st.quedan).reduce((a, b) => a + b, 0) * AJ.PUNTOS_ORDEN : 0;

  const api = { AJ, ORDENES, crear, puede, ordena, paso, termina, ganado, puntos, celda, solida };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CachorrosMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
