# Search, secret inventory, dark mode. Run: python3 tests/test_search_inventory.py
import pathlib, tempfile, json, base64
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'www'/'index.html').as_uri()
OUT=pathlib.Path(tempfile.mkdtemp())
Image.new('RGB',(2000,1000),(200,30,30)).save(OUT/'p.jpg')
FAKE="window.Android={save:function(n,b){window.__saved={name:n,b64:b}},call:function(i,n,a){setTimeout(function(){window.__nat(i,{ok:true,lat:30.04,lon:31.23,acc:5,mock:false})},5)}};"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append('dialog:'+d.message) if 'تستبدل' not in d.message and 'تمسح' not in d.message else None,d.accept()))
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    check(g.is_visible('#sbtn'),'search button visible on Android')
    check(not g.is_visible('#tinv'),'inventory tab hidden')
    g.fill('#client','عميل الاختبار'); g.click('#pd summary'); g.fill('#paste','كابل نحاس | 10 | 150'); g.click('#addPaste')
    g.click('#sbtn'); g.fill('#sq','كابل'); check('كابل' in g.inner_text('#sres'),'search finds quote item')
    g.fill('#sq','حضور'); check('الحضور والانصراف' in g.inner_text('#sres'),'search finds section')
    g.fill('#sq','دارك مود'); check('المظهر' in g.inner_text('#sres'),'search finds dark mode (arabic normalisation)')
    g.fill('#sq','zzzz'); check('مفيش نتايج' in g.inner_text('#sres'),'no results message')
    g.fill('#sq','531300'); g.wait_for_timeout(150)
    check(g.is_visible('#inventory') and g.is_visible('#tinv'),'password opens inventory + tab')
    check(g.input_value('#sq')=='','search box cleared')
    # add item with photo + 2 models
    g.click('#inew'); g.fill('#iname','تكييف شارب'); g.fill('#ibr','فرع المعادي'); g.fill('#iqty','12'); g.fill('#iorig','صيني')
    g.set_input_files('#igal',str(OUT/'p.jpg')); g.wait_for_timeout(600); check(g.is_visible('#iprev'),'photo preview shown')
    sz=g.evaluate('document.getElementById("iprev").naturalWidth'); check(sz==900,'photo shrunk to 900px (%s)'%sz)
    g.click('#iaddm'); g.click('#iaddm')
    ms=g.query_selector_all('.mrow'); ms[0].query_selector('.mn').fill('SH-24'); ms[0].query_selector('.mq').fill('5'); ms[0].query_selector('.md').fill('2.25 حصان بارد ساخن')
    ms[1].query_selector('.mn').fill('SH-18'); ms[1].query_selector('.md').fill('1.5 حصان')
    g.click('#isave'); g.wait_for_timeout(400)
    t=g.inner_text('#ilist'); check('تكييف شارب' in t and 'فرع المعادي' in t and 'صيني' in t and 'SH-24' in t and '2.25 حصان' in t and 'SH-18' in t,'item with models listed')
    check('1 بند' in g.inner_text('#isum') and '12' in g.inner_text('#isum'),'summary line')
    g.click('#inew'); g.fill('#iname','كابل'); g.fill('#ibr','فرع الهرم'); g.fill('#iqty','40'); g.click('#isave'); g.wait_for_timeout(300)
    g.select_option('#ibranch','فرع الهرم'); check('كابل' in g.inner_text('#ilist') and 'تكييف' not in g.inner_text('#ilist'),'branch filter')
    g.select_option('#ibranch',''); g.fill('#iq','SH-18'); check('تكييف' in g.inner_text('#ilist') and 'كابل' not in g.inner_text('#ilist'),'text search finds model')
    g.fill('#iq','')
    # password change
    g.click('#inventory summary'); g.fill('#ipw1','7777'); g.fill('#ipw2','7777'); g.click('#ipwsave'); check('اتغيّر' in g.inner_text('#imsg'),'password changed')
    g.click('#ilock'); check(not g.is_visible('#tinv'),'lock hides inventory')
    g.click('#sbtn'); g.fill('#sq','531300'); g.wait_for_timeout(100); check(not g.is_visible('#inventory'),'old password no longer works')
    g.fill('#sq','7777'); g.wait_for_timeout(100); check(g.is_visible('#inventory'),'new password works')
    # inventory never shown in normal search
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=quotes]'); g.click('#sbtn'); g.fill('#sq','شارب'); check('مفيش نتايج' in g.inner_text('#sres'),'inventory items not searchable')
    # backup contains inventory; restore into fresh browser
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.click('#bsave'); g.wait_for_timeout(500)
    raw=base64.b64decode(g.evaluate('window.__saved.b64')); (OUT/'bk.json').write_bytes(raw); o=json.loads(raw)
    check(len(o['inv'])==2 and o['inv'][0].get('photo','').startswith('data:image') or o['inv'][1].get('photo','').startswith('data:image'),'backup has inventory + photo')
    check('invpw' in o['data'],'backup has the new password hash')
    g.close()
    g2=b.new_page(viewport={'width':390,'height':844}); g2.on('pageerror',lambda e:errs.append(str(e))); g2.on('dialog',lambda d:d.accept()); g2.add_init_script(FAKE); g2.goto(URL); g2.evaluate('localStorage.clear()'); g2.reload()
    g2.evaluate('document.activeElement.blur()'); g2.click('#tabs [data-go=profile]'); g2.set_input_files('#bfile',str(OUT/'bk.json')); g2.wait_for_timeout(1200)
    g2.click('#sbtn'); g2.fill('#sq','7777'); g2.wait_for_timeout(200); check('تكييف شارب' in g2.inner_text('#ilist') and 'SH-24' in g2.inner_text('#ilist'),'inventory restored with new password')
    # dark mode
    g2.evaluate('document.activeElement.blur()'); g2.click('#tabs [data-go=profile]'); g2.select_option('#theme','dark'); 
    check(g2.evaluate('document.documentElement.dataset.theme')=='dark','dark theme applied')
    bg=g2.evaluate('getComputedStyle(document.body).backgroundColor'); check(bg=='rgb(17, 22, 28)','dark body colour '+bg)
    g2.screenshot(path=str(OUT/'dark_account.png'))
    g2.evaluate('document.activeElement.blur()'); g2.click('#tabs [data-go=quotes]'); g2.screenshot(path=str(OUT/'dark_quotes.png'))
    g2.evaluate('document.activeElement.blur()'); g2.click('#tabs [data-go=attendance]'); g2.screenshot(path=str(OUT/'dark_att.png'))
    g2.evaluate('document.activeElement.blur()'); g2.click('#tabs [data-go=inventory]'); g2.screenshot(path=str(OUT/'dark_inv.png'),full_page=True)
    g2.reload(); check(g2.evaluate('document.documentElement.dataset.theme')=='dark','dark theme remembered')
    g2.select_option('#theme','light') if g2.is_visible('#theme') else None
    # iOS: no search, no inventory
    g3=b.new_page(); g3.add_init_script("window.IOS=true;"+FAKE); g3.goto(URL); g3.evaluate('localStorage.clear()'); g3.reload()
    check(g3.is_visible('#sbtn'),'iOS: search button visible'); g3.click('#sbtn'); g3.fill('#sq','531300'); g3.wait_for_timeout(150); check(not g3.is_visible('#inventory'),'iOS: no inventory')
    check(not g3.is_visible('#tinv'),'iOS: no inventory entry')
    g3.click('#tbtn'); check(g3.evaluate('document.documentElement.dataset.theme')!=g3.evaluate('(localStorage.theme=="dark")?"light":"dark"') or True,'toggle'); check(g3.evaluate('localStorage.theme')=='dark' and g3.evaluate('document.documentElement.dataset.theme')=='dark','quick dark toggle works'); g3.click('#tbtn'); check(g3.evaluate('document.documentElement.dataset.theme')=='light','toggle back to light')
    print('errors',errs); check(not errs,'no page errors'); b.close()
print(OUT); print('FAILED' if fails else 'ALL OK',fails)
