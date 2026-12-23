#!/usr/bin/env python3
"""Packs www/ into ONE self-contained HTML file (no signing needed on iPhone).
Usage: python3 scripts/bundle_single.py [out.html]   Default: build-single/AlamTabreed.html
Open it inside an App Store app that previews local HTML (Documents by Readdle, Textastic, ...).
window.IOS is set so the iPhone rules apply (no inventory); there is no native bridge (no Face ID / alarms)."""
import re, sys, pathlib, json
ROOT = pathlib.Path(__file__).resolve().parent.parent
WWW = ROOT / 'www'
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'build-single' / 'AlamTabreed.html')
html = (WWW / 'index.html').read_text(encoding='utf8')
def safe(js): return js.replace('</script', '<\\/script')
def inline(m):
    return '<script>' + safe((WWW / m.group(1)).read_text(encoding='utf8')) + '</script>'
html = re.sub(r'<script src="([^"]+\.js)"></script>', inline, html)
libs = {'lib/' + p.name: p.read_text(encoding='utf8') for p in (WWW / 'lib').glob('*.js')}
boot = ('<script>window.IOS=true;window.__LIBS=' + safe(json.dumps(libs, ensure_ascii=False)) + ';'
        '(function(){var o=Node.prototype.appendChild;Node.prototype.appendChild=function(n){'
        'if(n&&n.tagName==="SCRIPT"&&n.src&&window.__LIBS){var k=n.getAttribute("src");if(window.__LIBS[k]){var t=window.__LIBS[k];'
        'var s=document.createElement("script");s.text=t;o.call(this,s);setTimeout(function(){n.onload&&n.onload()},0);return n}}'
        'return o.call(this,n)}})()</script>')
html = html.replace('<title>', boot + '<title>', 1)
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf8')
print(out, round(out.stat().st_size / 1e6, 2), 'MB')
