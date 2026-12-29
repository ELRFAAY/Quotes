# Daybook import: (1) one sheet per date - an older copy of the same days on another sheet must not double the rows,
# (2) revenue paid by transfer / InstaPay / Vodafone Cash is NOT in the day's revenue total or the carried balance (cash only).
# Synthetic workbook, no real data. Run: python3 tests/test_dayimport_cash.py
import pathlib,sys,tempfile,datetime
import openpyxl
from playwright.sync_api import sync_playwright
T=pathlib.Path(__file__).resolve().parent; URL=(T.parent/'www'/'index.html').as_uri()
HDR=['اسم العميل','رقم الفاتوره','مبلغ الايراد','الايرادات ','مكان السجيل','طريقه الدفع','مبلغ المصروفات ','المصروفات ','تاريخ','ملاحظات']
def day(ws,start,date,rev,exp):
    r=start
    for j,v in enumerate(HDR): ws.cell(r,j+1,v)
    r+=1; first=True
    for (amt,pay) in rev:
        ws.cell(r,1,'عميل'); ws.cell(r,3,amt); ws.cell(r,4,'بند'); ws.cell(r,5,'عرض سعر سيس')
        if pay: ws.cell(r,6,pay)
        if first: ws.cell(r,9,date); first=False
        r+=1
    for (amt,txt) in exp: ws.cell(r,7,amt); ws.cell(r,8,txt); r+=1
    for lab in ['رصيد سابق','اجمالي الارادات','احمالي الصروفات','صافي أرباح اليوم','رصيد مرحل']:
        ws.cell(r,3,0); ws.cell(r,4,lab); r+=1
    return r+1
D1,D2,D3=datetime.datetime(2026,11,1),datetime.datetime(2026,11,2),datetime.datetime(2026,11,3)
days=[(D1,[(1000,'نقدي'),(500,'انستاباي')],[(100,'فطار')]),(D2,[(300,''),(700,'فون كاش'),(250,'تحويل')],[(50,'شاي')]),(D3,[(400,'نقدي')],[(60,'مواصلات')])]
wb=openpyxl.Workbook(); full=wb.active; full.title='ورقة1'; old=wb.create_sheet('Sheet1'); other=wb.create_sheet('جرد'); other['A1']='تحويلات'
r=1
for d in days: r=day(full,r,*d)
r=1
for d in days[:2]: r=day(old,r,*d)          # older copy of the first two days
X=pathlib.Path(tempfile.mkdtemp())/'daily.xlsx'; wb.save(X)
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.evaluate('localStorage.clear()'); g.reload(); g.wait_for_timeout(400)
    g.click('#nav [data-w=profile]'); g.click('[data-pg=dimp]')
    br=g.evaluate("document.querySelector('#dimpbr option').value"); g.select_option('#dimpbr',br)
    g.set_input_files('#dimpfile',str(X)); g.wait_for_function("document.getElementById('dimpmsg').textContent.includes('اتضاف')",timeout=15000)
    msg=g.inner_text('#dimpmsg'); print(msg)
    res=g.evaluate("(function(br){QDAY._reload();var bk=QDAY._data().books[br];return{n:bk.rows.length,days:QDAY._calc(bk).map(function(d){return[d.d,d.prev,d.rev,d.xfer,d.exp,d.carried]})}})(%r)"%br)
    check(res['n']==9,'no doubled rows from the older copy: 9 rows (got %s)'%res['n'])
    check('ورقة1' in msg and 'Sheet1' not in msg,'message names the sheet used: '+msg[:90])
    exp=[['2026-11-01',0,100000,50000,10000,90000],['2026-11-02',90000,30000,95000,5000,115000],['2026-11-03',115000,40000,0,6000,149000]]
    check(res['days']==exp,'cash-only totals and carried balance exact: %s'%res['days'])
    check(res['days'][-1][5]==149000,'final carried 1,490.00 (all-revenue would be 2,940.00)')
    check(not errs,'no page errors '+str(errs)); b.close()
print('FAILED' if fails else 'ALL OK'); sys.exit(1 if fails else 0)
