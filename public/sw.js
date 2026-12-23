var CACHE='ab-shell-v2';
self.addEventListener('install',function(e){ self.skipWaiting(); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(u.pathname.indexOf('/api/')===0) return;
  var isDoc=e.request.mode==='navigate';
  var isAsset=isDoc||/\.(js|css|html)$/.test(u.pathname);
  if(isAsset){
    e.respondWith(fetch(e.request).then(function(res){
      var c=res.clone(); caches.open(CACHE).then(function(cc){cc.put(e.request,c);}); return res;
    }).catch(function(){ return caches.match(e.request).then(function(r){return r||caches.match('/dashboard/');}); }));
  } else {
    e.respondWith(caches.match(e.request).then(function(r){
      return r||fetch(e.request).then(function(res){var c=res.clone();caches.open(CACHE).then(function(cc){cc.put(e.request,c);});return res;});
    }));
  }
});
