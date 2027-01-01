(function(){
 function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();}
 ready(function(){setTimeout(function(){
  try{
   var sec=null;
   document.querySelectorAll('section,div').forEach(function(el){if(!sec&&/testimonial/i.test((el.id||'')+' '+(el.className||'')))sec=el;});
   if(!sec){document.querySelectorAll('h2,h3').forEach(function(h){if(!sec&&/what business owners say|testimonial/i.test(h.textContent))sec=h.closest('section')||h.parentElement;});}
   if(sec){var txt=(sec.textContent||'').trim();if(!txt||/loading/i.test(txt))sec.style.display='none';else sec.style.display='';}
   document.querySelectorAll('*').forEach(function(el){
     if(el.children.length)return;
     var t=(el.textContent||'').trim();
     var par=el.parentElement?(el.parentElement.textContent||''):'';
     if(t==='0'&&/Messages sent without you/i.test(par)){var c=el.closest('div');if(c)c.style.display='none';}
     if(/Messages sent without you/i.test(t)){var c2=el.closest('div');if(c2)c2.style.display='none';}
     if(/Place for every lead/i.test(t)){el.textContent='place for every lead, enquiry and follow-up';}
   });
   document.querySelectorAll('a,button').forEach(function(b){
     var t=(b.textContent||'').trim();
     if(/^(Start Free( — No Card)?|Create Free Account →?|Create free account)$/i.test(t))b.textContent='Start free';
     else if(/^Start a mission/i.test(t))b.textContent='Start free with a mission';
   });
   document.querySelectorAll('details').forEach(function(d){
     var sum=d.querySelector('summary');
     if(!sum||!/Memory badge/i.test(sum.textContent))return;
     var done=false;
     d.querySelectorAll('p,div,li,span').forEach(function(x){
       if(done||x.children.length)return;
       if(/shared|everyone|help everyone/i.test(x.textContent)){x.textContent='The Memory badge means this business appeared in an earlier search, so its public listing (name, phone, address, website only) is reused from the shared pool. Your messages, notes, customers and search history are never shared - they stay private to your account.';done=true;}
     });
     if(!done){var p=document.createElement('p');p.style.cssText='font-size:13px;color:#94a3b8;margin:6px 0';p.textContent='The Memory badge means this business appeared in an earlier search, so its public listing (name, phone, address, website only) is reused from the shared pool. Your messages, notes, customers and search history are never shared - they stay private to your account.';d.appendChild(p);}
   });
  }catch(e){console.error('home-trust',e);}
 },3000);});
})();
