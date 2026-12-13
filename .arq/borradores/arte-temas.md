# Arte por temas: encargo para Nosotros-Opus (Javier, 2026-12-13)

Todo lo hace Opus, **una tarea cada vez y en este orden**. Al acabar cada una: commit, push y aviso a Nosotros-Arq con
el hash; luego, la siguiente sin esperar. Criterios: `decisiones.md` → «Disfruta la vista (arte)» y «Arte por temas».

1. [x] Tour **Luz del Norte** (adelantado por las fechas: nieve, noches largas, velas)
2. [ ] En la app: **temas** y **miércoles**
3. [ ] Tour **Impresionismo**
4. [ ] Tour **Lo fantástico**
5. [ ] Tour **Simbolismo y Art Nouveau**
6. [ ] Tour **Postimpresionismo y nabis**

## Cada tour
- Modelo: el de Japón (`Seed/capitulos/japon.md` y su entrada en `Seed/arte.json`; commit 5db4c10). Mismo formato,
  clave propia e imágenes en `App_Data/entrada/arte/{clave}/` (fuera del repo).
- Texto de unas 500 palabras: cuenta el movimiento con sus autores, desenfadado y con pinceladas cómicas.
- Obras de varios autores del tema (lista en decisiones), unas con recorrido de paradas y otras con reseña, en
  proporción parecida a la de Japón. No repetir las que ya están en `arte.json`, ni gastar todas las obras estrella:
  después cada autor tendrá su capítulo.
- Datos (fecha, museo, técnica, anécdotas) comprobados en una fuente; si algo es leyenda, se dice. Nada inventado.
- Solo dominio público en España, con URL de origen y licencia en cada obra. Tamaño: 2000-2600 px o más.
- Mirar cada imagen y comprobar que cada parada cae en el detalle del que habla.
- La frase final de cada obra es de Javier: se deja vacía. El capítulo queda en preparación; lo marca listo él.

## Temas y miércoles
- Entidad Tema; el capítulo es «tour general» o «autor» y pertenece a un tema. Vallotton y Japón, a los suyos.
- Capítulos los domingos y obras sueltas los miércoles. **Lo ya publicado no cambia de fecha ni desaparece**, y se
  respetan las fechas fijadas a mano. Revisar el aviso de la portada y «próximo domingo libre».
- Álbum de `/Arte` agrupado por tema, con las sueltas aparte. Admin: elegir tema y tipo.
- Migración que no pierda datos, probada en local con una base que ya tenga obras y capítulos.

## En cada aviso a Arq
Obras elegidas, qué se ha comprobado y qué no, y la carpeta de imágenes que hay que copiar al servidor.
