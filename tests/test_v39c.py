# v3.9.3: tap the pay-type tag to choose weekly / monthly; advances card for everybody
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
    g.add_init_script("window.Android={save:function(){},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,{ok:true})},5)}}")
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300)
    g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=payroll]'); g.wait_for_timeout(200)
    check('شهري' in g.inner_text('#ptag'),'tag shows the current type: '+g.inner_text('#ptag'))
    check(g.is_visible('#advcard') and 'مفيش سلفة' in g.inner_text('#slab'),'advances card visible for monthly, says no advance')
    g.click('#ptag'); check(g.is_visible('#plock') and 'بتقبض إزاي' in g.inner_text('#plock'),'tap opens the weekly/monthly question')
    g.click('#plock [data-t=weekly]'); g.wait_for_timeout(300)
    check('أسبوعي' in g.inner_text('#ptag') and g.evaluate("JSON.parse(localStorage.persons)[0].payType")=='weekly','weekly chosen and saved')
    check(g.is_visible('#advcard'),'advances card still there for weekly')
    g.click('#slab'); g.fill('#samt','500'); g.click('#sadd'); g.wait_for_timeout(300)
    check('السلف — الشهر ده: 500' in g.inner_text('#slab').replace(',',''),'advance of a weekly person saved: '+g.inner_text('#slab'))
    g.click('#ptag'); g.click('#plock [data-t=monthly]'); g.wait_for_timeout(300)
    check('شهري' in g.inner_text('#ptag'),'back to monthly')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
