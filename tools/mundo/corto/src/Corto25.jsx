// «El pasaporte de las mil huellas · Episodio 25: España». El último: la vuelta a casa. Mismo molde que los demás (leyenda en
// pergamino, la verdad, la maestra, el entrenamiento de las cinco pruebas, el momento y el sello) y un remate más largo y más quieto.
// Cine mudo con música. 1080 × 1920 a 30 fps. El guion sale de Seed/mundo/espana/llegada.md y sello.md:
// lo que dicen los personajes y lo que pasa está allí; las cartelas del entrenamiento salen de los textos de las cinco pruebas, y el
// «Cuenta la leyenda…», la verdad y los créditos son el molde de la serie.
// La escena de la familia (`conFamilia`) está hecha pero apagada: la decide Javier. Sin diálogos: solo están en la puerta, esperando.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, Series, staticFile, useCurrentFrame, Easing} from 'remotion';
import {C, SERIF, SANS, tramo, Papel, Briska, Bocadillo} from './piezas.jsx';
import {clave, Camara, Salpicon, Mancha, Velocidad, Rayos, Golpe, Rollo, Rotulazo, Cartela} from './tinta.jsx';
import {Fondo, Creditos} from './Corto2.jsx';
import {E, Calle, Gunnar, Tortuga, Pinguino, Llama, Cubo, Caja, Farola, Huella, Tortilla, Morcilla} from './espana.jsx';

const T = 60, D = 135, RAFAGA = 96, FAMILIA = 180;
export const ESCENAS25 = [240, 180, 240, T + 5 * D + RAFAGA, 360, 330, 360, 390];
export const total25 = conFamilia => ESCENAS25.reduce((a, b) => a + b, 0) + (conFamilia ? FAMILIA : 0);
export const TOTAL25 = total25(false);
const Pulga = ({x, y, k = 200, giro = 0}) => { const f = useCurrentFrame(); return <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: x, top: y, width: k, transform: `rotate(${giro + Math.sin(f / 7) * 4}deg)`, filter: 'drop-shadow(0 8px 6px rgba(40,20,5,.3))'}} />; };
/** La ficha de cada prueba, con su sello en español. */
const Ficha = ({sello, titulo, color = E.rojo}) => {
  const f = useCurrentFrame();
  const u = clave(f, [0, 6, 10], [1.8, .95, 1], Easing.out(Easing.quad));
  return (
    <div style={{position: 'absolute', left: 50, top: 120, display: 'flex', alignItems: 'center', gap: 26, transformOrigin: '0 0', transform: `scale(${u}) rotate(-3deg)`, opacity: Math.min(1, f / 3)}}>
      <div style={{width: 210, height: 170, display: 'grid', placeItems: 'center', background: color, color: '#fff', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: sello.length > 5 ? 44 : 60, lineHeight: 1, paddingBottom: 8, boxSizing: 'border-box', borderRadius: '30px 24px 34px 20px', boxShadow: `0 10px 0 ${E.tinta}, inset 0 0 0 8px ${color}, inset 0 0 0 13px rgba(255,255,255,.7)`}}>{sello}</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 112, lineHeight: 1, color: '#fff', WebkitTextStroke: `3px ${E.tinta}`, paintOrder: 'stroke fill', textShadow: `0 8px 0 ${E.tinta}`}}>{titulo}</div>
    </div>
  );
};

// ---------- 1 · La leyenda, en pergamino: la vuelta al mundo ----------
const Leyenda = () => {
  const f = useCurrentFrame();
  const abre = tramo(f, 0, 50, Easing.out(Easing.cubic)), zoom = clave(f, [40, 240], [1, 1.22]);
  const a = clave(f, [70, 240], [-3.6, -.5], Easing.inOut(Easing.quad)), R = 252;
  return (
    <Rollo abre={abre}>
      <Camara zoom={zoom} x={540} y={900}>
        <Papel color="#f3e4c4">
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#2b1d33 0%,#5a3a5e 50%,#f3e4c4 80%)', opacity: tramo(f, 30, 80)}} />
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: tramo(f, 40, 80)}}>
            <g transform="translate(540 900) scale(.78) translate(-540 -900)"><circle cx="540" cy="900" r="300" fill="#3d5a80" stroke={E.tinta} strokeWidth="10" />
            <g fill="#6f9a5c" stroke={E.tinta} strokeWidth="6" strokeLinejoin="round" transform={`rotate(${f * .4} 540 900)`}>
              <path d="M400 720q60 -50 130 -10q30 40 -10 90q-50 30 -110 0q-40 -40 -10 -80z" /><path d="M600 860q70 -20 110 40q10 70 -50 110q-60 0 -80 -60q-10 -50 20 -90z" /><path d="M380 960q50 -10 80 40q0 60 -50 80q-50 -20 -50 -70q0 -30 20 -50z" />
            </g>
            <path d="M330 760a250 250 0 0 1 150 -110" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" opacity=".3" /></g>
          </svg>
          {f > 70 && <Briska cual="viajera" x={540 + Math.cos(a) * R} y={900 + Math.sin(a) * R} k={180} gira={a * 57.3 + 90} brinco={Math.abs(Math.sin(f / 4)) * 14} respira={false} silueta opacidad={tramo(f, 70, 86)} />}
        </Papel>
      </Camara>
      <Rotulazo txt="Cuenta la leyenda…" y={1300} de={62} a={128} tam={96} color={C.crema} giro={-2} />
      <Rotulazo txt="…que una perra dio la vuelta al mundo." y={1270} de={130} a={186} tam={80} color={C.crema} giro={-2} ancho={720} />
      <Rotulazo txt="Veinticuatro países. Y volvió sin preguntar cuánto faltaba." y={1250} de={188} a={240} tam={64} color={E.oro} sombra="rgba(43,29,51,.95)" giro={2} ancho={700} />
    </Rollo>
  );
};

// ---------- 2 · La verdad: por una vez, es verdad (y el billete, entero) ----------
const Billete = ({x, y, giro = -8}) => (
  <svg width="520" height="250" viewBox="-260 -125 520 250" style={{position: 'absolute', left: x - 260, top: y - 125, overflow: 'visible', transform: `rotate(${giro}deg)`}}>
    <g stroke={E.tinta} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-240 -100h480v70a30 30 0 0 0 0 60v70h-480v-70a30 30 0 0 0 0 -60z" fill={E.papel} />
      <path d="M110 -100v200" strokeDasharray="14 14" fill="none" strokeWidth="5" />
      <path d="M-150 100q-6 40 10 50q16 -10 10 -50z M-40 100q-6 30 8 38q14 -8 8 -38z" fill="#8fb7d6" strokeWidth="5" />
    </g>
    <text x="-70" y="-30" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="34" letterSpacing="5" fill={E.rojo}>BILLETE</text>
    <text x="-70" y="40" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight="700" fontSize="58" fill={E.tinta}>Etiopía · casa</text>
  </svg>
);
const Verdad = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 8, 96, 108, 180], [1.9, 1, 1, 1.25, 1.32], Easing.out(Easing.cubic));
  const anda = f < 90;
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={540} y={clave(f, [96, 108], [1100, 1200])} tiembla={f < 10 ? 30 - f * 3 : 0}>
        <Calle buzon={false} />
        <Farola x={360} />
        <Briska cual="viajera" x={clave(f, [0, 90], [-160, 560], Easing.out(Easing.quad))} y={1560} k={420} brinco={anda ? Math.abs(Math.sin(f / 4)) * 22 : 0} />
        <Pulga x={60} y={1330} k={220} />
        {f >= 108 && <div style={{position: 'absolute', inset: 0, opacity: tramo(f, 108, 118), transform: `translateY(${(1 - tramo(f, 108, 120, Easing.out(Easing.back(1.6)))) * 80}px)`}}><Billete x={540} y={820} /></div>}
      </Camara>
      {f < 3 && <AbsoluteFill style={{background: '#fff'}} />}
      <Rotulazo txt="Esta vez, la leyenda no exagera." y={560} de={14} a={96} tam={116} color="#fff" sombra={E.noche} giro={-4} ancho={920} />
      <Cartela txt="Y no se ha comido el billete. Lo ha traído en la boca. Mojado, pero entero." de={104} a={176} tam={54} />
    </AbsoluteFill>
  );
};

// ---------- 3 · La maestra: en esta casa no hay ninguna… hasta que se sienta ----------
const Maestra = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 18, 20, 38, 40, 58, 60, 116, 126], [1, 1, 1.4, 1.4, 1.9, 1.9, 2.4, 2.4, 1.05], Easing.out(Easing.quad));
  const baja = clave(f, [130, 146], [-500, 1246], Easing.in(Easing.quad));
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={clave(f, [0, 116, 126], [845, 845, 540])} y={clave(f, [0, 60, 116, 126], [1400, 1380, 1380, 1100])} tiembla={[20, 40, 60].some(g => f >= g && f < g + 5) || (f >= 146 && f < 152) ? 26 : 0}>
        <Calle />
        {f >= 60 && <Briska cual="viajera" x={845} y={1548} k={clave(f, [60, 70], [200, 380], Easing.out(Easing.back(2)))} espejo gira={f > 196 && f < 226 ? -4 : 0} />}
        {f >= 130 && <Gunnar x={600} y={baja} k={1} pico={f > 148 && f < 190 || f > 226 ? Math.abs(Math.sin(f / 2)) * 8 : 0} />}
      </Camara>
      {f >= 60 && f < 118 && <Velocidad cx={540} cy={900} hueco={470} color="rgba(255,255,255,.7)" />}
      <Cartela txt="En esta casa no hay ningún maestro. Hay un felpudo, que no cuenta." de={4} a={58} tam={54} />
      <Golpe de={60} x={540} y={1100} r={520} />
      <Rotulazo txt="La maestra Briska" y={1330} de={66} a={118} tam={128} color="#fff" sombra={E.noche} giro={-3} />
      <Bocadillo x={400} y={560} ancho={640} quien="El maestro Gunnar" txt="Para pasar, un pescado." de={150} a={192} pico="der" tam={66} />
      <Bocadillo x={660} y={640} ancho={600} quien="Briska" txt="Esta es mi casa." de={194} a={226} pico="der" tam={76} />
      <Bocadillo x={400} y={560} ancho={520} quien="El maestro Gunnar" txt="Pues medio." de={228} a={240} pico="der" tam={84} />
    </AbsoluteFill>
  );
};

// ---------- 4 · El entrenamiento: todo otra vez, en el pasillo ----------
const CUADRO = {x: 150, y: 520, w: 780, h: 600};
const Entrenamiento = () => {
  const f = useCurrentFrame();
  const cual = Math.min(4, Math.floor((f - T) / D)), g = f - T - cual * D;
  const rafaga = f >= T + 5 * D;
  return (
    <AbsoluteFill style={{background: E.noche}}>
      {f < T && <AbsoluteFill style={{background: E.rojo}}>
        <Mancha x={540} y={960} r={520} color={E.noche} semilla={5} k={clave(f, [0, 10], [0, 1], Easing.out(Easing.back(1.5)))} />
        <Rotulazo txt="El entrenamiento" y={800} de={6} tam={150} color="#fff" giro={-5} />
        <Rotulazo txt="(última parte: en el pasillo de casa)" y={1130} de={26} tam={62} color={E.oro} giro={-5} cursiva />
      </AbsoluteFill>}

      {/* jugar · reflejos: el torneo, una casilla por país */}
      <Sequence from={T} durationInFrames={D}><Fondo a="#f2a65a" b="#fbe3bd">
        <Camara zoom={clave(g, [0, 135], [1, 1.08])} x={540} y={1000}>
          {Array.from({length: 24}, (_, i) => {
            const x = 150 + (i % 4) * 260, y = 470 + Math.floor(i / 4) * 150, puesta = g > 8 + i * 4.4, u = clave(g, [8 + i * 4.4, 14 + i * 4.4], [1.7, 1], Easing.out(Easing.quad));
            return <div key={i} style={{position: 'absolute', left: x - 110, top: y - 60, width: 220, height: 120, borderRadius: 22, background: puesta ? [E.rojo, E.verde, E.azul, '#7a4a9a'][i % 4] : E.papel, border: `7px solid ${E.tinta}`, transform: `scale(${puesta ? u : 1}) rotate(${(i % 3 - 1) * 2}deg)`, display: 'grid', placeItems: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 64, color: puesta ? '#fff' : '#d8c8a8'}}>{i + 1}</div>;
          })}
          <Briska cual="milhuellas" x={540} y={1700} k={330} brinco={Math.abs(Math.sin(g / 5)) * 18} />
        </Camara>
        <Ficha sello="jugar" titulo="Reflejos" />
        <Cartela txt={g < 46 ? 'Veinticuatro juegos. Ya los ganó.' : g < 92 ? 'Allí. Aquí no ha ganado nada todavía.' : 'Todos otra vez. Con los maestros mirando.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* mirar · paciencia: tres fotos de aquí al lado */}
      <Sequence from={T + D} durationInFrames={D}><Fondo a="#fbf3e2" b="#e0c8a6">
        <Camara zoom={clave(g, [0, 86, 96, 135], [1.02, 1.02, 1.3, 1.36])} x={540} y={clave(g, [86, 96], [960, 1100])}>
          <div style={{position: 'absolute', left: CUADRO.x - 26, top: CUADRO.y - 26, width: CUADRO.w + 52, height: CUADRO.h + 52, background: '#6b4a2e', borderRadius: 14, boxShadow: '0 24px 40px rgba(40,20,5,.35)'}} />
          <div style={{position: 'absolute', left: CUADRO.x, top: CUADRO.y, width: CUADRO.w, height: CUADRO.h, overflow: 'hidden', background: E.cielo}}>
            <div style={{position: 'absolute', left: -150, top: -640, width: 1080, height: 1920}}><Calle buzon={false} /></div>
            {Array.from({length: 12}, (_, i) => {
              const orden = [5, 0, 9, 3, 7, 1, 10, 4, 8, 2, 6, 11][i], puesta = g > 10 + orden * 7;
              return puesta ? null : <div key={i} style={{position: 'absolute', left: (i % 4) * CUADRO.w / 4, top: Math.floor(i / 4) * CUADRO.h / 3, width: CUADRO.w / 4, height: CUADRO.h / 3, background: '#efe2c8', boxShadow: 'inset 0 0 0 4px #c9b28a'}} />;
            })}
            {Array.from({length: 3}, (_, i) => <div key={'v' + i} style={{position: 'absolute', left: (i + 1) * CUADRO.w / 4 - 2, top: 0, width: 4, height: CUADRO.h, background: 'rgba(255,255,255,.35)'}} />)}
            {Array.from({length: 2}, (_, i) => <div key={'h' + i} style={{position: 'absolute', top: (i + 1) * CUADRO.h / 3 - 2, left: 0, height: 4, width: CUADRO.w, background: 'rgba(255,255,255,.35)'}} />)}
          </div>
          <Briska cual="botijo" x={540} y={1700} k={400} gira={g > 96 ? clave(g, [96, 104], [0, 12]) : 0} />
        </Camara>
        <Ficha sello="mirar" titulo="Paciencia" color={E.verde} />
        <Cartela txt={g < 56 ? 'Ha dado la vuelta al mundo para ver cosas.' : g < 98 ? 'Estas estaban a la vuelta de la esquina.' : 'Las mira como si fueran nuevas. Lo son.'} de={8} a={D - 1} tam={58} />
      </Fondo></Sequence>

      {/* oler · olfato: el trozo que falta */}
      <Sequence from={T + 2 * D} durationInFrames={D}><Fondo a="#e9d2a8" b="#fbf3e2">
        <Camara zoom={clave(g, [0, 50, 60, 135], [1, 1, 1.14, 1.18])} x={clave(g, [50, 60], [540, 600])} y={clave(g, [50, 60], [1100, 1000])} tiembla={g >= 50 && g < 56 ? 22 : 0}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><rect y="1100" width="1080" height="820" fill="#c79a62" /><rect y="1100" width="1080" height="16" fill={E.tinta} opacity=".4" /></svg>
          <Tortilla x={540} y={1120} k={1.5} />
          <Briska cual="tortilla" x={540} y={1650} k={380} gira={clave(g, [70, 90, 110], [0, -10, 10])} />
        </Camara>
        {g > 12 && g < 50 && <Rotulazo txt="snif, snif" y={640} de={12} a={50} tam={90} color={E.rojo} sombra="#fff" giro={6} />}
        <Golpe de={50} x={600} y={900} r={420} />
        <Ficha sello="oler" titulo="Olfato" color="#c9762a" />
        <Cartela txt={g < 50 ? 'Ha pasado algo en casa.' : g < 98 ? 'Falta un trozo.' : 'Por una vez, tiene coartada.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* oír · oído: hoy los cuentos los cuenta ella */}
      <Sequence from={T + 3 * D} durationInFrames={D}><AbsoluteFill>
        <Camara zoom={clave(g, [0, 60, 70, 135], [1, 1, 1.22, 1.28])} x={540} y={1150}>
          <Calle noche={1} buzon={false} />
          <Briska cual="quijota" x={330} y={1640} k={420} gira={g > 70 && g < 112 ? clave(g, [70, 90], [0, -8]) : Math.sin(g / 5) * 3} />
          <Gunnar x={800} y={1600} k={1.1} />
          {g >= 60 && <div style={{position: 'absolute', inset: 0, opacity: tramo(g, 60, 70), transform: `translateY(${(1 - tramo(g, 60, 72, Easing.out(Easing.back(1.8)))) * 60}px)`}}>
            <div style={{position: 'absolute', left: 300, top: 700, width: 480, height: 300, borderRadius: '50%', background: '#fff', border: `7px solid ${E.tinta}`}} />
            <Morcilla x={540} y={850} k={1.1} />
          </div>}
        </Camara>
        <Ficha sello="oír" titulo="Oído" color="#7a4a9a" />
        <Cartela txt={g < 60 ? 'Hoy los cuentos los cuenta ella.' : g < 104 ? 'En el cuento sale una morcilla.' : 'El cuento se ha parado ahí. Nadie sabe por qué. Todos lo saben.'} de={8} a={D - 1} tam={56} />
      </AbsoluteFill></Sequence>

      {/* recordar · memoria: el país de casa */}
      <Sequence from={T + 4 * D} durationInFrames={D}><Fondo a="#7a4f2e" b="#c9a27a">
        <Camara zoom={clave(g, [0, 135], [1, 1.12])} x={540} y={1000}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
            <path d="M0 0h1080v960q-200 140 -540 120t-540 -100z" fill="#5a3a22" />
            {/* un bisonte en el techo, a trazo rojo, y al lado una croqueta */}
            <g transform="translate(450 680) scale(1.15)" fill="none" stroke="#b8402e" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" opacity={tramo(g, 10, 50)}>
              <path d="M-200 60q-20 -120 80 -150q90 -30 160 20q60 -10 90 40q10 50 -30 70" /><path d="M-200 60l-10 90M-110 70l0 90M60 80l10 80M130 70l20 80" /><path d="M200 -30q30 -30 50 0" /><path d="M-200 60q-30 20 -40 60" />
            </g>
            <ellipse cx="850" cy="760" rx="62" ry="34" fill="#e59a2a" stroke="#b8402e" strokeWidth="10" opacity={tramo(g, 76, 86)} />
          </svg>
          <Briska cual="bisonte" x={540} y={1660} k={440} gira={clave(g, [20, 50, 80, 110], [0, -10, 10, 0])} />
        </Camara>
        <Ficha sello="recordar" titulo="Memoria" color={E.rojo} />
        <Cartela txt={g < 70 ? 'El país de casa era el que menos se sabía.' : 'Un bisonte en el techo de una cueva. El suyo lleva croqueta.'} de={8} a={D - 1} tam={58} />
      </Fondo></Sequence>

      {/* ráfaga final: las casillas del torneo */}
      {rafaga && (() => {
        const r = f - T - 5 * D, cortes = [0, 20, 38, 54, 68, 80, 90];
        const n = cortes.filter(c => r >= c).length - 1, dentro = r - cortes[n];
        const quien = ['botijo', 'tortilla', 'quijota', 'bisonte', 'milhuellas', 'botijo', 'milhuellas'][n], fondo = [E.rojo, '#c9762a', '#7a4a9a', E.verde, E.azul, E.rojo, E.verde][n];
        return <AbsoluteFill style={{background: fondo}}>
          <Rayos cx={540} cy={1000} color="rgba(255,255,255,.14)" giro={r * 2} />
          <Camara zoom={1 + dentro * .03} x={540} y={1000} tiembla={dentro < 3 ? 24 : 0}>
            <Briska cual={quien} x={540} y={1560} k={760} respira={false} espejo={n % 2 === 1} />
          </Camara>
          <Velocidad cx={540} cy={1000} hueco={560} opacidad={.5} />
          <Rotulazo txt={['4', '8', '12', '16', '20', '24', '24'][n] + ' de 24'} y={170} de={0} tam={130} color="#fff" giro={-4} fuente={SANS} cursiva={false} />
        </AbsoluteFill>;
      })()}
      {[1, 2, 3, 4].map(i => <Salpicon key={i} en={T + i * D} dur={18} color={i % 2 ? E.rojo : E.noche} semilla={i + 10} />)}
      <Salpicon en={T} dur={18} semilla={9} color={E.noche} /><Salpicon en={T + 5 * D} dur={16} color="#fff" semilla={15} />
    </AbsoluteFill>
  );
};

// ---------- 5 · El camino: los que no vuelan, no saltan y no ruedan ----------
const Camino = () => {
  const f = useCurrentFrame();
  const P = 120, s = f - P;   // hasta P, la fila que se queda atrás; después, al lado de la tortuga
  const paso = Math.sin(f / 6) * 8, corre = clave(f, [0, 360], [0, 900]);
  const farolas = dx => [0, 1, 2, 3].map(i => <Farola key={i} x={((i * 420 - dx) % 1680 + 1680) % 1680 - 300} />);
  return (
    <AbsoluteFill>
      {f < P ? <AbsoluteFill>
        <Camara zoom={clave(f, [0, 20, 120], [1.3, 1, 1.06])} x={540} y={1150}>
          <Calle casa={false} buzon={false} />
          {farolas(0)}
          <Caja x={120} y={1600} k={.9} />
          <Cubo x={330} y={1610} k={.9} />
          <Llama x={500} y={1600} k={.8} boca={Math.sin(f / 4) * 4} />
          <Pinguino x={660} y={1600} k={.9} />
          <Tortuga x={clave(f, [0, 120], [760, 800])} y={1640} k={.8} paso={paso} />
          <Briska cual="viajera" x={clave(f, [0, 50, 78, 120], [840, 1010, 1010, 930])} y={1620} k={300} espejo={f >= 62} brinco={f < 50 ? Math.abs(Math.sin(f / 4)) * 18 : 0} />
        </Camara>
        <Rotulazo txt="El tren de las cinco" y={300} de={4} a={52} tam={118} color="#fff" sombra={E.noche} giro={-4} ancho={960} />
        <Rotulazo txt="Once farolas." y={320} de={54} a={P - 2} tam={140} color={E.oro} sombra={E.noche} giro={-3} />
        <Cartela txt={f < 62 ? 'Llegan los últimos. No conocen el camino. Ella sí.' : 'A la segunda farola se vuelve. La fila se ha quedado en la primera.'} de={8} a={P - 2} tam={54} />
      </AbsoluteFill> : <AbsoluteFill>
        <Camara zoom={clave(s, [0, 20, 150, 170, 240], [1.25, 1.05, 1.05, 1.3, 1.36])} x={clave(s, [150, 170], [540, 620])} y={clave(s, [150, 170], [1150, 1300])}>
          <Calle casa={false} buzon={false} />
          {farolas(corre)}
          <Caja x={150} y={1600} k={.9} gira={corre} />
          <Llama x={330} y={1600} k={.8} paso={paso} boca={Math.sin(f / 4) * 4} />
          <Cubo x={500 + Math.sin(f / 9) * 6} y={1610} k={.8} />
          <Pinguino x={640} y={1600 - Math.abs(Math.sin(f / 6)) * 8} k={.9} />
          <Briska cual="viajera" x={850} y={1560} k={300} brinco={Math.abs(Math.sin(f / 9)) * 6} />
          <Tortuga x={800} y={1680} k={.9} paso={paso} />
        </Camara>
        <Rotulazo txt="No delante." y={300} de={P + 10} a={P + 60} tam={140} color="#fff" sombra={E.noche} giro={-4} />
        <Rotulazo txt="Al lado." y={300} de={P + 62} a={P + 150} tam={170} color={E.oro} sombra={E.noche} giro={3} />
        <Bocadillo x={600} y={640} ancho={760} quien="Briska" txt="Aquí hay una baldosa que se mueve. No la pise." de={P + 84} a={P + 150} pico="der" tam={58} />
        <Rotulazo txt="1 h 10 min" y={280} de={P + 172} a={P + 240} tam={170} color="#fff" sombra={E.noche} giro={-5} fuente={SANS} cursiva={false} />
        <Cartela txt={s < 84 ? 'Al paso de la tortuga. No resopla.' : s < 170 ? 'En cada farola se para y los cuenta. Cinco.' : 'Y no ha preguntado cuánto falta ni una vez.'} de={P + 8} a={P + 238} tam={56} />
      </AbsoluteFill>}
      {f >= P - 8 && f < P + 8 && <AbsoluteFill style={{background: '#fff', opacity: 1 - Math.abs(f - P) / 8}} />}
    </AbsoluteFill>
  );
};

// ---------- 6 · La semilla y el sello: «Tienes cuatro» ----------
const SelloFinal = () => {
  const f = useCurrentFrame();
  const P = 126, s = f - P;   // hasta P, la semilla; después, la hoja
  const hoyo = clave(f, [36, 70], [0, 1]);
  return (
    <AbsoluteFill>
      {f < P ? <AbsoluteFill>
        <Camara zoom={clave(f, [0, 30, 126], [1.3, 1.45, 1.6])} x={1000} y={1440} tiembla={f > 36 && f < 70 && f % 8 < 3 ? 12 : 0}>
          <Calle monticulo={hoyo} />
          <Briska cual="viajera" x={770} y={1590} k={340} gira={f > 30 && f < 76 ? 14 + Math.sin(f / 3) * 5 : 0} />
          <Pulga x={560} y={1500} k={90} />
        </Camara>
        <Rotulazo txt="La semilla" y={280} de={4} a={34} tam={140} color="#fff" sombra={E.noche} giro={-4} />
        <Rotulazo txt="Ya no se guarda." y={280} de={36} a={78} tam={120} color="#fff" sombra={E.noche} giro={3} />
        <Rotulazo txt="Se entierra." y={280} de={80} a={P - 2} tam={150} color={E.oro} sombra={E.noche} giro={-3} />
        <Cartela txt={f < 78 ? 'Once países debajo de la pata. Entera.' : 'De enterrar sabe. Se ha quedado con la nariz marrón.'} de={8} a={P - 2} tam={56} />
      </AbsoluteFill> : <Papel color={E.papel}>
        <Camara zoom={clave(s, [0, 96, 102, 204], [1.25, 1.25, 1, 1.08])} x={540} y={980} tiembla={s >= 96 && s < 106 ? 40 : 0}>
          <div style={{position: 'absolute', left: 150, top: 480, width: 780, height: 980, background: C.tarjeta, borderRadius: 34, border: `10px solid ${C.jadeOsc}`, boxShadow: '0 30px 60px rgba(40,20,5,.35)', transform: 'rotate(-3deg)'}}>
            <div style={{margin: '50px 60px 0', fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>Pasaporte de las mil huellas</div>
            <div style={{margin: '14px 60px 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, lineHeight: 1, color: C.tinta}}>España</div>
            <div style={{margin: '40px 60px', height: 520, border: `6px dashed ${C.linea}`, borderRadius: 26}} />
          </div>
          {/* su pata, con barro, que baja despacio y aprieta */}
          {s >= 60 && s < 110 && <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}><g transform={`translate(560 ${clave(s, [60, 92, 96, 102, 110], [-300, 760, 1010, 1010, -300], Easing.inOut(Easing.quad))})`}>
            <path d="M-80 -1100h160v1000q60 20 70 80q0 80 -60 90h-180q-60 -10 -60 -90q10 -60 70 -80z" fill="#2b2b2e" stroke="#151515" strokeWidth="10" strokeLinejoin="round" />{[-88, -30, 30, 88].map(x => <g key={x}><ellipse cx={x} cy={52} rx="30" ry="36" fill="#3d3d42" stroke="#151515" strokeWidth="8" /><path d={`M${x - 8} 84l8 16l8 -16z`} fill="#151515" /><ellipse cx={x} cy={64} rx="22" ry="14" fill={E.barro} /></g>)}<path d="M-50 -60q50 -24 100 0" fill="none" stroke="#6b6b78" strokeWidth="8" strokeLinecap="round" opacity=".6" />
          </g></svg>}
          {s >= 96 && <Huella x={560} y={1090} k={1.25} gira={-9} opacidad={.92} />}
        </Camara>
        <Bocadillo x={540} y={200} ancho={640} quien="Briska" txt="Yo no tengo sello." de={P + 6} a={P + 34} pico="izq" tam={72} />
        <Bocadillo x={540} y={200} ancho={640} quien="El maestro Meerkat" txt="Tienes cuatro." de={P + 34} a={P + 62} pico="der" tam={84} />
        <Golpe de={P + 96} x={560} y={1090} r={600} color="#fff4dc" borde={E.barro} />
        <Rotulazo txt="¡PLAF!" y={170} de={P + 98} a={P + 204} tam={230} color={E.barro} sombra={E.tinta} giro={-8} fuente={SANS} cursiva={false} />
        <Rotulazo txt="Veinticuatro hojas son de otros. La última es suya." y={1580} de={P + 126} tam={76} color={E.tinta} sombra="rgba(255,255,255,.95)" giro={-2} ancho={920} />
      </Papel>}
      {f >= P - 8 && f < P + 8 && <AbsoluteFill style={{background: '#fff', opacity: 1 - Math.abs(f - P) / 8}} />}
    </AbsoluteFill>
  );
};

// ---------- (apagada) · La familia, en la puerta. Sin diálogos: solo están ahí, esperando ----------
const QUIENES = ['javi', 'raquel', 'naia', 'marcos', 'elsa', 'miranda', 'aroa'];
const Familia = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Camara zoom={clave(f, [0, 180], [1, 1.1])} x={540} y={1200}>
        <Calle noche={1} monticulo={1} />
        {QUIENES.map((q, i) => { const de = 20 + i * 12, u = clave(f, [de, de + 8, de + 13], [0, 1.1, 1], Easing.out(Easing.quad)); return f < de ? null :
          <Img key={q} src={staticFile(`familia/${q}.jpg`)} style={{position: 'absolute', left: 60 + i * 140, top: 1130 + (i % 2) * 150, width: 126, height: 168, objectFit: 'cover', borderRadius: 14, border: `7px solid ${E.papel}`, boxShadow: '0 12px 20px rgba(0,0,0,.4)', transform: `rotate(${[-4, 3, -2, 4, -3, 2, -4][i]}deg) scale(${u})`}} />; })}
        <Briska cual="milhuellas" x={clave(f, [0, 60], [-200, 300], Easing.out(Easing.quad))} y={1700} k={340} brinco={f < 60 ? Math.abs(Math.sin(f / 4)) * 18 : f > 110 ? Math.abs(Math.sin(f / 4)) * 26 : 0} />
      </Camara>
      <Cartela txt="En la puerta había alguien más esperando." de={116} a={176} tam={58} />
    </AbsoluteFill>
  );
};

// ---------- 7 · El remate: la carta, y la semilla, que tarda lo que tarde ----------
const Remate = () => {
  const f = useCurrentFrame();
  const P = 150;   // hasta P, la carta; después, la puerta
  return (
    <AbsoluteFill>
      {f < P ? <Papel color={E.papel}>
        <div style={{position: 'absolute', left: 90, top: 470, width: 900, padding: '70px 70px 90px', boxSizing: 'border-box', background: '#fff', borderRadius: 12, boxShadow: '0 30px 60px rgba(40,20,5,.3)', transform: `rotate(${clave(f, [0, 150], [-3, -1])}deg) translateY(${(1 - tramo(f, 0, 14, Easing.out(Easing.back(1.4)))) * 300}px)`}}>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 68, lineHeight: 1.2, color: C.tinta}}>Estimada Briska:</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 66, lineHeight: 1.2, color: C.tinta, marginTop: 40, opacity: tramo(f, 16, 28)}}>
            En su expediente hemos tachado la palabra{' '}
            <span style={{position: 'relative', display: 'inline-block'}}>«aspirante»<span style={{position: 'absolute', left: -6, top: '54%', height: 9, borderRadius: 5, background: E.rojo, width: `${tramo(f, 44, 58) * 106}%`, transform: 'rotate(-3deg)'}} /></span>.
          </div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 66, lineHeight: 1.2, color: C.tinta, marginTop: 40, opacity: tramo(f, 70, 82)}}>No hemos escrito otra en su lugar. Esa no nos toca ponerla a nosotros.</div>
          <div style={{position: 'absolute', right: 50, bottom: -70, opacity: tramo(f, 96, 104)}}><Huella x={110} y={0} k={.5} color={E.tinta} gira={12} /></div>
        </div>
        <Cartela txt="P. D.: Hemos revisado la norma tres. Se admite equipaje de mano." de={100} a={P - 2} tam={54} />
        <Pulga x={860} y={1480} k={150} />
      </Papel> : <AbsoluteFill>
        <Camara zoom={clave(f, [P, P + 40, 360], [1.45, 1.2, 1.45])} x={1000} y={1400}>
          <Calle noche={1} monticulo={1} />
          <Briska cual="milhuellas" x={770} y={1600} k={340} />
          <Pulga x={560} y={1510} k={80} />
        </Camara>
        <Bocadillo x={540} y={330} ancho={620} quien="Briska" txt="¿Cuánto falta?" de={P + 24} a={P + 62} pico="der" tam={84} />
        <Bocadillo x={460} y={330} ancho={560} quien="Bripulgosa" txt="¿Para qué?" de={P + 62} a={P + 92} pico="izq" tam={84} />
        <Bocadillo x={540} y={330} ancho={620} quien="Briska" txt="Para que salga." de={P + 92} a={P + 126} pico="der" tam={84} />
        <Bocadillo x={460} y={330} ancho={560} quien="Bripulgosa" txt="No lo sé." de={P + 126} a={P + 156} pico="izq" tam={84} />
        <Bocadillo x={540} y={330} ancho={460} quien="Briska" txt="Vale." de={P + 156} a={P + 190} pico="der" tam={100} />
        <Cartela txt="Y se ha quedado mirando. Sin prisa." de={P + 168} a={P + 208} tam={62} />
      </AbsoluteFill>}
      {f >= P - 10 && f < P + 10 && <AbsoluteFill style={{background: E.noche, opacity: 1 - Math.abs(f - P) / 10}} />}
    </AbsoluteFill>
  );
};

export const CREDITO_MUSICA25 = <>Música, a la guitarra: Granados, Danza española n.º 5 (Sharon Isbin, 2009, CC BY 3.0); Tárrega, «Capricho árabe» (Agustín Barrios, disco de 1928, dominio público) y «Recuerdos de la Alhambra» (Carlo Alberto Boni, 2011, CC BY-SA 3.0). Wikimedia Commons</>;

const Fin = () => <Creditos musica={CREDITO_MUSICA25} sello="España" fuente={SERIF} tamSello={.6} titulo="Episodio 25: España" briska="milhuellas" con={<>Con Briska, Bripulgosa<br />y veinticuatro maestros</>}
  gracias="Sin ellos, esto no sería casa." sigue="Veinticinco hojas llenas. Fin. (La semilla, todavía no.)" />;
export const Corto25 = ({conMusica = true, conFamilia = false}) => {
  const lista = [[Leyenda, 0], [Verdad, 1], [Maestra, 2], [Entrenamiento, 3], [Camino, 4], [SelloFinal, 5], ...(conFamilia ? [[Familia, -1]] : []), [Remate, 6], [Fin, 7]];
  const dur = lista.map(([, i]) => i < 0 ? FAMILIA : ESCENAS25[i]), inicio = dur.map((_, i) => dur.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <AbsoluteFill style={{background: E.noche}}>
      <Series>
        {lista.map(([Escena], i) => <Series.Sequence key={i} durationInFrames={dur[i]}><Escena /></Series.Sequence>)}
      </Series>
      {inicio.slice(2).map((en, i) => <Salpicon key={i} en={en} dur={24} color={i === 2 ? E.rojo : E.noche} semilla={i + 2} />)}
      {conMusica && <Audio src={staticFile(conFamilia ? 'musica25f.m4a' : 'musica25.m4a')} />}
    </AbsoluteFill>
  );
};
