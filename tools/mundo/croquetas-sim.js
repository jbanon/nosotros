// Simulador de «Croquetas al vapor»: un bot juega cada pantalla muchas veces con el mismo motor que el juego y dice si se puede
// pasar, cuánto se tarda y cuántos croquetazos se lleva. Sirve para poner el «par» (tiempo de la 2.ª estrella) y afinar las pantallas.
//   node tools/mundo/croquetas-sim.js            → todas, bot fino y bot torpe, 40 partidas cada uno
//   node tools/mundo/croquetas-sim.js 3 200      → la pantalla 3, 200 partidas
// El bot fino mira 0,9 s por delante; el torpe decide 5 veces por segundo, mira 0,45 s y a veces se despista: se parece más a una persona.
const path = require('path'), fs = require('fs');
const M = require(path.join(__dirname, '../../wwwroot/js/mundo/croquetas-motor.js')), AJ = M.AJ;
const niveles = JSON.parse(fs.readFileSync(path.join(__dirname, '../../Seed/mundo/china/croquetas.json'), 'utf8')).pantallas;

// generador con semilla (mulberry32), para que cada tanda se pueda repetir
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ¿Cuánto aguanta Briska sin que le den si hace «dir» durante «seg» segundos? (con tirar o sin tirar al principio)
function aguante(st, dir, ver, seg, tira) {
  const c = M.clonar(st), vidas = c.vidas, esc = c.jug.escudo, pasos = Math.round(seg / AJ.DT);
  let reventadas = c.reventadas;
  for (let i = 0; i < pasos; i++) {
    M.paso(c, { izq: dir < 0, der: dir > 0, arr: ver < 0, aba: ver > 0, tira: tira && i === 0 });
    if (c.vidas < vidas || (esc && !c.jug.escudo)) return { t: i * AJ.DT, pum: c.reventadas - reventadas };
    if (c.estado !== 'jugando') break;
  }
  return { t: seg, pum: c.reventadas - reventadas };
}

function partida(nivel, bot, rnd) {
  const st = M.crear(nivel), cada = Math.round(1 / (bot.hz * AJ.DT));
  let dir = 0, ver = 0, i = 0, tira = false;
  // el piso (con escalera) sobre el que bota una croqueta, o el suelo: a esa altura hay que estar para pincharla
  const alturaDe = b => Math.min(AJ.H, ...st.escaleras.filter(e => st.tablas.some(t => Math.abs(t.y - e.y) < .5 && b.x > t.x && b.x < t.x + t.w && b.y < t.y)).map(e => e.y));
  const limite = 400 / AJ.DT;
  let pasosEsc = 0, pasosPiso = 0;
  while (st.estado === 'jugando' && i < limite) {
    tira = false;
    if (i % cada === 0) {
      if (rnd() < bot.despiste) { /* se queda como estaba */ }
      else {
        // la mejor de las tres direcciones: primero no morir; después, acercarse a la croqueta más baja o al premio
        const j = st.jug, sube = M.escaleraA(st, -1), baja = M.escaleraA(st, 1);
        const mov = j.esc ? [[0, -1], [0, 0], [0, 1]] : [[-1, 0], [0, 0], [1, 0], ...(sube ? [[0, -1]] : []), ...(baja ? [[0, 1]] : [])];
        const ops = mov.map(([d, v]) => ({ d, v, a: aguante(st, d, v, bot.mira, false).t }));
        const mejor = Math.max(...ops.map(o => o.a));
        // a por el premio que tenga a su altura; si no, a por la croqueta más baja de su altura; si no hay, a por la más baja de todas
        const piso = j.esc ? null : j.y, orden = (a, b) => b.y - a.y;
        const obj = st.premios.find(q => q.y > j.y - 80 && q.y < j.y + 12) || st.bolas.filter(b => alturaDe(b) === piso).sort(orden)[0] || st.bolas.slice().sort(orden)[0];
        let qd = 0, qv = 0;
        if (obj) {
          const meta = obj.s === undefined ? j.y : alturaDe(obj);
          if (j.esc) qv = meta < j.y ? -1 : 1;                                   // en la escalera: hacia donde esté lo que busca
          else if (meta < j.y - .5) {                                           // está en un piso de más arriba: a su escalera
            const e = st.escaleras.find(e => Math.abs(e.y - meta) < .5 && Math.abs(e.b - j.y) < .5);
            if (e && Math.abs(e.x - j.x) <= AJ.ESCALERA) qv = -1; else if (e) qd = Math.sign(e.x - j.x); else qd = Math.sign(Math.round((obj.x - j.x) / 6));
          } else qd = Math.sign(Math.round((obj.x - j.x) / 6));                 // a su altura o más abajo: andando (si se acaba el piso, cae)
        }
        const buenas = ops.filter(o => o.a >= mejor - .05);
        ({ d: dir, v: ver } = buenas.find(o => o.d === qd && o.v === qv) || buenas.find(o => o.d === 0 && o.v === 0) || buenas[0]);
        // tirar si el palillo de ahora mismo va a reventar algo y no nos pone en peligro
        if (st.palillos.filter(p => !p.clavado).length < (st.jug.doble ? 2 : 1)) {
          const con = aguante(st, dir, ver, Math.min(bot.mira, .8), true);
          if (con.pum > 0 && con.t >= Math.min(mejor, .5)) tira = true;
        }
      }
    }
    M.paso(st, { izq: dir < 0, der: dir > 0, arr: ver < 0, aba: ver > 0, tira });
    if (st.jug.esc) pasosEsc++; else if (st.jug.y < AJ.H - 1) pasosPiso++;
    i++;
  }
  return { gana: st.estado === 'ganada', seg: st.t, golpes: st.golpes, puntos: M.puntosFinales(nivel, st), cuelga: st.estado === 'jugando', arriba: (pasosEsc + pasosPiso) * AJ.DT, tiempo: st.limite > 0 && st.estado === 'perdida' && st.t >= st.limite };
}

const BOTS = { fino: { hz: 30, mira: .9, despiste: 0 }, torpe: { hz: 5, mira: .45, despiste: .2 } };
const cual = +process.argv[2] || 0, veces = +process.argv[3] || 40;
const pct = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
let mal = false;
for (const n of niveles.filter(n => !cual || n.n === cual)) {
  for (const [nombre, bot] of Object.entries(BOTS)) {
    const rnd = azar(n.n * 1000 + (nombre === 'fino' ? 1 : 2)), rs = [];
    for (let k = 0; k < veces; k++) rs.push(partida(n, bot, rnd));
    const g = rs.filter(r => r.gana), seg = g.map(r => r.seg);
    const e = [1, 2, 3].map(x => g.filter(r => M.estrellas(n, r.seg, r.golpes) === x).length);
    console.log(`${n.n} ${n.nombre.padEnd(26)} ${nombre.padEnd(5)} gana ${String(Math.round(g.length / veces * 100)).padStart(3)} %  ` +
      (g.length ? `tiempo ${pct(seg, .1).toFixed(0)}/${pct(seg, .5).toFixed(0)}/${pct(seg, .9).toFixed(0)} s (par ${n.par})  golpes ${(g.reduce((s, r) => s + r.golpes, 0) / g.length).toFixed(1)}  ★ ${e.join('/')}  puntos ${Math.round(pct(g.map(r => r.puntos), .5))}` : '') +
      (n.escaleras ? `  arriba ${(rs.reduce((s, r) => s + r.arriba, 0) / veces).toFixed(0)} s` : '') + (n.limite ? `  sin tiempo ${rs.filter(r => r.tiempo).length}` : '') +
      (rs.some(r => r.cuelga) ? '  ¡HAY PARTIDAS QUE NO ACABAN!' : ''));
    if (nombre === 'fino' && g.length < veces * .9) mal = true;
  }
}
if (mal) { console.log('\nAlguna pantalla no la pasa ni el bot fino el 90 % de las veces: revisar.'); process.exit(1); }
