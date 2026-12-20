/* Search over the whole app + the secret password that unlocks the inventory (Android only).
   The password is never stored in clear: only sha256('questra|'+password). Default below; changed from inside the inventory (localStorage 'invpw'). */
var SEARCH=(function(){
  var DEFAULT_HASH='d79a95554cf2afd1fbfa9515230710195c7f7aabd411834b7af03f10dc54b1e9';
  var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function sha256(str){
    var b=new TextEncoder().encode(str),l=b.length,n=((l+9+63)>>6)<<6,m=new Uint8Array(n);
    m.set(b);m[l]=0x80;var dv=new DataView(m.buffer);dv.setUint32(n-4,(l*8)>>>0);dv.setUint32(n-8,Math.floor(l*8/4294967296));
    var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],w=new Array(64),i;
    for(var o=0;o<n;o+=64){
      for(i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
      for(i=16;i<64;i++){var a=w[i-15],c=w[i-2];w[i]=(w[i-16]+(((a>>>7)|(a<<25))^((a>>>18)|(a<<14))^(a>>>3))+w[i-7]+(((c>>>17)|(c<<15))^((c>>>19)|(c<<13))^(c>>>10)))|0}
      var A=H[0],B=H[1],C=H[2],D=H[3],E=H[4],F=H[5],G=H[6],X=H[7];
      for(i=0;i<64;i++){
        var t1=(X+(((E>>>6)|(E<<26))^((E>>>11)|(E<<21))^((E>>>25)|(E<<7)))+((E&F)^(~E&G))+K[i]+w[i])|0;
        var t2=((((A>>>2)|(A<<30))^((A>>>13)|(A<<19))^((A>>>22)|(A<<10)))+((A&B)^(A&C)^(B&C)))|0;
        X=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0;
      }
      H[0]=(H[0]+A)|0;H[1]=(H[1]+B)|0;H[2]=(H[2]+C)|0;H[3]=(H[3]+D)|0;H[4]=(H[4]+E)|0;H[5]=(H[5]+F)|0;H[6]=(H[6]+G)|0;H[7]=(H[7]+X)|0;
    }
    return H.map(function(x){return('00000000'+(x>>>0).toString(16)).slice(-8)}).join('');
  }
  function hashOf(pw){return sha256('questra|'+pw)}
  function currentHash(){var h=null;try{h=localStorage.getItem('invpw')}catch(e){}return h||DEFAULT_HASH}
  function isSecret(q){q=String(q).trim();return q.length>0&&q.length<64&&hashOf(q)===currentHash()}
  function setPassword(pw){try{localStorage.setItem('invpw',hashOf(pw))}catch(e){}}

  function norm(s){return String(s==null?'':s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632})}
  var FEATURES=[
    ['عروض الأسعار','عرض سعر عروض اسعار انتركول انتر كول intercool يونايتد united المتحدة عالم التبريد pdf word excel فرق سعر استيراد بنود','quotes'],
    ['الحضور والانصراف','حضور انصراف تاخير غياب ساعات بصمه وش موقع مكان الشغل تقرير شهري تنبيه اجازه سماحيه','attendance'],
    ['إعدادات الحضور (الأوقات والموقع والإجازات)','اعدادات ميعاد وقت الحضور الانصراف نطاق متر مكان الشغل ايام الاجازه','attendance'],
    ['حسابي واسم المستخدم','حسابي اسم المستخدم اسم الموظف','account'],
    ['النسخة الاحتياطية والاسترجاع','نسخه احتياطيه نسخ استرجاع باك اب backup موبايل جديد','account'],
    ['الراتب','راتب رواتب مرتب قبض شهري اسبوعي اسبوع شهر سلف سلفه خصم احصائيات كشف سجل القبض','payroll'],
    ['السلف (الخصم على شهور)','سلف سلفه سلفة خصم اقساط شهور متبقي','payroll'],
    ['إحصائيات الراتب','احصائيات اجمالي المقبوض متوسط اعلى قبض السنه سنوي','payroll'],
    ['الملف الشخصي','ملف شخصي بروفايل صوره صورة اسم وظيفه تليفون شخص اخ بيقبض ازاي','profile'],
    ['الثيمات والألوان','ثيم الوان لون اخضر برتقالي بنفسجي وردي رمادي ازرق مظهر','profile'],
    ['أماكن الشغل (الفروع)','فرع فروع مكان الشغل اكتر من مكان تسجيل حضور فرع','attendance'],
    ['المظهر: فاتح / داكن','دارك مود وضع داكن ليلي مظهر ثيم theme dark','account']
  ];
  var DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
  function run(q){
    var toks=norm(q).split(/\s+/).filter(Boolean),out=[];
    if(!toks.length)return out;
    function hit(text){var n=norm(text);return toks.every(function(t){return n.indexOf(t)>=0})}
    FEATURES.forEach(function(f){if(hit(f[0]+' '+f[1]))out.push({title:f[0],sub:'قسم في البرنامج',go:f[2]})});
    var d=read('draft');
    if(d){
      if(d.c&&hit(d.c))out.push({title:'عميل العرض الحالي: '+d.c,sub:'عروض الأسعار',go:'quotes'});
      (d.i||[]).forEach(function(r){if(r&&hit(r.join(' ')))out.push({title:'بند في العرض الحالي: '+(r[0]||'')+(r[1]?' × '+r[1]:'')+(r[2]?' بسعر '+r[2]:''),sub:'عروض الأسعار',go:'quotes'})});
    }
    var a=read('att');
    if(a){
      if(a.name&&hit(a.name))out.push({title:'اسم الموظف: '+a.name,sub:'الحضور والانصراف',go:'attendance'});
      Object.keys(a.logs||{}).sort().reverse().forEach(function(k){
        var L=a.logs[k],dt=new Date(k+'T12:00:00'),txt=k+' '+DAYS[dt.getDay()]+' حضور '+(L.in||'')+' انصراف '+(L.out||'');
        if(hit(txt)&&out.length<60)out.push({title:k+' ('+DAYS[dt.getDay()]+'): حضور '+(L.in||'—')+' / انصراف '+(L.out||'—'),sub:'الحضور والانصراف',go:'attendance'});
      });
    }
    var u='';try{u=localStorage.getItem('username')||''}catch(e){}
    if(u&&hit(u))out.push({title:'اسم المستخدم: '+u,sub:'حسابي',go:'account'});
    return out;
  }
  return{run:run,isSecret:isSecret,setPassword:setPassword,_sha:sha256};
})();
