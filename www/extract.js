/* Extraction: PDF / Word / Excel -> lines "بيان | عدد | سعر" */
var QX=(function(){
  function latin(s){return String(s).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/٫/g,'.').replace(/[,٬\s]/g,'')}
  function numOf(s){s=latin(String(s==null?'':s).replace(/[^\d٠-٩۰-۹.,٫٬\s-]/g,m=>m));var t=s.replace(/[^\d.]/g,'');if(!/^\d+(\.\d+)?$/.test(latin(s)))return null;var n=Number(latin(s));return isFinite(n)&&n>=0?n:null}
  function isNumCell(s){s=String(s==null?'':s).trim();return s!==''&&/^[\d٠-٩۰-۹][\d٠-٩۰-۹.,٫٬\s]*$/.test(s)&&numOf(s)!==null}
  function norm(t){t=String(t==null?'':t);try{t=t.normalize('NFKC')}catch(e){}return t.replace(/[\u200b-\u200f\u202a-\u202e\u0640]/g,'')}
  function money(t){return String(t==null?'':t).replace(/([\d٠-٩۰-۹])\s*(?:جنيه[اً]?|جنية|جنيها|ج\.م|EGP|L\.?E\.?)(?![\u0600-\u06FFA-Za-z])/gi,'$1')}
  var DATE=/\d{1,4}\s*[\/.\-]\s*\d{1,2}\s*[\/.\-]\s*\d{2,4}/,META=/^\s*(التاريخ|تاريخ|date|العميل|السيد|السادة|رقم العرض|عرض سعر|تليفون|هاتف|موبايل|محمول|tel|phone|mob|العنوان|ref)/i;
  var TOTALS_RE=/اجمالي|إجمالي|المجموع|الإجمالى|اجمالى|الاجمالى|ضريبة|الضريبة|خصم|(^|[^a-z])(sub[\s-]?total|grand[\s-]?total|total|vat)([^a-z]|$)/i;
  var TOTALS={test:function(t){t=norm(t);return t.length<=45&&TOTALS_RE.test(t)}};
  var H_D=/بيان|البيان|صنف|الصنف|الأصناف|الاصناف|بند|وصف|الوصف|description|item/i,
      H_Q=/عدد|العدد|كمية|الكمية|qty|quantity/i,
      H_T=/اجمالي|إجمالي|اجمالى|إجمالى|المبلغ|total|amount/i,
      H_P=/سعر|الفئة|فئة|price|unit|rate/i;
  function fmt(n){return String(n)}
  function close(a,b){return Math.abs(a-b)<=Math.max(0.011,Math.abs(b)*0.001)}
  function pick(nums){
    if(nums.length>=3){
      var p=[[0,1,2],[1,2,0],[2,1,0],[0,2,1]];
      for(var i=0;i<p.length;i++){var a=nums[p[i][0]],b=nums[p[i][1]],c=nums[p[i][2]];if(a!==0&&b!==0&&close(a*b,c))return[a,b]}
      return[nums[0],nums[1]];
    }
    if(nums.length===2)return[nums[0],nums[1]];
    if(nums.length===1)return[nums[0],null];
    return[null,null];
  }
  function line(d,q,p){return d+' | '+(q===null||q===undefined?'':fmt(q))+' | '+(p===null||p===undefined?'':fmt(p))}
  function findHeader(rows){
    for(var i=0;i<Math.min(rows.length,8);i++){
      var r=rows[i],m={d:-1,q:-1,p:-1};
      for(var j=0;j<r.length;j++){
        var t=String(r[j]==null?'':r[j]);if(!t.trim())continue;
        if(H_T.test(t))continue;
        if(m.q<0&&H_Q.test(t))m.q=j;
        else if(m.p<0&&H_P.test(t))m.p=j;
        else if(m.d<0&&H_D.test(t))m.d=j;
      }
      if(m.d>=0&&(m.q>=0||m.p>=0))return{row:i,map:m};
    }
    return null;
  }
  function freeText(text){
    text=money(norm(text)).trim();if(!text||TOTALS.test(text)||DATE.test(text)||META.test(text)||/^(?:ت|تليفون|موبايل|هاتف|tel|mob)\s*[\/:.]/i.test(text)||/\d{9,}/.test(text.replace(/-/g,'')))return null;
    var m=text.match(/^(.*?[^\d٠-٩۰-۹.,٫٬\s\-:|])[\s:|\-]*((?:[\d٠-٩۰-۹][\d٠-٩۰-۹.,٫٬]*\s*(?:x|×|\*)?\s*){1,3})$/i);
    var rev=null;
    if(!m){ /* numbers first, text last: a line copied from an RTL table in visual order */
      rev=text.match(/^((?:[\d٠-٩۰-۹][\d٠-٩۰-۹.,٫٬]*\s+){1,3})(\S.*[^\d٠-٩۰-۹.,٫٬\s\-:|])$/);
      if(!rev)return null;
      m=[null,rev[2],rev[1].trim()];
    }
    var ns=m[2].split(/\s*(?:x|×|\*)\s*|\s+/).filter(Boolean).map(numOf).filter(function(n){return n!==null});
    if(!ns.length)return null;
    var d=m[1].replace(/^\s*[\d٠-٩۰-۹]+\s*[-.)]\s*/,'').trim();
    if(!d)return null;
    if(rev){ /* visual order is total, price, qty, then size, then name: put the size (words with digits) after the name */
      ns=ns.reverse();var w=d.split(/\s+/);d=w.filter(function(x){return!/\d/.test(x)}).concat(w.filter(function(x){return/\d/.test(x)})).join(' ');
    }
    var r=pick(ns);return line(d,r[0],r[1]);
  }
  /* جنيه / قرش sub-columns -> single column (pounds + piasters/100) */
  function foldMoney(rows){
    var si=-1,pairs=[];
    for(var i=0;i<Math.min(rows.length,8)&&si<0;i++){
      var r=(rows[i]||[]).map(function(c){return norm(c).trim()}),ps=[];
      for(var c=0;c<r.length-1;c++){
        if(/^(جنيه|جنية|ج)$/.test(r[c])&&/^(قرش|ق)$/.test(r[c+1]))ps.push([c,c+1,'p']);
        else if(/^(قرش|ق)$/.test(r[c])&&/^(جنيه|جنية|ج)$/.test(r[c+1]))ps.push([c,c+1,'q']);
      }
      if(ps.length){si=i;pairs=ps}
    }
    if(si<0)return rows;
    var start={};pairs.forEach(function(p){start[p[0]]=p});
    var out=[];
    rows.forEach(function(r,ri){
      if(ri===si)return;
      var n=[];
      for(var c=0;c<(r||[]).length;c++){
        var p=start[c];
        if(!p){n.push(r[c]);continue}
        if(ri<si){n.push(r[c]);c++;continue}
        var a=norm(r[p[0]]).trim(),b=norm(r[p[1]]).trim(),pd=p[2]==='p'?a:b,pi=p[2]==='p'?b:a;
        if(isNumCell(pd)&&(pi===''||isNumCell(pi))){n.push(String(Number((numOf(pd)+(pi===''?0:numOf(pi))/100).toFixed(2))))}
        else n.push(pd||pi);
        c++;
      }
      out.push(n);
    });
    return out;
  }
  /* HTML table -> grid of strings, expanding colspan / rowspan */
  function expandTable(tbl){
    var grid=[],carry={};
    [].forEach.call(tbl.querySelectorAll('tr'),function(tr,ri){
      var row=[],c=0;
      function fillCarry(){while(carry[c]&&carry[c].n>0){row[c]=carry[c].t;carry[c].n--;c++}}
      [].forEach.call(tr.children,function(td){
        fillCarry();
        var cs=parseInt(td.getAttribute('colspan')||'1',10)||1,rs=parseInt(td.getAttribute('rowspan')||'1',10)||1,t=td.textContent;
        for(var k=0;k<cs;k++){row[c]=t;if(rs>1)carry[c]={t:t,n:rs-1};c++}
      });
      fillCarry();
      for(var j=0;j<row.length;j++)if(row[j]===undefined)row[j]='';
      grid.push(row);
    });
    return grid;
  }
  /* rows: array of arrays of strings -> array of lines */
  function parse(rows){
    rows=foldMoney(rows);
    var out=[],h=findHeader(rows),start=h?h.row+1:0,seq=0;
    for(var i=start;i<rows.length;i++){
      var cells=(rows[i]||[]).map(function(c){return money(norm(c)).replace(/\s+/g,' ').trim()});
      var full=cells.filter(Boolean);
      if(!full.length||full.some(function(c){return DATE.test(c)}))continue;
      if(full.length===1){var f=freeText(full[0]);if(f){out.push(f);seq++}continue}
      if(full.some(function(c){return TOTALS.test(c)&&!isNumCell(c)}))continue;
      if(h){
        var dd=cells[h.map.d]||'';
        (rows[h.row]||[]).forEach(function(hc,j){ /* other labelled text columns (size, model...) go after the name */
          var t=String(hc==null?'':hc).trim();
          if(!t||j===h.map.d||j===h.map.q||j===h.map.p||H_T.test(t)||!cells[j]||isNumCell(cells[j]))return;
          dd=dd?dd+' '+cells[j]:cells[j];
        });
        var q=h.map.q>=0?numOf(cells[h.map.q]):null,p=h.map.p>=0?numOf(cells[h.map.p]):null;
        if(!dd)continue;
        out.push(line(dd,q,p));seq++;continue;
      }
      var texts=[],nums=[],firstText=-1;
      cells.forEach(function(c,j){
        if(!c)return;
        if(isNumCell(c))nums.push({v:numOf(c),j:j,raw:c});
        else{texts.push(c);if(firstText<0)firstText=j}
      });
      if(!texts.length)continue;
      var vals=nums.map(function(n){return n.v});
      if(nums.length&&nums[0].j<firstText&&Number.isInteger(vals[0])&&(vals[0]===seq+1||nums.length>=3)&&vals.length>1)vals.shift();
      if(!vals.length&&texts.length>1)continue;
      if(!vals.length)continue;
      var r=pick(vals);
      out.push(line(texts.join(' '),r[0],r[1]));seq++;
    }
    return out;
  }
  function loadScript(src){
    return new Promise(function(res,rej){
      var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('تعذر تحميل '+src))};document.head.appendChild(s);
    });
  }
  function readBuf(file){
    return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=function(){rej(new Error('تعذر قراءة الملف'))};r.readAsArrayBuffer(file)});
  }
  function fromExcel(buf){
    return loadScript('lib/xlsx.full.min.js').then(function(){
      var wb=XLSX.read(buf,{type:'array'}),rows=[];
      wb.SheetNames.forEach(function(n){
        XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}).forEach(function(r){rows.push(r)});
      });
      return parse(rows);
    });
  }
  function fromWord(buf){
    return loadScript('lib/mammoth.browser.min.js').then(function(){return mammoth.convertToHtml({arrayBuffer:buf})}).then(function(res){
      var doc=new DOMParser().parseFromString('<body>'+res.value+'</body>','text/html'),out=[],par=[];
      [].forEach.call(doc.body.children,function(n){
        if(n.tagName==='TABLE'){
          var rows=expandTable(n);
          parse(rows).forEach(function(l){out.push(l)});
        }else{
          String(n.textContent).split('\n').forEach(function(t){var f=freeText(t);if(f)out.push(f)});
        }
      });
      return out;
    });
  }
  function fromPdf(buf){
    return loadScript('lib/pdf.worker.min.js').then(function(){return loadScript('lib/pdf.min.js')}).then(function(){
      pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
      return pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;
    }).then(function(pdf){
      var all=[],chain=Promise.resolve();
      for(var p=1;p<=pdf.numPages;p++)(function(p){
        chain=chain.then(function(){return pdf.getPage(p)}).then(function(pg){return pg.getTextContent()}).then(function(tc){
          var its=tc.items.filter(function(i){return i.str&&i.str.trim()}).map(function(i){return{s:i.str,x:i.transform[4],y:i.transform[5],w:i.width||0}});
          its.sort(function(a,b){return b.y-a.y||a.x-b.x});
          var lines=[],cur=null;
          its.forEach(function(i){if(cur&&Math.abs(cur.y-i.y)<=3)cur.items.push(i);else{cur={y:i.y,items:[i]};lines.push(cur)}});
          lines.forEach(function(l){
            var rtl=/[؀-ۿ]/.test(l.items.map(function(i){return i.s}).join(''));
            l.items.sort(function(a,b){return rtl?b.x-a.x:a.x-b.x});
            var cells=[],last=null;
            l.items.forEach(function(i){
              var gap=last===null?0:(rtl?(last.x-(i.x+i.w)):(i.x-(last.x+last.w)));
              if(last&&gap<6){cells[cells.length-1]+=(gap>1?' ':'')+i.s}else cells.push(i.s);
              last=i;
            });
            all.push(cells);
          });
        });
      })(p);
      return chain.then(function(){return parse(all)});
    });
  }
  function extract(file){
    var n=(file.name||'').toLowerCase();
    return readBuf(file).then(function(buf){
      if(/\.pdf$/.test(n))return fromPdf(buf);
      if(/\.docx$/.test(n))return fromWord(buf);
      if(/\.(xlsx|xls|csv)$/.test(n))return fromExcel(buf);
      if(/\.doc$/.test(n))throw new Error('ملف doc القديم مش مدعوم، احفظه docx');
      throw new Error('نوع الملف مش مدعوم');
    });
  }
  /* pasted text (from Word/Excel/PDF/WhatsApp or our own "بيان | عدد | سعر" lines) -> {lines, ignored} */
  function fromText(text){
    var out=[],ignored=0,rows=[];
    function flush(){if(!rows.length)return;var l=parse(rows);out=out.concat(l);ignored+=Math.max(0,rows.length-l.length);rows=[]}
    String(text==null?'':text).split(/\r?\n/).forEach(function(raw){
      var t=raw.trim();if(!t)return;
      var cells=t.split(/\t|\s*\|\s*/).map(function(c){return c.trim()});
      if(cells.length>=4||(/\t/.test(t)&&cells.length>=2)){rows.push(cells);return}
      flush();
      if(cells.length>=2&&/\|/.test(t)){out.push(cells.concat(['','']).slice(0,3).join(' | '));return}
      var f=freeText(t);if(f)out.push(f);else ignored++;
    });
    flush();
    return{lines:out,ignored:ignored};
  }
  return{parse:parse,freeText:freeText,extract:extract,fromText:fromText};
})();
if(typeof module!=='undefined')module.exports=QX;
