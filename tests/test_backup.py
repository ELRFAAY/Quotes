# Username + backup/restore smoke test. Run: python3 tests/test_backup.py
import pathlib, tempfile, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
OUT=pathlib.Path(tempfile.mkdtemp())
FAKE="window.Android={save:function(n,b){window.__saved={name:n,b64:b}},call:function(i,n,a){setTimeout(function(){window.__nat(i,{ok:true,lat:30.04,lon:31.23,acc:5,mock:false})},5)}};"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append('dialog:'+d.message) if 'هتستبدل' not in d.message else None,d.accept()))
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.click('#menu'); g.click('#dm'); check(g.is_visible('#account'),'account section opens')
    g.fill('#uname','أحمد'); g.click('#usave'); check('اتحفظ' in g.inner_text('#umsg'),'username saved')
    g.click('#menu'); check('أحمد' in g.inner_text('#duser'),'username shown in menu'); g.click('#dback')
    g.evaluate("""(function(){var a=JSON.parse(localStorage.att);a.logs['2026-12-01']={in:'09:00',out:'17:00'};a.home={lat:30.04,lon:31.23};localStorage.att=JSON.stringify(a);localStorage.units='["متر","لفه"]'})()""")
    check(json.loads(g.evaluate('localStorage.att'))['name']=='أحمد','username became employee name')
    g.click('#bsave'); g.wait_for_timeout(200)
    import base64; raw=base64.b64decode(g.evaluate('window.__saved.b64')); name=g.evaluate('window.__saved.name'); print(name)
    f=OUT/'backup.json'; f.write_bytes(raw); o=json.loads(raw)
    check(o['app']=='questra' and 'att' in o['data'] and 'units' in o['data'] and 'username' in o['data'],'backup file has all data')
    g.close()
    g2=b.new_page(); g2.on('pageerror',lambda e:errs.append(str(e))); g2.on('dialog',lambda d:d.accept()); g2.add_init_script(FAKE); g2.goto(URL); g2.evaluate('localStorage.clear()'); g2.reload()
    g2.click('#menu'); g2.click('#dm'); g2.set_input_files('#bfile',str(f)); g2.wait_for_function('localStorage.getItem("att")',timeout=10000); g2.wait_for_timeout(800)
    check(g2.is_visible('#account'),'back on account after restore')
    a=json.loads(g2.evaluate('localStorage.att')); check(a['logs']['2026-12-01']['in']=='09:00' and a['home']['lat']==30.04 and a['name']=='أحمد','attendance data restored')
    check(g2.evaluate('localStorage.username')=='أحمد' and 'متر' in g2.evaluate('localStorage.units'),'username + units restored')
    g2.click('#menu'); check('أحمد' in g2.inner_text('#duser'),'username shown after restore')
    bad=OUT/'bad.json'; bad.write_text('{"x":1}'); g2.click('#dback'); g2.set_input_files('#bfile',str(bad)); g2.wait_for_timeout(300)
    check('مش نسخة' in g2.inner_text('#bmsg'),'wrong file rejected')
    check(g2.evaluate('window.__back()')==True and g2.is_visible('#quotes'),'back from account goes to quotes')
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
