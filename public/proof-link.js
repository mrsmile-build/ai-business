(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function go(){
  var t=tok(); if(!t)return;
  fetch('/api/recovered-summary',{headers:{'Authorization':'Bearer '+t}}).then(function(r){return r.json();}).then(function(d){
   if(!d||!d.success)return;
   var el=document.createElement('div');
   el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px';
   el.innerHTML='<a href="/proof.html" style="color:#22c55e;text-decoration:none;font-weight:700">Recovered this month: ₦'+Number(d.month_total||0).toLocaleString()+'</a> <span style="color:#94a3b8;font-size:12px">· '+(d.month_count||0)+' won back · <a href="/proof.html" style="color:#60a5fa">your proof</a></span>';
   var host=document.querySelector('main')||document.body;
   host.insertBefore(el,host.firstChild);
  }).catch(function(){});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
