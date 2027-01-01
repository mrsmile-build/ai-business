(function(){
 function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();}
 ready(function(){setTimeout(function(){
  try{
   // 1) hide testimonial section until 3 real cards exist
   var sec=null;
   document.querySelectorAll('section,div').forEach(function(el){if(!sec&&/testimonial/i.test((el.id||'')+' '+(el.className||'')))sec=el;});
   if(!sec){document.querySelectorAll('h2,h3').forEach(function(h){if(!sec&&/what business owners say|testimonial/i.test(h.textContent))sec=h.closest('section')||h.parentElement;});}
   if(sec){var cards=sec.querySelectorAll('figure,blockquote,[class*="card"],[class*="testimonial"]');var txt=(sec.textContent||'').trim(); if(!txt||/loading/i.test(txt))sec.style.display='none'; else sec.style.display='';}
   // 2) kill placeholder stats
   document.querySelectorAll('*').forEach(function(el){
     if(el.children.length)return;
     var t=(el.textContent||'').trim();
     var par=el.parentElement?(el.parentElement.textContent||''):'';
     if(t==='0'&&/Messages sent without you/i.test(par)){var c=el.closest('div');if(c)c.style.display='none';}
     if(/Messages sent without you/i.test(t)){var c2=el.closest('div');if(c2)c2.style.display='none';}
     if(/^1$/.test(t)&&/Place for every lead/i.test(par)){el.textContent='1';}
     if(/Place for every lead/i.test(t)){el.textContent='place for every lead, enquiry and follow-up';}
   });
   // 3) one signup CTA wording
   document.querySelectorAll('a,button').forEach(function(b){
     var t=(b.textContent||'').trim();
     if(/^(Start Free( — No Card)?|Create Free Account →?|Create free account)$/i.test(t))b.textContent='Start free';
     else if(/^Start a mission/i.test(t))b.textContent='Start free with a mission';
   });
   // 4) memory FAQ privacy sentence
   document.querySelectorAll('details,div,p,li,span').forEach(function(el){
     if(el.children.length>2)return;
     var t=el.textContent||'';
     if(/Memory badge/i.test(t)&&/shared|everyone|help everyone/i.test(t)&&!/never your messages/i.test(t)){
       el.textContent='Memory badge: this business was found in a previous search, so its public listing is reused from the shared pool (name, phone, address, website only). Your messages, notes, customers and search history are never shared - they stay private to your account.';
     }
   });
  }catch(e){console.error('home-trust',e);}
 },3000);});
})();
