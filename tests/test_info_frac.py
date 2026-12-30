# معلومات page (Armaflex table) + automatic fraction symbols. Run: python3 tests/test_info_frac.py
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script("window.Android={save:function(){},night:function(){return false},call:function(){}}"); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300); g.wait_for_timeout(300)
    F=g.evaluate("[['5/8'],['1 3/4'],['2-1/8'],['ماسورة 3/8 بوصة'],['1/2'],['5/8/2026'],['3/16'],['10/12'],['سعر 1/2 و 7/8'],['1/3 و 2/3'],['4/5']].map(x=>QFRAC.fix(x[0]))")
    print(F)
    L='\u200e'
    check(F==['⅝',L+'1¾'+L,L+'2⅛'+L,'ماسورة ⅜ بوصة','½','5/8/2026','3/16','10/12','سعر ½ و ⅞','⅓ و ⅔','⅘'],'fraction conversion table (mixed numbers carry LRM)')
    check(g.evaluate("QFRAC.fix(QFRAC.fix('1 3/8'))")==L+'1⅜'+L,'fix is idempotent')
    g.evaluate('document.activeElement&&document.activeElement.blur()'); g.click('#nav [data-w=profile]'); g.wait_for_timeout(100)
    check('معلومات' in g.inner_text('#phome'),'معلومات entry in حسابي')
    g.click('#phome [data-pg=info]'); g.wait_for_timeout(100)
    check(g.is_visible('#sub-info') and not g.is_visible('#phome'),'info page opens')
    rows=g.evaluate("[].map.call(document.querySelectorAll('#infolist tbody tr'),r=>[].map.call(r.children,c=>c.textContent))")
    check(len(rows)==11 and rows[0][:2]==['¼','6'] and rows[10][:2]==['2⅝','67'],'Armaflex table 11 rows, first/last ok')
    check([r[1] for r in rows]==['6','10','12','15','18','22','28','34','42','54','67'],'mm column')
    check([r[0] for r in rows]==['¼','⅜','½','⅝','¾','⅞','1⅛','1⅜','1⅝','2⅛','2⅝'],'inch column')
    g.click('#sub-info .pback'); g.evaluate('document.activeElement&&document.activeElement.blur()'); g.click('#nav [data-w=quotes]'); g.wait_for_timeout(100)
    g.fill('.item .d','ماسورة نحاس 5/8 وعزل 1 3/8'); g.press('.item .d','Tab')
    v=g.input_value('.item .d'); check(v=='ماسورة نحاس ⅝ وعزل '+L+'1⅜'+L,'typing converts on blur: '+v)
    g.fill('.item .q','1/2'); g.press('.item .q','Tab'); check(g.input_value('.item .q')=='1/2','quantity box untouched')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
