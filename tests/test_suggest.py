# Suggestions while typing a quote item (catalogue + inventory models/details, never quantities).
import pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'www'/'index.html').as_uri()
FAKE="window.Android={save:function(n,b){},call:function(i,n,a){setTimeout(function(){window.__nat(i,{ok:true,lat:30.04,lon:31.23,acc:5,mock:false})},5)}};"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.fill('#items .d','ك'); g.wait_for_timeout(150); check(g.locator('.sug').count()==0,'nothing for 1 letter')
    g.fill('#items .d','كوع'); g.wait_for_timeout(300)
    n=g.locator('.sug button').count(); check(1<=n<=6 and 'كوع' in g.inner_text('.sug'),'catalogue suggestions for كوع (%d)'%n)
    g.fill('#items .d','مسلوب 5/8'); g.wait_for_timeout(300); check('مسلوب 5/8*3/8' in g.inner_text('.sug'),'size search: مسلوب 5/8')
    g.fill('#items .d','كفر تكييف شارب'); g.wait_for_timeout(300); check('شارب' in g.inner_text('.sug'),'brand search')
    g.click('.sug button >> nth=0'); g.wait_for_timeout(100)
    check(g.input_value('#items .d').startswith('كفر تكييف شارب') and g.locator('.sug').count()==0,'tap fills the description and closes the list')
    # inventory item with a model + details (weight): shown with its details, no quantity
    g.evaluate("""new Promise(function(r){var q=indexedDB.open('questra',1);q.onupgradeneeded=function(){q.result.createObjectStore('inv',{keyPath:'id',autoIncrement:true})};
      q.onsuccess=function(){var t=q.result.transaction('inv','readwrite');t.objectStore('inv').put({name:'فريون R22',branch:'فرع البتراء',qty:77,origin:'',photo:'',models:[{name:'اسطوانة 13.6',details:'الوزن 13.6 كجم',qty:''}],tag:'فريون',at:1});t.oncomplete=r}})""")
    g.evaluate("localStorage.setItem('invseed','1')"); g.reload()
    g.fill('#items .d','ار 22'); g.wait_for_timeout(500)
    tx=g.inner_text('.sug') if g.locator('.sug').count() else ''
    check('فريون R22' in tx and '13.6 كجم' in tx,'inventory model + weight appears for "ار 22": '+tx.replace('\n',' | ')[:120])
    check('77' not in tx,'quantity never shown')
    g.fill('#items .d','xyzxyz'); g.wait_for_timeout(300); check(g.locator('.sug').count()==0,'no match = no list')
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
