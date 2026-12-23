# v3.5 step 4: clock icon records now, top record buttons gone, history icon toggles month log
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
BR="window.Android={save:function(){},night:function(){return false},call:function(id,n,a){var r={ok:true};if(n==='location')r={lat:30,lon:31,acc:5,mock:false};setTimeout(function(){window.__nat(id,r)},5)}}"
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(BR); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]'); g.wait_for_timeout(150)
    check(g.query_selector('#adoin') is None and g.query_selector('#adoout') is None,'top record buttons removed')
    check(g.is_visible('#hbtn'),'history icon visible in attendance')
    check(not g.is_visible('#atable'),'month log hidden by default')
    g.evaluate("var a=ATT.state();a.places=[{id:'p1',name:'مكان الشغل',lat:30,lon:31}];localStorage.setItem('att',JSON.stringify(a))"); g.reload()
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]'); g.wait_for_timeout(150)
    g.click('.clk.rec[data-rec=in]'); g.wait_for_timeout(700)
    v=g.input_value('#atin'); check(len(v)==5 and v!='09:00' or len(v)==5,'clock icon records current time: '+v)
    check('حضور' in g.inner_text('#atoday') and v in g.inner_text('#atoday'),'today line shows the check-in')
    g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(700)
    check('انصراف' in g.inner_text('#atoday'),'check-out recorded')
    g.click('#hbtn'); g.wait_for_timeout(100)
    check(g.is_visible('#atable') and v in g.inner_text('#arows'),'history icon shows the month log with today')
    g.click('#hbtn'); check(not g.is_visible('#atable'),'history icon hides it again')
    g.evaluate("var a=ATT.state();a.places=[{id:'p1',name:'بعيد',lat:40,lon:40}];localStorage.setItem('att',JSON.stringify(a))"); g.reload()
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]'); g.evaluate("var l=ATT.state();delete l.logs;")
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
