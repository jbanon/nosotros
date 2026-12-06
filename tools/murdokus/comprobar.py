#!/usr/bin/env python3
"""Comprueba por fuerza bruta los murdokus de Seed/murdokus-casa.json.

Para cada caso prueba TODAS las asignaciones posibles (quién↔dónde y quién↔con qué, n!·n! con n opciones)
contra las pistas traducidas en restricciones.py y exige:
  - una única asignación compatible con todas las pistas;
  - que la `solucion` del JSON (índice por categoría) sea una fila de esa asignación;
  - que ninguna pista sola la resuelva (cada una deja al menos un octavo de las asignaciones) y que
    todas hagan falta (quitando cualquiera quedan 2 o más soluciones);
  - formato: 3 categorías de 3 o 4 opciones (y sus `cortos` para las cabeceras de las rejillas, si los hay), de 4 a 8 pistas
    (tantas como restricciones), id único, dificultad válida.

Uso:  python3 tools/murdokus/comprobar.py [ruta/al/murdokus-casa.json]
Sale con código 1 si algo falla. Con -v enseña la asignación completa de cada caso.
"""
import json, sys, os
from itertools import permutations

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from restricciones import CASOS

ruta = next((a for a in sys.argv[1:] if not a.startswith('-')), None) or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Seed', 'murdokus-casa.json')
verboso = '-v' in sys.argv
datos = json.load(open(ruta, encoding='utf-8'))
casos = datos['casos']


def soluciones(n, reglas):
    out = []
    for ab in permutations(range(n)):
        for ac in permutations(range(n)):
            bc = [0] * n
            for a in range(n):
                bc[ab[a]] = ac[a]
            if all(r(ab, ac, bc) for r in reglas):
                out.append((ab, ac))
    return out


fallos = 0
def fallo(caso, msg):
    global fallos
    fallos += 1
    print(f"  ✗ {caso['id']}: {msg}")

ids = set()
for c in casos:
    print(f"— {c['titulo']} ({c['dificultad']}, {len(c['pistas'])} pistas)")
    if c['id'] in ids: fallo(c, 'id repetido')
    ids.add(c['id'])
    if c['dificultad'] not in ('fácil', 'media', 'difícil'): fallo(c, f"dificultad rara: {c['dificultad']}")
    cats = c['categorias']
    if len(cats) != 3: fallo(c, f'{len(cats)} categorías (tienen que ser 3)'); continue
    n = len(cats[0]['items'])
    if n not in (3, 4) or any(len(k['items']) != n for k in cats): fallo(c, 'las 3 categorías deben tener 3 o 4 opciones, las mismas'); continue
    for k in cats:
        if 'cortos' in k and len(k['cortos']) != n: fallo(c, f"la categoría «{k['nombre']}» tiene {len(k['cortos'])} cortos para {n} opciones")
    if not 4 <= len(c['pistas']) <= 8: fallo(c, f"{len(c['pistas'])} pistas (entre 4 y 8)")
    reglas = CASOS.get(c['id'])
    if reglas is None: fallo(c, 'sin restricciones en restricciones.py'); continue
    if len(reglas) != len(c['pistas']): fallo(c, f'{len(reglas)} restricciones para {len(c["pistas"])} pistas'); continue
    total = len(list(permutations(range(n)))) ** 2
    sols = soluciones(n, reglas)
    if len(sols) != 1:
        fallo(c, f'{len(sols)} soluciones (tiene que haber exactamente 1)')
        for s in sols[:6]: print('      ', s)
        continue
    ab, ac = sols[0]
    sa, sb, sc = c['solucion']
    if not (0 <= sa < n and 0 <= sb < n and 0 <= sc < n): fallo(c, 'solución fuera de rango'); continue
    if ab[sa] != sb or ac[sa] != sc:
        fallo(c, f'la solución del JSON {c["solucion"]} no es una fila de la asignación única: {cats[0]["items"][sa]} → {cats[1]["items"][ab[sa]]} / {cats[2]["items"][ac[sa]]}')
    for i, r in enumerate(reglas):
        sola = len(soluciones(n, [r]))
        if sola < total // 8: fallo(c, f'la pista {i + 1} sola deja solo {sola} de {total} asignaciones: demasiado directa')
        sin = len(soluciones(n, [x for j, x in enumerate(reglas) if j != i]))
        if sin < 2: fallo(c, f'la pista {i + 1} sobra: sin ella sigue habiendo solución única')
    print(f"  ✓ única entre {total}; culpable: {cats[0]['items'][sa]} · {cats[1]['items'][sb]} · {cats[2]['items'][sc]}")
    if verboso:
        for a in range(n): print(f"      {cats[0]['items'][a]:<14} {cats[1]['items'][ab[a]]:<28} {cats[2]['items'][ac[a]]}")

print()
print('TODO BIEN' if fallos == 0 else f'{fallos} FALLO(S)')
sys.exit(1 if fallos else 0)
