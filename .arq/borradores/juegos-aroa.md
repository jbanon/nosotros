# Dos juegos de Aroa: «Sopa de Briska» y «¿Qué marca es?» (Javier, 2026-12-30)

Aroa escribió un planteamiento (prompt de dos `.html` sueltos con economía en `localStorage`). Javier: «saca la idea, no
la especificación literal. Adelante». Se toman su idea, su estilo y sus palabras; lo técnico va a la manera de la app.

## Común a los dos
- Juegos de la app en `/Juegos/Sopa` y `/Juegos/Marcas`, abiertos ya y **fuera del viaje de Briska**. Tarjeta en Juegos,
  Récords y Salón con `Marcas.Apuntar` (solo familia).
- **Estilo que pide Aroa: sobrio**, formas geométricas, SVG propio, **sin sonido** y sin animaciones infantiles. Modo
  oscuro, alto contraste, áreas táctiles cómodas. Teclado completo (flechas/WASD, Enter/espacio, H pista, R reiniciar,
  Esc), ratón y táctil.
- Mascota: **Briska** sentada y erguida, dibujo sobrio (no caricatura), con pañuelo turquesa, rosa, azul y amarillo.
- **Medallas**: los dos juegos suman a un mismo contador por persona, **guardado en el servidor** (Config por usuario), con
  historial de lo cobrado para no cobrar dos veces lo mismo. No son dinero ni se cruzan con las Briskas del viaje ni con
  los Puntos Compactos del maquillaje.
- Créditos: «Idea: Aroa», en pantalla y en CREDITOS.

## «Sopa de Briska» (sopa de letras)
- 10 niveles, tablero de 8×8 que crece hasta 13×13. Elegir nivel entre los ya abiertos.
- Palabras (de Aroa, tal cual salvo grafía de la app):
  1. Familia: Aroa, Briska, Javi, Raquel, Naia, Marcos, Miranda, Elsa.
  2. Briskas de Aroa: «Brisca Berth, Anguro, Cachas, Gochi, Maleón». En la app ya existen Briskanguro y Briska Cachas:
     usar la grafía de la app. Las demás (Berth, Gochi, Maleón) buscarlas en el repo; si no salen, usarlas tal cual las
     escribe Aroa (son suyas) y anotarlo. No inventar más.
  3. Belleza: polvos, rímel, gloss, corrector, blusa, esponja (guiño al maquillaje de Elsa y Miranda).
  4. Navidad: árbol, Navidad, estrella, villancico, familia, calendario, calcetín.
  5. Azkoitia: Azkoitia, Urola, Loiola, Balda, plaza, erreka, mendi (palabras de Aroa; no añadir datos sobre el pueblo).
  6–7. Progresión intermedia: temas de la casa ya presentes en la app (juegos, viaje de Briska), sin inventar hechos.
  8–10. Sopas de emojis (grafemas enteros con `Intl.Segmenter`/`Array.from`).
- Selección arrastrando o con teclado; palabras que se tachan; pista, mezclar y reiniciar.
- Medallas: +1 en los niveles 2, 4, 6 y 8; +3 en el 10. Una sola vez por nivel.

## «¿Qué marca es?» (adivinar marcas)
- 14 rondas: Netflix, Disney, Xbox, YouTube, Pringles, Lay's, GTA, Burger King, McDonald's, Domino's, Telepizza, Fortnite,
  Duolingo, Roblox. 4 opciones por ronda.
- **Sin copiar logotipos** (ni redibujados): cada ronda es un emblema geométrico propio que solo **sugiere** la marca
  (paleta de colores y una forma abstracta) más pistas escritas que se van destapando. Adivinar con menos pistas, más puntos.
- Guiño de Aroa: en la ronda de Netflix, Briska sentada junto a un cuadro con el rótulo «Netflix» en letra normal.
- Orden barajado o fijo (selector), opciones mezcladas, variante visual al azar (normal, negativo, encuadre). Nueva partida.
- Atajos 1–4, flechas, Enter, H (pista; cuesta medallas o puntos), R. Bonos por bloque y resumen al final.
- Medallas: las que ella propone por bloques, con tope razonable al día para que no se farmeen.

## Reparto
- Sopa: **Nosotros-Atlas**; revisa Sonnet.
- Marcas: **Nosotros-Sonnet**; revisa Atlas.
- Las medallas comunes (servicio en `Services/`) las hace Sonnet primero y Atlas las usa.
