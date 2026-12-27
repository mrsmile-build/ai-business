(function(){
 window.__LC_VER='13';
 try{ var bd=document.createElement('div'); bd.id='lc_badge'; bd.textContent='lc13'; bd.style.cssText='position:fixed;top:2px;left:2px;z-index:10000;background:#16a34a;color:#fff;font-size:10px;padding:2px 6px;border-radius:4px'; document.documentElement.appendChild(bd); }catch(e){}
 var store={}; var HIST=[]; try{HIST=JSON.parse(localStorage.getItem('ab_lead_history')||'[]');}catch(e){HIST=[];}
 var OFFER="Want it done for you? Research pack N15,000 (30 verified nearby prospects + gap report) or Full Setup N30,000 (profile + page + booking + review system). 50% deposit, written scope, before/after report. Reply FIX to start.";
 var BTN='padding:5px 10px;background:#334155;color:#fff;border:0;border-radius:6px;font-size:11px;cursor:pointer;margin:0 6px 4px 0';
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function saveHist(){try{localStorage.setItem('ab_lead_history',JSON.stringify(HIST.slice(0,300)));}catch(e){}}
 function addHist(leads){(leads||[]).forEach(function(l){if(!l||!l.name)return;var i=HIST.findIndex(function(h){return h.name===l.name;});if(i>-1)HIST.splice(i,1);HIST.unshift(Object.assign({ts:Date.now()},l));store[l.name]=store[l.name]||l;});saveHist();}
 function parse(v){var m=v.match(/^Hi\s+(.+?),\s+I was looking/);if(!m)return null;var fm=v.match(/noticed:\s*([\s\S]*?)\s*I help businesses/);return {name:m[1],findings:fm?(fm[1].match(/I couldn't[^.]*\.|Your website[^.]*\./g)||[]):[],opener:v,message:v};}
 function copy(txt,btn,ok){var done=function(){if(btn){var t=btn.textContent;btn.textContent=ok||'Copied!';setTimeout(function(){btn.textContent=t;},1600);}};function fb(){try{var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);}catch(e){}done();}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,fb);}else{fb();}}
 function fullReport(l){
   var f=l.findings||[]; var has=function(re){return f.some(function(x){return re.test(x);});};
   var rev=(typeof l.reviews==='number')?l.reviews:null; var rat=(typeof l.rating==='number')?l.rating:null;
   var L=[]; var gaps=0;
   L.push('FREE BUSINESS PROFILE AUDIT - '+l.name);
   L.push((l.type||'')+(l.city?' · '+l.city:'')+(l.address?' · '+l.address:'')); L.push('');
   L.push('1) Google listing & contact');
   if(has(/phone number/)){L.push(' - GAP: no phone number on the listing. Fix: add a working phone/WhatsApp.');gaps++;}
   else if(l.phone){L.push(' - OK: phone present ('+l.phone+').');}
   else{L.push(' - Not verifiable from my source; confirm a phone is on your Google profile.');}
   L.push('');
   L.push('2) Website');
   if(has(/find a website/)){L.push(' - GAP: no website found. Fix: a one-page site or free business page with prices + booking.');gaps++;}
   else if(has(/real website/)){L.push(' - GAP: link points to a social page, not a site you own. Fix: add an owned one-page site.');gaps++;}
   else if(has(/open your website/)){L.push(' - UNVERIFIED: your site did not load from my check (possibly my network). I will re-check manually before claiming anything.');}
   else if(has(/description tag/)){L.push(' - GAP: no meta description found, so Google may show a blank snippet. Fix: add a 150-char description.');gaps++;}
   else if(has(/3 seconds/)){L.push(' - GAP: site slow (>3s). Fix: compress images.');gaps++;}
   else if(l.website){L.push(' - OK: website present ('+l.website+'); no issues detected from my check.');}
   else{L.push(' - Not verifiable: no website in my source.');}
   L.push('');
   L.push('3) Reviews');
   if(rev!==null){ if(rev<10){L.push(' - GAP: only '+rev+' reviews'+(rat!==null?' ('+rat+' stars)':'')+'. Fix: ask each happy customer once, same day, with your direct review link.');gaps++;} else {L.push(' - OK: '+rev+' reviews'+(rat!==null?', '+rat+' stars':'')+'. Keep requesting once per visit and reply to all.');} }
   else if(has(/many Google reviews/)){L.push(' - GAP: few reviews. Fix: request once per happy visit.');gaps++;}
   else{L.push(' - Not verifiable from my source.');}
   L.push('');
   L.push('4) Photos & hours');
   L.push(' - Not verifiable from my source (photo count / hours not exposed). On your Google profile check: 6-12 real photos + hours for all 7 days.');
   L.push('');
   L.push('5) Booking path');
   L.push(' - Confirm a one-tap booking or WhatsApp link is above the fold on your site/profile.');
   L.push('');
   if(gaps===0 && !f.length){ L.push('VERDICT: No gaps detected from the public data I could verify - your profile looks complete. If you want, I will do a manual deeper check (photos, hours, snippet) and send only specifics I can prove.'); }
   else { L.push('PRIORITY THIS WEEK:'); var pr=[]; if(has(/find a website|real website/))pr.push('Publish an owned one-page site / free page'); if(has(/phone number/))pr.push('Add phone/WhatsApp to listing'); if(has(/description tag/))pr.push('Add meta description'); if(rev!==null&&rev<10)pr.push('Request 10 reviews'); if(has(/3 seconds/))pr.push('Speed up site'); if(!pr.length)pr.push('Verify photos + hours + booking link manually'); pr.forEach(function(x,i){L.push((i+1)+'. '+x);}); }
   L.push(''); L.push(OFFER);
   return L.join('
');
 }
 function panel(){
   var oldTop=document.getElementById('lf_checks_panel'); if(oldTop)oldTop.remove();
   var sheet=document.getElementById('lf_sheet');
   if(!sheet){
     sheet=document.createElement('div'); sheet.id='lf_sheet';
     sheet.style.cssText='position:fixed;left:0;right:0;bottom:0;max-height:72vh;overflow:auto;background:#0f172a;border-top:2px solid #3b82f6;border-radius:16px 16px 0 0;padding:14px 16px 80px;z-index:9998;display:none;box-shadow:0 -8px 30px rgba(0,0,0,.5)';
     sheet.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong style="font-size:13px;color:#e2e8f0">Checks & offers (per lead)</strong><button id="lf_sheet_close" style="background:#334155;color:#fff;border:0;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer">Close</button></div><div id="lf_sheet_list"></div>';
     document.body.appendChild(sheet);
     document.getElementById('lf_sheet_close').onclick=function(){sheet.style.display='none';};
     var tg=document.createElement('button'); tg.id='lf_sheet_toggle'; tg.textContent='🧰 Checks & offers';
     tg.style.cssText='position:fixed;right:12px;bottom:64px;z-index:9999;background:#3b82f6;color:#fff;border:0;border-radius:999px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)';
     tg.onclick=function(){sheet.style.display=(sheet.style.display==='none'?'block':'none'); panel();};
     document.body.appendChild(tg);
   }
   var list=document.getElementById('lf_sheet_list'); if(!list)return;
   var names=Object.keys(store).slice(0,60);
   list.innerHTML='';
   if(!names.length){list.innerHTML='<p style="font-size:12px;color:#64748b">Run a search or open history; leads appear here.</p>';return;}
   names.forEach(function(n){var l=store[n];var d=document.createElement('div');d.style.cssText='border-bottom:1px solid #1e293b;padding:8px 0';var h=document.createElement('strong');h.style.cssText='font-size:13px;color:#e2e8f0';h.textContent=n;d.appendChild(h);var chips=document.createElement('div');chips.style.margin='4px 0';(l.findings||[]).forEach(function(f){var sp=document.createElement('span');sp.style.cssText='display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:10px;color:#fbbf24;margin:0 4px 4px 0';sp.textContent=f;chips.appendChild(sp);});d.appendChild(chips);d.appendChild(rowButtons(l));list.appendChild(d);});
 }
 function inject(){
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
 function safeBoot(){ try{ boot(); }catch(err){ try{ var ed=document.createElement('div'); ed.id='lc_err'; ed.textContent='LC ERROR: '+(err&&err.message?err.message:err); ed.style.cssText='position:fixed;top:20px;left:2px;right:2px;z-index:10000;background:#dc2626;color:#fff;font-size:11px;padding:6px;border-radius:6px;white-space:pre-wrap'; document.documentElement.appendChild(ed); }catch(e){} } }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safeBoot);else safeBoot();
})();
