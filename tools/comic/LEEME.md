# El cómic de Briska («Las cosas de Briska»)

- **Guiones**: `Seed/comic/guiones.txt`; el formato está explicado en la cabecera del fichero. Se relee solo al cambiarlo.
- **Lógica**: `Services/Comic.cs` (qué toca cada lunes, datos de la semana, archivo). **Dibujo**: `Pages/Shared/_ComicVineta.cshtml`,
  escenarios y objetos en `_ComicDibujos.cshtml`, estilos en `wwwroot/css/comic.css`.
- **Gestos de Briska**: `poses.js` (encima de `tools/briskas/taller.js`) y `hornea.js`, que los deja en `wwwroot/img/briska/comic/`.
- **Personas**: `recorta.js`, desde las caricaturas originales (`App_Data/pensar/originales/`, fuera del repo) a `Seed/comic/img/`. Nunca a wwwroot.
- **Comprobar los guiones**: `node tools/comic/revisa.js` (gestos, escenarios, largos, personas repetidas con cualquier {quien}).

Los dos de hornear necesitan Chromium de Playwright: `PW=~/.nuget/packages/microsoft.playwright/…/.playwright/package`.
