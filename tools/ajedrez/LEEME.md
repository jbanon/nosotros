# Problemas de ajedrez

`Seed/ajedrez.json` sale de la **base de datos de problemas de Lichess** (dominio público, CC0): https://database.lichess.org/#puzzles

Para añadir más (o cambiar los 9 de ahora):
1. Bajar el CSV (`lichess_db_puzzle.csv.zst`, ~300 MB; para elegir sirve con los primeros 24 MB: `curl -r 0-24000000 -o puz.zst URL && zstd -dc puz.zst > puz.csv`).
2. Elegir con `elige.py` (filtra por tema `mateIn1|2|3`, popularidad ≥ 96 y partidas jugadas, y saca un JSON con `fen` y `jugadas`).
3. Comprobar en el navegador que cada problema acaba en mate con el motor de `js/ajedrez.js` (`window.ajedrez`: `legales`, `jugar`, `hayMate`) y añadirlo a `Seed/ajedrez.json`.

Formato: `jugadas` en UCI; la primera es del rival (deja la posición del problema) y después alternan las del que resuelve y las respuestas. En Lichess, `fen` es la posición *antes* de esa primera jugada.
