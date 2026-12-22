# v3.9 (v3.8 + the v3.5 plan): no drawer, one account page, orange remaining + eye, clock records, history icon
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
BR="window.Android={save:function(){},night:function(){return false},call:function(id,n,a){var r={ok:true};if(n==='location')r={lat:30,lon:31,acc:5,mock:false};setTimeout(function(){window.__nat(id,r)},5)}}"
def go(g,t): g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=%s]'%t); g.wait_for_timeout(200)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(BR); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300)
    check(g.query_selector('#drawer') is None and g.query_selector('#menu') is None and g.query_selector('#tbtn') is None and g.query_selector('#pbtn') is None,'drawer, hamburger, top theme + avatar buttons are gone')
    check(g.query_selector('#account') is None,'old account page is gone')
    go(g,'profile')
    for i in ('pname','scanmode','theme','bsave','arad','ain','aaddplace','fcard'):
        check(g.query_selector('#'+i) is not None,'profile page has #'+i)
    check(g.query_selector('#uname') is None,'duplicate username box removed')
    go(g,'attendance')
    check(g.query_selector('#adoin') is None and g.query_selector('#adoout') is None,'top record buttons removed')
    check(not g.is_visible('#atable') and g.is_visible('#hbtn'),'month log hidden, history icon visible')
    g.evaluate("var a=ATT.state();a.places=[{id:'p1',name:'مكان الشغل',lat:30,lon:31}];localStorage.setItem('att',JSON.stringify(a))"); g.reload(); g.wait_for_timeout(200)
    go(g,'attendance'); g.click('.clk.rec[data-rec=in]'); g.wait_for_timeout(300)
    v=g.input_value('#atin'); check(len(v)==5 and v in g.inner_text('#amsg'),'clock icon records the current time: '+v)
    g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(300); check('الانصراف' in g.inner_text('#amsg'),'check-out recorded')
    g.click('#hbtn'); check(g.is_visible('#atable') and v in g.inner_text('#arows'),'history icon shows the month log')
    g.click('#hbtn'); check(not g.is_visible('#atable'),'and hides it again')
    # payroll
    go(g,'profile'); g.fill('#psalary','3000'); g.dispatch_event('#psalary','change'); g.wait_for_timeout(200)
    go(g,'payroll')
    t=g.inner_text('#rhead'); check('المتبقي من راتب' in t,'payroll shows "المتبقي من راتب"')
    check('-' not in g.inner_text('#rhead .big'),'remaining is never negative')
    check(not g.is_visible('#rlist'),'payments list hidden until the history icon')
    g.click('#hbtn'); check(g.is_visible('#rlist'),'history icon shows payments')
    g.evaluate("localStorage.setItem('blur','1');QUI.applyBlur()")
    check(g.evaluate("getComputedStyle(document.querySelector('#rhead .big b')).filter")!='none','eye blurs the remaining amount')
    check(g.evaluate("getComputedStyle(document.querySelector('#rhead .big b')).color")!='','remaining colour set')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
