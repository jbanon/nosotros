# Japón: material de fuera

Origen, autor y licencia de cada fichero que no es nuestro. Solo dominio público, CC0, CC BY o CC BY-SA, siempre con atribución.

## Puzzles (`img/mundo/japon/puzzles/`)

| Fichero | Qué es | Origen | Autor | Licencia |
|---|---|---|---|---|
| `ola.webp` | «Bajo la ola de Kanagawa» | <https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg> | Katsushika Hokusai (1760–1849) | Dominio público |
| `fuji.webp` | «Viento del sur, cielo despejado» (el Fuji rojo) | <https://commons.wikimedia.org/wiki/File:Red_Fuji_southern_wind_clear_morning.jpg> | Katsushika Hokusai (1760–1849) | Dominio público |
| `puente.webp` | «Chaparrón en el puente Shin-Ōhashi» | <https://commons.wikimedia.org/wiki/File:Hiroshige,_Sudden_shower_over_Shin-%C5%8Chashi_bridge_and_Atake,_1857.jpg> | Utagawa Hiroshige (1797–1858) | Dominio público |
| `himeji.webp` | Castillo de Himeji | <https://commons.wikimedia.org/wiki/File:20260429_Burg_Himeji_01,_Hy%C5%8Dgo,_Japan_anagoria.jpg> | Anagoria | CC BY-SA 4.0 |
| `torii.webp` | Torii flotante de Itsukushima | <https://commons.wikimedia.org/wiki/File:Itsukushima_Gate.jpg> | JordyMeow | CC BY-SA 3.0 |
| `pabellon.webp` | Pabellón Dorado (Kinkaku-ji) | <https://commons.wikimedia.org/wiki/File:Water_reflection_of_Kinkaku-ji_Temple_a_sunny_day,_Kyoto,_Japan.jpg> | Basile Morin | CC BY-SA 4.0 |

Descargadas el 2026-12-28, reducidas a 1280 px de lado mayor (y una miniatura `-mini` de 480 px de ancho) en WebP, sin más cambios; en la
app se trocean como puzzle. La atribución se enseña al terminar cada puzzle.

## La música de la escalera (`japon/musica.json`, sonido en `japon/musica/*.m4a`)

| Fichero | Pieza | Origen | Autor de la obra | Intérprete | Licencia de la grabación |
|---|---|---|---|---|---|
| `kaze.m4a` | 風の歌, «Kaze no Uta» («La canción del viento»), shakuhachi y koto | <https://archive.org/details/KazeNoUta> | Sawai Tadao (1937–1997), 1970 | Robin Eve (shakuhachi) y Yuu Ishii (koto) | CC BY 3.0 |
| `iwashimizu.m4a` | 岩清水, «Iwashimizu» (honkyoku de la escuela Tozan), shakuhachi | <https://archive.org/details/Iwashimizu> | Nakao Tozan (1876–1956), 1904 | Iburozan, 23-11-2010 | CC0 |

Descargadas de Internet Archive el 2026-12-28 (los MP3 originales). Cambios: volumen igualado a −19 LUFS con una ganancia fija por
pieza (−7,2 y −3,8 dB, sin comprimir), un limitador que solo toca los picos por encima de −2,5 dB, fundido de entrada de 0,4 s y
conversión a AAC (80 kbps). Enteras, sin cortes. Solo se sirven dentro de la app, con
sesión; autor, intérprete, origen y licencia se enseñan debajo de cada pieza.

**La licencia cubre la grabación**, que es lo que publican los intérpretes. «Kaze no Uta» es una obra de 1970 y no consta permiso
del compositor ni de sus herederos; Javier lo sabía y la eligió igualmente (2026-12-28). Lo mismo vale para «Iwashimizu»: la grabación es CC0,
pero su compositor murió en 1956.

Descartada (Arq, 2026-12-28): «Koto Scale Improv» (David Hollowell, archive.org/details/KotoScaleImprov). Su ficha lleva las etiquetas
«Steelpan; Koto; Improvised»: si puede ser un steelpan, no es música japonesa.

`musica/fondo.m4a` (la música de fondo de la portada de Japón) es «Kaze no Uta» (Robin Eve y Yuu Ishii, CC BY 3.0), entera, unos
9 dB más baja que en la página de música (−28 LUFS): ganancia fija de −16,2 dB, fundido de entrada (3 s) y de salida (7 s) para el
bucle y AAC a 64 kbps. Sin limitador ni ningún otro proceso. Su crédito completo está en «La música de la escalera», a un toque de la portada.

## Corto «Episodio 2: Japón» (`episodio2.mp4`)

- **Dibujos y guion**: propios (Remotion, `tools/mundo/corto/src/Corto3.jsx` y `japon.jsx`). La ola es un dibujo nuevo, no la estampa.
- **Música**: dos grabaciones de campo de freesound.org, las dos **CC0 1.0** (dominio público), descargadas el 2026-12-28:
  - «Taiko drummers short performance», grabada por *kyles* — https://freesound.org/people/kyles/sounds/629930/
  - «Kitano jinja shrine matsuri» (la fiesta de un santuario: flautas, tambores y gente), grabada por *Ignat* —
    https://freesound.org/people/Ignat/sounds/194844/
  Cambios: seis cortes pegados (`tools/mundo/corto/musica3.sh`), ganancia fija por corte, limitador, fundido final y AAC. Los dos
  autores salen en los créditos del vídeo. La segunda suena dentro de un santuario, pero es ambiente de fiesta, no un rito.
  El corto solo se sirve dentro de la app, con sesión. Pendiente: que Javier la oiga (la música se elige oyendo).

## Historia (`japon/historia/*.md`, imágenes en `img/mundo/japon/historia/`)

| Fichero | Qué es | Origen | Autor | Licencia |
|---|---|---|---|---|
| `armadura.webp` | Armadura (gusoku) de samurái, siglos XVI y XVIII | <https://commons.wikimedia.org/wiki/File:Armor_(Gusoku)_MET_DT305411.jpg> | Saotome Iyetada y Myōchin Munesuke; foto del Museo Metropolitano de Arte | CC0 |
| `mongoles.webp` | Takezaki Suenaga contra los mongoles, «Mōko Shūrai Ekotoba» (hacia 1293) | <https://commons.wikimedia.org/wiki/File:M%C5%8Dko_Sh%C5%ABrai_Ekotoba.jpg> | Autor desconocido | Dominio público |
| `dejima.webp` | Plano de la factoría holandesa de Dejima (1824-1825) | <https://commons.wikimedia.org/wiki/File:Plattegrond_van_Deshima.jpg> | Lámina del libro de Isaac Titsingh (1745–1812); Biblioteca Real de los Países Bajos | Dominio público |
| `barconegro.webp` | Hoja de noticias japonesa sobre la flota de Perry (1854) | <https://commons.wikimedia.org/wiki/File:Japanese_1854_print_Commodore_Perry.jpg> | Autor desconocido | Dominio público |

Descargadas de Wikimedia Commons el 2026-12-28, reducidas a 1280 px de lado mayor en WebP, sin recortes ni más cambios. El pie de
cada imagen lleva su autor y su licencia.

## Repaso de datos de historia (2026-12-29)

Fechas, cifras y nombres de los tres capítulos, contrastados en Wikipedia en inglés, consultada el 2026-12-29: «Tokugawa Ieyasu»,
«Sakoku», «Nanban trade», «Dejima», «Tōkaidō (road)», «Edo», «Tokugawa Tsunayoshi», «Perry Expedition», «Hokusai», «Hokusai Manga»,
«Thirty-six Views of Mount Fuji», «The Great Wave off Kanagawa», «Hiroshige», «Japonaiserie (Van Gogh)», «Genpei War»,
«Minamoto no Yoritomo», «Mongol invasions of Japan», «Genkō Bōrui», «Sword Abolishment Edict», «Mount Fuji».
Corregido: en 1281 la fuente da 140.000 hombres y 3.500 barcos (el capítulo decía «más de cuatro mil barcos»; ahora, «miles»).
El puente de Dejima reconstruido en 2017 sale en «Dejima» (puente de Omotemon). Sin confirmar en esas fuentes: las 93 mudanzas
de Hokusai (el capítulo ya dice «dicen que») y el elefante de 1728.

Segunda fuente de datos menores: las 93 mudanzas de Hokusai, Biblioteca Nacional de la Dieta de Japón («Katsushika Hokusai»); el elefante de 1728, que salió de Nagasaki en marzo de 1729 y llegó a Edo en mayo, Biblioteca Nacional de la Dieta («ndl.go.jp/en/nature/c5»). Consultado todo el 2026-12-29.
