/* ONE import button for everything: Word / Excel / CSV / text PDF (QX.extract), image-only (scanned) PDF and photos (OCR via QOCR).
   Loaded AFTER app.js so it replaces the old #file handler. Android only for OCR (iOS has no OCR engine -> clear message). */
(function(){
var $=function(i){return document.getElementById(i)};
var f=$('file');if(!f||!window.QX)return;
function msg(t){var m=$('impmsg');if(m)m.textContent=t||''}
function isImg(file){return /^image\//.test(file.type||'')||/\.(jpe?g|png|webp|bmp|gif|heic)$/i.test(file.name||'')}
function isPdf(file){return /\.pdf$/i.test(file.name||'')||file.type==='application/pdf'}
function noOcr(){return window.IOS||!window.QOCR}
function dataBlob(u){var a=atob(u.split(',')[1]),n=a.length,b=new Uint8Array(n);while(n--)b[n]=a.charCodeAt(n);return new Blob([b],{type:'image/jpeg'})}
/* canvas -> jpeg blob; toBlob can return null or never call back on a big canvas in some WebViews, so fall back to toDataURL */
function toBlob(cv){return new Promise(function(ok,no){
  var done=false,fin=function(b){if(done)return;done=true;clearTimeout(t);b?ok(b):viaUrl()};
  var viaUrl=function(){try{ok(dataBlob(cv.toDataURL('image/jpeg',0.9)))}catch(e){no(new Error('تعذر تحويل الصفحة لصورة'))}};
  var t=setTimeout(function(){if(!done){done=true;viaUrl()}},8000);
  try{cv.toBlob(fin,'image/jpeg',0.92)}catch(e){fin(null)}
})}
function limit(p,ms,m){var t;return Promise.race([p,new Promise(function(_,no){t=setTimeout(function(){no(new Error(m))},ms)})]).then(function(v){clearTimeout(t);return v},function(e){clearTimeout(t);throw e})}
/* image-only PDF: draw every page (max 6) to a canvas, OCR it, join the rows, open the editable grid */
function ocrPdf(file){
  return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('تعذر قراءة الملف'))};r.readAsArrayBuffer(file)}).then(function(buf){
    if(!window.pdfjsLib)throw new Error('محرك PDF مش متحمل');
    return limit(pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise,60000,'فتح الـPDF اتأخر');
  }).then(function(pdf){
    var rows=[],first=null,n=Math.min(pdf.numPages,6),chain=Promise.resolve();
    for(var p=1;p<=n;p++)(function(p){
      chain=chain.then(function(){msg('صفحة '+p+' من '+n+': تحويل الصفحة لصورة...');return limit(pdf.getPage(p),60000,'تحميل الصفحة اتأخر')}).then(function(pg){
        var v1=pg.getViewport({scale:1}),sc=Math.min(3,2200/Math.max(v1.width,1)),v=pg.getViewport({scale:sc});
        var cv=document.createElement('canvas');cv.width=Math.ceil(v.width);cv.height=Math.ceil(v.height);
        var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
        return limit(pg.render({canvasContext:cx,viewport:v}).promise,90000,'رسم الصفحة اتأخر').then(function(){return toBlob(cv)});
      }).then(function(b){
        if(!first)first=URL.createObjectURL(b);
        return QOCR.run(b,function(t){msg('صفحة '+p+' من '+n+': '+t)}).catch(function(e){if(e&&e.message==='notable')return{rows:[]};throw e});
      }).then(function(r){(r.rows||[]).forEach(function(x){rows.push(x)})});
    })(p);
    return chain.then(function(){return{rows:rows,url:first}});
  });
}
function openGrid(res){
  if(!res.rows.length){msg('ملقيتش جدول بحدود واضحة في الملف. الجدول لازم يبان كامل بخطوطه. أو الصق البنود يدوي.');return}
  msg('');QOCR.open(res.rows,res.url);
}
function ocrMsg(e){if(e.message==='notable')return'ملقيتش جدول بحدود واضحة في الصورة. الجدول لازم يبان كامل بخطوطه. أو الصق البنود يدوي.';return e.message==='noengine'||e.message==='ios'?'محرك قراءة الصور مش شغال هنا (بيشتغل في تطبيق أندرويد بس).':'فشلت القراءة: '+e.message}
function textLines(lines){
  var old=$('paste').value.trim();
  $('paste').value=(old?old+'\n':'')+lines.join('\n');$('pd').open=true;
  msg('لقيت '+lines.length+' بند. راجعهم تحت واضغط "إضافة البنود".');$('pd').scrollIntoView();
}
f.onchange=function(){
  var file=f.files&&f.files[0];if(!file)return;
  var done=function(){f.value=''};
  if(isImg(file)){
    if(noOcr()){msg('قراءة الصور شغالة على أندرويد بس. على الآيفون استخدم PDF أو Word أو Excel أو اللصق.');return done()}
    msg('جاري قراءة الصورة... (أول مرة ممكن تاخد دقيقة)');var url=URL.createObjectURL(file);
    return QOCR.run(file,msg).then(function(r){openGrid({rows:r.rows||[],url:url})}).catch(function(e){msg(ocrMsg(e))}).then(done);
  }
  msg('جاري قراءة الملف...');
  QX.extract(file).then(function(lines){
    if(lines.length)return textLines(lines);
    if(!isPdf(file)){msg('ملقيتش بنود في الملف. جرب ملف تاني أو الصق البنود يدوي.');return}
    if(noOcr()){msg('الـPDF ده صورة (مسكان) ومفيهوش نص. القراءة من الصور شغالة على أندرويد بس.');return}
    msg('الـPDF صورة، بقرأه بالـOCR... (ممكن ياخد دقيقة)');
    return ocrPdf(file).then(openGrid).catch(function(e){msg(ocrMsg(e))});
  }).catch(function(e){msg('فشل الاستيراد: '+e.message)}).then(done);
};
})();
