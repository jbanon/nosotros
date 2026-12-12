#!/usr/bin/env python3
"""Valida y equilibra una pantalla del tirachinas (Caos familiar) con la física real del juego, en Chromium sin interfaz.

    tools/tirachinas/probar.py wwwroot/js/tirachinas/niveles/elsa-1.json            # validar + bot
    tools/tirachinas/probar.py nivel.json --solo-validar
    tools/tirachinas/probar.py nivel.json --tiros "40,0.9;55,1"                       # juega esos tiros y dice qué pasa
    tools/tirachinas/probar.py nivel.json --ruido 4 --semillas 50

Necesita chrome-headless-shell (el de playwright: ~/.cache/ms-playwright/chromium_headless_shell-*/…); se puede indicar
con CHROME=/ruta. Ver LEEME.md.
"""
import argparse, glob, html, json, os, subprocess, sys, tempfile

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
JS = os.path.join(RAIZ, 'wwwroot', 'js')


def chrome():
    if os.environ.get('CHROME'):
        return os.environ['CHROME']
    c = sorted(glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))
    if not c:
        sys.exit('No encuentro chrome-headless-shell (pon CHROME=/ruta)')
    return c[-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nivel')
    ap.add_argument('--solo-validar', action='store_true')
    ap.add_argument('--tiros', help='"ang,fuerza;ang,fuerza…"')
    ap.add_argument('--ruido', type=float, default=3)
    ap.add_argument('--semillas', type=int, default=12)
    a = ap.parse_args()
    nivel = json.load(open(a.nivel, encoding='utf-8'))
    leer = lambda p: open(p, encoding='utf-8').read()
    opc = {'validar': True, 'bot': not a.solo_validar and not a.tiros, 'ruido': a.ruido, 'semillas': a.semillas}
    extra = ''
    if a.tiros:
        tiros = [[float(x) for x in t.split(',')] for t in a.tiros.split(';') if t]
        extra = f"document.getElementById('r').textContent = JSON.stringify(Tirachinas.Fisica.simular(window.NIVEL, {json.dumps(tiros)}), null, 1);"
        opc['validar'] = False
    pagina = ('<!doctype html><meta charset="utf-8"><pre id="r">sin resultado</pre>'
              f'<script>{leer(os.path.join(JS, "vendor", "planck.min.js"))}</script>'
              f'<script>{leer(os.path.join(JS, "tirachinas", "fisica.js"))}</script>'
              f'<script>window.NIVEL = {json.dumps(nivel)}; window.OPC = {json.dumps(opc)};</script>'
              + (f'<script>{extra}</script>' if extra else f'<script>{leer(os.path.join(os.path.dirname(__file__), "bot.js"))}</script>'))
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'bot.html')
        open(f, 'w', encoding='utf-8').write(pagina)
        env = dict(os.environ)
        libs = os.path.expanduser('~/.local/chromium-libs/usr/lib/x86_64-linux-gnu')
        if os.path.isdir(libs):
            env['LD_LIBRARY_PATH'] = libs
        r = subprocess.run([chrome(), '--no-sandbox', '--headless', '--disable-gpu', '--virtual-time-budget=1000', '--dump-dom', 'file://' + f],
                           capture_output=True, text=True, env=env, timeout=3600)
    s = r.stdout
    i, j = s.find('<pre id="r">'), s.find('</pre>')
    if i < 0:
        sys.exit('Chromium no devolvió nada:\n' + r.stderr[-2000:])
    print(html.unescape(s[i + 12:j]))


if __name__ == '__main__':
    main()
