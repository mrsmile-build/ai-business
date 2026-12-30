(function(){
 var el=null;
 function show(msg){ if(!el){el=document.createElement('div');el.style.cssText='position:fixed;top:0;left:0;right:0;z-index:10001;background:#1d4ed8;color:#fff;font-size:12px;padding:8px 12px;text-align:center';document.body.appendChild(el);} el.textContent=msg; }
 function hide(){ if(el)el.remove(); el=null; }
 function ping(n){
  var t0=Date.now(); var slow=setTimeout(function(){show('Waking up the server (free instance sleeps when idle)… this can take ~30s. Your data is safe.');},4000);
  fetch('/api/status',{cache:'no-store'}).then(function(r){clearTimeout(slow);hide();}).catch(function(){clearTimeout(slow);if(n<6){show('Server waking up… retrying ('+(n+1)+')');setTimeout(function(){ping(n+1);},5000);}else{show('Server still waking. Reload in a minute - nothing is lost.');}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){ping(0);});else ping(0);
})();
