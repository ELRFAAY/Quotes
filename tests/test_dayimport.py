# Import a daybook Excel from حسابي into a branch of the daybook (يومية). Sample = tests/fixtures/daily_sample.xlsx (test data only).
import pathlib,sys
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; URL=(T.parent/'www'/'index.html').as_uri(); X=T/'fixtures'/'daily_sample.xlsx'
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(400)
    g.click('#nav [data-w=profile]'); g.click('[data-pg=dimp]'); check(g.is_visible('#sub-dimp'),'import page opens from حسابي')
    brs=g.evaluate("[].map.call(document.querySelectorAll('#dimpbr option'),function(o){return o.value})"); check(len(brs)>=2,'branches listed: '+str(brs))
    br=brs[1]; g.select_option('#dimpbr',br)
    g.set_input_files('#dimpfile',str(X)); g.wait_for_function("document.getElementById('dimpmsg').textContent.includes('اتضاف')",timeout=15000)
    print(g.inner_text('#dimpmsg'))
    res=g.evaluate("(function(br){var D=QDAY._data();QDAY._reload();var bk=QDAY._data().books[br];var days=QDAY._calc(bk);return{open:bk.open,n:bk.rows.length,days:days.map(function(d){return[d.d,d.prev,d.rev,d.exp,d.carried]}),other:Object.keys(QDAY._data().books).filter(function(k){return k!==br}).map(function(k){return QDAY._data().books[k].rows.length})}})(%r)"%br)
    check(res['open']==237000,'opening 2370.00 set: %s'%res['open'])
    check(res['days']==[['2026-12-27',237000,0,7000,230000],['2026-12-28',230000,100000,2000,328000]],'days & running balance exact: %s'%res['days'])
    check(res['n']==4,'4 movements (2 expenses on 27th; 1 revenue + 1 expense on 28th): %s'%res['n'])
    check(all(x==0 for x in res['other']),'other branches untouched')
    row=g.evaluate("(function(br){return QDAY._data().books[br].rows.filter(function(r){return r.ra})[0]})(%r)"%br)
    check(row['cl']=='نقدي' and str(row['inv'])=='53181' and row['rd']=='فريون' and row['pl']=='عرض سعر سيس' and row['py']=='نقدي','revenue row fields kept: %s'%row)
    g.set_input_files('#dimpfile',str(X)); g.wait_for_function("document.getElementById('dimpmsg').textContent.includes('اتبدل')",timeout=15000)
    n2=g.evaluate("(function(br){return QDAY._data().books[br].rows.length})(%r)"%br); check(n2==4,'re-import replaces, no duplicates (%s rows)'%n2)
    g.click('#nav [data-w=daybook]'); g.wait_for_timeout(300); g.evaluate("(function(){var m=document.getElementById('dbmon');m.value='2026-12';m.dispatchEvent(new Event('change'))})()") if g.query_selector('#dbmon') else None
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
