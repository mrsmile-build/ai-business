(function(){
  function topBar(html){
    var b=document.createElement('div');
    b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#f59e0b;color:#0b1220;padding:10px 14px;font-size:14px;font-family:system-ui;display:flex;justify-content:space-between;align-items:center;gap:10px;box-shadow:0 2px 8px rgba(0,0,0,.35)';
    b.innerHTML=html;
    document.documentElement.style.paddingTop='46px';
    document.body.appendChild(b);
    return b;
  }
  var inApp=!!window.AIB_APP_VERSION;
  if(!inApp && /Android/i.test(navigator.userAgent) && !localStorage.getItem('aib_apk_bar_off')){
    var b=topBar('<span>📱 Prefer the real app? Get the Android APK (111 MB).</span>'+
      '<span style="display:flex;gap:8px;align-items:center">'+
      '<a href="/app.html" style="background:#0b1220;color:#f59e0b;padding:6px 12px;border-radius:7px;font-weight:700;text-decoration:none;white-space:nowrap">Get app</a>'+
      '<button onclick="localStorage.setItem(\'aib_apk_bar_off\',\'1\');this.parentNode.parentNode.remove();document.documentElement.style.paddingTop=\'0\';" style="background:none;border:0;color:#0b1220;font-size:18px;cursor:pointer;padding:0 4px">×</button></span>');
  }
  fetch('/version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(v){
    if(!v||!inApp) return;
    var mine=window.AIB_APP_VERSION||'1.0.0';
    if(v.current && v.current!==mine){
      topBar('<span>Update '+v.current+' is available</span>'+
        '<a href="'+v.downloadUrl+'" style="background:#0b1220;color:#f59e0b;padding:6px 12px;border-radius:7px;font-weight:700;text-decoration:none;white-space:nowrap">Get it</a>');
    }
  }).catch(function(){});
})();
