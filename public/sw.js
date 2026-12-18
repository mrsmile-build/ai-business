var CACHE='ab-shell-v1';
var SHELL=['/dashboard/','/dashboard/app.js','/','/auth-resilience.js'];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL).catch(function(){});}).then(function(){return self.skipWaiting();})); });
self.addEventListener('activate',function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(u.pathname.indexOf('/api/')===0) return;
  e.respondWith(caches.match(e.request).then(function(r){
    return r || fetch(e.request).then(function(res){ var c=res.clone(); caches.open(CACHE).then(function(cc){cc.put(e.request,c);}); return res; })
      .catch(function(){ return caches.match('/dashboard/').then(function(x){return x||caches.match('/');}); });
  }));
});
