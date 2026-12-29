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

    # ── Casos de película y de cuento (coleccion "cine") ──
    # Frodo0 Sam1 Pippin2 Gandalf3 · despensa0 jardín1 carpa2 fuegos3 · sartén0 mapa1 cohete2 cuchara3
    "segunda-merienda": [
        lambda ab, ac, bc: ab[1] != 1 and bc[1] != 3 and ac[1] != 3,   # jardín: ni Sam ni la cuchara (y Sam sin cuchara)
        lambda ab, ac, bc: ab[1] != 3 and bc[3] != 1 and ac[1] != 1,   # fuegos: ni Sam ni el mapa
        lambda ab, ac, bc: ab[0] != 2 and bc[2] != 2 and ac[0] != 2,   # carpa: ni Frodo ni el cohete
        lambda ab, ac, bc: bc[0] == 3 or bc[1] == 3,                   # la cuchara, en la despensa o en el jardín
        lambda ab, ac, bc: ab[0] != 0,                                 # Frodo no entró en la despensa
        lambda ab, ac, bc: ac[2] != 3,                                 # Pippin sin cuchara
    ],
    # Jack0 Elizabeth1 Will2 Barbossa3 · bodega0 timón1 cofa2 camarote3 · brújula0 catalejo1 manzana2 espada3
    "ron-acaba": [
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 2),               # Jack: camarote o manzana, no ambas
        lambda ab, ac, bc: ab[1] != 1 and bc[1] != 1 and ac[1] != 1,   # timón: ni Elizabeth ni el catalejo
        lambda ab, ac, bc: ab[1] != 2 and bc[2] != 2 and ac[1] != 2,   # cofa: ni Elizabeth ni la manzana
        lambda ab, ac, bc: ab[2] == 1 or ab[3] == 1,                   # al timón, Will o Barbossa
        lambda ab, ac, bc: bc[2] == 3,                                 # en la cofa, la espada
        lambda ab, ac, bc: ac[3] != 2,                                 # Barbossa sin manzana
    ],
    # Caperucita0 Lobo1 Abuelita2 Leñador3 · camino0 casa1 río2 claro3 · miel0 flores1 gafas2 gorro3
    "galletas-abuelita": [
        lambda ab, ac, bc: ab[1] != 3 and bc[3] != 1 and ac[1] != 1,   # claro: ni el Lobo ni las flores
        lambda ab, ac, bc: ab[2] != 1 and bc[1] != 1 and ac[2] != 1,   # casa: ni la Abuelita ni las flores
        lambda ab, ac, bc: ab[0] != 3 and bc[3] != 0 and ac[0] != 0,   # claro: ni Caperucita ni la miel
        lambda ab, ac, bc: ab[0] == 0 or ab[2] == 0,                   # en el camino, Caperucita o la Abuelita
        lambda ab, ac, bc: (ab[1] == 3) != (ac[1] == 3),               # Lobo: claro o gorro, una de las dos
        lambda ab, ac, bc: ab[0] != 0,                                 # Caperucita no pisó el camino
    ],
    # Ricitos0 Papá1 Mamá2 Osito3 · cocina0 salón1 dormitorio2 jardín3 · cuchara0 miel1 almohada2 cometa3
    "silla-osito": [
        lambda ab, ac, bc: ab[2] != 2 and bc[2] != 1 and ac[2] != 1,   # dormitorio: ni Mamá ni la miel
        lambda ab, ac, bc: ab[1] == 3 or ab[2] == 3,                   # en el jardín, Papá o Mamá
        lambda ab, ac, bc: ab[3] != 1 and bc[1] != 2 and ac[3] != 2,   # salón: ni Osito ni la almohada
        lambda ab, ac, bc: ab[3] != 2 and bc[2] != 2,                  # dormitorio: ni Osito ni la almohada
        lambda ab, ac, bc: ac[3] == 3,                                 # Osito, la cometa
        lambda ab, ac, bc: ac[1] != 0,                                 # Papá sin cuchara
    ],
    # IronMan0 Capitán1 Hulk2 Viuda3 · laboratorio0 gimnasio1 cocina2 azotea3 · entrenar0 tortitas1 dron2 hackear3
    "martillo-thor": [
        lambda ab, ac, bc: bc[2] == 2 or bc[3] == 2,                   # el dron, en la cocina o en la azotea
        lambda ab, ac, bc: ab[2] != 1 and bc[1] != 2 and ac[2] != 2,   # gimnasio: ni Hulk ni el dron
        lambda ab, ac, bc: ab[1] != 0 and bc[0] != 1 and ac[1] != 1,   # laboratorio: ni el Capitán ni las tortitas
        lambda ab, ac, bc: ac[3] == 3,                                 # la Viuda hackeaba
        lambda ab, ac, bc: ac[2] != 0,                                 # Hulk no entrenaba
        lambda ab, ac, bc: bc[3] != 1,                                 # en la azotea, tortitas no
        lambda ab, ac, bc: ac[0] != 0,                                 # Iron Man no entrenaba
    ],
    # Harry0 Hermione1 Ron2 Luna3 · biblioteca0 baño1 invernadero2 torre3 · capa0 mapa1 giratiempo2 gafas3
    "pocion-myrtle": [
        lambda ab, ac, bc: ab[3] != 0 and bc[0] != 3 and ac[3] != 3,   # biblioteca: ni Luna ni las gafas
        lambda ab, ac, bc: ab[1] != 2 and bc[2] != 2 and ac[1] != 2,   # invernadero: ni Hermione ni el giratiempo
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 2),               # Ron: baño o giratiempo, no ambas
        lambda ab, ac, bc: ab[0] != 0 and bc[0] != 2 and ac[0] != 2,   # biblioteca: ni Harry ni el giratiempo
        lambda ab, ac, bc: bc[1] != 3,                                 # en el baño, gafas no
        lambda ab, ac, bc: ac[2] != 0,                                 # Ron sin la capa
        lambda ab, ac, bc: ab[2] != 3,                                 # Ron no subió a la torre
    ],
    # Sombrerero0 Liebre1 Lirón2 Gato3 · mesa0 rosas1 madriguera2 cróquet3 · tetera0 reloj1 flamenco2 pincel3
    "tartas-reina": [
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 0),               # Liebre: madriguera o tetera, no ambas
        lambda ab, ac, bc: ab[3] != 1 and bc[1] != 1 and ac[3] != 1,   # rosas: ni el Gato ni el reloj
        lambda ab, ac, bc: ab[0] == 3 or ab[3] == 3,                   # en el cróquet, Sombrerero o Gato
        lambda ab, ac, bc: bc[3] == 0,                                 # en el cróquet, la tetera
        lambda ab, ac, bc: ab[0] != 0,                                 # Sombrerero no en la mesa
        lambda ab, ac, bc: bc[1] != 2,                                 # en las rosas, flamenco no
        lambda ab, ac, bc: ac[0] != 3,                                 # Sombrerero sin pincel
    ],
    # Bella0 Edward1 Jacob2 Alice3 · instituto0 bosque1 playa2 Cullen3 · bate0 llaves1 libro2 paraguas3
    "gorra-swan": [
        lambda ab, ac, bc: ab[3] != 0 and bc[0] != 3 and ac[3] != 3,   # instituto: ni Alice ni el paraguas
        lambda ab, ac, bc: ab[1] != 0 and bc[0] != 1 and ac[1] != 1,   # instituto: ni Edward ni las llaves
        lambda ab, ac, bc: bc[2] == 1 or bc[3] == 1,                   # las llaves, en la playa o en casa Cullen
        lambda ab, ac, bc: ac[0] == 3,                                 # Bella, el paraguas
        lambda ab, ac, bc: ab[3] != 3,                                 # Alice no en su casa
        lambda ab, ac, bc: ac[1] != 2,                                 # Edward sin libro
        lambda ab, ac, bc: bc[3] != 0,                                 # en casa Cullen, bate no
    ],
    # Watson0 Hudson1 Lestrade2 Moriarty3 · chimenea0 cocina1 escalera2 ventana3 · lupa0 tetera1 periódico2 paraguas3
    "violin-baker": [
        lambda ab, ac, bc: ab[0] == 3 or ab[2] == 3,                   # en la ventana, Watson o Lestrade
        lambda ab, ac, bc: (ab[3] == 1) != (ac[3] == 2),               # Moriarty: cocina o periódico, no ambas
        lambda ab, ac, bc: ab[1] != 3 and bc[3] != 3 and ac[1] != 3,   # ventana: ni Hudson ni el paraguas
        lambda ab, ac, bc: ab[2] != 0 and bc[0] != 2 and ac[2] != 2,   # chimenea: ni Lestrade ni el periódico
        lambda ab, ac, bc: bc[1] != 3,                                 # en la cocina, paraguas no
        lambda ab, ac, bc: bc[2] != 2,                                 # en la escalera, periódico no
        lambda ab, ac, bc: ac[1] != 1,                                 # Hudson sin tetera
    ],
    # Cenicienta0 Príncipe1 Hada2 Madrastra3 · escalinata0 salón1 huerto2 cocina3 · varita0 reloj1 invitación2 escoba3
    "zapato-cristal": [
        lambda ab, ac, bc: ab[3] != 3 and bc[3] != 1 and ac[3] != 1,   # cocina: ni la Madrastra ni el reloj
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 3),               # Hada: salón o escoba, no ambas
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),               # Príncipe: escalinata o reloj, no ambas
        lambda ab, ac, bc: bc[2] == 1,                                 # en el huerto, el reloj
        lambda ab, ac, bc: bc[1] != 0,                                 # en el salón, varita no
        lambda ab, ac, bc: ab[3] != 1,                                 # Madrastra no en el salón
        lambda ab, ac, bc: ab[0] != 3,                                 # Cenicienta no pisó la cocina
    ],
    # --- Raquel y el santo de las cosas perdidas (2026-12-20) ---
    # lavabo0 alfombra1 bolso2 · mañana0 comida1 noche2 · linterna0 lupa1 oración2
    "lentilla-perdida": [
        lambda ab, ac, bc: ab[2] == 1,               # el bolso, a la hora de comer
        lambda ab, ac, bc: bc[2] == 2,               # por la noche, rezar
        lambda ab, ac, bc: ac[1] != 1,               # en la alfombra, lupa no
        lambda ab, ac, bc: ac[2] != 1,               # en el bolso, lupa no
    ],
    # valla0 cardos1 coche2 charco3 · 18:00 0, 18:15 1, 18:30 2, 18:45 3 · linterna0 imán1 rastrillo2 oración3
    "llaves-descampado": [
        lambda ab, ac, bc: ab[0] == 0,               # la valla, a las seis
        lambda ab, ac, bc: ab[2] == 1,               # el coche, a las seis y cuarto
        lambda ab, ac, bc: ac[2] != 2,               # bajo el coche, rastrillo no
        lambda ab, ac, bc: bc[2] == 0,               # a las seis y media, la linterna
        lambda ab, ac, bc: ab[3] != 2,               # el charco no fue a las seis y media
        lambda ab, ac, bc: bc[3] == 3,               # a las siete menos cuarto, la oración
    ],
    # joyero0 botones1 abrigo2 máquina3 · Navidad0 verano1 SemanaSanta2 invierno3 · gafas0 destornillador1 linterna2 oración3
    "anillo-pedida": [
        lambda ab, ac, bc: bc[1] != 0,               # en verano, gafas de cerca no
        lambda ab, ac, bc: ab[0] != 2,               # el joyero no se abrió en Semana Santa
        lambda ab, ac, bc: bc[3] != 1,               # este invierno, destornillador no
        lambda ab, ac, bc: bc[3] != 0,               # este invierno, gafas no
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 3),   # el forro: o en verano o rezando, no las dos
        lambda ab, ac, bc: ab[3] == 1,               # la máquina de coser, en verano
        lambda ab, ac, bc: (ab[1] == 3) != (ac[1] == 2),   # la caja de botones: o este invierno o con linterna, no las dos
    ],
    # --- Raquel en Bournemouth (2026-12-22) ---
    # Pemberton0 Bunce1 Finch2 Tom3 · pier0 huts1 gardens2 lift3 · termo0 chips1 prismáticos2 camisa3
    "banista-bournemouth": [
        lambda ab, ac, bc: ab[2] != 1,               # Miss Finch no fue a las huts
        lambda ab, ac, bc: bc[0] == 2,               # en el pier, prismáticos
        lambda ab, ac, bc: bc[0] == 1 or bc[2] == 1, # los chips, en el pier o en los Gardens
        lambda ab, ac, bc: (ac[3] == 1) != (ab[3] == 0),   # Tom: o chips o pier
        lambda ab, ac, bc: ac[1] != 3,               # Bunce no tocó la camisa
        lambda ab, ac, bc: ab[3] in (1, 2),          # Tom: Gardens o huts
        lambda ab, ac, bc: ab[1] in (2, 3),          # Bunce: Gardens o cliff lift
    ],
    # Appleby0 Whittle1 Grimble2 Hobbs3 · barra0 chimenea1 diana2 mesa coja3 · himnario0 catalejo1 paraguas2 factura3
    "escalera-bournemouth": [
        lambda ab, ac, bc: bc[1] in (0, 1),          # en la chimenea, catalejo o himnario
        lambda ab, ac, bc: (ac[3] == 0) != (ab[3] == 0),   # Hobbs: o himnario o barra, no las dos
        lambda ab, ac, bc: ab[1] in (0, 1),          # Whittle: barra o chimenea
        lambda ab, ac, bc: bc[2] != 3,               # bajo la diana, factura no
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 3),   # Grimble: o barra o factura, no las dos
        lambda ab, ac, bc: ac[0] != 1,               # Appleby, catalejo no
        lambda ab, ac, bc: ab[0] in (1, 3),          # Appleby: mesa coja o chimenea
    ],
    # --- Briska por el mundo · China (2026-12-28): se juegan en /Mundo/Murdokus ---
    # Briska0 Mantou1 urraca2 · vitrina0 mostrador1 puerta2 · «ya estaba así»0 viento1 dormía2
    "jarron-ming": [
        lambda ab, ac, bc: ab[0] != 0,               # Briska no llega a la vitrina
        lambda ab, ac, bc: bc[1] == 1,               # debajo del mostrador, el viento
        lambda ab, ac, bc: ac[0] != 1,               # Briska no culpó al viento
        lambda ab, ac, bc: ac[1] != 1,               # Mantou tampoco
        lambda ab, ac, bc: bc[0] != 0,               # desde la vitrina nadie dijo «ya estaba así»
    ],
    # Wang0 Mei1 Bao2 Briska3 · cocina0 despensa1 patio2 comedor3 · cucharón0 abanico1 farolillo2 servilleta3
    "pato-laqueado": [
        lambda ab, ac, bc: ab[0] in (0, 1),          # Wang: cocina o despensa
        lambda ab, ac, bc: bc[2] == 2,               # el farolillo, en el patio
        lambda ab, ac, bc: ac[1] == 1,               # la tía Mei, con su abanico
        lambda ab, ac, bc: bc[1] not in (0, 1),      # en la despensa, ni abanico ni cucharón
        lambda ab, ac, bc: ac[3] != 2 and ab[3] != 0,  # Briska ni farolillo ni cocina
        lambda ab, ac, bc: bc[0] == 0,               # en la cocina, cucharón
    ],
    # Lao0 Lin1 Dong2 Briska3 · cabeza0 lomo1 barriga2 cola3 · tambor0 mandarinas1 petardos2 manta3
    "dragon-ronca": [
        lambda ab, ac, bc: bc[0] not in (3, 2),      # en la cabeza, ni manta ni petardos
        lambda ab, ac, bc: ac[2] == 2,               # Dong, petardos
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 0),   # la abuela Lin: o lomo o tambor, no las dos
        lambda ab, ac, bc: ab[0] in (0, 3),          # Lao, en una punta
        lambda ab, ac, bc: ab[3] != 1 and ac[3] != 1,  # Briska ni lomo ni mandarinas
        lambda ab, ac, bc: ab[2] != 2,               # Dong no iba en la barriga
        lambda ab, ac, bc: ac[0] != 1,               # Lao sin mandarinas
    ],
    # General0 Dama1 Bufón2 Rey Mono3 · camerino0 bambalinas1 músicos2 tejado3 · antes del gong0 primer acto1 descanso2 aplausos3
    "barba-general": [
        lambda ab, ac, bc: ab[3] not in (0, 2),      # el Rey Mono ni camerino ni músicos
        lambda ab, ac, bc: bc[3] != 3,               # en los aplausos, nadie en el tejado
        lambda ab, ac, bc: ac[0] in (0, 2),          # el General: antes del gong o en el descanso
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),   # la Dama: o bambalinas o descanso, no las dos
        lambda ab, ac, bc: ac[2] != 1,               # el Bufón no en el primer acto
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 2),   # el Bufón: o músicos o descanso, no las dos
        lambda ab, ac, bc: ac[3] in (2, 3),          # el Rey Mono no se movió antes del descanso
    ],
    # Hu0 An1 monje2 camello3 · Dunhuang0 Turfán1 Kashgar2 Samarcanda3 · seda0 porcelana1 papel2 té3
    "te-caravana": [
        lambda ab, ac, bc: ac[1] in (0, 1),          # An: seda o porcelana
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 1),   # Hu: o Samarcanda o porcelana, no las dos
        lambda ab, ac, bc: bc[2] == 1 or bc[3] == 1, # la porcelana, en Kashgar o Samarcanda
        lambda ab, ac, bc: bc[0] == 0,               # en Dunhuang, la seda
        lambda ab, ac, bc: (ab[2] == 3) != (ac[2] == 3),   # el monje: o Samarcanda o té, no las dos
        lambda ab, ac, bc: ab[2] in (2, 3),          # el monje pasó de Dunhuang y Turfán
    ],
    # Briska0 Kuro1 Baozi2 · bonsái0 porche1 estanque2 · tijeras0 arroz1 chapa2
    "bonsai-podado": [
        lambda ab, ac, bc: ab[1] == 2,
        lambda ab, ac, bc: ab[2] != 1,
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: ac[1] != 0,
        lambda ab, ac, bc: bc[2] != 1,
    ],
    # Tama0 Ponta1 Briska2 · cocina0 kotatsu1 jardín2 · dieta0 olido1 qué-mochi2
    "ultimo-mochi": [
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 1),
        lambda ab, ac, bc: ab[2] != 1,
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: bc[0] != 1,
    ],
    # Kenji0 Hana1 Goro2 Briska3 · espejo0 puente1 pino2 almacén3 · ensayar0 coser1 siesta2 merendar3
    "mascara-noh": [
        lambda ab, ac, bc: (ac[1] == 1) != (ab[1] == 0),
        lambda ab, ac, bc: ab[1] != 0,
        lambda ab, ac, bc: bc[1] in (0, 2),
        lambda ab, ac, bc: ac[0] in (0, 1),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: bc[2] == 2,
    ],
    # Sagi0 Jun1 Yuki2 Baozi3 · puente0 farol1 té2 cascada3 · red0 cubo1 farolillo2 paraguas3
    "carpa-estanque": [
        lambda ab, ac, bc: ac[0] in (0, 3),
        lambda ab, ac, bc: ab[1] in (1, 2),
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: (ab[3] == 2) != (ac[3] == 2),
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 1),
        lambda ab, ac, bc: ab[2] != 3,
        lambda ab, ac, bc: bc[1] in (0, 2),
        lambda ab, ac, bc: bc[3] in (0, 1),
    ],
    # Ryu0 Mika1 Ota2 Briska3 · pueblo0 vestuario1 tejado2 carro3 · antes0 ensayo1 comida2 tarde3
    "katana-atrezo": [
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 1),
        lambda ab, ac, bc: (ab[1] == 3) != (ac[1] == 3),
        lambda ab, ac, bc: ab[1] != 3,
        lambda ab, ac, bc: ab[2] in (0, 3),
        lambda ab, ac, bc: ac[2] != 2,
        lambda ab, ac, bc: ab[3] in (2, 3),
        lambda ab, ac, bc: bc[0] in (1, 2),
        lambda ab, ac, bc: bc[3] != 0,
    ],
    # Briska0 Chiku1 Hari2 · despensa0 toldo1 azotea2 · migas0 pétalos1 azafrán2
    "laddus-boda": [
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 1),
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: ac[0] != 2,
        lambda ab, ac, bc: bc[1] != 2,
        lambda ab, ac, bc: ab[2] != 2,
    ],
    # Meera0 Raju1 Kamala2 Briska3 · boda0 sastre1 palomar2 torre3 · roja0 verde1 amarilla2 rosa3
    "cometa-cortada": [
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 3),
        lambda ab, ac, bc: ac[2] != 2,
        lambda ab, ac, bc: bc[2] in (0, 2),
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: (ab[1] == 3) != (ac[1] == 0),
        lambda ab, ac, bc: ab[1] in (0, 1),
        lambda ab, ac, bc: bc[1] != 3,
    ],
    # Briska0 Saqr1 Mishmish2 · lámparas0 café1 muelle2 · verdín0 posos1 sal2
    "lampara-zoco": [
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: ab[0] != 2,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: bc[0] != 1,
        lambda ab, ac, bc: ab[2] != 2,
    ],
    # Briska0 Faris1 Idris2 Warda3 · fuego0 pozo1 duna2 fardos3 · paja0 cuerda1 cardamomo2 pan3
    "datil-caravana": [
        lambda ab, ac, bc: ab[1] in (1, 3),
        lambda ab, ac, bc: ab[3] != 2,
        lambda ab, ac, bc: bc[0] in (0, 2),
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 3),
        lambda ab, ac, bc: bc[0] != 0,
        lambda ab, ac, bc: (ab[3] == 3) != (ac[3] == 1),
        lambda ab, ac, bc: ac[1] != 1,
    ],
    # Briska0 Karim1 Zeinab2 · bandeja0 puerta1 horno2 · miel0 harina1 sésamo2
    "basbusa-hasan": [
        lambda ab, ac, bc: bc[0] != 1,
        lambda ab, ac, bc: bc[1] != 2,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 1),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ab[2] != 0,
    ],
    # Briska0 Nefer1 Abbas2 Mahmud3 · pretil0 palomar1 tendedero2 escalera3 · pinza0 pluma1 pan2 calcetín3
    "tiesto-azotea": [
        lambda ab, ac, bc: bc[0] in (0, 2),
        lambda ab, ac, bc: ac[2] in (1, 3),
        lambda ab, ac, bc: ac[2] != 3,
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 1),
        lambda ab, ac, bc: ac[1] != 2,
        lambda ab, ac, bc: (ab[3] == 3) != (ac[3] == 0),
    ],
    # Briska0 Vaska1 Mitia2 · estante0 estufa1 torno2 · barniz0 hollín1 serrín2
    "falta-una": [
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 1),
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: ab[2] != 1,
    ],
    # Briska0 Borís1 Nina2 Aliosha3 · samovar0 litera1 restaurante2 andén3 · pipas0 empanadilla1 terrón2 periódico3
    "te-vagon": [
        lambda ab, ac, bc: bc[1] != 1,
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 2),
        lambda ab, ac, bc: bc[0] in (0, 2),
        lambda ab, ac, bc: ac[2] in (0, 2),
        lambda ab, ac, bc: (ab[3] == 2) != (ac[3] == 2),
        lambda ab, ac, bc: ab[3] != 2,
        lambda ab, ac, bc: ab[1] != 2,
    ],
    # Briska0 Pikku1 arrendajo2 · valla0 comedero1 leña2 · escarcha0 liquen1 corteza2
    "cencerro-corral": [
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: bc[2] != 0,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),
        lambda ab, ac, bc: ac[2] != 2,
    ],
    # Briska0 Kaisa1 Eero2 Antti3 · puerta0 sauna1 estufa2 lago3 · leña0 cubo1 ovillo2 pez3
    "puerta-cabana": [
        lambda ab, ac, bc: bc[3] in (2, 3),
        lambda ab, ac, bc: bc[0] != 1,
        lambda ab, ac, bc: (ab[0] == 3) != (ac[0] == 2),
        lambda ab, ac, bc: ab[1] != 3,
        lambda ab, ac, bc: (ab[3] == 1) != (ac[3] == 3),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ab[1] in (1, 3),
    ],
    # Briska0 Gunnar1 Mons2 · secadero0 muelle1 barco2 · escamas0 sal1 lana2
    "bacalao-secadero": [
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 0),
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: ab[1] != 0,
    ],
    # Briska0 Lars1 Gunnar2 · noray0 lonja1 caseta2 · brea0 escamas1 pintura2
    "amarra-suelta": [
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 2),
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 2),
        lambda ab, ac, bc: ac[1] != 1,
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: ab[1] != 2,
    ],
    # Briska0 Pip1 paloma2 · mostrador0 mesa1 puerta2 · nata0 mermelada1 harina2
    "scone-cinco": [
        lambda ab, ac, bc: ab[1] != 0,
        lambda ab, ac, bc: ac[1] != 0,
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 2),
        lambda ab, ac, bc: bc[1] != 2,
    ],
    # Briska0 Pip1 Alfie2 · banco0 quiosco1 báscula2 · hollín0 mermelada1 tinta2
    "maleta-anden": [
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 1),
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 2),
        lambda ab, ac, bc: ab[0] != 1,
    ],
    # Briska0 Lucien1 Pierrot2 · cesta0 terraza1 barra2 · migas0 mantequilla1 harina2
    "baguette-punta": [
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 0),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ab[1] != 2,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: bc[2] != 2,
    ],
    # Briska0 Anatole1 Gaston2 · cuadro0 terraza1 tocadiscos2 · polvo0 pintura1 azúcar2
    "cuadro-torcido": [
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 1),
        lambda ab, ac, bc: ab[0] != 2,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 0),
        lambda ab, ac, bc: bc[2] != 2,
        lambda ab, ac, bc: ab[1] != 1,
    ],
    # Briska0 Beppe1 Ettore2 · nevera0 mesa1 puerta2 · perejil0 cuchara1 fiambrera2
    "helado-derretido": [
        lambda ab, ac, bc: ab[0] != 2,
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: ac[0] != 2,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 2),
    ],
    # Briska0 Pina1 Nino2 · vespa0 fuente1 ropa2 · grasa0 agua1 tomate2
    "vespa-cambiada": [
        lambda ab, ac, bc: ab[1] != 0,
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 0),
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 1),
    ],
    # Briska0 Stavros1 Nikos2 · cuenco0 autobús1 pista2 · aceite0 tierra1 harina2
    "aceitunas-contadas": [
        lambda ab, ac, bc: bc[1] != 1,
        lambda ab, ac, bc: ac[1] != 1,
        lambda ab, ac, bc: ab[0] != 0,
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 0),
        lambda ab, ac, bc: ab[1] != 1,
    ],
    # Briska0 Eleni1 Yorgos2 · banco0 salida1 cuesta2 · hierba0 aceite1 polvo2
    "sandalia-desparejada": [
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: ab[2] != 1,
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 1),
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 2),
        lambda ab, ac, bc: bc[0] != 0,
    ],
    # Briska0 gata1 Driss2 · tetera0 azotea1 puerta2 · hojas0 polvo1 plumas2
    "te-sin-hierbabuena": [
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: ac[2] != 2,
        lambda ab, ac, bc: ab[2] != 1,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),
        lambda ab, ac, bc: bc[0] != 2,
    ],
    # Briska0 Sami1 Hakim2 · telar0 fuente1 calderos2 · lana0 agua1 hollín2
    "nudo-de-mas": [
        lambda ab, ac, bc: ac[0] != 2,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 0),
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 1),
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: ab[0] != 0,
    ],
    # Briska0 pequeño1 abuela2 · piragua0 cocina1 baobab2 · pintura0 harina1 tierra2
    "piragua-a-medio-pintar": [
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 0),
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: ab[0] != 0,
        lambda ab, ac, bc: bc[2] != 1,
    ],
    # Briska0 Modou1 cabra2 · tambor0 huerto1 piragua2 · escamas0 barro1 pintura2
    "tambor-que-no-sono": [
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: (ab[0] == 0) != (ac[0] == 1),
    ],
    "tarta-de-la-ventana": [
        lambda ab, ac, bc: bc[1] != 1,
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 1),
        lambda ab, ac, bc: ac[1] != 0,
    ],
    "moneda-que-se-trago-la-maquina": [
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 2),
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: ac[2] != 0,
    ],
    "tamal-que-faltaba": [
        lambda ab, ac, bc: ac[1] != 0,
        lambda ab, ac, bc: bc[0] != 0,
        lambda ab, ac, bc: ab[1] != 2,
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 2),
        lambda ab, ac, bc: ab[1] != 0,
    ],
    "sombrero-en-el-canal": [
        lambda ab, ac, bc: bc[2] != 2,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 0),
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: ab[0] != 0,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
    ],
    "manta-cuesta-abajo": [
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: bc[0] != 1,
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 1),
        lambda ab, ac, bc: ab[2] != 1,
    ],
    "nudo-que-sobraba": [
        lambda ab, ac, bc: ac[1] != 1,
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 0),
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: bc[2] != 2,
    ],
    "baqueta-que-faltaba": [
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ac[1] != 0,
        lambda ab, ac, bc: ab[1] != 2,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 1),
    ],
    "cosa-que-no-rascaba": [
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 1),
        lambda ab, ac, bc: ac[2] != 0,
    ],
    "piedra-numero-doce": [
        lambda ab, ac, bc: ac[0] != 2,
        lambda ab, ac, bc: bc[1] != 2,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 2),
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: ac[2] != 1,
    ],
    "gorro-del-de-los-globos": [
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 1),
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 2),
        lambda ab, ac, bc: ab[0] != 1,
    ],
    "corcho-del-sombrero": [
        lambda ab, ac, bc: ac[1] != 1,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: ab[0] != 2,
        lambda ab, ac, bc: bc[2] != 2,
    ],
    "cazo-del-te": [
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 1),
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: bc[1] != 1,
        lambda ab, ac, bc: (ab[0] == 0) != (ac[0] == 0),
    ],
    "mango-de-la-merienda": [
        lambda ab, ac, bc: ac[0] != 2,
        lambda ab, ac, bc: ab[1] != 2,
        lambda ab, ac, bc: bc[2] != 2,
        lambda ab, ac, bc: ac[2] != 1,
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 2),
    ],
    "cola-numero-quince": [
        lambda ab, ac, bc: ac[0] != 1,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 0),
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: (ab[0] == 0) != (ac[0] == 1),
    ],
    "huevo-de-la-despensa": [
        lambda ab, ac, bc: bc[2] != 2,
        lambda ab, ac, bc: ab[0] != 0,
        lambda ab, ac, bc: ab[0] != 1,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: (ab[2] == 0) != (ac[2] == 0),
    ],
    "ladrido-de-mentira": [
        lambda ab, ac, bc: bc[2] != 2,
        lambda ab, ac, bc: (ab[1] == 0) != (ac[1] == 1),
        lambda ab, ac, bc: bc[1] != 2,
        lambda ab, ac, bc: ab[0] != 0,
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 0),
    ],
    "charca-revuelta": [
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: ac[0] != 0,
        lambda ab, ac, bc: (ab[1] == 2) != (ac[1] == 2),
        lambda ab, ac, bc: ac[2] != 2,
    ],
    "fila-cortada": [
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 1),
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: ab[2] != 2,
        lambda ab, ac, bc: ac[2] != 0,
        lambda ab, ac, bc: ac[1] != 0,
    ],
    "cuenco-vacio": [
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: bc[2] != 1,
        lambda ab, ac, bc: ab[1] != 0,
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 2),
        lambda ab, ac, bc: ac[1] != 0,
    ],
    "tazas-tumbadas": [
        lambda ab, ac, bc: ab[2] != 0,
        lambda ab, ac, bc: bc[0] != 2,
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 1),
        lambda ab, ac, bc: (ab[0] == 1) != (ac[0] == 2),
        lambda ab, ac, bc: ac[1] != 0,
    ],
    "trozo-que-falta": [
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: ac[1] != 0,
        lambda ab, ac, bc: bc[2] != 0,
        lambda ab, ac, bc: ab[1] != 2,
        lambda ab, ac, bc: (ab[2] == 2) != (ac[2] == 2),
    ],
    "algodon-del-pasillo": [
        lambda ab, ac, bc: bc[2] != 0,
        lambda ab, ac, bc: (ab[1] == 1) != (ac[1] == 2),
        lambda ab, ac, bc: ab[1] != 1,
        lambda ab, ac, bc: (ab[2] == 1) != (ac[2] == 0),
        lambda ab, ac, bc: ac[2] != 1,
    ],
}
