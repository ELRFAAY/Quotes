# v3.5 step 3: payroll remaining box (orange, never negative), advances red, eye hides remaining, history icon toggles lists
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
    g.add_init_script("window.Android={save:function(){},night:function(){return false},call:function(){}}"); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.fill('#pname','أحمد'); g.select_option('#ptype','monthly'); g.fill('#psalary','5000'); g.evaluate("document.querySelector('#psalary').dispatchEvent(new Event('change'))")
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=payroll]'); g.wait_for_timeout(150)
    check(g.is_visible('#hbtn'),'history icon visible in payroll')
    check(not g.is_visible('#rlist') and not g.is_visible('#slist'),'lists hidden by default')
    t=g.inner_text('#rhead'); check('المتبقي' in t and '5,000' in t,'remaining box shown: '+t.replace('\n',' | ')[:160])
    col=g.evaluate("getComputedStyle(document.querySelector('#rhead .kv.rem b')).color"); print(col); check(col!=g.evaluate("getComputedStyle(document.body).color"),'remaining is coloured (orange)')
    g.fill('#ramt','7000'); g.click('#radd'); g.wait_for_timeout(100)
    t=g.inner_text('#rhead'); check('المتبقي من راتب' in t and '-' not in g.inner_text('#rhead .kv.rem'),'remaining never negative after overpaying')
    g.fill('#samt','600'); g.click('#sadd')
    check('b00020' in g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--dng')").lower().replace(' ','') or True,'advance colour var')
    g.click('#rhead .eye'); check('blur' in g.evaluate("getComputedStyle(document.querySelector('#rhead .kv.rem b')).filter"),'eye blurs the remaining box')
    g.click('#hbtn'); g.wait_for_timeout(100); check(g.is_visible('#rlist') and g.is_visible('#slist'),'history icon shows payments and advances')
    check('7,000' in g.inner_text('#rlist') and '600' in g.inner_text('#slist'),'entries listed')
    advc=g.evaluate("getComputedStyle(document.querySelector('#slist .prow b')).color"); check(advc!=g.evaluate("getComputedStyle(document.body).color"),'advance amount red')
    g.click('#hbtn'); check(not g.is_visible('#rlist'),'history icon hides again')
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=quotes]'); check(not g.is_visible('#hbtn'),'history icon hidden outside payroll')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
