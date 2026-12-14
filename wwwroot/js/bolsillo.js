// Briska de bolsillo: mascota virtual en una caseta con pantalla de cristal líquido de 48×32 puntos.
// Diseño y dibujos propios. Toda la simulación va aquí, minuto a minuto y con semilla: al abrir la página se calcula lo
// que ha pasado desde la última vez (hambre, ánimo, cacas, sueño, enfermar, crecer). El servidor solo guarda el estado.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('bz-datos').textContent);
  const W = 48, H = 32, MIN = 60000, HORA = 60 * MIN, DIA = 24 * HORA;
  const TICK = 125;   // ms por fotograma

  // ---------- Hora y calendario: los pone el servidor (Services/CicloBriska.cs), no el reloj ni la zona del móvil ----------
  let C = D.ciclo, desfase = C.ahora - Date.now();
  const ahora = () => Date.now() + desfase;
  const ponerCiclo = c => { C = c; desfase = c.ahora - Date.now(); };
  /** La semana (de lunes a domingo) en la que cae t: {n, nace, dias, tope, fin}. */
  const semanaDe = t => { let w = C.semanas[0]; for (const x of C.semanas) if (t >= x.nace - 17 * HORA) w = x; return w; };
  function minutoDelDia(t) {
    let off = C.husos[0][1]; for (const [d, o] of C.husos) if (t >= d) off = o;
    return Math.floor((t + off) / MIN) % 1440;
  }
  const VERSION = 2;                      // estado con ciclo semanal; la 1 es la de las Briskas de 11 días
  const nueva = e => (e?.v || 1) >= VERSION;

  // ---------- Ajustes ----------
  const AJ1 = {                           // las de antes (hornada 1): acaban su vida con estas reglas
    fin: { bebe: 4 * HORA, cachorro: 2 * DIA, joven: 5 * DIA },   // edad a la que acaba cada fase
    vida: 11 * DIA,                       // a esta edad se despide (se gradúa o se va al campo)
    hambre: { bebe: 30, cachorro: 60, joven: 90, adulta: 120 },  // minutos despierta por cada corazón que pierde
    animo: { bebe: 35, cachorro: 70, joven: 100, adulta: 140 },
    caca: { bebe: 60, cachorro: 150, joven: 180, adulta: 220 },
    sueno: { bebe: [20, 0, 8, 0], cachorro: [20, 30, 8, 0], joven: [21, 30, 8, 0], adulta: [22, 0, 8, 30] },
    aviso: 15 * MIN,                      // llamada sin atender en este tiempo = descuido
    abandono: 12 * 60,                    // minutos despierta con hambre o ánimo a cero → se va con la abuela
    enfermaMax: DIA,
    capricho: [200, 420],                 // minutos despierta entre caprichos
    peso: { bebe: 3, cachorro: 9, joven: 18, adulta: 28 },
  };
  const AJ2 = {                           // ciclo semanal: pensado para 3 o 4 ratos al día, con colegio por la mañana
    ...AJ1,
    bebeMin: 4 * HORA,                    // aunque nazca tarde, es bebé al menos este rato
    hambre: { bebe: 40, cachorro: 100, joven: 120, adulta: 130 },
    animo: { bebe: 45, cachorro: 110, joven: 130, adulta: 150 },
    avisoLuz: 2 * HORA,                   // para apagarle la luz hay más margen
    avisoCapricho: 4 * HORA,              // los caprichos esperan a que llegues
    capricho: [180, 320],
    abandono: 16 * 60,
  };
  const aj = () => nueva(S) ? AJ2 : AJ1;
  // ---------- Hornadas: cada semana, una gracia nueva. Se acumulan: quien críe una Briska esa semana las tiene todas ----------
  // n: número de semana común a toda la casa (la 2 es la del 14 de diciembre de 2026). pista: lo que se cuenta al despedir a la anterior.
  // Para añadir una: ponerle nombre aquí y preguntar por ella en el código con tiene(n).
  const HORNADAS = [
    { n: 1, nombre: 'Briska de las de antes' },
    { n: 2, nombre: 'Briska en color', pista: 'dicen que la próxima Briska no cabe en blanco y negro 🎨' },
    { n: 3, pista: 'dicen que la próxima Briska viene con muchas ganas de aprender 🎓' },
  ];
  const hornadaDe = e => !nueva(e) ? 1 : e.fase === 'huevo' ? semanaDe(e.nace).n : e.cal?.n || 2;
  const tiene = (n, e = S) => hornadaDe(e) >= n;
  const FASES = { bebe: 'Bebé', cachorro: 'Cachorro', joven: 'Joven' };
  const FORMAS = { guia: 'Perra guía', modelo: 'Briska modelo', glotona: 'Briska glotona', trasto: 'Briska trasto' };
  const FINES = { gradua: '🎓 Graduada', campo: '🏡 En la casita del campo', abuela: '🧳 Con la abuela' };

  // ---------- Dibujos (‘#’ encendido, ‘-’ apagado a la fuerza, ‘.’ transparente). Todos miran a la derecha ----------
  const sp = filas => { const w = Math.max(...filas.map(f => f.length)); return filas.map(f => f.padEnd(w, '.')); };
  const unir = (base, otro, dx, dy) => {   // pone «otro» encima de «base» desplazado (puede crecer por arriba o la derecha)
    const top = Math.min(0, dy), w = Math.max(base[0].length, dx + otro[0].length), h = Math.max(base.length, dy + otro.length) - top;
    const g = Array.from({ length: h }, () => Array(w).fill('.'));
    base.forEach((f, y) => [...f].forEach((c, x) => { if (c !== '.') g[y - top][x] = c; }));
    otro.forEach((f, y) => [...f].forEach((c, x) => { if (c !== '.') g[y + dy - top][x + dx] = c; }));
    return g.map(f => f.join(''));
  };
  const SP = {
    huevo: sp([
      '....####....',
      '..##....##..',
      '.#........#.',
      '.#..##....#.',
      '#...##.....#',
      '#.......#..#',
      '#......###.#',
      '#.......#..#',
      '#..#.......#',
      '#.###......#',
      '.#.#......#.',
      '.#........#.',
      '..##....##..',
      '....####....']),
    grieta1: sp(['.#.#', '#.#.']),
    grieta2: sp(['.#.#.#.#.#', '#.#.#.#.#.']),
    cama: sp([
      '#....................#',
      '##..................##',
      '######################',
      '.####################.']),
    bebe: sp([
      '....######....',
      '..##########..',
      '.############.',
      '###-######-###',
      '###-#-##-#-###',
      '###-#-##-#-###',
      '###-######-###',
      '.##-##--##-##.',
      '....#-##-#....',
      '....######....',
      '...##....##...']),
    bebe2: sp([
      '..............',
      '....######....',
      '..##########..',
      '.############.',
      '###-######-###',
      '###-######-###',
      '###-#-##-#-###',
      '###-######-###',
      '.##-##--##-##.',
      '....######....',
      '..##......##..']),
    bebeZz: sp([
      '....######....',
      '..##########..',
      '.############.',
      '###-######-###',
      '###-######-###',
      '###-#-##-#-###',
      '###-######-###',
      '.##-##--##-##.',
      '...########...',
      '..##########..',
      '..##########..']),
    cach: sp([
      '..........####..',
      '.........######.',
      '.........#-#-###',
      '.........#-#####',
      '##.......#-####.',
      '.##...#########.',
      '..############..',
      '..###########...',
      '..###########...',
      '...##.....##....',
      '...##.....##....']),
    cach2: sp([
      '..........####..',
      '.........######.',
      '.........#-#-###',
      '.........#-#####',
      '.........#-####.',
      '###...#########.',
      '..############..',
      '..###########...',
      '..###########...',
      '..#..#...#..#...',
      '.#....#.#....#..']),
    cachZz: sp([
      '........####..',
      '.......######.',
      '.......#-####.',
      '#......#-#####',
      '.###########-.',
      '..############',
      '..############']),
    adulta: sp([
      '...............####...',
      '..............######..',
      '.............########.',
      '.............##-#-####',
      '##...........##-######',
      '.##..........##-####..',
      '..###########-#####...',
      '...################...',
      '...################...',
      '...###############....',
      '....#############.....',
      '....##.##....##.##....',
      '....##.##....##.##....',
      '....##.##....##.##....']),
    adulta2: sp([
      '...............####...',
      '..............######..',
      '.............########.',
      '.............##-#-####',
      '.............##-######',
      '###..........##-####..',
      '..###########-#####...',
      '...################...',
      '...################...',
      '...###############....',
      '....#############.....',
      '...##..##...##..##....',
      '..##....##.##....##...',
      '..##....##.##....##...']),
    adultaZz: sp([
      '..............####....',
      '.............######...',
      '.............##-####..',
      '##...........##-######',
      '.###########-##-####..',
      '..##################..',
      '..###################.',
      '..####################']),
    // detalles de cada forma adulta
    arnes: sp(['#######', '#.....#', '#.....#']),
    lazo: sp(['##.##', '.###.', '##.##']),
    zapatilla: sp(['.####.', '#....#', '.####.']),
    caca: sp(['..#...', '.##...', '.####.', '######']),
    humo: sp(['#..#', '.#..', '#..#']),
    corazon: sp(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']),
    corazonV: sp(['.##.##.', '#..#..#', '#.....#', '.#...#.', '..#.#..', '...#...']),
    corazonP: sp(['.#.#.', '#####', '.###.', '..#..']),
    pienso: sp(['.#.#.#.#.', '#########', '.#######.', '..#####..']),
    hueso: sp(['##.....##', '.#######.', '.#######.', '##.....##']),
    pastilla: sp(['.######.', '####...#', '####...#', '.######.']),
    termo: sp(['.#.', '#.#', '#.#', '#.#', '###', '###', '.#.']),
    pelota: sp(['.##.', '####', '####', '.##.']),
    casita: sp([
      '.......##.......',
      '......####......',
      '.....######.....',
      '....########....',
      '...##########...',
      '..############..',
      '.##############.',
      '################',
      '.#............#.',
      '.#.##......##.#.',
      '.#.##..##..##.#.',
      '.#.....##.....#.',
      '.#.....##.....#.',
      '.##############.']),
    maleta: sp(['...###...', '...#.#...', '#########', '#.......#', '#########', '#.......#', '#########']),
    medalla: sp(['#.....#', '.#...#.', '..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..']),
    brillo: sp(['.#.', '#.#', '.#.']),
    exclama: sp(['#', '#', '#', '.', '#']),
  };
  SP.joven = SP.adulta.filter((_, i) => i !== 9);
  SP.joven2 = SP.adulta2.filter((_, i) => i !== 9);
  SP.glotona = sp([...SP.adulta.slice(0, 10), '...################...', '...################...', '....##############....', '....##.##....##.##....', '....##.##....##.##....']);
  SP.glotona2 = sp([...SP.adulta2.slice(0, 10), '...################...', '...################...', '....##############....', '...##..##...##..##....', '..##....##.##....##...']);
  SP.guia = unir(SP.adulta, SP.arnes, 6, 3); SP.guia2 = unir(SP.adulta2, SP.arnes, 6, 3);
  SP.modelo = unir(SP.adulta, SP.lazo, 14, -3); SP.modelo2 = unir(SP.adulta2, SP.lazo, 14, -3);
  SP.trasto = unir(SP.adulta, SP.zapatilla, 19, 4); SP.trasto2 = unir(SP.adulta2, SP.zapatilla, 19, 4);

  SP.huevoA = SP.huevo.slice(0, 7); SP.huevoB = SP.huevo.slice(7);

  // ---------- En color (desde la hornada 2): los mismos dibujos, del mismo tamaño; cada letra es un color de PAL ----------
  const PAL = {
    k: '#17181f', h: '#66749a', s: '#3b435a', o: '#ffc861', n: '#8d98b5', r: '#e0263c', R: '#a81528', l: '#ff8fa3', y: '#ffd23f',
    a: '#e08a00', m: '#7a4a28', t: '#b5713c', q: '#f7e3bd', w: '#ffffff', b: '#3d8fe0', g: '#2f9e5b', G: '#1f7a45', P: '#c9e23c',
    v: '#ff5d9e', d: '#4d7fd6', D: '#3560ad', c: '#6b4120', e: '#8a9a5b', x: '#b9a58c', z: '#a9b8e6', u: '#fffaf0', Y: '#fff0b0',
  };
  const ADULTA = ['...............khhk...', '..............kkkkkk..', '.............kkkkkkkk.', '.............kkskokkkk', 'kk...........kkskkkkkn', '.kk..........kkskkll..',
    '..kkhhhhhkkkksrryrr...', '...kkkkkkkkkkkkkkkk...', '...kkkkkkkkkkkkkkkk...', '...kkkkkkkkkkkkkkk....', '....kkkkkkkkkkkkk.....'];
  const PATAS = ['....kk.ss....kk.ss....', '....kk.ss....kk.ss....', '....kk.ss....kk.ss....'], PASO = ['...kk..ss...kk..ss....', '..kk....ss.kk....ss...', '..kk....ss.kk....ss...'];
  const ANDA = [...ADULTA.slice(0, 4), '.............kkskkkkkn', 'kkk..........kkskkll..', ...ADULTA.slice(6)];
  const BARRIGA = ['...kkkkkkkkkkkkkkkk...', '...kkkkkkkkkkkkkkkk...', '....kkkkkkkkkkkkkk....'];
  const SC = {
    huevo: ['....mmmm....', '..mmuuuumm..', '.muuuuuuuum.', '.muurruuuum.', 'muuurruuuuum', 'muuuuuuuguum', 'muuuuuugggum', 'muuuuuuuguum', 'muuruuuuuuum', 'murrruuuuuum', '.muruuuuuum.', '.muuuuuuuum.', '..mmuuuumm..', '....mmmm....'],
    cama: ['d....................d', 'dd..................dd', 'dddddddddddddddddddddd', '.DDDDDDDDDDDDDDDDDDDD.'],
    bebe: ['....kkhhkk....', '..kkkhhkkkkk..', '.kkkkkkkkkkkk.', 'kkkskkkkkkskkk', 'kkkskwkkwkskkk', 'kkkskokkokskkk', 'kkkskkkkkkskkk', '.kkskknnkkskk.', '....kkllkk....', '....rrryrr....', '...kk....kk...'],
    bebe2: ['..............', '....kkhhkk....', '..kkkhhkkkkk..', '.kkkkkkkkkkkk.', 'kkkskkkkkkskkk', 'kkkskkkkkkskkk', 'kkkskokkokskkk', 'kkkskkkkkkskkk', '.kkskknnkkskk.', '....rrryrr....', '..kk......kk..'],
    bebeZz: ['....kkhhkk....', '..kkkhhkkkkk..', '.kkkkkkkkkkkk.', 'kkkskkkkkkskkk', 'kkkskkkkkkskkk', 'kkksknkknkskkk', 'kkkskkkkkkskkk', '.kkskknnkkskk.', '...rrrryrrr...', '..kkkkkkkkkk..', '..kkkkkkkkkk..'],
    cach: ['..........khhk..', '.........kkkkkk.', '.........kskokkk', '.........kskkkkn', 'kk.......kskkll.', '.kk...kkkrryrkk.', '..kkhhhhkkkkkk..', '..kkkkkkkkkkk...', '..kkkkkkkkkkk...', '...kk.....kk....', '...kk.....kk....'],
    cach2: ['..........khhk..', '.........kkkkkk.', '.........kskokkk', '.........kskkkkn', '.........kskkll.', 'kkk...kkkrryrkk.', '..kkhhhhkkkkkk..', '..kkkkkkkkkkk...', '..kkkkkkkkkkk...', '..k..s...k..s...', '.k....s.k....s..'],
    cachZz: ['........khhk..', '.......kkkkkk.', '.......ksknnk.', 'k......kskkkkn', '.kkhhhkrryrks.', '..kkkkkkkkkkkk', '..kkkkkkkkkkkk'],
    adulta: [...ADULTA, ...PATAS], adulta2: [...ANDA, ...PASO],
    joven: [...ADULTA.filter((_, i) => i !== 9), ...PATAS], joven2: [...ANDA.filter((_, i) => i !== 9), ...PASO],
    glotona: [...ADULTA.slice(0, 10), ...BARRIGA, ...PATAS.slice(1)], glotona2: [...ANDA.slice(0, 10), ...BARRIGA, ...PASO.slice(0, 2)],
    adultaZz: ['..............khhk....', '.............kkkkkk...', '.............kksknnk..', 'kk...........kkskkkkkn', '.kkkhhhhhkkkskkskkkk..', '..kkkkkkkkkkkrrryrkk..', '..kkkkkkkkkkkkkkkkkkk.', '..kkkkkkkkkkkkkkkkkkkk'],
    arnes: ['yyyyyyy', 'y.....y', 'y.....y'], lazo: ['vv.vv', '.vRv.', 'vv.vv'], zapatilla: ['.bbbb.', 'bwwwwb', '.bbbb.'],
    caca: ['..c...', '.cc...', '.cctc.', 'cccccc'],
    pienso: ['.c.c.c.c.', 'bbbbbbbbb', '.bbbbbbb.', '..bbbbb..'],
    pastilla: ['.rrrwww.', 'rrrrwwww', 'rrrrwwww', '.rrrwww.'],
    termo: ['.m.', 'mwm', 'mwm', 'mrm', 'rrr', 'rrr', '.r.'],
    pelota: ['.PP.', 'PuPP', 'PPuP', '.PP.'],
    casita: ['.......rr.......', '......rrrr......', '.....rrrrrr.....', '....rrrrrrrr....', '...rrrrrrrrrr...', '..rrrrrrrrrrrr..', '.rrrrrrrrrrrrrr.', 'RRRRRRRRRRRRRRRR', '.mqqqqqqqqqqqqm.',
      '.mqbbqqqqqqbbqm.', '.mqbbqqmmqqbbqm.', '.mqqqqqmmqqqqqm.', '.mqqqqqmmqqqqqm.', '.mmmmmmmmmmmmmm.'],
    maleta: ['...mmm...', '...m.m...', 'ttttttttt', 'tqqqqqqqt', 'mmmmmmmmm', 'tqqqqqqqt', 'ttttttttt'],
    medalla: ['r.....r', '.r...r.', '..aaa..', '.ayyya.', 'ayyayya', 'ayaaaya', 'ayyayya', '.ayyya.', '..aaa..'],
  };
  SC.guia = unir(SC.adulta, SC.arnes, 6, 3); SC.guia2 = unir(SC.adulta2, SC.arnes, 6, 3);
  SC.modelo = unir(SC.adulta, SC.lazo, 14, -3); SC.modelo2 = unir(SC.adulta2, SC.lazo, 14, -3);
  SC.trasto = unir(SC.adulta, SC.zapatilla, 19, 4); SC.trasto2 = unir(SC.adulta2, SC.zapatilla, 19, 4);
  SC.huevoA = SC.huevo.slice(0, 7); SC.huevoB = SC.huevo.slice(7);
  const enColor = new Map(Object.keys(SC).map(n => [SP[n], SC[n]]));
  // los de un solo color
  const UNICO = new Map(Object.entries({ grieta1: 'm', grieta2: 'm', humo: 'e', corazon: 'r', corazonV: 'x', corazonP: 'r', hueso: 'u', brillo: 'a', exclama: 'r' }).map(([n, c]) => [SP[n], c]));
  // con un borde alrededor para que se distingan: Briska (claro, que es negra), las cacas y lo que es blanco
  const PERRAS = new Set(['bebe', 'cach', 'joven', 'adulta', 'guia', 'modelo', 'glotona', 'trasto'].flatMap(n => [SP[n], SP[n + '2'], SP[n + 'Zz']]).filter(Boolean));
  const BORDE = new Map([[SP.caca, 'u'], [SP.hueso, 'm'], [SP.pastilla, 'm']]);
  const GORRO = ['wwrrrr...', 'wwrrrrrr.', '..rrrrrrr', '.wwwwwwww'];
  const CABEZA = { bebe: [2, 0], cachorro: [7, 0], joven: [12, 0], adulta: [12, 0], modelo: [12, 3] };   // dónde va el gorro

  // Letra de 3×5
  const FUENTE = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', 'Ñ': '111000110101101',
    O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110',
    T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111',
    3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
    8: '111101111101111', 9: '111101111001110', '!': '010010010000010', '¡': '010000010010010', '?': '110001010000010',
    ':': '000010000010000', '.': '000000000000010', '/': '001001010100100', '-': '000000111000000', '+': '000010111010000',
    '>': '100010001010100', ' ': '000000000000000',
  };

  // ---------- Pantalla ----------
  const buf = new Uint8Array(W * H);
  let antes = '';
  const limpiar = () => buf.fill(0);
  // buf guarda 0 (nada: se ve el fondo), 1 (tinta) o el código de una letra de PAL; en la pantalla verde todo lo que no es 0 es tinta
  const punto = (x, y, v = 1) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = typeof v === 'string' ? v.charCodeAt(0) : v; };
  let color = false, oscura = false;   // pantalla en color, y habitación con la luz apagada
  const llenar = (x, y, w, h, v = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) punto(x + i, y + j, v); };
  function dib(s, x, y, flip = false, inv = false) {
    const w = s[0].length;
    if (color) {
      const t = enColor.get(s) || s, uno = UNICO.get(s) || 1, borde = PERRAS.has(s) ? (oscura ? 'z' : 'u') : BORDE.get(s), hay = (i, j) => t[j]?.[flip ? w - 1 - i : i] || '.';
      for (let j = -1; j <= t.length; j++) for (let i = -1; i <= w; i++) {
        const c = hay(i, j);
        if (c !== '.') punto(x + i, y + j, c === '#' ? uno : c === '-' ? 0 : c);
        else if (borde && (hay(i - 1, j) !== '.' || hay(i + 1, j) !== '.' || hay(i, j - 1) !== '.' || hay(i, j + 1) !== '.')) punto(x + i, y + j, borde);
      }
      return;
    }
    s.forEach((f, j) => { for (let i = 0; i < w; i++) { const c = f[flip ? w - 1 - i : i]; if (c === '#') punto(x + i, y + j, inv ? 0 : 1); else if (c === '-') punto(x + i, y + j, inv ? 1 : 0); } });
  }
  const plano = s => s.normalize('NFD').replace(/Ñ/g, 'Ñ').replace(/[̀-ͯ]/g, '');
  function texto(s, x, y, v = 1) {
    [...plano(String(s).toUpperCase())].forEach((c, k) => {
      const g = FUENTE[c] || FUENTE['?'];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') punto(x + k * 4 + i, y + j, v);
    });
  }
  const centrado = (s, y, v = 1) => texto(s, Math.floor((W - (String(s).length * 4 - 1)) / 2), y, v);

  const cv = $('bz-lcd'), cx = cv.getContext('2d');
  const COL = { fondo: '#b4c29c', fantasma: 'rgba(30,44,32,.065)', sombra: 'rgba(30,44,32,.2)', tinta: '#1d2a20' };
  let P = 6, dpr = 1;
  function medir() {
    const w = cv.parentElement.clientWidth; if (!w) return;
    dpr = window.devicePixelRatio || 1; P = w / W;
    cv.width = Math.round(w * dpr); cv.height = Math.round(P * H * dpr); cv.style.height = P * H + 'px';
    antes = '';
  }
  // ---------- La habitación (en color): ventana con la hora que es, nieve y, en Navidad, el árbol ----------
  const CIELOS = { noche: ['#141c42', '#26315f'], alba: ['#f7a08a', '#ffd9a0'], dia: ['#6fbdf0', '#c4e6fa'], tarde: ['#e8654f', '#ffb562'] };
  const enMadrid = t => { let off = C.husos[0][1]; for (const [d, o] of C.husos) if (t >= d) off = o; return new Date(t + off); };
  function momento(t) {   // amanece entre las 6:45 (verano) y las 8:30 (invierno); anochece entre las 21:45 y las 17:50
    const d = enMadrid(t), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    const v = (1 - Math.cos(2 * Math.PI * (d.getUTCMonth() * 30.4 + d.getUTCDate() + 10) / 365)) / 2, sale = 510 - 105 * v, cae = 1070 + 235 * v;
    return m < sale - 40 || m >= cae + 40 ? 'noche' : m < sale + 40 ? 'alba' : m < cae - 50 ? 'dia' : 'tarde';
  }
  const esNavidad = () => { const d = enMadrid(ahora()), m = d.getUTCMonth(), n = d.getUTCDate(); return m === 11 || (m === 0 && n <= 7); };
  const esInvierno = () => [11, 0, 1].includes(enMadrid(ahora()).getUTCMonth());
  const fondo = Array(W * H).fill('');
  const PANEL = '#fff1d6', DE_CERCA = new Set(['menuComer', 'estado']);
  function decorado() {
    if (DE_CERCA.has(escena.tipo) || (S.fase === 'fin' && escena.tipo === 'casa')) { fondo.fill(PANEL); return; }
    const pon = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H) fondo[j * W + i] = c; };
    const o = oscura, hora = momento(ahora()), [arriba, abajo] = CIELOS[hora];
    pon(0, 0, W, 24, o ? '#232a4a' : hora === 'noche' ? '#f0d3a2' : '#f9e6c4');
    for (let x = 3; x < W; x += 6) pon(x, 0, 1, 23, o ? '#27305a' : hora === 'noche' ? '#ebca95' : '#f4dcb3');
    pon(0, 23, W, 1, o ? '#394272' : '#fff8e8'); pon(0, 24, W, 8, o ? '#30284a' : '#cf9560');
    pon(0, 27, W, 1, o ? '#282140' : '#bd8350'); pon(0, 31, W, 1, o ? '#282140' : '#bd8350');
    // ventana
    pon(7, 1, 20, 13, o ? '#4a4470' : '#8a5a34'); pon(8, 2, 18, 11, arriba); pon(8, 7, 18, 6, abajo);
    if (hora === 'noche') { [[10, 3], [14, 5], [19, 3], [12, 8], [23, 6]].forEach(([x, y], i) => { if (((k >> 3) + i) % 5) pon(x, y, 1, 1, '#fff6c8'); }); pon(21, 3, 3, 3, '#fff3c4'); pon(21, 3, 1, 1, arriba); }
    else { const y = hora === 'dia' ? 3 : 8; pon(21, y, 3, 3, hora === 'dia' ? '#ffe45c' : '#fff0a0'); }
    const nieva = esInvierno();
    pon(8, 12, 18, 1, nieva ? '#f4f8ff' : '#5fae5a'); pon(9, 11, 6, 1, nieva ? '#f4f8ff' : '#5fae5a'); pon(18, 11, 5, 1, nieva ? '#e3ebfa' : '#4f9c4c');
    if (nieva) for (let i = 0; i < 9; i++) pon(8 + (i * 7 + ((k >> 3) + i) % 2) % 18, 2 + ((k >> 2) + i * 5) % 10, 1, 1, '#ffffff');
    pon(16, 2, 1, 11, o ? '#4a4470' : '#8a5a34'); pon(6, 14, 22, 1, o ? '#5a5384' : '#a56f43');
    if (esNavidad()) {   // el árbol
      const v1 = o ? '#1d5a44' : '#2f9e5b', v2 = o ? '#174a3a' : '#258349';
      pon(39, 24, 3, 3, o ? '#4a3550' : '#7a4a28');
      for (let y = 0; y < 17; y++) { const a = y < 5 ? y : y < 11 ? y - 3 : y - 8; pon(40 - a, 7 + y, a * 2 + 1, 1, y === 4 || y === 10 || y === 16 ? v2 : v1); }
      pon(40, 5, 1, 3, '#ffd23f'); pon(39, 6, 3, 1, '#ffd23f');
      [[40, 10], [38, 14], [42, 13], [41, 17], [36, 22], [39, 20], [44, 22], [42, 21]].forEach(([x, y], i) => pon(x, y, 1, 1, ((k >> 3) + i) % 3 ? ['#ff4d5e', '#ffd23f', '#6fc3ff', '#ff8fd0'][i % 4] : '#fff6d8'));
    }
  }
  const PALC = []; for (const c in PAL) PALC[c.charCodeAt(0)] = PAL[c];
  function pintarColor() {
    decorado(); PALC[1] = oscura ? '#eef2ff' : '#33261b';
    const px = fondo.map((f, i) => PALC[buf[i]] || f), clave = px.join(''); if (clave === antes) return; antes = clave;
    const p = P * dpr, b = i => Math.round(i * p);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { cx.fillStyle = px[y * W + x]; cx.fillRect(b(x), b(y), b(x + 1) - b(x), b(y + 1) - b(y)); }
    cx.fillStyle = 'rgba(20,16,40,.06)';   // la rejilla de los píxeles, muy suave
    const g = Math.max(1, Math.round(p * .08));
    for (let x = 1; x < W; x++) cx.fillRect(b(x), 0, g, cv.height);
    for (let y = 1; y < H; y++) cx.fillRect(0, b(y), cv.width, g);
  }
  function pintar() {
    if (color) { pintarColor(); return; }
    const clave = buf.join(''); if (clave === antes) return; antes = clave;
    const p = P * dpr, g = Math.max(1, p * .13), s = Math.max(1, p * .16), t = p - g;
    cx.fillStyle = COL.fondo; cx.fillRect(0, 0, cv.width, cv.height);
    cx.fillStyle = COL.fantasma;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cx.fillRect(x * p + g / 2, y * p + g / 2, t, t);
    cx.fillStyle = COL.sombra;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[y * W + x]) cx.fillRect(x * p + g / 2 + s, y * p + g / 2 + s, t, t);
    cx.fillStyle = COL.tinta;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[y * W + x]) cx.fillRect(x * p + g / 2, y * p + g / 2, t, t);
  }

  // ---------- Estado y simulación ----------
  let S = D.estado || null;
  let rev = D.rev || 0;

  function rnd() {   // mulberry32 sobre S.seed: dos móviles con el mismo estado calculan lo mismo
    let t = (S.seed = (S.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const rango = ([a, b]) => Math.round(a + rnd() * (b - a));
  function aDormir(fase, ms) {
    const [h1, m1, h2, m2] = AJ1.sueno[fase] || AJ1.sueno.adulta, x = minutoDelDia(ms);
    const a = h1 * 60 + m1, b = h2 * 60 + m2;
    return a > b ? (x >= a || x < b) : (x >= a && x < b);
  }
  function faseEn(t) {
    if (nueva(S)) {
      const d = S.cal.dias;
      return t < Math.max(d[0], S.nace + AJ2.bebeMin) ? 'bebe' : t < d[2] ? 'cachorro' : t < d[4] ? 'joven' : 'adulta';
    }
    const e = t - S.nace;
    return e < AJ1.fin.bebe ? 'bebe' : e < AJ1.fin.cachorro ? 'cachorro' : e < AJ1.fin.joven ? 'joven' : 'adulta';
  }
  /** Cuándo se despide: el domingo a las 19:00; las de antes, a los 11 días o el domingo del estreno, lo que llegue primero. */
  const finDe = e => nueva(e) ? e.cal.fin : Math.min(e.nace + AJ1.vida, C.estreno.fin);
  /** Su edad en letra. En una semana pasa de un mes a tres años, lo que tarda una perra guía de verdad en estar lista. */
  const EDADES = ['1 mes', '4 meses', '8 meses', '1 año', '18 meses', '2 años', '3 años'];
  function edadDe(e, t) {
    if (!nueva(e)) { const n = Math.max(0, Math.floor((t - e.nace) / DIA)); return `${n} ${n === 1 ? 'año' : 'años'}`; }
    return EDADES[e.fase === 'bebe' ? 0 : e.cal.dias.filter(d => t >= d).length];
  }
  function elegirForma() {
    if (nueva(S)) {   // quien la recibe el martes o el miércoles tiene menos días para educarla
      const pide = S.nace < S.cal.dias[0] ? 3 : 2;
      if (S.extra >= 9) return 'glotona';
      if (S.err <= 7 && S.disc >= pide) return 'guia';
      if (S.err <= 12 && S.disc >= 1) return 'modelo';
      return 'trasto';
    }
    if (S.extra >= 8) return 'glotona';
    if (S.err <= 6 && S.disc >= 3) return 'guia';
    if (S.err <= 12 && S.disc >= 1) return 'modelo';
    return 'trasto';
  }
  function llamar(t) {
    let k = null;
    if (S.duerme) k = S.luz ? 'luz' : null;
    else if (S.hambre === 0) k = 'hambre';
    else if (S.animo === 0) k = 'animo';
    else if (S.ll?.k === 'capricho') k = 'capricho';
    if (!k) S.ll = null;
    else if (S.ll?.k !== k) S.ll = { k, d: t };
  }
  function revisarAviso(t) {
    const a = aj(), k = S.ll?.k;
    if (!S.ll || S.ll.c || t - S.ll.d < (k === 'luz' && a.avisoLuz || k === 'capricho' && a.avisoCapricho || a.aviso)) return;
    if (S.ll.k === 'capricho') S.ll = null;
    else { S.ll.c = 1; S.err++; }
  }
  function irse(m, t) {
    S.hist = (S.hist || []).concat({ gen: S.gen, fase: S.fase, forma: S.forma || null, m, dias: Math.floor((t - S.nace) / DIA), edad: edadDe(S, t), hor: hornadaDe(S), err: S.err, f: t }).slice(-30);
    S.fin = { m, t, fase: S.fase, forma: S.forma || null };
    S.fase = 'fin'; S.ll = null; S.lista = null;
    return true;
  }
  /** Un minuto de vida. Devuelve true si hay que parar (algo que debe pasar delante de ti, o se ha ido). */
  function paso(t) {
    if (S.lista || S.fase === 'fin') return true;
    if (S.fase === 'huevo') { if (t >= S.nace) { S.lista = 'nacer'; return true; } return false; }
    if (t >= finDe(S)) { S.lista = 'fin'; return true; }
    const A = aj(), nf = faseEn(t);
    if (nf !== S.fase) { S.creceDe = S.creceDe || { fase: S.fase, forma: S.forma }; S.fase = nf; if (nf === 'adulta') S.forma = elegirForma(); S.crece = 1; }
    const f = S.fase, dormir = aDormir(f, t);
    if (dormir && !S.duerme) S.duerme = true;
    else if (!dormir && S.duerme) { S.duerme = false; S.luz = true; }
    if (S.duerme) { llamar(t); revisarAviso(t); return false; }
    if (++S.mh >= A.hambre[f]) { S.mh = 0; if (S.hambre > 0) S.hambre--; }
    if (++S.ma >= A.animo[f] * (S.enf ? .6 : 1)) { S.ma = 0; if (S.animo > 0) S.animo--; }
    if (--S.pc <= 0) { if (S.cacas < 3) { if (!S.cacas) S.cacaD = t; S.cacas++; } S.pc = Math.round(A.caca[f] * (.75 + rnd() * .5)); }
    if (++S.mp >= 360) { S.mp = 0; S.extra = Math.max(0, Math.round((S.extra - .5) * 10) / 10); }
    if (!S.enf) {
      let p = 1 / 9000;
      if (S.cacas && t - S.cacaD > HORA) p += 1 / 300;
      if (S.extra >= 10) p += 1 / 1500;
      if (rnd() < p) { S.enf = f === 'bebe' ? 1 : 2 + (rnd() < .4 ? 1 : 0); S.enfD = t; }
    } else if (t - S.enfD > A.enfermaMax) return irse('abuela', t);
    if (f !== 'bebe' && --S.pcap <= 0) { S.pcap = rango(A.capricho); if (!S.ll && S.hambre && S.animo && !S.enf) S.ll = { k: 'capricho', d: t }; }
    if (S.hambre === 0 || S.animo === 0) { if (++S.desc >= A.abandono) return irse('abuela', t); } else S.desc = 0;
    llamar(t); revisarAviso(t);
    return false;
  }
  function simular(hasta) {
    if (!S || S.fase === 'fin' || S.lista) { if (S) S.t = Math.max(S.t, hasta); return; }
    let t = Math.max(S.t, hasta - 30 * DIA);
    while (t + MIN <= hasta) { t += MIN; if (paso(t)) { t = hasta; break; } }
    if (S.fase === 'huevo' && hasta >= S.nace) S.lista = 'nacer';
    if (S.fase !== 'huevo' && S.fase !== 'fin' && hasta >= finDe(S)) S.lista = 'fin';   // sin esperar al minuto siguiente
    S.t = t;
  }
  /** Cuándo pedirá algo (para el aviso en la tarjeta de Juegos): simula hacia delante en una copia. */
  function proximoAviso() {
    if (!S || S.fase === 'fin') return 0;
    if (S.lista || S.ll || S.enf) return S.t;
    const real = S; S = JSON.parse(JSON.stringify(real));
    let t = S.t, res = 0;
    for (let i = 0; i < 36 * 60; i++) { t += MIN; if (paso(t) || S.ll || S.enf) { res = t; break; } }
    S = real; return res;
  }

  /** Cuándo nace el huevo que se pone en t: el lunes a las 17:00; si ya es lunes por la tarde, martes o miércoles, al abrir. */
  function cuandoNace(t, minimo = 0) {
    t = Math.max(t, minimo);
    const w = semanaDe(t);
    return t < w.nace ? w.nace : t < w.tope ? t : semanaDe(w.nace + 7 * DIA).nace;
  }
  const CALMA = 22 * HORA;   // del domingo a las 19:00 al lunes a las 17:00
  function huevo(prev, gen, nace, t) {
    return { v: VERSION, gen, hist: prev?.hist || [], fase: 'huevo', creado: nace - CALMA, nace, t, seed: (Math.random() * 2 ** 31) | 0, calor: 0, lista: null, dado: prev?.dado || null };
  }
  function nuevoHuevo() {
    const t = ahora(), f = S?.fase === 'fin' ? S.fin : null;
    // una de las de antes que se despide ya en la semana del estreno deja su huevo para el lunes siguiente
    const minimo = f && !nueva(S) && f.m !== 'abuela' && f.t >= C.estreno.nace ? C.estreno.fin : 0;
    if (f && !S.dadoHecho && f.m !== 'abuela') S.dado = f.m;
    S = huevo(S, (S?.gen || 0) + 1, cuandoNace(t, minimo), t);
    guardar();
  }
  /** Pone al día un estado guardado con otra versión, o al que le falten datos, antes de usarlo. */
  function arreglar() {
    const t = ahora();
    if (S && (typeof S !== 'object' || !S.fase)) S = S.hist ? { ...S, fase: 'fin', fin: { m: 'abuela', t: 0 }, dadoHecho: true } : null;
    if (!S) { nuevoHuevo(); return; }
    if (!Array.isArray(S.hist)) S.hist = [];
    S.gen = S.gen || S.hist.length + 1;
    S.t = S.t || t;
    if (S.fase === 'huevo') {
      if (!nueva(S)) { const c = S.calor; S = huevo(S, S.gen, cuandoNace(t), t); S.calor = c ? 1 : 0; sucio = true; }
      else if (!S.nace || t >= semanaDe(S.nace).tope) {   // se pasó su semana sin que nadie abriera: para el próximo lunes
        const n = cuandoNace(t); if (n !== S.nace) { S.nace = n; S.creado = n - CALMA; S.lista = null; sucio = true; }
      }
      return;
    }
    if (S.fase === 'fin') { S.fin = S.fin || { m: 'campo', t: S.t }; return; }
    const base = { nace: S.t, hambre: 2, animo: 2, disc: 0, extra: 0, cacas: 0, cacaD: S.t, enf: 0, enfD: S.t, duerme: false, luz: true, err: 0, desc: 0, mh: 0, ma: 0, mp: 0, pc: 120, pcap: 200, seed: 1 };
    for (const q in base) if (S[q] == null || (typeof base[q] === 'number' && !Number.isFinite(S[q]))) S[q] = base[q];
    if (nueva(S) && !S.cal) S.cal = semanaDe(S.nace);
    if (S.fase === 'adulta' && !S.forma) S.forma = elegirForma();
  }
  function nacer(t) {
    const ventaja = S.calor ? 1 : 0;
    Object.assign(S, {
      fase: 'bebe', forma: null, nace: t, t, cal: semanaDe(t), lista: null, hambre: 2, animo: 2 + ventaja, disc: 0, extra: 0, cacas: 0, cacaD: 0,
      enf: 0, enfD: 0, duerme: false, luz: true, ll: null, err: 0, desc: 0, mh: 0, ma: 0, mp: 0, pc: AJ2.caca.bebe,
      pcap: rango(AJ2.capricho), juegos: 0, crece: 0, creceDe: null,
    });
    llamar(t);
  }

  /** Al volver a la página: otra vez la hora y el calendario del servidor (por si el móvil ha cambiado de hora o lleva días abierta). */
  async function pedirHora() {
    try {
      const r = await fetch('/Juegos/Bolsillo?handler=Ciclo', { cache: 'no-store' });
      if (r.ok) { ponerCiclo(await r.json()); ponerAlDia(); dibujar(); }
    } catch { }
  }

  // ---------- Guardar ----------
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  let guardando = false, otraVez = false, sucio = false;
  async function guardar() {
    if (!S) return;
    if (guardando) { otraVez = true; return; }
    guardando = true; sucio = false;
    S.prox = proximoAviso();
    try {
      const r = await fetch('/Juegos/Bolsillo?handler=Guardar', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() },
        body: JSON.stringify({ rev, estado: S, v: VERSION }),
      });
      if (r.status === 409) {
        const j = await r.json(); rev = j.rev;
        if (j.estado) { S = j.estado; finVisto = 0; escena = { tipo: 'casa' }; ponerAlDia(); decir('Se ha puesto al día con lo que hiciste en otro móvil 📱', 6000); }
      } else if (r.ok) rev = (await r.json()).rev;
      else sucio = true;
    } catch { sucio = true; }
    guardando = false;
    if (otraVez) { otraVez = false; guardar(); }
  }

  // ---------- Sonido ----------
  let ac = null, sonido = true;
  try { sonido = localStorage.getItem('bz-sonido') !== '0'; } catch { }
  function tono(f, d, cuando = 0, vol = .045) {
    if (!sonido) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + cuando;
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
    } catch { }
  }
  const SON = {
    clic: () => tono(2400, .03, 0, .03),
    bien: () => [1047, 1319, 1568].forEach((f, i) => tono(f, .09, i * .09)),
    mal: () => [330, 247].forEach((f, i) => tono(f, .14, i * .15)),
    llamada: () => [0, .16, .32].forEach(t => tono(2093, .09, t)),
    nacer: () => [784, 988, 1175, 1568, 1319, 1568].forEach((f, i) => tono(f, .12, i * .13)),
    // «We Wish You a Merry Christmas», melodía tradicional inglesa (nota, tiempos)
    villancico: () => {
      let t = 0;
      [[392, 1], [523, 1], [523, .5], [587, .5], [523, .5], [494, .5], [440, 1], [440, 1], [440, 1], [587, 1], [587, .5], [659, .5], [587, .5], [523, .5], [494, 1], [392, 1], [392, 1],
        [659, 1], [659, .5], [698, .5], [659, .5], [587, .5], [523, 1], [440, 1], [392, .5], [392, .5], [440, 1], [587, 1], [494, 1], [523, 2]].forEach(([f, d]) => { tono(f * 2, d * .23, t); t += d * .25; });
    },
    adios: () => [1568, 1319, 1175, 988, 784, 1047].forEach((f, i) => tono(f, .16, i * .2)),
  };

  // ---------- Iconos de la caseta ----------
  const ICONOS = [
    { id: 'comer', txt: 'Comer', px: ['.........', '...###...', '..#####..', '.........', '#########', '#.......#', '.#.....#.', '..#####..'] },
    { id: 'luz', txt: 'Luz', px: ['...###...', '..#...#..', '.#.....#.', '.#.....#.', '..#...#..', '...#.#...', '...###...', '...###...', '....#....'] },
    { id: 'jugar', txt: 'Jugar', px: ['..#####..', '.#.....#.', '#.#...#.#', '#..#.#..#', '#...#...#', '#..#.#..#', '#.#...#.#', '.#.....#.', '..#####..'] },
    { id: 'cura', txt: 'Cura', px: ['...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...'] },
    { id: 'banar', txt: 'Bañar', px: ['....#....', '...###...', '..#####..', '.#######.', '.##.####.', '.#.#####.', '.#######.', '..#####..'] },
    { id: 'estado', txt: 'Estado', px: ['.......##', '.......##', '....##.##', '....##.##', '.##.##.##', '.##.##.##', '#########'] },
    { id: 'educar', txt: 'Educar', px: ['....#....', '....#....', '..#.#.#..', '..#.#.#.#', '#.#.#.#.#', '#########', '.########', '..######.', '...####..'] },
    { id: 'aviso', txt: 'Aviso', px: ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '#########', '.........', '....#....'] },
  ];
  const icoEls = [];
  ICONOS.forEach((ic, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bz-ico'; b.dataset.i = i;
    b.innerHTML = `<canvas width="36" height="36"></canvas><small>${ic.txt}</small>`;
    if (ic.id === 'aviso') { b.tabIndex = -1; b.setAttribute('aria-disabled', 'true'); }
    b.setAttribute('aria-label', ic.txt);
    (i < 4 ? $('bz-arriba') : $('bz-abajo')).appendChild(b);
    const c = b.querySelector('canvas').getContext('2d');
    const h = ic.px.length, oy = Math.floor((9 - h) / 2);
    c.fillStyle = COL.tinta;
    ic.px.forEach((f, y) => [...f].forEach((ch, x) => { if (ch === '#') c.fillRect(x * 4, (y + oy) * 4, 3.4, 3.4); }));
    b.addEventListener('click', () => tocarIcono(i));
    icoEls.push(b);
  });
  let sel = -1;
  function pintarIconos() {
    const huevo = !S || S.fase === 'huevo' || S.fase === 'fin';
    icoEls.forEach((b, i) => {
      b.classList.toggle('sel', i === sel);
      if (i === 7) b.classList.toggle('on', !!(S && S.ll));
      else b.disabled = huevo && i !== 5;
    });
  }

  // ---------- Mensajes ----------
  const dice = $('bz-dice');
  let fijoHasta = 0, fraseIdx = 0, fraseCambio = 0;
  function decir(txt, ms = 4500) { dice.textContent = txt; fijoHasta = ahora() + ms; }
  /** Cartel de la hornada, sobre la pantalla, al nacer. */
  function cartel() {
    const n = hornadaDe(S), h = HORNADAS.find(x => x.n === n), c = $('bz-cartel');
    c.textContent = `Hornada ${n}${h?.nombre ? ' · ' + h.nombre : ''}`; c.hidden = false;
    setTimeout(() => { c.hidden = true; }, 6000);
  }
  function pista() {   // de la hornada del huevo que deja al despedirse
    const minimo = !nueva(S) && S.fin.t >= C.estreno.nace ? C.estreno.fin : 0, h = HORNADAS.find(x => x.n === semanaDe(cuandoNace(ahora(), minimo)).n);
    return h?.pista ? ` Pssst… ${h.pista}` : '';
  }
  const FRASES = {
    bebe: ['Briska bebé descubre el mundo 🍼', 'Briska mira la luz con los ojos como platos', 'Hace pis donde le parece 💦', 'Briska bebé estornuda. Muy fuerte. Muy pequeña.'],
    cachorro: ['Briska muerde un calcetín 🧦', 'Persigue su propia cola… y no la alcanza', 'Ha visto una salamandra 🦎 y no sabe qué hacer', 'Briska ha descubierto que tiene orejas', 'Briska corre sin motivo aparente 💨'],
    joven: ['Briska va a la escuela de perros guía 🦮', 'Hoy practica pararse en los bordillos', 'Ha aprendido «quieta». Más o menos.', 'Briska ya no muerde calcetines (casi nunca)', 'Briska espera en el paso de cebra como una señora'],
    guia: ['Briska trabaja de maravilla 🦮', 'Briska se sabe el camino al súper mejor que nadie', 'Briska es la más formal de la casa', 'Briska no se distrae ni con una croqueta (bueno…)'],
    modelo: ['Briska posa para una foto 📸', 'Briska presume de lazo', 'Briska saluda a todo el barrio 👋'],
    glotona: ['Briska huele la cocina desde aquí 🍗', 'Briska pregunta si queda turrón', 'Briska se ha comido algo. No sabemos qué.'],
    trasto: ['Briska ha escondido una zapatilla 🥿', 'Briska ha deshecho un cojín. Sin querer.', 'Briska ladra a una hoja 🍂'],
    todas: ['Briska mueve la cola 🐾', 'Briska te mira con ojos de cordero', 'Briska bosteza', 'Briska olisquea el aire', 'Briska se rasca una oreja'],
  };
  function fraseLibre() {
    const k = S.fase === 'adulta' ? S.forma : S.fase;
    const l = (FRASES[k] || []).concat(FRASES.todas);
    if (ahora() > fraseCambio) { fraseIdx = Math.floor(Math.random() * l.length); fraseCambio = ahora() + 20000; }
    return l[fraseIdx % l.length];
  }
  /** Cuánto le falta al huevo: de 0 (domingo a las 19:00 o antes) a 1 (lunes a las 17:00). */
  const progreso = () => Math.max(0, Math.min(1, (ahora() - S.creado) / (S.nace - S.creado)));
  const diasHasta = t => Math.floor((t - 17 * HORA - (ahora() - minutoDelDia(ahora()) * MIN)) / DIA + .6);
  const cuando = t => { const d = diasHasta(t); return d <= 0 ? 'hoy a las 17:00' : d === 1 ? 'mañana a las 17:00' : 'el lunes a las 17:00'; };
  function mensaje() {
    if (ahora() < fijoHasta) return;
    let m;
    if (S.fase === 'huevo') {
      const p = progreso();
      m = S.lista ? '¡Se está abriendo!' : p < .3 ? `El huevo está calentito. Nace ${cuando(S.nace)} 🥚`
        : p < .6 ? `¡Se ha movido! Nace ${cuando(S.nace)} 👀` : p < .85 ? `Le ha salido una grieta… Nace ${cuando(S.nace)} 🥚` : '¡Está a punto! Nace a las 17:00. No te vayas muy lejos';
    } else if (S.fase === 'fin') {
      const f = S.fin;
      m = f.m === 'gradua' ? '¡Briska se ha graduado como perra guía! 🎓 Una familia la está esperando. Y te ha dejado un huevo…' + pista()
        : f.m === 'campo' ? 'Briska se ha ido a vivir a la casita del campo 🏡, con despachito y barracón. Y te ha dejado un huevo…' + pista()
          : 'Briska se ha ido con la abuela, que la mima mucho 🧳. La próxima vez, más cuidados. Te ha dejado un huevo…';
    } else if (S.duerme) m = S.luz ? 'Briska duerme… ¡apágale la luz! 💡' : `Briska duerme 😴 · se despierta a las ${AJ1.sueno[S.fase][2]}:${String(AJ1.sueno[S.fase][3]).padStart(2, '0')}`;
    else if (S.enf) m = 'Briska está malita 🤒 Dale la cura';
    else if (S.ll?.k === 'hambre') m = '¡Tiene hambre! Dale de comer 🍖';
    else if (S.ll?.k === 'animo') m = 'Está aburrida. Juega con ella ⚽ o dale un premio 🦴';
    else if (S.ll?.k === 'capricho') m = 'Te llama… pero no le pasa nada. Es un capricho: ¡edúcala! ☝️';
    else if (S.cacas) m = 'Ha hecho caca 💩 ¡Báñala!';
    else if (S.hambre <= 1) m = 'Le suenan las tripas…';
    else m = fraseLibre();
    if (dice.textContent !== m) dice.textContent = m;
  }

  // ---------- Escenas ----------
  let escena = { tipo: 'casa' }, k = 0;
  const mov = { x: 14, dir: 1, fr: 0 };
  function petDe(fase, forma) {
    if (fase === 'bebe') return { a: SP.bebe, b: SP.bebe2, zz: SP.bebeZz, frente: true };
    if (fase === 'cachorro') return { a: SP.cach, b: SP.cach2, zz: SP.cachZz };
    if (fase === 'joven') return { a: SP.joven, b: SP.joven2, zz: SP.adultaZz };
    const f = forma && SP[forma] ? forma : 'adulta';
    return { a: SP[f], b: SP[f + '2'] || SP.adulta2, zz: SP.adultaZz };
  }
  const SUELO = 30;
  const anchoCacas = () => S.cacas ? S.cacas * 7 + 1 : 0;
  function moverPet() {
    const p = petDe(S.fase, S.forma), w = p.a[0].length, max = W - w - 1 - anchoCacas();
    if (k % 4 === 0) {
      mov.fr ^= 1;
      if (!p.frente || Math.random() < .5) {
        if (Math.random() < .12) mov.dir = -mov.dir;
        mov.x += mov.dir * (p.frente ? 1 : 2);
        if (mov.x < 1) { mov.x = 1; mov.dir = 1; }
        if (mov.x > max) { mov.x = Math.max(1, max); mov.dir = -1; }
      }
    }
  }
  function dibCacas(hastaX = W) {
    for (let i = 0; i < S.cacas; i++) {
      const x = W - 7 - i * 7; if (x >= hastaX) continue;
      dib(SP.caca, x, SUELO - 4);
      if ((k >> 2) % 2 === i % 2) dib(SP.humo, x + 1, SUELO - 8);
    }
  }
  function dibPet(x, y, fr, flip, inv = false) {
    const p = petDe(S.fase, S.forma), s = fr ? p.b : p.a;
    dib(s, x, y - s.length, p.frente ? false : flip, inv);
    return s;
  }
  function casa() {
    if (S.fase === 'huevo') {
      const p = progreso();
      const temblor = S.lista ? (k % 2 ? 1 : -1) : (p > .3 && (k % 40) < (p > .6 ? 8 : 4) ? ((k >> 1) % 2 ? 1 : -1) : 0);
      dib(SP.huevo, 18 + temblor, 12);
      if (p > .6) dib(SP.grieta1, 21 + temblor, 18);
      if (p > .85) dib(SP.grieta2, 19 + temblor, 18);
      dib(SP.cama, 13, 24);
      if (escena.calor && ahora() < escena.calor) { dib(SP.corazonP, 10, 6 - (k % 4 < 2 ? 1 : 0)); dib(SP.corazonP, 33, 4 - (k % 4 < 2 ? 0 : 1)); }
      return;
    }
    if (S.fase === 'fin') { final(); return; }
    const oscuro = !S.luz;
    if (oscuro && !color) llenar(0, 0, W, H);
    const inv = oscuro && !color;   // en color no hace falta invertir: se apaga la habitación
    if (S.duerme) {
      const p = petDe(S.fase, S.forma);
      dib(p.zz, 8, SUELO - p.zz.length, false, inv);
      const z = (k >> 3) % 3;
      for (let i = 0; i <= z; i++) texto('Z', 30 + i * 5, 12 - i * 5, inv ? 0 : 1);
    } else {
      moverPet();
      const s = dibPet(mov.x, SUELO - (petDe(S.fase).frente && mov.fr ? 1 : 0), mov.fr, mov.dir < 0, inv);
      if (escena.mimo && ahora() < escena.mimo) dib(SP.corazon, mov.x + Math.floor(s[0].length / 2) - 3, Math.max(0, SUELO - s.length - 9), false, inv);
    }
    if (!oscuro) dibCacas();
    if (S.enf) dib(SP.termo, 1, 1, false, inv);
  }
  function final() {
    const f = S.fin;
    if (f.m === 'gradua') { dib(SP.medalla, 4, 4); texto('GRADUADA', 14, 6); texto('PERRA', 14, 14); texto('GUIA', 14, 21); }
    else if (f.m === 'campo') { dib(SP.casita, 2, 10); texto('AL', 24, 10); texto('CAMPO', 24, 17); }
    else { dib(SP.maleta, 4, 14); texto('CON LA', 18, 9); texto('ABUELA', 18, 17); }
  }
  function estado() {
    const pg = escena.pg;
    if (S.fase === 'huevo') {
      const h = Math.max(0, Math.ceil((S.nace - ahora()) / HORA));
      centrado('HUEVO', 4); centrado('NACE EN', 13); centrado(h >= 48 ? `${Math.floor(h / 24)} DIAS` : `${h} H`, 22);
      return;
    }
    if (pg === 0) {
      const nom = S.fase === 'adulta' ? { guia: 'PERRA GUIA', modelo: 'MODELO', glotona: 'GLOTONA', trasto: 'TRASTO' }[S.forma] : plano(FASES[S.fase]);
      texto(`BRISKA G${S.gen}`, 1, 1); texto(nom, 1, 9); texto(edadDe(S, S.t), 1, 17);
      texto(`${Math.round(AJ1.peso[S.fase] + S.extra)} KG`, 1, 25);
    } else if (pg === 1 || pg === 2) {
      centrado(pg === 1 ? 'HAMBRE' : 'ANIMO', 4);
      const v = pg === 1 ? S.hambre : S.animo;
      for (let i = 0; i < 4; i++) dib(i < v ? SP.corazon : SP.corazonV, 7 + i * 9, 16);
    } else if (pg === 3) {
      centrado('EDUCACION', 4);
      for (let i = 0; i < 4; i++) { llenar(6 + i * 9, 16, 8, 6); if (i >= S.disc) llenar(7 + i * 9, 17, 6, 4, 0); }
    } else {
      centrado('DESCUIDOS', 4); centrado(String(S.err), 16);
    }
  }
  const PAGINAS = 5;
  function menuComer() {
    texto(escena.op === 0 ? '>' : ' ', 2, 6); texto('PIENSO', 8, 6); dib(SP.pienso, 36, 6);
    texto(escena.op === 1 ? '>' : ' ', 2, 20); texto('PREMIO', 8, 20); dib(SP.hueso, 36, 20);
  }
  function animacion() {
    const e = escena, n = k - e.t0, p = petDe(S.fase, S.forma), w = p.a[0].length;
    const xp = Math.floor((W - w) / 2) + 6;
    switch (e.tipo) {
      case 'comer': {
        const comida = e.op === 0 ? SP.pienso : SP.hueso, fw = comida[0].length;
        dib(comida, xp - fw - 2, SUELO - comida.length);
        const quita = Math.min(fw, Math.floor(n / 6) * 3);
        if (quita) llenar(xp - fw - 3, SUELO - comida.length - 1, quita + 1, comida.length + 2, 0);
        dibPet(xp - (n % 6 < 3 ? 1 : 0), SUELO, 0, true);
        return n > 20;
      }
      case 'no': dibPet(xp, SUELO, 0, (n >> 1) % 2 === 0); return n > 14;
      case 'feliz': {
        const s = dibPet(xp, SUELO - ((n >> 1) % 2 ? 3 : 0), 1, false);
        if ((n >> 1) % 2) { dib(SP.corazonP, xp - 6, SUELO - s.length - 4); dib(SP.corazonP, xp + w + 1, SUELO - s.length - 6); }
        return n > 16;
      }
      case 'banar': {
        const xw = W - Math.floor(n * 2.4);
        dibPet(Math.min(mov.x, Math.max(1, xw - w - 1)), SUELO, 0, false);
        for (let i = 0; i < e.cacas; i++) { const x = W - 7 - i * 7; if (x + 6 < xw) dib(SP.caca, x, SUELO - 4); }
        for (let y = 0; y < H; y++) { punto(xw + Math.round(Math.sin((y + n) / 2) * 1.5), y, 'b'); punto(xw + 3 + Math.round(Math.sin((y + n) / 2 + 1) * 1.5), y, 'b'); }
        if (xw > 0) llenar(xw + 5, 0, W, H, 0);
        return xw < -6;
      }
      case 'cura': {
        const xs = Math.min(xp - 10, Math.floor(n * 1.5) - 8);
        dibPet(xp, SUELO, 0, true);
        if (n < 14) dib(SP.pastilla, xs, SUELO - 10); else if ((n >> 1) % 2) dib(SP.brillo, xp + w + 1, SUELO - 14);
        return n > 22;
      }
      case 'educar': {
        const s = dibPet(xp, SUELO, 0, true);
        if ((n >> 1) % 2) dib(SP.exclama, xp + Math.floor(w / 2), SUELO - s.length - 7);
        return n > 16;
      }
      case 'nacer': {
        if (n < 32) {
          const tb = n < 24 ? (n % 2 ? 1 : -1) * (n > 12 ? 2 : 1) : 0;
          dib(SP.huevo, 18 + tb, 12); dib(SP.cama, 13, 24);
          if (n > 14) dib(SP.grieta1, 21 + tb, 18);
          if (n > 20) dib(SP.grieta2, 19 + tb, 18);
          if (n >= 24) { llenar(0, 0, W, 19, 0); dib(SP.huevoA, 18 + (n - 24), 12 - (n - 24) * 2); dib(SP.bebe, 17, 9 + Math.max(0, 30 - n)); dib(SP.huevoB, 18, 19); dib(SP.cama, 13, 24); }
        } else {
          dib(SP.bebe, 17, SUELO - 10 - ((n >> 1) % 2 ? 2 : 0));
          if ((n >> 1) % 2) { dib(SP.brillo, 8, 6); dib(SP.brillo, 37, 9); dib(SP.corazonP, 30, 3); } else { dib(SP.brillo, 12, 12); dib(SP.brillo, 33, 4); dib(SP.corazonP, 11, 3); }
        }
        return n > 56;
      }
      case 'crece': {
        const de = e.de || { fase: 'bebe' }, sv = petDe(de.fase, de.forma).a, sn = p.a;
        if (n < 24) { if ((n >> (color ? 2 : 1)) % 2) llenar(0, 0, W, H, 'Y'); else dib(n < 12 ? sv : sn, Math.floor((W - (n < 12 ? sv : sn)[0].length) / 2), SUELO - (n < 12 ? sv : sn).length); }
        else { dib(sn, Math.floor((W - sn[0].length) / 2), SUELO - sn.length - ((n >> 1) % 2 ? 2 : 0)); if ((n >> 1) % 2) { dib(SP.brillo, 3, 4); dib(SP.brillo, 42, 6); } }
        return n > 44;
      }
      case 'baile': {   // ha ganado a la pelota: gorro de Papá Noel y villancico
        const paso = n >> 2, flip = (paso >> 1) % 2 === 1, x = Math.floor((W - w) / 2) + [0, 3, 0, -3][paso % 4], sube = n % 4 < 2 ? 2 : 0;
        const s = dibPet(x, SUELO - sube, paso % 2, flip);
        const [hx, hy] = CABEZA[S.forma] || CABEZA[S.fase] || CABEZA.adulta, arr = SUELO - sube - s.length + hy - 3 + (p.frente && paso % 2 ? 1 : 0);
        if (e.gorro) dib(GORRO, flip && !p.frente ? x + w - hx - 9 : x + hx, arr, flip && !p.frente);
        [[3, 18], [44, 14], [30, 3]].forEach(([nx, ny], i) => { const y = ny - (n + i * 5) % 12; llenar(nx, y, 2, 2, 'RbG'[i]); llenar(nx + 1, y - 4, 1, 4, 'RbG'[i]); });
        return n > 54;
      }
      case 'despedida': {
        const f = S.fin, pv = petDe(f.fase, f.forma).a, x = 6 + Math.floor(n / 2);
        if (f.m === 'campo') dib(SP.casita, 31, SUELO - 14);
        if (f.m !== 'campo' || x < 34) dib(f.m === 'campo' ? pv : pv, x, SUELO - pv.length - ((n >> 1) % 2 ? 1 : 0));
        if (f.m === 'gradua' && (n >> 2) % 2) { dib(SP.brillo, 4, 3); dib(SP.brillo, 20, 1); dib(SP.brillo, 40, 4); }
        return n > 80;
      }
    }
    return true;
  }

  // ---------- Minijuego: ¡atrapa la pelota! ----------
  const CARRILES = [2, 17, 32];
  function juego() {
    const j = escena;
    for (let i = 0; i < 5; i++) { if (i < j.n) llenar(W - 4 - i * 4, 1, 3, 3, i < j.n ? 1 : 0); else { punto(W - 3 - i * 4, 2); } }
    texto(String(j.ok), 1, 1);
    if (j.fin) {
      const gana = j.ok >= 3;
      centrado(gana ? '¡BIEN!' : 'OTRA VEZ', 9);
      dib(gana ? SP.corazon : SP.corazonV, 20, 19);
      return;
    }
    dib(SP.bebe, CARRILES[j.pos], SUELO - 10);
    if (j.bola) {
      dib(SP.pelota, CARRILES[j.bola.c] + 4, Math.round(j.bola.y));
      if (j.bola.res) { if ((k >> 1) % 2) dib(j.bola.res === 1 ? SP.corazonP : SP.exclama, CARRILES[j.bola.c] + (j.bola.res === 1 ? 4 : 6), 9); }
    }
  }
  function pasoJuego() {
    const j = escena;
    if (j.fin) { if (k - j.fin > 22) terminarJuego(); return; }
    if (!j.bola) { if (k - j.espera > 6) j.bola = { c: Math.floor(Math.random() * 3), y: 4, v: 1 + j.n * .28 }; return; }
    const b = j.bola;
    if (b.res) { if (k - b.t > 8) { j.bola = null; j.espera = k; j.n++; if (j.n >= 5) { j.fin = k; (j.ok >= 3 ? SON.bien : SON.mal)(); } } return; }
    b.y += b.v;
    if (b.y >= SUELO - 14) { b.res = b.c === j.pos ? 1 : 2; b.t = k; if (b.res === 1) { j.ok++; tono(1568, .06); } else tono(220, .12); }
  }
  function terminarJuego() {
    const gana = escena.ok >= 3;
    S.extra = Math.max(0, Math.round((S.extra - .5) * 10) / 10); S.juegos = (S.juegos || 0) + 1;
    if (gana) S.animo = Math.min(4, S.animo + 1);
    llamar(ahora()); guardar();
    if (gana && tiene(2)) { const gorro = esNavidad(); anim('baile', { gorro }); if (gorro) SON.villancico(); else SON.nacer(); }
    else anim(gana ? 'feliz' : 'no');
    decir(gana ? '¡Qué bien lo pasa! Ánimo +1 ❤️' : 'Casi… a la próxima seguro que sí 💪');
  }

  // ---------- Acciones ----------
  const anim = (tipo, extra = {}) => { escena = { tipo, t0: k, ...extra }; };
  function ponerAlDia() {
    arreglar();
    const llAntes = S.ll?.k;
    simular(ahora());
    if (escena.tipo === 'casa' && !document.hidden && !cobrando && !hayCapa()) {
      if (S.lista === 'nacer') { anim('nacer'); SON.nacer(); decir('¡Está naciendo! 🐣', 8000); }
      else if (S.lista === 'fin') despedir();
      else if (S.crece) { const de = S.creceDe; S.crece = 0; S.creceDe = null; anim('crece', { de }); SON.nacer(); guardar(); decirCrece(); }
    }
    if (S.ll && S.ll.k !== llAntes && !document.hidden) { SON.llamada(); try { navigator.vibrate?.([80, 60, 80]); } catch { } }
    if (S.ll?.k !== llAntes) sucio = true;
  }
  function decirCrece() {
    const t = S.fase === 'adulta' ? { guia: '¡Briska es adulta y va para perra guía! 🦮 Lo has hecho genial.', modelo: '¡Briska ya es adulta! Una Briska modelo, con su lazo 🎀', glotona: '¡Briska ya es adulta… y glotona! Demasiados premios 🦴', trasto: '¡Briska ya es adulta! Un poco trasto… le faltó educación 🥿' }[S.forma]
      : S.fase === 'cachorro' ? '¡Briska ha crecido! Ya es un cachorro 🐶' : '¡Briska ha crecido! Ahora es joven y empieza la escuela de perros guía 🦮';
    decir(t, 9000);
  }
  function despedir() {
    irse(S.forma === 'guia' ? 'gradua' : 'campo', ahora());
    anim('despedida'); SON.adios(); guardar();
    decir(S.fin.m === 'gradua' ? '¡Briska se gradúa como perra guía! 🎓' : 'Briska ya es mayor… se va a vivir a la casita del campo 🏡', 12000);
  }
  let cobrando = false;
  async function dadoFinal() {
    // «dado» es la tirada que falta por cobrar: si falla la conexión, pasa al huevo siguiente y se cobra otro día
    if (S?.fase === 'fin' && !S.dadoHecho) { S.dadoHecho = true; if (S.fin.m !== 'abuela') S.dado = S.fin.m; sucio = true; }
    if (!S?.dado || cobrando) return;
    cobrando = true;
    try {
      const r = await fetch('/Juegos/Bolsillo?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify({ motivo: S.dado }) });
      if (!r.ok) throw 0;
      S.dado = null; guardar();
      const j = await r.json();
      if (j.dado && window.dadoBriska) window.dadoBriska(j.dado);
    } catch { sucio = true; }
    cobrando = false;
    pintarHistoria();
  }
  function ejecutar(id) {
    ponerAlDia();
    if (id === 'estado' && S && S.fase === 'huevo') { escena = { tipo: 'estado', pg: 0 }; return; }
    if (!S || S.fase === 'huevo' || S.fase === 'fin') return;
    const dormida = S.duerme && id !== 'luz' && id !== 'estado';
    if (dormida) { decir('Shhh… está durmiendo 😴'); SON.mal(); return; }
    switch (id) {
      case 'comer': escena = { tipo: 'menuComer', op: 0 }; break;
      case 'luz': S.luz = !S.luz; llamar(ahora()); guardar(); decir(S.luz ? 'Luz encendida 💡' : S.duerme ? 'Luz apagada. Que descanse 🌙' : 'Luz apagada'); break;
      case 'jugar':
        if (S.enf) { anim('no'); SON.mal(); decir('Está malita, no tiene ganas de jugar 🤒'); break; }
        escena = { tipo: 'juego', pos: 1, n: 0, ok: 0, bola: null, espera: k, fin: 0 };
        decir('¡Atrapa la pelota! A ◀ · ▶ C (o toca la pantalla)', 8000);
        break;
      case 'cura':
        if (!S.enf) { anim('no'); SON.mal(); decir('No está malita: no necesita medicina'); break; }
        S.enf--; anim('cura'); guardar();
        decir(S.enf ? 'Le sienta bien… pero necesita otra dosis 💊' : '¡Curada! 🎉');
        if (!S.enf) SON.bien();
        break;
      case 'banar': {
        const c = S.cacas; S.cacas = 0; anim('banar', { cacas: c }); guardar();
        decir(c ? '¡Todo limpio! ✨' : 'Ya estaba limpia, pero un bañito nunca viene mal 🛁');
        break;
      }
      case 'estado': escena = { tipo: 'estado', pg: 0 }; break;
      case 'educar':
        if (S.ll?.k === 'capricho') { S.disc = Math.min(4, S.disc + 1); S.ll = null; anim('educar'); SON.bien(); decir('«¡Briska, sentada!» Y se sienta. ¡Buena chica! Educación +1'); }
        else { S.animo = Math.max(0, S.animo - 1); anim('no'); SON.mal(); decir(S.ll ? 'No era un capricho: necesitaba algo 🥺' : 'Briska no estaba haciendo nada malo… 🥺'); llamar(ahora()); }
        guardar();
        break;
    }
  }
  function tocarIcono(i) {
    if (ICONOS[i].id === 'aviso') return;
    SON.clic();
    if (escena.tipo !== 'casa' && escena.tipo !== 'menuComer' && escena.tipo !== 'estado') return;
    sel = i; escena = { tipo: 'casa' }; ejecutar(ICONOS[i].id); dibujar();
  }
  function boton(b) {
    SON.clic();
    const e = escena;
    if (e.tipo === 'juego') { if (!e.fin) { if (b === 'A') e.pos = Math.max(0, e.pos - 1); if (b === 'C') e.pos = Math.min(2, e.pos + 1); } return; }
    if (e.tipo === 'menuComer') {
      if (b === 'A') e.op ^= 1;
      else if (b === 'C') escena = { tipo: 'casa' };
      else comer(e.op);
      return;
    }
    if (e.tipo === 'estado') {
      if (b === 'C' || S.fase === 'huevo') { escena = { tipo: 'casa' }; return; }
      e.pg++; if (e.pg >= PAGINAS) escena = { tipo: 'casa' };
      return;
    }
    if (e.tipo !== 'casa') return;
    if (S.fase === 'fin') { if (b === 'B') otroHuevo(); return; }
    if (S.fase === 'huevo') {
      if (b === 'A') { escena = { tipo: 'estado', pg: 0 }; return; }
      if (b === 'B') darCalor();
      return;
    }
    if (b === 'A') sel = (sel + 1) % 7;
    else if (b === 'C') sel = -1;
    else if (b === 'B') { if (sel < 0) { sel = 0; } else ejecutar(ICONOS[sel].id); }
  }
  function comer(op) {
    ponerAlDia();
    if (op === 0) {
      if (S.hambre >= 4) { anim('no'); SON.mal(); decir('No quiere más: ¡está llena! 😋'); return; }
      S.hambre++; S.extra = Math.round((S.extra + .3) * 10) / 10; decir('Ñam, ñam… 🍖');
    } else {
      S.animo = Math.min(4, S.animo + 1); S.extra = Math.round((S.extra + 1) * 10) / 10;
      decir(S.extra >= 6 ? 'Le encanta… pero ojo, que engorda 🦴' : '¡Un premio! Ánimo +1 🦴');
    }
    llamar(ahora()); anim('comer', { op }); guardar();
  }
  let finVisto = 0;   // fotogramas que lleva en pantalla la despedida; luego sale el huevo solo
  const hayCapa = () => !!document.querySelector('.dado-capa');
  function otroHuevo() {
    if (cobrando || hayCapa()) return;
    finVisto = 0; nuevoHuevo(); pintarHistoria();
    decir(`Un huevo nuevo 🥚 ¡Generación ${S.gen}!` + (S.nace > ahora() ? ` Nace ${cuando(S.nace)}.` : ''), 7000);
    ponerAlDia();
  }
  function darCalor() {
    if (S.lista) return;
    escena.calor = ahora() + 3000; tono(1319, .08); tono(1568, .1, .1);
    if (S.calor) { decir('Ya está calentito 🔥 Nacerá con un corazón de más.'); return; }
    S.calor = 1;
    decir('Le das calor al huevo 🔥 ¡Se mueve! Nacerá con un corazón de más ❤️');
    guardar();
  }
  function tocarPantalla(ev) {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    const e = escena;
    if (e.tipo === 'juego') { if (!e.fin) { SON.clic(); e.pos = x < 1 / 3 ? 0 : x < 2 / 3 ? 1 : 2; } return; }
    if (e.tipo === 'menuComer') { SON.clic(); comer(y < .5 ? 0 : 1); return; }
    if (e.tipo === 'estado') { boton('B'); return; }
    if (e.tipo !== 'casa') return;
    if (S.fase === 'fin') { boton('B'); return; }
    if (S.fase === 'huevo') { SON.clic(); darCalor(); return; }
    if (!S.duerme && S.luz) { escena.mimo = ahora() + 1500; tono(1760, .05); tono(2093, .06, .07); }
  }

  // ---------- Bucle ----------
  function modo() {
    const c = tiene(2); oscura = c && !['huevo', 'fin'].includes(S.fase) && !S.luz;
    if (c !== color) { color = c; antes = ''; document.querySelector('.bz-caseta')?.classList.toggle('color', c); }
  }
  function dibujar() {
    modo(); limpiar();
    const e = escena;
    if (e.tipo === 'casa') casa();
    else if (e.tipo === 'menuComer') menuComer();
    else if (e.tipo === 'estado') estado();
    else if (e.tipo === 'juego') juego();
    else if (animacion()) {
      const era = e.tipo;
      if (era === 'nacer') { nacer(ahora()); guardar(); decir('¡Hola, mundo! Briska ha nacido 🐶 Tiene hambre y ganas de jugar.', 9000); cartel(); pintarHistoria(); }
      escena = { tipo: 'casa' };
      if (era === 'despedida') { dadoFinal(); pintarHistoria(); }
      modo(); limpiar(); casa();
    }
    pintar(); pintarIconos(); mensaje();
  }
  setInterval(() => {
    k++;
    if (escena.tipo === 'juego') pasoJuego();
    if (S.fase === 'fin' && escena.tipo === 'casa' && !document.hidden && !hayCapa() && ++finVisto > 100) otroHuevo();
    if (k % 80 === 0) { ponerAlDia(); if (sucio) guardar(); }
    dibujar();
  }, TICK);

  document.querySelectorAll('.bz-pata').forEach(b => b.addEventListener('click', () => { boton(b.dataset.b); dibujar(); }));
  cv.addEventListener('click', ev => { tocarPantalla(ev); dibujar(); });
  document.addEventListener('keydown', ev => {
    const m = { ArrowLeft: 'A', a: 'A', Enter: 'B', ' ': 'B', b: 'B', ArrowRight: 'C', c: 'C', Escape: 'C' }[ev.key];
    if (m && !ev.target.closest('input,textarea')) { ev.preventDefault(); boton(m); dibujar(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); else { ponerAlDia(); dibujar(); pedirHora(); } });
  window.addEventListener('pageshow', ev => { if (ev.persisted) pedirHora(); });
  window.addEventListener('resize', () => { medir(); dibujar(); });
  const sonBtn = $('bz-sonido');
  const pintarSon = () => { sonBtn.textContent = sonido ? '🔊' : '🔇'; sonBtn.setAttribute('aria-label', sonido ? 'Quitar sonido' : 'Poner sonido'); };
  sonBtn.addEventListener('click', () => { sonido = !sonido; try { localStorage.setItem('bz-sonido', sonido ? '1' : '0'); } catch { } pintarSon(); SON.clic(); });
  pintarSon();

  // ---------- Generaciones y familia ----------
  function mini(fase, forma, fin, conColor) {
    const c = document.createElement('canvas'); c.width = 96; c.height = 64; c.className = 'bz-mini';
    const g = c.getContext('2d'); g.fillStyle = conColor ? '#f9e6c4' : COL.fondo; g.fillRect(0, 0, 96, 64);
    let s;
    if (fin) s = fin.m === 'gradua' ? SP.medalla : fin.m === 'campo' ? SP.casita : SP.maleta;
    else if (fase === 'huevo') s = SP.huevo;
    else { const p = petDe(fase, forma); s = p.a; }
    const pw = Math.min(3, Math.floor(80 / s[0].length), Math.floor(52 / s.length)), ox = Math.floor((96 - s[0].length * pw) / 2), oy = Math.floor((64 - s.length * pw) / 2);
    const t = conColor && enColor.get(s) || s;
    t.forEach((f, y) => [...f].forEach((ch, x) => { if (ch !== '.' && ch !== '-') { g.fillStyle = PAL[ch] || COL.tinta; g.fillRect(ox + x * pw, oy + y * pw, pw - (conColor ? 0 : .4), pw - (conColor ? 0 : .4)); } }));
    return c;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nombreDe = (fase, forma) => fase === 'adulta' ? FORMAS[forma] || 'Adulta' : fase === 'huevo' ? 'En el huevo' : FASES[fase] || '';
  function hace(t) {
    const m = Math.floor((ahora() - t) / MIN);
    const d = Math.floor(m / 1440);
    return m < 2 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : d === 1 ? 'ayer' : `hace ${d} días`;
  }
  function pintarHistoria() {
    const caja = $('bz-gens'), l = (S?.hist || []).slice().reverse();
    caja.hidden = !l.length;
    const ul = caja.querySelector('ul'); ul.innerHTML = '';
    l.forEach(h => {
      const li = document.createElement('li');
      li.appendChild(mini(h.fase, h.forma, null, h.hor >= 2));
      // las generaciones guardadas con versiones antiguas pueden no traer todos los datos: se omite lo que falte
      const datos = [FINES[h.m], h.edad || (h.dias != null ? `${h.dias} ${h.dias === 1 ? 'año' : 'años'}` : null), h.err != null ? `${h.err} ${h.err === 1 ? 'descuido' : 'descuidos'}` : null].filter(Boolean);
      const nom = h.fase ? esc(nombreDe(h.fase, h.forma)) : '';
      li.insertAdjacentHTML('beforeend', `<span class="crece"><b>Generación ${h.gen}${nom ? ' · ' + nom : ''}</b>${datos.length ? `<small>${datos.join(' · ')}</small>` : ''}</span>`);
      ul.appendChild(li);
    });
  }
  function pintarFamilia() {
    const caja = $('bz-familia'), l = D.familia || [];
    caja.hidden = !l.length;
    const ul = caja.querySelector('ul');
    l.forEach(f => {
      const li = document.createElement('li'); li.style.setProperty('--c', f.color);
      li.appendChild(mini(f.fase, f.forma, f.fase === 'fin' ? f.fin : null, tiene(2, f)));
      const viva = f.fase !== 'huevo' && f.fase !== 'fin' && (!nueva(f) || f.cal);
      const que = f.fase === 'fin' ? FINES[f.fin?.m] || 'Se despidió' : nombreDe(f.fase, f.forma) + (viva ? ` · ${edadDe(f, Math.min(ahora(), finDe(f)))}` : '');
      li.insertAdjacentHTML('beforeend', `<span class="crece"><b>Briska de ${esc(f.nombre)}</b><small>${esc(que)} · gen. ${f.gen}${f.hist ? ` · ${f.hist} criada${f.hist === 1 ? '' : 's'}` : ''}</small><small class="suave2">Última visita ${hace(f.t)}</small></span>`);
      ul.appendChild(li);
    });
  }

  medir();
  { const ultima = S?.t || ahora(); finVisto = S?.fase === 'fin' && S.dadoHecho ? 101 : 0; ponerAlDia(); if (ahora() - ultima > 10 * MIN) decir(resumenAusencia(ultima), 7000); guardar(); }
  function resumenAusencia(ultima) {
    const h = Math.floor((ahora() - ultima) / HORA);
    if (S.lista || S.fase === 'fin' || S.fase === 'huevo') return h >= 1 ? `Has vuelto después de ${h} h 👋` : '¡Hola otra vez! 👋';
    return `¡Has vuelto! ${h >= 1 ? `Hace ${h} h que no venías.` : ''} ${S.ll ? 'Briska te estaba llamando 🔔' : 'Briska te esperaba 🐾'}`;
  }
  dadoFinal();
  pintarHistoria(); pintarFamilia();
  new ResizeObserver(() => { medir(); dibujar(); }).observe(cv.parentElement);
  dibujar();
})();
