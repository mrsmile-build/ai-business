(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 document.addEventListener('click',function(e){
   var el=e.target&&e.target.closest?e.target.closest('button,a'):null; if(!el)return;
   var t=(el.textContent||''); var kind=null;
   if(/send whatsapp/i.test(t))kind='dm_sent';
   if(!kind)return;
   fetch('/api/track/outbound',{method:'POST',headers:{'Authorization':'Bearer '+tok(),'Content-Type':'application/json'},body:JSON.stringify({kind:kind})}).catch(function(){});
 },true);
 function tile(){
   if(document.getElementById('ob_pulse'))return;
   var host=document.querySelector('main')||document.body;
   var el=document.createElement('div'); el.id='ob_pulse'; el.style.cssText='margin:12px 16px;background:#111c2e;border:1px solid #1e293b;border-radius:12px;padding:14px';
   el.innerHTML='<p style="margin:0 0 6px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Outbound pulse - this month</p><div id="ob_nums" style="font-size:14px;color:#e2e8f0">Loading...</div><p style="margin:6px 0 0;font-size:11px;color:#64748b">Honest tracking: only taps you make here + real bookings. No invented numbers.</p>';
   host.insertBefore(el,host.firstChild);
   fetch('/api/outbound-pulse',{headers:{'Authorization':'Bearer '+tok()}}).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); }).then(function(d){ if(!d.success)return; document.getElementById('ob_nums').textContent='Messages sent: '+d.dm_sent+' - Calls: '+d.call+' - Replies: '+d.reply_received+' - Bookings: '+d.bookings; }).catch(function(){ var n=document.getElementById('ob_nums'); if(n) n.textContent='Syncing - reload in a minute.'; });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tile);else tile();
})();
