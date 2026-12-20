# Smoke test: makes 1-page and multi-page PDFs for both companies. Needs python playwright.
import pathlib, tempfile
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
OUT=tempfile.mkdtemp(); print('PDFs in',OUT)
with sync_playwright() as p:
    b=p.chromium.launch()
    for tag,extra in (('a',0),('b',40)):
        g=b.new_page(viewport={'width':390,'height':844}); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append(d.message),d.accept()))
        g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
        g.fill('#client','شركة التجربة'); g.click('summary')
        lines=['أسطوانة فريون R407 | 2 | 9797','كابل نحاس 3×2.5 مم | ١٠ | ١٥٠٫٥','تكييف شارب 2.25 حصان بارد ساخن ديجيتال مع كامل مشتملات التركيب والمواسير النحاس والعزل وقاعدة الوحدة الخارجية | 1 | 38500.75']
        lines+=[f'بند رقم {i} | 1 | 100' for i in range(extra)]
        g.fill('#paste','\n'.join(lines)); g.click('#addPaste')
        for k in ('ic','un'):
            with g.expect_download() as d: g.click('#'+k)
            d.value.save_as(f'{OUT}/{tag}_{k}.pdf')
        print(tag,errs)
    b.close()
