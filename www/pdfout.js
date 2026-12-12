/* Draws the quote pages on a canvas (the WebView shapes the Arabic) and wraps them in a PDF. */
var QPDF=(function(){
  var PW=595.28,PH=841.89,S=3,BOTTOM=806,RIGHT=559,pages,cv,g;
  function newPage(){
    cv=document.createElement('canvas');cv.width=Math.round(PW*S);cv.height=Math.round(PH*S);
    g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.scale(S,S);pages.push(cv);
  }
  function font(size,bold){g.font=(bold?'bold ':'')+size+'px Arial, sans-serif'}
  function isAr(s){return /[؀-ۿ]/.test(s)}
  /* x is the left, centre or right edge according to align; returns the drawn width */
  function text(s,x,y,o){
    o=o||{};var size=o.size||14;font(size,o.bold);
    if(o.max){while(size>6&&g.measureText(s).width>o.max){size-=.5;font(size,o.bold)}}
    g.fillStyle=o.color||'#000';g.direction=o.dir||(isAr(s)?'rtl':'ltr');g.textAlign=o.align||'right';g.textBaseline='alphabetic';
    g.fillText(s,x,y);var w=g.measureText(s).width;
    if(o.underline){var l=o.align==='center'?x-w/2:x-w;g.fillRect(l,y+size*.18,w,Math.max(1,size/18))}
    return w;
  }
  /* "label : value" on one right-to-left line */
  function pair(label,value,y,size,boldValue){
    var w=text(label+' :',RIGHT,y,{size:size,bold:true,dir:'rtl'});
    if(value)text(value,RIGHT-w-6,y,{size:size,bold:boldValue,max:RIGHT-w-46});
  }
  function wrap(s,max,size){
    font(size,false);var out=[],line='';
    s.split(/\s+/).forEach(function(word){
      var t=line?line+' '+word:word;
      if(g.measureText(t).width<=max){line=t;return}
      if(line)out.push(line);
      line=word;
      while(g.measureText(line).width>max&&line.length>1){
        var n=line.length-1;while(n>1&&g.measureText(line.slice(0,n)).width>max)n--;
        out.push(line.slice(0,n));line=line.slice(n);
      }
    });
    if(line)out.push(line);
    return out.length?out:[''];
  }
  function line(x1,y1,x2,y2,w,dash){g.strokeStyle='#000';g.lineWidth=w||.7;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])}
  function frame(x,y,w,h){g.strokeStyle='#000';g.lineWidth=1.2;g.strokeRect(x,y,w,h);g.lineWidth=.7;g.strokeRect(x-2.2,y-2.2,w+4.4,h+4.4)}
  function img(i,x,y,w,h,deg){g.save();g.translate(x+w/2,y+h/2);if(deg)g.rotate(deg*Math.PI/180);g.drawImage(i,-w/2,-h/2,w,h);g.restore()}
  function edges(x,widths){var e=[x];widths.forEach(function(w){e.push(e[e.length-1]+w)});return e}
  function mid(e,i,j){return(e[i]+e[j===undefined?i+1:j])/2}

  /* table: column 'd' is the wrapping description; head(y) draws the header and returns its height */
  function table(y,t){
    var e=t.e,x0=e[0],x1=e[e.length-1],top,rows;
    function open(){top=y;y+=t.head(y);rows=[]}
    function close(){
      var i;
      for(i=1;i<e.length-1;i++)line(e[i],t.skipTop&&t.skipTop[i]?top+t.skipTop[i]:top,e[i],y,i%2?.7:1);
      rows.forEach(function(r){line(x0,r,x1,r,.6,t.dash)});
      frame(x0,top,x1-x0,y-top);
    }
    open();
    t.rows.forEach(function(r){
      var dw=e[t.d+1]-e[t.d]-8,ls=wrap(r[t.d],dw,t.size),h=Math.max(t.rowH,ls.length*(t.size+4)+6);
      if(y+h>BOTTOM){close();newPage();y=40;open()}
      r.forEach(function(v,i){
        if(i===t.d)ls.forEach(function(l,k){text(l,mid(e,i),y+h/2-(ls.length-1)*(t.size+4)/2+k*(t.size+4)+t.size*.35,{size:t.size,align:'center',max:dw})});
        else if(v!=='')text(v,mid(e,i),y+h/2+t.size*.35,{size:t.size,align:'center',bold:i===t.no&&t.boldNo,max:e[i+1]-e[i]-4});
      });
      rows.push(y);y+=h;
    });
    if(y+t.totalH>BOTTOM){close();newPage();y=40;open()}
    line(x0,y,x1,y,1.2);t.total(y);y+=t.totalH;
    /* vertical rules stop above the total row */
    var bottom=y;y-=t.totalH;close();line(x0,y,x1,y,1.2);
    t.totalLines(y,bottom);frame(x0,top,x1-x0,bottom-top);
    return bottom;
  }
  function list(data,min){var a=data.items.slice();while(a.length<min)a.push(null);return a}

  function intercool(client,date,data,im,money){
    var e=edges(39.6,[64.1,31.6,62.9,29.3,51.4,245.5,31.5]);
    var P=function(v){return v===null?'':String(Math.floor(v/100))},Q=function(v){return v===null?'':String(v%100)};
    img(im.icLogo,14.3,-22,165,220);img(im.icName,378,26,193.5,37.7);
    text('01010072001',531,84,{size:16,bold:true});
    text('عرض أسعار',PW/2,124,{size:28,bold:true,color:'#e00000',align:'center',underline:true});
    pair('التاريخ',date,160,16,true);pair('إسم العميل',client,188,16,true);
    var y=table(206,{e:e,d:5,no:6,boldNo:true,size:13,rowH:21,totalH:30,dash:[1.2,1.8],
      skipTop:{1:24,3:24},
      head:function(y){
        g.fillStyle='#d9d9d9';g.fillRect(e[0],y,e[7]-e[0],44);
        var o={size:14,bold:true,align:'center'};
        text('الإجمالي',mid(e,0,2),y+17,o);text('سعر الوحدة',mid(e,2,4),y+17,o);
        text('عدد',mid(e,4),y+27,o);text('البيان',mid(e,5),y+27,o);text('م',mid(e,6),y+27,o);
        line(e[0],y+24,e[4],y+24,.8);
        ['جنيه','قرش','جنيه','قرش'].forEach(function(s,i){text(s,mid(e,i),y+39,{size:i%2?11:13,bold:true,align:'center'})});
        line(e[0],y+44,e[7],y+44,1.2);return 44;
      },
      rows:list(data,0).map(function(it,i){return it?[P(it.t),Q(it.t),P(it.u),Q(it.u),it.q,it.d,String(i+1)]:['','','','','','',String(i+1)]}),
      total:function(y){
        var T=data.total,o={size:15,bold:true,align:'center'};
        if(T!==null){text(P(T),mid(e,0),y+20,{size:15,bold:true,align:'center',max:60});text(Q(T),mid(e,1),y+20,o)}
        var w=text('الإجمالي :',e[7]-8,y+20,{size:15,bold:true,dir:'rtl'});
        line(e[2]+10,y+22,e[7]-16-w,y+22,.8,[1,2.5]);
      },
      totalLines:function(a,b){line(e[1],a,e[1],b,1);line(e[2],a,e[2],b,1)}
    });
    if(y+240>BOTTOM){newPage();y=40}
    [['مدة الإرتباط','يومان فقط من تاريخه'],['مدة التوريد','خلال يومين من امر التوريد'],
     ['طريقة الدفع','نقدآ عند الاستلام'],['شروط التسليم','من معرضنا']].forEach(function(l,i){pair(l[0],l[1],y+36+i*26,14,false)});
    img(im.icStamp,(PW-116.6)/2,y+134,116.6,117.5,-20.3);
  }

  function united(client,date,data,im,money){
    /* left to right: total, price, qty, description, no. */
    var e=edges(37,[90,87.2,40.5,277.3,26.1]);
    var M=function(v){return v===null?'':money(v)};
    img(im.unLogo,36,9,111,143.6);
    text('المتحدة للتوريدات والتجارة',RIGHT,64,{size:20,bold:true});
    text('عرض سعر',PW/2,122,{size:16,bold:true,align:'center',underline:true});
    pair('التاريخ',date,152,14,true);pair('الساده',client,176,14,true);
    text('تحيه طيبه وبعد',PW/2,210,{size:17,bold:true,align:'center'});
    text('• نتشرف بأن نتقدم لسيادتكم بعرض السعر التالى:-',RIGHT,234,{size:14,bold:true,dir:'rtl'});
    var y=table(248,{e:e,d:3,no:4,size:12,rowH:20,totalH:20,
      head:function(y){
        var o={size:13,bold:true,align:'center'};
        ['الاجمالى','سعر الوحده','العدد','اسم الصنف','م'].forEach(function(s,i){text(s,mid(e,i),y+17,{size:13,bold:true,align:'center',max:e[i+1]-e[i]-4})});
        line(e[0],y+25,e[5],y+25,1.2);return 25;
      },
      rows:list(data,0).map(function(it,i){return it?[M(it.t),M(it.u),it.q,it.d,String(i+1)]:['','','','',String(i+1)]}),
      total:function(y){
        text('الاجمالي',mid(e,1,5),y+14,{size:12,align:'center'});
        if(data.total!==null)text(M(data.total),mid(e,0),y+14,{size:12,align:'center',max:86});
      },
      totalLines:function(a,b){line(e[1],a,e[1],b,.7)}
    });
    if(y+245>BOTTOM){newPage();y=40}
    ['الاسعار غير شامله الضريبه','نظام الدفع كاش أو شيك مقبول الدفع عند التوريد','العرض لمدة ثلاثة ايام فقط'].forEach(function(s,i){
      text('-',RIGHT-14,y+34+i*26,{size:14});text(s,RIGHT-30,y+34+i*26,{size:14});
    });
    text('مع وافر الشكر',250,y+118,{size:14,align:'center'});
    img(im.unStamp,77,y+160,197.6,76.5,-16);
  }


  function alam(client,date,data,im,money){
    /* left to right: notes, total, price, unit, qty, description, no. */
    var e=edges(36,[86,70,55,50,50,190,22]),M=function(v){return v===null?'':money(v)},BLUE='#00a8e8',RED='#e00000';
    function box(x,y,w,h,s,o){g.fillStyle='#d9d9d9';g.fillRect(x,y,w,h);if(s)text(s,x+w/2,y+h-5,o)}
    img(im.atLogo,RIGHT-150,20,150,64.2);
    box(250,30,100,28,'عرض اسعار',{size:17,bold:true,color:RED,align:'center'});
    text('عـالم التـبريــد',140,56,{size:25,bold:true,color:BLUE,align:'center'});
    text('قطع غيار تبريد وتكييف – صيانه',140,80,{size:14,bold:true,color:BLUE,align:'center',max:210});
    text('الاردنيه – البتراء مول 2 – محل رقم 23',140,102,{size:12,bold:true,color:RED,align:'center',max:210});
    text('01022060014 - 01090920969',140,122,{size:12,bold:true,color:RED,align:'center',max:210});
    var w=text('التاريخ:',RIGHT,106,{size:12,dir:'rtl'});
    box(RIGHT-w-8-130,92,130,18,date,{size:12,align:'center',max:122});
    w=text('المطلوب من:',RIGHT,130,{size:12,dir:'rtl'});
    box(RIGHT-w-8-190,116,190,18,client,{size:12,align:'center',max:182});
    var y=table(144,{e:e,d:5,no:6,size:12,rowH:20,totalH:0,
      head:function(y){
        g.fillStyle='#d9d9d9';g.fillRect(e[0],y,e[7]-e[0],24);
        ['ملاحظات','الاجمالي','السعر','الوحده','العدد','البيان','م'].forEach(function(s,i){text(s,mid(e,i),y+17,{size:12,align:'center',max:e[i+1]-e[i]-4})});
        line(e[0],y+24,e[7],y+24,1);return 24;
      },
      rows:list(data,0).map(function(it,i){return['',M(it.t),M(it.u),it.unit||'',it.q,it.d,String(i+1)]}),
      total:function(){},totalLines:function(){}
    });
    if(y+240>BOTTOM){newPage();y=40}
    var T=data.total;
    ['المجموع','الخصم','الصافي'].forEach(function(s,i){
      var yy=y+6+i*22;
      box(e[3],yy,e[5]-e[3],22,s,{size:13,bold:true,align:'center'});
      g.strokeStyle='#000';g.lineWidth=.7;g.strokeRect(e[3],yy,e[5]-e[3],22);g.strokeRect(e[1],yy,e[3]-e[1],22);
      if(i!==1&&T!==null)text(M(T)+' ج.م.',mid(e,1,3),yy+16,{size:13,align:'center',max:e[3]-e[1]-6});
    });
    ['العرض سارى لمدة ثلاثة أيام من تاريخه','الاسعارغير شامله الضريبه','الدفع: نقدا او بشيك مقبول الدفع'].forEach(function(s,i){
      text('*',RIGHT-4,y+22+i*22,{size:12});text(s,RIGHT-16,y+22+i*22,{size:12,bold:true,max:e[6]-e[5]+170});
    });
    text('المدير المسؤل',112,y+110,{size:14,bold:true,align:'center'});
    img(im.atSign,38,y+122,150,86);
    img(im.atStamp,250,y+112,184,69,-14);
  }

  function build(jpegs){
    var parts=[],off=0,xref=[],enc=new TextEncoder();
    function put(x){var a=typeof x==='string'?enc.encode(x):x;parts.push(a);off+=a.length}
    function obj(n,dict,stream){
      xref[n]=off;put(n+' 0 obj\n'+dict+'\n');
      if(stream){put('stream\n');put(stream);put('\nendstream\n')}
      put('endobj\n');
    }
    put('%PDF-1.4\n');
    obj(1,'<</Type/Catalog/Pages 2 0 R>>');
    obj(2,'<</Type/Pages/Count '+jpegs.length+'/Kids['+jpegs.map(function(_,i){return(3+i*3)+' 0 R'}).join(' ')+']>>');
    jpegs.forEach(function(j,i){
      var n=3+i*3,c='q '+PW+' 0 0 '+PH+' 0 0 cm /I Do Q';
      obj(n,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</I '+(n+2)+' 0 R>>>>/Contents '+(n+1)+' 0 R>>');
      obj(n+1,'<</Length '+c.length+'>>',c);
      obj(n+2,'<</Type/XObject/Subtype/Image/Width '+j.w+'/Height '+j.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.data.length+'>>',j.data);
    });
    var start=off,n=xref.length;
    put('xref\n0 '+n+'\n0000000000 65535 f \n');
    for(var i=1;i<n;i++)put(('000000000'+xref[i]).slice(-10)+' 00000 n \n');
    put('trailer\n<</Size '+n+'/Root 1 0 R>>\nstartxref\n'+start+'\n%%EOF\n');
    var out=new Uint8Array(off),p=0;parts.forEach(function(a){out.set(a,p);p+=a.length});return out;
  }
  function load(){
    var im={};
    return Promise.all(Object.keys(IMG).map(function(k){
      return new Promise(function(ok,no){var i=new Image();i.onload=function(){im[k]=i;ok()};i.onerror=function(){no(new Error('صورة القالب ما اتحملتش'))};i.src=IMG[k]});
    })).then(function(){return im});
  }
  return{make:function(kind,client,date,data,money){
    return load().then(function(im){
      pages=[];newPage();
      (kind==='ic'?intercool:kind==='at'?alam:united)(client,date,data,im,money);
      return build(pages.map(function(c){
        var s=atob(c.toDataURL('image/jpeg',.92).split(',')[1]),a=new Uint8Array(s.length);
        for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
        return{w:c.width,h:c.height,data:a};
      }));
    });
  }};
})();
