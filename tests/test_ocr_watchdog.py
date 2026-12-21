# The OCR import must never sit forever on one message: (1) engine progress reaches the screen, (2) a stalled engine ends in a clear error.
# Run: python3 tests/test_ocr_watchdog.py   (fast, no real OCR)
import pathlib,mimetypes,sys,tempfile
from playwright.sync_api import sync_playwright
from PIL import Image
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'; URL=(WWW/'index.html').as_uri(); IMG=T/'fixtures'/'table.jpg'
OUT=pathlib.Path(tempfile.mkdtemp()); fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def route(r):
    p=r.request.url.split('appassets.questra/')[1].split('?')[0] or 'ocr.html'; f=OCR/p
    if p=='worker.min.js': return        # never answer: the engine hangs while loading
    if p.endswith('.traineddata') and (OCR/(p+'.gz')).exists():   # the APK carries these unpacked: aapt strips .gz
        import gzip; return r.fulfill(body=gzip.decompress((OCR/(p+'.gz')).read_bytes()),content_type='application/octet-stream')
    if p.endswith('.gz'): return r.fulfill(status=404,body='')
    if not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(body=f.read_bytes(),content_type='application/octet-stream' if p.endswith('.gz') else (mimetypes.guess_type(p)[0] or 'text/javascript'))
im=OUT/'img.pdf'; Image.open(IMG).convert('RGB').save(im,'PDF')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.add_init_script("window.QOCR_IDLE_MS=6000;window.QOCR_ENGINE_MS=3000")
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.set_input_files('#file',str(im))
    g.wait_for_function("document.getElementById('impmsg').textContent.includes('تحميل محرك')",timeout=15000)
    check(True,'engine loading is shown on screen: '+g.inner_text('#impmsg'))
    g.wait_for_function("/وقفت|ما اشتغلش|فشلت/.test(document.getElementById('impmsg').textContent)",timeout=20000)
    m=g.inner_text('#impmsg'); check('تجهيز الصورة' not in m,'stalled engine ends in an error message: '+m)
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
