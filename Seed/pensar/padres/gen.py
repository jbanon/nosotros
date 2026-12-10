# Genera la guía de los jueces (Javi y Raquel) de «¿Tú qué harías?»: tpl.html + clases.html + datos de t1..t8/final.json.
#   python3 gen.py            → guia.html (la que sirve la app en /Juegos/Marrones/Guia; imágenes por URL de la app)
#   python3 gen.py <salida>   → versión autónoma con las imágenes embebidas (para publicarla fuera de la app)
import json, base64, hashlib, html, os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(D); WWW = os.path.join(P, '..', '..', 'wwwroot')
autonoma = len(sys.argv) > 1
def img(path, mime, url):
    return f"data:{mime};base64," + base64.b64encode(open(path, 'rb').read()).decode() if autonoma else url
caras = {k: img(f'{P}/img/{k}-cara.jpg', 'image/jpeg', f'/Juegos/Marrones/Cara/{k}?v=' + hashlib.md5(open(f'{P}/img/{k}-cara.jpg','rb').read()).hexdigest()[:8]) for k in ['javi','raquel','naia','marcos','elsa','miranda','aroa']}
briska = img(os.path.join(WWW, 'img/briska/presentadora.webp'), 'image/webp', '/img/briska/presentadora.webp')
fin = json.load(open(f'{P}/final.json'))
dis = {d['temporada']: d for d in fin['disfrazados']}
fondo = {1:'¿Qué es pensar bien?',2:'¿Qué me hace ser yo si todo cambia?',3:'¿Qué sé de verdad y qué solo creo?',4:'¿Soy libre o me empujan?',5:'¿Qué está bien: la intención, el resultado o la regla?',6:'¿Para qué sirven las normas si parecen injustas?',7:'¿Arte es lo bonito o lo que te mueve?',8:'¿Tener más nos hace más felices? ¿Qué llena de verdad?'}
emo = {1:'🕵️',2:'🚲',3:'💤',4:'🤖',5:'💸',6:'🧽',7:'🍌',8:'🧸'}
e = html.escape
temps, indice = [], []
for i in range(1, 9):
    d = json.load(open(f'{P}/t{i}.json'))
    ms = ''.join(f'<li><span class="me">{e(m.get("emoji",""))}</span><span><b>{e(m["titulo"])}</b><small>{e(m.get("teaser",""))}</small></span></li>' for m in d['marrones'])
    f = d.get('ficha') or {}
    claves = ''.join(f'<li>{e(c)}</li>' for c in f.get('claves', []))
    x = dis[i]
    indice.append(f'<a href="#clase-{i}">T{i} · {e(d["titulo"])}</a>')
    temps.append(f'''
<details class="temp"{' open' if i == 1 else ''}>
  <summary><span class="tn">T{i}</span><span class="tt"><b>{emo[i]} {e(d["titulo"])}</b><small>{e(fondo[i])}</small></span><span class="tq">{e(x["quien"])}</span></summary>
  <div class="tbody">
    <p class="tsub">{e(d.get("subtitulo") or "")}</p>
    <h4>Los cuatro marrones</h4>
    <ul class="mlist">{ms}</ul>
    <div class="ficha"><span class="flabel">Ficha que se llevan al acabar</span><p>{e(f.get("idea",""))}</p><ul>{claves}</ul></div>
    <div class="disf"><span class="flabel">El disfrazado</span><p><b>«{e(x["apodo"])}»</b> es <b>{e(x["quien"])}</b> <span class="ep">({e(x["epoca"])})</span>. Sale de pasada en las conversaciones; nunca se dice quién es hasta el final.</p></div>
    <a class="aclase" href="#clase-{i}">📖 Leer la clase de esta temporada</a>
  </div>
</details>''')
colados = ', '.join(c['quien'] for c in fin['colados'])
fam = ''.join(f'<figure><img src="{caras[k]}" alt="{n}"><figcaption>{n}<small>{a}</small></figcaption></figure>' for k, n, a in [('naia','Naia','14'),('marcos','Marcos','14'),('elsa','Elsa','12'),('miranda','Miranda','12'),('aroa','Aroa','10')])
volver = '' if autonoma else '<a class="volver" href="/Juegos/Marrones/Jueces">← Volver a los jueces</a>'
out = open(f'{D}/tpl.html').read()
for k, v in {'TEMPS': ''.join(temps), 'FAM': fam, 'BRISKA': briska, 'JAVI': caras['javi'], 'RAQUEL': caras['raquel'], 'COLADOS': e(colados),
             'FINAL': e(fin['final']['texto']), 'CIERRE': e(fin['final']['cierre']), 'INDICE': ''.join(indice),
             'CLASES': open(f'{D}/clases.html').read(), 'VOLVER': volver}.items():
    out = out.replace('{{' + k + '}}', v)
assert '{{' not in out
if not autonoma:   # documento completo para servirlo tal cual desde la app
    out = ('<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
           '<meta name="robots" content="noindex">\n' + out.replace('<main class="pag">', '<style>html{-webkit-text-size-adjust:100%}body{margin:0}img{max-width:100%}*{box-sizing:border-box}</style>\n</head>\n<body>\n<main class="pag">', 1) + '\n</body>\n</html>\n')
salida = sys.argv[1] if autonoma else f'{D}/guia.html'
open(salida, 'w').write(out); print(salida, len(out))
