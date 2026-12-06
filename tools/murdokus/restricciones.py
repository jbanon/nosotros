"""Las pistas de Seed/murdokus-casa.json traducidas a restricciones, caso por caso y en el mismo orden.

Cada restricción es una función (ab, ac, bc) -> bool sobre una asignación completa:
  ab[a] = índice de la categoría 2 (dónde/cuándo…) que le toca al elemento a de la categoría 1 (quién),
  ac[a] = índice de la categoría 3 (con qué/excusa…) de ese mismo elemento,
  bc[b] = índice de la categoría 3 que cae en el elemento b de la categoría 2.
Los índices son los de la lista `items` del JSON (empezando en 0).
"""

CASOS = {
    # Miranda0 Aroa1 Briska2 · libro0 baño1 caseta2 · marcapáginas0 micrófono1 almohada2
    "guante-nieve": [
        lambda ab, ac, bc: ab[2] not in (1, 0),      # Briska ni baño ni libro
        lambda ab, ac, bc: bc[2] != 1,               # en la caseta no hubo micrófono
        lambda ab, ac, bc: ac[0] != 1,               # Miranda no canta con guantes
        lambda ab, ac, bc: ac[2] != 0,               # Briska no sabe leer: marcapáginas no
        lambda ab, ac, bc: bc[0] != 1,               # en el libro no cabe un concierto
    ],
    # Javi0 Raquel1 Elsa2 · croissant0 torre1 mimo2 · sueño0 boda1 continuará2
    "pelicula-inventada": [
        lambda ab, ac, bc: ab[0] != 1,               # a Javi no le tocó la torre
        lambda ab, ac, bc: ab[2] != 0,               # a Elsa, croissant no
        lambda ab, ac, bc: bc[2] != 1,               # la boda no la protagonizó el mimo
        lambda ab, ac, bc: ac[0] != 1 and ab[1] != 2,  # Javi sin la boda; a Raquel, mimo no
        lambda ab, ac, bc: bc[0] != 0,               # el croissant no se despertó de un sueño
        lambda ab, ac, bc: bc[1] != 2 and ac[2] != 0,  # la torre no dijo «Continuará…»; a Elsa no se le cuentan sueños
    ],
    # Marcos0 Naia1 Javi2 Raquel3 · cocina0 sofá1 cama2 coche3 · pillado0 Briska1 llamada2 dejando3
    "maquina-cifras": [
        lambda ab, ac, bc: ab[0] in (1, 2),          # Marcos tumbado: sofá o cama
        lambda ab, ac, bc: bc[3] == 2,               # la llamada fue en el coche
        lambda ab, ac, bc: ac[1] not in (0, 2),      # Naia ni pillado ni llamada
        lambda ab, ac, bc: ab[2] not in (1, 0),      # Javi ni sofá ni cocina
        lambda ab, ac, bc: bc[2] != 3,               # desde la cama nadie «dejaba ganar»
        lambda ab, ac, bc: bc[1] == 1,               # la pisada de Briska fue en el sofá
        lambda ab, ac, bc: ac[3] != 1 and ab[1] != 0,  # Raquel sin Briska; Naia no pisó la cocina
    ],
    # Miranda0 Marcos1 Javi2 · puerta0 sofá1 balcón2 · móvil0 tablet1 reloj2
    "ensayo-secreto": [
        lambda ab, ac, bc: ab[2] != 1,               # Javi no se esconde detrás de sofás
        lambda ab, ac, bc: bc[2] != 1,               # en el balcón, con guantes, tablet no
        lambda ab, ac, bc: bc[2] != 0,               # el móvil de Raquel no salió al balcón
        lambda ab, ac, bc: ac[1] != 0,               # Marcos no tocó el móvil de Raquel
        lambda ab, ac, bc: ab[0] != 2,               # Miranda no estaba en el balcón
        lambda ab, ac, bc: ac[0] != 0,               # Miranda sin el móvil (PIN)
    ],
    # Javi0 Raquel1 Miranda2 Naia3 · pingpong0 flota1 bripulgosa2 cifras3 · 7am0 tarde1 cena2 noche3
    "partida-1000": [
        lambda ab, ac, bc: bc[2] == 3,               # a medianoche, Bripulgosa
        lambda ab, ac, bc: bc[3] not in (2, 3),      # cifras no de noche
        lambda ab, ac, bc: ac[2] != 0 and ac[3] != 0,  # Miranda y Naia no madrugan
        lambda ab, ac, bc: ab[3] != 0 and ac[3] != 3,  # Naia ni ping pong ni medianoche
        lambda ab, ac, bc: ac[2] not in (2, 3) and ab[2] != 3,  # Miranda ni después de cenar ni a medianoche, ni cifras
        lambda ab, ac, bc: ac[1] != 0,               # Raquel no madruga para jugar
    ],
    # Marcos0 Elsa1 Miranda2 · pirata0 astronauta1 chef2 · pasillo0 cocina1 baño2
    "tres-seises": [
        lambda ab, ac, bc: bc[1] != 2,               # la astronauta no salió en el baño
        lambda ab, ac, bc: ac[1] != 0,               # Elsa no estaba en el pasillo
        lambda ab, ac, bc: bc[0] != 2,               # la pirata no salió en el baño
        lambda ab, ac, bc: ab[2] != 1 and ab[0] != 1,  # ni Miranda ni Marcos sacaron a la astronauta
        lambda ab, ac, bc: ac[0] != 2,               # Marcos no estaba en el baño
    ],
    # Miranda0 Briska1 Marcos2 · copiloto0 izquierda1 derecha2 · tostada0 croquetas1 batido2
    "olor-coche": [
        lambda ab, ac, bc: bc[0] == 2,               # de copiloto solo se bebe
        lambda ab, ac, bc: ab[2] != 2,               # Marcos no iba a la derecha
        lambda ab, ac, bc: ac[0] != 0,               # Miranda no desayunó tostada
        lambda ab, ac, bc: ab[1] != 0,               # Briska no iba de copiloto
        lambda ab, ac, bc: ac[1] != 0,               # Briska no desayuna tostadas
    ],
    # Javi0 Raquel1 Marcos2 Briska3 · desayuno0 mañana1 merienda2 madrugada3 · agua0 lavavajillas1 cargador2 pasaba3
    "jamon-encogido": [
        lambda ab, ac, bc: ac[3] not in (1, 2, 0),   # Briska: ni lavavajillas, ni cargador, ni agua
        lambda ab, ac, bc: bc[3] not in (1, 2),      # de madrugada ni lavavajillas ni cargador
        lambda ab, ac, bc: ac[2] not in (2, 0),      # Marcos ni cargador ni agua
        lambda ab, ac, bc: bc[0] not in (3, 2),      # al desayuno ni «pasaba» ni cargador
        lambda ab, ac, bc: ab[3] != 2 and ab[1] != 2,  # a la merienda ni Briska ni Raquel
        lambda ab, ac, bc: ab[3] == 1,               # a media mañana, alguien con cuatro patas
    ],
    # Naia0 Elsa1 Javi2 · fuente0 columpios1 pipicán2 · móvil0 cronómetro1 podcast2
    "collar-cambiado": [
        lambda ab, ac, bc: ab[1] != 1,               # Elsa no fue por los columpios
        lambda ab, ac, bc: bc[2] != 1,               # el cronómetro no pasó por el pipicán
        lambda ab, ac, bc: ac[0] != 2,               # Naia no escucha podcasts
        lambda ab, ac, bc: bc[2] != 0,               # el móvil no entró en el pipicán
        lambda ab, ac, bc: ac[1] not in (2, 0),      # Elsa ni podcast ni móvil
    ],
    # Elsa0 Naia1 Aroa2 · brazo0 medio1 suelo2 · reía0 tapaba1 techo2
    "respuesta-anonima": [
        lambda ab, ac, bc: ab[2] != 0,               # Aroa no se sienta en el brazo
        lambda ab, ac, bc: bc[2] != 0,               # en el suelo nadie se reía
        lambda ab, ac, bc: bc[1] != 1,               # en el medio nadie tapó la pantalla
        lambda ab, ac, bc: ac[0] != 2,               # Elsa no miraba al techo
        lambda ab, ac, bc: bc[2] != 1,               # en el suelo nadie tapó la pantalla
        lambda ab, ac, bc: ac[2] != 2,               # Aroa tampoco miraba al techo
    ],
}
