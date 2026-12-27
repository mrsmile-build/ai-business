(function(){
 var store={};
 var HIST=[]; try{HIST=JSON.parse(localStorage.getItem('ab_lead_history')||'[]');}catch(e){HIST=[];}
 function saveHist(){ try{localStorage.setItem('ab_lead_history',JSON.stringify(HIST.slice(0,300)));}catch(e){} }
 function addHist(leads){ (leads||[]).forEach(function(l){ if(!l||!l.name)return; var i=HIST.findIndex(function(h){return h.name===l.name;}); if(i>-1)HIST.splice(i,1); HIST.unshift(Object.assign({ts:Date.now()},l)); store[l.name]=store[l.name]||l; }); saveHist(); }
 var OFFER="Want it done for you? Research pack N15,000 (30 verified nearby prospects + gap report) or Full Setup N30,000 (profile + page + booking + review system). 50% deposit, written scope, before/after report. Reply FIX to start.";
 var of=window.fetch;
 window.fetch=function(){
   var args=arguments; var u=typeof args[0]==='string'?args[0]:(args[0]&&args[0].url)||''; var p=of.apply(this,args);
   try{
     if(u.indexOf('/api/lead-finder')>-1){
       p.then(function(r){return r.clone().json();}).then(function(d){
         if(d&&d.leads){ d.leads.forEach(function(l){ if(l&&l.name) store[l.name]=l; }); addHist(d.leads); panel(); inject(); renderHist(); }
       }).catch(function(){});
     }
   }catch(e){}
   return p;
 };
 function parse(v){
   var m=v.match(/^Hi\s+(.+?),\s+I was looking/); if(!m)return null;
   var fm=v.match(/noticed:\s*([\s\S]*?)\s*I help businesses/);
   return {name:m[1], findings: fm? (fm[1].match(/I couldn't[^.]*\.|Your website[^.]*\./g)||[]) : [], opener:v, message:v};
 }
 function scan(){
   var changed=false;
   document.querySelectorAll('textarea').forEach(function(t){
     var l=parse(t.value||''); if(!l)return;
     if(!store[l.name]){ store[l.name]=l; changed=true; }
   });
   if(changed)panel();
   inject();
 }
 var deb=null;
 new MutationObserver(function(){clearTimeout(deb);deb=setTimeout(scan,300);}).observe(document.documentElement,{childList:true,subtree:true});
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function copy(txt,btn,ok){
   var done=function(){if(btn){var t=btn.textContent;btn.textContent=ok||'Copied!';setTimeout(function(){btn.textContent=t;},1600);}};
   function fallback(){ try{ var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); }catch(e){} done(); }
   if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done,fallback); } else { fallback(); }
 }
 document.addEventListener('click',function(e){
   var b=e.target&&e.target.closest?e.target.closest('button[data-lc]'):null; if(!b)return;
   var name=decodeURIComponent(b.getAttribute('data-n')||''); var l=store[name]; if(!l)return;
   var a=b.getAttribute('data-lc');
   if(a==='offer'){copy(OFFER,b);} else if(a==='opener'){copy(l.opener||l.message||'',b);} else {getReport(name,b);}
 },true);
 function fullReport(l){
   var f=l.findings||[]; var has=function(re){return f.some(function(x){return re.test(x);});};
   var L=[];
   L.push('FREE BUSINESS PROFILE AUDIT - '+l.name); L.push('');
   L.push('Summary: I checked your public listing and website. Below are the gaps I could verify, each with a fix.'); L.push('');
   L.push('1) Categories & listing');
   L.push(has(/phone number/)?' - No phone number on the listing. FIX: add a working phone/WhatsApp so customers can reach you.':' - Listing present. Keep name/category consistent everywhere.'); L.push('');
   L.push('2) Photos'); L.push(' - Add 6-12 real, recent photos of your work/space (own or permissioned). Real photos beat stock.'); L.push('');
   L.push('3) Hours'); L.push(' - Set hours for all 7 days + holidays; wrong hours cost walk-ins.'); L.push('');
   L.push('4) Reviews');
   L.push(has(/many Google reviews/)?' - Few reviews. FIX: ask every happy customer once, same day, with your direct review link.':' - Reviews present; keep requesting once per visit and reply to all.'); L.push('');
   L.push('5) Website & booking');
   if(has(/real website/))L.push(' - Link points to a social page, not a site you own. FIX: add a one-page site or free business page with prices + booking.');
   else if(has(/find a website/))L.push(' - No website found. FIX: add a one-page site / free business page with services, prices, photos, one-tap booking.');
   else if(has(/description tag/))L.push(' - Site lacks a meta description (blank Google snippet). FIX: add a 150-char description.');
   else if(has(/open your website/))L.push(' - Website did not load just now. FIX: check hosting/URL; a down site loses every click.');
   else if(has(/3 seconds/))L.push(' - Site slow (>3s). FIX: compress images.');
   else L.push(' - Add/verify a one-tap booking or WhatsApp link above the fold.');
   L.push(''); L.push('PRIORITY THIS WEEK:');
   var pr=[];
   if(has(/find a website|real website/))pr.push('Publish a one-page site / free business page');
   if(has(/phone number/))pr.push('Add working phone/WhatsApp to listing');
   if(has(/many Google reviews/))pr.push('Request 10 reviews with direct link');
   if(has(/description tag/))pr.push('Add meta description');
   if(has(/open your website/))pr.push('Fix website loading');
   if(!pr.length)pr.push('Add photos + booking link');
   pr.forEach(function(p,i){L.push((i+1)+'. '+p);});
   L.push(''); L.push(OFFER);
   return L.join('\n');
 }
 function getReport(name,btn){
   var l=store[name]||{name:name,findings:[]};
   if(!navigator.onLine){ copy(fullReport(l),btn,'Copied!'); return; }
   btn.textContent='Loading…';
   var to=setTimeout(function(){ copy(fullReport(l),btn,'Copied!'); },6000);
   fetch('/api/lead-report/'+encodeURIComponent(name),{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){
     clearTimeout(to);
     if(d&&d.report){copy(d.report,btn,'Copied!');}else{copy(fullReport(l),btn,'Copied!');}
   }).catch(function(){clearTimeout(to);copy(fullReport(l),btn,'Copied!');});
 }
 window.__lcReport=function(btn){var n=decodeURIComponent(btn.getAttribute('data-n')||'');getReport(n,btn);};
 window.__lcOffer=function(btn){copy(OFFER,btn);};
 var BTN='padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0';
 function drawHist(){
   var qi=document.getElementById('lf_hist_q'); var q=(qi&&qi.value||'').toLowerCase();
   var list=HIST.filter(function(h){return !q||((h.name+' '+(h.city||'')+' '+(h.type||'')).toLowerCase().indexOf(q)>-1);});
   if(!q)list=list.slice(0,8);
   var el=document.getElementById('lf_hist_list'); if(!el)return;
   if(!list.length){ el.innerHTML='<p style="font-size:12px;color:#64748b;margin:4px 0">No matches in history yet.</p>'; return; }
   el.innerHTML=list.map(function(l){ store[l.name]=store[l.name]||l;
     var chips=(l.findings||[]).slice(0,2).map(function(f){return '<span style="display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0">'+f+'</span>';}).join('');
     return '<div style="border-bottom:1px solid #1e293b;padding:8px 0"><strong style="font-size:13px;color:#e2e8f0">'+l.name+'</strong> <span style="font-size:11px;color:#64748b">'+(l.type||'')+' · '+(l.city||'')+'</span><div style="margin:4px 0">'+chips+'</div>'
      +'<button data-h="opener" data-n="'+encodeURIComponent(l.name)+'" style="'+BTN+'">Copy opener</button>'
      +'<button data-h="report" data-n="'+encodeURIComponent(l.name)+'" style="'+BTN+'">Copy 5-point check</button>'
      +'<button data-h="offer" data-n="'+encodeURIComponent(l.name)+'" style="'+BTN+'">Copy offer</button>'
      +(l.wa_link?'<a href="'+l.wa_link+'" target="_blank" rel="noopener" style="padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none">WhatsApp</a>':'')
      +'</div>';
   }).join('');
   el.querySelectorAll('button[data-h]').forEach(function(b){
     b.onclick=function(){ var l=store[decodeURIComponent(b.getAttribute('data-n'))]; if(!l)return; var a=b.getAttribute('data-h');
       if(a==='opener')copy(l.opener||l.message||'',b); else if(a==='offer')copy(OFFER,b); else getReport(l.name,b); };
   });
 }
 function renderHist(){
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.getElementById('lf_hist_panel');
   if(!el){ el=document.createElement('div'); el.id='lf_hist_panel'; el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px'; host.insertBefore(el,host.firstChild);
     el.innerHTML='<p style="margin:0 0 6px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">🔍 Lead history (persists across logins)</p><input id="lf_hist_q" placeholder="Search any business name, city or type in your history…" style="width:100%;padding:8px;margin:4px 0;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;box-sizing:border-box"><div id="lf_hist_list"></div>';
     document.getElementById('lf_hist_q').oninput=drawHist;
   }
   drawHist();
 }
 function inject(){
   document.querySelectorAll('textarea').forEach(function(t){
     if(t.getAttribute('data-checks-row'))return;
     var l=parse(t.value||''); if(!l)return;
     t.setAttribute('data-checks-row','1');
     var b1=document.createElement('button'); b1.textContent='Copy 5-point check'; b1.style.cssText=BTN; b1.setAttribute('data-lc','report'); b1.setAttribute('data-n',encodeURIComponent(l.name)); b1.setAttribute('onclick','__lcReport(this)');
     var b2=document.createElement('button'); b2.textContent='Copy offer'; b2.style.cssText=BTN; b2.setAttribute('data-lc','offer'); b2.setAttribute('data-n',encodeURIComponent(l.name)); b2.setAttribute('onclick','__lcOffer(this)');
     var card=t.parentElement, anchor=null;
     for(var i=0;i<10&&card;i++){
       var bs=card.querySelectorAll?card.querySelectorAll('button'):[];
       for(var j=0;j<bs.length;j++){ if(/Save to Leads/.test(bs[j].textContent)){anchor=bs[j];break;} }
       if(anchor)break;
       card=card.parentElement;
     }
     if(anchor){ anchor.parentElement.appendChild(b1); anchor.parentElement.appendChild(b2); }
     else { var row=document.createElement('div'); row.style.cssText='margin:6px 0'; row.appendChild(b1); row.appendChild(b2); t.parentElement.insertBefore(row,t.nextSibling); }
   });
 }
 function panel(){
   var old=document.getElementById('lf_checks_panel'); if(old)old.remove(); return;
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.getElementById('lf_checks_panel');
   if(!el){el=document.createElement('div');el.id='lf_checks_panel';el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px';host.insertBefore(el,host.firstChild);}
   var names=Object.keys(store);
   if(!names.length){el.innerHTML='<p style="margin:0;font-size:12px;color:#64748b">Personalised openers + free checks appear here after a search.</p>';return;}
   el.innerHTML='<p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Openers + free checks (saved per lead)</p>'+names.map(function(n){
     var l=store[n];
     var chips=(l.findings||[]).map(function(f){return '<span style="display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0">'+f+'</span>';}).join('');
     return '<div style="border-bottom:1px solid #1e293b;padding:8px 0"><strong style="font-size:13px;color:#e2e8f0">'+n+'</strong><div style="margin:4px 0">'+chips+'</div>'
       +'<button data-act="opener" data-n="'+encodeURIComponent(n)+'" style="'+BTN+'">Copy opener</button>'
       +'<button data-act="report" data-n="'+encodeURIComponent(n)+'" style="'+BTN+'">Copy 5-point check</button>'
       +(l.wa_link?'<a href="'+l.wa_link+'" target="_blank" rel="noopener" style="padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none">WhatsApp draft</a>':'')
       +'</div>';
   }).join('');
   el.querySelectorAll('button[data-act]').forEach(function(b){
     b.onclick=function(){
       var l=store[decodeURIComponent(b.getAttribute('data-n'))];if(!l)return;
       if(b.getAttribute('data-act')==='opener'){copy(l.opener||l.message||'',b);}else{getReport(l.name,b);}
     };
   });
 }
 function boot(){scan();addHist(Object.keys(store).map(function(k){return store[k];}));panel();renderHist();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
