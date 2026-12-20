# Paste box in the page: table text -> items. Run: python3 tests/test_paste_page.py
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
TXT="\n".join(["تحريرا في: 2026/12/20","السادة : م / عمرو","اسم الصنف\tالمقاس\tالكمية\tسعر الوحدة\tالاجمالي",
 "فلتر الألمنيوم\t59,2×49,2×4,5سم\t20\t420جنيه\t8400جنيه","فلتر الألمنيوم\t59,2×35×4,5سم\t10\t380جنيه\t3800جنيه","Total\t12200جنيه","ت / 01142397059"])
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append(d.message) if 'تمسح' not in d.message else None,d.accept()))
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.click('#pd summary'); g.fill('#paste',TXT); g.click('#addPaste')
    n=g.evaluate("document.querySelectorAll('.item').length"); check(n==2,'2 items added (got %s)'%n)
    v=g.evaluate("[].map.call(document.querySelectorAll('.item'),function(e){return[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value]})")
    print(v)
    check(v[0]==['فلتر الألمنيوم 59,2×49,2×4,5سم','20','420'] and v[1][1:]==['10','380'],'item fields')
    check('2 بند' in g.inner_text('#impmsg') or 'اتضاف 2' in g.inner_text('#impmsg'),'message shows count: '+g.inner_text('#impmsg'))
    check('12,200' in g.inner_text('#total') or '12200' in g.inner_text('#total'),'total '+g.inner_text('#total'))
    # plain names still work
    g.click('#clear'); g.click('#pd summary') if not g.is_visible('#paste') else None
    g.fill('#paste','كابل نحاس\nمفتاح'); g.click('#addPaste'); check(g.evaluate("document.querySelectorAll('.item').length")==2,'plain names: one item per line')
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
