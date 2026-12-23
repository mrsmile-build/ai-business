(function(){
 var store={};
 var OFFER="Here's your free 5-point check (above). If you want it fixed for you: Research pack N15,000 (30 verified nearby prospects + gap report) or Full Setup N30,000 (profile + page + booking + review system). 50% deposit, written scope, before/after report. Which fits?";
 var of=window.fetch;
 window.fetch=function(){
   var args=arguments; var u=typeof args[0]==='string'?args[0]:(args[0]&&args[0].url)||''; var p=of.apply(this,args);
   try{
     if(u.indexOf('/api/lead-finder')>-1){
       p.then(function(r){return r.clone().json();}).then(function(d){
         if(d&&d.leads){ d.leads.forEach(function(l){ if(l&&l.name) store[l.name]=l; }); panel(); injectCards(); }
       }).catch(function(){});
     }
   }catch(e){}
   return p;
 };
 function scan(){
   var changed=false;
   document.querySelectorAll('textarea').forEach(function(t){
     var v=t.value||'';
     var m=v.match(/^Hi\s+(.+?),\s+I was looking/);
     if(!m) return;
     var name=m[1];
     if(store[name]) return;
     var fm=v.match(/noticed:\s*([\s\S]*?)\s*I help businesses/);
     var findings=fm? (fm[1].match(/I couldn't[^.]*\.|Your website[^.]*\./g)||[]) : [];
     store[name]={name:name, findings:findings, opener:v, message:v};
     changed=true;
   });
   if(changed){ panel(); }
   injectCards();
 }
 var deb=null;
 new MutationObserver(function(){ clearTimeout(deb); deb=setTimeout(scan,300); }).observe(document.body,{childList:true,subtree:true});
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function H(){return {'Authorization':'Bearer '+tok()};}
 function simpleCheck(l){
   return 'Free 5-point check for '+l.name+':\n'+(l.findings||[]).map(function(f,i){return (i+1)+'. '+f;}).join('\n')+'\nNext step: fix the top two this week; I can do it for you or show you how.';
 }
 function copy(txt,btn,ok){
   var done=function(){ if(btn){var t=btn.textContent; btn.textContent=ok||'Copied!'; setTimeout(function(){btn.textContent=t;},1600);} };
   if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done,done); } else { done(); }
 }
 function getReport(name,btn){
   btn.textContent='Loading…';
   fetch('/api/lead-report/'+encodeURIComponent(name),{headers:H()}).then(function(r){return r.json();}).then(function(d){
     if(d&&d.report){ copy(d.report,btn,'Copied!'); } else { copy(simpleCheck(store[name]||{name:name,findings:[]}),btn,'Copied (basic)'); }
   }).catch(function(){ copy(simpleCheck(store[name]||{name:name,findings:[]}),btn,'Copied (basic)'); });
 }
 var BTN='padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0';
 function injectCards(){
   document.querySelectorAll('textarea').forEach(function(t){
     var v=t.value||'';
     var m=v.match(/^Hi\s+(.+?),\s+I was looking/);
     if(!m) return;
     var name=m[1];
     var card=t.parentElement;
     for(var i=0;i<8&&card;i++){
       var has=card.querySelectorAll&&Array.prototype.some.call(card.querySelectorAll('button'),function(b){return /Copy\s*$/.test(b.textContent.trim());});
       if(has) break;
       card=card.parentElement;
     }
     if(!card||card.getAttribute('data-checks-injected'))return;
     card.setAttribute('data-checks-injected','1');
     var copyBtn=null;
     card.querySelectorAll('button').forEach(function(b){ if(/Copy\s*$/.test(b.textContent.trim())&&!copyBtn) copyBtn=b; });
     var row=copyBtn?copyBtn.parentElement:card;
     var b1=document.createElement('button'); b1.textContent='Copy 5-point check'; b1.style.cssText=BTN; b1.onclick=function(){ getReport(name,b1); };
     var b2=document.createElement('button'); b2.textContent='Copy offer'; b2.style.cssText=BTN; b2.onclick=function(){ copy(OFFER,b2); };
     if(copyBtn&&copyBtn.nextSibling){ row.insertBefore(b1,copyBtn.nextSibling); } else { row.appendChild(b1); }
     row.insertBefore(b2,b1.nextSibling);
   });
 }
 function panel(){
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.getElementById('lf_checks_panel');
   if(!el){ el=document.createElement('div'); el.id='lf_checks_panel'; el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px'; host.insertBefore(el,host.firstChild); }
   var names=Object.keys(store);
   if(!names.length){ el.innerHTML='<p style="margin:0;font-size:12px;color:#64748b">Personalised openers + free checks appear here after a search.</p>'; return; }
   el.innerHTML='<p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Openers + free checks (saved per lead)</p>'+names.map(function(n){
     var l=store[n];
     var chips=(l.findings||[]).map(function(f){return '<span style="display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0">'+f+'</span>';}).join('');
     return '<div style="border-bottom:1px solid #1e293b;padding:8px 0"><strong style="font-size:13px;color:#e2e8f0">'+n+'</strong><div style="margin:4px 0">'+chips+'</div>'
       +'<button data-act="opener" data-n="'+encodeURIComponent(n)+'" style="'+BTN+'">Copy opener</button>'
       +'<button data-act="report" data-n="'+encodeURIComponent(n)+'" style="'+BTN+'">Copy detailed report</button>'
       +(l.wa_link?'<a href="'+l.wa_link+'" target="_blank" rel="noopener" style="padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none">WhatsApp draft</a>':'')
       +'</div>';
   }).join('');
   el.querySelectorAll('button[data-act]').forEach(function(b){
     b.onclick=function(){
       var l=store[decodeURIComponent(b.getAttribute('data-n'))]; if(!l)return;
       var act=b.getAttribute('data-act');
       if(act==='opener'){ copy(l.opener||l.message||'',b); return; }
       if(act==='report'){ getReport(l.name,b); }
     };
   });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){scan();panel();});else {scan();panel();}
})();
