// Entrada de Remotion: registra el corto y carga las letras (las mismas de la app).
import React from 'react';
import {Composition, registerRoot, staticFile, continueRender, delayRender} from 'remotion';
import {loadFont as cormorant} from '@remotion/google-fonts/CormorantGaramond';
import {loadFont as nunito} from '@remotion/google-fonts/Nunito';
import {Corto2, TOTAL2} from './Corto2.jsx';

cormorant('normal', {weights: ['600', '700'], subsets: ['latin']});
cormorant('italic', {weights: ['600', '700'], subsets: ['latin']});
nunito('normal', {weights: ['600', '700', '800'], subsets: ['latin']});
const espera = delayRender('Letra a pincel');
new FontFace('Pincel', `url(${staticFile('pincel.woff2')})`).load().then(f => { document.fonts.add(f); continueRender(espera); }).catch(() => continueRender(espera));

registerRoot(() => <Composition id="Episodio1" component={Corto2} durationInFrames={TOTAL2} fps={30} width={1080} height={1920} />);
