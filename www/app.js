var $=function(i){return document.getElementById(i)};
function today(){var d=new Date(),p=function(n){return(n<10?'0':'')+n};return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()}
function latin(s){return String(s).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/٫/g,'.').replace(/[,٬\s]/g,'')}
function num(s){s=latin(s);if(s==='')return null;var n=Number(s);return isFinite(n)&&n>=0?n:NaN}
function commas(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function money(c){var r=c%100;return commas(Math.floor(c/100))+(r?'.'+(r<10?'0':'')+r:'')}

var NAMES={ic:'Intercool',un:'United',at:'عالم التبريد'},DEFAULT_UNITS=['متر','لفه','اسطوانه','قطعة'],NEWU='__new__';
function getUnits(){var u=null;try{u=JSON.parse(localStorage.getItem('units'))}catch(e){}return Array.isArray(u)&&u.length?u:DEFAULT_UNITS.slice()}
function saveUnits(u){try{localStorage.setItem('units',JSON.stringify(u))}catch(e){}}
function fillUnits(sel,value){
  var u=getUnits();if(value&&value!==NEWU&&u.indexOf(value)<0){u.push(value);saveUnits(u)}
  sel.innerHTML='';
  [['','الوحدة (عالم التبريد بس)']].concat(u.map(function(x){return[x,x]})).concat([[NEWU,'＋ وحدة جديدة...']]).forEach(function(o){
    var op=document.createElement('option');op.value=o[0];op.textContent=o[1];sel.appendChild(op);
  });
  sel.value=value||'';
}
/* a typed new unit becomes real: saved in the units list and chosen in its row (also when the person never taps the add button) */
function commitUnit(e){
  var sel=e.querySelector('.u'),ni=e.querySelector('.nu'),nb=e.querySelector('.newu');
  if(sel.value!==NEWU)return false;
  var v=ni.value.replace(/[,،"<>&]/g,' ').replace(/\s+/g,' ').trim();
  if(!v)return false;
  var l=getUnits();if(l.indexOf(v)<0){l.push(v);saveUnits(l)}
  document.querySelectorAll('.item .u').forEach(function(o){fillUnits(o,o===sel?v:o.value)});
  nb.hidden=true;ni.value='';return true;
}
function commitUnits(){var c=false;[].forEach.call(document.querySelectorAll('.item'),function(e){if(commitUnit(e))c=true});return c}
function addItem(d,q,p,u){
  var e=document.createElement('div');e.className='item';
  e.innerHTML='<input class="d" placeholder="البيان"><div class="row"><input class="q" inputmode="decimal" placeholder="العدد"><input class="p" inputmode="decimal" placeholder="سعر الوحدة"><button class="del">✕</button></div><div class="row"><select class="u" aria-label="الوحدة"></select></div><div class="row newu" hidden><input class="nu" placeholder="اسم الوحدة الجديدة"><button class="addu" type="button">إضافة</button></div>';
  e.querySelector('.d').value=window.QFRAC?QFRAC.fix(d||''):(d||'');e.querySelector('.q').value=q||'';e.querySelector('.p').value=p||'';
  var sel=e.querySelector('.u'),nb=e.querySelector('.newu'),ni=e.querySelector('.nu');
  fillUnits(sel,u||'');
  sel.onchange=function(){if(sel.value===NEWU){nb.hidden=false;ni.value='';ni.focus()}else nb.hidden=true;refresh()};
  e.querySelector('.addu').onclick=function(){if(!commitUnit(e)){nb.hidden=true;sel.value=''}refresh()};
  ni.onchange=function(){commitUnit(e);refresh()};
  ni.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();commitUnit(e);refresh()}};
  e.querySelector('.del').onclick=function(){e.remove();refresh()};
  $('items').appendChild(e);
}
function raw(){return [].map.call(document.querySelectorAll('.item'),function(e){var u=e.querySelector('.u').value;return[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value,u===NEWU?'':u]})}
function read(pct,rows){
  var items=[],total=0,bad=false,priced=false,k=10000+Math.round((pct||0)*100);
  (rows||raw()).forEach(function(r){
    if(!r[0].trim()&&!r[1].trim()&&!r[2].trim())return;
    var q=num(r[1]),p=num(r[2]);
    if(Number.isNaN(q)||Number.isNaN(p)){bad=true;return}
    var u=p===null?null:Math.round(Math.round(p*100)*k/10000),t=(u===null||q===null)?null:Math.round(q*u);
    if(t!==null){total+=t;priced=true}
    items.push({d:r[0].trim(),q:q===null?'':String(q),u:u,t:t,unit:r[3]||''});
  });
  return{items:items,total:priced?total:null,bad:bad,units:getUnits()};
}
/* markup percent for the quote being saved/shown: 0 = off, null = invalid */
function markPct(){
  if(!$('mk').checked)return 0;
  var p=num($('pct').value);
  return p===null||Number.isNaN(p)||p>100?null:p;
}
function refresh(){
  var r=read(),t=$('total'),p=markPct();
  if(r.bad)t.textContent='فيه رقم مكتوب غلط';
  else if(p===null)t.textContent='نسبة فرق السعر مكتوبة غلط';
  else if(!p)t.textContent='الإجمالي: '+money(r.total||0);
  else t.textContent='إجمالي '+NAMES[$('co').value]+': '+money(read(p).total||0)+'  |  باقي الشركات: '+money(r.total||0);
  try{localStorage.setItem('draft',JSON.stringify({c:$('client').value,dt:$('date').value,i:raw()}))}catch(e){}
  try{localStorage.setItem('opts',JSON.stringify({f:$('fmt').value,m:$('mk').checked,p:$('pct').value,c:$('co').value}))}catch(e){}
  var pdf=$('fmt').value==='pdf';
  $('ic').textContent='حفظ Intercool ('+(pdf?'PDF':'Word')+')';
  $('un').textContent='حفظ United ('+(pdf?'PDF':'Word')+')';
  $('at').textContent='حفظ عالم التبريد ('+(pdf?'PDF':'Excel')+')';
}

function b64(a){var s='';for(var i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)}
/* file name = client name + " عرض سعر" (a leading "شركة" is dropped); falls back to company + date */
function fileBase(client,kind,iso){
  var c=client.replace(/[\\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/^\s*شركة\s+/,'').replace(/\s+/g,' ').trim();
  return c?c+' عرض سعر':({ic:'Intercool',un:'United',at:'AlamElTabreed'})[kind]+'_quote_'+iso;
}
function make(kind,mode){
  var prt=mode==='print';
  commitUnits();
  var p=markPct();
  if(p===null)return alert('اكتب نسبة فرق السعر صح (رقم من 0 لـ 100)');
  var data=read(kind===$('co').value?p:0);
  if(data.bad)return alert('فيه رقم مكتوب غلط في العدد أو السعر');
  if(!data.items.length)return alert('اكتب بند واحد على الأقل');
  var btn=$(prt?'p'+kind:kind),pdf=prt||$('fmt').value==='pdf',ext=pdf?'.pdf':kind==='at'?'.xlsx':'.docx';btn.disabled=true;
  var d=new Date(),iso=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  var client=$('client').value.trim(),date=latin($('date').value);
  var name=fileBase(client,kind,iso)+ext;
  new Promise(function(ok){ok(pdf?QPDF.make(kind,client,date,data,money):kind==='at'?qxlsxMake(client,date,data):qdocxMake(kind,client,date,data))}).then(function(out){
    histAdd(client,date,data.total,kind,kind===$('co').value?p:0);
    if(prt)QPRINT(name,out);
    else if(window.Android)Android.save(name,b64(out));
    else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:pdf?'application/pdf':kind==='at'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));a.download=name;a.click()}
  }).catch(function(e){alert('حصل خطأ: '+e.message)}).then(function(){btn.disabled=false});
}
/* history of made quotes (client, date, total, items) kept in 'qhist' (also in the backup); tap one to reopen it */
function histGet(){try{return JSON.parse(localStorage.getItem('qhist'))||[]}catch(e){return[]}}
function histAdd(client,date,total,kind,pct){
  var h=histGet(),it=raw(),key=client+'|'+JSON.stringify(it);
  h=h.filter(function(x){return x.k!==key});
  h.unshift({k:key,c:client,dt:date,t:total,co:kind,p:pct||0,i:it,at:Date.now()});
  try{localStorage.setItem('qhist',JSON.stringify(h.slice(0,60)))}catch(e){}
  histRender();
}
function histRender(){
  var q=($('hq').value||'').trim().toLowerCase(),mo=$('hm').value||'';
  var all=histGet(),h=all.filter(function(x){return(!q||String(x.c||'').toLowerCase().indexOf(q)>=0)&&(!mo||new Date(x.at||0).toISOString().slice(0,7)===mo)}),box=$('hlist');
  box.innerHTML=h.length?'':'<p>'+(all.length?'مفيش نتيجة للبحث ده':'لسه ما فيش عروض اتعملت')+'</p>';
  h.forEach(function(x){
    var rows=(x.i||[]).filter(function(r){return r.join('').trim()});
    var c=document.createElement('div');c.className='card qc';
    c.innerHTML='<b></b><small></small><div class="view" hidden></div><div class="acts"><button type="button">فتح</button><button type="button">تعديل</button><button type="button">مشاركة</button><button type="button" class="x">✕</button></div>';
    c.querySelector('b').textContent=x.c||'من غير اسم عميل';
    c.querySelector('small').textContent=(x.dt||'')+' — '+(x.t==null?'':money(x.t))+' — '+rows.length+' بند';
    var btn=c.querySelectorAll('.acts button'),view=c.querySelector('.view');
    btn[0].onclick=function(){
      if(!view.firstChild){var t=document.createElement('table');t.innerHTML='<tr><th>البيان</th><th>العدد</th><th>السعر</th></tr>';
        rows.forEach(function(r){var tr=t.insertRow();[r[0],r[1]+' '+(r[3]||''),r[2]].forEach(function(v){tr.insertCell().textContent=v})});view.appendChild(t)}
      view.hidden=!view.hidden;
    };
    btn[1].onclick=function(){
      if(!confirm('تفتح العرض ده للتعديل؟ العرض الحالي هيتبدل.'))return;
      $('client').value=x.c||'';$('date').value=x.dt||today();$('items').innerHTML='';
      (x.i||[]).forEach(function(q){addItem(q[0],q[1],q[2],q[3])});if(!(x.i||[]).length)addItem();
      refresh();QHIST.open(false);
    };
    btn[2].onclick=function(){histShare(x,btn[2])};
    btn[3].onclick=function(){if(!confirm('تمسح العرض ده من السجل؟'))return;var a=histGet().filter(function(y){return y.k!==x.k});try{localStorage.setItem('qhist',JSON.stringify(a))}catch(e){}histRender()};
    box.appendChild(c);
  });
}
/* share a saved quote as PDF without touching the one being written */
function histShare(x,btn){
  var pct=x.p;
  if(pct==null){var base=read(0,x.i).total;pct=base&&x.t?Math.round((x.t/base-1)*10000)/100:0} /* older entries: work the markup out of the saved total */
  var data=read(pct,x.i),iso=new Date(x.at||Date.now()).toISOString().slice(0,10),name=fileBase(x.c||'',x.co,iso)+'.pdf';
  btn.disabled=true;
  new Promise(function(ok){ok(QPDF.make(x.co,x.c||'',latin(x.dt||''),data,money))}).then(function(out){
    if(window.QSHARE)QSHARE(name,out);
    else if(window.Android)Android.save(name,b64(out));
    else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));a.download=name;a.click()}
  }).catch(function(e){alert('حصل خطأ: '+e.message)}).then(function(){btn.disabled=false});
}
window.QHIST={
  open:function(on){$('qhistory').hidden=!on;$('qmain').hidden=on;$('hbtn').classList.toggle('on',on);$('mtitle').textContent=on?'العروض السابقة':'عروض الأسعار';if(on)histRender();window.scrollTo(0,0)},
  toggle:function(){QHIST.open($('qhistory').hidden)}
};
$('add').onclick=function(){addItem();refresh()};
window.QAdd=function(rows){
  raw().forEach(function(r,i){if(!r.join('').trim())document.querySelectorAll('.item')[i].remove()});
  rows.forEach(function(x){addItem(x[0],x[1],x[2])});refresh();
};
$('addPaste').onclick=function(){
  var txt=$('paste').value,msg=$('impmsg'),lines=[],ign=0;
  try{var r=QX.fromText(txt);lines=r.lines;ign=r.ignored}catch(e){lines=[]}
  var plain=false;
  if(!lines.length){ /* nothing looked like a table: every non-empty line is one item name, as before */
    plain=true;lines=txt.split('\n').filter(function(l){return l.trim()}).map(function(l){return l.trim()});ign=0;
  }
  lines.forEach(function(l){
    var x=l.split(/[|\t]/).map(function(s){return s.trim()});
    raw().forEach(function(r,i){if(!r.join('').trim())document.querySelectorAll('.item')[i].remove()});
    addItem(x[0],x[1],x[2]);
  });
  $('paste').value='';refresh();
  if(lines.length)msg.textContent='اتضاف '+lines.length+' بند'+(ign&&!plain?' وتجاهلت '+ign+' سطر مش بنود (تاريخ، شروط، عنوان...)':'')+'. راجع الأسعار والكميات.';
};
$('ic').onclick=function(){make('ic')};$('un').onclick=function(){make('un')};$('at').onclick=function(){make('at')};
$('pic').onclick=function(){make('ic','print')};$('pun').onclick=function(){make('un','print')};$('pat').onclick=function(){make('at','print')};
histRender();$('hq').oninput=histRender;$('hm').onchange=histRender;
$('clear').onclick=function(){if(!confirm('تمسح العرض الحالي؟'))return;$('client').value='';$('date').value=today();$('items').innerHTML='';addItem();refresh()};
var rt=0;document.addEventListener('input',function(e){if(e.target.id==='paste'||!e.target.closest||!e.target.closest('#quotes'))return;clearTimeout(rt);rt=setTimeout(refresh,120)});
document.addEventListener('change',function(e){if(/^(fmt|mk|pct|co)$/.test(e.target.id))refresh()});
(function(){
  var s=null;try{s=JSON.parse(localStorage.getItem('draft'))}catch(e){}
  $('client').value=s?s.c:'';
  var has=s&&s.i.some(function(r){return r.join('').trim()});
  $('date').value=has?s.dt:today();
  if(has)s.i.forEach(function(r){addItem(r[0],r[1],r[2],r[3])});else addItem();
  var o=null;try{o=JSON.parse(localStorage.getItem('opts'))}catch(e){}
  if(o){$('fmt').value=o.f==='docx'?'docx':'pdf';$('mk').checked=!!o.m;$('pct').value=o.p||'1.5';$('co').value=o.c==='un'||o.c==='at'?o.c:'ic'}
  refresh();
})();

$('file').onchange=function(){
  var f=this.files&&this.files[0],input=this,msg=$('impmsg');
  if(!f)return;
  msg.textContent='جاري قراءة الملف...';
  QX.extract(f).then(function(lines){
    if(!lines.length){msg.textContent='ملقيتش بنود في الملف. جرب ملف تاني أو الصق البنود يدوي.';return}
    var old=$('paste').value.trim();
    $('paste').value=(old?old+'\n':'')+lines.join('\n');
    $('pd').open=true;
    msg.textContent='لقيت '+lines.length+' بند. راجعهم تحت واضغط "إضافة البنود".';
    $('pd').scrollIntoView();
  }).catch(function(e){msg.textContent='فشل الاستيراد: '+e.message}).then(function(){input.value=''});
};
