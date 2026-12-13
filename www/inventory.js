/* Inventory ("البنود / الجرد"): hidden section, Android only. Data in IndexedDB 'questra' / store 'inv' (photos are shrunk JPEG data URLs).
   record: {id, name, branch, qty, origin, photo, models:[{name, details, qty}], at} */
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
  function branches(){var b={};items.forEach(function(r){if(r.branch)b[r.branch]=1});return Object.keys(b).sort()}
  function render(){
    var br=$('ibranch').value,q=$('iq').value.trim().toLowerCase(),bs=branches();
    $('ibranch').innerHTML='<option value="">كل الفروع</option>'+bs.map(function(b){return'<option>'+esc(b)+'</option>'}).join('');
    $('ibranch').value=bs.indexOf(br)>=0?br:'';br=$('ibranch').value;
    $('ibranches').innerHTML=bs.map(function(b){return'<option value="'+esc(b)+'">'}).join('');
    var list=items.filter(function(r){
      if(br&&r.branch!==br)return false;
      if(!q)return true;
      return(r.name+' '+r.branch+' '+r.origin+' '+(r.models||[]).map(function(m){return m.name+' '+m.details}).join(' ')).toLowerCase().indexOf(q)>=0;
    }).sort(function(a,b){return(b.at||0)-(a.at||0)});
    var total=0;list.forEach(function(r){total+=Number(r.qty)||0});
    $('isum').textContent=list.length+' بند، إجمالي الكميات '+total;
    $('ilist').innerHTML=list.map(function(r){
      var ms=(r.models||[]).map(function(m){return'<div class="mdl"><b>'+esc(m.name)+'</b>'+(m.qty!==''&&m.qty!=null?' <span>× '+esc(m.qty)+'</span>':'')+(m.details?'<div>'+esc(m.details)+'</div>':'')+'</div>'}).join('');
      return'<div class="card inv"><div class="ihead">'+(r.photo?'<img src="'+r.photo+'" alt="">':'<div class="noimg">بدون صورة</div>')+
        '<div class="itxt"><b>'+esc(r.name)+'</b><div>الفرع: '+esc(r.branch||'—')+'</div><div>الكمية: '+esc(r.qty)+'</div><div>المنشأ: '+esc(r.origin||'—')+'</div></div></div>'+ms+
        '<div class="row"><button data-e="'+r.id+'">تعديل</button><button data-d="'+r.id+'" class="dng">مسح</button></div></div>';
    }).join('')||'<p>مفيش بنود. دوس "+ بند جديد".</p>';
  }
  function refresh(){return all().then(function(a){items=a;render()}).catch(function(e){msg('مشكلة في التخزين: '+e.message,true)})}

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
    $('iname').value=r?r.name:'';$('ibr').value=r?r.branch:($('ibranch').value||'');$('iqty').value=r?r.qty:'1';$('iorig').value=r?r.origin:'';
    $('imodels').innerHTML='';(r&&r.models||[]).forEach(modelRow);setPhoto(r&&r.photo);
    $('iform').hidden=false;$('ilistbox').hidden=true;window.scrollTo(0,0);
  }
  function closeForm(){$('iform').hidden=true;$('ilistbox').hidden=false}
  function save(){
    var name=$('iname').value.trim();if(!name){alert('اكتب اسم البند');return}
    var q=parseFloat(String($('iqty').value).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}));
    if(!isFinite(q)||q<0){alert('اكتب الكمية صح');return}
    var models=[].map.call($('imodels').children,function(d){return{name:d.querySelector('.mn').value.trim(),qty:d.querySelector('.mq').value.trim(),details:d.querySelector('.md').value.trim()}}).filter(function(m){return m.name||m.details});
    var old=items.filter(function(x){return x.id===editing})[0];
    var rec={name:name,branch:$('ibr').value.trim(),qty:q,origin:$('iorig').value.trim(),photo:photo,models:models,at:old?old.at:Date.now()};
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
    $('ibranch').onchange=render;$('iq').oninput=render;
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
  return{init:init,refresh:refresh,exportAll:exportAll,importAll:importAll,formOpen:function(){return!$('iform').hidden},closeForm:closeForm};
})();
