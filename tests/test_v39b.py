# v3.9.1: monthly salary split into weeks, no months before the first use, eye hides summary + remaining hint, clock inside the time bar
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
def go(g,t): g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=%s]'%t); g.wait_for_timeout(200)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script("window.Android={save:function(){},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,{ok:true})},5)}}")
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300)
    go(g,'profile'); g.select_option('#ptype','weekly'); g.dispatch_event('#ptype','change'); g.fill('#psalary','1000'); g.dispatch_event('#psalary','change'); g.wait_for_timeout(200)
    go(g,'payroll'); t=g.inner_text('#rhead').replace(',','')
    check('1000' in t and 'الأسبوع الواحد' not in t,'monthly 1000 shown, no fixed weekly amount')
    check(g.input_value('#ramt')=='','weekly person: no suggested week amount (he types it)')
    check('لسه مفيش قبض' in g.inner_text('#rhist'),'first use: no past months listed')
    g.fill('#ramt','100'); g.click('#radd'); g.wait_for_timeout(300)
    check('900' in g.inner_text('#rhead').replace(',',''),'after 100 the remaining is 900 (not 1000 again)')
    g.select_option('#rweek','2'); g.fill('#ramt','100'); g.click('#radd'); g.wait_for_timeout(300)
    check('800' in g.inner_text('#rhead').replace(',',''),'second week 100 -> remaining 800')
    g.select_option('#rweek','3'); g.fill('#ramt','800'); g.click('#radd'); g.wait_for_timeout(300)
    check(g.evaluate("!document.querySelector('#plock')") and g.inner_text('#rhead .big').split()[0]=='0','last week takes everything left -> remaining 0')
    n=g.evaluate("document.querySelectorAll('#rhist .hm').length")
    check(n==1,'after the first payment only 1 month is listed (%d)'%n)
    g.evaluate("localStorage.setItem('blur','1');QUI.applyBlur()")
    check(g.evaluate("getComputedStyle(document.querySelector('#rhint')).filter")!='none','eye blurs the remaining hint box')
    go(g,'profile'); check(not g.is_visible('#psum .kv'),'eye hides the person summary rows')
    g.evaluate("localStorage.removeItem('blur');QUI.applyBlur()")
    go(g,'attendance')
    check(g.evaluate("!!document.querySelector('.tin #atin')&&!!document.querySelector('.tin .clk.rec[data-rec=in]')&&!!document.querySelector('.tin .clk.rec[data-rec=out]')"),'clock icons sit inside the time bars')
    check(g.evaluate("document.querySelectorAll('#attendance label .clk').length")==0,'no clock icon above the bar')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
