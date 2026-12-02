(function(){
 function enhance(){
  var btns=document.querySelectorAll('button,a');
  for(var i=0;i<btns.length;i++){
   var b=btns[i];
   if(!/Save to Leads/.test(b.textContent||''))continue;
   var card=b;for(var k=0;k<6;k++){card=card.parentElement;if(card&&/fit/.test(card.textContent||''))break;}
   if(!card||card.dataset.ownerDone)continue;card.dataset.ownerDone='1';
   var t=card.querySelector('p,h3,h4');var name=t?(t.textContent||'').trim():'';if(!name)continue;
   var m=(card.textContent||'').match(/Lagos|Abuja|Port Harcourt|Ibadan|Kano|Enugu/);var city=m?m[0]:'';
   var row=document.createElement('div');row.style.cssText='margin-top:8px;display:flex;gap:6px;flex-wrap:wrap';
   row.innerHTML='<a href="/decision-makers.html?biz='+encodeURIComponent(name)+'&city='+encodeURIComponent(city)+'" style="background:#1e293b;color:#60a5fa;border:1px solid #334155;border-radius:7px;padding:6px 10px;font-size:11px;text-decoration:none">👤 Find the owner</a>'+
   '<a target="_blank" href="https://www.linkedin.com/search/results/people/?keywords='+encodeURIComponent(name+' owner founder')+'" style="background:#1e293b;color:#60a5fa;border:1px solid #334155;border-radius:7px;padding:6px 10px;font-size:11px;text-decoration:none">LinkedIn people</a>';
   card.appendChild(row);
  }
 }
 var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(enhance,400);}).observe(document.body,{childList:true,subtree:true});
 enhance();
})();
