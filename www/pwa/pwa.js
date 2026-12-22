/* iPhone/iPad "add to home screen" version. Does nothing inside the Android app or the native iOS shell. */
(function(){
  if(window.Android||window.IOS||!/^https?:$/.test(location.protocol))return;
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios){
    window.IOS=true;   /* same rules as the native iOS shell: no inventory, no photo reading */
    /* step 3: every made file opens a small sheet; the tap on it is what iOS needs to allow sharing */
    var sheet=function(name,blob,hint){
      var f=new File([blob],name,{type:blob.type}),url=URL.createObjectURL(f),o=document.createElement('div');o.id='pfile';
      o.style.cssText='position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.5);display:flex;align-items:flex-end';
      o.innerHTML='<div class="card" style="width:100%;margin:0;padding-bottom:calc(14px + env(safe-area-inset-bottom))"><b></b><p></p><button class="main" id="pfs">مشاركة / حفظ / طباعة</button><a id="pfo" target="_blank" style="display:block;text-align:center;padding:12px">فتح الملف</a><button id="pfx">إغلاق</button></div>';
      o.querySelector('b').textContent=name;o.querySelector('p').textContent=hint||'للحفظ اختار "حفظ في الملفات".';
      document.body.appendChild(o);o.querySelector('#pfo').href=url;
      o.querySelector('#pfs').onclick=function(){
        if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(function(){});
        else o.querySelector('p').textContent='المشاركة مش متاحة للملف ده، افتحه من "فتح الملف".';
      };
      o.querySelector('#pfx').onclick=function(){o.remove();setTimeout(function(){URL.revokeObjectURL(url)},60000)};
    };
    var click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){
      var a=this;if(!a.download||a.href.indexOf('blob:')!==0)return click.call(a);
      fetch(a.href).then(function(r){return r.blob()}).then(function(b){sheet(a.download,b)});
    };
    addEventListener('DOMContentLoaded',function(){
      var pdf=function(b){return new Blob([b],{type:'application/pdf'})};
      window.QPRINT=function(n,b){sheet(n,pdf(b),'للطباعة: اضغط الزرار وبعدين اختار "طباعة".')};
      window.QSHARE=function(n,b){sheet(n,pdf(b))};
    });
    /* step 4: Face ID / Touch ID through WebAuthn; the first use registers this phone */
    if(window.PublicKeyCredential)window.QAUTH=function(){
      var rnd=function(){return crypto.getRandomValues(new Uint8Array(32))},id=localStorage.getItem('wauth');
      var p=id?navigator.credentials.get({publicKey:{challenge:rnd(),userVerification:'required',timeout:60000,
            allowCredentials:[{type:'public-key',id:Uint8Array.from(atob(id),function(c){return c.charCodeAt(0)})}]}})
        :navigator.credentials.create({publicKey:{challenge:rnd(),rp:{name:'عالم التبريد'},user:{id:rnd(),name:'questra',displayName:'عالم التبريد'},
            pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,
            authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'}}})
          .then(function(c){localStorage.setItem('wauth',btoa(String.fromCharCode.apply(null,new Uint8Array(c.rawId))));return c});
      return p.then(function(){return{ok:true}},function(){throw new Error('البصمة / Face ID متأكدتش')});
    };
    var c=document.createElement('style');
    c.textContent='#bar{padding-top:calc(8px + env(safe-area-inset-top))}body{padding-bottom:calc(76px + env(safe-area-inset-bottom))}';
    document.addEventListener('DOMContentLoaded',function(){document.head.appendChild(c)});
  }
  if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
  /* ask the browser not to evict the saved data */
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
})();
