# Comprobador de los «Casos de la casa»

Comprueba por fuerza bruta que cada murdoku de `Seed/murdokus-casa.json` (casos de la casa y de película) tiene **una única solución**, que la `solucion`
del JSON es la de verdad, que **ninguna pista sola** lo resuelve y que **todas hacen falta**.

```bash
python3 tools/murdokus/comprobar.py        # desde la raíz del repo; -v enseña la asignación completa
```

Al añadir o cambiar un caso hay que traducir sus pistas, en el mismo orden, en `restricciones.py` (una función por pista
sobre la asignación `ab` quién→dónde, `ac` quién→con qué, `bc` dónde→con qué). El programa sale con código 1 si algo falla.
