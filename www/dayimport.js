/* Import a daybook (يومية) from Excel into a branch of the daybook (QDAY).
   Sheet = day blocks, headers repeat: اسم العميل | رقم الفاتورة | مبلغ الإيراد | الإيرادات | مكان التسجيل | طريقة الدفع | مبلغ المصروفات | المصروفات | تاريخ | ملاحظات
   The summary rows under each block (رصيد سابق / إجمالي / صافي / رصيد مرحل) are not copied: the app recomputes them.
   Only the "رصيد سابق" of the first day is read, as the branch's opening balance (when nothing earlier exists). */
window.DAYIMP=(function(){
  var $=function(i){return document.getElementById(i)};
  function latin(s){return String(s).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/٫/g,'.').replace(/[,٬،\s]/g,'')}
  function txt(v){if(v==null||v instanceof Date)return'';return String(v).normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u0640]/g,'').replace(/\s+/g,' ').trim()}
  function cents(v){var t=typeof v==='number'?String(v):latin(txt(v));if(t===''||!/^-?\d+(\.\d+)?$/.test(t))return null;var c=QDAY._toCents(t);return Number.isNaN(c)?null:c}
  function arn(s){return txt(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064b-\u0652]/g,'')}
  var COLS=[['cl',/اسم\s*العميل/],['inv',/رقم\s*الفات/],['ra',/^مبلغ\s*الاير/],['ea',/^مبلغ\s*المصروف/],['pl',/مكان/],['py',/طريق/],['rd',/^الايرادات?$/],['ed',/^المصروفات?$/],['dt',/^(ال)?تاريخ/],['nt',/ملاحظات/]];
  var LABEL=/رصيد\s*سابق|اجمالي|احمالي|صافي|رصيد\s*مرحل/;
  function headerMap(row){var m={},hit=0;row.forEach(function(v,i){var t=arn(v);if(!t)return;COLS.forEach(function(c){if(m[c[0]]==null&&c[1].test(t)){m[c[0]]=i;hit++}})});return(m.ra!=null&&m.ea!=null&&hit>=4)?m:null}
  function p2(n){return(n<10?'0':'')+n}
  function dateOf(v){
    if(v instanceof Date&&!isNaN(v))return v.getFullYear()+'-'+p2(v.getMonth()+1)+'-'+p2(v.getDate());
    if(typeof v==='number'&&v>20000&&v<80000){var o=XLSX.SSF.parse_date_code(v);return o?o.y+'-'+p2(o.m)+'-'+p2(o.d):null}
    var t=latin(txt(v)),m;
    if(m=t.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/))return m[1]+'-'+p2(+m[2])+'-'+p2(+m[3]);
    if(m=t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/))return m[3]+'-'+p2(+m[2])+'-'+p2(+m[1]);
    return null;
  }
  /* rows (array of arrays) -> {date:{open,rows}}; a sheet row with both a revenue and an expense becomes two rows, as the app keeps them */
  function parseRows(rows,out){
    var map=null,cur=null,blocks=[];
    rows.forEach(function(r){
      var hm=headerMap(r);if(hm){map=hm;cur={date:null,open:null,rows:[]};blocks.push(cur);return}
      if(!map||!cur)return;
      function g(k){return map[k]==null?'':r[map[k]]}
      if(!cur.date){var dd=dateOf(g('dt'));if(dd)cur.date=dd}
      var rd=txt(g('rd')),ra=cents(g('ra')),ea=cents(g('ea')),ed=txt(g('ed')),label=LABEL.test(arn(rd));
      if(label){if(/رصيد\s*سابق/.test(arn(rd))&&ra!=null)cur.open=ra;rd='';ra=null}   /* summary line: not a revenue; its expense part (if any) stays */
      var cl=txt(g('cl')),inv=txt(g('inv')),pl=txt(g('pl')),py=txt(g('py')),nt=txt(g('nt'));
      if(ra!=null||rd||cl||inv){cur.rows.push({cl:cl,inv:inv,ra:ra||0,rd:rd,pl:pl,py:py,ea:0,ed:'',nt:nt});nt=''}
      else if(pl||py){}   /* place/payment alone on a label row: ignore */
      if(ea!=null||ed)cur.rows.push({cl:'',inv:'',ra:0,rd:'',pl:'',py:'',ea:ea||0,ed:ed,nt:(ra!=null||rd||cl||inv)?'':nt});
    });
    blocks.forEach(function(b){
      if(!b.date||!b.rows.length)return;var o=out[b.date]||(out[b.date]={open:null,rows:[]});
      if(b.open!=null&&o.open==null)o.open=b.open;b.rows.forEach(function(x){o.rows.push(x)});
    });
    return out;
  }
  function readFile(file){
    return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(new Error('تعذر قراءة الملف'))};r.readAsArrayBuffer(file)}).then(function(buf){
      return new Promise(function(ok,no){if(window.XLSX)return ok();var s=document.createElement('script');s.src='lib/xlsx.full.min.js';s.onload=ok;s.onerror=function(){no(new Error('تعذر تحميل قارئ الإكسل'))};document.head.appendChild(s)}).then(function(){
        var wb=XLSX.read(buf,{type:'array'}),out={},used=[];
        /* every sheet separately; a workbook often keeps an older copy of the same days on another sheet: take the sheet with the most days first, and a date already taken is never added again from another sheet (no doubled rows) */
        var per=wb.SheetNames.map(function(n){var o={};parseRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),o);return{n:n,o:o,k:Object.keys(o).length}}).filter(function(x){return x.k}).sort(function(a,b){return b.k-a.k});
        per.forEach(function(x){var add=0;Object.keys(x.o).forEach(function(d){if(!out[d]){out[d]=x.o[d];add++}});if(add)used.push(x.n.trim()+' ('+add+' يوم)')});
        Object.defineProperty(out,'_sheets',{value:used});
        return out;
      });
    });
  }
  function msg(t,bad){var m=$('dimpmsg');if(!m)return;m.style.color=bad?'var(--dng)':'var(--ok)';m.textContent=t||''}
  function fmtOpen(c){return QDAY._fmt(c)}
  function run(file){
    var br=$('dimpbr').value;msg('جاري قراءة اليومية...');
    return readFile(file).then(function(days){
      if(!Object.keys(days).length){msg('معرفتش ألاقي يومية في الملف. لازم يبقى فيه أعمدة: مبلغ الإيراد، مبلغ المصروفات، تاريخ.',true);return}
      var r=QDAY.importDays(br,days);if(!r){msg('الفرع مش موجود',true);return}
      msg('اتضاف '+r.days+' يوم ('+r.rows+' حركة) على '+br+(days._sheets&&days._sheets.length?' — من شيت '+days._sheets.join(' + '):'')+(r.replaced?' — '+r.replaced+' يوم كان موجود واتبدل':'')+(r.open!=null?' — رصيد أول المدة '+fmtOpen(r.open):'')+'. شوفها في تاب يومية.');
    }).catch(function(e){msg('فشل الاستيراد: '+e.message,true)});
  }
  function fillBranches(){var s=$('dimpbr');if(!s)return;var v=s.value;s.innerHTML=QBR.list().map(function(b){return'<option>'+b.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>'}).join('');if(v)s.value=v}
  function init(){
    fillBranches();var f=$('dimpfile');if(!f)return;
    f.onchange=function(){var x=f.files&&f.files[0];if(x)run(x).then(function(){f.value=''})};
    var b=document.querySelector('[data-pg=dimp]');if(b)b.addEventListener('click',fillBranches);
  }
  init();
  return{parseRows:parseRows,run:run,readFile:readFile};
})();
