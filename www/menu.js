/* Menu, sections, account (username, theme, backup), search and the hidden inventory. Loaded last. */
(function(){
  var $=function(i){return document.getElementById(i)};
  var T={quotes:'عروض الأسعار',attendance:'الحضور والانصراف',account:'حسابي والنسخ الاحتياطي',payroll:'الراتب',profile:'الإعدادات',search:'بحث',inventory:'البنود / الجرد'};
  var KEYS=['username','att','draft','opts','units','theme','invpw','persons','person','pay','pal','blur','qhist','bkat','scanmode'];
  var ANDROID_ONLY=!window.IOS;       /* inventory exists on Android only; search + the password gate are on both */
  var unlocked=false,invInited=false;
  function uname(){var u='';try{u=localStorage.getItem('username')||''}catch(e){}return u}

  /* ---- sections ---- */
  /* the two attendance fields (radius, grace) and the inventory stay hidden until the secret password is typed in the search box */
  function lockUi(){$('apriv').hidden=!unlocked;$('dinv').hidden=!(unlocked&&ANDROID_ONLY);$('dlock').hidden=!unlocked}
  function show(w){
    if(w==='inventory'&&!(unlocked&&ANDROID_ONLY))w='quotes';
    if(w==='payroll'&&!payOk){askPay(function(){show('payroll')});return}
    Object.keys(T).forEach(function(k){$(k).hidden=k!==w});
    [].forEach.call(document.querySelectorAll('#nav button'),function(b){b.classList.toggle('on',b.getAttribute('data-w')===w)});
    $('mtitle').textContent=T[w];QUI.drawer(false);window.scrollTo(0,0);
    if(w==='account'){$('uname').value=uname();QFILES.init();$('fcard').hidden=!(window.Android&&Android.keep)}
    if(w==='search'){$('sq').value='';$('sres').innerHTML='';setTimeout(function(){$('sq').focus()},50)}
    if(w==='payroll'||w==='profile')PAY.onShow(w);
    if(w==='inventory'&&!invInited){invInited=true;INV.init()}
    if(w==='inventory'&&INV.formOpen)INV.closeForm();
    try{if(w==='quotes'||w==='attendance'||w==='account'||w==='payroll'||w==='profile')localStorage.setItem('section',w)}catch(e){}
  }
  /* payroll lock: fingerprint/face (the phone's own screen lock) first; when that is not there or is cancelled, the secret code */
  var payOk=false;
  function askPay(done){
    function ok(){payOk=true;done()}
    function code(msg){
      var o=document.createElement('div');o.id='plock';
      o.innerHTML='<div class="card"><b>الراتب مقفول</b><div style="margin:6px 0;font-size:14px">'+msg+'</div><input id="plpw" type="password" inputmode="numeric" dir="ltr" autocomplete="off"><div id="plm" class="neg" style="min-height:20px;margin-top:6px"></div><div class="row"><button class="main" id="plok" style="margin:0">فتح</button><button id="plno">إلغاء</button></div></div>';
      document.body.appendChild(o);$('plpw').focus();
      function go(){if(SEARCH.isSecret($('plpw').value)){o.remove();ok()}else $('plm').textContent='الرمز غلط'}
      $('plok').onclick=go;$('plpw').onkeydown=function(e){if(e.key==='Enter')go()};$('plno').onclick=function(){o.remove()};
    }
    if(window.Android&&Android.call&&ATT.native)ATT.native('auth','فتح الراتب').then(ok).catch(function(){code('اكتب الرمز السري (البصمة مش متاحة أو اتلغت)')});
    else code('اكتب الرمز السري');
  }
  [].forEach.call(document.querySelectorAll('#nav button'),function(b){b.onclick=function(){show(b.getAttribute('data-w'))}});
  function who(){var u=uname();$('duser').textContent=u?'المستخدم: '+u:''}
  $('menu').onclick=function(){QUI.drawer($('drawer').hidden)};
  $('dq').onclick=function(){show('quotes')};$('da').onclick=function(){show('attendance')};$('dm').onclick=function(){show('account')};
  $('dinv').onclick=function(){show('inventory')};
  $('dpay').onclick=function(){show('payroll')};$('dgear').onclick=function(){show('profile')};$('dhead').onclick=function(){show('profile')};$('pbtn').onclick=function(){show('profile')};
  $('drawer').onclick=function(e){if(e.target===this)QUI.drawer(false)}; /* tap outside the menu closes it */
  $('dback').onclick=function(){QUI.drawer(false)};
  window.__back=function(){
    if(!$('drawer').hidden){QUI.drawer(false);return true}
    if(!$('inventory').hidden&&INV.formOpen()){INV.closeForm();return true}
    if(!$('quotes').hidden)return false;
    show('quotes');return true;
  };

  /* ---- theme ---- */
  var MOON='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',SUN='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function applyTheme(){
    var t='auto';try{t=localStorage.getItem('theme')||'auto'}catch(e){}
    var d=t==='dark'||(t==='auto'&&QUI.sysDark());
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
      var name='عالم التبريد نسخة احتياطية '+d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+'.json';
      if(window.Android&&Android.save){var b=new TextEncoder().encode(o),s='';for(var i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));Android.save(name,btoa(s))}
      else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'application/json'}));a.download=name;a.click()}
      try{localStorage.setItem('bkat',String(Date.now()))}catch(e){}bmsg('جاري الحفظ... ابعت الملف لنفسك عشان تلاقيه على الموبايل الجديد');
    }).catch(function(e){bmsg('النسخة فشلت: '+e.message,true)});
  };
  $('bfile').onchange=function(){
    var f=this.files&&this.files[0],inp=this;if(!f)return;
    var r=new FileReader();
    r.onload=function(){
      var o=null;try{o=JSON.parse(r.result)}catch(e){}
      if(!o||o.app!=='questra'||!o.data){bmsg('الملف ده مش نسخة احتياطية من التطبيق',true);inp.value='';return}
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
  function lock(){unlocked=false;payOk=false;lockUi();show('quotes')}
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

  /* monthly backup reminder: a bar under the title when the last backup is older than 30 days (snooze 3 days) */
  (function(){
    var DAY=864e5,now=Date.now(),last=+localStorage.getItem('bkat')||0,snz=+localStorage.getItem('bksnz')||0;
    if(!last){try{localStorage.setItem('bkat',String(now))}catch(e){}return}  /* first run: start the 30 days now */
    if(now-last<30*DAY||now<snz)return;
    var b=document.createElement('div');b.className='card';b.style.cssText='border-color:var(--acc)';
    b.innerHTML='<b>فاكر النسخة الاحتياطية؟</b><div style="margin:6px 0">عدّى أكتر من شهر على آخر نسخة.</div><div class="row"><button class="main" id="bkgo" style="margin:0">اعمل نسخة دلوقتي</button><button id="bkno">بعدين</button></div>';
    $('bar').insertAdjacentElement('afterend',b);
    $('bkgo').onclick=function(){b.remove();show('account')};
    $('bkno').onclick=function(){try{localStorage.setItem('bksnz',String(Date.now()+3*DAY))}catch(e){}b.remove()};
  })();
  lockUi();who();ATT.init();PAY.init(); /* always: re-creates the reminders after a restore or a new phone */
  var s=null;try{s=localStorage.getItem('section')}catch(e){}
  show(s==='attendance'||s==='account'||s==='payroll'||s==='profile'?s:'quotes');
})();
