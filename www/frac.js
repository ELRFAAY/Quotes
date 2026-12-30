/* Ready-made fraction symbols: typing 5/8 or 1 3/4 in any text box becomes ⅝ or 1¾ when the box loses focus.
   Only fractions that have a Unicode symbol are changed; dates (5/8/2026) and numeric boxes are left alone. */
window.QFRAC=(function(){
  var M={'1/2':'½','1/4':'¼','3/4':'¾','1/3':'⅓','2/3':'⅔','1/5':'⅕','2/5':'⅖','3/5':'⅗','4/5':'⅘','1/6':'⅙','5/6':'⅚','1/8':'⅛','3/8':'⅜','5/8':'⅝','7/8':'⅞'};
  var RE=/(^|[^\d\/.])(?:(\d{1,3})[ \-]?)?([1-7])\/([2-8])(?![\d\/])/g;
  var SYM='[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]',MIX=new RegExp('(\\d{1,3})('+SYM+')','g'),LRM='\u200E';
  /* inside Arabic (right-to-left) text a mixed number like 2⅛ is drawn backwards (⅛2), because the fraction sign has no direction.
     Keeping the whole number on the left and the fraction on the right needs invisible left-to-right marks around it. */
  function fix(s){
    s=String(s==null?'':s);
    if(s.indexOf('/')>=0)s=s.replace(RE,function(all,pre,whole,n,d){var g=M[n+'/'+d];return g?pre+(whole||'')+g:all});
    if(!new RegExp(SYM).test(s))return s;
    return s.replace(/\u200E/g,'').replace(MIX,LRM+'$1$2'+LRM);
  }
  /* every ordinary text box / text area; numeric (inputmode) and password boxes are skipped */
  document.addEventListener('change',function(e){
    var t=e.target;if(!t||t.dataset&&t.dataset.nofrac!==undefined)return;
    var ok=t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&(!t.type||t.type==='text'||t.type==='search')&&!t.getAttribute('inputmode'));
    if(!ok)return;var v=fix(t.value);if(v!==t.value){t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}
  },true);
  return{fix:fix,map:M};
})();
