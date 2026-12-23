(function(){
 var P='ab_pending';
 function get(){ try{return JSON.parse(localStorage.getItem(P)||'null');}catch(e){return null;} }
 function set(v){ try{localStorage.setItem(P,JSON.stringify(v));}catch(e){} }
 function clear(){ try{localStorage.removeItem(P);}catch(e){} }
 var of=window.fetch;
 window.fetch=function(){
   var args=arguments; var u=typeof args[0]==='string'?args[0]:(args[0]&&args[0].url)||''; var p=of.apply(this,args);
   try{
     if(u.indexOf('/auth/v1/signup')>-1){
       var body={}; try{body=JSON.parse(args[1]&&args[1].body||'{}');}catch(e){}
       p.then(function(r){return r.clone().json();}).then(function(d){ if(d&&d.user&&d.user.id) set({email:body.email||d.user.email||'', uid:d.user.id, ts:Date.now()}); }).catch(function(){});
     }
     if(u.indexOf('grant_type=password')>-1){
       p.then(function(r){return r.clone().json();}).then(function(d){ var m=(d&&(d.error_description||d.msg||d.error||''))+''; if(/confirm/i.test(m)){ var g=get(); if(g) helper(g); } }).catch(function(){});
     }
     if(u.indexOf('/auth/v1/verify')>-1){ p.then(function(r){ if(r.ok) clear(); }).catch(function(){}); }
   }catch(e){}
   return p;
 };
 function helper(g){
   if(document.getElementById('ab_confirm_helper')) return;
   var el=document.createElement('div'); el.id='ab_confirm_helper';
   el.style.cssText='position:fixed;inset:0;background:rgba(4,8,16,.92);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
   el.innerHTML='<div style="max-width:420px;background:#111c2e;border:1px solid #334155;border-radius:14px;padding:18px;color:#e2e8f0;font-family:system-ui,sans-serif">'
    +'<h2 style="margin:0 0 8px;font-size:18px">One step left: confirm your email</h2>'
    +'<p style="font-size:13px;color:#cbd5e1;margin:0 0 10px">We sent a confirm link to <strong>'+ (g.email||'your email') +'</strong>. On weak network this page may reload - your place is saved here.</p>'
    +'<ol style="font-size:13px;color:#cbd5e1;margin:0 0 12px;padding-left:18px"><li>Open Gmail in a <strong>new tab</strong> (button below) so this page stays alive.</li><li>Tap the confirm link in the email.</li><li>Come back here - we check automatically.</li></ol>'
    +'<p style="font-size:12px;color:#94a3b8;margin:0 0 12px">Pro tip (Android): open Gmail in a floating/pop-up window instead, so AI Business never reloads.</p>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
    +'<a href="https://mail.google.com" target="_blank" rel="noopener" style="padding:9px 14px;background:#334155;color:#fff;border-radius:8px;font-size:13px;text-decoration:none">Open Gmail (new tab)</a>'
    +'<button id="ab_resend" style="padding:9px 14px;background:#334155;color:#fff;border:0;border-radius:8px;font-size:13px;cursor:pointer">Resend email</button>'
    +'<button id="ab_check" style="padding:9px 14px;background:#3b82f6;color:#fff;border:0;border-radius:8px;font-size:13px;cursor:pointer">I confirmed - check now</button>'
    +'</div><p id="ab_msg" style="font-size:12px;color:#94a3b8;margin:10px 0 0"></p>'
    +'<button id="ab_close" style="margin-top:8px;background:none;border:0;color:#64748b;font-size:12px;cursor:pointer">Close</button></div>';
   document.body.appendChild(el);
   var msg=el.querySelector('#ab_msg'); var tries=0;
   function check(){
     fetch('/api/auth/confirm-status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid:g.uid})}).then(function(r){return r.json();}).then(function(d){
       if(d.success&&d.confirmed){ clear(); msg.textContent='Confirmed! Log in with your password now.'; msg.style.color='#22c55e';
         var inp=document.querySelector('input[type=email],input[name=email]'); if(inp&&g.email) inp.value=g.email;
         setTimeout(function(){ el.remove(); },2500);
       } else { msg.textContent='Not confirmed yet. Tap the link in the email, then check again.'; }
     }).catch(function(){ msg.textContent='Network weak - retrying...'; });
   }
   el.querySelector('#ab_check').onclick=check;
   el.querySelector('#ab_resend').onclick=function(){ fetch('/api/auth/resend-confirmation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:g.email})}).then(function(r){return r.json();}).then(function(d){ msg.textContent=d.success?'Sent again - check inbox/spam.':(d.error||'failed'); }); };
   el.querySelector('#ab_close').onclick=function(){ el.remove(); };
   var iv=setInterval(function(){ tries++; if(tries>15||!document.getElementById('ab_confirm_helper')){clearInterval(iv);return;} check(); },8000);
   check();
 }
 function boot(){
   var g=get();
   var tok=localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token');
   if(g&&!tok) helper(g);
   if('serviceWorker' in navigator){ navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(function(){}); }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
