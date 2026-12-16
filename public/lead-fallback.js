(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function H(){return {'Authorization':'Bearer '+tok(),'Content-Type':'application/json'};}
 function target(){var ind=document.getElementById('lf_industry');var niche=ind?ind.value:'';var le=document.getElementById('lf_location');var loc=le?le.value:'';if(!loc){loc=prompt('Location (city / area)?')||'';}return {niche:niche,loc:loc};}
 function assist(kind){var t=target();if(!t.niche||!t.loc){alert('Choose target business type + location first.');return;}var q=encodeURIComponent(t.niche+' '+t.loc);var url=kind==='maps'?'https://www.google.com/maps/search/'+q:kind==='bing'?'https://www.bing.com/search?q='+q:'https://www.google.com/search?q='+q;window.open(url,'_blank');}
 function pains(){var t=target();var svc=(document.getElementById('lf_service')||{}).value||'';fetch('/api/pain-angles',{method:'POST',headers:H(),body:JSON.stringify({service:svc,niche:t.niche,location:t.loc})}).then(function(r){return r.json();}).then(function(d){var el=document.getElementById('lf_pains');if(!d.success){el.textContent=d.error||'failed';return;}el.innerHTML=d.pains.map(function(p,i){return '<div style="border-bottom:1px solid #1e293b;padding:6px 0"><p style="margin:0;font-size:12px;color:#e2e8f0;font-weight:700">'+(i+1)+'. '+p.pain+'</p><p style="margin:2px 0;font-size:11px;color:#94a3b8">Cost: '+p.cost+'</p><p style="margin:2px 0;font-size:11px;color:#93c5fd">'+p.hook+'</p><button data-h="'+encodeURIComponent(p.hook)+'" style="padding:4px 8px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:6px;font-size:10px;cursor:pointer">Copy hook</button></div>';}).join('');el.querySelectorAll('button[data-h]').forEach(function(b){b.onclick=function(){navigator.clipboard.writeText(decodeURIComponent(b.getAttribute('data-h')));};});});}
 function panel(){
  if(document.getElementById('lf_free_panel'))return;
  var ind=document.getElementById('lf_industry');if(!ind)return;
  var card=ind.closest('.card')||ind.parentElement;
  var el=document.createElement('div');el.id='lf_free_panel';el.className='card';el.style.cssText='margin-top:12px';
  el.innerHTML='<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#e2e8f0">Free sources + offer intelligence</p>'
   +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
   +'<button data-k="maps" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Google Maps</button>'
   +'<button data-k="bing" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Bing</button>'
   +'<button data-k="google" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Google</button>'
   +'<button id="lf_pains_btn" style="padding:6px 10px;background:#1e293b;border:1px solid #334155;color:#22c55e;border-radius:999px;font-size:11px;cursor:pointer">Pains for my offer</button></div>'
   +'<div id="lf_pains"></div>'
   +'<textarea id="lf_import" placeholder="Paste rows: name, phone, address, website (one per line)" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px;height:64px;box-sizing:border-box"></textarea>'
   +'<button id="lf_import_btn" style="margin-top:6px;padding:8px 14px;background:#3b82f6;color:white;border:none;border-radius:6px;font-size:12px;cursor:pointer">Import</button>'
   +'<p id="lf_import_msg" style="font-size:12px;color:#94a3b8"></p>'
   +'<p style="font-size:11px;color:#64748b">Automatic: HasData (primary, uses quota) + collective pool + OSM top-up (free) already mix into results. Buttons open manual searches in your browser (we never scrape them); paste finds into Import to merge into the same ledger. OSM (c) OpenStreetMap contributors. Listed phones unverified until confirmed.</p>';
  card.parentElement.insertBefore(el,card.nextSibling);
  el.querySelectorAll('button[data-k]').forEach(function(b){b.onclick=function(){assist(b.getAttribute('data-k'));};});
  document.getElementById('lf_pains_btn').onclick=pains;
  document.getElementById('lf_import_btn').onclick=function(){
   var rows=(document.getElementById('lf_import').value||'').split('\n').map(function(line){var p=line.split(',');return {name:(p[0]||'').trim(),phone:(p[1]||'').trim(),address:(p[2]||'').trim(),website:(p[3]||'').trim()};}).filter(function(r){return r.name;});
   fetch('/api/leads/import',{method:'POST',headers:H(),body:JSON.stringify({rows:rows})}).then(function(r){return r.json();}).then(function(d){document.getElementById('lf_import_msg').textContent=d.success?('Added '+d.added+', skipped '+d.skipped+' - saved to Leads'):(d.error||'failed');});
  };
 }
 function hint(){
   var el=document.getElementById('lf_location'); if(!el)return;
   var v=(el.value||'').toLowerCase().trim();
   var broad=['nigeria','africa','america','asia','europe','ghana','kenya','united states','canada','united kingdom','lagos state','kano','rivers','oyo','enugu','kaduna'].indexOf(v)>-1;
   var h=document.getElementById('lf_geo_hint');
   if(broad&&!h){ h=document.createElement('p'); h.id='lf_geo_hint'; h.style.cssText='font-size:11px;color:#f59e0b;margin:4px 0 0'; h.textContent='Broad area: we scan major cities on free sources. Pick one city for the deepest results.'; el.parentElement.insertBefore(h, el.nextSibling); }
   if(!broad&&h){ h.remove(); }
 }
 document.addEventListener('input',function(e){ if(e.target&&e.target.id==='lf_location') hint(); });
 var mo=new MutationObserver(function(){panel();hint();});mo.observe(document.body,{childList:true,subtree:true});
})();
