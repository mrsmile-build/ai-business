(function(){
 if(location.search.indexOf('autoplay')<0)return;
 var cap=document.createElement('div');
 cap.style.cssText='position:fixed;top:0;left:0;right:0;z-index:9999;background:#1d4ed8;color:#fff;font:700 15px/1.4 system-ui,sans-serif;padding:10px 14px;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.4)';
 cap.textContent='Watch AI Business find customers - 30 seconds';
 document.body.appendChild(cap);
 function fill(){
  document.querySelectorAll('input,select').forEach(function(el){
   if(el.offsetParent===null)return;
   var ph=((el.placeholder||'')+' '+(el.id||'')).toLowerCase();
   if(el.tagName==='SELECT'){
    for(var i=0;i<el.options.length;i++){if(/spa|wellness/i.test(el.options[i].text)){el.selectedIndex=i;break;}}
    el.dispatchEvent(new Event('change'));
   }else if(!el.value){
    el.value=/city|area|location/.test(ph)?'Lagos':'Online visibility';
    el.dispatchEvent(new Event('input'));
   }
  });
 }
 function tapLead(){
  var el=document.querySelector('[onclick*="selectLead"],[onclick*="generate"],[onclick*="pickLead"],[onclick*="showProposal"],.lead-card,.lead');
  if(el&&el.offsetParent!==null){el.click();return true;}
  return false;
 }
 var stage=0,stageAt=Date.now(),t0=Date.now(),tapped={};
 var iv=setInterval(function(){
  if(Date.now()-t0>90000){clearInterval(iv);cap.textContent='Free to start - ai-business.com.ng';return;}
  var waited=Date.now()-stageAt;
  if(stage===0){
   fill();
   var b=document.querySelector('button[onclick^="startDemo"]');
   if(b&&b.offsetParent!==null){b.click();stage=1;stageAt=Date.now();cap.textContent='It searches real businesses near you...';}
  }else if(stage===1){
   var b3=document.getElementById('btn_step3');
   if(b3&&!b3.disabled&&b3.offsetParent!==null){b3.click();stage=2;stageAt=Date.now();cap.textContent='Tap a lead - a priced proposal writes itself';}
   else if(waited>4000&&!tapped[1]){tapped[1]=tapLead();}
  }else if(stage===2){
   var b4=document.getElementById('btn_step4');
   if(b4&&!b4.disabled&&b4.offsetParent!==null){b4.click();stage=3;stageAt=Date.now();cap.textContent='They book and pay a deposit - you approve everything';}
   else if(waited>4000&&!tapped[2]){tapped[2]=tapLead();}
  }else if(stage===3){
   if(waited>5000){clearInterval(iv);cap.textContent='Free to start - you send every message - ai-business.com.ng';}
  }
 },700);
})();
