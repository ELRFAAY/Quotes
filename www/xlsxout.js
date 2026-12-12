/* Excel (.xlsx) output for "عالم التبريد": fills the original sheet (tplx.js) and moves everything below the items. */
function qxlsxMake(client,date,data){
  function dec(n){return new TextDecoder().decode(bytes(TPLX[n]))}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function str(ref,s,v){return v===''||v==null?'<c r="'+ref+'" s="'+s+'"/>':'<c r="'+ref+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'}
  function numc(ref,s,v){return v===''||v==null?'<c r="'+ref+'" s="'+s+'"/>':'<c r="'+ref+'" s="'+s+'"><v>'+v+'</v></c>'}
  var n=data.items.length,delta=n-2,sheet=dec('xl/worksheets/sheet1.xml');
  var a=sheet.indexOf('<row r="9"'),b=sheet.indexOf('<row r="11"');
  var head=sheet.slice(0,a),tail=sheet.slice(b);
  /* header: client + date as text, no units list column */
  head=head.replace(/<c r="C6" s="23" t="s"><v>\d+<\/v><\/c>/,str('C6',23,client));
  head=head.replace(/<c r="C4" s="22"><f[^>]*>TODAY\(\)<\/f><v>\d+<\/v><\/c>/,str('C4',22,date));
  head=head.replace(/<c r="H8"[^>]*>.*?<\/c>/,'');
  head=head.replace(/<row r="7"[^>]*>.*?<\/row>/,function(r){return r.replace(/<c r="H7"[^>]*\/>/,'')});
  head=head.replace(/<sheetView [^>]*>/,'<sheetView rightToLeft="1" tabSelected="1" workbookViewId="0">').replace(/<dimension ref="[^"]*"\/>/,'<dimension ref="A1:G'+(21+delta)+'"/>');
  var rows='';
  data.items.forEach(function(it,i){
    var r=9+i,q=it.q===''||isNaN(Number(it.q))?'':Number(it.q);
    rows+='<row r="'+r+'" spans="1:8" ht="15">'+numc('A'+r,8,i+1)+str('B'+r,17,it.d)+numc('C'+r,3,q)+str('D'+r,4,it.unit||'')
      +numc('E'+r,19,it.u===null?'':it.u/100)+numc('F'+r,3,it.t===null?'':it.t/100)+'<c r="G'+r+'" s="3"/></row>';
  });
  /* shift the rows from the totals down */
  tail=tail.replace(/<row r="(\d+)"/g,function(_,r){return'<row r="'+(+r+delta)+'"'}).replace(/<c r="([A-Z]+)(\d+)"/g,function(_,c,r){return'<c r="'+c+(+r+delta)+'"'});
  var tr=11+delta,tot=data.total===null?0:data.total/100;
  tail=tail.replace(/<f>SUM\(F9:F10\)<\/f><v>0<\/v>/,'<f>SUM(F9:F'+(8+n)+')</f><v>'+tot+'</v>').replace(/<f>E11-E12<\/f><v>0<\/v>/,'<f>E'+tr+'-E'+(tr+1)+'</f><v>'+tot+'</v>');
  tail=tail.replace(/<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"\/>/g,function(m,c1,r1,c2,r2){return+r1>=11?'<mergeCell ref="'+c1+(+r1+delta)+':'+c2+(+r2+delta)+'"/>':m});
  var units=(data.units||[]).filter(Boolean).join(',');
  var dv='<dataValidations count="'+(units?2:1)+'"><dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" sqref="E2"><formula1>"نقدي,اجلة"</formula1></dataValidation>'
    +(units?'<dataValidation type="list" allowBlank="1" showInputMessage="1" sqref="D9:D'+(8+n)+'"><formula1>"'+esc(units)+'"</formula1></dataValidation>':'')+'</dataValidations>';
  tail=tail.replace(/<dataValidations.*?<\/dataValidations>/,dv).replace(/ r:id="rId1"\/>/,'/>');
  var xml=head+rows+tail;
  var drawing=dec('xl/drawings/drawing1.xml').replace(/<xdr:row>(\d+)<\/xdr:row>/g,function(m,r){return+r>=16?'<xdr:row>'+(+r+delta)+'</xdr:row>':m});
  var files=Object.keys(TPLX).map(function(k){
    var v=k==='xl/worksheets/sheet1.xml'?new TextEncoder().encode(xml):k==='xl/drawings/drawing1.xml'?new TextEncoder().encode(drawing):bytes(TPLX[k]);
    return[k,v];
  });
  return zip(files);
}
