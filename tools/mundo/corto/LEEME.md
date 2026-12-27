# Corto «El pasaporte de las mil huellas · Episodio 1: China»

Corto mudo de 2 min 30 s (1080 × 1920, 30 fps) hecho con [Remotion](https://www.remotion.dev): vídeo escrito en React y renderizado en
esta máquina. El resultado va a `Seed/mundo/china/episodio1.mp4` (+ `episodio1.jpg`, el cartel) y se ve en `/Mundo/China`, con sesión.

- `src/piezas.jsx`: el recortable (fondos, Briska, Shi, sellos, bocadillos, la tira de Bripulgosa que hace de subtítulo).
- `src/Corto.jsx`: las once escenas y sus tiempos, en fotogramas desde el principio de cada una. El guion sale de `Seed/mundo/carta.md` y
  `Seed/mundo/china/llegada.md`.
- `public/`: las Briskas (del taller, `tools/briskas/taller.js`, a 920 px), la letra a pincel, el mapa y la música.

## Volver a renderizar

```
export PATH=$PATH:~/.local/node/bin LD_LIBRARY_PATH=~/.local/chromium-libs/usr/lib/x86_64-linux-gnu
B=~/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell
npm install
npx remotion still  src/index.jsx Episodio1 out/f.png --frame=1630 --scale=0.3 --browser-executable=$B   # un fotograma, para mirar
npx remotion render src/index.jsx Episodio1 out/episodio1.mp4 --codec=h264 --crf=24 --concurrency=2 --browser-executable=$B
```

`node_modules/` y `out/` no van al repo. Remotion es gratis para uso personal; su licencia está en el paquete.
En esta máquina no hay letras chinas ni emojis instalados: en el vídeo solo valen los caracteres del recorte de Ma Shan Zheng (`pincel.woff2`).

## Música

«Yu Da Ba Jiao» (雨打芭蕉, «Lluvia sobre el platanero»), CC BY-SA 4.0. Detalle en `Seed/mundo/china/CREDITOS.md`.
