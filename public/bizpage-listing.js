(function(){
 function tok(){return localStorage.getItem('token')||localStorage.getItem('ab_token')||localStorage.getItem('access_token')||'';}
 function H(){return {'Authorization':'Bearer '+tok(),'Content-Type':'application/json'};}
 function card(){
   if(document.getElementById('listing_optin_card'))return;
   var saveBtn=null; document.querySelectorAll('button').forEach(function(b){ if(/save and publish/i.test(b.textContent||'')) saveBtn=b; });
   var v=document.getElementById('view')||document.querySelector('main')||((saveBtn&&saveBtn.closest('.card'))?saveBtn.closest('.card').parentElement:null)||document.body;
   var el=document.createElement('div'); el.id='listing_optin_card'; el.className='card'; el.style.cssText='margin-top:12px';
   el.innerHTML='<p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#e2e8f0">Discovery opt-in</p>'
    +'<label style="display:flex;gap:8px;align-items:center;font-size:13px;color:#cbd5e1"><input type="checkbox" id="lo_optin" style="width:auto"> List my page in the public directory + SEO/AEO/GEO treatment</label>'
    +'<p style="font-size:11px;color:#64748b;margin:6px 0 8px">Off by default. Test pages stay private. Ticking means your page may appear in the listed hub, llms.txt/sitemap and get a directory packet. Untick anytime.</p>'
    +'<button id="lo_save" style="padding:8px 14px;background:#3b82f6;color:white;border:none;border-radius:6px;font-size:12px;cursor:pointer">Save</button>'
    +'<p id="lo_msg" style="font-size:12px;color:#94a3b8;margin:6px 0 0"></p>';
   v.appendChild(el);
   fetch('/api/page-listing-optin',{headers:H()}).then(function(r){return r.json();}).then(function(d){ if(d.success&&d.slug) document.getElementById('lo_optin').checked=!!d.optin; });
   document.getElementById('lo_save').onclick=function(){
     fetch('/api/page-listing-optin',{method:'POST',headers:H(),body:JSON.stringify({optin:document.getElementById('lo_optin').checked, layers:{seo:true,aeo:true,geo:true}})}).then(function(r){return r.json();}).then(function(d){document.getElementById('lo_msg').textContent=d.success?('Saved: '+(d.optin?'listed':'private')):(d.error||'failed');});
   };
 }
 function wrap(){
   if(typeof window.renderBizPage==='function' && !window.__lo_wrapped){
     var orig=window.renderBizPage; window.__lo_wrapped=true;
     window.renderBizPage=function(){ var r=orig.apply(this,arguments); setTimeout(card,60); return r; };
   }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wrap);else wrap();
 var mo=new MutationObserver(wrap); mo.observe(document.body,{childList:true,subtree:true});
})();
