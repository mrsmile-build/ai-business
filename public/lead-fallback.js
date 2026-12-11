(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function assist(kind){
   var svc=(document.getElementById('lf_service')||{}).value||'';
   var locEl=document.getElementById('lf_location'); var loc=locEl?locEl.value:'';
   if(!loc){loc=prompt('Location (city / area)?')||'';}
   if(!svc||!loc){alert('Fill service + location first.');return;}
   var q=encodeURIComponent(svc+' '+loc);
   var url= kind==='maps'?'https://www.google.com/maps/search/'+q : kind==='bing'?'https://www.bing.com/search?q='+q : 'https://www.google.com/search?q='+q;
   window.open(url,'_blank');
 }
 function panel(){
   if(document.getElementById('lf_free_panel'))return;
   var ind=document.getElementById('lf_industry'); if(!ind)return;
   var card=ind.closest('.card')||ind.parentElement;
   var el=document.createElement('div'); el.id='lf_free_panel'; el.className='card'; el.style.cssText='margin-top:12px';
   el.innerHTML='<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#e2e8f0">Free sources (no AI quota)</p>'
    +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
    +'<button data-k="maps" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Google Maps</button>'
    +'<button data-k="bing" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Bing</button>'
    +'<button data-k="google" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">Google</button></div>'
    +'<textarea id="lf_import" placeholder="Paste rows: name, phone, address, website (one per line)" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px;height:64px;box-sizing:border-box"></textarea>'
    +'<button id="lf_import_btn" style="margin-top:6px;padding:8px 14px;background:#3b82f6;color:white;border:none;border-radius:6px;font-size:12px;cursor:pointer">Import</button>'
    +'<p id="lf_import_msg" style="font-size:12px;color:#94a3b8"></p>'
    +'<p style="font-size:11px;color:#64748b">Sources: HasData (primary) - collective pool - OSM auto - assisted searches - your imports. OSM data (c) OpenStreetMap contributors. Listed phones are unverified until you confirm.</p>';
   card.parentElement.insertBefore(el, card.nextSibling);
   el.querySelectorAll('button[data-k]').forEach(function(b){ b.onclick=function(){ assist(b.getAttribute('data-k')); }; });
   document.getElementById('lf_import_btn').onclick=function(){
     var rows=(document.getElementById('lf_import').value||'').split('\n').map(function(line){var p=line.split(',');return {name:(p[0]||'').trim(),phone:(p[1]||'').trim(),address:(p[2]||'').trim(),website:(p[3]||'').trim()};}).filter(function(r){return r.name;});
     fetch('/api/leads/import',{method:'POST',headers:{'Authorization':'Bearer '+tok(),'Content-Type':'application/json'},body:JSON.stringify({rows:rows})}).then(function(r){return r.json();}).then(function(d){document.getElementById('lf_import_msg').textContent=d.success?('Added '+d.added+', skipped '+d.skipped):(d.error||'failed');});
   };
 }
 var mo=new MutationObserver(function(){panel();}); mo.observe(document.body,{childList:true,subtree:true});
})();
