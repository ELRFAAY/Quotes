/* works offline: newest copy from the network when there is one, the saved copy when there is not */
var C='questra-v1',F=["./", "app.js", "attendance.js", "catalog.js", "daybook.js", "dayimport.js", "docxout.js", "extract.js", "files.js", "frac.js", "info.js", "img.js", "index.html", "inventory.js", "lib/mammoth.browser.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js", "lib/xlsx.full.min.js", "logo.js", "manifest.webmanifest", "menu.js", "ocrimport.js", "pay.js", "profile.js", "pdfout.js", "print.js", "pwa/icon-180.png", "pwa/icon-192.png", "pwa/icon-512.png", "pwa/pwa.js", "search.js", "smartimport.js", "suggest.js", "tpl.js", "tplx.js", "ui.js", "xlsxout.js"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('questra-')===0&&n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){if(res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}return res})
    .catch(function(){return caches.match(r,{ignoreSearch:true})}));
});
