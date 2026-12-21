(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function H(){return {'Authorization':'Bearer '+tok(),'Content-Type':'application/json'};}
 function card(){
   if(document.getElementById('fw_card'))return;
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.createElement('div'); el.id='fw_card'; el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #334155;border-radius:12px;padding:14px';
   el.innerHTML='<p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#e2e8f0">Your 60-second kit (no setup)</p>'
    +'<input id="fw_b" placeholder="Business name" style="width:100%;padding:8px;margin:4px 0;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;box-sizing:border-box">'
    +'<input id="fw_c" placeholder="City/area" style="width:100%;padding:8px;margin:4px 0;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;box-sizing:border-box">'
    +'<input id="fw_w" placeholder="Website or Instagram link (optional)" style="width:100%;padding:8px;margin:4px 0;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;box-sizing:border-box">'
    +'<button id="fw_go" style="padding:9px 14px;background:#3b82f6;color:#fff;border:0;border-radius:8px;cursor:pointer">Get my kit</button>'
    +'<div id="fw_out" style="margin-top:10px"></div>';
   host.insertBefore(el,host.firstChild);
   document.getElementById('fw_go').onclick=function(){
     fetch('/api/first-win',{method:'POST',headers:H(),body:JSON.stringify({business:document.getElementById('fw_b').value,city:document.getElementById('fw_c').value,website:document.getElementById('fw_w').value})}).then(function(r){return r.json();}).then(function(d){
       var o=document.getElementById('fw_out');
       if(!d.success){o.innerHTML='<p style="color:#f87171;font-size:12px">'+(d.error||'failed')+'</p>';return;}
       localStorage.setItem('ab_firstwin_done','1');
       o.innerHTML='<p style="font-size:12px;color:#22c55e;margin:4px 0">Your page is live: <a href="'+d.page+'" target="_blank" style="color:#60a5fa">'+d.page+'</a></p>'
        +'<p style="font-size:12px;color:#94a3b8;margin:4px 0">Check: '+d.check.join(' ')+'</p>'
        +['opener','thankyou','returnvisit'].map(function(k){return '<button data-t="'+k+'" style="padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0">Copy '+k+'</button>';}).join('')
        +'<a href="'+d.share+'" target="_blank" style="padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none">Share page on WhatsApp</a>'
        +'<p style="font-size:12px;color:#e2e8f0;margin:10px 0 4px">Want it done for you? (you approve everything)</p>'
        +['research','fix','grow'].map(function(pk){return '<button data-p="'+pk+'" style="padding:5px 10px;background:#1e293b;border:1px solid #334155;color:#cbd5e1;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0">'+pk+'</button>';}).join('');
       o.querySelectorAll('button[data-t]').forEach(function(b){ b.onclick=function(){ if(navigator.clipboard)navigator.clipboard.writeText(d.templates[b.getAttribute('data-t')]); }; });
       o.querySelectorAll('button[data-p]').forEach(function(b){ b.onclick=function(){ fetch('/api/outcome-request',{method:'POST',headers:H(),body:JSON.stringify({package:b.getAttribute('data-p'),business:document.getElementById('fw_b').value,contact:document.getElementById('fw_c').value})}).then(function(r){return r.json();}).then(function(x){ b.textContent=x.success?'Requested - we reply with scope + link':'failed'; }); }; });
     });
   };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
