/* iPhone/iPad "add to home screen" version. Does nothing inside the Android app or the native iOS shell. */
(function(){
  if(window.Android||window.IOS||!/^https?:$/.test(location.protocol))return;
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios){
    window.IOS=true;   /* same rules as the native iOS shell: no inventory, no photo reading */
    var c=document.createElement('style');
    c.textContent='#bar{padding-top:calc(8px + env(safe-area-inset-top))}body{padding-bottom:calc(76px + env(safe-area-inset-bottom))}';
    document.addEventListener('DOMContentLoaded',function(){document.head.appendChild(c)});
  }
  if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
  /* ask the browser not to evict the saved data */
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
})();
