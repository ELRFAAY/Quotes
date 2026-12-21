# v3.1: split salary, eye blur, clock buttons, theme from the shell, drawer animation, backup keys. Run: python3 tests/test_v31.py
import pathlib, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def UNL(g):
    g.click('#menu'); g.click('#dpay'); g.wait_for_timeout(300)

def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
FAKE="window.__saves=[];window.__dark=true;window.Android={save:function(n,b){window.__saves.push({name:n,b64:b})},night:function(){return window.__dark},call:function(i,n,a){setTimeout(function(){window.__nat(i,{ok:true,lat:30.04,lon:31.23,acc:10})},10)}};"
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    # theme "auto" follows the phone (shell says dark)
    check(g.evaluate('document.documentElement.dataset.theme')=='dark','auto theme = dark when the phone is dark')
    # no "كويسترا" word in the visible app
    g.click('#menu'); g.wait_for_timeout(300)
    check('كويسترا' not in g.inner_text('body') and 'عالم التبريد' in g.inner_text('#drawer'),'menu shows عالم التبريد, not كويسترا')
    check(g.is_visible('#dgear') and g.evaluate("!!document.querySelector('#drawer .pane').firstElementChild.querySelector('#dgear')"),'gear at the top of the menu')
    check(g.evaluate("document.querySelectorAll('#drawer svg.ic').length")>=5,'menu icons')
    g.click('#dgear'); check(g.is_visible('#profile'),'gear opens the settings')
    check(not g.is_visible('#pchips') if g.query_selector('#pchips') else True,'no people chips')
    # weekly salary (the old "split" type now migrates to weekly)
    g.evaluate("localStorage.setItem('persons',JSON.stringify([{id:'me',name:'x',payType:'split',salary:'1000'}]))"); g.reload(); g.click('#menu'); g.click('#dgear')
    check(g.input_value('#ptype')=='weekly','old split type migrated to weekly')
    g.select_option('#ptype','weekly'); g.fill('#psalary','1000'); g.evaluate("document.querySelector('#psalary').dispatchEvent(new Event('change'))")
    UNL(g); g.wait_for_timeout(200)
    t=g.inner_text('#rhead'); check('1,000' in t and 'أسبوعي' in t,'weekly header: '+t.replace('\n',' | ')[:200])
    check(g.input_value('#ramt')=='1000','suggested weekly amount %s'%g.input_value('#ramt'))
    g.fill('#rdate','2026-12-05'); g.select_option('#rmonth','2026-12'); g.select_option('#rweek','1'); g.fill('#ramt','1500'); g.click('#radd')
    check('1,500' in g.inner_text('#rlist'),'1500 listed')
    # eye blur
    g.click('#rhead .eye'); check(g.evaluate('document.documentElement.dataset.blur')=='1' and g.evaluate('localStorage.blur')=='1','eye hides amounts')
    check('blur' in g.evaluate("getComputedStyle(document.querySelector('#rhead .kv b')).filter"),'amount is blurred')
    g.click('#rhead .eye'); check(g.evaluate('document.documentElement.dataset.blur')is None,'eye shows again')
    g.click('#rhead .eye')
    # backup holds blur
    g.click('#menu'); g.click('#dm'); g.click('#bsave'); g.wait_for_timeout(200)
    import base64
    s=g.evaluate('window.__saves')[-1]; o=json.loads(base64.b64decode(s['b64']).decode()); check('blur' in o['data'],'backup keeps the eye setting'); check(s['name'].startswith('عالم التبريد'),'backup name: '+s['name'])
    # clock buttons
    g.click('#menu'); g.click('#da'); g.fill('#atin','03:03'); g.click('.clk[data-for=atin]')
    v=g.input_value('#atin'); check(v!='03:03' and len(v)==5,'clock button fills now (%s)'%v)
    g.click('.clk[data-for=atout]'); check(len(g.input_value('#atout'))==5,'out clock button')
    # max 2 places
    g.click('summary:has-text("الإعدادات")'); g.click('#aaddplace'); g.wait_for_timeout(100); g.click('#aaddplace'); g.wait_for_timeout(100); g.click('#aaddplace'); g.wait_for_timeout(100)
    n=g.evaluate("JSON.parse(localStorage.att).places.length"); check(n==2,'max 2 places (%s)'%n)
    # drawer fades out (not instant)
    g.click('#menu'); g.wait_for_timeout(300); g.mouse.click(12,400); g.wait_for_timeout(60)
    check(g.is_visible('#drawer'),'drawer still fading 60ms after the tap'); g.wait_for_timeout(300); check(not g.is_visible('#drawer'),'drawer gone after fade')
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
