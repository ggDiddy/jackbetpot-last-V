"""Small team badges for forecast cards and match records."""
from html import escape
import re

def club(name, src):
    words = [w for w in name.split() if w.upper() not in ('FC','AFC','CF','SC')]
    short = ''.join(w[0] for w in words[:2]) if len(words)>1 else (words or [name])[0][:2]
    img = ''
    if isinstance(src,str) and re.fullmatch(r'https://crests\.football-data\.org/[\w.-]+\.(?:png|svg|webp|jpg)',src):
        img=f'<img width="32" height="32" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="{escape(src)}">'
    return f'<span class="jp6" aria-hidden="true"><i>{escape(short.upper())}</i>{img}</span>{escape(name)}'

def clubs(m):
    urls=m.get('crests') or []
    return [club(name,urls[i] if i<len(urls) else None) for i,name in enumerate(m['teams'])]

def assets(page):
    if 'id="jp6-assets"' not in page:
        page=page.replace('<head>','<head><link id="jp6-assets" rel="stylesheet" href="/football/p6.css"><script defer src="/football/p6.js"></script>',1)
    for n in (4,5):
        page=page.replace(f'src="/football/p{n}.js"',f'src="/football/p{n}.js?v=6"')
    return page
