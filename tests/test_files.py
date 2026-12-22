import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
FAKE="""window.__st={};window.__v=[];window.Android={save:function(){},keep:function(n,b){__st[n]=b;return true},docB64:function(n){return __st[n]||''},dropDoc:function(n){delete __st[n]},view:function(n,m){__v.push([n,m])},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,JSON.stringify({ok:true}))},10)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'a',name:'علي',payType:'weekly',salary:1000}]))"); g.reload()
    g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=payroll]'); g.wait_for_timeout(400); g.click('#xpdf'); g.wait_for_timeout(1500)
    g.click('#nav [data-w=profile]'); g.wait_for_timeout(300)
    assert g.locator('#flist .hist').count()==1, g.inner_text('#flist')
    assert len(g.evaluate('Object.keys(__st)'))==1
    g.click('#flist .hist button >> nth=0'); assert g.evaluate('__v.length')==1 and g.evaluate('__v[0][1]')=='application/pdf'
    g.fill('#fq','zzz'); assert g.locator('#flist .hist').count()==0; g.fill('#fq','')
    g.click('#flist .hist .x:last-child'); assert g.locator('#flist .hist').count()==0 and not g.evaluate('Object.keys(__st)').__len__()
    assert not errs,errs; print('ALL OK'); b.close()
