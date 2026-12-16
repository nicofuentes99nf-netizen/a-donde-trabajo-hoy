#!/usr/bin/env python3
"""Arma web/index.html y sitio/index.html a partir de android/assets/index.html.

La app es la misma página en las tres versiones. En la web cambian solo tres cosas:
las fuentes vienen de Google Fonts, y el lector de Excel y el de PDF vienen de cdnjs.
El sitio (Cloudflare Pages) suma además lo necesario para instalarla en el iPhone.
Firebase (firebase.js) se copia al lado, porque la página lo carga cuando hace falta.

Uso: python3 tools/armar-web.py
"""
import pathlib, re, shutil, sys

R = pathlib.Path(__file__).resolve().parent.parent
src = (R / "android/assets/index.html").read_text(encoding="utf-8")

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800'
         '&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">')
SITIO_HEAD = '''<meta name="theme-color" content="#6d28d9">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="favicon.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Turnito">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
'''

def swap(t, a, b, n=1):
    if t.count(a) != n:
        sys.exit(f"No encontré (o encontré {t.count(a)} veces): {a[:70]}")
    return t.replace(a, b)

web, k = re.subn(r'<style>\s*(?:@font-face\{[^}]*\}\s*)+</style>', FONTS, src, count=1)
if k != 1:
    sys.exit("No encontré el bloque de fuentes")
web = swap(web, '<script src="xlsx.full.min.js"></script>',
           '<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>')
web = swap(web, 'const JSPDF_URL="jspdf.umd.min.js";',
           'const JSPDF_URL="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";')
if re.search(r'url\(fonts/|src="(?:xlsx|jspdf)', web):
    sys.exit("Quedó una referencia a un archivo local de Android")

sitio = swap(web, '<meta name="viewport" content="width=device-width,initial-scale=1">',
             '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">')
sitio = swap(sitio, '<title>Turnito</title>\n', '<title>Turnito</title>\n' + SITIO_HEAD)

for d, html in (("web", web), ("sitio", sitio)):
    (R / d / "index.html").write_text(html, encoding="utf-8")
    shutil.copyfile(R / "android/assets/firebase.js", R / d / "firebase.js")
print("Listo: web/ y sitio/ (index.html y firebase.js)")
