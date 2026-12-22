# v3.9.4: bonus / deduction on a payment (hidden behind an arrow, with the notes), no months before first use
import pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':800}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script("window.Android={save:function(){},night:function(){return false},call:function(id,n,a){setTimeout(function(){window.__nat(id,{ok:true})},5)}}")
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(300)
    g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=profile]'); g.fill('#psalary','1000'); g.dispatch_event('#psalary','change')
    g.evaluate('document.activeElement.blur()'); g.click('#nav [data-w=payroll]'); g.wait_for_timeout(200)
    now=g.evaluate("(function(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)})()")
    opts=g.eval_on_selector_all('#rmonth option','e=>e.map(x=>x.value)')
    check(opts[0]==now,'month list starts at the current month, nothing older: %s'%opts[:2])
    xo=g.eval_on_selector_all('#xmonth option','e=>e.map(x=>x.value)')
    check(all(v=='' or v>=now for v in xo),'export month list has no old months')
    check(not g.is_visible('#rnote') and not g.is_visible('#rbonus'),'notes / bonus / cut hidden until the arrow')
    g.click('#rmore'); check(g.is_visible('#rnote') and g.is_visible('#rbonus') and g.is_visible('#rcut'),'arrow opens bonus, cut and notes')
    g.fill('#ramt','600'); g.fill('#rbonus','100'); g.fill('#rcut','50'); g.fill('#rnote','هدية العيد'); g.click('#radd'); g.wait_for_timeout(300)
    big=g.inner_text('#rhead .big').split()[0].replace(',','')
    check(big=='350','remaining = 1000 - 50 cut - 600 = 350 (bonus is on top): '+big)
    t=g.inner_text('#rhead').replace(',','')
    check('+100' in t and '-50' in t,'bonus +100 and cut -50 shown in the head')
    check(not g.is_visible('#rnote'),'box closed again after saving')
    g.click('#hbtn'); l=g.inner_text('#rlist').replace(',','')
    check('700' in l and 'زيادة 100' in l and 'خصم 50' in l and 'هدية العيد' in l,'list shows received 700 (600+100) with the notes')
    check(g.evaluate("document.querySelectorAll('#rhist .hm').length")==1,'only 1 month in the comparison')
    check(not errs,'no page errors %s'%errs); b.close()
print('FAILED' if fails else 'ALL OK',fails)
