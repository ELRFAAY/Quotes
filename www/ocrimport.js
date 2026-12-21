/* Import quote items from a PHOTO: offline OCR (www/ocr/, runs in a hidden iframe on the virtual origin
   https://appassets.questra/ served by MainActivity) -> editable grid -> items. Android only (iOS has no such origin). */
(function(){
var $=function(i){return document.getElementById(i)};
var frame=null,ready=null,waiting={},seq=0,S=null;
var ROLES=[['','تجاهل'],['name','الاسم / البيان'],['qty','الكمية'],['price','سعر الوحدة'],['total','الإجمالي']];
var H={name:/اسم|الصنف|البيان|بيان|البند|الوصف|description|item/i,qty:/كمي|عدد|qty|quantity/i,price:/سعر|price|unit/i,total:/اجمال|إجمال|مجموع|المبلغ|total|amount/i};
var TOTROW=/^\s*(tot|total|اجمال|إجمال|الاجمال|الإجمال|المجموع|مجموع)/i;
function isTot(r){return r.cells.some(function(c){return TOTROW.test(c.replace(/^[\s|]+/,''))})}

window.addEventListener('message',function(e){
  var d=e.data;if(!d||d.q!=='ocr')return;
  if(d.t==='ready'&&ready){ready.ok();ready=null}
  var w=waiting[d.id];if(!w)return;
  if(d.t==='st')w.prog(d.m);else if(d.t==='pr')w.prog('قراءة الجدول... خلية '+d.n+' من '+d.total);
  else if(d.t==='done'){delete waiting[d.id];w.ok(d)}else if(d.t==='err'){delete waiting[d.id];w.no(new Error(d.m))}
});
function start(){
  if(ready)return ready.p;
  var r={};r.p=new Promise(function(ok,no){r.ok=ok;r.no=no});ready=r;
  frame=document.createElement('iframe');frame.src='https://appassets.questra/ocr.html';frame.style.cssText='position:absolute;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  setTimeout(function(){if(ready===r){ready=null;frame.remove();frame=null;r.no(new Error('noengine'))}},10000);
  return r.p;
}
function run(file,prog){
  if(window.IOS)return Promise.reject(new Error('ios'));
  return (frame&&!ready?Promise.resolve():(prog('تشغيل محرك القراءة...'),start())).then(function(){
    return new Promise(function(ok,no){
      var id=++seq,last='تجهيز الصورة...',idle=window.QOCR_IDLE_MS||150000,timer=null;
      var arm=function(){clearTimeout(timer);timer=setTimeout(function(){delete waiting[id];no(new Error('القراءة وقفت عند: '+last+' — اقفل التطبيق وافتحه وجرب تاني، أو الصق البنود يدوي.'))},idle)};
      var wrap=function(f){return function(x){clearTimeout(timer);f(x)}};
      waiting[id]={ok:wrap(ok),no:wrap(no),prog:function(m){last=m;arm();prog(m)}};
      arm();frame.contentWindow.postMessage({q:'ocr',t:'run',id:id,blob:file},'*');
    });
  });
}

/* ---------- helpers ---------- */
function latin(s){return String(s||'').replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/٫/g,'.')}
function toNum(s){ /* "8,400جنيه" -> 8400 ; keeps decimals ; null when there is no number */
  s=latin(s).replace(/ج.*$/,'').replace(/[^\d.,]/g,'');if(!s)return null;
  if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,'');else s=s.replace(/,/g,'.');
  var n=parseFloat(s);return isFinite(n)?n:null;
}
function digits(s){return latin(s).replace(/\D/g,'')}
function clr(s){return String(s||'').replace(/جنيه|جنية|ج\.م|EGP/g,'').replace(/\s+/g,' ').trim()}
function isNumCol(rows,c){var n=0,t=0;rows.forEach(function(r){if(r.cells[c]){t++;if(/^[\d.,\s]*(جنيه|جنية|ج\.م)?$/.test(latin(r.cells[c]).trim())&&toNum(r.cells[c])!==null)n++}});return t>0&&n>=t*0.6}

/* ---------- state ---------- */
function build(rowsIn){
  var w=0;rowsIn.forEach(function(r){w=Math.max(w,r.length)});
  var rows=rowsIn.map(function(r){var c=r.slice();while(c.length<w)c.push('');
    c=c.map(function(x,i){return/[\u0600-\u06FF]/.test(x)?x.replace(/[A-Za-z]{2,}/g,'').replace(/\s+/g,' ').trim():x});
    return{cells:c,on:true}});
  var roles=[];for(var i=0;i<w;i++)roles.push('');
  /* header row? use its words to name the columns, then drop it */
  var hi=-1;rows.slice(0,3).some(function(r,i){var hits=r.cells.filter(function(c){return H.name.test(c)||H.qty.test(c)||H.price.test(c)||H.total.test(c)}).length;if(hits>=2){hi=i;return true}});
  if(hi>=0){rows[hi].cells.forEach(function(c,i){['name','qty','price','total'].some(function(k){if(H[k].test(c)&&roles.indexOf(k)<0){roles[i]=k;return true}})});rows.forEach(function(r,i){if(i<=hi)r.on=false})}
  /* no (or partial) header: guess from the content */
  if(roles.indexOf('qty')<0||roles.indexOf('price')<0||roles.indexOf('name')<0){
    var nums=[];for(var c=0;c<w;c++)if(isNumCol(rows,c))nums.push(c);
    var txt=[];for(c=0;c<w;c++)if(nums.indexOf(c)<0&&rows.some(function(r){return r.cells[c]}))txt.push(c);
    if(roles.indexOf('name')<0&&txt.length)roles[txt[0]]='name';
    if(txt.length>1&&hi<0)roles[txt[1]]='name';          /* extra text column (size...) is merged into the name */
    var free=nums.filter(function(c){return !roles[c]});
    if(roles.indexOf('qty')<0&&free.length){roles[free[0]]='qty';free.shift()}
    if(roles.indexOf('price')<0&&free.length){roles[free[0]]='price';free.shift()}
    if(roles.indexOf('total')<0&&free.length)roles[free[0]]='total';
  }
  /* an extra text column next to the name (size) joins the name */
  for(var j=0;j<w;j++)if(!roles[j]&&hi>=0&&roles.indexOf('name')>=0&&!isNumCol(rows,j)&&rows.some(function(r){return r.on&&r.cells[j]}))roles[j]='name';
  rows.forEach(function(r){var filled=r.cells.filter(function(x){return x}).length;if(isTot(r)||filled<2)r.on=false});
  return{rows:rows,roles:roles};
}
/* qty x price = total fixes for the usual OCR slips: junk digit in front, or a lost leading digit */
function fixRow(r,rl){
  var q=rl.indexOf('qty'),p=rl.indexOf('price'),t=rl.indexOf('total');if(q<0||p<0||t<0)return;
  var Q=toNum(r.cells[q]),P=toNum(r.cells[p]),T=toNum(r.cells[t]);if(!Q)return;
  if(P!==null&&T!==null&&Math.abs(Q*P-T)<0.01)return;
  var tr=digits(r.cells[t]),pr=digits(r.cells[p]),i,done=false;
  for(i=0;i<=Math.min(3,tr.length-1)&&!done;i++){var T2=parseInt(tr.slice(i),10);
    if(isNaN(T2))continue;
    if(P!==null&&Math.abs(Q*P-T2)<0.01){r.cells[t]=String(T2);done=true;break}
    if(T2%Q===0){var P2=String(T2/Q);if(!pr||P2.slice(-pr.length)===pr||pr.slice(-P2.length)===P2){r.cells[t]=String(T2);r.cells[p]=P2;done=true;break}}
  }
}
function itemsOf(){
  var rl=S.roles,out=[];
  S.rows.forEach(function(r){
    if(!r.on)return;
    var nm=[],q='',p='',t='';
    rl.forEach(function(k,i){var c=clr(r.cells[i]);if(k==='name'&&c)nm.push(c);if(k==='qty'&&!q)q=c;if(k==='price'&&!p)p=c;if(k==='total'&&!t)t=c});
    var Q=toNum(q),P=toNum(p),T=toNum(t);
    if(P===null&&T!==null&&Q)P=Math.round(T/Q*100)/100;
    out.push({name:nm.join(' '),qty:Q===null?'':String(Q),price:P===null?'':String(P),T:T,Q:Q,P:P});
  });
  return out;
}
function writtenTotal(){ /* the figure on the "Total" row of the photo */
  var best=null;S.rows.forEach(function(r){if(isTot(r)){r.cells.forEach(function(c){var n=toNum(c);if(n!==null&&(best===null||n>best))best=n})}});return best;
}

/* ---------- UI ---------- */
var css='#og{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}#og.on{display:flex}#og .ogc{background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:14px;width:min(100%,540px);max-height:72%;display:flex;flex-direction:column;padding:10px;box-sizing:border-box;box-shadow:0 8px 30px rgba(0,0,0,.4)}#og h3{margin:0 0 4px;font-size:16px}#ogmsg{font-size:13px;opacity:.8;margin-bottom:6px}#og .tw{overflow:auto;flex:1 1 auto;min-height:60px;border:1px solid var(--bd);border-radius:10px;background:var(--sf)}#og table{border-collapse:collapse;direction:rtl;min-width:100%}#og td,#og th{border:1px solid var(--bd);padding:1px;vertical-align:top}#og th{background:var(--bg);min-width:84px;position:sticky;top:0;z-index:1}#og td input{width:100%;min-width:76px;border:0;background:transparent;color:inherit;font:inherit;font-size:14px;padding:6px 5px;box-sizing:border-box}#og td.n{width:30px;text-align:center;min-width:30px}#og td.n input{min-width:0;width:20px;height:20px;padding:0}#og tr.off td{opacity:.4;text-decoration:line-through}#og tr.bad td.c{background:rgba(255,160,0,.18)}#og select{width:100%;font-size:13px;padding:4px}#og .cb{display:flex;gap:3px;margin-top:3px}#og .cb button,#og .rb{font-size:12px;padding:4px 5px;flex:1}#og .bar{display:flex;gap:8px;margin:8px 0 0}#og .bar button{flex:1;min-width:0;padding:10px}#ogsum{margin:6px 0 0;font-size:13px}#ogimg{max-width:100%;border:1px solid var(--bd);border-radius:8px}#og details{font-size:13px}#og .x{color:var(--dng)}';
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ui(){
  if($('og'))return;
  var st=el('style');st.textContent=css;document.head.appendChild(st);
  var o=el('div');o.id='og';o.innerHTML='<div class="ogc"><h3>الجدول اللي اتقرا</h3><div id="ogmsg"></div><details id="ogd"><summary>الصورة الأصلية</summary><img id="ogimg" alt=""></details><div class="tw"><table id="ogt"></table></div><div id="ogsum"></div><div class="bar"><button id="ogadd" class="main">إضافة للعرض</button><button id="ogx">إلغاء</button></div></div>';
  document.body.appendChild(o);
  $('ogx').onclick=close;$('ogadd').onclick=add;
}
function close(){$('og').classList.remove('on');S=null}
function render(){
  var t=$('ogt'),w=S.roles.length,h='<tr><th class="n"></th>';
  S.roles.forEach(function(k,i){
    h+='<th><select data-c="'+i+'">'+ROLES.map(function(r){return'<option value="'+r[0]+'"'+(r[0]===k?' selected':'')+'>'+r[1]+'</option>'}).join('')+'</select><div class="cb"><button data-m="'+i+'" title="ادمج العمود ده مع اللي بعده">دمج ◂</button><button class="x" data-dc="'+i+'">حذف</button></div></th>';
  });
  h+='<th class="n"></th></tr>';
  S.rows.forEach(function(r,ri){
    h+='<tr class="'+(r.on?'':'off')+(r.bad?' bad':'')+'" data-r="'+ri+'"><td class="n"><input type="checkbox" data-on="'+ri+'"'+(r.on?' checked':'')+'></td>';
    r.cells.forEach(function(c,i){h+='<td class="c"><input data-r="'+ri+'" data-i="'+i+'" value="'+esc(c)+'"></td>'});
    h+='<td class="n"><button class="rb x" data-dr="'+ri+'" title="حذف الصف">✕</button><button class="rb" data-mr="'+ri+'" title="ادمج الصف ده مع اللي تحته">⤓</button></td></tr>';
  });
  t.innerHTML=h;summary();
}
function summary(){
  var it=itemsOf(),sum=0,miss=0;
  it.forEach(function(x){if(x.Q!==null&&x.P!==null)sum+=x.Q*x.P;else miss++});
  var wt=writtenTotal(),msg='عدد البنود: <b>'+it.length+'</b> — مجموع (كمية × سعر): <b>'+sum.toLocaleString('en-US')+'</b>';
  if(wt!==null)msg+=' — المكتوب في الصورة: <b>'+wt.toLocaleString('en-US')+'</b> '+(Math.abs(wt-sum)<0.01&&!miss?'✔ مطابق':'✖ مش مطابق، راجع الأرقام');
  if(miss)msg+='<br>فيه '+miss+' بند ناقص كمية أو سعر.';
  $('ogsum').innerHTML=msg;
  var ri=0;S.rows.forEach(function(r){ /* flag rows where qty x price differs from the total column */
    var q=S.roles.indexOf('qty'),p=S.roles.indexOf('price'),t=S.roles.indexOf('total');r.bad=false;
    if(q>=0&&p>=0&&t>=0){var Q=toNum(r.cells[q]),P=toNum(r.cells[p]),T=toNum(r.cells[t]);r.bad=!(Q!==null&&P!==null&&T!==null&&Math.abs(Q*P-T)<0.01)}
  });
  [].forEach.call($('ogt').querySelectorAll('tr[data-r]'),function(tr){tr.className=(S.rows[tr.dataset.r].on?'':'off')+(S.rows[tr.dataset.r].bad?' bad':'')});
}
function bind(){
  var t=$('ogt');
  t.onchange=function(e){var d=e.target;
    if(d.dataset.c!==undefined){S.roles[+d.dataset.c]=d.value;summary()}
    else if(d.dataset.on!==undefined){S.rows[+d.dataset.on].on=d.checked;summary()}};
  t.oninput=function(e){var d=e.target;if(d.dataset.i!==undefined){S.rows[+d.dataset.r].cells[+d.dataset.i]=d.value;summary()}};
  t.onclick=function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
    if(d.dc!==undefined){var c=+d.dc;S.roles.splice(c,1);S.rows.forEach(function(r){r.cells.splice(c,1)});render()}
    else if(d.m!==undefined){var c2=+d.m;if(c2+1>=S.roles.length)return;S.rows.forEach(function(r){r.cells[c2]=(r.cells[c2]+' '+r.cells[c2+1]).trim();r.cells.splice(c2+1,1)});
      if(!S.roles[c2])S.roles[c2]=S.roles[c2+1];S.roles.splice(c2+1,1);render()}
    else if(d.dr!==undefined){S.rows.splice(+d.dr,1);render()}
    else if(d.mr!==undefined){var r2=+d.mr;if(r2+1>=S.rows.length)return;var a=S.rows[r2],n=S.rows[r2+1];a.cells=a.cells.map(function(x,i){return(x+' '+n.cells[i]).trim()});S.rows.splice(r2+1,1);render()}};
}
function add(){
  var it=itemsOf().filter(function(x){return x.name||x.qty||x.price});
  if(!it.length){alert('مفيش بنود متعلّمة. اختار عمود "الاسم" على الأقل.');return}
  if(window.QAdd)window.QAdd(it.map(function(x){return[x.name,x.qty,x.price]}));
  close();var m=$('impmsg');if(m)m.textContent='اتضاف '+it.length+' بند من الصورة. راجع الأسعار والكميات.';
}
function scanMode(){var m='text';try{m=localStorage.getItem('scanmode')||'text'}catch(e){}return m==='review'||m==='auto'?m:'text'}
/* default mode (like the first versions): the read items appear as text lines in the paste box, he edits them and presses "إضافة البنود" */
function toText(){
  if(S.roles.indexOf('name')<0)return false;
  var it=itemsOf().filter(function(x){return x.name&&(x.qty||x.price)});if(!it.length)return false;
  var old=$('paste').value.trim(),ls=it.map(function(x){return x.name+' | '+x.qty+' | '+x.price});
  $('paste').value=(old?old+'\n':'')+ls.join('\n');$('pd').open=true;
  var m=$('impmsg');if(m)m.textContent='لقيت '+it.length+' بند. راجعهم وعدّل تحت واضغط "إضافة البنود".';
  $('pd').scrollIntoView();S=null;return true;
}
/* normal mode: the table is recognised and its items go straight into the quote (name, qty, price; totals = qty x price are made by the quote) */
function tryAuto(){
  if(S.roles.indexOf('name')<0)return false;
  var it=itemsOf().filter(function(x){return x.name&&(x.qty||x.price)});
  if(!it.length)return false;
  var sum=0,miss=0;it.forEach(function(x){if(x.Q!==null&&x.P!==null)sum+=x.Q*x.P;else miss++});
  var wt=writtenTotal();
  if(window.QAdd)window.QAdd(it.map(function(x){return[x.name,x.qty,x.price]}));
  var t='اتضاف '+it.length+' بند من الجدول.';
  if(miss)t+=' فيه '+miss+' بند ناقص كمية أو سعر، راجعهم.';
  if(wt!==null&&!miss&&Math.abs(wt-sum)>=0.01)t+=' المجموع ('+sum.toLocaleString('en-US')+') مش زي المكتوب في الجدول ('+wt.toLocaleString('en-US')+')، راجع الأرقام.';
  var m=$('impmsg');if(m)m.textContent=t;
  S=null;return true;
}
function open(rows,url){
  var m=build(rows);S={rows:m.rows,roles:m.roles};
  S.rows.forEach(function(r){fixRow(r,S.roles)});
  if(scanMode()==='text'&&toText())return;
  if(scanMode()==='auto'&&tryAuto())return;
  ui();bind();
  $('ogimg').src=url||'';$('ogd').style.display=url?'':'none';
  $('ogmsg').textContent='راجع الجدول وعدّل أي خانة. اختار نوع كل عمود، وشيل العلامة من أي صف مش بند.';
  render();$('og').classList.add('on');var tw=$('og').querySelector('.tw');if(tw){tw.scrollTop=0;tw.scrollLeft=0}
}
(function(){var sel=$('scanmode');if(!sel)return;sel.value=scanMode();sel.onchange=function(){try{localStorage.setItem('scanmode',sel.value)}catch(e){}}})();
window.QOCR={run:run,open:open,mode:scanMode,_build:build,_fix:fixRow,_num:toNum};

/* ---------- the button in the import box ---------- */
function wire(){
  var f=$('imgfile');if(!f)return;
  f.onchange=function(){
    var file=f.files&&f.files[0],msg=$('impmsg');if(!file)return;
    if(window.IOS){msg.textContent='قراءة الصور شغالة على أندرويد بس. على الآيفون استخدم PDF أو Word أو Excel أو اللصق.';f.value='';return}
    msg.textContent='جاري قراءة الصورة... (أول مرة ممكن تاخد دقيقة)';
    var url=URL.createObjectURL(file);
    run(file,function(t){msg.textContent=t}).then(function(r){
      msg.textContent='';
      if(!r.rows.length){msg.textContent='معرفتش أقرا بنود من الصورة. جرب صورة أوضح أو أقرب.';return}
      open(r.rows,url);
    }).catch(function(e){msg.textContent=e.message==='noengine'||e.message==='ios'?'محرك قراءة الصور مش شغال هنا (بيشتغل في تطبيق أندرويد بس).':'فشلت قراءة الصورة: '+e.message}).then(function(){f.value=''});
  };
}
wire();
})();
