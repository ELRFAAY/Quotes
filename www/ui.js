/* Small UI helpers: line icons, "now" buttons, system dark flag, hide-amounts eye. Loaded before menu.js. */
var QUI=(function(){
  var $=function(i){return document.getElementById(i)};
  var IC={
    hist:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-1z"/><circle cx="16.5" cy="14" r="1.2"/>',
    book:'<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4M9 8h6M9 12h6"/>',
    save:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    x:'<path d="M6 6l12 12M18 6L6 18"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.3 6.8C3.7 8.6 2 12 2 12s3.5 7 10 7a9.700 9.700 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.200 4.200"/>'
  };
  function icon(n){return'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+(IC[n]||'')+'</svg>'}
  function icons(root){[].forEach.call((root||document).querySelectorAll('[data-ic]'),function(b){if(b.querySelector('svg.ic'))return;b.insertAdjacentHTML('afterbegin',icon(b.getAttribute('data-ic')))})}

  /* the phone's dark mode: Android WebView does not pass it to CSS, the shell tells us */
  function sysDark(){
    try{if(window.Android&&Android.night)return!!Android.night()}catch(e){}
    return!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  }

  /* hide amounts (eye); saved in localStorage 'blur' and in the backup */
  function blurOn(){var v='';try{v=localStorage.getItem('blur')||''}catch(e){}return v==='1'}
  function applyBlur(){
    if(blurOn())document.documentElement.setAttribute('data-blur','1');else document.documentElement.removeAttribute('data-blur');
    [].forEach.call(document.querySelectorAll('button.eye'),function(b){b.innerHTML=icon(blurOn()?'eyeoff':'eye');b.setAttribute('aria-label',blurOn()?'إظهار المبالغ':'إخفاء المبالغ')});
  }
  function toggleBlur(){try{if(blurOn())localStorage.removeItem('blur');else localStorage.setItem('blur','1')}catch(e){}applyBlur()}
  function eyeBtn(){return'<button type="button" class="eye" data-eye="1"></button>'}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-eye]');if(b)toggleBlur()});

  /* clock buttons: put the current time in the time box next to them */
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.clk:not(.rec)');if(!b)return;e.preventDefault();
    var i=$(b.getAttribute('data-for')),d=new Date(),p=function(n){return(n<10?'0':'')+n};
    if(i){i.value=p(d.getHours())+':'+p(d.getMinutes());i.dispatchEvent(new Event('change',{bubbles:true}))}
  });

  icons();applyBlur();
  return{icon:icon,icons:icons,sysDark:sysDark,applyBlur:applyBlur,eyeBtn:eyeBtn,blurOn:blurOn};
})();
