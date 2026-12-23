import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
bad=[]
def check(c,m):
    print(('ok   ' if c else 'FAIL ')+m)
    if not c: bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':800}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(500)
    g.evaluate("document.querySelector('#add').click()")
    g.fill('.item .d','فلتر'); g.fill('.item .q','2'); g.fill('.item .p','100')
    # 1) type a new unit and just leave the box (never tap the add button)
    g.select_option('.item .u','__new__'); g.fill('.item .nu','كرتونة'); g.evaluate("document.querySelector('.item .nu').dispatchEvent(new Event('change',{bubbles:true}))")
    check(g.input_value('.item .u')=='كرتونة','unit chosen after leaving the box')
    check('كرتونة' in g.evaluate("JSON.parse(localStorage.getItem('units'))"),'unit saved in the list')
    check(g.evaluate("read().items[0].unit")=='كرتونة','unit reaches the PDF data')
    # 2) second row: type and go straight to export without leaving the box
    g.evaluate("document.querySelector('#add').click()")
    rows=g.locator('.item'); r2=rows.nth(1)
    r2.locator('.d').fill('سلك'); r2.locator('.q').fill('1'); r2.locator('.p').fill('5')
    r2.locator('.u').select_option('__new__'); r2.locator('.nu').fill('بكرة')
    check(g.evaluate("commitUnits()")==True,'export path commits a pending unit')
    check(g.evaluate("read().items[1].unit")=='بكرة','pending unit reaches the PDF data')
    # 3) the new units stay in every row's list and after a reload
    g.reload(); g.wait_for_timeout(300); g.evaluate("document.querySelector('#add').click()")
    opts=g.eval_on_selector_all('.item .u option','o=>o.map(x=>x.value)')
    check('كرتونة' in opts and 'بكرة' in opts,'units still in the list after reload')
    check(not errs,'no page errors: %s'%errs)
    b.close()
print('ALL OK' if not bad else 'FAILED %s'%bad)
