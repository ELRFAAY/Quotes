# pay day choice, week dots, one-tap weekly payment (new bottom-tab layout)
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
FAKE="window.Android={save:function(){},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,JSON.stringify({ok:true}))},10)}}"
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':800}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()')
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'a',name:'علي',payType:'weekly',salary:4000,payDay:4}]));localStorage.setItem('person','a')"); g.reload()
    g.click('#nav [data-w=payroll]'); g.wait_for_timeout(500)
    n=g.locator('#wdots button').count(); assert n in (4,5), n
    assert g.is_visible('#rquick'), 'quick button for weekly'
    g.click('#rquick'); g.wait_for_timeout(300)
    assert g.input_value('#ramt') not in ('','0'), 'suggested amount'
    g.click('#radd'); g.wait_for_timeout(500)
    assert g.locator('#wdots button.got').count()==1, 'one green dot after the payment'
    # monthly person: no dots, no quick button
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'a',name:'علي',payType:'monthly',salary:4000}]))"); g.reload()
    g.click('#nav [data-w=payroll]'); g.wait_for_timeout(500)
    assert g.locator('#wdots button').count()==0 and not g.is_visible('#rquick'), 'monthly: no dots'
    g.click('#nav [data-w=profile]'); g.evaluate("PROFILE.open('me')"); g.wait_for_timeout(300); assert not g.is_visible('#pdaybox'), 'pay day hidden for monthly'
    g.select_option('#ptype','weekly'); g.wait_for_timeout(300); assert g.is_visible('#pdaybox'), 'pay day shown for weekly'
    assert not errs,errs; print('ALL OK'); b.close()
