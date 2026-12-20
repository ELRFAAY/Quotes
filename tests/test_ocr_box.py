# OCR import = TABLE ONLY, result in a SMALL centered box (not full screen). Real OCR (~20 s).
# Run: python3 tests/test_ocr_box.py [screenshot.png]
import pathlib,mimetypes,sys,tempfile,gzip
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'; URL=(WWW/'index.html').as_uri(); IMG=T/'fixtures'/'table.jpg'
OUT=pathlib.Path(tempfile.mkdtemp()); fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def route(r):
    p=r.request.url.split('appassets.questra/')[1].split('?')[0] or 'ocr.html'; f=OCR/p
    if p.endswith('.traineddata') and (OCR/(p+'.gz')).exists(): return r.fulfill(body=gzip.decompress((OCR/(p+'.gz')).read_bytes()),content_type='application/octet-stream')
    if p.endswith('.gz') or not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(body=f.read_bytes(),content_type='application/octet-stream' if p.endswith('.gz') else (mimetypes.guess_type(p)[0] or 'text/javascript'))
# a page of plain text, no table at all
txt=OUT/'text.png'; im=Image.new('RGB',(1200,900),'white'); d=ImageDraw.Draw(im)
for i in range(12): d.text((60,60+i*60),'Dear customer, thank you for your order number %d. We will deliver soon.'%i,fill='black')
im.save(txt)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(URL); g.evaluate("localStorage.clear();localStorage.setItem('scanmode','review')"); g.reload()
    g.set_input_files('#file',str(txt)); g.wait_for_function("/ملقيتش جدول/.test(document.getElementById('impmsg').textContent)",timeout=120000)
    check(not g.evaluate("document.getElementById('og')&&document.getElementById('og').classList.contains('on')"),'no table -> message, no grid, page not read as free text: '+g.inner_text('#impmsg'))
    g.set_input_files('#file',str(IMG)); g.wait_for_selector('#og.on',timeout=200000)
    box=g.evaluate("(()=>{const r=document.querySelector('#og .ogc').getBoundingClientRect();return[r.width,r.height,r.top,innerWidth,innerHeight]})()")
    check(box[1]<=box[4]*0.76 and box[2]>40,'small box in the middle (%dx%d of %dx%d, top %d)'%(box[0],box[1],box[3],box[4],box[2]))
    cols=g.evaluate("document.querySelectorAll('#ogt tr:first-child th').length"); rows=g.evaluate("document.querySelectorAll('#ogt tr[data-r]').length")
    check(cols>=4 and rows>=5,'shown as columns (%d) and rows (%d)'%(cols,rows))
    if len(sys.argv)>1: g.screenshot(path=sys.argv[1])
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
