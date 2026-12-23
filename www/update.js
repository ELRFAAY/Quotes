/* update from inside the app: the public GitHub release "latest" holds version.json + AlamTabreed-android.apk (CI uploads both).
   Android only. Checks once every 12 hours (silent) and shows a bar when a newer build exists; "تحديث الآن" downloads and opens the installer. */
window.QUPD=(function(){
  var $=function(i){return document.getElementById(i)},busy=false,last=null;
  function nat(n,a){return window.ATT&&ATT.native?ATT.native(n,a):Promise.reject(new Error('no'))}
  function ok(){return window.Android&&Android.call}
  function info(r){return r.curName?'النسخة الحالية: '+r.curName:''}
  function check(manual){
    if(!ok()){if(manual)$('updmsg').textContent='التحديث من جوه التطبيق شغال على أندرويد بس';return Promise.resolve(null)}
    if(manual){$('updmsg').style.color='';$('updmsg').textContent='جاري التحقق...'}
    return nat('update','check').then(function(r){
      last=r;try{localStorage.setItem('updchk',String(Date.now()))}catch(e){}
      var newer=r.code>r.cur;
      $('updinfo').textContent=info(r)+(newer?' — متاح: '+r.name:' — آخر نسخة');
      $('updsub').textContent=newer?'فيه نسخة جديدة '+r.name:info(r);
      $('updgo').textContent=newer?'تحديث الآن':'التحقق من تحديث';$('updgo').setAttribute('data-new',newer?'1':'');
      if(manual)$('updmsg').textContent=newer?'':'التطبيق على آخر نسخة ✓';
      if(newer&&!manual)bar(r);
      return r;
    }).catch(function(){if(manual){$('updmsg').style.color='var(--dng)';$('updmsg').textContent='مش قادر أوصل للنت أو مفيش نسخة منشورة لسه'}return null});
  }
  function install(){
    if(busy)return;busy=true;$('updgo').disabled=true;$('updmsg').style.color='';$('updmsg').textContent='جاري تنزيل النسخة الجديدة... (حوالي 10 ميجا)';
    nat('update','install').then(function(){$('updmsg').textContent='افتح شاشة التثبيت واضغط "تحديث"'}).catch(function(e){
      $('updmsg').style.color='var(--dng)';
      $('updmsg').textContent=e.message==='perm'?'فعّل "السماح بالتثبيت من هذا التطبيق" في الشاشة اللي فتحت، وارجع واضغط تحديث تاني':'فشل التنزيل: '+e.message;
    }).then(function(){busy=false;$('updgo').disabled=false});
  }
  function bar(r){
    if($('updbar'))return;
    var b=document.createElement('div');b.id='updbar';b.className='card';b.style.cssText='border-color:var(--acc)';
    b.innerHTML='<b>فيه نسخة جديدة '+(r.name||'')+'</b><div class="row" style="margin-top:8px"><button class="main" id="updnow" style="margin:0">تحديث الآن</button><button id="updlater">بعدين</button></div>';
    var anchor=$('bar');anchor.insertAdjacentElement('afterend',b);
    $('updlater').onclick=function(){b.remove()};
    $('updnow').onclick=function(){b.remove();if(window.PROFILE&&window.show_){}document.querySelector('#nav [data-w=profile]').click();PROFILE.open('upd');install()};
  }
  function init(){
    if(!$('updgo'))return;
    if(!ok()){$('updentry').hidden=true;return}
    $('updgo').onclick=function(){if($('updgo').getAttribute('data-new'))install();else check(true)};
    var t=+localStorage.getItem('updchk')||0;
    if(Date.now()-t>12*3600*1000)setTimeout(function(){check(false)},4000);
    else $('updsub').textContent='التحقق من تحديث';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return{check:check};
})();
