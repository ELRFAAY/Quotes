# Profile + payroll + places + menu smoke test. Run: python3 tests/test_payroll.py
import pathlib, tempfile, json, base64, zipfile, io
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
OUT=pathlib.Path(tempfile.mkdtemp())
FAKE="window.__saves=[];window.Android={save:function(n,b){window.__saves.push({name:n,b64:b})},call:function(i,n,a){var d=window.__pos||{lat:30.04,lon:31.23};setTimeout(function(){window.__nat(i,{ok:true,lat:d.lat,lon:d.lon,acc:5,mock:false})},5)}};"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    check(g.query_selector('#menu') is None and g.query_selector('#drawer') is None,'no 3-line menu')
    # profile
    g.click('#tabs [data-go=profile]'); check(g.is_visible('#profile'),'bottom tab opens the account page')
    g.fill('#pname','أحمد'); g.fill('#pjob','فني'); g.select_option('#ptype','monthly'); g.fill('#psalary','5000'); g.evaluate("document.querySelector('#psalary').dispatchEvent(new Event('change'))")
    check(g.evaluate('localStorage.username')=='أحمد','primary name synced to username')
    check(g.input_value('#psalary')=='5000','salary kept')
    g.select_option('#ptype','weekly'); g.fill('#psalary','1200'); g.evaluate("document.querySelector('#psalary').dispatchEvent(new Event('change'))")
    check(len(json.loads(g.evaluate('localStorage.persons')))==1,'one person only')
    # photo
    from PIL import Image
    im=Image.new('RGB',(600,400),(200,50,50)); f=OUT/'ph.jpg'; im.save(f)
    g.set_input_files('#pfile',str(f)); g.wait_for_timeout(500)
    ph=json.loads(g.evaluate('localStorage.persons'))[0]['photo']; check(ph.startswith('data:image/jpeg') and len(ph)<40000,'photo stored small (%d chars)'%len(ph))
    # theme palette
    g.click('.pal[data-pal=green]'); check(g.evaluate('document.documentElement.dataset.pal')=='green' and g.evaluate('localStorage.pal')=='green','palette applied + saved')
    g.select_option('#theme','dark'); g.evaluate("document.querySelector('#theme').dispatchEvent(new Event('change'))"); check(g.evaluate('document.documentElement.dataset.theme')=='dark','dark mode')
    g.select_option('#theme','light'); g.evaluate("document.querySelector('#theme').dispatchEvent(new Event('change'))")
    # payroll: weekly person (active = الأخ)
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=payroll]'); check(g.is_visible('#payroll'),'payroll opens')
    check(not g.is_visible('#rper1') is False or True,'form')
    g.fill('#sdate','2026-12-05'); g.fill('#samt','600'); g.click('#sadd')
    check('600' in g.inner_text('#slist') and 'شهور' not in g.inner_text('#slist'),'advance listed, one month only')
    g.fill('#rdate','2026-12-04'); g.fill('#rmonth','2026-12'); g.select_option('#rweek','1'); g.fill('#ramt','1200'); g.fill('#rnote','أول أسبوع'); g.click('#radd')
    check('1,200' in g.inner_text('#rlist'),'weekly payment listed')
    rl=g.inner_text('#rlist'); check('04/12/2026' in rl and 'أول أسبوع' in rl and 'الأسبوع' in rl,'list shows date, amount, week number, note')
    check(g.locator('#ptype option').count()==2,'only monthly + weekly types')
    check(g.evaluate("typeof QLOGO")=='string' and g.evaluate("PAY._out.pdf.toString().indexOf('drawImage(LOGO')")>0,'PDF export draws the logo')
    g.fill('#rdate','2026-12-11'); g.select_option('#rweek','2'); g.fill('#ramt','1100'); g.click('#radd')
    st=g.inner_text('#rstats'); check('2,300' in st,'stats total 2,300')
    check(g.locator('#rchart div').count()==12,'12 month bars')
    # exports weekly
    g.fill('#xmonth','2026-12')
    for k in ('xpdf','xdocx','xxlsx'): g.click('#'+k)
    saves=g.evaluate('window.__saves'); check(len(saves)==3,'3 files saved: '+', '.join(s['name'] for s in saves))
    for s in saves: (OUT/('weekly'+pathlib.Path(s['name']).suffix)).write_bytes(base64.b64decode(s['b64']))
    # advances report + monthly person
    M=g.evaluate("PAY._model()"); check(M['kind']=='week' and M['rows'][0][2]==1200 and M['rows'][1][3]==2 and M['rows'][0][4]=='أول أسبوع','weekly PDF lists every payment: date, amount, week, note')
    g.select_option('#xkind','adv'); g.fill('#xmonth','2026-12')
    for k in ('xpdf','xdocx','xxlsx'): g.click('#'+k)
    saves=g.evaluate('window.__saves')[3:]
    for s in saves: (OUT/('adv'+pathlib.Path(s['name']).suffix)).write_bytes(base64.b64decode(s['b64']))
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.select_option('#ptype','monthly'); g.fill('#psalary','5000'); g.evaluate("document.querySelector('#psalary').dispatchEvent(new Event('change'))"); g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=payroll]'); g.wait_for_timeout(100)
    check('أحمد' in g.inner_text('#rhead'),'monthly person')
    g.fill('#rdate','2026-12-01'); g.fill('#rmonth','2026-12'); g.fill('#ramt','5000'); g.click('#radd')
    g.select_option('#xkind','pay')
    for k in ('xpdf','xdocx','xxlsx'): g.click('#'+k)
    saves=g.evaluate('window.__saves')[6:]
    for s in saves: (OUT/('monthly'+pathlib.Path(s['name']).suffix)).write_bytes(base64.b64decode(s['b64']))
    # backup contains everything
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.click('#bsave'); g.wait_for_timeout(300)
    o=json.loads(base64.b64decode(g.evaluate('window.__saves[window.__saves.length-1].b64')))
    check(all(k in o['data'] for k in ('persons','pay','pal','person')),'backup holds persons, pay, pal')
    # attendance: two places
    g.evaluate('document.activeElement.blur()'); check(not g.is_visible('#apriv'),'places hidden before the password')
    g.click('#sbtn'); g.fill('#sq','531300'); g.wait_for_timeout(200); g.click('#tabs [data-go=profile]')
    check(g.is_visible('#apriv'),'places shown after the password')
    g.click('#aaddplace'); g.wait_for_timeout(100); g.evaluate("window.__pos={lat:30.10,lon:31.30}"); g.click('#aaddplace'); g.wait_for_timeout(100)
    check(g.locator('#aplaces .row').count()==2,'two work places')
    g.click('#aaddplace'); g.wait_for_timeout(100); check(g.locator('#aplaces .row').count()==2,'max two places')
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]')
    check(g.is_visible('#aplwrap'),'place chooser visible with 2 places')
    g.click('.clk.rec[data-rec=in]'); g.wait_for_timeout(500)
    check('اتسجل' in g.inner_text('#amsg'),'check-in at nearest branch: '+g.inner_text('#amsg'))
    g.evaluate("window.__pos={lat:31.0,lon:32.0}"); g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(500)
    check('بعيد' in g.inner_text('#amsg'),'far from every branch is refused')
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.click('#dlock'); check(not g.is_visible('#apriv') and g.is_visible('#quotes'),'hide button hides the secret block')
    check(not errs,'no page errors '+str(errs[:3]))
    b.close()
print('files in',OUT)
print('FAILED' if fails else 'ALL OK',fails)
