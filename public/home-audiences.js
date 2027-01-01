(function(){
 function go(){
  if(document.getElementById('who-for'))return;
  var host=document.querySelector('main')||document.body;
  var anchor=null;
  document.querySelectorAll('h2').forEach(function(h){if(!anchor&&/pricing|plans|faq|frequently/i.test(h.textContent))anchor=h.closest('section')||h.parentElement;});
  var sec=document.createElement('section');sec.id='who-for';
  sec.style.cssText='max-width:1060px;margin:36px auto;padding:0 16px';
  var cards=[
   ['Freelancers & consultants','Proposals, agreements, invoices - and every client chat remembered.','/resources/how-to-get-your-first-paying-client-with-no-portfolio-and-no-reputation.html'],
   ['Salons, spas & service pros','Fill slots, collect reviews, bring quiet customers back.','/resources/business-visibility-check.html'],
   ['Shops & online sellers','Answer "how much?" so they buy; follow up so they return.','/resources/how-to-get-customers-on-whatsapp-in-nigeria.html'],
   ['Agencies & studios','Quotes that win, deposits that protect, clients that renew.','/resources/how-to-write-a-quotation-that-converts.html'],
   ['Wholesalers & suppliers','Price, MOQ, lead time, terms - in one reply. Reorders on reminder.','/resources/wholesale-customer-communication.html'],
   ['Startups & growing teams','One customer ledger across WhatsApp, email, DMs and calls.','/learn/customer-journey.html']
  ];
  var h='<h2 style="font-size:22px;margin:0 0 4px">Built for the way you sell</h2><p style="font-size:14px;color:#94a3b8;margin:0 0 14px">From solo freelancers to growing teams - if customers reach you by conversation, this keeps them.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">';
  cards.forEach(function(c){h+='<div style="background:#111c2e;border:1px solid #334155;border-radius:12px;padding:14px"><strong style="font-size:15px;color:#e2e8f0">'+c[0]+'</strong><p style="font-size:13px;color:#cbd5e1;margin:6px 0 8px">'+c[1]+'</p><a href="'+c[2]+'" style="font-size:13px;color:#60a5fa">See the playbook →</a></div>';});
  h+='</div><p style="margin:14px 0 0"><a href="/auth?signup=true" style="display:inline-block;background:#22c55e;color:#fff;padding:10px 16px;border-radius:8px;font-weight:700;text-decoration:none">Start free</a></p>';
  sec.innerHTML=h;
  if(anchor&&anchor.parentElement)anchor.parentElement.insertBefore(sec,anchor);else host.appendChild(sec);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,2500);});else setTimeout(go,2500);
})();
