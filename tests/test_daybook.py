import pathlib, random, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(400)
    g.click('#nav [data-w=daybook]'); g.wait_for_timeout(200)
    assert g.is_visible('#daybook') and not g.is_visible('#quotes')
    assert g.locator('#dbbr option').all_inner_texts()==['فرع البتراء','فرع نجوم الصفا']
    g.evaluate("(function(){var m=document.getElementById('dbmon');m.value='2026-12';m.dispatchEvent(new Event('change'))})()"); g.evaluate("document.querySelector('.dbopd').open=true"); g.fill('#dbopen','2370'); g.dispatch_event('#dbopen','change')
    def add(kind,d,amt,desc,**k):
        g.click('#dbfabb'); g.click('#dbnew'+kind); g.fill('#dbd',d); g.fill('#db_amt',amt); g.fill('#db_desc',desc)
        for f,v in k.items():
            if f in('pl','py'): g.select_option('#db_'+f,v)
            else: g.fill('#db_'+f,v)
        g.click('#dbfsave'); g.wait_for_timeout(120)
    # the user's sheet, row for row
    add('e','2026-12-27','20','فطار'); add('e','2026-12-27','50','م عمرو')
    add('r','2026-12-28','1000','فريون',cl='نقدي',inv='53181',pl='عرض سعر سيس',py='نقدي'); add('e','2026-12-28','20','فطار')
    days=g.evaluate("QDAY._calc(QDAY._data().books['فرع البتراء'])")
    got=[(d['d'],d['prev'],d['rev'],d['exp'],d['net'],d['carried']) for d in days]
    assert got==[('2026-12-27',237000,0,7000,-7000,230000),('2026-12-28',230000,100000,2000,98000,328000)], got
    txt=g.inner_text('#dbsum'); assert '3,280' in txt, txt
    # the other branch keeps its own empty book
    g.click('#dbtabs [data-br=\"فرع نجوم الصفا\"]'); g.wait_for_timeout(100)
    assert 'مفيش حركات' in g.inner_text('#dblist'); g.click('#dbtabs [data-br=\"فرع البتراء\"]')
    # edit + delete (two taps)
    D27='.dbday2[data-day="2026-12-27"] '; g.click('[data-tg="2026-12-27"]'); g.click(D27+'.dbe .dbg >> nth=0'); g.click(D27+'[data-ed]>> nth=0'); g.fill('#db_amt','25.50'); g.click('#dbfsave'); g.wait_for_timeout(80)
    d0=g.evaluate("QDAY._calc(QDAY._data().books['فرع البتراء'])[0]"); assert d0['exp']==2550+5000 and d0['carried']==237000-7550, d0
    g.click('.dbe .dbg >> nth=0'); n=g.locator('[data-dl]').count(); g.click('[data-dl]>> nth=0'); assert g.locator('[data-dl]').count()==n; g.click('[data-dl]>> nth=0'); g.wait_for_timeout(80)
    assert g.locator('[data-dl]').count()==n-1
    # money parsing
    for s,v in [('0.1',10),('١٢٣٫٤٥',12345),('1,000',100000),('12.345',1235),('12.344',1234),('',0),('7',700),('-5',-500)]:
        assert g.evaluate("QDAY._toCents(%s)"%json.dumps(s))==v,(s,v)
    for s in ['abc','12.3.4','.','1e5']: assert g.evaluate("Number.isNaN(QDAY._toCents(%s))"%json.dumps(s)),s
    # property: JS sums == exact integer sums
    random.seed(7); rows=[]; opn=random.randint(-500000,900000)
    for i in range(300): rows.append(dict(id='x%d'%i,d='2026-%02d-%02d'%(random.randint(11,12),random.randint(1,28)),ra=random.choice([0,random.randint(1,9999999)]),ea=random.choice([0,random.randint(1,9999999)]),cl='',inv='',rd='',pl='',py='',ed='',nt=''))
    r=g.evaluate("(function(o,rows){var bk={open:o,rows:rows};var d=QDAY._calc(bk);return d.map(function(x){return[x.d,x.prev,x.rev,x.exp,x.carried]})})(%d,%s)"%(opn,json.dumps(rows)))
    exp={}
    for i,x in enumerate(rows): exp.setdefault(x['d'],[]).append(x)
    carry=opn; want=[]
    for dd in sorted(exp):
        rv=sum(x['ra'] for x in exp[dd]); ex=sum(x['ea'] for x in exp[dd]); want.append([dd,carry,rv,ex,carry+rv-ex]); carry+=rv-ex
    assert r==want
    # PDF
    g.evaluate("QDAY._data().books['فرع البتراء'].rows.push(...%s.slice(0,40).map(function(x){x.d='2026-12-'+x.d.slice(8);return x}))"%json.dumps(rows)); 
    pdf=g.evaluate("(function(){var o=QDAY._pdf(QDAY._model()),t=new TextDecoder('latin1').decode(o);return[t.slice(0,5),(t.match(/\\/Type\\/Page\\//g)||[]).length]})()")
    assert pdf[0]=='%PDF-' and pdf[1]>=1,pdf
    assert not errs,errs; print('ALL OK, pdf pages',pdf[1]); b.close()
