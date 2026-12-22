/* QPRINT(name, pdfBytes): opens the phone's own print screen (printer list) for a PDF.
   Android: Android.print(name, base64) -> PrintManager. iOS: native print sheet. Browser: print the PDF in a hidden frame. */
function QPRINT(name,bytes){
  var s='';for(var i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  var b=btoa(s);
  if(window.Android&&Android.print){Android.print(name,b);return}
  var f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';
  f.src=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  f.onload=function(){try{f.contentWindow.print()}catch(e){alert('الطباعة مش متاحة هنا')}};
  document.body.appendChild(f);setTimeout(function(){f.remove()},60000);
}

/* QSHARE(name, pdfBytes): share sheet (WhatsApp...) for a PDF */
function QSHARE(name,bytes){
  var s='';for(var i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  if(window.Android&&Android.share){Android.share(name,btoa(s));return}
  var f=new File([bytes],name,{type:'application/pdf'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:name}).catch(function(){});
  else alert('المشاركة مش متاحة هنا');
}

/* history of made files: every Android.save also keeps a private copy on the phone (Android.keep) and notes it in 'fhist' */
(function(){
  if(!window.Android||!Android.save||!Android.keep)return;
  var orig=Android.save.bind(Android);
  Android.save=function(name,b64){
    try{
      if(Android.keep(name,b64)){
        var h=JSON.parse(localStorage.getItem('fhist')||'[]').filter(function(x){return x.n!==name});
        h.unshift({n:name,at:Date.now(),sz:Math.round(b64.length*0.75)});
        h.slice(60).forEach(function(x){try{Android.dropDoc(x.n)}catch(e){}});
        localStorage.setItem('fhist',JSON.stringify(h.slice(0,60)));
        if(window.QFILES)QFILES.render();
      }
    }catch(e){}
    return orig(name,b64);
  };
})();
