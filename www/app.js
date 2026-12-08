var $=function(i){return document.getElementById(i)};
function today(){var d=new Date(),p=function(n){return(n<10?'0':'')+n};return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()}
function latin(s){return String(s).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/٫/g,'.').replace(/[,٬\s]/g,'')}
function num(s){s=latin(s);if(s==='')return null;var n=Number(s);return isFinite(n)&&n>=0?n:NaN}
function commas(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function money(c){var r=c%100;return commas(Math.floor(c/100))+(r?'.'+(r<10?'0':'')+r:'')}

function addItem(d,q,p){
  var e=document.createElement('div');e.className='item';
  e.innerHTML='<input class="d" placeholder="البيان"><div class="row"><input class="q" inputmode="decimal" placeholder="العدد"><input class="p" inputmode="decimal" placeholder="سعر الوحدة"><button class="del">✕</button></div>';
  e.querySelector('.d').value=d||'';e.querySelector('.q').value=q||'';e.querySelector('.p').value=p||'';
  e.querySelector('.del').onclick=function(){e.remove();refresh()};
  $('items').appendChild(e);
}
function raw(){return [].map.call(document.querySelectorAll('.item'),function(e){return[e.querySelector('.d').value,e.querySelector('.q').value,e.querySelector('.p').value]})}
function read(pct){
  var items=[],total=0,bad=false,priced=false,k=10000+Math.round((pct||0)*100);
  raw().forEach(function(r){
    if(!r[0].trim()&&!r[1].trim()&&!r[2].trim())return;
    var q=num(r[1]),p=num(r[2]);
    if(Number.isNaN(q)||Number.isNaN(p)){bad=true;return}
    var u=p===null?null:Math.round(Math.round(p*100)*k/10000),t=(u===null||q===null)?null:Math.round(q*u);
    if(t!==null){total+=t;priced=true}
    items.push({d:r[0].trim(),q:q===null?'':String(q),u:u,t:t});
  });
  return{items:items,total:priced?total:null,bad:bad};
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
  else{
    var hi=read(p).total||0,a=$('co').value==='ic'?['Intercool',hi,'United',r.total||0]:['United',hi,'Intercool',r.total||0];
    t.textContent='إجمالي '+a[0]+': '+money(a[1])+'  |  إجمالي '+a[2]+': '+money(a[3]);
  }
  try{localStorage.setItem('draft',JSON.stringify({c:$('client').value,dt:$('date').value,i:raw()}))}catch(e){}
  try{localStorage.setItem('opts',JSON.stringify({f:$('fmt').value,m:$('mk').checked,p:$('pct').value,c:$('co').value}))}catch(e){}
  $('ic').textContent='حفظ Intercool ('+($('fmt').value==='pdf'?'PDF':'Word')+')';
  $('un').textContent='حفظ United ('+($('fmt').value==='pdf'?'PDF':'Word')+')';
}

function b64(a){var s='';for(var i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)}
/* file name = client name + " عرض سعر" (a leading "شركة" is dropped); falls back to company + date */
function fileBase(client,kind,iso){
  var c=client.replace(/[\\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/^\s*شركة\s+/,'').replace(/\s+/g,' ').trim();
  return c?c+' عرض سعر':(kind==='ic'?'Intercool':'United')+'_quote_'+iso;
}
function make(kind){
  var p=markPct();
  if(p===null)return alert('اكتب نسبة فرق السعر صح (رقم من 0 لـ 100)');
  var data=read(kind===$('co').value?p:0);
  if(data.bad)return alert('فيه رقم مكتوب غلط في العدد أو السعر');
  if(!data.items.length)return alert('اكتب بند واحد على الأقل');
  var btn=$(kind),pdf=$('fmt').value==='pdf';btn.disabled=true;
  var d=new Date(),iso=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  var client=$('client').value.trim(),date=latin($('date').value);
  var name=fileBase(client,kind,iso)+(pdf?'.pdf':'.docx');
  new Promise(function(ok){ok(pdf?QPDF.make(kind,client,date,data,money):qdocxMake(kind,client,date,data))}).then(function(out){
    if(window.Android)Android.save(name,b64(out));
    else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:pdf?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));a.download=name;a.click()}
  }).catch(function(e){alert('حصل خطأ: '+e.message)}).then(function(){btn.disabled=false});
}
$('add').onclick=function(){addItem();refresh()};
$('addPaste').onclick=function(){
  var skipped=[];
  $('paste').value.split('\n').forEach(function(l){
    if(!l.trim())return;
    var x=l.split(/[|\t]/).map(function(s){return s.trim()});
    if(x.length>3){skipped.push(l);return}
    raw().forEach(function(r,i){if(!r.join('').trim())document.querySelectorAll('.item')[i].remove()});
    addItem(x[0],x[1],x[2]);
  });
  $('paste').value=skipped.join('\n');refresh();
};
$('ic').onclick=function(){make('ic')};$('un').onclick=function(){make('un')};
$('clear').onclick=function(){if(!confirm('تمسح العرض الحالي؟'))return;$('client').value='';$('date').value=today();$('items').innerHTML='';addItem();refresh()};
document.addEventListener('input',function(e){if(e.target.id!=='paste')refresh()});
document.addEventListener('change',function(e){if(/^(fmt|mk|pct|co)$/.test(e.target.id))refresh()});
(function(){
  var s=null;try{s=JSON.parse(localStorage.getItem('draft'))}catch(e){}
  $('client').value=s?s.c:'';
  var has=s&&s.i.some(function(r){return r.join('').trim()});
  $('date').value=has?s.dt:today();
  if(has)s.i.forEach(function(r){addItem(r[0],r[1],r[2])});else addItem();
  var o=null;try{o=JSON.parse(localStorage.getItem('opts'))}catch(e){}
  if(o){$('fmt').value=o.f==='docx'?'docx':'pdf';$('mk').checked=!!o.m;$('pct').value=o.p||'1.5';$('co').value=o.c==='un'?'un':'ic'}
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
