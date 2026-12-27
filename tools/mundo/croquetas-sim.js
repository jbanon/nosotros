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
function aguante(st, dir, seg, tira) {
  const c = M.clonar(st), vidas = c.vidas, esc = c.jug.escudo, pasos = Math.round(seg / AJ.DT);
  let reventadas = c.reventadas;
  for (let i = 0; i < pasos; i++) {
    M.paso(c, { izq: dir < 0, der: dir > 0, tira: tira && i === 0 });
    if (c.vidas < vidas || (esc && !c.jug.escudo)) return { t: i * AJ.DT, pum: c.reventadas - reventadas };
    if (c.estado !== 'jugando') break;
  }
  return { t: seg, pum: c.reventadas - reventadas };
}

function partida(nivel, bot, rnd) {
  const st = M.crear(nivel), cada = Math.round(1 / (bot.hz * AJ.DT));
  let dir = 0, i = 0, tira = false;
  const limite = 400 / AJ.DT;
  while (st.estado === 'jugando' && i < limite) {
    tira = false;
    if (i % cada === 0) {
      if (rnd() < bot.despiste) { /* se queda como estaba */ }
      else {
        // la mejor de las tres direcciones: primero no morir; después, acercarse a la croqueta más baja o al premio
        const ops = [-1, 0, 1].map(d => ({ d, a: aguante(st, d, bot.mira, false).t }));
        const mejor = Math.max(...ops.map(o => o.a));
        const obj = st.premios.find(q => q.y > AJ.H - 80) || st.bolas.slice().sort((a, b) => b.y - a.y)[0];
        const quiero = obj ? Math.sign(Math.round((obj.x - st.jug.x) / 6)) : 0;
        const buenas = ops.filter(o => o.a >= mejor - .05);
        dir = (buenas.find(o => o.d === quiero) || buenas.find(o => o.d === 0) || buenas[0]).d;
        // tirar si el palillo de ahora mismo va a reventar algo y no nos pone en peligro
        if (st.palillos.filter(p => !p.clavado).length < (st.jug.doble ? 2 : 1)) {
          const con = aguante(st, dir, Math.min(bot.mira, .8), true);
          if (con.pum > 0 && con.t >= Math.min(mejor, .5)) tira = true;
        }
      }
    }
    M.paso(st, { izq: dir < 0, der: dir > 0, tira });
    i++;
  }
  return { gana: st.estado === 'ganada', seg: st.t, golpes: st.golpes, puntos: M.puntosFinales(nivel, st), cuelga: st.estado === 'jugando' };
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
      (rs.some(r => r.cuelga) ? '  ¡HAY PARTIDAS QUE NO ACABAN!' : ''));
    if (nombre === 'fino' && g.length < veces * .9) mal = true;
  }
}
if (mal) { console.log('\nAlguna pantalla no la pasa ni el bot fino el 90 % de las veces: revisar.'); process.exit(1); }
