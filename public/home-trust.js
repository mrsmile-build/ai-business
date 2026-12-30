(function(){
 function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();}
 ready(function(){setTimeout(function(){
  var sec=null;
  document.querySelectorAll('section,div').forEach(function(el){if(!sec&&/testimonial/i.test(el.id+' '+el.className))sec=el;});
  if(!sec){document.querySelectorAll('h2,h3').forEach(function(h){if(!sec&&/testimonial/i.test(h.textContent))sec=h.closest('section')||h.parentElement;});}
  if(sec){var cards=sec.querySelectorAll('[class*=card],figure,blockquote,li');if(/loading/i.test(sec.textContent)||cards.length<3)sec.style.display='none';}
  document.querySelectorAll('*').forEach(function(el){if(el.children.length===0){var t=el.textContent.trim();var par=el.parentElement?el.parentElement.textContent:'';if(/Messages sent without you/i.test(par)&&el.children.length===0){var card=el.closest('div');if(card)card.style.display='none';}if(/Messages sent without you/i.test(t))el.textContent='of messages are sent by you, never by us';if(/^1 Place for every lead$/i.test(t))el.textContent='Every lead, enquiry and follow-up in one place';}});
  document.querySelectorAll('a,button').forEach(function(b){var t=b.textContent.trim();if(/Start Free, No Card/i.test(t)||/Create Free Account/i.test(t)||/Start a mission/i.test(t)||/Create free account/i.test(t))b.textContent='Start free';});
  var mem=null;document.querySelectorAll('details,div,section,p,h3,h4,summary').forEach(function(el){if(!mem&&/memory/i.test(el.textContent)&&/shared|pool|collective/i.test(el.textContent))mem=el;});
  if(mem){mem.querySelectorAll('p,div,span').forEach(function(x){if(/shared with everyone|help everyone|shared with other/i.test(x.textContent))x.textContent='The collective pool only re-uses public Google Maps listings (name, phone, address, website). Your messages, notes, customers and search history stay private to your account.';});}var p=document.createElement('p');p.style.cssText='font-size:13px;color:#94a3b8;margin:6px 0';p.textContent='Privacy in one sentence: the collective pool only re-uses public business listings already on Google Maps (name, phone, address, website) - never your messages, notes, customers or search history, which stay private to your account.';mem.appendChild(p);}
 },3500);});
})();
