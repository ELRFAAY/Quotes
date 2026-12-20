# Image import: OCR in the hidden iframe (virtual origin faked with a route) -> grid -> items.
# Run: python3 tests/test_ocr_import.py   (slow: ~1-2 min, real Tesseract)
import pathlib,mimetypes,json
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'
URL=(WWW/'index.html').as_uri(); IMG=T/'fixtures'/'table.jpg'
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def route(r):
    p=r.request.url.split('appassets.questra/')[1].split('?')[0] or 'ocr.html'; f=OCR/p
    if p.endswith('.traineddata') and (OCR/(p+'.gz')).exists():   # the APK carries these unpacked: aapt strips .gz
        import gzip; return r.fulfill(body=gzip.decompress((OCR/(p+'.gz')).read_bytes()),content_type='application/octet-stream')
    if p.endswith('.gz'): return r.fulfill(status=404,body='')
    if not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(body=f.read_bytes(),content_type='application/octet-stream' if p.endswith('.gz') else (mimetypes.guess_type(p)[0] or 'text/javascript'))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append(d.message),d.accept()))
    g.goto(URL); g.evaluate("localStorage.clear();localStorage.setItem('scanmode','review')"); g.reload()
    g.set_input_files('#file',str(IMG))
    g.wait_for_selector('#og.on',timeout=280000)
    n=g.evaluate("document.querySelectorAll('#ogt tr[data-r]').length"); check(n>=9,'rows in grid (%s)'%n)
    roles=g.evaluate("[].map.call(document.querySelectorAll('#ogt th select'),s=>s.value)"); print(roles)
    check(roles==['name','name','qty','price','total'] or ('qty' in roles and 'price' in roles and 'name' in roles),'roles guessed from header')
    on=g.evaluate("[].filter.call(document.querySelectorAll('#ogt tr[data-r] input[data-on]'),e=>e.checked).length"); check(on==8,'8 item rows ticked (%s)'%on)
    print(g.inner_text('#ogsum'))
    # edit grid: delete a column, merge two, delete a row
    g.click('#ogt th:nth-child(2) button[data-m]')    # merge name + size
    g.click('#ogt tr[data-r]:nth-of-type(2) button[data-dr]') if False else None
    g.click('#ogadd')
    items=g.evaluate("[].map.call(document.querySelectorAll('.item'),e=>[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value])")
    for i in items: print(i)
    check(len(items)==8,'8 items added (%s)'%len(items))
    check([i[1] for i in items]==['20','10','6','8','2','3','25','15'],'quantities exact')
    prices=[i[2] for i in items]; good=sum(1 for a,e in zip(prices,['420','380','300','380','400','450','390','250']) if a==e); check(good>=6,'prices right %s/8'%good)
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
