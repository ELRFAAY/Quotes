# One import button (#file): Excel / Word / text-PDF -> paste box; image-only PDF + photo -> OCR grid (slow, real OCR with --ocr).
# Run: python3 tests/test_smartimport.py [--ocr]
import pathlib,mimetypes,sys,tempfile
from playwright.sync_api import sync_playwright
import openpyxl,docx
from reportlab.pdfgen import canvas
from PIL import Image
T=pathlib.Path(__file__).resolve().parent; WWW=T.parent/'www'; OCR=WWW/'ocr'; URL=(WWW/'index.html').as_uri(); OUT=pathlib.Path(tempfile.mkdtemp()); IMG=T/'fixtures'/'table.jpg'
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
ROWS=[['البيان','العدد','السعر'],['كابل نحاس',5,1250],['مفتاح كهرباء',12,85]]
x=OUT/'a.xlsx'; wb=openpyxl.Workbook(); ws=wb.active
for r in ROWS: ws.append(r)
wb.save(x)
d=OUT/'a.docx'; D=docx.Document(); t=D.add_table(rows=0,cols=3)
for r in ROWS:
    c=t.add_row().cells
    for i,v in enumerate(r): c[i].text=str(v)
D.save(d)
im=OUT/'img.pdf'; Image.open(IMG).convert('RGB').save(im,'PDF')   # image-only PDF
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); c.route('https://appassets.questra/**',route)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append(d.message),d.accept()))
    g.goto(URL); g.evaluate("localStorage.clear();localStorage.setItem('scanmode','review')"); g.reload()
    check(g.evaluate("document.querySelectorAll('input[type=file]#file').length")==1 and g.evaluate("!document.getElementById('imgfile')"),'single import input')
    for f in (x,d):
        g.evaluate("document.getElementById('pd').open=true;document.getElementById('paste').value=''"); g.set_input_files('#file',str(f)); g.wait_for_function("document.getElementById('paste').value.includes('كابل')",timeout=20000)
        v=g.input_value('#paste'); check('كابل' in v and 'مفتاح' in v,f.suffix+' -> paste box: '+v.replace('\n',' / '))
    # non-OCR message for an image-only PDF when no engine (route aborted) is fine; the real run is slow
    if '--ocr' in sys.argv:
        g.set_input_files('#file',str(im)); g.wait_for_selector('#og.on',timeout=280000)
        n=g.evaluate("document.querySelectorAll('#ogt tr[data-r]').length"); check(n>=9,'image-only PDF -> OCR grid rows (%s)'%n)
        g.click('#ogcancel') if g.query_selector('#ogcancel') else None
    check(not errs,'no page errors '+str(errs))
    b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
