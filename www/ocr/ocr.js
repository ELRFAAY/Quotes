/* Offline image -> table reader. Runs inside a hidden iframe on the virtual origin https://appassets.questra/
   (served from the app assets by MainActivity.shouldInterceptRequest), because the main page is file:// and
   cannot start Web Workers or fetch files. Talks to the page with postMessage:
     page -> {q:'ocr', t:'run', id, blob}      iframe -> {q:'ocr', t:'ready'|'st'|'pr'|'done'|'err', ...}
   Result of 'done': {rows:[[cell,...],...], mode:'table'|'text'}; columns are in reading order
   (right to left when the table is Arabic = the order the person sees it from the right). */
(function(){
/* NOTE gzip:false: aapt unpacks the *.traineddata.gz assets and drops the .gz (the APK holds ara.traineddata / eng.traineddata), so the engine must ask for the plain names. */
var BASE=location.origin+'/',worker=null;
function post(m){m.q='ocr';parent.postMessage(m,'*')}
function clean(s){return String(s||'').replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim()}
var curId=0,ENGINE_MS=window.QOCR_ENGINE_MS||150000;
function withTimeout(p,ms,msg){var t;return Promise.race([p,new Promise(function(_,no){t=setTimeout(function(){no(new Error(msg))},ms)})]).then(function(v){clearTimeout(t);return v},function(e){clearTimeout(t);throw e})}
var STAT={'loading tesseract core':'تحميل محرك القراءة','initializing tesseract':'تشغيل محرك القراءة','loading language traineddata':'تحميل اللغة','initializing api':'تجهيز المحرك'};
async function getWorker(){
  if(worker)return worker;
  post({t:'st',m:'تحميل محرك القراءة... (أول مرة بتاخد وقت)',id:curId});
  try{
    worker=await withTimeout(Tesseract.createWorker(['ara','eng'],1,{workerPath:BASE+'worker.min.js',corePath:BASE,langPath:BASE,gzip:false,cacheMethod:'none',workerBlobURL:false,
      logger:function(m){if(m&&m.status){var n=STAT[m.status]||m.status,pc=typeof m.progress==='number'?' '+Math.round(m.progress*100)+'%':'';post({t:'st',m:n+'...'+pc,id:curId})}},
      errorHandler:function(e){post({t:'err',id:curId,m:'محرك القراءة وقع: '+String(e&&e.message||e)})}}),ENGINE_MS,'محرك القراءة ما اشتغلش (فضل يحمّل أكتر من دقيقتين). اقفل التطبيق وافتحه وجرب تاني.');
    await worker.setParameters({tessedit_pageseg_mode:'7',preserve_interword_spaces:'1'});
  }catch(e){worker=null;throw e}
  return worker;
}
/* decode the picture: createImageBitmap first, plain <img> as the fallback (some WebViews never answer createImageBitmap for cloned blobs) */
async function toBmp(blob){
  if(self.createImageBitmap){try{return await withTimeout(createImageBitmap(blob),15000,'bitmap')}catch(e){}}
  return await new Promise(function(ok,no){var u=URL.createObjectURL(blob),i=new Image();
    var t=setTimeout(function(){no(new Error('تعذر فتح الصورة (اتأخرت)'))},20000);
    i.onload=function(){clearTimeout(t);ok(i)};i.onerror=function(){clearTimeout(t);no(new Error('تعذر فتح الصورة'))};i.src=u});
}
function toCanvas(bmp){
  var w=bmp.naturalWidth||bmp.width,h=bmp.naturalHeight||bmp.height,s=w<1700?Math.min(3,1800/w):w>2600?2200/w:1;
  var c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
  var x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,c.width,c.height);
  return c;
}
function grayOf(c){
  var d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data,g=new Uint8Array(c.width*c.height);
  for(var i=0,j=0;i<d.length;i+=4,j++)g[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000|0;
  return g;
}
/* table borders: long vertical dark runs; keep the biggest group of lines that share the same top/bottom */
function isLine(g,W,x,y){ /* dark, or clearly darker than both sides (thin border on a coloured fill) */
  var v=g[y*W+x];if(v<TH)return true;
  if(x<5||x>W-6)return false;var a=g[y*W+x-4],b=g[y*W+x+4];return v+18<a&&v+18<b&&v<190;
}
var TH=150;
function findColumns(g,W,H){
  var minRun=H*0.12,cand=[];
  for(var x=0;x<W;x++){
    var best=0,bs=0,run=0,st=0,gap=0;
    for(var y=0;y<H;y++){
      if(isLine(g,W,x,y)){if(!run)st=y;run++;gap=0;if(run>best){best=run;bs=st}}
      else if(run&&gap<3){gap++;run++}   /* tolerate 2px breaks */
      else{run=0;gap=0}
    }
    if(best>=minRun)cand.push({x:x,y0:bs,y1:bs+best});
  }
  var lines=[];
  cand.forEach(function(c){var l=lines[lines.length-1];if(l&&c.x-l.x1<=3){l.x1=c.x;l.y0=Math.min(l.y0,c.y0);l.y1=Math.max(l.y1,c.y1)}else lines.push({x0:c.x,x1:c.x,y0:c.y0,y1:c.y1})});
  var bestG=[];
  lines.forEach(function(a){
    var grp=lines.filter(function(b){return Math.abs(b.y0-a.y0)<H*0.1&&Math.abs(b.y1-a.y1)<H*0.1});
    if(grp.length>bestG.length)bestG=grp;
  });
  if(bestG.length<3)return null;
  var y0=Math.min.apply(0,bestG.map(function(l){return l.y0})),y1=Math.max.apply(0,bestG.map(function(l){return l.y1}));
  return{xs:bestG.map(function(l){return[l.x0,l.x1]}),y0:y0,y1:y1};
}
function findRows(g,W,xs,y0,y1){
  var xa=xs[0][1]+3,xb=xs[xs.length-1][0]-3,prof=[],y;
  for(y=y0;y<=y1;y++){var n=0,full=0;for(var x=xa;x<xb;x++)if(g[y*W+x]<110){n++}prof.push(n)}
  var thin=Math.max(2,(xb-xa)*0.0035),runs=[],st=-1;
  prof.forEach(function(v,i){if(v>=thin&&v<(xb-xa)*0.85){if(st<0)st=i}else if(st>=0){runs.push([st,i-1]);st=-1}});
  if(st>=0)runs.push([st,prof.length-1]);
  var hs=runs.map(function(r){return r[1]-r[0]+1}).filter(function(h){return h>=8}).sort(function(a,b){return a-b}),med=hs.length?hs[hs.length>>1]:20;
  var m=[];runs.forEach(function(r){var l=m[m.length-1];if(l&&r[0]-l[1]<=med*0.45)l[1]=r[1];else m.push(r.slice())});
  return m.filter(function(r){return r[1]-r[0]+1>=med*0.4}).map(function(r){return[r[0]+y0,r[1]+y0]});
}
function cropCell(c,x0,y0,x1,y1,dropWide){
  var w=x1-x0,h=y1-y0;if(w<6||h<6)return null;
  var s=Math.max(1,Math.min(3,110/h)),o=document.createElement('canvas'),pad=8;
  o.width=Math.round(w*s)+pad*2;o.height=Math.round(h*s)+pad*2;
  var x=o.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);x.imageSmoothingQuality='high';
  x.drawImage(c,x0,y0,w,h,pad,pad,w*s,h*s);
  /* binarize: dark text -> black, coloured cell fill -> white */
  var im=x.getImageData(0,0,o.width,o.height),d=im.data,ink=0,cols=new Int32Array(o.width);
  for(var i=0;i<d.length;i+=4){var v=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000<135?0:255;d[i]=d[i+1]=d[i+2]=v;if(!v){ink++;cols[(i/4)%o.width]++}}
  if(dropWide){ /* remove the widest connected ink stretches (the Arabic word glued to the digits) */
    var runs=[],st=-1;for(var k=0;k<=o.width;k++){if(k<o.width&&cols[k]>0){if(st<0)st=k}else if(st>=0){runs.push([st,k]);st=-1}}
    var ws=runs.map(function(r){return r[1]-r[0]}).sort(function(a,b){return a-b}),med=ws[ws.length>>1]||1;
    runs.forEach(function(r){if(r[1]-r[0]>med*2.2)for(var yy=0;yy<o.height;yy++)for(var xx=r[0];xx<r[1];xx++){var p=(yy*o.width+xx)*4;d[p]=d[p+1]=d[p+2]=255}});
  }
  x.putImageData(im,0,0);
  return ink<6?'':o;
}
var AR=/[\u0600-\u06FF]/,DG=/[0-9\u0660-\u0669]/;
async function readCell(w,cv){
  if(cv==='')return '';if(!cv)return '';
  await w.setParameters({tessedit_char_whitelist:'',tessedit_pageseg_mode:'7'});
  var t=clean((await w.recognize(cv)).data.text);
  if(DG.test(t)){
    var cv2=cropAgain(cv);
    await w.setParameters({tessedit_char_whitelist:'0123456789,.xX×*/-',tessedit_pageseg_mode:'7'});
    var t2=clean((await w.recognize(cv2)).data.text).replace(/[xX*]/g,'×').replace(/\s+/g,'');
        if(DG.test(t2)){
      if(AR.test(t)&&/[\u0633]\u0645/.test(t))t2+=' سم';   /* keep the unit word when it was seen */
      return t2;
    }
  }
  return t;
}
function cropAgain(o){ /* blank the widest ink stretches = the Arabic word glued to the digits */
  var x=o.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,o.width,o.height),d=im.data,cols=new Int32Array(o.width);
  for(var i=0;i<d.length;i+=4)if(!d[i])cols[(i/4)%o.width]++;
  var runs=[],st=-1;for(var k=0;k<=o.width;k++){if(k<o.width&&cols[k]>0){if(st<0)st=k}else if(st>=0){runs.push([st,k]);st=-1}}
  var ws=runs.map(function(r){return r[1]-r[0]}).sort(function(a,b){return a-b}),med=ws[ws.length>>1]||1;
  runs.forEach(function(r){if(r[1]-r[0]>med*2.2)for(var yy=0;yy<o.height;yy++)for(var xx=r[0];xx<r[1];xx++){var p=(yy*o.width+xx)*4;d[p]=d[p+1]=d[p+2]=255}});
  var c2=document.createElement('canvas');c2.width=o.width;c2.height=o.height;c2.getContext('2d').putImageData(im,0,0);return c2;
}
/* one cell with a time limit: a cell that hangs (slow phone / engine stuck) restarts the engine and is retried once, then skipped */
var CELL_MS=window.QOCR_CELL_MS||40000,skipped=0,hungOnce=false;
async function readCellSafe(cv,id,idx){
  for(var attempt=0;attempt<2;attempt++){
    try{
      var w=await getWorker();
      return await withTimeout((async function(){
        if(window.QOCR_TEST_HANG===idx&&!hungOnce){hungOnce=true;await new Promise(function(){})}   /* test hook: simulate a stuck cell */
        return readCell(w,cv);
      })(),CELL_MS,'cell');
    }catch(e){
      try{if(worker)worker.terminate()}catch(_){}
      worker=null;
      if(attempt===0)post({t:'st',m:'خلية '+idx+' وقفت، بعيد تشغيل المحرك...',id:id});
    }
  }
  skipped++;return '';
}
async function readTable(w,c,g,t,id){
  var W=c.width,rows=findRows(g,W,t.xs,t.y0,t.y1),xs=t.xs,cols=[];
  for(var i=0;i<xs.length-1;i++)cols.push([xs[i][1]+3,xs[i+1][0]-3]);
  cols.reverse();                              /* right to left */
  var out=[],total=rows.length*cols.length,n=0;skipped=0;
  for(var r=0;r<rows.length;r++){
    var row=[];
    for(var k=0;k<cols.length;k++){
      var py=2;
      var cv=cropCell(c,cols[k][0],rows[r][0]-py,cols[k][1],rows[r][1]+py);
      row.push(await readCellSafe(cv,id,n+1));n++;post({t:'pr',n:n,total:total,id:id});
      if(skipped>=4)throw new Error('الموبايل مش قادر يقرا الجدول (خلايا كتير وقفت). جرب صورة أصغر أو الصق البنود يدوي.');
    }
    out.push(row);
  }
  return out;
}
async function readText(w,c,id){
  await w.setParameters({tessedit_char_whitelist:'',tessedit_pageseg_mode:'6'});
  var r=await w.recognize(c,{},{blocks:true}),rows=[];
  (r.data.blocks||[]).forEach(function(b){b.paragraphs.forEach(function(p){p.lines.forEach(function(l){
    var ws=l.words.filter(function(x){return clean(x.text)}),h=Math.max(1,l.bbox.y1-l.bbox.y0),rtl=AR.test(l.text);
    ws.sort(function(a,b){return rtl?b.bbox.x0-a.bbox.x0:a.bbox.x0-b.bbox.x0});
    var cells=[],cur=null,prev=null;
    ws.forEach(function(x){
      var gap=prev?(rtl?prev.bbox.x0-x.bbox.x1:x.bbox.x0-prev.bbox.x1):0;
      if(cur&&gap<h*1.1)cur+=' '+clean(x.text);else{if(cur!==null)cells.push(cur);cur=clean(x.text)}
      prev=x;
    });
    if(cur!==null)cells.push(cur);
    if(cells.length)rows.push({y:l.bbox.y0,cells:cells});
  })})});
  rows.sort(function(a,b){return a.y-b.y});
  return rows.map(function(r){return r.cells});
}
async function run(id,blob){
  try{
    curId=id;
    post({t:'st',m:'تجهيز الصورة...',id:id});
    var bmp=await toBmp(blob),c=toCanvas(bmp),g=grayOf(c);
    post({t:'st',m:'تحليل الصورة...',id:id});
    var w=await getWorker();
    var t=findColumns(g,c.width,c.height),rows,mode;
    /* TABLE ONLY: the user wants just the table of the file, never the whole page read as free text */
    if(!t)throw new Error('notable');
    post({t:'st',m:'قراءة الجدول...',id:id});rows=await readTable(w,c,g,t,id);mode='table';
    if(!rows||!rows.length)throw new Error('notable');
    post({t:'done',id:id,rows:rows,mode:mode});
  }catch(e){post({t:'err',id:id,m:String(e&&e.message||e)})}
}
window.addEventListener('message',function(e){var d=e.data;if(d&&d.q==='ocr'&&d.t==='run')run(d.id,d.blob)});
post({t:'ready'});
})();
