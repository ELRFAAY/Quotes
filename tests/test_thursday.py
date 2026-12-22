import pathlib,json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
FAKE="window.__calls=[];window.Android={save:function(){},night:function(){return false},call:function(id,n,a){window.__calls.push([n,a]);setTimeout(function(){window.__nat(id,JSON.stringify({ok:true}))},10)}}"
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()')
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'a',name:'علي',payType:'weekly',salary:1000},{id:'b',name:'سعد',payType:'monthly',salary:5000}]))")
    g.reload(); g.wait_for_timeout(1200)
    al=[json.loads(c[1]) for c in g.evaluate('window.__calls') if c[0]=='alarms']
    last=al[-1]; th=[x for x in last if x['id']==3]
    print(th); assert th and 'علي' in th[0]['text'] and 'سعد' not in th[0]['text'] and 5 not in th[0]['off'], 'thursday reminder'
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'b',name:'سعد',payType:'monthly',salary:5000}]))"); g.reload(); g.wait_for_timeout(1200)
    al=[json.loads(c[1]) for c in g.evaluate('window.__calls') if c[0]=='alarms']; assert not [x for x in al[-1] if x['id']==3],'none for monthly only'
    assert not errs,errs; print('ALL OK'); b.close()
