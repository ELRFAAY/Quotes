# Daybook screen: branch tabs, month arrows, only the latest day open by default, open/close-all arrow, tap a day, floating +.
import pathlib,sys
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; URL=(T.parent/'www'/'index.html').as_uri(); X=T/'fixtures'/'daily_sample.xlsx'
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300)
    g.click('#nav [data-w=profile]'); g.click('[data-pg=dimp]'); g.set_input_files('#dimpfile',str(X)); g.wait_for_function("document.getElementById('dimpmsg').textContent.includes('اتضاف')",timeout=15000)
    g.click('#nav [data-w=daybook]')
    g.evaluate("(function(){var m=document.getElementById('dbmon');m.value='2026-12';m.dispatchEvent(new Event('change'))})()")
    n=lambda: g.evaluate("document.querySelectorAll('.dbday2.open').length")
    check(g.evaluate("document.querySelectorAll('.dbday2').length")==2,'2 days listed (newest first)')
    check(g.evaluate("document.querySelector('.dbday2').getAttribute('data-day')")=='2026-12-28','newest day on top')
    check(n()==1 and g.evaluate("document.querySelector('.dbday2.open').getAttribute('data-day')")=='2026-12-28','only the latest day is open by default')
    check('3,280' in g.inner_text('#dbsum'),'balance card shows 3,280: '+g.inner_text('#dbsum').replace('\n',' '))
    g.click('#dbtoggle'); check(n()==2,'arrow opens all days')
    g.click('#dbtoggle'); check(n()==0,'arrow again closes all days')
    g.click('[data-tg="2026-12-27"]'); check(n()==1 and g.is_visible('.dbday2[data-day="2026-12-27"] .dbstrip'),'tap a day opens just that day')
    check('2,300' in g.inner_text('.dbday2[data-day="2026-12-27"] .dbstrip'),'day strip shows carried 2,300')
    g.click('#dbtabs [data-br="فرع نجوم الصفا"]'); check('مفيش حركات' in g.inner_text('#dblist'),'other branch tab is empty')
    g.click('#dbtabs [data-br="فرع البتراء"]')
    g.click('#dbnext'); check('2027' in g.inner_text('#dbmname'),'next-month arrow: '+g.inner_text('#dbmname'))
    g.click('#dbprev'); check('2026' in g.inner_text('#dbmname') and 'ديسمبر' in g.inner_text('#dbmname'),'previous-month arrow back to December')
    check(not g.is_visible('#dbnewr'),'add menu hidden until + is tapped'); g.click('#dbfabb'); check(g.is_visible('#dbnewr') and g.is_visible('#dbnewe'),'+ shows revenue / expense')
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
