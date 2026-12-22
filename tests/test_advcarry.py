import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
FAKE="window.Android={save:function(){},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,JSON.stringify({ok:true}))},10)}}"
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); g.add_init_script(FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.evaluate("""localStorage.setItem('persons',JSON.stringify([{id:'a',name:'علي',payType:'monthly',salary:1000}]));localStorage.setItem('person','a');
      localStorage.setItem('pay',JSON.stringify({payments:[],advances:[{id:'x',pid:'a',date:'2026-12-05',amt:1500,months:1,reason:''}]}))""")
    g.reload(); g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=payroll]'); g.wait_for_timeout(500)
    plan=g.evaluate("PAY._dedPlan()"); print(plan)
    ok=plan.get('2026-12')==1000 and plan.get('2027-01')==500
    print('hint:',g.inner_text('#rhint')[:200]); print(errs)
    assert ok and not errs; print('ALL OK'); b.close()
