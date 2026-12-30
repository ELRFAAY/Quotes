/* "معلومات" page in حسابي: reference tables kept on the phone. Add a topic = add an object to INFO (rows are plain text). */
window.QINFO=(function(){
  var $=function(i){return document.getElementById(i)};
  var INFO=[
    {id:'armaflex',title:'مقاسات عزل الأرمو فلكس',note:'السُمك 9 مم (⅜ بوصة) لكل المقاسات',
     cols:['قطر الماسورة بالبوصة','قطر الماسورة بالمم','السُمك'],
     rows:[['¼','6','9 مم (⅜)'],['⅜','10','9 مم (⅜)'],['½','12','9 مم (⅜)'],['⅝','15','9 مم (⅜)'],['¾','18','9 مم (⅜)'],['⅞','22','9 مم (⅜)'],
           ['1⅛','28','9 مم (⅜)'],['1⅜','34','9 مم (⅜)'],['1⅝','42','9 مم (⅜)'],['2⅛','54','9 مم (⅜)'],['2⅝','67','9 مم (⅜)']]}
  ];
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var h='';
    INFO.forEach(function(t,i){
      h+='<details class="card infot"'+(i===0?' open':'')+'><summary><b>'+esc(t.title)+'</b><small>'+t.rows.length+' صف</small></summary>';
      if(t.note)h+='<div class="infon">'+esc(t.note)+'</div>';
      h+='<div class="infow"><table class="infotb"><thead><tr>'+t.cols.map(function(c){return'<th>'+esc(c)+'</th>'}).join('')+'</tr></thead><tbody>';
      t.rows.forEach(function(r){h+='<tr>'+r.map(function(c,k){return'<td'+(k<2?' class="num"':'')+'>'+esc(c)+'</td>'}).join('')+'</tr>'});
      h+='</tbody></table></div></details>';
    });
    $('infolist').innerHTML=h;
  }
  render();
  return{topics:INFO,render:render};
})();
