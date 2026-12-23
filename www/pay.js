/* Profile (people + photo + theme) and Payroll (salary, advances, statistics, Word/Excel/PDF records).
   Data (never deleted unless the user confirms): localStorage 'persons' (list), 'person' (active id), 'pay' ({payments, advances}), 'pal' (colour theme).
   All of them are inside the backup file (see menu.js KEYS). */
var PAY=(function(){
  var $=function(i){return document.getElementById(i)};
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var WEEKS=['الأسبوع الأول','الأسبوع الثاني','الأسبوع الثالث','الأسبوع الرابع','الأسبوع الخامس'];
  var PALS=[['','#0b5cad','أزرق'],['green','#1b7f4b','أخضر'],['orange','#c2570c','برتقالي'],['purple','#6c3fb5','بنفسجي'],['rose','#c2255c','وردي'],['gray','#455a64','رمادي']];
  var P=[],cur='',D={payments:[],advances:[]};

  /* ---------- storage ---------- */
  function jget(k,def){try{var v=JSON.parse(localStorage.getItem(k));return v==null?def:v}catch(e){return def}}
  function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function uname(){var u='';try{u=localStorage.getItem('username')||''}catch(e){}return u}
  function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
  function load(){
    P=jget('persons',[]);if(!Array.isArray(P))P=[];
    P=P.filter(function(p){return p&&p.id});
    var mig=false;P.forEach(function(p){if(p.payType==='split'){p.payType='weekly';mig=true}});if(mig)jset('persons',P);
    if(P.length>1)P=[P[0]];                 /* one person only (the app user) */
    if(!P.length)P=[{id:'me',name:'',job:'',phone:'',photo:'',payType:'monthly',salary:'',start:''}];
    if(!P[0].name)P[0].name=uname();
    cur='';try{cur=localStorage.getItem('person')||''}catch(e){}
    if(!person(cur))cur=P[0].id;
    D=jget('pay',{});D.payments=Array.isArray(D.payments)?D.payments:[];D.advances=Array.isArray(D.advances)?D.advances:[];
  }
  /* pay-day reminder (weekly-paid people only): a daily 2pm alarm that fires only on the chosen pay day (the app skips the days in "off") */
  function thuReminder(){
    try{
      var w=P.filter(function(x){return x.payType==='weekly'});
      if(window.ATT&&ATT.setExtra){
        if(!w.length){ATT.setExtra([]);return}
        var wd=(w[0].payDay===undefined||w[0].payDay===''?4:+w[0].payDay)||0,off=[1,2,3,4,5,6,7].filter(function(d){return d!==wd+1});
        ATT.setExtra([{id:3,hour:14,min:0,text:'النهارده يوم القبض ('+DAYN[wd]+') — سجّلت قبضك ولا لسه؟',off:off}]);
      }
    }catch(e){}
  }
  function savePersons(){jset('persons',P);try{localStorage.setItem('person',cur)}catch(e){}thuReminder()}
  function savePay(){jset('pay',D)}
  function person(id){for(var i=0;i<P.length;i++)if(P[i].id===id)return P[i];return null}
  function me(){return person(cur)||P[0]}
  function weeklyLike(p){return p.payType==='weekly'}
  function typeName(p){return p.payType==='weekly'?'أسبوعي':'شهري'}

  /* ---------- small helpers ---------- */
  function p2(n){return(n<10?'0':'')+n}
  function todayIso(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  function ymOf(iso){return String(iso||'').slice(0,7)}
  function ymNow(){return todayIso().slice(0,7)}
  function addM(ym,n){var y=+ym.slice(0,4),m=+ym.slice(5,7)-1+n;y+=Math.floor(m/12);m=((m%12)+12)%12;return y+'-'+p2(m+1)}
  function dmy(iso){var a=String(iso||'').split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:''}
  function monthName(ym){return MONTHS[+ym.slice(5,7)-1]+' '+ym.slice(0,4)}
  function r2(n){return Math.round(n*100)/100}
  function fmt(n){n=r2(n||0);var s=Math.abs(n)%1?n.toFixed(2):String(Math.round(n));return s.replace(/\B(?=(\d{3})+(?!\d))/g,',')}
  function amountOf(el){var v=num(el.value);return v===null||Number.isNaN(v)?null:v}
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  /* a month has as many weeks as it has Thursdays (4 or 5); a date belongs to the first Thursday on or after it */
  /* the pay day is chosen in حسابي (default Thursday); the number of those days in a month = its weeks */
  function payWd(){var p=P&&P.length?me():null,v=p&&p.payDay;return v===undefined||v===''||v===null?4:(+v||0)}
  var DAYN=['الأحد','الإثنين','الثلاثاء','الأربع','الخميس','الجمعة','السبت'];
  function thursdays(ym){var y=+ym.slice(0,4),m=+ym.slice(5,7),n=new Date(y,m,0).getDate(),r=[],wd=payWd();for(var d=1;d<=n;d++)if(new Date(y,m-1,d).getDay()===wd)r.push(d);return r}
  function weeksIn(ym){return thursdays(ym).length}
  /* the salary in حسابي is ALWAYS the monthly total. A weekly person takes any amount each week (the last week takes what is left), so nothing is split or fixed per week */
  function weekOf(iso){var t=thursdays(ymOf(iso)),d=+String(iso).slice(8,10)||1;for(var i=0;i<t.length;i++)if(d<=t[i])return i+1;return t.length}
  /* first month that has data (first payment or advance), else this month: nothing older is listed anywhere */
  function firstYm(){var f=ymNow();mine(D.payments).forEach(function(x){if(x.ym&&x.ym<f)f=x.ym});mine(D.advances).forEach(function(a){var y=ymOf(a.date);if(y<f)f=y});return f}
  function cutMonth(ym){var t=0;mine(D.payments).forEach(function(x){if(x.ym===ym)t+=+x.cut||0});return r2(t)}
  function bonusMonth(ym){var t=0;mine(D.payments).forEach(function(x){if(x.ym===ym)t+=+x.bonus||0});return r2(t)}
  function got(x){return (+x.amt||0)+(+x.bonus||0)}   /* money really received = salary part + bonus */
  function noteOf(x){var t=x.note||'';if(+x.bonus)t+=(t?' — ':'')+'زيادة '+fmt(+x.bonus);if(+x.cut)t+=(t?' — ':'')+'خصم '+fmt(+x.cut);return t}
  function monthOpts(sel,blank){
    var cur=sel.value,h=blank?'<option value="">سنة كاملة</option>':'',m=firstYm(),end=addM(ymNow(),3);
    if(cur&&cur<m)m=cur;
    for(var g=0;m<=end&&g<80;g++,m=addM(m,1)){var ym=m,mm=+ym.slice(5,7);h+='<option value="'+ym+'">'+MONTHS[mm-1]+' '+ym.slice(0,4)+' — '+weeksIn(ym)+' أسابيع</option>'}
    sel.innerHTML=h;sel.value=cur;if(sel.value!==cur)sel.value=blank?'':ymNow();
  }
  function weekOpts(){
    var ym=$('rmonth').value||ymNow(),t=thursdays(ym),old=$('rweek').value,h='';
    for(var i=0;i<t.length;i++)h+='<option value="'+(i+1)+'">'+WEEKS[i]+' ('+DAYN[payWd()]+' '+t[i]+')</option>';
    $('rweek').innerHTML=h;$('rweek').value=+old<=t.length&&+old>0?old:'1';
  }
  function mine(list){return list.filter(function(x){return x.pid===cur})}

  /* ---------- advances: monthly deduction schedule ---------- */
  function advParts(a){
    var n=Math.max(1,parseInt(a.months,10)||1),part=r2(a.amt/n),o={},start=ymOf(a.date),sum=0;
    for(var i=0;i<n;i++){var v=i===n-1?r2(a.amt-sum):part;sum+=v;o[addM(start,i)]=v}
    return o;
  }
  /* deductions per month, never more than the monthly salary: the extra moves to the next month(s) */
  function dedPlan(){
    var raw={},sal=+me().salary||0;
    mine(D.advances).forEach(function(a){var pr=advParts(a);Object.keys(pr).forEach(function(k){raw[k]=(raw[k]||0)+pr[k]})});
    var ks=Object.keys(raw).sort(),out={},carry=0;if(!ks.length)return out;
    var m=ks[0],last=ks[ks.length-1],guard=0;
    while((m<=last||carry>0.004)&&guard++<600){var want=r2((raw[m]||0)+carry),d=sal>0?Math.min(want,sal):want;out[m]=r2(d);carry=r2(want-d);m=addM(m,1)}
    return out;
  }
  function dedMonth(ym){return dedPlan()[ym]||0}
  function advState(a){
    var parts=advParts(a),now=ymNow(),ded=0,last='';
    Object.keys(parts).sort().forEach(function(k){last=k;if(k<=now)ded+=parts[k]});
    return{ded:r2(ded),rest:r2(a.amt-ded),last:last,done:r2(a.amt-ded)<=0};
  }

  /* ---------- avatar ---------- */
  function setAvatar(el,p){
    if(!el)return;
    if(p&&p.photo){el.style.backgroundImage='url('+p.photo+')';el.textContent=''}
    else{el.style.backgroundImage='';el.textContent=p&&p.name?p.name.trim().charAt(0):'+'}
  }
  function chrome(){}
  function photoFrom(file,done){
    var r=new FileReader();
    r.onload=function(){
      var im=new Image();
      im.onload=function(){
        var s=Math.min(1,256/Math.max(im.width,im.height)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);done(c.toDataURL('image/jpeg',.82));
      };
      im.onerror=function(){done(null)};im.src=r.result;
    };
    r.onerror=function(){done(null)};r.readAsDataURL(file);
  }

  /* ---------- profile screen ---------- */
  function pmsg(t,bad){$('pmsg').style.color=bad?'var(--dng)':'var(--ok)';$('pmsg').textContent=t}
  function renderProfile(){
    var p=me(),h='';
    setAvatar($('pphoto'),p);
    $('phname').textContent=p.name||'اكتب اسمك';$('phjob').textContent=p.job||'';$('pname').value=p.name||'';$('pjob').value=p.job||'';$('pphone').value=p.phone||'';
    $('ptype').value=p.payType==='weekly'?'weekly':'monthly';$('ppayday').value=String(p.payDay===undefined||p.payDay===''?4:p.payDay);$('pdaybox').hidden=p.payType!=='weekly';$('psalary').value=p.salary||'';$('pstart').value=p.start||'';
    renderSummary();renderPals();
  }
  function renderSummary(){
    var p=me(),y=String(new Date().getFullYear()),pays=mine(D.payments),tot=0;
    pays.forEach(function(x){if(x.date.slice(0,4)===y)tot+=got(x)});
    var rest=0;mine(D.advances).forEach(function(a){rest+=advState(a).rest});
    var h='<div class="phead"><b>ملخص سريع</b>'+QUI.eyeBtn()+'</div><div class="tiles">';
    function kv(k,v){h+='<div class="card kv"><small>'+k+'</small><b>'+v+'</b></div>'}
    kv('الراتب ('+typeName(p)+')',p.salary?fmt(+p.salary)+' جنيه':'—');
    kv('اتقبض في '+y,fmt(tot)+' جنيه');
    kv('سلف متبقية',fmt(rest)+' جنيه');
    if(p.id===P[0].id&&window.ATT&&ATT.state()){
      var n=new Date(),M=ATT.month(n.getFullYear(),n.getMonth());
      kv('حضور الشهر',M.t.present+' يوم<small>غياب '+M.t.absent+'، تأخير '+M.t.late+'</small>');
    }
    $('psum').innerHTML=h+'</div>';QUI.applyBlur();
  }
  function renderPals(){
    var now='';try{now=localStorage.getItem('pal')||''}catch(e){}
    $('pals').innerHTML=PALS.map(function(x){return'<button class="pal'+(x[0]===now?' on':'')+'" data-pal="'+x[0]+'" style="background:'+x[1]+'" aria-label="'+x[2]+'" title="'+x[2]+'"></button>'}).join('');
  }
  function applyPal(v){
    try{if(v)localStorage.setItem('pal',v);else localStorage.removeItem('pal')}catch(e){}
    if(v)document.documentElement.setAttribute('data-pal',v);else document.documentElement.removeAttribute('data-pal');
    renderPals();
  }
  function saveProfile(){
    var p=me();
    p.name=$('pname').value.trim();p.job=$('pjob').value.trim();p.phone=$('pphone').value.trim();
    p.payType=$('ptype').value==='weekly'?'weekly':'monthly';p.payDay=+$('ppayday').value;$('pdaybox').hidden=p.payType!=='weekly';
    var s=num($('psalary').value);p.salary=s===null||Number.isNaN(s)?'':String(s);p.start=$('pstart').value||'';
    savePersons();
    if(p.id===P[0].id&&p.name){try{localStorage.setItem('username',p.name)}catch(e){}if(window.ATT)ATT.setName(p.name);}
    $('phname').textContent=p.name||'اكتب اسمك';$('phjob').textContent=p.job||'';chrome();renderSummary();pmsg('اتحفظ');
  }
  function initProfile(){
    ['pname','pjob','pphone','ptype','ppayday','psalary','pstart'].forEach(function(i){$(i).onchange=saveProfile});
    function pick(inp){
      var f=inp.files&&inp.files[0];if(!f)return;
      photoFrom(f,function(url){inp.value='';if(!url)return pmsg('مقدرتش أقرأ الصورة',true);me().photo=url;savePersons();renderProfile();chrome();pmsg('اتحفظت الصورة')});
    }
    $('pfile').onchange=function(){pick(this)};$('pcam').onchange=function(){pick(this)};
    $('pphotodel').onclick=function(){me().photo='';savePersons();renderProfile();chrome()};
    $('pals').onclick=function(e){var b=e.target.closest&&e.target.closest('.pal');if(b)applyPal(b.getAttribute('data-pal'))};
  }

  /* ---------- payroll screen ---------- */
  var years=[];
  function yearList(){
    var set={};set[String(new Date().getFullYear())]=1;
    mine(D.payments).concat(mine(D.advances)).forEach(function(x){set[x.date.slice(0,4)]=1});
    return Object.keys(set).sort().reverse();
  }
  function selYear(){var v=$('ryear').value;return v||String(new Date().getFullYear())}
  function fillSelects(){
    $('rperson').innerHTML=P.map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.name||'شخص')+'</option>'}).join('');$('rperson').value=cur;
    var old=$('ryear').value;years=yearList();
    $('ryear').innerHTML='<option value="all">كل السنين</option>'+years.map(function(y){return'<option value="'+y+'">'+y+'</option>'}).join('');
    $('ryear').value=old&&(old==='all'||years.indexOf(old)>=0)?old:years[0];
  }
  function inYear(x){var y=$('ryear').value;return y==='all'||x.date.slice(0,4)===y}
  /* tap the tag next to the name: "بتقبض إزاي؟" weekly / monthly */
  function askType(){
    var cur0=me().payType==='weekly'?'weekly':'monthly',o=document.createElement('div');o.id='plock';
    o.innerHTML='<div class="card"><b>بتقبض إزاي؟</b><button class="main" data-t="weekly" style="margin:8px 0">'+(cur0==='weekly'?'✓ ':'')+'أسبوعي</button><button class="main" data-t="monthly" style="margin:8px 0">'+(cur0==='monthly'?'✓ ':'')+'شهري</button><button id="ptno">إلغاء</button></div>';
    document.body.appendChild(o);
    o.onclick=function(e){
      var t=e.target.getAttribute&&e.target.getAttribute('data-t');
      if(e.target.id==='ptno'||e.target===o){o.remove();return}
      if(!t)return;
      $('ptype').value=t;saveProfile();thuReminder();o.remove();renderPayroll();resetForm();
    };
  }
  function renderHead(){
    var p=me(),weekly=p.payType==='weekly',sal=+p.salary||0,nowYm=ymNow(),ded=dedMonth(nowYm);
    var h='<div class="phead"><div class="avatar" id="rav"></div><div><b>'+esc(p.name||'الشخص')+'</b> <button type="button" class="tag tgl" id="ptag">'+typeName(p)+' ▾</button></div>'+QUI.eyeBtn()+'</div>';
    function kv(k,v){h+='<div class="kv"><span>'+k+'</span><b>'+v+'</b></div>'}
    kv('الراتب الشهري',sal?fmt(sal)+' جنيه':'لسه ما اتحددش (من حسابي)');
    kv('خصم السلف الشهر ده',fmt(ded)+' جنيه','adv');
    var cutM=cutMonth(nowYm),bonM=bonusMonth(nowYm);
    if(cutM)kv('خصم الشهر ده','-'+fmt(cutM)+' جنيه','adv');
    if(bonM)kv('زيادة / هدية الشهر ده','+'+fmt(bonM)+' جنيه','bon');
    if(weekly){var wk=weekOf(todayIso()),got=mine(D.payments).some(function(x){return x.ym===nowYm&&x.week===wk});kv('الأسبوع الحالي ('+WEEKS[wk-1]+')',got?'اتقبض ✓':'لسه');}
    else{var got2=mine(D.payments).some(function(x){return x.ym===nowYm});kv('راتب '+monthName(nowYm),got2?'اتقبض ✓':'لسه — الصافي '+fmt(Math.max(0,sal-ded))+' جنيه')}
    if(sal){
      var due=sal,net=Math.max(0,due-ded-cutM),paid=0;
      mine(D.payments).forEach(function(x){if(x.ym===nowYm)paid+=x.amt});
      var rem=Math.max(0,r2(net-paid)),extra=Math.max(0,r2(paid-net)),pct=net>0?Math.max(0,Math.min(100,Math.round(paid/net*100))):100,st=rem===0?'ok':(paid>0?'mid':'bad');
      h='<div class="hero '+st+'">'+h+'<div class="hl">المتبقي من راتب '+monthName(nowYm)+(weekly?' ('+weeksIn(nowYm)+' أسابيع)':'')+'</div><div class="big" dir="ltr"><b class="rem">'+fmt(rem)+'</b> <small>جنيه</small></div>'
        +'<div class="bar"><i style="width:'+pct+'%"></i></div><div class="hs"><span>اتقبض '+fmt(r2(paid))+' من '+fmt(net)+(ded?' (بعد السلف)':'')+'</span><span class="chip">'+(rem>0?(paid>0?'جاري':'لسه'):(extra>0?'زيادة '+fmt(extra):'خلص ✓'))+'</span></div></div>';
    }else h='<div class="hero mid">'+h+'</div>';
    $('rhead').innerHTML=h;setAvatar($('rav'),p);QUI.applyBlur();$('ptag').onclick=askType;
  }
  function suggest(){
    var p=me(),sal=+p.salary||0,ym=($('rmonth').value||ymNow());
    var paidM=0;mine(D.payments).forEach(function(x){if(x.ym===ym)paidM+=x.amt});
    var v=p.payType==='weekly'?0:Math.max(0,sal-dedMonth(ym)-cutMonth(ym)); /* weekly: he types the amount of the week himself */
    $('ramt').value=sal&&v>0?String(r2(v)):'';
    $('rhint').innerHTML=hintHtml(p,ym,sal);
  }
  function resetForm(){
    var p=me(),weekly=weeklyLike(p);
    monthOpts($('rmonth'));monthOpts($('xmonth'),true);$('rdate').value=todayIso();$('rmonth').value=ymNow();weekOpts();$('rweek').value=String(weekOf(todayIso()));$('rnote').value='';$('rbonus').value='';$('rcut').value='';$('rmorebox').hidden=true;$('rmore').textContent='▾ زيادة / خصم / ملاحظات';
    $('rper2').hidden=!weekly;suggest();
    $('sdate').value=todayIso();$('samt').value='';$('sreason').value='';
    $('xkind').value='pay';updExport();
    $('xmonth').value=ymNow();
  }
  function updExport(){var weekly=weeklyLike(me()),adv=$('xkind').value==='adv',show=weekly||adv;$('xmonth').hidden=!show;$('xmlab').hidden=!show;$('xmlab').textContent=adv?'الشهر (سجل السلف لشهر واحد)':'الشهر (سيبه فاضي لسنة كاملة)'}
  function renderList(){
    var list=mine(D.payments).filter(inYear).sort(function(a,b){return a.date<b.date?1:-1}),h='',tot=0;
    list.forEach(function(x){
      tot+=got(x);
      h+='<div class="wrow"><span>'+dmy(x.date)+'</span><b>'+fmt(got(x))+'</b><span>'+(x.week||'—')+'</span><span class="wn">'+esc(noteOf(x))+'</span><button class="x" data-del="'+esc(x.id)+'" aria-label="مسح">✕</button></div>';
    });
    $('rlist').innerHTML=h?'<div class="wrow wh"><span>التاريخ</span><span>المبلغ</span><span>الأسبوع</span><span>ملاحظات</span><span></span></div>'+h+'<div class="kv"><span>الإجمالي</span><b>'+fmt(tot)+' جنيه</b></div>':'<p style="font-size:14px;margin:6px 0">لسه ما فيش قبض مسجل'+($('ryear').value==='all'?'':' في السنة دي')+'.</p>';
  }
  function hintHtml(p,ym,sal){
    if(!sal)return 'حدد الراتب الشهري من حسابي';
    var weekly=p.payType==='weekly',n=weeksIn(ym),ded=dedMonth(ym),total=sal,cutM=cutMonth(ym),bonM=bonusMonth(ym),net=Math.max(0,r2(total-ded-cutM)),paid=0,rows=[];
    mine(D.payments).forEach(function(x){if(x.ym===ym)paid+=x.amt});
    function kv(a,b,c){rows.push('<div class="kv"><span>'+a+'</span><b'+(c?' class="'+c+'"':'')+'>'+b+'</b></div>')}
    kv('الراتب الشهري',fmt(sal)+' جنيه');
    if(ded)kv('خصم السلف',fmt(ded)+' جنيه');
    if(cutM)kv('خصم',fmt(cutM)+' جنيه');
    if(bonM)kv('زيادة / هدية (فوق الراتب)','+'+fmt(bonM)+' جنيه','bon');
    kv('الصافي',fmt(net)+' جنيه');kv('اتقبض',fmt(r2(paid))+' جنيه');
    var rest=r2(net-paid);kv('فاضل',rest>0?fmt(rest)+' جنيه':rest<0?'زيادة '+fmt(-rest)+' جنيه':'خلص ✓',rest<0?'neg':'');
    if(weekly){var wn=0;mine(D.payments).forEach(function(x){if(x.ym===ym)wn++});kv('عدد مرات القبض في الشهر',wn+' (من '+n+' أسابيع)')}
    return rows.join('');
  }
  function renderAdv(){
    var h='',nm=ymNow(),open=!$('sbody').hidden;
    var has=mine(D.advances).length;
    $('slab').textContent=(open?'▴ ':'▾ ')+(has?'السلف — الشهر ده: '+fmt(dedMonth(nm))+' جنيه':'السلف — مفيش سلفة (اضغط لو أخدت سلفة)');
    $('advcard').hidden=false;
    mine(D.advances).sort(function(a,b){return a.date<b.date?1:-1}).forEach(function(a){
      var st=advState(a),n=Math.max(1,parseInt(a.months,10)||1);
      h+='<div class="prow"><div><b>'+fmt(a.amt)+' جنيه</b> — '+dmy(a.date)+'<small>'+(a.reason?esc(a.reason)+' — ':'')+(n>1?'على '+n+' شهور ('+fmt(r2(a.amt/n))+' في الشهر)':'مرة واحدة')+' — '+(st.done?'اتخصمت بالكامل':'اتخصم '+fmt(st.ded)+'، متبقي '+fmt(st.rest))+'</small></div><button class="x" data-sdel="'+esc(a.id)+'" aria-label="مسح">✕</button></div>';
    });
    $('slist').innerHTML=h||'<p style="font-size:14px;margin:6px 0">مفيش سلف متسجلة.</p>';
  }
  /* last 12 months of the selected person: due (after advances), received, remaining, and the change vs the month before */
  function renderHist(){
    var pr=me(),sal=+pr.salary||0,weekly=pr.payType==='weekly',now=ymNow(),ms=[],i,m=now;
    var first=firstYm();
    for(i=0;i<12;i++){if(m<first)break;ms.unshift(m);m=addM(m,-1)}
    var rows=[],prev=null,mx=1;
    ms.forEach(function(ym){
      var paid=0;mine(D.payments).forEach(function(x){if(x.ym===ym)paid+=x.amt});
      var due=sal?Math.max(0,sal-dedMonth(ym)-cutMonth(ym)):0;
      rows.push({ym:ym,paid:r2(paid),due:r2(due)});if(paid>mx)mx=paid;if(due>mx)mx=due;
    });
    if(!rows.some(function(r){return r.paid>0})){$('rhist').innerHTML='<p style="font-size:14px">لسه مفيش قبض متسجل.</p>';return}
    var h='';
    rows.slice().reverse().forEach(function(r,k,arr){
      var before=arr[k+1],d=before?r2(r.paid-before.paid):0,rest=r2(r.due-r.paid);
      h+='<div class="hm"><div class="hmt"><b>'+monthName(r.ym)+'</b><span>'+fmt(r.paid)+' / '+fmt(r.due)+'</span></div><div class="bar"><i style="width:'+Math.round(r.paid/mx*100)+'%"></i></div><small>'
        +(rest>0&&r.ym<now?'ناقص '+fmt(rest):rest>0?'فاضل '+fmt(rest):'مكتمل ✓')+(before&&d?' — '+(d>0?'▲ ':'▼ ')+fmt(Math.abs(d))+' عن الشهر اللي قبله':'')+'</small></div>';
    });
    $('rhist').innerHTML=h;
  }
  function renderStats(){
    var y=$('ryear').value,pays=mine(D.payments).filter(inYear),tot=0,mx=0,byM={};
    pays.forEach(function(x){tot+=got(x);if(got(x)>mx)mx=got(x);byM[x.ym]=(byM[x.ym]||0)+got(x)});
    var advs=mine(D.advances).filter(inYear),taken=0,rest=0,dedYear=0;
    advs.forEach(function(a){taken+=a.amt});
    mine(D.advances).forEach(function(a){var st=advState(a);rest+=st.rest;var pr=advParts(a);Object.keys(pr).forEach(function(k){if(k<=ymNow()&&(y==='all'||k.slice(0,4)===y))dedYear+=pr[k]})});
    var bestM='—',bv=0;Object.keys(byM).sort().forEach(function(k){if(byM[k]>bv){bv=byM[k];bestM=MONTHS[+k.slice(5,7)-1]+' '+k.slice(0,4)}});
    var label=y==='all'?'كل السنين':y;
    $('rstats').innerHTML='<div class="sgrid"><div><b>'+fmt(tot)+'</b>اتقبض ('+label+')</div><div><b>'+pays.length+'</b>عدد مرات القبض</div><div><b>'+fmt(pays.length?tot/pays.length:0)+'</b>متوسط المرة</div><div><b>'+fmt(mx)+'</b>أعلى قبض</div><div><b>'+fmt(taken)+'</b>سلف اتاخدت</div><div><b>'+fmt(dedYear)+'</b>سلف اتخصمت</div><div><b>'+fmt(rest)+'</b>سلف متبقية (الكل)</div><div><b>'+bestM+'</b>أعلى شهر</div></div>';
    var yy=y==='all'?String(new Date().getFullYear()):y,h='',top=0,i;
    for(i=0;i<12;i++){var v=byM[yy+'-'+p2(i+1)]||0;if(v>top)top=v}
    var fy=firstYm();
    for(i=0;i<12;i++){var k=yy+'-'+p2(i+1),val=byM[k]||0;if(k<fy)continue;h+='<div title="'+MONTHS[i]+'"><span>'+(val?fmt(val):'')+'</span><i style="height:'+(top?Math.round(val/top*85):0)+'%"></i><span>'+(i+1)+'</span></div>'}
    $('rchart').innerHTML=h;
    if(y==='all'){
      var byY={};mine(D.payments).forEach(function(x){byY[x.date.slice(0,4)]=(byY[x.date.slice(0,4)]||0)+x.amt});
      var rows='';Object.keys(byY).sort().reverse().forEach(function(k){rows+='<div class="kv"><span>'+k+'</span><b>'+fmt(byY[k])+' جنيه</b></div>'});
      $('rstats').insertAdjacentHTML('beforeend','<div style="margin-top:8px">'+rows+'</div>');
    }
  }
  /* one dot per week of this month: green = received, ring = this week; tap a dot to fill the form for that week */
  function renderDots(){
    var box=$('wdots'),p=me(),ym=ymNow();
    if(!weeklyLike(p)){box.innerHTML='';$('rquick').hidden=true;return}
    var t=thursdays(ym),cur=weekOf(todayIso()),h='<small>'+DAYN[payWd()]+' كل أسبوع — الشهر ده '+t.length+' أسابيع</small>';
    for(var i=1;i<=t.length;i++){
      var got=mine(D.payments).some(function(x){return x.ym===ym&&x.week===i});
      h+='<button type="button" data-w="'+i+'" class="'+(got?'got ':'')+(i===cur?'cur':'')+'" aria-label="'+WEEKS[i-1]+(got?' اتقبض':'')+'">'+i+'</button>';
    }
    box.innerHTML=h;$('rquick').hidden=false;
    [].forEach.call(box.querySelectorAll('button'),function(b){b.onclick=function(){pickWeek(+b.getAttribute('data-w'))}});
  }
  function pickWeek(w){
    var ym=ymNow(),t=thursdays(ym),d=t[w-1]||1;
    $('rmonth').value=ym;weekOpts();$('rweek').value=String(w);
    $('rdate').value=(w===weekOf(todayIso())?todayIso():ym+'-'+(d<10?'0':'')+d);
    suggest();$('ramt').scrollIntoView({block:'center'});$('ramt').focus();
  }
  /* weekly: suggest what is left of the month divided by the weeks not yet received (he can type any amount) */
  function quickWeek(){
    var p=me(),ym=ymNow(),w=weekOf(todayIso()),sal=+p.salary||0;pickWeek(w);
    var paid=0,left=0,n=weeksIn(ym);mine(D.payments).forEach(function(x){if(x.ym===ym)paid+=x.amt});
    for(var i=1;i<=n;i++)if(!mine(D.payments).some(function(x){return x.ym===ym&&x.week===i}))left++;
    var rem=Math.max(0,r2(sal-dedMonth(ym)-cutMonth(ym)-paid));
    if(sal&&left&&rem>0)$('ramt').value=String(r2(rem/left));
  }
  function renderPayroll(){fillSelects();renderHead();renderDots();renderList();renderAdv();renderStats();renderHist()}
  function rmsg(id,t,bad){var e=$(id);e.style.color=bad?'var(--dng)':'var(--ok)';e.textContent=t}
  function addPayment(){
    var a=amountOf($('ramt')),date=$('rdate').value,ym=$('rmonth').value,bn=amountOf($('rbonus'))||0,ct=amountOf($('rcut'))||0;
    if(!date)return rmsg('rmsg','اختار التاريخ',true);
    if(a===null&&(bn>0||ct>0))a=0;
    if(a===null||a<0||(a===0&&!bn&&!ct)||bn<0||ct<0)return rmsg('rmsg','اكتب المبلغ صح',true);
    if(!ym)ym=ymOf(date);
    var weekly=weeklyLike(me()),wk=weekly?(+$('rweek').value||1):0;
    var dup=mine(D.payments).some(function(x){return x.ym===ym&&x.week===wk});
    var sal=+me().salary||0;
    if(sal){
      var cap=Math.max(0,sal-dedMonth(ym)-cutMonth(ym)-ct),paid=0;
      mine(D.payments).forEach(function(x){if(x.ym===ym)paid+=x.amt});
      if(paid+a>cap+0.005&&!confirm('تنبيه: إجمالي المقبوض '+fmt(paid+a)+' أكبر من '+'المتبقي من راتب الشهر'+' ('+fmt(cap)+'). تسجل برضو؟'))return;
    }
    if(dup&&!confirm('فيه قبض متسجل للفترة دي بالفعل. تسجل قبض تاني؟'))return;
    D.payments.push({id:newId(),pid:cur,date:date,amt:a,bonus:bn,cut:ct,ym:ym,week:wk,note:$('rnote').value.trim()});
    savePay();rmsg('rmsg','اتسجل القبض');renderPayroll();$('rnote').value='';$('rbonus').value='';$('rcut').value='';$('rmorebox').hidden=true;$('rmore').textContent='▾ زيادة / خصم / ملاحظات';suggest();
  }
  function addAdvance(){
    var a=amountOf($('samt')),date=$('sdate').value,m=1;
    if(!date)return rmsg('smsg','اختار التاريخ',true);
    if(a===null||a<=0)return rmsg('smsg','اكتب مبلغ السلفة صح',true);
    D.advances.push({id:newId(),pid:cur,date:date,amt:a,months:m,reason:$('sreason').value.trim()});
    savePay();rmsg('smsg','اتسجلت السلفة');$('samt').value='';$('sreason').value='';renderPayroll();suggest();
  }
  function initPayroll(){
    thuReminder();
    $('rperson').onchange=function(){cur=this.value;savePersons();chrome();renderPayroll();resetForm()};
    $('ryear').onchange=function(){renderList();renderStats()};
    $('rmonth').onchange=function(){weekOpts();suggest()};$('rweek').onchange=suggest;
    $('rdate').onchange=function(){var d=this.value;if(!d)return;monthOpts($('rmonth'));$('rmonth').value=ymOf(d);weekOpts();$('rweek').value=String(weekOf(d));suggest()};
    $('radd').onclick=addPayment;$('sadd').onclick=addAdvance;
    $('rquick').onclick=quickWeek;$('rmore').onclick=function(){var b=$('rmorebox');b.hidden=!b.hidden;this.textContent=(b.hidden?'▾':'▴')+' زيادة / خصم / ملاحظات'};
    $('slab').onclick=function(){$('sbody').hidden=!$('sbody').hidden;renderAdv()};
    $('rlist').onclick=function(e){var id=e.target.getAttribute&&e.target.getAttribute('data-del');if(id&&confirm('تمسح تسجيل القبض ده؟')){D.payments=D.payments.filter(function(x){return x.id!==id});savePay();renderPayroll()}};
    $('slist').onclick=function(e){var id=e.target.getAttribute&&e.target.getAttribute('data-sdel');if(id&&confirm('تمسح السلفة دي؟')){D.advances=D.advances.filter(function(x){return x.id!==id});savePay();renderPayroll();suggest()}};
    $('xkind').onchange=updExport;
    $('xpdf').onclick=function(){exportAs('pdf')};$('xprint').onclick=function(){exportAs('print')};$('xshare').onclick=function(){exportAs('share')};
  }

  /* ---------- report model (same columns as the Word/Excel templates of the branch "راتب") ---------- */
  function model(){
    var p=me(),name=p.name||'—',kind=$('xkind').value,yy=$('ryear').value;if(!yy||yy==='all')yy=String(new Date().getFullYear());
    var rows=[],tot=0,i;
    if(kind==='adv'){
      var am=$('xmonth').value||ymNow();
      var list=mine(D.advances).filter(function(a){return ymOf(a.date)===am}).sort(function(a,b){return a.date<b.date?-1:1});
      list.forEach(function(a,k){var st=advState(a);tot+=a.amt;rows.push([k+1,dmy(a.date),a.amt,a.reason,st.done?'اتخصمت بالكامل':'متبقي '+fmt(st.rest)])});
      while(rows.length<5)rows.push([rows.length+1,'','','','']);
      return{kind:'adv',title:'عالم التبريد — سجل السلف',sub:'سلف شهر واحد',head:[['الشهر',monthName(am)],['الاسم',name]],cols:['م','التاريخ','مبلغ السلفة','البيان / السبب','تم الخصم؟ / ملاحظات'],w:[6,18,18,30,28],rows:rows,amt:2,totalLabel:'إجمالي السلف',total:tot,file:'سجل السلف '+am+' - '+name};
    }
    if(weeklyLike(p)){
      var xm=$('xmonth').value,per=xm?monthName(xm):'سنة '+yy;
      var ps=mine(D.payments).filter(function(x){return xm?x.ym===xm:x.date.slice(0,4)===yy}).sort(function(a,b){return a.date<b.date?-1:1});
      ps.forEach(function(x,k){tot+=x.amt;rows.push([k+1,dmy(x.date),x.amt,x.week||'',noteOf(x)])});
      while(rows.length<5)rows.push([rows.length+1,'','','','']);
      return{kind:'week',title:'سجل القبض الأسبوعي',sub:'عالم التبريد',head:[['الفترة',per],['الاسم',name]],cols:['م','التاريخ','المبلغ','الأسبوع','الملاحظات'],w:[6,20,20,14,40],rows:rows,amt:2,totalLabel:'إجمالي الراتب المستلم',total:tot,file:'سجل القبض الأسبوعي '+(xm||yy)+' - '+name};
    }
    for(i=1;i<=12;i++){
      var ym=yy+'-'+p2(i),pm=mine(D.payments).filter(function(x){return x.ym===ym}),sm=0;pm.forEach(function(x){sm+=x.amt});tot+=sm;
      rows.push([i,MONTHS[i-1],pm.length?dmy(pm[pm.length-1].date):'',pm.length?sm:'',pm.map(noteOf).filter(Boolean).join('، ')]);
    }
    return{kind:'month',title:'عالم التبريد — سجل القبض الشهري',sub:'',head:[['السنة',yy],['الاسم',name]],cols:['م','الشهر','التاريخ','المبلغ','الملاحظات'],w:[6,16,20,20,38],rows:rows,amt:3,totalLabel:'إجمالي الراتب المستلم',total:tot,file:'سجل القبض الشهري '+yy+' - '+name};
  }

  /* ---------- PDF (canvas -> JPEG -> PDF, so Arabic is shaped by the WebView) ---------- */
  var LOGO=new Image();try{if(window.QLOGO)LOGO.src=window.QLOGO}catch(e){}
  var C1='#1E5B85',C2='#EBF4F9',CB='#9CC0D6',CT='#14364E';
  function pdfOut(M){
    var PW=595.28,PH=841.89,SC=3,R=555,L=40,per=22,pages=[],i;
    for(i=0;i<M.rows.length;i+=per)pages.push(M.rows.slice(i,i+per));
    var jpgs=pages.map(function(rs,pi){
      var cv=document.createElement('canvas');cv.width=Math.round(PW*SC);cv.height=Math.round(PH*SC);
      var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.scale(SC,SC);
      function tx(s,x,y,size,o){o=o||{};var f=(o.b?'bold ':'')+size+'px Arial, sans-serif';g.font=f;
        s=String(s);if(o.w){while(g.measureText(s).width>o.w&&size>7){size-=.5;g.font=(o.b?'bold ':'')+size+'px Arial, sans-serif'}while(g.measureText(s).width>o.w&&s.length>2)s=s.slice(0,-2)+'…'}
        g.fillStyle=o.c||'#000';g.direction='rtl';g.textAlign=o.a||'right';g.fillText(s,x,y)}
      g.strokeStyle=CB;g.lineWidth=1.2;g.strokeRect(20,20,PW-40,PH-40);
      if(LOGO.complete&&LOGO.naturalWidth)g.drawImage(LOGO,R-58,32,58,58);
      tx(M.title,PW/2,74,22,{b:1,a:'center',c:CT});
      if(M.sub)tx(M.sub,PW/2,96,12,{a:'center',c:'#3A7DA8'});
      g.fillStyle=C2;g.fillRect(L,112,R-L,40);g.strokeStyle=CB;g.lineWidth=.8;g.strokeRect(L,112,R-L,40);
      tx(M.head[0][0]+':  '+M.head[0][1],R-12,137,13,{b:1,c:CT,w:(R-L)/2-24});
      tx(M.head[1][0]+':  '+M.head[1][1],(L+R)/2-6,137,13,{b:1,c:CT,w:(R-L)/2-24});
      var tw=0;M.w.forEach(function(v){tw+=v});
      var y=172,hh=30,rh=Math.min(34,(PH-y-hh-120)/Math.max(rs.length,1)),x=R,xs=[];
      g.fillStyle=C1;g.fillRect(L,y,R-L,hh);
      M.cols.forEach(function(c,k){var cw=(R-L)*M.w[k]/tw;xs.push([x,cw]);tx(c,x-cw/2,y+hh*.66,11,{b:1,a:'center',c:'#fff',w:cw-6});x-=cw});
      y+=hh;
      rs.forEach(function(r,ri){
        if(ri%2){g.fillStyle=C2;g.fillRect(L,y,R-L,rh)}
        r.forEach(function(v,k){var s=(k===M.amt&&v!=='')?fmt(v):v;tx(s,xs[k][0]-xs[k][1]/2,y+rh*.64,11,{a:'center',c:'#14364E',w:xs[k][1]-6})});
        y+=rh;
      });
      g.strokeStyle=CB;g.lineWidth=.8;
      var top=172+hh,yy=top;for(var k=0;k<=rs.length;k++){g.beginPath();g.moveTo(L,yy);g.lineTo(R,yy);g.stroke();yy+=rh}
      g.strokeRect(L,172,R-L,yy-rh-172);
      xs.forEach(function(c){g.beginPath();g.moveTo(c[0]-c[1],172);g.lineTo(c[0]-c[1],yy-rh);g.stroke()});
      if(pi===pages.length-1){
        var ty=y+18;g.fillStyle=C2;g.fillRect(L,ty,R-L,38);g.strokeStyle=CB;g.strokeRect(L,ty,R-L,38);
        tx(M.totalLabel+':  '+fmt(M.total)+' جنيه',R-12,ty+25,14,{b:1,c:CT});
      }
      if(pages.length>1)tx('صفحة '+(pi+1)+' من '+pages.length,PW/2,PH-30,10,{a:'center',c:'#555'});
      var s=atob(cv.toDataURL('image/jpeg',.92).split(',')[1]),a=new Uint8Array(s.length);for(var q=0;q<s.length;q++)a[q]=s.charCodeAt(q);
      return{a:a,w:cv.width,h:cv.height};
    });
    var parts=[],off=0,xr=[],en=new TextEncoder();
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

  /* ---------- Word (.docx), own minimal package in the colours of the templates ---------- */
  function wp(text,o){
    o=o||{};
    return'<w:p><w:pPr><w:bidi/><w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after===undefined?120:o.after)+'"/>'+(o.center?'<w:jc w:val="center"/>':'')+'</w:pPr>'
      +(text===''?'':'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>'+(o.b?'<w:b/><w:bCs/>':'')+'<w:color w:val="'+(o.color||'14364E')+'"/><w:sz w:val="'+(o.sz||24)+'"/><w:szCs w:val="'+(o.sz||24)+'"/><w:rtl/></w:rPr><w:t xml:space="preserve">'+esc(text)+'</w:t></w:r>')+'</w:p>';
  }
  function docxOut(M){
    var W=10106,tw=0;M.w.forEach(function(v){tw+=v});
    var cw=M.w.map(function(v){return Math.round(W*v/tw)});
    function tc(i,text,o){return'<w:tc><w:tcPr><w:tcW w:w="'+cw[i]+'" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="'+o.fill+'"/><w:vAlign w:val="center"/></w:tcPr>'+wp(text,{center:1,after:0,sz:22,b:o.b,color:o.color})+'</w:tc>'}
    var t='<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="'+W+'" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(function(b){return'<w:'+b+' w:val="single" w:sz="4" w:space="0" w:color="'+CB.slice(1)+'"/>'}).join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+cw.map(function(v){return'<w:gridCol w:w="'+v+'"/>'}).join('')+'</w:tblGrid>';
    t+='<w:tr><w:trPr><w:trHeight w:val="520"/><w:tblHeader/></w:trPr>'+M.cols.map(function(c,i){return tc(i,c,{fill:C1.slice(1),b:1,color:'FFFFFF'})}).join('')+'</w:tr>';
    M.rows.forEach(function(r,ri){t+='<w:tr><w:trPr><w:trHeight w:val="560"/></w:trPr>'+r.map(function(v,i){return tc(i,i===M.amt&&v!==''?fmt(v):String(v),{fill:ri%2?C2.slice(1):'FFFFFF'})}).join('')+'</w:tr>'});
    t+='</w:tbl>';
    var body=wp(M.title,{b:1,sz:40,center:1,after:60,color:C1.slice(1)})+(M.sub?wp(M.sub,{center:1,sz:22,color:'3A7DA8',after:200}):wp('',{after:200}))
      +wp(M.head[0][0]+': '+M.head[0][1]+'          |          '+M.head[1][0]+': '+M.head[1][1],{b:1,sz:26,after:240})+t
      +wp(M.totalLabel+': '+fmt(M.total)+' جنيه',{b:1,sz:28,before:240});
    var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',en=new TextEncoder();
    return zip([
      ['[Content_Types].xml',en.encode(H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>')],
      ['_rels/.rels',en.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')],
      ['word/_rels/document.xml.rels',en.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')],
      ['word/styles.xml',en.encode(H+'<w:styles '+NS+'><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="ar-SA" w:bidi="ar-SA"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>')],
      ['word/document.xml',en.encode(H+'<w:document '+NS+'><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>')]
    ]);
  }

  /* ---------- Excel (.xlsx), own minimal package, right-to-left sheet ---------- */
  function col(i){return String.fromCharCode(65+i)}
  function xlsxOut(M){
    var n=M.cols.length,last=col(n-1),en=new TextEncoder(),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    function s(ref,st,v){return v===''||v==null?'<c r="'+ref+'" s="'+st+'"/>':'<c r="'+ref+'" s="'+st+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'}
    function nm(ref,st,v){return v===''||v==null?'<c r="'+ref+'" s="'+st+'"/>':'<c r="'+ref+'" s="'+st+'"><v>'+v+'</v></c>'}
    var rows='',merges=[],r=1,half=Math.floor(n/2);
    rows+='<row r="1" ht="30" customHeight="1">'+s('A1',1,M.title)+'</row>';merges.push('A1:'+last+'1');
    if(M.sub){rows+='<row r="2">'+s('A2',10,M.sub)+'</row>';merges.push('A2:'+last+'2')}
    rows+='<row r="3" ht="22" customHeight="1">'+s('A3',7,M.head[0][0]+': '+M.head[0][1])+s(col(half)+'3',7,M.head[1][0]+': '+M.head[1][1])+'</row>';merges.push('A3:'+col(half-1)+'3');merges.push(col(half)+'3:'+last+'3');
    rows+='<row r="5" ht="24" customHeight="1">'+M.cols.map(function(c,i){return s(col(i)+'5',2,c)}).join('')+'</row>';
    M.rows.forEach(function(rw,ri){
      var rr=6+ri,z=ri%2;
      rows+='<row r="'+rr+'" ht="22" customHeight="1">'+rw.map(function(v,i){return i===M.amt?nm(col(i)+rr,5+z,v):(typeof v==='number'?nm(col(i)+rr,3+z,v):s(col(i)+rr,3+z,v))}).join('')+'</row>';
    });
    var a=6,b=5+M.rows.length,tr=b+2;
    rows+='<row r="'+tr+'" ht="24" customHeight="1">'+s('A'+tr,8,M.totalLabel)+M.cols.slice(1).map(function(c,i){var k=i+1;return k===M.amt?'<c r="'+col(k)+tr+'" s="9"><f>SUM('+col(M.amt)+a+':'+col(M.amt)+b+')</f><v>'+M.total+'</v></c>':'<c r="'+col(k)+tr+'" s="8"/>'}).join('')+'</row>';
    if(M.amt>1)merges.push('A'+tr+':'+col(M.amt-1)+tr);
    var cols=M.w.map(function(v,i){return'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.round(v*0.9+4)+'" customWidth="1"/>'}).join('');
    var sheet=H+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols>'+cols+'</cols><sheetData>'+rows+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(function(m){return'<mergeCell ref="'+m+'"/>'}).join('')+'</mergeCells><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>';
    var bd='<border><left style="thin"><color rgb="FF9CC0D6"/></left><right style="thin"><color rgb="FF9CC0D6"/></right><top style="thin"><color rgb="FF9CC0D6"/></top><bottom style="thin"><color rgb="FF9CC0D6"/></bottom><diagonal/></border>';
    function xf(f,fi,bo,al,nf){return'<xf numFmtId="'+(nf||0)+'" fontId="'+f+'" fillId="'+fi+'" borderId="'+bo+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"'+(nf?' applyNumberFormat="1"':'')+'><alignment horizontal="'+al+'" vertical="center" wrapText="1"/></xf>'}
    var styles=H+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.##"/></numFmts>'
      +'<fonts count="5"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FF14364E"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF1E5B85"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><sz val="11"/><color rgb="FF3A7DA8"/><name val="Arial"/></font></fonts>'
      +'<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E5B85"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEBF4F9"/></patternFill></fill></fills>'
      +'<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'+bd+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      +'<cellXfs count="11">'+xf(0,0,0,'general')+xf(2,0,0,'center')+xf(3,2,1,'center')+xf(0,0,1,'center')+xf(0,3,1,'center')+xf(0,0,1,'center',164)+xf(0,3,1,'center',164)+xf(1,0,0,'right')+xf(1,3,1,'right')+xf(1,3,1,'center',164)+xf(4,0,0,'center')+'</cellXfs></styleSheet>';
    return zip([
      ['[Content_Types].xml',en.encode(H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')],
      ['_rels/.rels',en.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')],
      ['xl/workbook.xml',en.encode(H+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+esc(M.kind==='adv'?'السلف':'القبض')+'" sheetId="1" r:id="rId1"/></sheets></workbook>')],
      ['xl/_rels/workbook.xml.rels',en.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')],
      ['xl/styles.xml',en.encode(styles)],
      ['xl/worksheets/sheet1.xml',en.encode(sheet)]
    ]);
  }

  function saveFile(name,out,mime){
    if(window.Android&&Android.save)Android.save(name,b64(out));
    else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:mime}));a.download=name;a.click()}
  }
  function exportAs(kind){
    var M=model(),xm=$('xmsg');
    try{
      var out=pdfOut(M),nm=M.file.replace(/[\\\/:*?"<>|]/g,' ').replace(/\s+/g,' ').trim()+'.pdf';
      if(kind==='print'){QPRINT(nm,out);xm.style.color='var(--ok)';xm.textContent='جاري فتح الطباعة...';return}
      if(kind==='share'){QSHARE(nm,out);xm.style.color='var(--ok)';xm.textContent='جاري فتح المشاركة...';return}
      saveFile(nm,out,'application/pdf');
      xm.style.color='var(--ok)';xm.textContent='جاري الحفظ...';
    }catch(e){xm.style.color='var(--dng)';xm.textContent='حصل خطأ: '+e.message}
  }

  /* ---------- wiring ---------- */
  /* history icon (top bar): the payments + advances lists stay hidden until it is tapped */
  function onShow(w){
    if(w==='profile')renderProfile();
    if(w==='payroll'){renderPayroll();resetForm()}
  }
  function init(){load();initProfile();initPayroll();chrome();if(!jget('persons',null))savePersons()}
  function setName(n){if(!P.length)load();P[0].name=n;savePersons();chrome()}
  return{init:init,onShow:onShow,setName:setName,chrome:chrome,reload:function(){load();chrome()},_model:model,_weeksIn:weeksIn,_dedPlan:dedPlan,_weekOf:weekOf,_out:{pdf:pdfOut,docx:docxOut,xlsx:xlsxOut},_data:function(){return{P:P,D:D,cur:cur}}};
})();
