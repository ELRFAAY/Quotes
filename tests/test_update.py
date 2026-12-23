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
    assert not errs,errs; print('ALL OK'); b.close()
