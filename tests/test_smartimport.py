# One import button: Word / Excel / text-PDF / image-only PDF (our own output) / photo. Run: python3 tests/test_smartimport.py (slow, real OCR)
import pathlib,mimetypes,base64,tempfile
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'; URL=(WWW/'index.html').as_uri(); OUT=pathlib.Path(tempfile.mkdtemp())
FAKE="window.__saves=[];window.Android={save:function(n,b){window.__saves.push({name:n,b64:b})},night:function(){return false},call:function(){}}"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def route(r):
    p=r.request.url.split('appassets.questra/')[1].split('?')[0] or 'ocr.html'; f=OCR/p
    if not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(body=f.read_bytes(),content_type='application/octet-stream' if p.endswith('.gz') else (mimetypes.guess_type(p)[0] or 'text/javascript'))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.fill('#client','شركة تجربة'); g.click('#pd summary')
    g.fill('#paste',"فلتر ألمنيوم 59x49 سم | 20 | 420\nكابل نحاس | 5 | 1250\nمفتاح كهرباء | 12 | 85"); g.click('#addPaste')
    for fmt,keys in (('docx',('ic','at')),('pdf',('ic',))):
        g.select_option('#fmt',fmt); g.evaluate("document.getElementById('fmt').dispatchEvent(new Event('change',{bubbles:true}))")
        for k in keys: g.click('#'+k); g.wait_for_timeout(1500); s=g.evaluate('window.__saves.pop()'); (OUT/(fmt+k+pathlib.Path(s['name']).suffix)).write_bytes(base64.b64decode(s['b64']))
    for f in sorted(OUT.iterdir()):
        g.click('#clear'); g.evaluate("document.getElementById('paste').value=''")
        g.set_input_files('#file',str(f))
        if f.suffix=='.pdf':
            g.wait_for_selector('#og.on',timeout=280000); n=g.evaluate("document.querySelectorAll('#ogt tr[data-r]').length"); check(n>=3,'image-only PDF -> OCR grid with %s rows'%n); g.click('#ogadd')
            it=g.evaluate("[].map.call(document.querySelectorAll('.item'),e=>[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value])"); print(it)
            check(len(it)>=3,'items added from the image-only PDF')
        else:
            g.wait_for_timeout(2500); v=g.input_value('#paste'); print(f.name,repr(v)[:120]); check('20' in v and '420' in v,f.name+' text read')
    print(errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
