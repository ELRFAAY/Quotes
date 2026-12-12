/* Attendance section: check in/out with face check + workplace location, month table, PDF report.
   Data lives in localStorage 'att'. Native pieces come from window.Android via native(). */
var ATT=(function(){
  var DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var $=function(i){return document.getElementById(i)};
  var NID=0,NCB={},S;

  /* ---- native bridge (falls back to the browser so the page can be tested) ---- */
  window.__nat=function(id,r){var f=NCB[id];delete NCB[id];if(f)f(r)};
  function native(name,arg){
    return new Promise(function(ok,no){
      if(window.Android&&Android.call){
        var id=++NID;NCB[id]=function(r){r&&r.err?no(new Error(r.err)):ok(r)};Android.call(id,name,arg||'');return;
      }
      if(name==='location'&&navigator.geolocation)return navigator.geolocation.getCurrentPosition(function(p){ok({lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,mock:false})},function(e){no(new Error('الموقع مش متاح'))});
      ok({ok:true});
    });
  }

  /* ---- data ---- */
  function load(){
    var d=null;try{d=JSON.parse(localStorage.getItem('att'))}catch(e){}
    d=d||{};
    return{name:d.name||'',inT:d.inT||'09:00',outT:d.outT||'17:00',off:Array.isArray(d.off)?d.off:[5],radius:d.radius||100,grace:d.grace||0,home:d.home||null,start:d.start||null,logs:d.logs||{}};
  }
  function save(){try{localStorage.setItem('att',JSON.stringify(S))}catch(e){}}
  function p2(n){return(n<10?'0':'')+n}
  function key(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  function mins(t){var a=String(t||'').split(':');return a.length<2||isNaN(a[0])||isNaN(a[1])?null:(+a[0])*60+(+a[1])}
  function hm(m){m=Math.max(0,Math.round(m));return Math.floor(m/60)+':'+p2(m%60)}
  function dist(a,b,c,d){var R=6371000,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.sqrt(h))}

  /* ---- month figures (also used by the PDF) ---- */
  function month(y,m){ /* m = 0..11 */
    var rows=[],n=new Date(y,m+1,0).getDate(),today=key(new Date()),st=0;
    var T={hours:0,present:0,absent:0,late:0,lateMin:0,working:0};
    var offIn=mins(S.inT);
    for(var d=1;d<=n;d++){
      var dt=new Date(y,m,d),k=key(dt),L=S.logs[k]||{},off=S.off.indexOf(dt.getDay())>=0;
      if(off&&!L.in)continue;
      var r={k:k,d:d,day:DAYS[dt.getDay()],in:L.in||'',out:L.out||'',h:0,late:0,absent:false,future:k>today};
      if(!r.future)T.working++;
      var a=mins(L.in),b=mins(L.out);
      if(a!==null){
        T.present++;
        if(b!==null&&b>a){r.h=b-a;T.hours+=r.h}
        var lt=a-offIn;if(lt>S.grace&&offIn!==null){r.late=lt;T.late++;T.lateMin+=lt}
      }else if(k<today&&(!S.start||k>=S.start)){r.absent=true;T.absent++}
      rows.push(r);
    }
    return{rows:rows,t:T};
  }

  /* ---- screen ---- */
  var cur=new Date();
  function cmonth(){var v=$('amonth').value.split('-');return[+v[0],+v[1]-1]}
  function msg(t,bad){var e=$('amsg');e.textContent=t;e.style.color=bad?'#b00020':'#0a6b2f'}
  function render(){
    var c=cmonth(),M=month(c[0],c[1]),h='';
    var T=M.t;
    $('astats').innerHTML='<div><b>'+hm(T.hours)+'</b>ساعات الشغل</div><div><b>'+T.present+'</b>أيام حضور</div><div><b>'+T.absent+'</b>أيام غياب</div><div><b>'+T.late+'</b>مرات تأخير</div><div><b>'+hm(T.lateMin)+'</b>إجمالي التأخير</div>';
    M.rows.forEach(function(r){
      h+='<tr'+(r.absent?' class="ab"':'')+'><td>'+r.d+'</td><td>'+r.day+'</td><td>'+(r.in||(r.absent?'غياب':'—'))+'</td><td>'+(r.out||'—')+'</td><td>'+(r.h?hm(r.h):'—')+'</td><td>'+(r.late?hm(r.late):'—')+'</td><td>'+(S.logs[r.k]?'<button class="x" data-k="'+r.k+'">✕</button>':'')+'</td></tr>';
    });
    $('arows').innerHTML=h||'<tr><td colspan="7">مفيش تسجيلات في الشهر ده</td></tr>';
    var L=S.logs[key(new Date())]||{};
    $('atoday').textContent=(L.in?'حضور '+L.in:'لسه ما سجلتش حضور')+(L.out?' — انصراف '+L.out:'');
    $('ahome').textContent=S.home?'مكان الشغل متسجل (دايرة '+S.radius+' متر)':'مكان الشغل لسه ما اتحددش';
  }
  function fillSettings(){
    $('aname').value=S.name;$('ain').value=S.inT;$('aout').value=S.outT;$('arad').value=S.radius;$('agrace').value=S.grace;
    [].forEach.call(document.querySelectorAll('.aoff'),function(b){b.checked=S.off.indexOf(+b.value)>=0});
  }
  function readSettings(){
    S.name=$('aname').value.trim();S.inT=$('ain').value||'09:00';S.outT=$('aout').value||'17:00';
    S.radius=Math.max(20,parseInt($('arad').value,10)||100);S.grace=Math.max(0,parseInt($('agrace').value,10)||0);
    S.off=[].filter.call(document.querySelectorAll('.aoff'),function(b){return b.checked}).map(function(b){return+b.value});
    save();pushAlarms();render();
  }
  /* 5-minutes-before reminders for check-in and check-out; the app turns them into daily alarms */
  function pushAlarms(){
    var off=S.off.map(function(d){return d+1}); /* Calendar.DAY_OF_WEEK: Sunday=1 */
    var list=[[1,S.inT,'ميعاد الحضور'],[2,S.outT,'ميعاد الانصراف']].map(function(a){
      var m=(mins(a[1])||0)-5;if(m<0)m+=1440;
      return{id:a[0],hour:Math.floor(m/60),min:m%60,text:'باقي 5 دقايق على '+a[2]+' ('+a[1]+')',off:off};
    });
    native('alarms',JSON.stringify(list)).catch(function(){});
  }

  /* check in / out: face check, then location inside the workplace circle */
  function record(kind){
    var time=$(kind==='in'?'atin':'atout').value;
    if(!time)return msg('اختار الوقت الأول',true);
    if(!S.home)return msg('حدد مكان الشغل الأول (من الإعدادات تحت)',true);
    var btn=$(kind==='in'?'adoin':'adoout');btn.disabled=true;msg('تأكيد الهوية...');
    native('auth','تسجيل '+(kind==='in'?'حضور':'انصراف')).then(function(){msg('بحدد موقعك...');return native('location')}).then(function(p){
      if(p.mock)throw new Error('الموقع ده مزيف، مش مقبول');
      var d=Math.round(dist(S.home.lat,S.home.lon,p.lat,p.lon));
      if(d>S.radius)throw new Error('إنت بعيد عن مكان الشغل بحوالي '+d+' متر');
      var k=key(new Date()),L=S.logs[k]||(S.logs[k]={});
      if(!S.start)S.start=k;
      if(kind==='in')L.in=time;else L.out=time;
      L[kind+'At']=new Date().toISOString();L[kind+'Dist']=d;
      save();render();msg('اتسجل '+(kind==='in'?'الحضور':'الانصراف')+' الساعة '+time);
    }).catch(function(e){msg(e.message,true)}).then(function(){btn.disabled=false});
  }
  function setHome(){
    msg('بحدد موقعك...');
    native('location').then(function(p){
      if(p.mock)throw new Error('الموقع ده مزيف');
      S.home={lat:p.lat,lon:p.lon};save();render();msg('اتسجل مكان الشغل (دقة '+Math.round(p.acc||0)+' متر)');
    }).catch(function(e){msg(e.message,true)});
  }

  /* ---- PDF report (canvas -> JPEG -> PDF, so Arabic is shaped by the WebView) ---- */
  function pdf(){
    var c=cmonth(),M=month(c[0],c[1]),PW=595.28,PH=841.89,SC=3,cv=document.createElement('canvas');
    cv.width=Math.round(PW*SC);cv.height=Math.round(PH*SC);
    var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.scale(SC,SC);
    function tx(s,x,y,size,o){o=o||{};g.font=(o.b?'bold ':'')+size+'px Arial, sans-serif';g.fillStyle=o.c||'#000';g.direction='rtl';g.textAlign=o.a||'right';g.fillText(String(s),x,y)}
    function ln(x1,y1,x2,y2,w){g.strokeStyle='#000';g.lineWidth=w||.6;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
    var R=559,L=36,T=M.t;
    tx('كشف حضور وانصراف — شهر '+MONTHS[c[1]]+' '+c[0],PW/2,52,20,{b:1,a:'center'});
    tx('اسم الموظف : '+(S.name||'—'),R,86,14,{b:1});
    tx('وقت الحضور الرسمي : '+S.inT+'     وقت الانصراف : '+S.outT,R,108,12);
    var st=[['إجمالي الساعات',hm(T.hours)],['أيام الحضور',T.present],['أيام الغياب',T.absent],['مرات التأخير',T.late],['إجمالي التأخير',hm(T.lateMin)]],bw=(R-L)/5;
    st.forEach(function(s,i){var x=R-bw*i;g.strokeStyle='#000';g.lineWidth=.8;g.strokeRect(x-bw+3,122,bw-6,40);tx(s[0],x-bw/2,137,10,{a:'center'});tx(s[1],x-bw/2,155,14,{b:1,a:'center'})});
    var cols=[['التاريخ',50],['اليوم',80],['حضور',70],['انصراف',70],['الساعات',70],['التأخير',70]],w=0;cols.forEach(function(k){w+=k[1]});
    var f=(R-L)/w,x=R,y=182,rh=Math.min(20,(PH-y-60)/(M.rows.length+1));
    g.fillStyle='#d9d9d9';g.fillRect(L,y,R-L,rh);
    var xs=[];cols.forEach(function(k){var cw=k[1]*f;xs.push([x,cw]);tx(k[0],x-cw/2,y+rh*.7,11,{b:1,a:'center'});x-=cw});
    y+=rh;ln(L,y,R,y,1);
    M.rows.forEach(function(r){
      var v=[r.d,r.day,r.in||(r.absent?'غياب':'—'),r.out||'—',r.h?hm(r.h):'—',r.late?hm(r.late):'—'];
      v.forEach(function(s,i){tx(s,xs[i][0]-xs[i][1]/2,y+rh*.7,10.5,{a:'center',c:r.absent&&i===2?'#b00020':'#000'})});
      y+=rh;ln(L,y,R,y,.4);
    });
    ln(L,182,L,y,.8);ln(R,182,R,y,.8);ln(L,182,R,182,.8);xs.forEach(function(k){ln(k[0]-k[1],182,k[0]-k[1],y,.4)});
    var s=atob(cv.toDataURL('image/jpeg',.92).split(',')[1]),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    var parts=[],off=0,xr=[],en=new TextEncoder();
    function put(v){var b=typeof v==='string'?en.encode(v):v;parts.push(b);off+=b.length}
    function obj(n,d,st){xr[n]=off;put(n+' 0 obj\n'+d+'\n');if(st){put('stream\n');put(st);put('\nendstream\n')}put('endobj\n')}
    var cs='q '+PW+' 0 0 '+PH+' 0 0 cm /I Do Q';
    put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Count 1/Kids[3 0 R]>>');
    obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>');
    obj(4,'<</Length '+cs.length+'>>',cs);
    obj(5,'<</Type/XObject/Subtype/Image/Width '+cv.width+'/Height '+cv.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+a.length+'>>',a);
    var sx=off;put('xref\n0 6\n0000000000 65535 f \n');for(i=1;i<6;i++)put(('000000000'+xr[i]).slice(-10)+' 00000 n \n');
    put('trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+sx+'\n%%EOF\n');
    var out=new Uint8Array(off),pp=0;parts.forEach(function(b){out.set(b,pp);pp+=b.length});
    var name='حضور وانصراف '+MONTHS[c[1]]+' '+c[0]+'.pdf';
    if(window.Android&&Android.save){var bin='';for(var j=0;j<out.length;j+=0x8000)bin+=String.fromCharCode.apply(null,out.subarray(j,j+0x8000));Android.save(name,btoa(bin))}
    else{var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));l.download=name;l.click()}
  }

  function init(){
    S=load();
    $('amonth').value=cur.getFullYear()+'-'+p2(cur.getMonth()+1);
    $('atin').value=S.inT;$('atout').value=S.outT;
    fillSettings();render();pushAlarms();
    $('adoin').onclick=function(){record('in')};$('adoout').onclick=function(){record('out')};
    $('ahomebtn').onclick=setHome;$('apdf').onclick=pdf;
    $('amonth').onchange=render;
    ['aname','ain','aout','arad','agrace'].forEach(function(i){$(i).onchange=function(){readSettings();$('atin').value=S.inT;$('atout').value=S.outT}});
    [].forEach.call(document.querySelectorAll('.aoff'),function(b){b.onchange=readSettings});
    $('arows').onclick=function(e){var k=e.target.getAttribute&&e.target.getAttribute('data-k');if(k&&confirm('تمسح تسجيل اليوم ده؟')){delete S.logs[k];save();render()}};
  }
  function setName(n){if(!S)S=load();S.name=n;save();if($('aname'))$('aname').value=n}
  return{init:init,month:month,setName:setName,state:function(){return S}};
})();

/* menu: three-line button, drawer, switching between sections; account + backup */
(function(){
  var $=function(i){return document.getElementById(i)};
  var T={quotes:'عروض الأسعار',attendance:'الحضور والانصراف',account:'حسابي والنسخ الاحتياطي'};
  var KEYS=['username','att','draft','opts','units'];
  function uname(){var u='';try{u=localStorage.getItem('username')||''}catch(e){}return u}
  function show(w){
    ['quotes','attendance','account'].forEach(function(k){$(k).hidden=k!==w});
    $('mtitle').textContent=T[w];$('drawer').hidden=true;window.scrollTo(0,0);
    if(w==='account')$('uname').value=uname();
    try{localStorage.setItem('section',w)}catch(e){}
  }
  function who(){var u=uname();$('duser').textContent=u?'المستخدم: '+u:'';}
  $('menu').onclick=function(){$('drawer').hidden=!$('drawer').hidden};
  $('dq').onclick=function(){show('quotes')};$('da').onclick=function(){show('attendance')};$('dm').onclick=function(){show('account')};
  $('dback').onclick=function(){$('drawer').hidden=true};
  window.__back=function(){if(!$('drawer').hidden){$('drawer').hidden=true;return true}if(!$('quotes').hidden)return false;show('quotes');return true};
  $('usave').onclick=function(){
    var n=$('uname').value.trim();
    if(!n){$('umsg').style.color='#b00020';$('umsg').textContent='اكتب الاسم الأول';return}
    try{localStorage.setItem('username',n)}catch(e){}
    ATT.setName(n);who();$('umsg').style.color='#0a6b2f';$('umsg').textContent='اتحفظ الاسم، وبقى اسم الموظف في الحضور والتقرير';
  };
  function bmsg(t,bad){$('bmsg').style.color=bad?'#b00020':'#0a6b2f';$('bmsg').textContent=t}
  $('bsave').onclick=function(){
    var data={};KEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(v!==null)data[k]=v}catch(e){}});
    var o=JSON.stringify({app:'questra',v:1,at:new Date().toISOString(),data:data}),d=new Date();
    var name='كويسترا نسخة احتياطية '+d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+'.json';
    if(window.Android&&Android.save){var b=new TextEncoder().encode(o),s='';for(var i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));Android.save(name,btoa(s))}
    else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'application/json'}));a.download=name;a.click()}
    bmsg('جاري الحفظ... ابعت الملف لنفسك عشان تلاقيه على الموبايل الجديد');
  };
  $('bfile').onchange=function(){
    var f=this.files&&this.files[0],inp=this;if(!f)return;
    var r=new FileReader();
    r.onload=function(){
      var o=null;try{o=JSON.parse(r.result)}catch(e){}
      if(!o||o.app!=='questra'||!o.data){bmsg('الملف ده مش نسخة احتياطية من كويسترا',true);inp.value='';return}
      var n=0,logs=0;try{logs=Object.keys(JSON.parse(o.data.att||'{}').logs||{}).length}catch(e){}
      if(!confirm('هتستبدل بيانات الموبايل ده بنسخة '+(o.at?o.at.slice(0,10):'')+' ('+logs+' يوم حضور). تكمل؟')){inp.value='';return}
      KEYS.forEach(function(k){try{localStorage.removeItem(k);if(typeof o.data[k]==='string'){localStorage.setItem(k,o.data[k]);n++}}catch(e){}});
      try{localStorage.setItem('section','account')}catch(e){}
      location.reload();
    };
    r.onerror=function(){bmsg('مقدرتش أقرأ الملف',true)};
    r.readAsText(f);
  };
  who();ATT.init(); /* always: re-creates the reminders after a restore or a new phone */
  var s=null;try{s=localStorage.getItem('section')}catch(e){}
  show(s==='attendance'||s==='account'?s:'quotes');
})();
