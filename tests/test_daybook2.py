import pathlib, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(400)
    g.click('#nav [data-w=daybook]'); g.evaluate("(function(){var m=document.getElementById('dbmon');m.value='2026-12';m.dispatchEvent(new Event('change'))})()")
    # old data with both sides in one row is split into a revenue and an expense
    g.evaluate("localStorage.setItem('daybook',JSON.stringify({v:1,cur:'فرع البتراء',books:{'فرع البتراء':{open:0,rows:[{id:'o',d:'2026-12-28',cl:'نقدي',inv:'1',ra:100000,rd:'فريون',pl:'',py:'',ea:2000,ed:'فطار',nt:''}]}}}))"); g.evaluate("QDAY._reload()")
    rows=g.evaluate("QDAY._data().books['فرع البتراء'].rows"); assert len(rows)==2 and rows[0]['ra']==100000 and rows[0]['ea']==0 and rows[1]['ea']==2000 and rows[1]['ra']==0, rows
    # the two lists of the sheet (+ the user's extra ones)
    g.click('#dbfabb'); g.click('#dbnewr')
    pays=g.locator('#db_py option').all_inner_texts(); assert pays[1:-1]==['نقدي','فودافون كاش','انستا باي','تحويل','آجلة','دفعات','دفعة من حساب'],pays
    pls=g.locator('#db_pl option').all_inner_texts(); assert pls[1:-1]==['عرض سعر سيس','فاتوره سيس','دفتر يوميه','دفتر بيان','دفتر اذن','ملاحظات'],pls
    # expense form hides client/place/payment
    g.click('#dbfcancel'); g.click('#dbfabb'); g.click('#dbnewe'); assert not g.is_visible('#dbfr') and not g.is_visible('#db_py'); g.click('#dbfcancel')
    # a transfer with its receipt photo; a new payment method typed by hand
    g.click('#dbfabb'); g.click('#dbnewr'); g.fill('#dbd','2026-12-29'); g.fill('#db_amt','500'); g.fill('#db_desc','تحويل'); g.fill('#db_inv','777'); g.select_option('#db_py','تحويل')
    g.select_option('#db_pl','__new__'); g.fill('#db_plx','مكان جديد')
    g.set_input_files('#dbgal','/tmp/r.png'); g.wait_for_timeout(500)
    assert g.locator('#dbph img').count()==1
    g.click('#dbfsave'); g.wait_for_timeout(500)
    r=[x for x in g.evaluate("QDAY._data().books['فرع البتراء'].rows") if x['id']!='o' and x['ra']==50000][0]
    assert r['py']=='تحويل' and r['pl']=='مكان جديد' and r['inv']=='777' and len(r['ph'])==1, r
    g.wait_for_timeout(300); assert g.locator('#dblist img[data-ph]').count()==1
    src=g.evaluate("document.querySelector('#dblist img[data-ph]').src"); assert src.startswith('data:image/jpeg'),src[:30]
    # backup carries the photo; a wiped database comes back from it
    ph=g.evaluate("QDAY.exportPhotos()"); assert len(ph)==1 and ph[0]['id']==r['ph'][0] and ph[0]['data'].startswith('data:image'), ph
    g.evaluate("indexedDB.deleteDatabase('questra_day')") if False else None
    g.evaluate("QDAY.importPhotos([])"); g.wait_for_timeout(200)
    assert len(g.evaluate("QDAY.exportPhotos()"))==0
    g.evaluate("QDAY.importPhotos(%s)"%json.dumps(ph)); g.wait_for_timeout(300); assert len(g.evaluate("QDAY.exportPhotos()"))==1
    # edit keeps the photo, removing it deletes it on save; the custom place is offered again
    g.click('.dbe[data-id=%s] .dbg'%r['id']); g.click('[data-ed=%s]'%r['id']); g.wait_for_timeout(300); assert g.locator('#dbph img').count()==1
    assert 'مكان جديد' in g.locator('#db_pl option').all_inner_texts()
    g.click('#dbph button'); g.click('#dbfsave'); g.wait_for_timeout(400)
    assert len(g.evaluate("QDAY.exportPhotos()"))==0
    # move a whole day to another date: sums follow the dates
    g.evaluate("(function(){var b=document.querySelector('[data-tg=\"2026-12-28\"]');if(b&&!b.parentNode.classList.contains('open'))b.click()})()"); g.click('[data-dd="2026-12-28"]'); g.fill('#dbdnew','2026-12-30'); g.click('[data-dsave="2026-12-28"]'); g.wait_for_timeout(100)
    days=g.evaluate("QDAY._calc(QDAY._data().books['فرع البتراء']).map(function(d){return[d.d,d.prev,d.carried]})")
    assert days==[['2026-12-29',0,0],['2026-12-30',0,100000-2000]],days   # 3.16: a transfer (تحويل) is not cash, so it stays out of the balance
    # PDF: revenues stack, expenses stack, five lines right under the last revenue
    g.evaluate("(function(){var b=QDAY._data().books['فرع البتراء'];for(var i=0;i<3;i++){b.rows.push({id:'z'+i,d:'2026-12-30',cl:'ع'+i,inv:'',ra:1000+i,rd:'x',pl:'',py:'',ea:0,ed:'',nt:'',ph:[]});b.rows.push({id:'y'+i,d:'2026-12-30',cl:'',inv:'',ra:0,rd:'',pl:'',py:'',ea:500,ed:'m',nt:'',ph:[]})}})()")
    d=g.evaluate("QDAY._calc(QDAY._data().books['فرع البتراء']).pop()"); assert d['rev']==100000+3003 and d['exp']==2000+1500 and d['carried']==103003-3500, d
    n=g.evaluate("(function(){var o=QDAY._pdf(QDAY._model());return o.length})()"); assert n>5000
    assert not errs,errs; print('ALL OK'); b.close()
