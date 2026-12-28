# Cortos de «El pasaporte de las mil huellas» (episodio 1: China; episodio 2: Japón)

Corto mudo de 1 min 26 s (1080 × 1920, 30 fps) hecho con [Remotion](https://www.remotion.dev): vídeo escrito en React y renderizado en
esta máquina. El resultado va a `Seed/mundo/china/episodio1.mp4` (+ `episodio1.jpg`, el cartel) y se ve en `/Mundo/China`, con sesión.

- `src/piezas.jsx`: el recortable (fondos, Briska, Shi, sellos, bocadillos, la tira de Bripulgosa que hace de subtítulo).
- `src/tinta.jsx`: lo que le da nervio (cámara, salpicones de tinta, líneas de velocidad, golpes, pergamino, rótulos y cartelas).
- `src/Corto2.jsx`: las siete escenas y sus tiempos, en fotogramas desde el principio de cada una (segunda versión, de artes marciales;
  la primera, más larga y tranquila, está en el historial). El guion sale de `Seed/mundo/carta.md` y `Seed/mundo/china/llegada.md`.
- `public/familia/`: las caricaturas de la familia para los créditos. **No van al repo desde aquí**: antes de renderizar,
  `mkdir -p public/familia && cp ../../../Seed/pensar/img/{javi,raquel,naia,marcos,elsa,miranda,aroa}.jpg public/familia/`.
- `public/`: las Briskas (del taller, `tools/briskas/taller.js`, a 920 px), la letra a pincel, el mapa y la música.

## Volver a renderizar

```
export PATH=$PATH:~/.local/node/bin LD_LIBRARY_PATH=~/.local/chromium-libs/usr/lib/x86_64-linux-gnu
B=~/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell
npm install
npx remotion still  src/index.jsx Episodio1 out/f.png --frame=1630 --scale=0.3 --browser-executable=$B   # un fotograma, para mirar
npx remotion render src/index.jsx Episodio1 out/episodio1.mp4 --codec=h264 --crf=23 --concurrency=2 --browser-executable=$B
ffmpeg -i out/episodio1.mp4 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -c:a copy -movflags +faststart out/final.mp4   # a la mitad de peso
```

`node_modules/` y `out/` no van al repo. Remotion es gratis para uso personal; su licencia está en el paquete.
En esta máquina no hay letras chinas ni emojis instalados: en el vídeo solo valen los caracteres del recorte de Ma Shan Zheng (`pincel.woff2`).

## Música

Tambores de la Torre del Tambor de Pekín (dominio público) y una danza del león de Hong Kong (CC0), cortados a la medida de las
escenas con `musica.sh`. Detalle y enlaces en `Seed/mundo/china/CREDITOS.md`.

## Episodio 2: Japón

Mismo molde y mismas piezas. `src/Corto3.jsx` son sus siete escenas y `src/japon.jsx` el recortable nuevo (el santuario, el maestro
Baozi de cuerpo entero, la ola, la gente con paraguas, el bonsái y el melocotón). Composición `Episodio2`; resultado en
`Seed/mundo/japon/episodio2.mp4` (+ `episodio2.jpg`). Los kanji salen de `public/pincelja.woff2` (el recorte de Yuji Syuku de la app:
solo 史 日本 犬 着 絵 話 謎 遊 音). Música: `./musica3.sh carpeta` (taiko y la fiesta de un santuario, CC0; ver
`Seed/mundo/japon/CREDITOS.md`).

## Episodio 7: Laponia

Mismo molde. `src/Corto7.jsx` son sus siete escenas y `src/laponia.jsx` el recortable (la tundra, la aurora, la maestra Aila de cuerpo
entero, los renos, el trineo, la caja de juguetes y las huellas). Composición `Episodio7`; resultado en `Seed/mundo/laponia/episodio7.mp4`
(+ `episodio7.jpg`). El finés sale de `public/pincelfi.woff2` (el recorte de Josefin Sans de la app). El «cliente del norte» no sale ni se
nombra: solo sus huellas. **Falta la música** (`public/musica7.m4a` y el crédito `CREDITO_MUSICA7`); para mirar fotogramas sin ella,
`--props='{"conMusica":false}'`.

