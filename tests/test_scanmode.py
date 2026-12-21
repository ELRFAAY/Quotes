# Setting "قراءة الجدول": default = normal (table recognised, items added straight to the quote); advanced = review box. Real OCR (~25 s).
import pathlib,mimetypes,sys,gzip
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'; URL=(WWW/'index.html').as_uri(); IMG=T/'fixtures'/'table.jpg'
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def route(r):
    p=r.request.url.split('appassets.questra/')[1].split('?')[0] or 'ocr.html'; f=OCR/p
    if p.endswith('.traineddata') and (OCR/(p+'.gz')).exists(): return r.fulfill(body=gzip.decompress((OCR/(p+'.gz')).read_bytes()),content_type='application/octet-stream')
    if p.endswith('.gz') or not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(body=f.read_bytes(),content_type='application/octet-stream' if p.endswith('.gz') else (mimetypes.guess_type(p)[0] or 'text/javascript'))
ITEMS="[].map.call(document.querySelectorAll('.item'),e=>[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value])"
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    check(g.evaluate("document.getElementById('scanmode').value")=='text','default = text like the first versions')
    g.set_input_files('#file',str(IMG)); g.wait_for_function("/راجعهم/.test(document.getElementById('impmsg').textContent)",timeout=200000)
    pv=g.input_value('#paste'); check(pv.count('|')>=16 and not g.evaluate("!!document.querySelector('#og.on')"),'text mode: lines in the paste box, no table (%d lines)'%len(pv.split('\n')))
    g.click('#addPaste'); check(len([i for i in g.evaluate(ITEMS) if i[0]])>=8,'edit then add items'); g.click('#clear')
    g.evaluate("(()=>{const s=document.getElementById('scanmode');s.value='auto';s.onchange()})()")
    g.set_input_files('#file',str(IMG)); g.wait_for_function("/اتضاف/.test(document.getElementById('impmsg').textContent)",timeout=200000)
    items=[i for i in g.evaluate(ITEMS) if i[0]]
    check(len(items)==8 and [i[1] for i in items]==['20','10','6','8','2','3','25','15'],'normal: items added straight to the quote (%d) qty %s'%(len(items),[i[1] for i in items]))
    check(not g.evaluate("!!document.querySelector('#og.on')"),'normal: no box shown. '+g.inner_text('#impmsg'))
    # switch to advanced from the settings select
    g.evaluate("(()=>{const s=document.getElementById('scanmode');s.value='review';s.onchange()})()")
    check(g.evaluate("localStorage.getItem('scanmode')")=='review','advanced saved in settings')
    g.set_input_files('#file',str(IMG)); g.wait_for_selector('#og.on',timeout=200000)
    check(True,'advanced: review box shown')
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
