(function(){
 function kill(){
  document.querySelectorAll('div,section,a,button,li,span,p,h1,h2,h3').forEach(function(el){
    var t=(el.textContent||'');
    if(/promo video|voiced promo|promo film/i.test(t) && t.length<200){ var card=el.closest('.card')||el; if(card&&card.parentElement) card.parentElement.removeChild(card); }
  });
  document.querySelectorAll('[onclick],a,button').forEach(function(el){
    var t=((el.textContent||'')+' '+(el.getAttribute('onclick')||''));
    if(/promo/i.test(t)){ if(el.parentElement) el.parentElement.removeChild(el); }
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kill);else kill();
 var mo=new MutationObserver(kill); mo.observe(document.body,{childList:true,subtree:true});
})();
