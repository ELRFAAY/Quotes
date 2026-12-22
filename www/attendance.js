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
      if(name==='auth'&&window.QAUTH)return window.QAUTH().then(ok,no);
      ok({ok:true});
    });
  }

  /* ---- data ---- */
  function load(){
    var d=null;try{d=JSON.parse(localStorage.getItem('att'))}catch(e){}
    d=d||{};
    return{name:d.name||'',inT:d.inT||'09:00',outT:d.outT||'17:00',off:Array.isArray(d.off)?d.off:[5],radius:d.radius||100,grace:d.grace||0,places:Array.isArray(d.places)?d.places:(d.home&&d.home.lat!=null?[{id:'p1',name:'مكان الشغل',lat:d.home.lat,lon:d.home.lon}]:[]),start:d.start||null,logs:d.logs||{}};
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
      h+='<tr'+(r.absent?' class="ab"':'')+'><td>'+r.d+'</td><td>'+r.day+'</td><td>'+(r.in||(r.absent?'غياب':'—'))+placeLabel(S.logs[r.k],'inPlace')+'</td><td>'+(r.out||'—')+placeLabel(S.logs[r.k],'outPlace')+'</td><td>'+(r.h?hm(r.h):'—')+'</td><td>'+(r.late?hm(r.late):'—')+'</td><td>'+(S.logs[r.k]?'<button class="x" data-k="'+r.k+'">✕</button>':'')+'</td></tr>';
    });
    $('arows').innerHTML=h||'<tr><td colspan="7">مفيش تسجيلات في الشهر ده</td></tr>';
    var L=S.logs[key(new Date())]||{};
    $('atoday').textContent=(L.in?'حضور '+L.in+(L.inPlace&&S.places.length>1?' ('+L.inPlace+')':''):'لسه ما سجلتش حضور')+(L.out?' — انصراف '+L.out+(L.outPlace&&S.places.length>1?' ('+L.outPlace+')':''):'');
    renderPlaces();
  }
  /* work places (branches): list in the settings + the "where am I signing in" choice */
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function renderPlaces(){
    var h='';
    S.places.forEach(function(p,i){
      h+='<div class="row" data-i="'+i+'"><input class="pn" value="'+esc(p.name)+'" aria-label="اسم المكان"><button class="pu" style="flex:0 0 auto;width:auto">حدّث موقعي</button><button class="pd dng" style="flex:0 0 44px;width:44px">✕</button></div>';
    });
    $('aplaces').innerHTML=h||'<p style="font-size:13px;margin:4px 0">لسه ما اتحددش أي مكان شغل. اضغط الزرار اللي تحت وإنت واقف فيه (دايرة '+S.radius+' متر).</p>';
    var sel=$('aplace'),old=sel.value;
    sel.innerHTML='<option value="auto">تلقائي (أقرب فرع)</option>'+S.places.map(function(p){return'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>'}).join('');
    sel.value=[].some.call(sel.options,function(o){return o.value===old})?old:'auto';
    $('aplwrap').hidden=S.places.length<2;
  }
  function placeLabel(L,k){return S.places.length>1&&L&&L[k]?'<small style="display:block;opacity:.7">'+esc(L[k])+'</small>':''}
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
  var EXTRA=[];function setExtra(l){EXTRA=l||[];pushAlarms()}
  function pushAlarms(){
    var off=S.off.map(function(d){return d+1}); /* Calendar.DAY_OF_WEEK: Sunday=1 */
    var list=[[1,S.inT,'ميعاد الحضور'],[2,S.outT,'ميعاد الانصراف']].map(function(a){
      var m=(mins(a[1])||0)-5;if(m<0)m+=1440;
      return{id:a[0],hour:Math.floor(m/60),min:m%60,text:'باقي 5 دقايق على '+a[2]+' ('+a[1]+')',off:off};
    });
    native('alarms',JSON.stringify(list.concat(EXTRA))).catch(function(){});
  }

  /* check in / out: face check, then location inside the workplace circle */
  function record(kind){
    var nw=new Date(),time=p2(nw.getHours())+':'+p2(nw.getMinutes());
    if(!S.places.length)return msg('حدد مكان الشغل الأول (من حسابي ← إعدادات الحضور)',true);
    var btn=document.querySelector('.clk.rec[data-rec="'+kind+'"]');if(btn.disabled)return;btn.disabled=true;msg('تأكيد الهوية...');
    native('auth','تسجيل '+(kind==='in'?'حضور':'انصراف')).then(function(){msg('بحدد موقعك...');return native('location')}).then(function(p){
      if(p.mock)throw new Error('الموقع ده مزيف، مش مقبول');
      var want=$('aplace').value,list=S.places.filter(function(x){return want==='auto'||S.places.length<2||x.id===want}),best=null,d=1e12;
      list.forEach(function(x){var v=Math.round(dist(x.lat,x.lon,p.lat,p.lon));if(v<d){d=v;best=x}});
      if(!best||d>S.radius)throw new Error('إنت بعيد عن '+(list.length>1?'أقرب فرع':'مكان الشغل')+' بحوالي '+d+' متر');
      $(kind==='in'?'atin':'atout').value=time;
      var k=key(new Date()),L=S.logs[k]||(S.logs[k]={});
      if(!S.start)S.start=k;
      if(kind==='in')L.in=time;else L.out=time;
      L[kind+'At']=new Date().toISOString();L[kind+'Dist']=d;L[kind+'Place']=best.name;
      save();render();msg('اتسجل '+(kind==='in'?'الحضور':'الانصراف')+' الساعة '+time);
    }).catch(function(e){msg(e.message,true)}).then(function(){btn.disabled=false});
  }
  function locate(done){
    msg('بحدد موقعك...');
    native('location').then(function(p){
      if(p.mock)throw new Error('الموقع ده مزيف');
      done(p);save();render();msg('اتسجل المكان (دقة '+Math.round(p.acc||0)+' متر)');
    }).catch(function(e){msg(e.message,true)});
  }
  function addPlace(){if(S.places.length>=2){msg('أقصى حاجة فرعين (مكانين شغل). امسح واحد لو عاوز تغيّره.',true);return}locate(function(p){S.places.push({id:'p'+Date.now().toString(36),name:S.places.length?'فرع '+(S.places.length+1):'مكان الشغل',lat:p.lat,lon:p.lon})})}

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
    [].forEach.call(document.querySelectorAll('.clk.rec'),function(b){b.onclick=function(){record(b.getAttribute('data-rec'))}});
    $('aaddplace').onclick=addPlace;
    $('aplaces').onchange=function(e){var r=e.target.closest&&e.target.closest('[data-i]');if(r&&e.target.className==='pn'){S.places[+r.getAttribute('data-i')].name=e.target.value.trim()||'مكان الشغل';save();render()}};
    $('aplaces').onclick=function(e){
      var r=e.target.closest&&e.target.closest('[data-i]');if(!r)return;var i=+r.getAttribute('data-i');
      if(e.target.className.indexOf('pd')>=0){if(confirm('تمسح مكان الشغل ده؟')){S.places.splice(i,1);save();render()}}
      else if(e.target.className.indexOf('pu')>=0)locate(function(p){S.places[i].lat=p.lat;S.places[i].lon=p.lon});
    };$('apdf').onclick=pdf;
    $('amonth').onchange=render;
    ['aname','ain','aout','arad','agrace'].forEach(function(i){$(i).onchange=function(){readSettings();$('atin').value=S.inT;$('atout').value=S.outT}});
    [].forEach.call(document.querySelectorAll('.aoff'),function(b){b.onchange=readSettings});
    $('arows').onclick=function(e){var k=e.target.getAttribute&&e.target.getAttribute('data-k');if(k&&confirm('تمسح تسجيل اليوم ده؟')){delete S.logs[k];save();render()}};
  }
  /* history icon (top bar): the month log stays hidden until it is tapped */
  function setHist(on){$('attendance').classList.toggle('showh',on);$('hbtn').classList.toggle('on',on)}
  function onShow(){setHist(false);$('hbtn').hidden=false;$('hbtn').onclick=function(){setHist(!$('attendance').classList.contains('showh'))}}
  function setName(n){if(!S)S=load();S.name=n;save();if($('aname'))$('aname').value=n}
  return{onShow:onShow,setExtra:setExtra,native:native,init:init,month:month,setName:setName,state:function(){return S}};
})();
