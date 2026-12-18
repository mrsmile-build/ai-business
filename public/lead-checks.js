(function(){
 var store={};
 var of=window.fetch;
 window.fetch=function(){
   var args=arguments; var p=of.apply(this,args);
   try{
     var u=typeof args[0]==='string'?args[0]:(args[0]&&args[0].url)||'';
     if(u.indexOf('/api/lead-finder')>-1){
       p.then(function(r){return r.clone().json();}).then(function(d){
         if(d&&d.leads){ d.leads.forEach(function(l){ if(l&&l.name) store[l.name]=l; }); panel(); }
       }).catch(function(){});
     }
   }catch(e){}
   return p;
 };
 function panel(){
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.getElementById('lf_checks_panel');
   if(!el){ el=document.createElement('div'); el.id='lf_checks_panel'; el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px'; host.insertBefore(el,host.firstChild); }
   var names=Object.keys(store);
   if(!names.length){ el.innerHTML='<p style="margin:0;font-size:12px;color:#64748b">Personalised openers + free 5-point checks appear here after a search.</p>'; return; }
   el.innerHTML='<p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Openers + free checks (saved per lead)</p>'+names.map(function(n){
     var l=store[n];
     var chips=(l.findings||[]).map(function(f){return '<span style="display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0">'+f+'</span>';}).join('');
     return '<div style="border-bottom:1px solid #1e293b;padding:8px 0"><strong style="font-size:13px;color:#e2e8f0">'+n+'</strong><div style="margin:4px 0">'+chips+'</div>'
       +'<button data-copy="opener" data-n="'+encodeURIComponent(n)+'" style="padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0">Copy opener</button>'
       +'<button data-copy="check" data-n="'+encodeURIComponent(n)+'" style="padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0">Copy free check</button>'
       +(l.wa_link?'<a href="'+l.wa_link+'" target="_blank" rel="noopener" style="padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none">WhatsApp draft</a>':'')
       +'</div>';
   }).join('');
   el.querySelectorAll('button[data-copy]').forEach(function(b){
     b.onclick=function(){
       var l=store[decodeURIComponent(b.getAttribute('data-n'))]; if(!l)return;
       var txt = b.getAttribute('data-copy')==='opener' ? (l.opener||l.message||'') : ('Free 5-point check for '+l.name+':\n'+(l.findings||[]).map(function(f,i){return (i+1)+'. '+f;}).join('\n')+'\nNext step: fix the top two this week; I can do it for you or show you how.');
       if(navigator.clipboard) navigator.clipboard.writeText(txt);
     };
   });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',panel);else panel();
})();
