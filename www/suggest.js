/* Suggestions while typing an item in a quote: names from the catalogue (all platforms) + the inventory items that have models/details
   (Android; names and details only, never quantities). Tap one to fill the description. */
var QSUG=(function(){
  var cache=null,at=0,box=null,cur=null,skip=false;
  function norm(s){
    s=String(s==null?'':s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632});
    return s.replace(/(^|\s)(ار|r)\s*(\d{2,3})/g,'$1r$3').replace(/\s+/g,' ').trim();
  }
  function pool(){
    var base=[];(window.QCAT||[]).forEach(function(g){g.i.forEach(function(it){base.push({t:it,s:g.n})})});
    if(window.IOS||!window.INV||!INV.names)return Promise.resolve(base);
    if(cache&&Date.now()-at<30000)return Promise.resolve(cache);
    return INV.names().catch(function(){return[]}).then(function(a){
      var seen={},out=[];
      function add(t,s){var k=norm(t);if(!k||seen[k])return;seen[k]=1;out.push({t:t,s:s||''})}
      a.forEach(function(r){(r.models||[]).forEach(function(m){add(r.name+(m.name?' '+m.name:''),m.details||r.tag)})});
      base.forEach(function(b){add(b.t,b.s)});
      a.forEach(function(r){add(r.name,r.tag)});
      cache=out;at=Date.now();return out;
    });
  }
  function hide(){if(box){box.remove();box=null}cur=null}
  function show(inp){
    var q=norm(inp.value);
    if(q.length<2){hide();return}
    var toks=q.split(' ');
    pool().then(function(list){
      if(norm(inp.value)!==q)return;
      var hit=list.filter(function(r){var n=norm(r.t);return toks.every(function(t){return n.indexOf(t)>=0})});
      hit.sort(function(a,b){return(norm(a.t).indexOf(q)===0?0:1)-(norm(b.t).indexOf(q)===0?0:1)});
      hit=hit.slice(0,6);
      hide();if(!hit.length)return;
      var host=inp.closest('.item');if(!host)return;
      box=document.createElement('div');box.className='sug';cur=inp;
      hit.forEach(function(r){
        var b=document.createElement('button');b.type='button';b.innerHTML='<b></b><small></small>';
        b.firstChild.textContent=r.t;b.lastChild.textContent=r.s||'';b.lastChild.hidden=!r.s;
        b.onmousedown=function(e){e.preventDefault()};
        b.onclick=function(){inp.value=r.t;skip=true;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));skip=false;hide();var n=host.querySelector('.q');if(n)n.focus()};
        box.appendChild(b);
      });
      host.appendChild(box);
    });
  }
  document.addEventListener('input',function(e){var t=e.target;if(!skip&&t&&t.classList&&t.classList.contains('d')&&t.closest&&t.closest('#items'))show(t)});
  document.addEventListener('focusout',function(e){if(cur&&e.target===cur)setTimeout(hide,150)});
  return{_norm:norm,_pool:pool};
})();
