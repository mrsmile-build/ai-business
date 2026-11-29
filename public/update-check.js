(async function(){
  try{
    var r=await fetch('/version.json?t='+Date.now(),{cache:'no-store'});
    if(!r.ok) return;
    var v=await r.json();
    var mine=(window.AIB_APP_VERSION||'1.0.0');
    if(v.current && v.current !== mine){
      var bar=document.createElement('div');
      bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#f59e0b;color:#0b1220;padding:12px 16px;font-size:14px;font-family:system-ui;display:flex;justify-content:space-between;align-items:center;gap:12px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
      bar.innerHTML='<span>Update '+v.current+' is available</span>'+
        '<a href="'+v.downloadUrl+'" style="background:#0b1220;color:#f59e0b;padding:7px 14px;border-radius:7px;font-weight:700;text-decoration:none;white-space:nowrap">Get it</a>';
      document.body.appendChild(bar);
      document.body.style.paddingTop='52px';
    }
  }catch(e){}
})();
