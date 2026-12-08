# Uso: python3 elige.py puz.csv mateIn2 800 1400   → lista candidatos (los más populares y jugados) para mirar y elegir a mano
import csv, sys
f, tema, rmin, rmax = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
filas = [r for r in csv.DictReader(open(f)) if tema in r['Themes'].split() and rmin <= int(r['Rating']) <= rmax
         and int(r['Popularity']) >= 96 and int(r['NbPlays']) >= 8000 and int(r['RatingDeviation']) <= 90]
filas.sort(key=lambda r: (-int(r['Popularity']), -int(r['NbPlays'])))
for r in filas[:20]:
    print(r['PuzzleId'], r['Rating'], r['Popularity'], r['NbPlays'], r['Themes'][:60], '|', r['FEN'], '|', r['Moves'])
