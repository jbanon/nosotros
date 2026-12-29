// Entrada de Remotion: registra el corto y carga las letras (las mismas de la app).
import React from 'react';
import {Composition, registerRoot, staticFile, continueRender, delayRender} from 'remotion';
import {loadFont as cormorant} from '@remotion/google-fonts/CormorantGaramond';
import {loadFont as nunito} from '@remotion/google-fonts/Nunito';
import {Corto2, TOTAL2} from './Corto2.jsx';
import {Corto3, TOTAL3} from './Corto3.jsx';
import {Corto7, TOTAL7} from './Corto7.jsx';
import {Corto25, total25} from './Corto25.jsx';

cormorant('normal', {weights: ['600', '700'], subsets: ['latin']});
cormorant('italic', {weights: ['600', '700'], subsets: ['latin']});
nunito('normal', {weights: ['600', '700', '800'], subsets: ['latin']});
for (const [nombre, fichero] of [['Pincel', 'pincel.woff2'], ['PincelJa', 'pincelja.woff2'], ['PincelFi', 'pincelfi.woff2']]) {
  const espera = delayRender('Letra a pincel: ' + nombre);
  new FontFace(nombre, `url(${staticFile(fichero)})`).load().then(f => { document.fonts.add(f); continueRender(espera); }).catch(() => continueRender(espera));
}

registerRoot(() => <>
  <Composition id="Episodio1" component={Corto2} durationInFrames={TOTAL2} fps={30} width={1080} height={1920} />
  <Composition id="Episodio2" component={Corto3} durationInFrames={TOTAL3} fps={30} width={1080} height={1920} />
  <Composition id="Episodio7" component={Corto7} durationInFrames={TOTAL7} fps={30} width={1080} height={1920} defaultProps={{conMusica: true}} />
  <Composition id="Episodio25" component={Corto25} durationInFrames={total25(false)} fps={30} width={1080} height={1920} defaultProps={{conMusica: true, conFamilia: false}} />
  <Composition id="Episodio25Familia" component={Corto25} durationInFrames={total25(true)} fps={30} width={1080} height={1920} defaultProps={{conMusica: true, conFamilia: true}} />
</>);
