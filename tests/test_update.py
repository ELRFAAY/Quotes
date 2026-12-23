import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
FAKE="""window.__u=[];window.Android={save:function(){},night:function(){return false},call:function(id,n,a){
 var r={ok:true};if(n==='update'){window.__u.push(a);if(a==='check')r={ok:true,code:99,name:'9.9',cur:1,curName:'1.0'}}
 setTimeout(function(){window.__nat(id,r)},10)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':800}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(5000)
    assert g.is_visible('#updbar'), 'update bar shows when a newer build exists'
    g.click('#updnow'); g.wait_for_timeout(600)
    assert g.evaluate('__u')==['check','install'], g.evaluate('__u')
    assert 'افتح شاشة التثبيت' in g.inner_text('#updmsg')
    # no 12-hour throttle any more: a check that happened a minute ago does not stop the next open from checking
    g.evaluate("localStorage.setItem('updchk',String(Date.now()))"); g.evaluate('window.__u=[]'); g.reload(); g.wait_for_timeout(5000)
    assert g.is_visible('#updbar'), 'bar shows even right after a previous check'
    g.click('#updlater'); assert not g.is_visible('#updbar')
    # the update page shows current + latest + time
    g.click('#nav [data-w=profile]'); g.click('#updentry'); g.wait_for_timeout(600)
    t=g.inner_text('#updinfo'); assert '1.0' in t and '9.9' in t and 'آخر تحقق' in t, t
    assert 'github' not in g.inner_text('body').lower() and 'ELRFAAY' not in g.inner_text('body'), 'no repo name or link on screen'
    assert not errs,errs; print('ALL OK'); b.close()
