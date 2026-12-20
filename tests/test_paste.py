# Paste parsing. Run: node-less, via playwright is not needed: python3 tests/test_paste.py (uses node)
import subprocess, json, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
JS=r'''
const QX=require(process.argv[1]);
const ROWS=[["فلتر الألمنيوم","59,2×49,2×4,5سم",20,420,8400],["فلتر الألمنيوم","59,2×35×4,5سم",10,380,3800],["فلتر الألمنيوم","59,2×28,7×2,3سم",15,250,3750]];
const out={};
// 1) tab-separated table copied from Word/Excel, header + total + noise lines
const head="اسم الصنف\tالمقاس\tالكمية\tسعر الوحدة\tالاجمالي";
const tab=[ "تحريرا في: 2026/12/20","السادة : م / عمرو","تحية طيبة وبعد،،،","الي سيادتكم عرضنا عن طلبات الاسعار الخاصة بتوريد الفلاتر:",head,
 ...ROWS.map(r=>[r[0],r[1],r[2],r[3]+"جنيه",r[4]+"جنيه"].join("\t")),"Total\t15950جنيه","الشروط","1- الاسعار بالجنية المصري غير شاملة ضريبة القيمة المضافة","3- البضاعة الغير حاضرة دفع 50 % مقدما و 50 % عند الاستلام","ت / 01142397059","ت / 01003762859","E-mail: Aleyman2030@gmail.com"].join("\n");
out.tab=QX.fromText(tab);
// 2) one line per row, space separated (WhatsApp / PDF copy), logical order
out.space=QX.fromText(ROWS.map(r=>`${r[0]} ${r[1]} ${r[2]} ${r[3]}جنيه ${r[4]}جنيه`).join("\n"));
// 3) visual (reversed) order: total price qty size name
out.rev=QX.fromText(ROWS.map(r=>`${r[4]}جنيه ${r[3]}جنيه ${r[2]} ${r[1]} ${r[0]}`).join("\n"));
// 4) our own format and plain names
out.own=QX.fromText("كابل نحاس | 10 | 150.5\nأسطوانة فريون | 2 | 9797");
out.plain=QX.fromText("كابل نحاس\nمفتاح");
out.pipe4=QX.fromText("م | الصنف | العدد | السعر\n1 | مروحة | 4 | 250\n2 | فلتر | 2 | 100");
console.log(JSON.stringify(out));
'''
r=subprocess.run(['node','-e',JS,str(ROOT/'www'/'extract.js')],capture_output=True,text=True)
if r.returncode: print(r.stderr); sys.exit(1)
o=json.loads(r.stdout); fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
want=["فلتر الألمنيوم 59,2×49,2×4,5سم | 20 | 420","فلتر الألمنيوم 59,2×35×4,5سم | 10 | 380","فلتر الألمنيوم 59,2×28,7×2,3سم | 15 | 250"]
print(o['tab']['lines'])
check(o['tab']['lines']==want,'tab table: name+size, qty, price; header/total/notes/phones ignored')
check(o['space']['lines']==want,'one line per row, space separated')
check(o['rev']['lines']==want,'reversed (visual) order')
check(o['own']['lines']==["كابل نحاس | 10 | 150.5","أسطوانة فريون | 2 | 9797"],'own "بيان | عدد | سعر" format kept')
check(o['plain']['lines']==[],'plain names: empty result (app then falls back to one item per line)')
check(o['pipe4']['lines']==["مروحة | 4 | 250","فلتر | 2 | 100"],'4-column pipe table with header')
print('FAILED' if fails else 'ALL OK',fails)
