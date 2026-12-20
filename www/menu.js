/* Menu, sections, account (username, theme, backup), search and the hidden inventory. Loaded last. */
(function(){
  var $=function(i){return document.getElementById(i)};
  var T={quotes:'عروض الأسعار',attendance:'الحضور والانصراف',account:'حسابي والنسخ الاحتياطي',payroll:'الراتب',profile:'الملف الشخصي',search:'بحث',inventory:'البنود / الجرد'};
  var KEYS=['username','att','draft','opts','units','theme','invpw','persons','person','pay','pal'];
  var ANDROID_ONLY=!window.IOS;       /* inventory exists on Android only; search + the password gate are on both */
  var unlocked=false,invInited=false;
  function uname(){var u='';try{u=localStorage.getItem('username')||''}catch(e){}return u}

  /* ---- sections ---- */
  /* the two attendance fields (radius, grace) and the inventory stay hidden until the secret password is typed in the search box */
  function lockUi(){$('apriv').hidden=!unlocked;$('dinv').hidden=!(unlocked&&ANDROID_ONLY);$('dlock').hidden=!unlocked}
  function show(w){
    if(w==='inventory'&&!(unlocked&&ANDROID_ONLY))w='quotes';
    Object.keys(T).forEach(function(k){$(k).hidden=k!==w});
    $('mtitle').textContent=T[w];$('drawer').hidden=true;window.scrollTo(0,0);
    if(w==='account')$('uname').value=uname();
    if(w==='search'){$('sq').value='';$('sres').innerHTML='';setTimeout(function(){$('sq').focus()},50)}
    if(w==='payroll'||w==='profile')PAY.onShow(w);
    if(w==='inventory'&&!invInited){invInited=true;INV.init()}
    if(w==='inventory'&&INV.formOpen)INV.closeForm();
    try{if(w==='quotes'||w==='attendance'||w==='account'||w==='payroll'||w==='profile')localStorage.setItem('section',w)}catch(e){}
  }
  function who(){var u=uname();$('duser').textContent=u?'المستخدم: '+u:''}
  $('menu').onclick=function(){$('drawer').hidden=!$('drawer').hidden};
  $('dq').onclick=function(){show('quotes')};$('da').onclick=function(){show('attendance')};$('dm').onclick=function(){show('account')};
  $('dinv').onclick=function(){show('inventory')};
  $('dpay').onclick=function(){show('payroll')};$('dprof').onclick=function(){show('profile')};$('dhead').onclick=function(){show('profile')};$('pbtn').onclick=function(){show('profile')};
  $('drawer').onclick=function(e){if(e.target===this)this.hidden=true}; /* tap outside the menu closes it */
  $('dback').onclick=function(){$('drawer').hidden=true};
  window.__back=function(){
    if(!$('drawer').hidden){$('drawer').hidden=true;return true}
    if(!$('inventory').hidden&&INV.formOpen()){INV.closeForm();return true}
    if(!$('quotes').hidden)return false;
    show('quotes');return true;
  };

  /* ---- theme ---- */
  var MOON='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',SUN='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function applyTheme(){
    var t='auto';try{t=localStorage.getItem('theme')||'auto'}catch(e){}
    var d=t==='dark'||(t==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme',d?'dark':'light');$('theme').value=t;$('tbtn').innerHTML=d?SUN:MOON;
  }
  $('tbtn').onclick=function(){var d=document.documentElement.getAttribute('data-theme')==='dark';try{localStorage.setItem('theme',d?'light':'dark')}catch(e){}applyTheme()};
  $('theme').onchange=function(){try{localStorage.setItem('theme',this.value)}catch(e){}applyTheme()};
  if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
  applyTheme();

  /* ---- account: username ---- */
  $('usave').onclick=function(){
    var n=$('uname').value.trim();
    if(!n){$('umsg').style.color='#b00020';$('umsg').textContent='اكتب الاسم الأول';return}
    try{localStorage.setItem('username',n)}catch(e){}
    ATT.setName(n);PAY.setName(n);who();$('umsg').style.color='#0a8a3a';$('umsg').textContent='اتحفظ الاسم، وبقى اسم الموظف في الحضور والتقرير';
  };

  /* ---- account: backup / restore (inventory with photos included when it exists) ---- */
  function bmsg(t,bad){$('bmsg').style.color=bad?'#e0334a':'#0a8a3a';$('bmsg').textContent=t}
  $('bsave').onclick=function(){
    var data={};KEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(v!==null)data[k]=v}catch(e){}});
    INV.exportAll().then(function(inv){
      var o=JSON.stringify({app:'questra',v:2,at:new Date().toISOString(),data:data,inv:inv}),d=new Date();
      var name='كويسترا نسخة احتياطية '+d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+'.json';
      if(window.Android&&Android.save){var b=new TextEncoder().encode(o),s='';for(var i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));Android.save(name,btoa(s))}
      else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'application/json'}));a.download=name;a.click()}
      bmsg('جاري الحفظ... ابعت الملف لنفسك عشان تلاقيه على الموبايل الجديد');
    }).catch(function(e){bmsg('النسخة فشلت: '+e.message,true)});
  };
  $('bfile').onchange=function(){
    var f=this.files&&this.files[0],inp=this;if(!f)return;
    var r=new FileReader();
    r.onload=function(){
      var o=null;try{o=JSON.parse(r.result)}catch(e){}
      if(!o||o.app!=='questra'||!o.data){bmsg('الملف ده مش نسخة احتياطية من كويسترا',true);inp.value='';return}
      var logs=0;try{logs=Object.keys(JSON.parse(o.data.att||'{}').logs||{}).length}catch(e){}
      if(!confirm('هتستبدل بيانات الموبايل ده بنسخة '+(o.at?o.at.slice(0,10):'')+' ('+logs+' يوم حضور'+(Array.isArray(o.inv)&&o.inv.length&&ANDROID_ONLY?'، '+o.inv.length+' بند جرد':'')+'). تكمل؟')){inp.value='';return}
      KEYS.forEach(function(k){try{localStorage.removeItem(k);if(typeof o.data[k]==='string')localStorage.setItem(k,o.data[k])}catch(e){}});
      try{localStorage.setItem('section','account')}catch(e){}
      (ANDROID_ONLY&&Array.isArray(o.inv)?INV.importAll(o.inv):Promise.resolve()).catch(function(){}).then(function(){location.reload()});
    };
    r.onerror=function(){bmsg('مقدرتش أقرأ الملف',true)};
    r.readAsText(f);
  };

  /* ---- search (Android only) ---- */
  function unlock(){
    unlocked=true;lockUi();$('sq').value='';$('sres').innerHTML='';show(ANDROID_ONLY?'inventory':'attendance');
  }
  function lock(){unlocked=false;lockUi();show('quotes')}
  $('dlock').onclick=lock;
  {
    $('sbtn').hidden=false;
    $('sbtn').onclick=function(){show('search')};
    $('sq').oninput=function(){
      var q=this.value;
      if(SEARCH.isSecret(q)){unlock();return}
      var res=SEARCH.run(q),h='';
      res.slice(0,40).forEach(function(r,i){h+='<button class="res" data-i="'+i+'"><b></b><small></small></button>'});
      $('sres').innerHTML=q.trim()&&!res.length?'<p>مفيش نتايج</p>':h;
      [].forEach.call($('sres').querySelectorAll('.res'),function(b,i){b.querySelector('b').textContent=res[i].title;b.querySelector('small').textContent=res[i].sub;b.onclick=function(){show(res[i].go)}});
    };
    $('sq').onkeydown=function(e){if(e.key==='Enter'&&SEARCH.isSecret(this.value))unlock()};
    $('ilock').onclick=lock;
  }

  lockUi();who();ATT.init();PAY.init(); /* always: re-creates the reminders after a restore or a new phone */
  var s=null;try{s=localStorage.getItem('section')}catch(e){}
  show(s==='attendance'||s==='account'||s==='payroll'||s==='profile'?s:'quotes');
})();
