# Catalogue in the inventory (المخزن): 467 items in 57 groups, quantity 0 in both branches, grouped by tag, inline quantity.
import pathlib, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'www'/'index.html').as_uri()
FAKE="window.Android={save:function(n,b){window.__saved={name:n,b64:b}},call:function(i,n,a){setTimeout(function(){window.__nat(i,{ok:true,lat:30.04,lon:31.23,acc:5,mock:false})},5)}};"
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.add_init_script(FAKE); g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    g.click('#sbtn'); g.fill('#sq','531300'); g.wait_for_timeout(1500)
    check(g.inner_text('#mtitle')=='المخزن' and g.inner_text('#ntinv').strip()=='مخزن','section is called المخزن')
    n=g.evaluate("new Promise(function(r){INV.exportAll().then(function(a){r(a)})})")
    check(len(n)==934,'467 items x 2 branches = 934 records (%d)'%len(n))
    check(set(r['branch'] for r in n)=={'فرع البتراء','فرع نجوم الصفا'},'both branches')
    check(all(r['qty']==0 for r in n),'all quantities 0')
    check(len(set(r['tag'] for r in n))==57,'57 groups (%d)'%len(set(r['tag'] for r in n)))
    check(g.locator('#itag option').count()==58,'group filter lists the 57 groups')
    check(g.locator('#ilist details.igrp').count()==57 and g.locator('#ilist details[open]').count()==0,'groups collapsed by default')
    g.select_option('#itag','مساليب'); g.wait_for_timeout(100)
    check(g.locator('#ilist details[open]').count()==1 and g.locator('#ilist .irow').count()==22,'مساليب alone: 11 items x 2 branches')
    g.select_option('#ibranch','فرع البتراء'); check(g.locator('#ilist .irow').count()==11,'branch filter inside the group')
    check('الإجمالي: 0' in g.inner_text('#ilist'),'group total shown')
    g.fill('.qi >> nth=0','5'); g.dispatch_event('.qi >> nth=0','change'); g.wait_for_timeout(200)
    check('الإجمالي: 5' in g.inner_text('#ilist') and 'إجمالي الكميات 5' in g.inner_text('#isum'),'inline quantity updates group total + summary')
    g.fill('.qi >> nth=1','2.5'); g.dispatch_event('.qi >> nth=1','change'); g.wait_for_timeout(200)
    check('الإجمالي: 7.5' in g.inner_text('#ilist'),'decimal quantity adds exactly (7.5)')
    g.fill('.qi >> nth=1','abc'); g.dispatch_event('.qi >> nth=1','change'); g.wait_for_timeout(150)
    check('الإجمالي: 7.5' in g.inner_text('#ilist') and g.input_value('.qi >> nth=1')=='2.5','bad quantity rejected')
    g.reload(); g.click('#sbtn'); g.fill('#sq','531300'); g.wait_for_timeout(1200)
    n2=g.evaluate("new Promise(function(r){INV.exportAll().then(function(a){r(a)})})")
    check(len(n2)==934 and sum(r['qty'] for r in n2)==7.5,'no duplicates after reload, quantities kept')
    g.fill('#iq','كوع 1/4'); g.select_option('#itag',''); g.select_option('#ibranch',''); g.wait_for_timeout(100)
    check(g.locator('#ilist .irow').count()==2 and g.locator('#ilist details[open]').count()==1,'search opens the matching group')
    # new item with a group of its own
    g.fill('#iq',''); g.click('#inew'); g.fill('#iname','بند جديد'); g.fill('#ibr','فرع البتراء'); g.fill('#itg','مجموعتي'); g.fill('#iqty','3'); g.click('#isave'); g.wait_for_timeout(300)
    check('مجموعتي' in g.inner_text('#ilist') and g.locator('#itag option').count()==59,'a new group appears')
    # backup keeps tags + the seed flag
    g.click('#nav [data-w=profile]'); g.click('[data-pg=bak]') if g.locator('[data-pg=bak]').count() else None
    print('errors',errs); check(not errs,'no page errors'); b.close()
print('FAILED' if fails else 'ALL OK',fails)
