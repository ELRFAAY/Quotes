/* Daybook (دفتر اليومية): one book per branch, day by day, like the user's sheet.
   Money is kept in piasters (whole numbers), so every total is exact: no floating point anywhere in the sums.
   localStorage 'daybook': {v:1, cur:branch, books:{branch:{open:piasters, rows:[{id,d,cl,inv,ra,rd,pl,py,ea,ed,nt}]}}}
   row: d date yyyy-mm-dd, cl client, inv invoice no., ra revenue amount, rd revenue text, pl where it was recorded,
        py payment method, ea expense amount, ed expense text, nt notes, ph [photo ids].
   A row is a revenue (ra/rd/cl/inv/pl/py) or an expense (ea/ed), never both: revenues stack on the left of the day, expenses on
   the right, independently, and the five day lines sit right under the last revenue (like the sheet).
   Photos (transfer receipts) live in IndexedDB 'questra_day' / store 'ph' ({id,data}) and go into the backup ('day').
   Day lines (same as the sheet): previous balance, total revenue, total expenses, net of the day, carried balance
   carried = previous + revenue - expenses */
var QDAY=(function(){
  var $=function(i){return document.getElementById(i)};
  var KEY='daybook';
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var DAYN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var LINES=['رصيد سابق','إجمالي الإيرادات','إجمالي المصروفات','صافي أرباح اليوم','رصيد مرحل'];
  var PLACES=['عرض سعر سيس','فاتوره سيس','دفتر يوميه','دفتر بيان','دفتر اذن','ملاحظات'];
  var PAYS=['نقدي','فودافون كاش','انستا باي','تحويل','آجلة','دفعات','دفعة من حساب'];
  var openD={},viewKey='',selId='',lastDays=[],S=null,editId='',editKind='r',delId='',dedit='',ready=false,fph=[],gone=[];

  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function p2(n){return(n<10?'0':'')+n}
  function today(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  function dmy(iso){var a=String(iso||'').split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:''}
  function monthName(ym){var a=String(ym).split('-');return(MONTHS[(+a[1])-1]||'')+' '+a[0]}
  function dayName(iso){var a=String(iso).split('-');return DAYN[new Date(+a[0],+a[1]-1,+a[2]).getDay()]||''}

  /* ---- money: text -> piasters (whole number), piasters -> text. A third decimal rounds half up. NaN when it is not a number ---- */
  function toCents(v){
    var s=String(v==null?'':v).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776})
      .replace(/٫/g,'.').replace(/[,٬،\s]/g,'');
    if(s==='')return 0;
    var neg=false;if(s.charAt(0)==='-'){neg=true;s=s.slice(1)}
    if(!/^\d*\.?\d*$/.test(s)||s==='.'||s==='')return NaN;
    var p=s.split('.'),i=p[0]||'0',f=p[1]||'';
    if(i.length>12)return NaN;
    var c=parseInt(i,10)*100+parseInt((f+'00').slice(0,2),10);
    if(f.length>2&&f.charAt(2)>='5')c+=1;
    return neg&&c?-c:c;
  }
  function fmtC(c){
    c=c||0;var n=c<0,a=Math.abs(c),i=Math.floor(a/100),f=a%100,s=String(i).replace(/\B(?=(\d{3})+(?!\d))/g,',');
    if(f)s+='.'+p2(f);
    return(n?'-':'')+s;
  }
  function inputC(c){c=c||0;if(!c)return'';var a=Math.abs(c),f=a%100;return(c<0?'-':'')+Math.floor(a/100)+(f?'.'+p2(f):'')}

  /* ---- storage ---- */
  function load(){
    var o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){}
    if(!o||typeof o!=='object'||!o.books||typeof o.books!=='object')o={v:1,cur:'',books:{}};
    QBR.list().forEach(function(b){if(!o.books[b])o.books[b]={open:0,rows:[]}});
    Object.keys(o.books).forEach(function(b){
      var k=o.books[b];if(!k||typeof k!=='object')k=o.books[b]={};if(!Array.isArray(k.rows))k.rows=[];k.open=Math.round(+k.open||0);
      var out=[];k.rows.forEach(function(r){
        if(hasLeft(r)&&hasRight(r)){var e={id:r.id+'e',d:r.d,cl:'',inv:'',ra:0,rd:'',pl:'',py:'',ea:r.ea,ed:r.ed,nt:'',ph:[]};r.ea=0;r.ed='';out.push(r,e)}else out.push(r);
      });k.rows=out;
    });
    if(!o.books[o.cur])o.cur=QBR.list()[0];
    S=o;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  function book(){return S.books[S.cur]}

  /* ---- the sums (days in date order; rows of one day keep the order they were typed in) ---- */
  function hasLeft(r){return!!(r.ra||r.rd||r.cl||r.inv||r.pl||r.py)}
  function hasRight(r){return!!(r.ea||r.ed)}
  /* Only CASH goes into the box: revenue paid by transfer / InstaPay / Vodafone Cash / on credit is listed and counted in the stats, but it is NOT part of the day's revenue total or the carried balance (same rule as the user's sheet: اجمالي الإيرادات = نقدي). Rows with no payment type count as cash. */
  var NONCASH={'تحويل':1,'انستاباي':1,'فونكاش':1,'فودافونكاش':1,'اجله':1,'اجل':1};
  function payKey(p){return String(p||'').replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,'')}
  function isCash(py){return !NONCASH[payKey(py)]}
  function calc(bk){
    var idx=bk.rows.map(function(r,i){return{r:r,i:i}});
    idx.sort(function(a,b){return a.r.d<b.r.d?-1:a.r.d>b.r.d?1:a.i-b.i});
    var days=[],carry=bk.open||0,cur=null;
    idx.forEach(function(x){
      if(!cur||cur.d!==x.r.d){cur={d:x.r.d,rows:[],prev:carry,rev:0,xfer:0,exp:0};days.push(cur)}
      cur.rows.push(x.r);if(isCash(x.r.py))cur.rev+=x.r.ra||0;else cur.xfer+=x.r.ra||0;cur.exp+=x.r.ea||0;
      cur.net=cur.rev-cur.exp;cur.carried=cur.prev+cur.net;carry=cur.carried;
    });
    return days;
  }
  function monthOf(days,bk,ym){
    var list=days.filter(function(d){return d.d.slice(0,7)===ym}),open=bk.open||0,rev=0,exp=0;
    if(list.length)open=list[0].prev;
    else days.forEach(function(d){if(d.d.slice(0,7)<ym)open=d.carried});
    list.forEach(function(d){rev+=d.rev;exp+=d.exp});
    return{days:list,open:open,rev:rev,exp:exp,net:rev-exp,close:open+rev-exp};
  }
  function dayLines(d){return[d.prev,d.rev,d.exp,d.net,d.carried]}

  /* ---- photos (transfer receipts): IndexedDB 'questra_day', separate from the inventory database ---- */
  var PDB=null;
  function popen(){return new Promise(function(ok,no){
    if(PDB)return ok(PDB);
    if(!window.indexedDB)return no(new Error('التخزين مش متاح'));
    var r=indexedDB.open('questra_day',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('ph',{keyPath:'id'})};
    r.onsuccess=function(){PDB=r.result;ok(PDB)};r.onerror=function(){no(r.error)};
  })}
  function ptx(mode,fn){return popen().then(function(d){return new Promise(function(ok,no){
    var t=d.transaction('ph',mode),st=t.objectStore('ph'),res=fn(st);
    t.oncomplete=function(){ok(res&&res.result)};t.onerror=t.onabort=function(){no(t.error)};
  })})}
  function pget(id){return ptx('readonly',function(s){return s.get(id)}).then(function(r){return r?r.data:''})}
  function pput(id,data){return ptx('readwrite',function(s){return s.put({id:id,data:data})})}
  function pdel(id){return ptx('readwrite',function(s){return s.delete(id)}).catch(function(){})}
  function exportPhotos(){return ptx('readonly',function(s){return s.getAll()}).then(function(a){return a||[]}).catch(function(){return[]})}
  function importPhotos(arr){
    if(!Array.isArray(arr))return Promise.resolve();
    return ptx('readwrite',function(s){s.clear();arr.forEach(function(r){s.put(r)})}).catch(function(){});
  }
  function shrink(file){return new Promise(function(ok,no){
    var r=new FileReader();
    r.onerror=function(){no(new Error('مقدرتش أقرأ الصورة'))};
    r.onload=function(){var im=new Image();
      im.onerror=function(){no(new Error('الملف مش صورة'))};
      im.onload=function(){var k=Math.min(1,1100/Math.max(im.width,im.height)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};
      im.src=r.result};
    r.readAsDataURL(file);
  })}
  function viewPhoto(id){
    pget(id).then(function(d){
      if(!d)return;var o=document.createElement('div');o.className='dbview';
      o.innerHTML='<img alt="الإيصال"><button type="button">إغلاق</button>';o.querySelector('img').src=d;
      o.onclick=function(){o.remove()};document.body.appendChild(o);
    }).catch(function(){});
  }
  /* fill the <img data-ph> thumbnails that a render just wrote */
  function thumbs(root){[].forEach.call(root.querySelectorAll('img[data-ph]'),function(im){pget(im.getAttribute('data-ph')).then(function(d){if(d)im.src=d}).catch(function(){})})}

  /* ---- screen ---- */
  function curMonth(){var v=$('dbmon').value;return/^\d{4}-\d{2}$/.test(v)?v:today().slice(0,7)}
  function entryHtml(r,k){
    var isR=k==='r',x=isR&&!isCash(r.py),h='<div class="dbe'+(selId===r.id?' sel':'')+(x?' x':'')+'" data-id="'+esc(r.id)+'"><div class="dbg" data-sel="'+esc(r.id)+'"><div class="dbc1">';
    if(isR){var m=[r.cl,r.inv?'فاتورة '+r.inv:'',r.pl,r.py].filter(Boolean).map(esc).join(' · ');h+=esc(r.rd||r.cl||'إيراد')+(m?'<small>'+m+'</small>':'')}
    else h+=esc(r.ed||'مصروف');
    h+='</div><div class="dbc2 dbp">'+(isR?fmtC(r.ra):'·')+'</div><div class="dbc3 dbm">'+(isR?'·':fmtC(r.ea))+'</div></div>';
    if(r.nt)h+='<div class="dbn">'+esc(r.nt)+'</div>';
    if(r.ph&&r.ph.length)h+='<div class="dbth">'+r.ph.map(function(id){return'<img data-ph="'+esc(id)+'" data-v="'+esc(id)+'" alt="إيصال">'}).join('')+'</div>';
    h+='<div class="dba"><button type="button" data-ed="'+esc(r.id)+'">تعديل</button><button type="button" class="dng" data-dl="'+esc(r.id)+'">'+(delId===r.id?'تأكيد المسح؟':'مسح')+'</button></div></div>';
    return h;
  }
  function sgn(c){return(c>0?'+':c<0?'−':'')+fmtC(Math.abs(c))}
  function dayHtml(d){
    var open=!!openD[d.d],isT=d.d===today(),h='<div class="dbday2'+(open?' open':'')+'" data-day="'+d.d+'">';
    h+='<button type="button" class="dbhd" data-tg="'+d.d+'"><b>'+dayName(d.d)+' '+dmy(d.d)+'</b>'+(isT?'<small>اليوم</small>':'')+'<span class="dbnet '+(d.net<0?'neg':'pos')+'" dir="ltr">'+sgn(d.net)+'</span>'+(open?'':'<span class="dbcar" dir="ltr">'+fmtC(d.carried)+'</span>')+'<i class="dbch"></i></button>';
    if(!open)return h+'</div>';
    h+='<div class="dbbody">';
    if(dedit===d.d)h+='<div class="row dbmv"><input type="date" id="dbdnew" value="'+d.d+'"><button type="button" data-dsave="'+d.d+'">نقل</button><button type="button" data-dno="1">إلغاء</button></div>';
    h+='<div class="dbg dbgh"><div class="dbc1">البيان</div><div class="dbc2">إيراد</div><div class="dbc3">مصروف</div></div>';
    if(!d.rows.length)h+='<div class="dbn" style="padding:8px 12px">مفيش حركات</div>';
    d.rows.forEach(function(r){if(hasLeft(r))h+=entryHtml(r,'r');if(hasRight(r))h+=entryHtml(r,'e')});
    h+='<div class="dbg dbgt"><div class="dbc1">الإجمالي</div><div class="dbc2 dbp">'+fmtC(d.rev)+'</div><div class="dbc3 dbm">'+fmtC(d.exp)+'</div></div>';
    if(d.xfer)h+='<div class="dbxn">تحويلات '+fmtC(d.xfer)+' (مش داخلة في الرصيد)</div>';
    h+='<div class="dbstrip"><div>رصيد سابق<b dir="ltr">'+fmtC(d.prev)+'</b></div><div>صافي اليوم<b dir="ltr">'+sgn(d.net)+'</b></div><div>رصيد مرحّل<b dir="ltr">'+fmtC(d.carried)+'</b></div></div>';
    h+='<div class="dba dbfoot"><button type="button" data-addr="'+d.d+'">+ إيراد</button><button type="button" data-adde="'+d.d+'">+ مصروف</button><button type="button" data-dd="'+d.d+'">تغيير التاريخ</button></div></div></div>';
    return h;
  }
  var SVGD='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7l6 5 6-5M6 13l6 5 6-5"/></svg>',SVGU='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17l6-5 6 5M6 11l6-5 6 5"/></svg>';
  function render(){
    var names=Object.keys(S.books),bk=book(),ym=curMonth(),days=calc(bk),mv=monthOf(days,bk,ym),key=S.cur+'|'+ym;
    if(viewKey!==key){viewKey=key;openD={};selId='';var pk=null;mv.days.forEach(function(d){if(d.d===today())pk=d.d});if(!pk&&mv.days.length)pk=mv.days[mv.days.length-1].d;if(pk)openD[pk]=true}
    lastDays=mv.days;
    $('dbbr').innerHTML=names.map(function(n){return'<option>'+esc(n)+'</option>'}).join('');$('dbbr').value=S.cur;
    $('dbtabs').innerHTML=names.map(function(n){return'<button type="button" data-br="'+esc(n)+'" class="'+(n===S.cur?'on':'')+'">'+esc(n)+'</button>'}).join('');
    $('dbmname').textContent=monthName(ym);
    var anyClosed=mv.days.some(function(d){return!openD[d.d]});$('dbtoggle').innerHTML=anyClosed?SVGD:SVGU;$('dbtoggle').hidden=!mv.days.length;
    if(document.activeElement!==$('dbopen'))$('dbopen').value=inputC(bk.open);
    $('dbsum').className='dbhero'+(mv.close<0?' neg':'');
    $('dbsum').innerHTML='<div class="dbhl">'+(ym===today().slice(0,7)?'الرصيد دلوقتي':'رصيد آخر الشهر')+'</div><div class="dbhb" dir="ltr">'+fmtC(mv.close)+' <small>جنيه</small></div><div class="dbhs"><span>إيراد <b class="dbp">'+fmtC(mv.rev)+'</b></span><span>مصروف <b class="dbm">'+fmtC(mv.exp)+'</b></span><span>أول الشهر <b>'+fmtC(mv.open)+'</b></span></div>';
    $('dblist').innerHTML=mv.days.length?mv.days.slice().reverse().map(dayHtml).join(''):'<div class="card" style="text-align:center">مفيش حركات في '+esc(monthName(ym))+'</div>';
    thumbs($('dblist'));
    stats(bk,mv);
  }
  function group(rows,key,val){var o={};rows.forEach(function(r){var v=val(r);if(!v)return;var k=(key(r)||'غير محدد');o[k]=(o[k]||0)+v});return Object.keys(o).map(function(k){return[k,o[k]]}).sort(function(a,b){return b[1]-a[1]})}
  function stats(bk,mv){
    var rows=[];mv.days.forEach(function(d){rows=rows.concat(d.rows)});
    function sec(t,a){return a.length?'<b>'+t+'</b>'+a.map(function(x){return'<div class="kv"><span>'+esc(x[0])+'</span><b>'+fmtC(x[1])+'</b></div>'}).join(''):''}
    var h='<div class="kv"><span>عدد أيام الشغل</span><b>'+mv.days.length+'</b></div><div class="kv"><span>صافي الشهر</span><b>'+fmtC(mv.net)+'</b></div>';
    h+=sec('الإيرادات حسب طريقة الدفع',group(rows,function(r){return r.py},function(r){return r.ra}));
    h+=sec('الإيرادات حسب مكان التسجيل',group(rows,function(r){return r.pl},function(r){return r.ra}));
    h+=sec('المصروفات (الأكبر الأول)',group(rows,function(r){return r.ed},function(r){return r.ea}).slice(0,8));
    $('dbstats').innerHTML=h;
  }

  /* ---- the form: a revenue or an expense, with the sheet's two lists for place and payment ---- */
  function fillSel(id,presets,val){
    var s=$(id),key=id==='db_pl'?'pl':'py',extra=[];
    Object.keys(S.books).forEach(function(b){S.books[b].rows.forEach(function(r){var v=r[key];if(v&&presets.indexOf(v)<0&&extra.indexOf(v)<0)extra.push(v)})});
    if(val&&presets.indexOf(val)<0&&extra.indexOf(val)<0)extra.push(val);
    s.innerHTML='<option value="">— اختار —</option>'+presets.concat(extra).map(function(x){return'<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('')+'<option value="__new__">＋ أخرى...</option>';
    s.value=val||'';$(id+'x').hidden=true;$(id+'x').value='';
  }
  function getSel(id){var s=$(id);return s.value==='__new__'?$(id+'x').value.trim():s.value}
  function msg(t,bad){var m=$('dbmsg');m.style.color=bad?'var(--dng)':'var(--ok)';m.textContent=t||''}
  function thumbsForm(){
    $('dbph').innerHTML=fph.map(function(p,i){return'<span class="dbph"><img src="'+(p.data||'')+'" alt="إيصال"><button type="button" data-rm="'+i+'" aria-label="شيل الصورة">✕</button></span>'}).join('');
  }
  function openForm(r,kind,date){
    editId=r?r.id:'';editKind=r?(hasLeft(r)?'r':'e'):kind;fph=[];gone=[];
    $('dbfttl').textContent=(r?'تعديل ':'')+(editKind==='r'?'إيراد':'مصروف');
    $('dbd').value=r?r.d:(date||today());
    $('dbfr').hidden=editKind!=='r';$('dbfr2').hidden=editKind!=='r';
    $('db_cl').value=r?r.cl||'':'';$('db_inv').value=r?r.inv||'':'';
    $('db_amt').value=r?inputC(editKind==='r'?r.ra:r.ea):'';
    $('db_desc').value=r?(editKind==='r'?r.rd:r.ed)||'':'';
    $('db_nt').value=r?r.nt||'':'';
    fillSel('db_pl',PLACES,r?r.pl:'');fillSel('db_py',PAYS,r?r.py:'');
    if(r&&r.ph)r.ph.forEach(function(id){var p={id:id,data:'',isNew:false};fph.push(p);pget(id).then(function(d){p.data=d;thumbsForm()}).catch(function(){})});
    thumbsForm();
    $('dbform').hidden=false;$('dbfab').hidden=true;$('dbfabm').hidden=true;$('dbfmsg').textContent='';
    $('dbform').scrollIntoView();
  }
  function closeForm(){if($('dbd').value)openD[$('dbd').value]=true;$('dbfab').hidden=false;editId='';fph=[];gone=[];$('dbform').hidden=true}
  function pick(inp){
    var f=inp.files&&inp.files[0];if(!f)return;
    shrink(f).then(function(d){fph.push({id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),data:d,isNew:true});thumbsForm()})
      .catch(function(e){$('dbfmsg').style.color='var(--dng)';$('dbfmsg').textContent=e.message}).then(function(){inp.value=''});
  }
  function saveForm(){
    var fm=$('dbfmsg');fm.style.color='var(--dng)';
    var d=$('dbd').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){fm.textContent='اختار التاريخ';return}
    var amt=toCents($('db_amt').value),desc=$('db_desc').value.trim();
    if(Number.isNaN(amt)||amt<0){fm.textContent='المبلغ مش رقم صح';return}
    if(!amt&&!desc){fm.textContent='اكتب مبلغ أو بيان على الأقل';return}
    var r={id:editId||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),d:d,cl:'',inv:'',ra:0,rd:'',pl:'',py:'',ea:0,ed:'',nt:$('db_nt').value.trim(),ph:fph.map(function(p){return p.id})};
    if(editKind==='r'){r.ra=amt;r.rd=desc;r.cl=$('db_cl').value.trim();r.inv=$('db_inv').value.trim();r.pl=getSel('db_pl');r.py=getSel('db_py');
      if(!r.ra&&!r.rd){fm.textContent='اكتب مبلغ أو بيان على الأقل';return}}
    else{r.ea=amt;r.ed=desc}
    var news=fph.filter(function(p){return p.isNew&&p.data}),old=gone.slice();
    Promise.all(news.map(function(p){return pput(p.id,p.data)})).then(function(){
      var bk=book(),ix=-1;bk.rows.forEach(function(x,i){if(x.id===r.id)ix=i});
      if(ix>=0){if(bk.rows[ix].d===d)bk.rows[ix]=r;else{bk.rows.splice(ix,1);bk.rows.push(r)}}else bk.rows.push(r);
      save();old.forEach(pdel);closeForm();
      var ym=d.slice(0,7);if($('dbmon').value!==ym)$('dbmon').value=ym;
      render();
    }).catch(function(e){fm.textContent='الصورة ماتحفظتش: '+(e&&e.message||'')});
  }

  /* ---- PDF: A4 landscape, one block per day with the sheet's columns and the five lines ---- */
  var LOGO=new Image();try{if(window.QLOGO)LOGO.src=window.QLOGO}catch(e){}
  var C1='#1E5B85',C2='#EBF4F9',CB='#9CC0D6',CT='#14364E';
  var HEAD=['اسم العميل','رقم الفاتورة','مبلغ الإيراد','الإيرادات','مكان التسجيل','طريقة الدفع','مبلغ المصروفات','المصروفات','التاريخ','ملاحظات'];
  var CW=[14,9,10,16,13,10,10,14,8,14];
  function tx(g,s,x,y,size,o){
    o=o||{};s=String(s);g.font=(o.b?'bold ':'')+size+'px Arial, sans-serif';
    if(o.w){while(g.measureText(s).width>o.w&&size>6){size-=.5;g.font=(o.b?'bold ':'')+size+'px Arial, sans-serif'}while(g.measureText(s).width>o.w&&s.length>2)s=s.slice(0,-2)+'…'}
    g.fillStyle=o.c||'#000';g.direction='rtl';g.textAlign=o.a||'right';g.fillText(s,x,y);
  }
  function pdfOut(M){
    var PW=841.89,PH=595.28,SC=3,L=28,R=PW-28,TOP=96,BOT=PH-36,rh=19,i;
    var tw=0;CW.forEach(function(v){tw+=v});
    var xs=[],x=R;CW.forEach(function(v){var w=(R-L)*v/tw;xs.push([x,w]);x-=w});
    var cvs=[],g,y;
    function newPage(){
      var cv=document.createElement('canvas');cv.width=Math.round(PW*SC);cv.height=Math.round(PH*SC);
      g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.scale(SC,SC);
      g.strokeStyle=CB;g.lineWidth=1.2;g.strokeRect(14,14,PW-28,PH-28);
      if(LOGO.complete&&LOGO.naturalWidth)g.drawImage(LOGO,R-46,24,46,46);
      tx(g,'دفتر اليومية',PW/2,52,22,{b:1,a:'center',c:CT});
      tx(g,M.branch+'  —  '+M.monthText,PW/2,76,13,{a:'center',c:'#3A7DA8'});
      cvs.push(cv);y=TOP;
    }
    function cell(k,txt,row,o){o=o||{};tx(g,txt,xs[k][0]-xs[k][1]/2,row+rh*.68,9,{a:'center',c:o.c||CT,b:o.b,w:xs[k][1]-5})}
    function block(d){
      var left=d.rows.filter(hasLeft),right=d.rows.filter(hasRight),s0=left.length,H=Math.max(s0+5,right.length),bh=(H+1)*rh;
      if(y+bh>BOT&&y>TOP)newPage();
      var rr=rh;if(y+bh>BOT){rr=Math.max(11,(BOT-y)/(H+1))}
      var rh0=rh;rh=rr;bh=(H+1)*rh;
      g.fillStyle=C1;g.fillRect(L,y,R-L,rh);
      HEAD.forEach(function(t,k){tx(g,t,xs[k][0]-xs[k][1]/2,y+rh*.68,9,{b:1,a:'center',c:'#fff',w:xs[k][1]-5})});
      var y0=y+rh,v=dayLines(d),notes={};
      for(i=0;i<H;i++){if(i%2){g.fillStyle=C2;g.fillRect(L,y0+i*rh,R-L,rh)}}
      left.forEach(function(r,j){
        var yy=y0+j*rh;
        cell(0,r.cl,yy);cell(1,r.inv,yy);cell(2,r.ra?fmtC(r.ra):'',yy,{b:1});cell(3,r.rd,yy);cell(4,r.pl,yy);cell(5,r.py,yy);
        if(r.nt)notes[j]=(notes[j]?notes[j]+' / ':'')+r.nt;
      });
      right.forEach(function(r,j){
        var yy=y0+j*rh;
        cell(6,r.ea?fmtC(r.ea):'',yy,{b:1});cell(7,r.ed,yy);
        if(r.nt)notes[j]=(notes[j]?notes[j]+' / ':'')+r.nt;
      });
      Object.keys(notes).forEach(function(j){cell(9,notes[j],y0+(+j)*rh)});
      cell(8,dmy(d.d),y0);
      for(i=0;i<5;i++){var yy=y0+(s0+i)*rh;
        if(i===4){g.fillStyle='#CFE3F0';g.fillRect(xs[3][0]-xs[3][1],yy,xs[3][1]+xs[2][1],rh)}
        cell(3,LINES[i],yy,{b:1});cell(2,fmtC(v[i]),yy,{b:1});
      }
      g.strokeStyle=CB;g.lineWidth=.8;
      for(i=0;i<=H+1;i++){g.beginPath();g.moveTo(L,y+i*rh);g.lineTo(R,y+i*rh);g.stroke()}
      g.strokeRect(L,y,R-L,bh);
      xs.forEach(function(c){g.beginPath();g.moveTo(c[0]-c[1],y);g.lineTo(c[0]-c[1],y+bh);g.stroke()});
      y+=bh+10;rh=rh0;
    }
    newPage();
    M.days.forEach(block);
    /* month summary (kept together on one page) */
    var sh=6*rh+10;if(y+sh>BOT&&y>TOP)newPage();
    var sw=230,sx=R,sy=y;
    g.fillStyle=C1;g.fillRect(sx-sw,sy,sw,rh);tx(g,'ملخص '+M.monthText,sx-sw/2,sy+rh*.68,10,{b:1,a:'center',c:'#fff'});
    var ml=['رصيد أول الشهر','إجمالي الإيرادات','إجمالي المصروفات','صافي الشهر','الرصيد المرحل آخر الشهر'],mv=[M.open,M.rev,M.exp,M.net,M.close];
    for(i=0;i<5;i++){var ry=sy+rh*(i+1);if(i%2){g.fillStyle=C2;g.fillRect(sx-sw,ry,sw,rh)}
      if(i===4){g.fillStyle='#CFE3F0';g.fillRect(sx-sw,ry,sw,rh)}
      tx(g,ml[i],sx-8,ry+rh*.68,9.5,{b:1,c:CT});tx(g,fmtC(mv[i]),sx-sw+8,ry+rh*.68,9.5,{b:1,a:'left',c:CT});}
    g.strokeStyle=CB;g.lineWidth=.8;g.strokeRect(sx-sw,sy,sw,rh*6);
    for(i=1;i<6;i++){g.beginPath();g.moveTo(sx-sw,sy+i*rh);g.lineTo(sx,sy+i*rh);g.stroke()}
    cvs.forEach(function(cv,k){var gg=cv.getContext('2d');tx(gg,'صفحة '+(k+1)+' من '+cvs.length,PW/2,PH-22,9,{a:'center',c:'#555'})});
    var jpgs=cvs.map(function(cv){
      var s=atob(cv.toDataURL('image/jpeg',.92).split(',')[1]),a=new Uint8Array(s.length);for(var q=0;q<s.length;q++)a[q]=s.charCodeAt(q);
      return{a:a,w:cv.width,h:cv.height};
    });
    return assemble(jpgs,PW,PH);
  }
  function assemble(jpgs,PW,PH){
    var parts=[],off=0,xr=[],en=new TextEncoder(),i;
    function put(v){var b=typeof v==='string'?en.encode(v):v;parts.push(b);off+=b.length}
    function obj(n,d,st){xr[n]=off;put(n+' 0 obj\n'+d+'\n');if(st){put('stream\n');put(st);put('\nendstream\n')}put('endobj\n')}
    var n=jpgs.length,kids=[];for(i=0;i<n;i++)kids.push((3+3*i)+' 0 R');
    put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Count '+n+'/Kids['+kids.join(' ')+']>>');
    var cs='q '+PW+' 0 0 '+PH+' 0 0 cm /I Do Q';
    jpgs.forEach(function(j,k){
      obj(3+3*k,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</I '+(5+3*k)+' 0 R>>>>/Contents '+(4+3*k)+' 0 R>>');
      obj(4+3*k,'<</Length '+cs.length+'>>',cs);
      obj(5+3*k,'<</Type/XObject/Subtype/Image/Width '+j.w+'/Height '+j.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.a.length+'>>',j.a);
    });
    var sx=off,total=3+3*n;put('xref\n0 '+total+'\n0000000000 65535 f \n');for(i=1;i<total;i++)put(('000000000'+xr[i]).slice(-10)+' 00000 n \n');
    put('trailer\n<</Size '+total+'/Root 1 0 R>>\nstartxref\n'+sx+'\n%%EOF\n');
    var out=new Uint8Array(off),pp=0;parts.forEach(function(b){out.set(b,pp);pp+=b.length});return out;
  }
  function model(){
    var bk=book(),ym=curMonth(),mv=monthOf(calc(bk),bk,ym);
    return{branch:S.cur,monthText:monthName(ym),days:mv.days,open:mv.open,rev:mv.rev,exp:mv.exp,net:mv.net,close:mv.close,file:'دفتر يومية '+S.cur+' '+monthName(ym)};
  }
  function b64(a){var s='';for(var i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)}
  function exportAs(kind){
    var M=model();
    if(!M.days.length){msg('مفيش حركات في الشهر ده',true);return}
    try{
      var out=pdfOut(M),nm=M.file.replace(/[\\\/:*?"<>|]/g,' ').replace(/\s+/g,' ').trim()+'.pdf';
      if(kind==='print'){QPRINT(nm,out);msg('جاري فتح الطباعة...')}
      else if(kind==='share'){QSHARE(nm,out);msg('جاري فتح المشاركة...')}
      else if(window.Android&&Android.save){Android.save(nm,b64(out));msg('جاري الحفظ...')}
      else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));a.download=nm;a.click();msg('اتحفظ')}
    }catch(e){msg('حصل خطأ: '+e.message,true)}
  }

  /* ---- wiring ---- */
  function init(){
    if(ready)return;ready=true;load();
    $('dbmon').value=today().slice(0,7);
    $('dbbr').onchange=function(){S.cur=this.value;save();closeForm();render()};
    $('dbtabs').onclick=function(e){var b=e.target.closest&&e.target.closest('button[data-br]');if(!b)return;S.cur=b.getAttribute('data-br');save();closeForm();render()};
    $('dbmon').onchange=function(){render()};
    function shift(n){var a=curMonth().split('-'),d=new Date(+a[0],+a[1]-1+n,1);$('dbmon').value=d.getFullYear()+'-'+p2(d.getMonth()+1);render()}
    $('dbprev').onclick=function(){shift(-1)};$('dbnext').onclick=function(){shift(1)};
    $('dbtoggle').onclick=function(){var anyClosed=lastDays.some(function(d){return!openD[d.d]});lastDays.forEach(function(d){if(anyClosed)openD[d.d]=true;else delete openD[d.d]});render()};
    $('dbfabb').onclick=function(){$('dbfabm').hidden=!$('dbfabm').hidden};
    $('dbopen').onchange=function(){
      var c=toCents(this.value);if(Number.isNaN(c)){msg('رصيد أول المدة مش رقم صح',true);return}
      msg('');book().open=c;save();render();
    };
    ['db_pl','db_py'].forEach(function(id){$(id).onchange=function(){$(id+'x').hidden=this.value!=='__new__'}});
    $('dbnewr').onclick=function(){openForm(null,'r')};$('dbnewe').onclick=function(){openForm(null,'e')};
    $('dbfcancel').onclick=closeForm;$('dbfsave').onclick=saveForm;
    $('dbcam').onchange=function(){pick(this)};$('dbgal').onchange=function(){pick(this)};
    $('dbph').onclick=function(e){var b=e.target.closest&&e.target.closest('button[data-rm]');if(!b)return;
      var p=fph.splice(+b.getAttribute('data-rm'),1)[0];if(p&&!p.isNew)gone.push(p.id);thumbsForm()};
    $('dbpdf').onclick=function(){exportAs('save')};$('dbprint').onclick=function(){exportAs('print')};$('dbshare').onclick=function(){exportAs('share')};
    $('dblist').onclick=function(e){
      var tg=e.target.closest&&e.target.closest('button[data-tg]');if(tg){var k=tg.getAttribute('data-tg');if(openD[k])delete openD[k];else openD[k]=true;render();return}
      var sr=e.target.closest&&e.target.closest('[data-sel]');if(sr&&!e.target.closest('button,img')){var sid=sr.getAttribute('data-sel');selId=selId===sid?'':sid;delId='';render();return}
      var im=e.target.closest&&e.target.closest('img[data-v]');if(im){viewPhoto(im.getAttribute('data-v'));return}
      var b=e.target.closest&&e.target.closest('button');if(!b)return;
      var id=b.getAttribute('data-ed');
      if(id){var r=null;book().rows.forEach(function(x){if(x.id===id)r=x});if(r)openForm(r);return}
      id=b.getAttribute('data-dl');
      if(id){
        if(delId===id){var bk=book(),gone2=[];bk.rows=bk.rows.filter(function(x){if(x.id===id){gone2=x.ph||[];return false}return true});delId='';save();gone2.forEach(pdel)}else delId=id;
        render();return;
      }
      id=b.getAttribute('data-addr');if(id){openForm(null,'r',id);return}
      id=b.getAttribute('data-adde');if(id){openForm(null,'e',id);return}
      id=b.getAttribute('data-dd');if(id){dedit=id;render();return}
      if(b.hasAttribute('data-dno')){dedit='';render();return}
      id=b.getAttribute('data-dsave');
      if(id){
        var to=$('dbdnew').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(to)){msg('اختار التاريخ الجديد',true);return}
        book().rows.forEach(function(x){if(x.d===id)x.d=to});dedit='';save();
        if(to.slice(0,7)!==curMonth())$('dbmon').value=to.slice(0,7);
        render();
      }
    };
  }
  /* import (from dayimport.js): days = {'yyyy-mm-dd':{open:piasters|null,rows:[{cl,inv,ra,rd,pl,py,ea,ed,nt}]}}.
     A day that is imported again REPLACES that day in the branch (no duplicates). The stated opening balance is used only when
     the branch has nothing before the first imported day. Returns a short report, or null when the branch is unknown. */
  function importDays(branch,days){
    load();var bk=S.books[branch];if(!bk)return null;
    var ks=Object.keys(days).sort(),n=0,rep=0,gone=[],open=null,seq=0;
    var first=ks[0],before=bk.rows.some(function(r){return r.d<first});
    if(!before&&days[first]&&days[first].open!=null){bk.open=days[first].open;open=bk.open}
    ks.forEach(function(k){
      var had=false;bk.rows=bk.rows.filter(function(r){if(r.d===k){had=true;(r.ph||[]).forEach(function(x){gone.push(x)});return false}return true});
      if(had)rep++;
      days[k].rows.forEach(function(r){
        var id='i'+Date.now().toString(36)+(seq++).toString(36)+Math.random().toString(36).slice(2,5);
        bk.rows.push({id:id,d:k,cl:r.cl||'',inv:r.inv||'',ra:r.ra||0,rd:r.rd||'',pl:r.pl||'',py:r.py||'',ea:r.ea||0,ed:r.ed||'',nt:r.nt||'',ph:[]});n++;
      });
    });
    save();gone.forEach(pdel);if(S.cur===branch)render();
    return{days:ks.length,rows:n,replaced:rep,open:open};
  }
  function onShow(){init();load();render()}
  return{isCash:isCash,init:init,onShow:onShow,importDays:importDays,exportPhotos:exportPhotos,importPhotos:importPhotos,_toCents:toCents,_fmt:fmtC,_calc:calc,_monthOf:monthOf,_pdf:pdfOut,_model:model,_data:function(){return S},_reload:function(){load();render()}};
})();
