import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.evaluate("localStorage.clear()")
    g.evaluate("localStorage.setItem('qhist',JSON.stringify([{k:'1',c:'شركة النور',dt:'1',t:100,co:'ic',i:[['a','1','2','']],at:Date.now()},{k:'2',c:'مصنع الأمل',dt:'1',t:50,co:'un',i:[],at:Date.now()}]))")
    g.reload(); g.click('#hd summary'); n=lambda:g.locator('#hlist .hist').count()
    assert n()==2; g.fill('#hq','النور'); assert n()==1; g.fill('#hq',''); g.fill('#hm','2020-01'); assert n()==0
    assert not errs,errs; print('ALL OK'); b.close()
