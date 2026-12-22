/* "ملفاتي": the files made so far, kept on the phone; open / share / print / delete */
var QFILES=(function(){
  var $=function(i){return document.getElementById(i)};
  function get(){try{return JSON.parse(localStorage.getItem('fhist')||'[]')}catch(e){return[]}}
  function mime(n){return/\.pdf$/i.test(n)?'application/pdf':/\.docx$/i.test(n)?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
  function bytes(n){var b=atob(Android.docB64(n)),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  function kb(s){return s>1048576?(s/1048576).toFixed(1)+' MB':Math.max(1,Math.round(s/1024))+' KB'}
  function two(n){return(n<10?'0':'')+n}
  function render(){
    var box=$('flist');if(!box)return;var q=($('fq').value||'').trim().toLowerCase(),all=get(),h=all.filter(function(x){return!q||x.n.toLowerCase().indexOf(q)>=0});
    box.innerHTML=h.length?'':'<p>'+(all.length?'مفيش نتيجة':'لسه ما فيش ملفات متحفظة')+'</p>';
    h.forEach(function(x){
      var d=new Date(x.at),r=document.createElement('div');r.className='hist';
      var b=document.createElement('button');b.type='button';b.innerHTML='<b></b><small></small>';b.firstChild.textContent=x.n;
      b.lastChild.textContent=d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+' '+two(d.getHours())+':'+two(d.getMinutes())+' — '+kb(x.sz||0);
      b.onclick=function(){try{Android.view(x.n,mime(x.n))}catch(e){}};
      var sh=document.createElement('button');sh.type='button';sh.className='x';sh.textContent='↗';sh.setAttribute('aria-label','مشاركة');
      sh.onclick=function(){try{var by=bytes(x.n);if(/\.pdf$/i.test(x.n))QSHARE(x.n,by);else{var s='';for(var i=0;i<by.length;i+=0x8000)s+=String.fromCharCode.apply(null,by.subarray(i,i+0x8000));Android.share(x.n,btoa(s))}}catch(e){}};
      var pr=document.createElement('button');pr.type='button';pr.className='x';pr.textContent='🖨';pr.setAttribute('aria-label','طباعة');pr.hidden=!/\.pdf$/i.test(x.n);
      pr.onclick=function(){try{QPRINT(x.n,bytes(x.n))}catch(e){}};
      var del=document.createElement('button');del.type='button';del.className='x';del.textContent='✕';del.setAttribute('aria-label','حذف');
      del.onclick=function(){if(!confirm('تمسح الملف ده من الجهاز؟'))return;try{Android.dropDoc(x.n)}catch(e){}try{localStorage.setItem('fhist',JSON.stringify(get().filter(function(y){return y.n!==x.n})))}catch(e){}render()};
      r.appendChild(b);r.appendChild(sh);r.appendChild(pr);r.appendChild(del);box.appendChild(r);
    });
  }
  function init(){var q=$('fq');if(!q)return;q.oninput=render;render()}
  return{render:render,init:init,_get:get};
})();
