(function(){
 var STUDIO=[
  ['🎬 Auto-play demo (screen-record it)','/demo/?autoplay=1'],
  ['⬇️ Download 30s reel (no recording)','/tools/demo-reel.html'],
  ['🎙 Promo video with AI voice','/promo'],
  ['🎨 MockShot Studio (product images)','/admin/mockshot.html'],
  ['🎴 Quote & receipt cards','/tools/quote-card.html'],
  ['✍️ Post bank (10 ready posts)','/marketing/post-bank.html'],
  ['🔎 Demand Finder','/tools/demand-finder.html']
 ];
 var GROUPS=[
  ['🎯 Find & win customers',['Lead Finder','Follow-Up Assistant','Customers','Appointments']],
  ['💰 Money',['Invoice','Revenue','Subscription','Earn with Us']],
  ['🎬 Marketing studio',['Send a Demo']],
  ['🧭 Plan & build',['Growth Mission','Business Architect','AI Tools','AI Agents','My Business Page','Services & Experts','Proposal Generator','Agreement']],
  ['📊 Records & reminders',['Reports','Activity log','My Files','Your Assets','Reminders',"What's New"]],
  ['⚙️ Account & admin',['Dashboard','Profile','Settings','Help / Support','Feedback Inbox','Testimonials','Manage Blog','Early Access Votes','Service Requests','Public Demo','Logout']]
 ];
 var OLDHEAD=['OVERVIEW','MONEY','AI & AUTOMATION','ACCOUNT','GROW YOUR BUSINESS'];
 function norm(t){return (t||'').replace(/\s+/g,' ').trim();}
 function findRoot(){var lo=null;var els=document.querySelectorAll('a,button');for(var i=0;i<els.length;i++){if(/^Logout$/i.test(norm(els[i].textContent))){lo=els[i];break;}}if(!lo)return null;var n=lo;for(var k=0;k<8&&n;k++){if(n.querySelectorAll&&n.querySelectorAll('a,button').length>=10)return n;n=n.parentElement;}return lo.parentElement;}
 function rowOf(leaf){var p=leaf.parentElement;if(p&&norm(p.textContent)===norm(leaf.textContent))return p;return leaf;}
 function findLeaf(root,label){var els=root.querySelectorAll('a,button');var best=null;for(var i=0;i<els.length;i++){var el=els[i];if(el.getAttribute('data-mv'))continue;var t=norm(el.textContent);if(t===label||t.indexOf(label)===0){if(!best||t.length<norm(best.textContent).length)best=el;}}return best;}
 function hdr(txt){var h=document.createElement('div');h.textContent=txt;h.style.cssText='font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748b;font-weight:700;padding:10px 12px 4px';return h;}
 function organize(){
  var root=findRoot();if(!root||root.getAttribute('data-org'))return;
  root.setAttribute('data-org','1');
  var frag=document.createDocumentFragment();
  GROUPS.forEach(function(g){
   var box=document.createElement('div');box.appendChild(hdr(g[0]));
   var list=document.createElement('div');
   g[1].forEach(function(label){var leaf=findLeaf(root,label);if(!leaf)return;var row=rowOf(leaf);row.setAttribute('data-mv','1');list.appendChild(row);});
   if(g[0].indexOf('Marketing studio')>-1){STUDIO.forEach(function(s){var a=document.createElement('a');a.href=s[1];a.textContent=s[0];a.setAttribute('data-mv','1');a.style.cssText='display:block;padding:12px;color:#e2e8f0;text-decoration:none;font-size:15px';list.appendChild(a);});}
   if(list.children.length){box.appendChild(list);frag.appendChild(box);}
  });
  var lbox=document.createElement('div');lbox.appendChild(hdr('➕ More'));var llist=document.createElement('div');
  root.querySelectorAll('a,button').forEach(function(el){if(el.getAttribute('data-mv'))return;var t=norm(el.textContent);if(!t||t.length>44)return;var row=rowOf(el);if(row.getAttribute&&row.getAttribute('data-mv'))return;row.setAttribute('data-mv','1');llist.appendChild(row);});
  root.querySelectorAll('div,span,h3,h4,p').forEach(function(el){if(el.children.length)return;var t=norm(el.textContent).toUpperCase();if(OLDHEAD.indexOf(t)>-1)el.style.display='none';});
  if(llist.children.length){lbox.appendChild(llist);frag.appendChild(lbox);}
  root.appendChild(frag);
 }
 setInterval(function(){try{var r=findRoot();if(r&&!r.getAttribute('data-org'))organize();}catch(e){}},1500);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(organize,1200);});else setTimeout(organize,1200);
})();
