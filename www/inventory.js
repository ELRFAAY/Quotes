/* Inventory ("المخزن", was الجرد): hidden section, Android only. Data in IndexedDB 'questra' / store 'inv' (photos are shrunk JPEG data URLs).
   record: {id, name, branch, qty, origin, photo, models:[{name, details, qty}], tag (group), ord (catalogue order), at} */
var INV=(function(){
  var $=function(i){return document.getElementById(i)},db=null,items=[],editing=null,photo='';
  var ORIGINS=['صيني','هندي','مصري','تركي','إيطالي','ألماني','أمريكي','كوري','ياباني','سعودي','إماراتي'];
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function open(){return new Promise(function(ok,no){
    if(db)return ok(db);
    if(!window.indexedDB)return no(new Error('التخزين مش متاح'));
    var r=indexedDB.open('questra',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('inv',{keyPath:'id',autoIncrement:true})};
    r.onsuccess=function(){db=r.result;ok(db)};r.onerror=function(){no(r.error)};
  })}
  function tx(mode,fn){return open().then(function(d){return new Promise(function(ok,no){
    var t=d.transaction('inv',mode),st=t.objectStore('inv'),res=fn(st);
    t.oncomplete=function(){ok(res&&res.result)};t.onerror=t.onabort=function(){no(t.error)};
  })})}
  function all(){return tx('readonly',function(s){return s.getAll()})}
  function put(r){return tx('readwrite',function(s){return s.put(r)})}
  function del(id){return tx('readwrite',function(s){return s.delete(id)})}
  function exportAll(){return window.IOS?Promise.resolve([]):all().catch(function(){return[]})}
  function importAll(arr){
    if(!Array.isArray(arr)||window.IOS)return Promise.resolve();
    return tx('readwrite',function(s){s.clear();arr.forEach(function(r){s.put(r)})});
  }

  function msg(t,bad){var e=$('imsg');e.textContent=t;e.style.color=bad?'#e0334a':'#0a8a3a'}
  function branches(){var b={};QBR.list().forEach(function(x){b[x]=1});items.forEach(function(r){if(r.branch)b[r.branch]=1});return Object.keys(b).sort()}
  function tagsAll(){
    var t={};items.forEach(function(r){if(r.tag)t[r.tag]=1});
    var out=(window.QCAT||[]).map(function(g){return g.n}).filter(function(n){return t[n]});
    Object.keys(t).forEach(function(n){if(out.indexOf(n)<0)out.push(n)});return out;
  }
  function num(v){var q=parseFloat(String(v).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(',','.'));return q}
  function fmt(n){return String(Math.round(n*1000)/1000)}
  function render(){
    var br=$('ibranch').value,tg=$('itag').value,q=$('iq').value.trim().toLowerCase(),bs=branches(),ts=tagsAll();
    $('ibranch').innerHTML='<option value="">كل الفروع</option>'+bs.map(function(b){return'<option>'+esc(b)+'</option>'}).join('');
    $('ibranch').value=bs.indexOf(br)>=0?br:'';br=$('ibranch').value;
    $('itag').innerHTML='<option value="">كل المجموعات</option>'+ts.map(function(b){return'<option>'+esc(b)+'</option>'}).join('');
    $('itag').value=ts.indexOf(tg)>=0?tg:'';tg=$('itag').value;
    $('ibranches').innerHTML=bs.map(function(b){return'<option value="'+esc(b)+'">'}).join('');
    $('itags').innerHTML=ts.map(function(b){return'<option value="'+esc(b)+'">'}).join('');
    var list=items.filter(function(r){
      if(br&&r.branch!==br)return false;
      if(tg&&r.tag!==tg)return false;
      if(!q)return true;
      return(r.name+' '+r.branch+' '+(r.tag||'')+' '+r.origin+' '+(r.models||[]).map(function(m){return m.name+' '+m.details}).join(' ')).toLowerCase().indexOf(q)>=0;
    });
    var total=0;list.forEach(function(r){total+=Number(r.qty)||0});
    $('isum').textContent=list.length+' بند، إجمالي الكميات '+fmt(total);
    /* grouped by tag (المساليب لوحدها، الكيعان لوحدها...): catalogue order, then the groups you made, then items without a group */
    var by={},order=[];list.forEach(function(r){var t=r.tag||'';if(!by[t]){by[t]=[];order.push(t)}by[t].push(r)});
    order.sort(function(a,b){var x=ts.indexOf(a),y=ts.indexOf(b);if(x<0)x=a===''?9999:9000;if(y<0)y=b===''?9999:9000;return x-y});
    var open=!!(tg||q||list.length<=30);
    $('ilist').innerHTML=order.map(function(t){
      var rows=by[t].sort(function(a,b){var x=a.ord==null?1e9:a.ord,y=b.ord==null?1e9:b.ord;return x!==y?x-y:(b.at||0)-(a.at||0)}),sum=0;
      rows.forEach(function(r){sum+=Number(r.qty)||0});
      return'<details class="card igrp"'+(open?' open':'')+'><summary><b>'+esc(t||'بدون مجموعة')+'</b> <span class="tag">'+rows.length+' بند</span> <span class="igt">الإجمالي: '+fmt(sum)+'</span></summary>'+rows.map(card).join('')+'</details>';
    }).join('')||'<p>مفيش بنود. دوس "+ بند جديد".</p>';
  }
  function card(r){
    var ms=(r.models||[]).map(function(m){return'<div class="mdl"><b>'+esc(m.name)+'</b>'+(m.qty!==''&&m.qty!=null?' <span>× '+esc(m.qty)+'</span>':'')+(m.details?'<div>'+esc(m.details)+'</div>':'')+'</div>'}).join('');
    if(!r.photo&&!ms)return'<div class="irow"><div class="in"><b>'+esc(r.name)+'</b><small>'+esc(r.branch||'—')+(r.origin?' — '+esc(r.origin):'')+'</small></div><input class="qi" data-q="'+r.id+'" inputmode="decimal" dir="ltr" value="'+esc(r.qty)+'" aria-label="الكمية"><button data-e="'+r.id+'" class="x" aria-label="تعديل">✎</button><button data-d="'+r.id+'" class="x dng" aria-label="مسح">✕</button></div>';
    return'<div class="card inv"><div class="ihead">'+(r.photo?'<img src="'+r.photo+'" alt="">':'<div class="noimg">بدون صورة</div>')+
      '<div class="itxt"><b>'+esc(r.name)+'</b><div>الفرع: '+esc(r.branch||'—')+'</div><div>الكمية: '+esc(r.qty)+'</div><div>المنشأ: '+esc(r.origin||'—')+'</div></div></div>'+ms+
      '<div class="row"><button data-e="'+r.id+'">تعديل</button><button data-d="'+r.id+'" class="dng">مسح</button></div></div>';
  }
  /* first time on Android: every catalogue item goes in both branches with quantity 0 (nothing is added twice) */
  function seed(){
    var done=false;try{done=localStorage.getItem('invseed')==='1'}catch(e){}
    if(done||window.IOS||!window.QCAT)return Promise.resolve();
    return all().then(function(cur){
      var have={};cur.forEach(function(r){have[(r.branch||'')+'|'+r.name]=1});
      var br=QBR.list(),n=0,now=Date.now(),add=[];
      QCAT.forEach(function(g){g.i.forEach(function(it){br.forEach(function(b){if(!have[b+'|'+it])add.push({name:it,branch:b,qty:0,origin:'',photo:'',models:[],tag:g.n,ord:n,at:now+n})});n++})});
      return tx('readwrite',function(s){add.forEach(function(r){s.put(r)})});
    }).then(function(){try{localStorage.setItem('invseed','1')}catch(e){}});
  }
  function refresh(){return seed().then(all).then(function(a){items=a;render()}).catch(function(e){msg('مشكلة في التخزين: '+e.message,true)})}

  /* photo: shrink to max 900px JPEG */
  function shrink(file){return new Promise(function(ok,no){
    var r=new FileReader();
    r.onerror=function(){no(new Error('مقدرتش أقرأ الصورة'))};
    r.onload=function(){var im=new Image();
      im.onerror=function(){no(new Error('الملف مش صورة'))};
      im.onload=function(){var k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.7))};
      im.src=r.result};
    r.readAsDataURL(file);
  })}
  function setPhoto(d){photo=d||'';$('iprev').src=photo;$('iprev').hidden=!photo;$('irmphoto').hidden=!photo}
  function modelRow(m){
    var d=document.createElement('div');d.className='card mrow';
    d.innerHTML='<div class="row"><input class="mn" placeholder="اسم / رقم الموديل"><input class="mq" inputmode="numeric" placeholder="الكمية" style="max-width:90px"><button class="mx" style="flex:0 0 48px">✕</button></div><textarea class="md" rows="2" placeholder="التفاصيل (المقاس، القدرة، اللون...)"></textarea>';
    d.querySelector('.mn').value=m&&m.name||'';d.querySelector('.mq').value=m&&m.qty!=null?m.qty:'';d.querySelector('.md').value=m&&m.details||'';
    d.querySelector('.mx').onclick=function(){d.remove()};
    $('imodels').appendChild(d);
  }
  function openForm(r){
    editing=r?r.id:null;$('iformttl').textContent=r?'تعديل بند':'بند جديد';
    $('iname').value=r?r.name:'';$('ibr').value=r?r.branch:($('ibranch').value||'');$('iqty').value=r?r.qty:'1';$('iorig').value=r?r.origin:'';$('itg').value=r?(r.tag||''):($('itag').value||'');
    $('imodels').innerHTML='';(r&&r.models||[]).forEach(modelRow);setPhoto(r&&r.photo);
    $('iform').hidden=false;$('ilistbox').hidden=true;window.scrollTo(0,0);
  }
  function closeForm(){$('iform').hidden=true;$('ilistbox').hidden=false}
  function save(){
    var name=$('iname').value.trim();if(!name){alert('اكتب اسم البند');return}
    var q=num($('iqty').value);
    if(!isFinite(q)||q<0){alert('اكتب الكمية صح');return}
    var models=[].map.call($('imodels').children,function(d){return{name:d.querySelector('.mn').value.trim(),qty:d.querySelector('.mq').value.trim(),details:d.querySelector('.md').value.trim()}}).filter(function(m){return m.name||m.details});
    var old=items.filter(function(x){return x.id===editing})[0];
    var rec={name:name,branch:$('ibr').value.trim(),qty:q,origin:$('iorig').value.trim(),photo:photo,models:models,tag:$('itg').value.trim(),at:old?old.at:Date.now()};if(old&&old.ord!=null)rec.ord=old.ord;
    if(editing!==null)rec.id=editing;
    put(rec).then(function(){closeForm();return refresh()}).then(function(){msg('اتحفظ البند')}).catch(function(e){msg('الحفظ فشل: '+e.message,true)});
  }
  function pick(inp){
    var f=inp.files&&inp.files[0];if(!f)return;
    shrink(f).then(setPhoto).catch(function(e){alert(e.message)}).then(function(){inp.value=''});
  }
  function init(){
    $('iorigs').innerHTML=ORIGINS.map(function(o){return'<option value="'+o+'">'}).join('');
    $('inew').onclick=function(){openForm(null)};
    $('isave').onclick=save;$('icancel').onclick=closeForm;
    $('iaddm').onclick=function(){modelRow(null)};
    $('icam').onchange=function(){pick(this)};$('igal').onchange=function(){pick(this)};
    $('irmphoto').onclick=function(){setPhoto('')};
    $('ibranch').onchange=render;$('itag').onchange=render;$('iq').oninput=render;
    $('ilist').onchange=function(e){
      var id=e.target.getAttribute&&e.target.getAttribute('data-q');if(!id)return;id=+id;
      var r=items.filter(function(x){return x.id===id})[0],q=num(e.target.value);
      if(!r)return;if(!isFinite(q)||q<0){e.target.value=r.qty;msg('اكتب الكمية صح',true);return}
      r.qty=q;put(r).then(function(){e.target.value=q;render();msg('اتحفظت الكمية')}).catch(function(er){msg('الحفظ فشل: '+er.message,true)});
    };
    $('ilist').onclick=function(e){
      var id=e.target.getAttribute&&(e.target.getAttribute('data-e')||e.target.getAttribute('data-d'));if(!id)return;id=+id;
      if(e.target.getAttribute('data-e'))openForm(items.filter(function(x){return x.id===id})[0]);
      else if(confirm('تمسح البند ده؟'))del(id).then(refresh);
    };
    $('ipwsave').onclick=function(){
      var a=$('ipw1').value.trim(),b=$('ipw2').value.trim();
      if(a.length<4)return msg('الباسورد لازم 4 حروف أو أرقام على الأقل',true);
      if(a!==b)return msg('الباسوردين مش زي بعض',true);
      SEARCH.setPassword(a);$('ipw1').value=$('ipw2').value='';msg('اتغيّر الباسورد');
    };
    refresh();
  }
  return{init:init,refresh:refresh,exportAll:exportAll,names:function(){return exportAll().then(function(a){return a.map(function(r){return{name:r.name,tag:r.tag||'',models:(r.models||[]).map(function(m){return{name:m.name,details:m.details}})}})})},importAll:importAll,formOpen:function(){return!$('iform').hidden},closeForm:closeForm};
})();
