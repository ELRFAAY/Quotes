/* One import button for everything: PDF / Word / Excel / photo. The type is found from the file's first bytes (not its name),
   text files are read directly, and a PDF with no readable table (scanned, or made from pictures like our own PDFs) is drawn
   page by page and sent to the offline OCR grid, same as a photo. Android only for OCR (see ocrimport.js). */
(function(){
var $=function(i){return document.getElementById(i)};
function sniff(buf,name){
  var a=new Uint8Array(buf.slice(0,4096)),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);
  if(s.indexOf('%PDF')>=0&&s.indexOf('%PDF')<1024)return'pdf';
  if(a[0]===0xFF&&a[1]===0xD8)return'img';if(a[0]===0x89&&a[1]===0x50)return'img';if(s.slice(0,4)==='GIF8'||(s.slice(0,4)==='RIFF'&&s.slice(8,12)==='WEBP'))return'img';
  if(a[0]===0x50&&a[1]===0x4B){if(s.indexOf('word/')>=0)return'docx';if(s.indexOf('xl/')>=0)return'xlsx';var n=(name||'').toLowerCase();return/\.xlsx$/.test(n)?'xlsx':'docx'}
  if(a[0]===0xD0&&a[1]===0xCF)return/\.xls$/i.test(name||'')?'xlsx':'doc';
  var n2=(name||'').toLowerCase();if(/\.csv$|\.txt$/.test(n2))return'csv';
  var m=n2.match(/\.(pdf|docx|xlsx|xls)$/);return m?(m[1]==='xls'?'xlsx':m[1]):'';
}
function readBuf(f){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('تعذر قراءة الملف'))};r.readAsArrayBuffer(f)})}
function loadScript(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('تعذر تحميل '+src))};document.head.appendChild(s)})}
function pdfPages(buf,prog){
  return loadScript('lib/pdf.worker.min.js').then(function(){return loadScript('lib/pdf.min.js')}).then(function(){
    pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
    return pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0))}).promise;
  }).then(function(pdf){
    var out=[],chain=Promise.resolve(),n=Math.min(pdf.numPages,6);
    for(var p=1;p<=n;p++)(function(p){chain=chain.then(function(){prog('تجهيز صفحة '+p+' من '+n+'...');return pdf.getPage(p)}).then(function(pg){
      var v0=pg.getViewport({scale:1}),sc=Math.min(3,2000/Math.max(v0.width,1)),v=pg.getViewport({scale:Math.max(1.5,sc)}),c=document.createElement('canvas');
      c.width=Math.round(v.width);c.height=Math.round(v.height);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
      return pg.render({canvasContext:g,viewport:v}).promise.then(function(){return new Promise(function(ok){c.toBlob(function(b){out.push(b);ok()},'image/png')})});
    })})(p);
    return chain.then(function(){return out});
  });
}
function ocrBlobs(blobs,msg){
  if(!window.QOCR)return Promise.reject(new Error('noengine'));
  var rows=[],chain=Promise.resolve();
  blobs.forEach(function(b,i){chain=chain.then(function(){return QOCR.run(b,function(t){msg.textContent=(blobs.length>1?'صفحة '+(i+1)+': ':'')+t})}).then(function(r){rows=rows.concat(r.rows||[])})});
  return chain.then(function(){return rows});
}
function openRows(rows,blob,msg){
  if(!rows.length){msg.textContent='معرفتش أقرا بنود من الملف. جرب ملف أوضح، أو الصق البنود يدوي.';return}
  msg.textContent='';QOCR.open(rows,URL.createObjectURL(blob));
}
function ocrFail(e,msg){msg.textContent=e.message==='noengine'||e.message==='ios'?'الملف ده صورة أو PDF ممسوح، وقراءته بتشتغل في تطبيق أندرويد بس. جرب ملف Word/Excel أو الصق البنود.':'فشلت قراءة الملف: '+e.message}
function handle(file,input){
  var msg=$('impmsg');if(!file)return;
  msg.textContent='جاري قراءة الملف...';
  readBuf(file).then(function(buf){
    var t=sniff(buf,file.name);
    if(t==='img'){
      if(window.IOS){msg.textContent='قراءة الصور شغالة على أندرويد بس. على الآيفون استخدم PDF أو Word أو Excel أو اللصق.';return}
      msg.textContent='جاري قراءة الصورة... (أول مرة ممكن تاخد دقيقة)';
      return ocrBlobs([file],msg).then(function(rows){openRows(rows,file,msg)}).catch(function(e){ocrFail(e,msg)});
    }
    if(t==='doc')throw new Error('ملف doc القديم مش مدعوم، احفظه docx');
    if(t==='csv'){return file.text().then(function(tx){$('paste').value=tx;$('addPaste').click()})}
    if(!t)throw new Error('نوع الملف مش مدعوم (استخدم PDF أو Word أو Excel أو صورة)');
    return QX.extract(new File([buf],'f.'+t)).catch(function(e){if(t==='pdf')return[];throw e}).then(function(lines){
      if(lines.length){
        var old=$('paste').value.trim();$('paste').value=(old?old+'\n':'')+lines.join('\n');$('pd').open=true;
        msg.textContent='لقيت '+lines.length+' بند. راجعهم تحت واضغط "إضافة البنود".';$('pd').scrollIntoView();return;
      }
      if(t!=='pdf'){msg.textContent='ملقيتش بنود في الملف. جرب ملف تاني أو الصق البنود يدوي.';return}
      if(window.IOS){msg.textContent='الـPDF ده صور من غير نص، وقراءته بتشتغل على أندرويد بس. جرب Word أو Excel أو الصق البنود.';return}
      msg.textContent='الـPDF صور من غير نص، هقراه بالقراءة الضوئية... (ممكن تاخد دقيقة)';
      return pdfPages(buf,function(t){msg.textContent=t}).then(function(bl){return ocrBlobs(bl,msg).then(function(rows){openRows(rows,bl[0],msg)})}).catch(function(e){ocrFail(e,msg)});
    });
  }).catch(function(e){msg.textContent='فشل الاستيراد: '+e.message}).then(function(){input.value=''});
}
var f=$('file');if(f)f.onchange=function(){handle(this.files&&this.files[0],this)};
window.QSMART={handle:handle,_sniff:sniff};
})();
