# Attendance smoke test (headless Chromium, fake Android bridge). Run: python3 tests/test_attendance.py
import pathlib, tempfile, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path(__file__).resolve().parent.parent/'www'/'index.html').as_uri()
OUT=pathlib.Path(tempfile.mkdtemp()); print('out',OUT)
FAKE='''
window.__calls=[];window.__loc={lat:30.0444,lon:31.2357,acc:8,mock:false};window.__authFail=false;
window.Android={save:function(n,b){window.__saved={name:n,len:b.length};window.__b64=b},
 call:function(id,name,arg){window.__calls.push([name,arg]);setTimeout(function(){
  var r=name==='auth'?(window.__authFail?{err:'التحقق اتلغى'}:{ok:true}):name==='location'?window.__loc:{ok:true};window.__nat(id,r)},10)}};
'''
FREEZE="(function(){var R=Date,off=new R('2026-12-12T12:00:00').getTime()-R.now();function D(){if(!(this instanceof D))return new R(R.now()+off).toString();return arguments.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))():new R(R.now()+off)}D.prototype=R.prototype;D.now=function(){return R.now()+off};D.UTC=R.UTC;D.parse=R.parse;window.Date=D})();"
fails=[]
def check(c,m):
    print(('ok  ' if c else 'FAIL'),m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append('dialog:'+d.message),d.accept()))
    g.add_init_script(FREEZE+FAKE)
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload()
    check(g.is_visible('#quotes') and not g.is_visible('#attendance'),'opens on quotes')
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]')
    check(g.is_visible('#attendance') and not g.is_visible('#quotes'),'switch to attendance')
    check(any(c[0]=='alarms' for c in g.evaluate('window.__calls')),'alarms pushed')
    al=[json.loads(c[1]) for c in g.evaluate('window.__calls') if c[0]=='alarms'][-1]
    check(al[0]['hour']==8 and al[0]['min']==55 and al[1]['hour']==16 and al[1]['min']==55 and al[0]['off']==[6],'reminders 5 min before (08:55 / 16:55, Friday off)')
    g.click('.clk.rec[data-rec=in]'); g.wait_for_timeout(100); check('مكان الشغل' in g.inner_text('#amsg'),'blocks check-in without workplace')
    g.click('#tabs [data-go=profile]'); check(not g.is_visible('#arad') and not g.is_visible('#agrace'),'radius + grace hidden before password'); g.evaluate('document.activeElement.blur()'); g.click('#sbtn'); g.fill('#sq','531300'); g.wait_for_timeout(150); g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=profile]'); g.evaluate("window.__loc={lat:30.0444,lon:31.2357,acc:8,mock:false}"); g.click('#aaddplace'); g.wait_for_timeout(200); check('اتسجل المكان' in g.inner_text('#amsg'),'workplace saved')
    g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]'); g.click('.clk.rec[data-rec=in]'); g.wait_for_timeout(300); check('اتسجل الحضور الساعة 12:' in g.inner_text('#amsg'),'check-in records the current time (clock frozen at 12:xx)')
    g.evaluate("window.__loc={lat:30.06,lon:31.25,acc:8,mock:false}"); g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(300)
    check('بعيد' in g.inner_text('#amsg'),'far location rejected'); 
    g.evaluate("window.__loc={lat:30.0444,lon:31.2357,acc:8,mock:true}"); g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(300); check('مزيف' in g.inner_text('#amsg'),'mock location rejected')
    g.evaluate("window.__loc={lat:30.0444,lon:31.2357,acc:8,mock:false};window.__authFail=true"); g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(300); check('اتلغى' in g.inner_text('#amsg'),'failed face check rejected')
    g.evaluate("window.__authFail=false"); g.click('.clk.rec[data-rec=out]'); g.wait_for_timeout(300); check('الانصراف الساعة 12:' in g.inner_text('#amsg'),'check-out ok')
    g.click('#tabs [data-go=profile]'); check(g.is_visible('#arad') and g.is_visible('#agrace'),'radius + grace visible after password'); g.click('#dlock'); g.click('#tabs [data-go=profile]'); check(not g.is_visible('#arad'),'lock hides them again')
    # seeded month
    g.evaluate('''(function(){var s=JSON.parse(localStorage.getItem('att'));s.start='2026-12-01';s.logs['2026-12-01']={in:'09:00',out:'17:00'};s.logs['2026-12-02']={in:'09:20',out:'16:30'};localStorage.setItem('att',JSON.stringify(s))})()''')
    g.reload(); g.wait_for_load_state(); g.wait_for_timeout(300); g.evaluate('document.activeElement.blur()'); g.click('#tabs [data-go=attendance]'); g.click('#hbtn'); g.fill('#amonth','2026-12'); g.dispatch_event('#amonth','change')
    stats=g.inner_text('#astats').replace('\n',' '); print(stats)
    m=g.evaluate("(function(){var r=ATT.month(2026,11).t;return r})()"); print(m)
    # 12-01 8:00, 12-02 7:10, today(12-12) 9:05-17:00 = 7:55 -> 23:05 ; late: 20 + 5 = 25 min, 2 times; absent: 12-03,05,06,07,08,09,10 = 7
    check(m['hours']>=480+430,'hours total %s'%m['hours'])
    check(m['late']>=1,'late %s times / %s min'%(m['late'],m['lateMin']))
    check(m['absent']==7,'absent 7 (Fridays and today excluded)')
    g.click('#apdf'); g.wait_for_timeout(500)
    import base64; (OUT/'att.pdf').write_bytes(base64.b64decode(g.evaluate('window.__b64'))); print(g.evaluate('window.__saved'))
    g.close()
    g2=b.new_page(viewport={'width':390,'height':844}); g2.add_init_script(FREEZE+FAKE); g2.goto(URL)
    g2.evaluate('localStorage.setItem("section","attendance")'); g2.reload(); g2.click('#hbtn'); g2.fill('#amonth','2026-12'); g2.dispatch_event('#amonth','change')
    g2.screenshot(path=str(OUT/'ui.png'),full_page=True)
    g2.evaluate("window.__back&&0"); check(g2.evaluate('window.__back()')==True,'back goes to quotes')
    # quotes still works
    g2.fill('#client','عميل'); g2.click('#pd summary'); g2.fill('#paste','بند | 2 | 100'); g2.click('#addPaste')
    g2.click('#ic'); g2.wait_for_timeout(1500); check((g2.evaluate('window.__saved')or{}).get('name','').endswith('.pdf'),'quotes PDF still saves')
    print('errors',errs); check(not errs,'no page errors')
    b.close()
print('FAILED' if fails else 'ALL OK',fails)
