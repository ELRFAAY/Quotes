/* Daybook (دفتر اليومية): one book per branch, day by day, like the user's sheet.
   Money is kept in piasters (whole numbers), so every total is exact: no floating point anywhere in the sums.
   localStorage 'daybook': {v:1, cur:branch, books:{branch:{open:piasters, rows:[{id,d,cl,inv,ra,rd,pl,py,ea,ed,nt}]}}}
   row: d date yyyy-mm-dd, cl client, inv invoice no., ra revenue amount, rd revenue text, pl where it was recorded,
        py payment method, ea expense amount, ed expense text, nt notes.
   Day lines (same as the sheet): previous balance, total revenue, total expenses, net of the day, carried balance
   carried = previous + revenue - expenses */
var QDAY=(function(){
  var $=function(i){return document.getElementById(i)};
  var KEY='daybook';
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var DAYN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var LINES=['رصيد سابق','إجمالي الإيرادات','إجمالي المصروفات','صافي أرباح اليوم','رصيد مرحل'];
  var S=null,editId='',delId='',ready=false;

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
    Object.keys(o.books).forEach(function(b){var k=o.books[b];if(!k||typeof k!=='object')k=o.books[b]={};if(!Array.isArray(k.rows))k.rows=[];k.open=Math.round(+k.open||0)});
    if(!o.books[o.cur])o.cur=QBR.list()[0];
    S=o;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  function book(){return S.books[S.cur]}

  /* ---- the sums (days in date order; rows of one day keep the order they were typed in) ---- */
  function hasLeft(r){return!!(r.ra||r.rd||r.cl||r.inv||r.pl||r.py)}
  function hasRight(r){return!!(r.ea||r.ed)}
  function calc(bk){
    var idx=bk.rows.map(function(r,i){return{r:r,i:i}});
    idx.sort(function(a,b){return a.r.d<b.r.d?-1:a.r.d>b.r.d?1:a.i-b.i});
    var days=[],carry=bk.open||0,cur=null;
    idx.forEach(function(x){
      if(!cur||cur.d!==x.r.d){cur={d:x.r.d,rows:[],prev:carry,rev:0,exp:0};days.push(cur)}
      cur.rows.push(x.r);cur.rev+=x.r.ra||0;cur.exp+=x.r.ea||0;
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

  /* ---- screen ---- */
  function curMonth(){var v=$('dbmon').value;return/^\d{4}-\d{2}$/.test(v)?v:today().slice(0,7)}
  function entryHtml(r){
    var h='<div class="dbe" data-id="'+esc(r.id)+'">';
    if(hasLeft(r)){
      var m=[r.cl,r.inv?'فاتورة '+r.inv:'',r.pl,r.py].filter(Boolean).map(esc).join(' · ');
      h+='<div class="dbl"><b class="dbp">+'+fmtC(r.ra)+'</b> <span>'+esc(r.rd)+'</span>'+(m?'<small>'+m+'</small>':'')+'</div>';
    }
    if(hasRight(r))h+='<div class="dbl"><b class="dbm">−'+fmtC(r.ea)+'</b> <span>'+esc(r.ed)+'</span></div>';
    if(r.nt)h+='<div class="dbn">'+esc(r.nt)+'</div>';
    h+='<div class="dba"><button type="button" data-ed="'+esc(r.id)+'">تعديل</button><button type="button" class="dng" data-dl="'+esc(r.id)+'">'+(delId===r.id?'تأكيد المسح؟':'مسح')+'</button></div></div>';
    return h;
  }
  function render(){
    var names=Object.keys(S.books),bk=book(),ym=curMonth(),days=calc(bk),mv=monthOf(days,bk,ym);
    $('dbbr').innerHTML=names.map(function(n){return'<option>'+esc(n)+'</option>'}).join('');$('dbbr').value=S.cur;
    if(document.activeElement!==$('dbopen'))$('dbopen').value=inputC(bk.open);
    $('dbsum').innerHTML='<div>رصيد أول الشهر<b>'+fmtC(mv.open)+'</b></div><div>الإيرادات<b>'+fmtC(mv.rev)+'</b></div><div>المصروفات<b>'+fmtC(mv.exp)+'</b></div><div>الرصيد المرحل<b>'+fmtC(mv.close)+'</b></div>';
    $('dblist').innerHTML=mv.days.length?mv.days.map(function(d){
      var v=dayLines(d);
      return'<div class="card dbday"><b>'+dayName(d.d)+' '+dmy(d.d)+'</b>'+d.rows.map(entryHtml).join('')
        +'<div class="dbtot">'+LINES.map(function(t,i){return'<div class="kv'+(i===4?' last':'')+'"><span>'+t+'</span><b>'+fmtC(v[i])+'</b></div>'}).join('')+'</div></div>';
    }).join(''):'<div class="card" style="text-align:center">مفيش حركات في '+esc(monthName(ym))+'</div>';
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
  function suggestLists(){
    var bk=book(),pl={},py={'نقدي':1,'تحويل بنكي':1,'فيزا':1,'شيك':1};
    Object.keys(S.books).forEach(function(b){S.books[b].rows.forEach(function(r){if(r.pl)pl[r.pl]=1;if(r.py)py[r.py]=1})});
    $('dbplL').innerHTML=Object.keys(pl).map(function(x){return'<option value="'+esc(x)+'">'}).join('');
    $('dbpyL').innerHTML=Object.keys(py).map(function(x){return'<option value="'+esc(x)+'">'}).join('');
  }

  /* ---- the form ---- */
  var F=['cl','inv','ra','rd','pl','py','ea','ed','nt'];
  function msg(t,bad){var m=$('dbmsg');m.style.color=bad?'var(--dng)':'var(--ok)';m.textContent=t||''}
  function openForm(r){
    editId=r?r.id:'';suggestLists();
    $('dbfttl').textContent=r?'تعديل التسجيل':'تسجيل جديد';
    $('dbd').value=r?r.d:today();
    F.forEach(function(k){var v=r?r[k]:'';$('db_'+k).value=(k==='ra'||k==='ea')?inputC(v):(v||'')});
    $('dbform').hidden=false;$('dbnew').hidden=true;$('dbfmsg').textContent='';
    $('dbform').scrollIntoView();
  }
  function closeForm(){editId='';$('dbform').hidden=true;$('dbnew').hidden=false}
  function saveForm(){
    var fm=$('dbfmsg');fm.style.color='var(--dng)';
    var d=$('dbd').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){fm.textContent='اختار التاريخ';return}
    var ra=toCents($('db_ra').value),ea=toCents($('db_ea').value);
    if(Number.isNaN(ra)||ra<0){fm.textContent='مبلغ الإيراد مش رقم صح';return}
    if(Number.isNaN(ea)||ea<0){fm.textContent='مبلغ المصروفات مش رقم صح';return}
    var r={id:editId||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),d:d,ra:ra,ea:ea};
    F.forEach(function(k){if(k!=='ra'&&k!=='ea')r[k]=$('db_'+k).value.trim()});
    if(!ra&&!ea&&!r.rd&&!r.ed){fm.textContent='اكتب مبلغ أو بيان على الأقل';return}
    var bk=book(),ix=-1;bk.rows.forEach(function(x,i){if(x.id===r.id)ix=i});
    if(ix>=0){if(bk.rows[ix].d===d)bk.rows[ix]=r;else{bk.rows.splice(ix,1);bk.rows.push(r)}}else bk.rows.push(r);
    save();closeForm();
    var ym=d.slice(0,7);if($('dbmon').value!==ym)$('dbmon').value=ym;
    render();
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
      var n=d.rows.length,lastL=-1;d.rows.forEach(function(r,j){if(hasLeft(r))lastL=j});
      var s0=lastL+1,H=Math.max(n,s0+5),bh=(H+1)*rh;
      if(y+bh>BOT&&y>TOP)newPage();
      var rr=rh;if(y+bh>BOT){rr=Math.max(11,(BOT-y)/(H+1))}
      var rh0=rh;rh=rr;bh=(H+1)*rh;
      g.fillStyle=C1;g.fillRect(L,y,R-L,rh);
      HEAD.forEach(function(t,k){tx(g,t,xs[k][0]-xs[k][1]/2,y+rh*.68,9,{b:1,a:'center',c:'#fff',w:xs[k][1]-5})});
      var y0=y+rh,v=dayLines(d);
      for(i=0;i<H;i++){if(i%2){g.fillStyle=C2;g.fillRect(L,y0+i*rh,R-L,rh)}}
      d.rows.forEach(function(r,j){
        var yy=y0+j*rh;
        if(hasLeft(r)){cell(0,r.cl,yy);cell(1,r.inv,yy);cell(2,r.ra?fmtC(r.ra):'',yy,{b:1});cell(3,r.rd,yy);cell(4,r.pl,yy);cell(5,r.py,yy)}
        if(hasRight(r)){cell(6,r.ea?fmtC(r.ea):'',yy,{b:1});cell(7,r.ed,yy)}
        cell(9,r.nt,yy);
      });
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
    $('dbmon').onchange=function(){render()};
    $('dbopen').onchange=function(){
      var c=toCents(this.value);if(Number.isNaN(c)){msg('رصيد أول المدة مش رقم صح',true);return}
      msg('');book().open=c;save();render();
    };
    $('dbnew').onclick=function(){openForm(null)};
    $('dbfcancel').onclick=closeForm;$('dbfsave').onclick=saveForm;
    $('dbpdf').onclick=function(){exportAs('save')};$('dbprint').onclick=function(){exportAs('print')};$('dbshare').onclick=function(){exportAs('share')};
    $('dblist').onclick=function(e){
      var b=e.target.closest&&e.target.closest('button');if(!b)return;
      var id=b.getAttribute('data-ed');
      if(id){var r=null;book().rows.forEach(function(x){if(x.id===id)r=x});if(r)openForm(r);return}
      id=b.getAttribute('data-dl');
      if(id){
        if(delId===id){var bk=book();bk.rows=bk.rows.filter(function(x){return x.id!==id});delId='';save()}else delId=id;
        render();
      }
    };
  }
  function onShow(){init();load();render()}
  return{init:init,onShow:onShow,_toCents:toCents,_fmt:fmtC,_calc:calc,_monthOf:monthOf,_pdf:pdfOut,_model:model,_data:function(){return S},_reload:function(){load();render()}};
})();
