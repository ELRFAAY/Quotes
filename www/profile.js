/* profile screen: a home page and one page per group of settings */
window.PROFILE=(function(){
  var $=function(i){return document.getElementById(i)};
  function open(k){
    $('phome').hidden=!!k;
    [].forEach.call(document.querySelectorAll('.psub'),function(e){e.hidden=e.id!==(k==='files'?'fcard':'sub-'+k)});
    window.scrollTo(0,0);
  }
  [].forEach.call(document.querySelectorAll('[data-pg]'),function(b){b.onclick=function(){open(b.getAttribute('data-pg'))}});
  [].forEach.call(document.querySelectorAll('.pback'),function(b){b.onclick=function(){open('')}});
  return{open:open,back:function(){if(!$('phome').hidden)return false;open('');return true}};
})();
