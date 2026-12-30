(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function post(u,b){return fetch(u,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tok()},body:JSON.stringify(b)}).then(function(r){return r.json();});}
 var B='padding:4px 8px;background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:6px;font-size:10px;cursor:pointer;margin:0 4px 4px 0';
 function sheet(){
   var el=document.getElementById('lm_sheet');
   if(!el){el=document.createElement('div');el.id='lm_sheet';el.style.cssText='position:fixed;left:0;right:0;bottom:0;max-height:70vh;overflow:auto;background:#0f172a;border-top:2px solid #22c55e;border-radius:16px 16px 0 0;padding:14px 16px 70px;z-index:9998;display:none';
     el.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><strong id="lm_title" style="font-size:13px;color:#e2e8f0">Customer history</strong><button id="lm_close" style="background:#334155;color:#fff;border:0;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer">Close</button></div><p style="font-size:11px;color:#64748b;margin:6px 0">Outcomes you tap stay in your account. Aggregated, anonymous patterns improve recommendations (NDPR-aware). Your message content is never stored here.</p><div id="lm_list"></div>';
     document.body.appendChild(el);document.getElementById('lm_close').onclick=function(){el.style.display='none';};}
   return el;
 }
 function openHist(name){
   var el=sheet();el.style.display='block';document.getElementById('lm_title').textContent='History - '+name;
   var list=document.getElementById('lm_list');list.innerHTML='<p style="font-size:12px;color:#64748b">Loading…</p>';
   fetch('/api/lead-timeline?name='+encodeURIComponent(name),{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){return r.json();}).then(function(d){
     var ev=d.events||[];var html='';
     if(d.lead){html+='<p style="font-size:12px;color:#94a3b8">CRM status: <strong style="color:#e2e8f0">'+(d.lead.status||'new')+'</strong>'+(d.lead.sale_amount?' · won ₦'+d.lead.sale_amount:'')+'</p>';}
     if(!ev.length){html+='<p style="font-size:12px;color:#64748b">No events yet. Tap an outcome after you send - history builds from today.</p>';}
     ev.forEach(function(e){var p=e.payload||{};var label=e.kind==='outcome'?('Outcome: '+p.result+(p.note?' ('+p.note+')':'')):e.kind==='pool_verify'?('Phone verify: '+p.verdict):e.kind==='check_findings'?'Visibility check recorded':e.kind==='check_report'?'Report generated':e.kind;
       html+='<div style="border-bottom:1px solid #1e293b;padding:6px 0;font-size:12px;color:#cbd5e1"><span style="color:#64748b">'+String(e.created_at||'').slice(0,10)+'</span> · '+label+'</div>';});
     list.innerHTML=html;
   }).catch(function(){list.innerHTML='<p style="font-size:12px;color:#f87171">Could not load history.</p>';});
 }
 function inject(){
   document.querySelectorAll('textarea').forEach(function(t){
     if(t.getAttribute('data-mem-row'))return;
     var m=(t.value||'').match(/^Hi\s+(.+?),/);if(!m)return;var name=m[1];
     t.setAttribute('data-mem-row','1');
     var card=t.parentElement,anchor=null;
     for(var i=0;i<10&&card;i++){var bs=card.querySelectorAll?card.querySelectorAll('button'):[];for(var j=0;j<bs.length;j++){if(/Save to Leads/.test(bs[j].textContent)){anchor=bs[j];break;}}if(anchor)break;card=card.parentElement;}
     var row=document.createElement('div');row.style.margin='6px 0';
     ['replied','no_reply','won','lost'].forEach(function(r){var b=document.createElement('button');b.textContent=r==='no_reply'?'No reply':r[0].toUpperCase()+r.slice(1);b.style.cssText=B;b.setAttribute('data-mem',r);b.setAttribute('data-n',encodeURIComponent(name));row.appendChild(b);});
     var h=document.createElement('button');h.textContent='📜 History';h.style.cssText=B;h.setAttribute('data-hist',encodeURIComponent(name));row.appendChild(h);
     var v=document.createElement('button');v.textContent='✓ number worked';v.style.cssText=B;v.setAttribute('data-verify','worked');v.setAttribute('data-n',encodeURIComponent(name));row.appendChild(v);
     var w=document.createElement('button');w.textContent='✗ wrong number';w.style.cssText=B;w.setAttribute('data-verify','wrong');w.setAttribute('data-n',encodeURIComponent(name));row.appendChild(w);
     if(anchor)anchor.parentElement.appendChild(row);else t.parentElement.insertBefore(row,t.nextSibling);
   });
 }
 document.addEventListener('click',function(e){
   var b=e.target&&e.target.closest?e.target.closest('button[data-mem],button[data-hist],button[data-verify]'):null;if(!b)return;
   if(b.hasAttribute('data-hist')){openHist(decodeURIComponent(b.getAttribute('data-hist')));return;}
   if(b.hasAttribute('data-verify')){post('/api/pool-verify',{name:decodeURIComponent(b.getAttribute('data-n')),verdict:b.getAttribute('data-verify')}).then(function(){var t=b.textContent;b.textContent='Saved';setTimeout(function(){b.textContent=t;},1500);});return;}
   var r=b.getAttribute('data-mem');var n=decodeURIComponent(b.getAttribute('data-n'));
   post('/api/lead-outcome',{name:n,result:r}).then(function(){var t=b.textContent;b.textContent='✓ logged';setTimeout(function(){b.textContent=t;},1500);});
 },true);
 var deb=null;new MutationObserver(function(){clearTimeout(deb);deb=setTimeout(inject,400);}).observe(document.documentElement,{childList:true,subtree:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inject);else inject();
})();
