# Smoke test of the current screens. Run: python3 tests/test_current.py
import pathlib,sys,json
from playwright.sync_api import sync_playwright
url=(pathlib.Path(__file__).resolve().parent.parent/'www/index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(url); g.wait_for_timeout(500)
    nav=lambda w:(g.evaluate('document.activeElement.blur()'),g.click('#nav [data-w=%s]'%w),g.wait_for_timeout(200))
    nav('profile'); g.click('[data-pg=me]'); g.fill('#pname','Ahmed'); g.fill('#psalary','5000'); g.dispatch_event('#psalary','change'); g.dispatch_event('#pname','change'); g.wait_for_timeout(200)
    g.reload(); g.wait_for_timeout(500)
    nav('profile'); check('Ahmed' in g.inner_text('#profile'),'profile is saved after reload')
    g.evaluate('SEARCH.isSecret=function(){return true}'); nav('payroll'); g.fill('#plpw','1'); g.click('#plok'); g.wait_for_timeout(300)
    check('5,000' in g.inner_text('#rhead'),'salary shows in payroll')
    today=g.evaluate("document.querySelector('#sdate').value")
    g.click('#slab'); g.fill('#samt','600'); g.click('#sadd'); g.wait_for_timeout(300)
    check('600' in g.inner_text('#advcard'),'advance is listed')
    ramt=g.evaluate("(function(){var l=[...document.querySelectorAll('#payroll label')].find(e=>e.textContent.trim()==='المبلغ');var i=l.parentElement.querySelector('input');return i.id})()")
    g.fill('#'+ramt,'1000'); g.click('#radd'); g.wait_for_timeout(300)
    check('1,000' in g.inner_text('#rlist'),'payment is listed')
    nav('attendance'); g.click('.clk[data-rec=in]'); g.wait_for_timeout(600)
    check(g.is_visible('#atable'),'month log is visible without a history button')
    check(not g.is_visible('#hbtn'),'no history button in attendance')
    keys=g.evaluate('Object.keys(localStorage).sort()'); print(keys)
    g.reload(); g.wait_for_timeout(500)
    check(g.evaluate('Object.keys(localStorage).sort()')==keys,'data survives reload')
    nav('quotes'); check(g.is_visible('#hbtn'),'history button in quotes')
    g.click('#hbtn'); check(g.is_visible('#qhistory'),'old quotes page opens')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails); sys.exit(1 if fails else 0)
