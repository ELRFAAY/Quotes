/* Word (.docx) output: fills the blank templates in tpl.js. */
var W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function el(n){return[].filter.call(n.childNodes,function(c){return c.nodeType===1})}
function kids(n,name){return el(n).filter(function(c){return c.namespaceURI===W&&c.localName===name})}
function mk(doc,name,val){var e=doc.createElementNS(W,'w:'+name);if(val!==undefined)e.setAttributeNS(W,'w:val',val);return e}
function mkRun(doc,rPr,text,ltr){
  var r=mk(doc,'r');
  if(rPr){var c=rPr.cloneNode(true);if(ltr)kids(c,'rtl').forEach(function(x){c.removeChild(x)});r.appendChild(c)}
  var t=mk(doc,'t');t.setAttribute('xml:space','preserve');t.textContent=text;r.appendChild(t);return r;
}
function setCell(doc,tc,text){
  var p=kids(tc,'p')[0],old=kids(p,'r'),rPr=old.length?kids(old[0],'rPr')[0]:null;
  if(!rPr){var pPr=kids(p,'pPr')[0];rPr=pPr&&kids(pPr,'rPr')[0]}
  old.forEach(function(r){p.removeChild(r)});
  if(text==='')return;
  var arabic=/[؀-ۿ]/.test(text),run=mkRun(doc,rPr,text,!arabic);
  if(arabic){
    var pp=kids(p,'pPr')[0];
    if(pp&&!kids(pp,'bidi').length)pp.insertBefore(mk(doc,'bidi'),el(pp).filter(function(c){return['spacing','ind','jc','rPr'].indexOf(c.localName)>=0})[0]||null);
  }
  p.appendChild(run);
}
/* replaces a header line with "label" + value */
function setLine(doc,p,label,value,ltr){
  var runs=kids(p,'r'),rPr=kids(runs[0],'rPr')[0];
  runs.forEach(function(r){p.removeChild(r)});
  p.appendChild(mkRun(doc,rPr,label));
  if(value)p.appendChild(mkRun(doc,rPr,value,ltr));
}
function fitLine(doc,p){
  kids(p,'r').forEach(function(r){
    if(r.getElementsByTagNameNS(W,'drawing').length||r.getElementsByTagName('mc:AlternateContent').length)return;
    var rPr=kids(r,'rPr')[0];
    if(rPr)['sz','szCs'].forEach(function(n){var s=kids(rPr,n)[0];if(s)s.setAttributeNS(W,'w:val','26')});
    kids(r,'t').forEach(function(t){t.textContent=t.textContent.replace(/ {6,}/g,'     ')});
  });
}
/* splits a paragraph holding several "label : value" pairs into one paragraph per pair */
function stack(doc,p,lines){
  var runs=kids(p,'r'),pPr=kids(p,'pPr')[0];
  var txt=runs.filter(function(r){return kids(r,'t').length});
  var lab=kids(txt[0],'rPr')[0],val=kids(txt[1],'rPr')[0]||lab;
  var keep=runs.filter(function(r){return r.getElementsByTagNameNS(W,'drawing').length||r.getElementsByTagName('mc:AlternateContent').length});
  lines.forEach(function(l,i){
    var np=mk(doc,'p');
    if(pPr)np.appendChild(pPr.cloneNode(true));
    np.appendChild(mkRun(doc,lab,l[0]));np.appendChild(mkRun(doc,val,l[1]));
    if(i===lines.length-1)keep.forEach(function(r){np.appendChild(r)});
    p.parentNode.insertBefore(np,p);
  });
  p.parentNode.removeChild(p);
}
function clean(doc){
  [].forEach.call(doc.getElementsByTagNameNS(W,'t'),function(t){
    t.textContent=t.textContent.replace(/ـ/g,'').replace(/ ?:-/g,' :').replace(/\.{60,}/,new Array(69).join('.'));
  });
}
function fill(kind,client,date,data){
  var xml=new TextDecoder().decode(bytes(TPL[kind]['word/document.xml']));
  var doc=new DOMParser().parseFromString(xml,'application/xml');
  var body=doc.getElementsByTagNameNS(W,'body')[0],ps=kids(body,'p'),tbl=kids(body,'tbl')[0],rows=kids(tbl,'tr');
  var plain=function(p){return p.textContent.replace(/ـ/g,'')};
  var find=function(s){return ps.filter(function(p){return plain(p).indexOf(s)>=0})[0]};
  var ic=kind==='ic';
  setLine(doc,find('التاريخ'),ic?'التاريخ : ':'التاريخ : ',date,true);
  setLine(doc,find(ic?'إسم العميل':'الساده'),ic?'إسم العميل : ':'الساده : ',client,false);
  var first=ic?2:1,sample=rows.slice(first,rows.length-1),totalRow=rows[rows.length-1];
  var count=data.items.length;
  for(var i=0;i<count;i++){
    var src=i===count-1?sample[sample.length-1]:sample[Math.min(i,sample.length-2)];
    var row=src.cloneNode(true),c=kids(row,'tc'),it=data.items[i];
    var set=function(k,v){setCell(doc,c[k],v)};
    var pounds=function(v){return v===null?'':ic?String(Math.floor(v/100)):money(v)};
    var pt=function(v){return v===null?'':String(v%100)};
    if(ic){
      set(6,String(i+1));set(5,it?it.d:'');set(4,it?it.q:'');
      set(2,it?pounds(it.u):'');set(3,it?pt(it.u):'');set(0,it?pounds(it.t):'');set(1,it?pt(it.t):'');
    }else{
      set(0,String(i+1));set(1,it?it.d:'');set(2,it?it.q:'');set(3,it?pounds(it.u):'');set(4,it?pounds(it.t):'');
    }
    tbl.insertBefore(row,totalRow);
  }
  sample.forEach(function(r){tbl.removeChild(r)});
  var tc=kids(totalRow,'tc'),T=data.total;
  if(ic){setCell(doc,tc[0],T===null?'':String(Math.floor(T/100)));setCell(doc,tc[1],T===null?'':String(T%100));
    stack(doc,find('مدة الإرتباط'),[['مدة الإرتباط : ','يومان فقط من تاريخه'],['مدة التوريد : ','خلال يومين من امر التوريد']]);
    stack(doc,find('طريقة الدفع'),[['شروط التسليم : ','من معرضنا'],['طريقة الدفع : ','نقدآ عند الاستلام']]);
  }else setCell(doc,tc[1],T===null?'':money(T));
  fixRtl(doc);
  clean(doc);
  var out=new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/,'');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+out;
}

function bytes(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
var CRC=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRC[n]=c>>>0}
function crc32(a){var c=0xFFFFFFFF;for(var i=0;i<a.length;i++)c=CRC[(c^a[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){ /* stored (uncompressed) zip */
  var parts=[],cd=[],off=0,cdLen=0,enc=new TextEncoder();
  function head(len,vals){var a=new Uint8Array(len),v=new DataView(a.buffer);vals.forEach(function(x){x[2]===2?v.setUint16(x[0],x[1],true):v.setUint32(x[0],x[1],true)});return a}
  files.forEach(function(f){
    var name=enc.encode(f[0]),d=f[1],crc=crc32(d);
    var lh=head(30,[[0,0x04034b50],[4,20,2],[12,33,2],[14,crc],[18,d.length],[22,d.length],[26,name.length,2]]);
    var ch=head(46,[[0,0x02014b50],[4,20,2],[6,20,2],[14,33,2],[16,crc],[20,d.length],[24,d.length],[28,name.length,2],[42,off]]);
    parts.push(lh,name,d);cd.push(ch,name);off+=30+name.length+d.length;cdLen+=46+name.length;
  });
  var end=head(22,[[0,0x06054b50],[8,files.length,2],[10,files.length,2],[12,cdLen],[16,off]]);
  var all=parts.concat(cd,[end]),len=0;all.forEach(function(a){len+=a.length});
  var out=new Uint8Array(len),pos=0;all.forEach(function(a){out.set(a,pos);pos+=a.length});return out;
}

/* WPS needs a real right-to-left paragraph (w:bidi) for Arabic lines; "jc=right" on a left-to-right paragraph scrambles the order. */
function fixRtl(doc){
  var body=doc.getElementsByTagNameNS(W,'body')[0],AFTER=['adjustRightInd','snapToGrid','spacing','ind','contextualSpacing','mirrorIndents','suppressOverlap','jc','textDirection','textAlignment','textboxTightWrap','outlineLvl','divId','cnfStyle','rPr','sectPr','pPrChange'];
  kids(body,'p').forEach(function(p){
    if(!/[؀-ۿ]/.test(p.textContent))return;
    if(p.getElementsByTagNameNS(W,'drawing').length||p.getElementsByTagName('mc:AlternateContent').length)return;
    var pp=kids(p,'pPr')[0];
    if(!pp){pp=mk(doc,'pPr');p.insertBefore(pp,p.firstChild)}
    if(!kids(pp,'bidi').length)pp.insertBefore(mk(doc,'bidi'),el(pp).filter(function(c){return AFTER.indexOf(c.localName)>=0})[0]||null);
    kids(pp,'jc').forEach(function(j){if(j.getAttributeNS(W,'val')==='right')pp.removeChild(j)});
  });
}

function qdocxMake(kind,client,date,data){
  var xml=fill(kind,client,date,data);
  var files=Object.keys(TPL[kind]).map(function(n){return[n,n==='word/document.xml'?new TextEncoder().encode(xml):bytes(TPL[kind][n])]});
  return zip(files);
}
