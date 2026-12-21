# A stuck cell must not freeze the whole import: the engine restarts and the table is still read. Real OCR (~40 s).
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
    r.fulfill(body=f.read_bytes(),content_type=mimetypes.guess_type(p)[0] or 'text/javascript')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.add_init_script("window.QOCR_CELL_MS=6000;window.QOCR_TEST_HANG=20")   # cell 20 hangs once; the page's QOCR frame reads these too
    g.goto(URL); g.evaluate("localStorage.clear();localStorage.setItem('scanmode','review')"); g.reload()
    g.set_input_files('#file',str(IMG))
    g.wait_for_selector('#og.on',timeout=240000)
    rows=g.evaluate("document.querySelectorAll('#ogt tr[data-r]').length")
    check(rows>=8,'table still read after a stuck cell (%d rows)'%rows)
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
