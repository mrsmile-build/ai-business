(function(){
 var store={}; var HIST=[]; try{HIST=JSON.parse(localStorage.getItem('ab_lead_history')||'[]');}catch(e){HIST=[];}
 var OFFER="Want it done for you? Research pack N15,000 (30 verified nearby prospects + gap report) or Full Setup N30,000 (profile + page + booking + review system). 50% deposit, written scope, before/after report. Reply FIX to start.";
 var BTN='padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0';
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function saveHist(){try{localStorage.setItem('ab_lead_history',JSON.stringify(HIST.slice(0,300)));}catch(e){}}
 function addHist(leads){(leads||[]).forEach(function(l){if(!l||!l.name)return;var i=HIST.findIndex(function(h){return h.name===l.name;});if(i>-1)HIST.splice(i,1);HIST.unshift(Object.assign({ts:Date.now()},l));store[l.name]=store[l.name]||l;});saveHist();}
 function parse(v){var m=v.match(/^Hi\s+(.+?),\s+I was looking/);if(!m)return null;var fm=v.match(/noticed:\s*([\s\S]*?)\s*I help businesses/);return {name:m[1],findings:fm?(fm[1].match(/I couldn't[^.]*\.|Your website[^.]*\./g)||[]):[],opener:v,message:v};}
 function copy(txt,btn,ok){var done=function(){if(btn){var t=btn.textContent;btn.textContent=ok||'Copied!';setTimeout(function(){btn.textContent=t;},1600);}};function fb(){try{var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);}catch(e){}done();}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,fb);}else{fb();}}
 function fullReport(l){var f=l.findings||[];var has=function(re){return f.some(function(x){return re.test(x);});};var L=[];L.push('FREE BUSINESS PROFILE AUDIT - '+l.name);L.push('');L.push('Summary: gaps I could verify, each with a fix.');L.push('');L.push('1) Listing');L.push(has(/phone number/)?' - No phone on listing. FIX: add working phone/WhatsApp.':' - Listing present; keep name/category consistent.');L.push('');L.push('2) Photos');L.push(' - Add 6-12 real recent photos of work/space.');L.push('');L.push('3) Hours');L.push(' - Set hours all 7 days + holidays.');L.push('');L.push('4) Reviews');L.push(has(/many Google reviews/)?' - Few reviews. FIX: ask each happy customer once, same day, direct link.':' - Keep requesting once per visit; reply to all.');L.push('');L.push('5) Website & booking');if(has(/real website/))L.push(' - Link is a social page. FIX: one-page site / free business page with prices + booking.');else if(has(/find a website/))L.push(' - No website. FIX: one-page site / free business page.');else if(has(/description tag/))L.push(' - No meta description. FIX: add 150-char description.');else if(has(/open your website/))L.push(' - Site did not load. FIX: check hosting/URL.');else L.push(' - Add one-tap booking/WhatsApp above the fold.');L.push('');L.push('PRIORITY THIS WEEK:');var pr=[];if(has(/find a website|real website/))pr.push('Publish one-page site / free page');if(has(/phone number/))pr.push('Add phone/WhatsApp');if(has(/many Google reviews/))pr.push('Request 10 reviews');if(has(/description tag/))pr.push('Add meta description');if(has(/open your website/))pr.push('Fix website loading');if(!pr.length)pr.push('Add photos + booking link');pr.forEach(function(p,i){L.push((i+1)+'. '+p);});L.push('');L.push(OFFER);return L.join('\n');}
 function getReport(name,btn){var l=store[name]||{name:name,findings:[]};if(!navigator.onLine){copy(fullReport(l),btn,'Copied!');return;}btn.textContent='Loading…';var to=setTimeout(function(){copy(fullReport(l),btn,'Copied!');},6000);fetch('/api/lead-report/'+encodeURIComponent(name),{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){clearTimeout(to);if(d&&d.report){copy(d.report,btn,'Copied!');}else{copy(fullReport(l),btn,'Copied!');}}).catch(function(){clearTimeout(to);copy(fullReport(l),btn,'Copied!');});}
 window.__lcReport=function(b){getReport(decodeURIComponent(b.getAttribute('data-n')||''),b);};
 window.__lcOffer=function(b){copy(OFFER,b);};
 var of=window.fetch;
 window.fetch=function(){var a=arguments;var u=typeof a[0]==='string'?a[0]:(a[0]&&a[0].url)||'';var p=of.apply(this,a);try{if(u.indexOf('/api/lead-finder')>-1){p.then(function(r){return r.clone().json();}).then(function(d){if(d&&d.leads){d.leads.forEach(function(l){if(l&&l.name)store[l.name]=l;});addHist(d.leads);panel();inject();renderHist();}}).catch(function(){});}}catch(e){}return p;};
 function scan(){var ch=false;document.querySelectorAll('textarea').forEach(function(t){var l=parse(t.value||'');if(!l)return;if(!store[l.name]){store[l.name]=l;ch=true;}});if(ch)panel();inject();}
 var deb=null;new MutationObserver(function(){clearTimeout(deb);deb=setTimeout(scan,300);}).observe(document.documentElement,{childList:true,subtree:true});
 function rowButtons(l){
   var wrap=document.createElement('div');
   var b0=document.createElement('button');b0.textContent='Copy opener';b0.style.cssText=BTN;b0.onclick=function(){copy(l.opener||l.message||'',b0);};
   var b1=document.createElement('button');b1.textContent='Copy 5-point check';b1.style.cssText=BTN;b1.onclick=function(){getReport(l.name,b1);};
   var b2=document.createElement('button');b2.textContent='Copy offer';b2.style.cssText=BTN;b2.onclick=function(){copy(OFFER,b2);};
   wrap.appendChild(b0);wrap.appendChild(b1);wrap.appendChild(b2);
   if(l.wa_link){var a=document.createElement('a');a.href=l.wa_link;a.target='_blank';a.rel='noopener';a.textContent='WhatsApp draft';a.style.cssText='padding:5px 10px;background:#22c55e;color:#fff;border-radius:6px;font-size:11px;text-decoration:none';wrap.appendChild(a);}
   return wrap;
 }
 function panel(){
   var host=document.querySelector('main')||document.getElementById('view')||document.body;
   var el=document.getElementById('lf_checks_panel');
   if(!el){el=document.createElement('div');el.id='lf_checks_panel';el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px';host.insertBefore(el,host.firstChild);}
   var names=Object.keys(store).slice(0,40);
   if(!names.length){el.innerHTML='<p style="margin:0;font-size:12px;color:#64748b">Openers + free checks appear here after a search or from your saved history.</p>';return;}
   el.innerHTML='<p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Openers + free checks (saved per lead)</p>';
   names.forEach(function(n){var l=store[n];var d=document.createElement('div');d.style.cssText='border-bottom:1px solid #1e293b;padding:8px 0';var h=document.createElement('strong');h.style.cssText='font-size:13px;color:#e2e8f0';h.textContent=n;d.appendChild(h);var chips=document.createElement('div');chips.style.margin='4px 0';(l.findings||[]).forEach(function(f){var s=document.createElement('span');s.style.cssText='display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0';s.textContent=f;chips.appendChild(s);});d.appendChild(chips);d.appendChild(rowButtons(l));el.appendChild(d);});
 }
 function inject(){
   return; // per-card clicks are blocked by the app; top panel + history are the reliable surfaces
   document.querySelectorAll('textarea').forEach(function(t){
     if(t.getAttribute('data-checks-row'))return;var l=parse(t.value||'');if(!l)return;t.setAttribute('data-checks-row','1');
     var card=t.parentElement,anchor=null;
     for(var i=0;i<10&&card;i++){var bs=card.querySelectorAll?card.querySelectorAll('button'):[];for(var j=0;j<bs.length;j++){if(/Save to Leads/.test(bs[j].textContent)){anchor=bs[j];break;}}if(anchor)break;card=card.parentElement;}
     var b1=document.createElement('button');b1.textContent='Copy 5-point check';b1.style.cssText=BTN;b1.setAttribute('data-n',encodeURIComponent(l.name));b1.setAttribute('onclick','__lcReport(this)');
     var b2=document.createElement('button');b2.textContent='Copy offer';b2.style.cssText=BTN;b2.setAttribute('onclick','__lcOffer(this)');
     if(anchor){anchor.parentElement.appendChild(b1);anchor.parentElement.appendChild(b2);}else{var r=document.createElement('div');r.style.margin='6px 0';r.appendChild(b1);r.appendChild(b2);t.parentElement.insertBefore(r,t.nextSibling);}
   });
 }
 function drawHist(){var qi=document.getElementById('lf_hist_q');var q=(qi&&qi.value||'').toLowerCase();var list=HIST.filter(function(h){return !q||((h.name+' '+(h.city||'')+' '+(h.type||'')).toLowerCase().indexOf(q)>-1);});if(!q)list=list.slice(0,8);var el=document.getElementById('lf_hist_list');if(!el)return;if(!list.length){el.innerHTML='<p style="font-size:12px;color:#64748b;margin:4px 0">No matches in history yet.</p>';return;}el.innerHTML='';list.forEach(function(l){store[l.name]=store[l.name]||l;var d=document.createElement('div');d.style.cssText='border-bottom:1px solid #1e293b;padding:8px 0';var h=document.createElement('strong');h.style.cssText='font-size:13px;color:#e2e8f0';h.textContent=l.name;d.appendChild(h);d.appendChild(rowButtons(l));el.appendChild(d);});}
 function renderHist(){var host=document.querySelector('main')||document.getElementById('view')||document.body;var el=document.getElementById('lf_hist_panel');if(!el){el=document.createElement('div');el.id='lf_hist_panel';el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px';host.insertBefore(el,host.firstChild);el.innerHTML='<p style="margin:0 0 6px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">🔍 Lead history (persists across logins)</p><input id="lf_hist_q" placeholder="Search any business name, city or type in your history…" style="width:100%;padding:8px;margin:4px 0;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;box-sizing:border-box"><div id="lf_hist_list"></div>';document.getElementById('lf_hist_q').oninput=drawHist;}drawHist();}
 function waNum(p){p=String(p||'').replace(/\D/g,'');if(p.indexOf('0')===0)p='234'+p.slice(1);return p;}
 function mergeSaved(){
   fetch('/api/leads',{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){
     var arr=(d&&d.leads)||(d&&d.data)||(Array.isArray(d)?d:[]);
     var leads=arr.filter(function(x){return x&&x.name;}).map(function(x){return {name:x.name,phone:x.phone||'',website:x.website||'',city:x.city||x.location||'',type:x.type||x.category||'',findings:[],opener:'',wa_link:x.phone?('https://wa.me/'+waNum(x.phone)):''};});
     if(leads.length){addHist(leads);panel();renderHist();}
   }).catch(function(){});
   fetch('/api/search',{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){
     var rows=(d&&d.searches)||(d&&d.history)||(d&&d.data)||(Array.isArray(d)?d:[]);
     var leads=[];
     (rows||[]).forEach(function(row){var ls=(row&&row.leads)||(row&&row.results)||(row&&row.payload&&row.payload.leads)||[];(ls||[]).forEach(function(x){if(x&&x.name)leads.push(x);});});
     if(leads.length){addHist(leads);panel();renderHist();}
   }).catch(function(){});
 }
 function boot(){scan();mergeSaved();addHist(Object.keys(store).map(function(k){return store[k];}));panel();renderHist();fetch('/api/lead-history',{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){if(d&&d.leads){addHist(d.leads);}panel();renderHist();}).catch(function(){});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
