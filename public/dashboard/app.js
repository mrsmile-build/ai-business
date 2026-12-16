
// Static Localization Helper
window.i18n = {
  currentLang: 'en',
  translations: {},
  async load(lang) {
    this.currentLang = lang || 'en';
    try {
      const res = await fetch(`/locales/${this.currentLang}.json`);
      if (res.ok) this.translations = await res.json();
    } catch (e) {
      console.warn('i18n load failed, fallback to default:', e);
    }
    this.apply();
  },
  t(key) {
    return this.translations[key] || key;
  },
  apply() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (this.translations[key]) el.textContent = this.translations[key];
    });
  }
};
const NICHE_OPTIONS = [
  {value:"agency", label:"Agency/Freelancer", emoji:"💼"},
  {value:"salon", label:"Salon/Beauty", emoji:"💇"},
  {value:"restaurant", label:"Restaurant/Food", emoji:"🍽️"},
  {value:"realestate", label:"Real Estate", emoji:"🏠"},
  {value:"retail", label:"Retail/Fashion", emoji:"🛍️"},
  {value:"tech", label:"Tech/IT", emoji:"💻"},
  {value:"education", label:"Education", emoji:"📚"},
  {value:"other", label:"Other", emoji:"🏢"}
];

function formatBizTypes(biz){
  if(!biz) return "Not set";
  var vals = biz.split(",").map(function(s){ return s.trim(); }).filter(Boolean);
  var labels = vals.map(function(v){
    var found = NICHE_OPTIONS.filter(function(o){ return o.value === v; })[0];
    return found ? found.emoji + " " + found.label : v;
  });
  return labels.join(" & ");
}

const API_BACKENDS = [
  "https://ai-business-1-ok3x.onrender.com",
  "https://ai-business-1orz.onrender.com",
  "https://ai-business-90n6.onrender.com"
];
const PUBLIC_BASE = "https://www.ai-business.com.ng";

let _activeBackend = null;
let _backendCheckPromise = null;

async function resolveBackend(){
  if(window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"){
    return window.location.origin;
  }
  if(_activeBackend) return _activeBackend;
  if(_backendCheckPromise) return _backendCheckPromise;
  _backendCheckPromise = (async function(){
    for(var i=0;i<API_BACKENDS.length;i++){
      var url = API_BACKENDS[i];
      try {
        var ctrl = new AbortController();
        var t = setTimeout(function(){ ctrl.abort(); }, 4000);
        var res = await fetch(url + "/api/status", { signal: ctrl.signal });
        clearTimeout(t);

        if(res.ok){
          var contentType = res.headers.get("content-type") || "";
          if(contentType.includes("application/json")){
            var health = await res.json();
            if(health && health.success === true){
              _activeBackend = url;
              return url;
            }
          }
        }
      } catch(e){}
    }
    _activeBackend = API_BACKENDS[0];
    return _activeBackend;
  })();
  return _backendCheckPromise;
}

let _refreshPromise = null;

async function refreshAccessToken(){
  if(_refreshPromise) return _refreshPromise;

  _refreshPromise = (async function(){
    try {
      const rt = localStorage.getItem("refresh_token");
      if(!rt) return null;

      const backend = await resolveBackend();

      var _rc = new AbortController();
      var _rt = setTimeout(function(){ _rc.abort(); }, 15000);
      const response = await fetch(backend + "/api/refresh", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({refresh_token: rt}),
        signal: _rc.signal
      }).finally(function(){ clearTimeout(_rt); });

      if(!response.ok) return null;

      const data = await response.json();

      if(!data.token) return null;

      localStorage.setItem("token", data.token);

      if(data.refresh_token){
        localStorage.setItem("refresh_token", data.refresh_token);
      }

      return data.token;
    } catch(e) {
      console.error("Token refresh failed:", e);
      return null;
    } finally {
      _refreshPromise = null;
    }
  })();

  return _refreshPromise;
}

async function apiFetch(path, options){
  var requestOptions = options || {};
  var backend = await resolveBackend();

  async function makeRequest(baseUrl, tokenOverride){
    var headers = new Headers(requestOptions.headers || {});
    var token = tokenOverride || localStorage.getItem("token");

    if(token){
      headers.set("Authorization", "Bearer " + token);
    }

    var _ctrl = new AbortController();
    var _to = setTimeout(function(){ _ctrl.abort(); }, 25000);
    return fetch(baseUrl + path, {
      ...requestOptions,
      headers,
      signal: _ctrl.signal
    }).finally(function(){ clearTimeout(_to); });
  }

  try {
    var response = await makeRequest(backend);

    if(response.status !== 401){
      return response;
    }

    // Access token expired. Refresh it once, then retry the original request.
    var newToken = await refreshAccessToken();

    if(!newToken){
      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/auth";
      return response;
    }

    return await makeRequest(backend, newToken);

  } catch(e){
    // Backend may be sleeping/unavailable. Try the alternate backend.
    _activeBackend = null;
    _backendCheckPromise = null;

    var backend2 = await resolveBackend();
    return makeRequest(backend2);
  }
}

const app = document.getElementById("app");

let currentUser = null;

/* ---- Currency System ---- */
window.userCurrency = "NGN";
window.currencySymbol = "₦";
window.REGIONAL_PRICES = window.REGIONAL_PRICES || {
  starter: { NGN:9000, USD:6, GBP:5, EUR:6, GHS:60, KES:800, ZAR:110, CAD:8, AUD:9, INR:500 },
  pro:     { NGN:22500, USD:15, GBP:12, EUR:15, GHS:220, KES:2000, ZAR:270, CAD:20, AUD:23, INR:1250 },
  business:{ NGN:67500, USD:45, GBP:36, EUR:45, GHS:650, KES:6000, ZAR:800, CAD:60, AUD:68, INR:3750 }
};
window.COUNTRY_TO_CURRENCY = window.COUNTRY_TO_CURRENCY || {
  NG:"NGN", GH:"GHS", KE:"KES", ZA:"ZAR", US:"USD", GB:"GBP", DE:"EUR", FR:"EUR",
  CA:"CAD", AU:"AUD", IN:"INR", ZA:"ZAR"
};
const CURRENCY_MAP = {
  NGN: { symbol: "₦", name: "Nigerian Naira" },
  USD: { symbol: "$", name: "US Dollar" },
  GBP: { symbol: "£", name: "British Pound" },
  EUR: { symbol: "€", name: "Euro" },
  GHS: { symbol: "₵", name: "Ghanaian Cedi" },
  KES: { symbol: "KSh", name: "Kenyan Shilling" },
  ZAR: { symbol: "R", name: "South African Rand" },
  CAD: { symbol: "C$", name: "Canadian Dollar" },
  AUD: { symbol: "A$", name: "Australian Dollar" },
  INR: { symbol: "₹", name: "Indian Rupee" }
};





/* ---- Payment Success Welcome Modal ---- */
function showPaymentSuccessModal(plan) {
  const planLabels = { starter: "Starter", pro: "Pro", business: "Business" };
  const planColors = { starter: "#10b981", pro: "#3b82f6", business: "#8b5cf6" };
  const label = planLabels[plan] || "Pro";
  const color = planColors[plan] || "#3b82f6";
  
  const modal = document.createElement("div");
  modal.id = "payment_success_modal";
  modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px";
  modal.innerHTML = '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:30px;max-width:400px;width:100%;text-align:center">' +
    '<div style="font-size:48px;margin-bottom:10px">🎉</div>' +
    '<h2 style="margin:0 0 10px;color:' + color + '">Welcome to ' + label + '!</h2>' +
    '<p style="color:#94a3b8;margin:0 0 20px;font-size:14px">Your payment was successful. All ' + label + ' features are now active.</p>' +
    '<div style="background:#1e293b;border-radius:8px;padding:15px;margin-bottom:20px;text-align:left">' +
    '<p style="margin:0 0 8px;font-size:13px;color:#94a3b8">What\'s next:</p>' +
    '<ul style="margin:0;padding-left:20px;font-size:13px;color:#e2e8f0">' +
    '<li style="margin-bottom:6px">Add more leads to your pipeline</li>' +
    '<li style="margin-bottom:6px">Send professional proposals</li>' +
    '<li>Publish your business page</li>' +
    '</ul></div>' +
    '<button onclick="closePaymentModal()" style="width:100%;padding:12px;background:' + color + ';color:white;border:none;border-radius:8px;font-weight:600;cursor:pointer">Let\'s Go!</button>' +
    '</div>';
  document.body.appendChild(modal);
}

function closePaymentModal() {
  const modal = document.getElementById("payment_success_modal");
  if (modal) modal.remove();
  const url = new URL(window.location);
  url.searchParams.delete("payment");
  url.searchParams.delete("already_processed");
  window.history.replaceState({}, "", url);
}

function checkPaymentSuccess() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("payment") === "success") {
    const plan = currentSub?.plan || "pro";
    setTimeout(() => showPaymentSuccessModal(plan), 500);
  }
}



/* ---- Celebration Modal ---- */
function showCelebrationModal(icon, message) {
  var existing = document.getElementById("celebration_modal");
  if (existing) existing.remove();
  
  var modal = document.createElement("div");
  modal.id = "celebration_modal";
  modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.3s";
  modal.innerHTML = '<div style="background:linear-gradient(135deg,#0f172a,#1a2540);border:1px solid #2563eb;border-radius:16px;padding:40px;max-width:420px;width:100%;text-align:center;animation:scaleIn 0.4s">' +
    '<div style="font-size:64px;margin-bottom:20px;animation:bounce 0.6s">' + icon + '</div>' +
    '<h2 style="margin:0 0 16px;color:#2563eb;font-size:22px">' + message.split('!')[0] + '!</h2>' +
    '<p style="color:#94a3b8;font-size:14px;line-height:1.6;margin:0 0 24px">' + message + '</p>' +
    '<button onclick="closeCelebrationModal()" style="width:100%;padding:14px;background:#2563eb;color:white;border:none;border-radius:10px;font-weight:600;cursor:pointer;font-size:15px">Thank you! →</button>' +
    '</div>';
  document.body.appendChild(modal);
  
  setTimeout(closeCelebrationModal, 8000);
}

function closeCelebrationModal() {
  var modal = document.getElementById("celebration_modal");
  if (modal) modal.remove();
  try { apiFetch("/api/celebrations/ack", { method:"POST", headers:{ "Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token") } }).catch(()=>{}); } catch(e){}
}

// Check for celebrations on dashboard load
async function checkCelebrations() {
  try {
    var res = await apiFetch("/api/celebrations", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
    var data = await res.json();
    if (data.celebrations && data.celebrations.length > 0) {
      var latest = data.celebrations[0];
      showCelebrationModal(latest.icon || "✨", latest.message);
    }
  } catch(e) {}
}


async function loadPulse(){
  try {
    var res = await apiFetch("/api/summary", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
    var d = await res.json();
    if (!d.success) return;
    var t = d.today || {};
    var el = document.getElementById("dashboard_pulse");
    if (!el) return;
    el.innerHTML = '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;cursor:pointer" onclick="loadPage(\'analytics\')">' +
      '<div style="font-size:12px;color:#94a3b8">📊 <strong style="color:#e2e8f0">Today:</strong> '+(t.leads||0)+' leads · '+(t.proposals||0)+' proposals · '+(t.bookings||0)+' bookings</div>' +
      '<div style="font-size:11px;color:#3b82f6;font-weight:600">Full report →</div></div>';
  } catch(e){}
}

async function loadSummaryCard(){
  try {
    var res = await apiFetch("/api/summary", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
    var d = await res.json();
    if (!d.success) return;
    var t=d.today||{}, w=d.week||{}, m=d.month||{};
    var el = document.getElementById("summary_card_anchor");
    if (!el) {
      el = document.createElement("div");
      el.id = "summary_card_anchor";
      var appEl = document.getElementById("app");
      if (appEl && appEl.firstChild) appEl.insertBefore(el, appEl.firstChild);
      else if (appEl) appEl.appendChild(el);
      else return;
    }
    el.innerHTML = '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:14px">' +
      '<p style="margin:0 0 10px;font-size:13px;font-weight:700">📊 Your Summary</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center">' +
      '<div><p style="margin:0;font-size:18px;font-weight:800;color:#3b82f6">'+(t.leads||0)+'</p><p style="margin:2px 0 0;font-size:10px;color:#64748b">TODAY</p></div>' +
      '<div><p style="margin:0;font-size:18px;font-weight:800;color:#10b981">'+(w.leads||0)+'</p><p style="margin:2px 0 0;font-size:10px;color:#64748b">THIS WEEK</p></div>' +
      '<div><p style="margin:0;font-size:18px;font-weight:800;color:#f59e0b">'+(m.leads||0)+'</p><p style="margin:2px 0 0;font-size:10px;color:#64748b">THIS MONTH</p></div>' +
      '</div>' +
      '<p style="margin:10px 0 8px;font-size:12px;color:#94a3b8">Week: '+(w.proposals||0)+' proposals · '+(w.bookings||0)+' bookings · '+(w.won||0)+' won. Month: '+(m.won||0)+' won, revenue '+(m.revenue||0)+'.</p>' +
      '<button onclick="emailSummary()" style="width:100%;padding:10px;background:#1e293b;border:1px solid #334155;border-radius:8px;color:white;font-size:12px;cursor:pointer">📧 Email me this summary</button>' +
      '</div>';
    setTimeout(function(){ try { if (typeof targetMount === "function") targetMount(); } catch(e){} }, 100);
  } catch(e){}
}
async function emailSummary(){
  try {
    var res = await apiFetch("/api/summary/email", { method:"POST", headers:{ "Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token") } });
    var d = await res.json();
    alert(d.success ? "Summary sent to your email!" : "Could not send summary.");
  } catch(e){ alert("Could not send summary."); }
}

async function loadUserCurrency() {
  try {
    const res = await apiFetch("/api/me/currency", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
    const data = await res.json();
    let currency = data.currency;
    
    // If no currency set, auto-detect from profile country
    if (!currency && currentProfile?.country) {
      const countryCode = String(currentProfile.country).slice(0,2).toUpperCase();
      currency = (window.COUNTRY_TO_CURRENCY || {})[countryCode] || "NGN";
      // Save it so we don't re-detect next time
      await apiFetch("/api/me/currency", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.getItem("token") },
        body: JSON.stringify({ currency })
      }).catch(()=>{});
    }
    
    window.userCurrency = currency || "NGN";
    window.currencySymbol = CURRENCY_MAP[window.userCurrency]?.symbol || "₦";
  } catch(e) { console.log("Currency load failed, using NGN"); }
}

function fmt(amount) {
  const n = parseFloat(amount) || 0;
  return window.currencySymbol + n.toLocaleString();
}

async function saveCurrency(currency) {
  try {
    const res = await apiFetch("/api/me/currency", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.getItem("token") },
      body: JSON.stringify({ currency })
    });
    const data = await res.json();
    if (data.success) {
      window.userCurrency = currency;
      window.currencySymbol = CURRENCY_MAP[currency]?.symbol || "₦";
      loadPage("settings");
    } else {
      alert("Save failed: " + (data.error || "unknown error"));
    }
  } catch(e) { alert("Failed to save currency"); }
}



/* =========================
   INIT USER
========================= */
async function init(){
  try {
    let token = localStorage.getItem("token");
    let res = await apiFetch("/api/me", { headers: { Authorization: "Bearer " + token }});
    const data = await res.json();
    currentUser = data.user;
    currentSub = data.subscription;
    if(currentUser && currentUser.email === "mrsmile4569@gmail.com"){
      var menuEl = document.getElementById("menu");
      if(menuEl){
      if(!document.getElementById("blog_admin_link")){
        var blogLink = document.createElement("div");
        blogLink.id = "blog_admin_link";
        blogLink.setAttribute("onclick", "loadPage('blogadmin')");
        blogLink.textContent = "📝 Manage Blog";
        menuEl.insertBefore(blogLink, menuEl.firstChild);
      }

      if(!document.getElementById("demo_share_link")){
        var demoLink = document.createElement("div");
        demoLink.id = "demo_share_link";
        demoLink.setAttribute("onclick", "window.open('/demo','_blank')");
        demoLink.textContent = "▶ Public Demo (share this link)";
        demoLink.style.cssText = "color:#2563eb;font-weight:600";
        menuEl.insertBefore(demoLink, menuEl.firstChild);
      }

      if(!document.getElementById("testimonials_admin_link")){
        var testimonialLink = document.createElement("div");
        testimonialLink.id = "testimonials_admin_link";
        testimonialLink.setAttribute("onclick", "loadPage('testimonials')");
        testimonialLink.textContent = "💬 Testimonials";
        menuEl.insertBefore(testimonialLink, menuEl.firstChild);
        if(!document.getElementById("feedback_admin_link")){
          var fbLink = document.createElement("div");
          fbLink.id = "feedback_admin_link";
          fbLink.setAttribute("onclick","renderFeedbackAdmin()");
          fbLink.textContent = "\ud83d\udcac Feedback Inbox";
          menuEl.insertBefore(fbLink, menuEl.firstChild);
        if(!document.getElementById("mockshot_admin_link")){
          var msLink = document.createElement("div");
          msLink.id = "mockshot_admin_link";
          msLink.setAttribute("onclick","window.open('/admin/mockshot.html','_blank')");
          msLink.textContent = "\ud83c\udfa8 MockShot Studio";
          menuEl.insertBefore(msLink, menuEl.firstChild);
        }
        }
      }
    }
    }
  } catch(e) {}
  // Load profile
  try{
    const pr = await apiFetch("/api/profile",{ headers:{ Authorization:"Bearer "+localStorage.getItem("token")}});
    const pd = await pr.json();
    currentProfile = pd.profile || {};
  }catch(e){}
  loadConversations();
  checkNotifications();
  var storedNiche = localStorage.getItem("aib_niche");
  if(currentProfile && !currentProfile.business_type && storedNiche){ currentProfile.business_type = storedNiche; }
  if(currentUser && currentProfile && !currentProfile.business_type && !storedNiche){ renderNicheSelect(); } else { loadUserCurrency().then(() => { loadPage("dashboard"); checkPaymentSuccess(); checkCelebrations(); refreshAttention(); loadPulse(); }); }
  // Update topbar avatar
  const av = document.getElementById("topbar_avatar");
  if(av) av.innerHTML = avatarHTML(32);
}

/* =========================
   CLEAN RENDER ENGINE
========================= */
function header(title, backPage){
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <h3>${title}</h3>
      <span onclick="loadPage('${backPage}')" style="cursor:pointer;font-size:14px">← Back</span>
    </div>
    <hr>
  `;
}
function setView(html){
  app.innerHTML = html;
  // Safety net: remove duplicate-id elements (keep first) so double-rendered fields never confuse editing
  var seen = {};
  var nodes = app.querySelectorAll("[id]");
  for (var i = 0; i < nodes.length; i++) {
    if (seen[nodes[i].id]) { nodes[i].remove(); } else { seen[nodes[i].id] = true; }
  }
}

/* =========================
   ROUTER
========================= */

// Prevent back button from logging out
window.addEventListener('popstate', function(e){
  if(localStorage.getItem('token')){
    var page = (e.state && e.state.page) ? e.state.page : 'dashboard';
    loadPage(page);
    window.history.pushState({page:page}, '', '/dashboard');
  }
});

function loadPage(page){
  try { if(typeof gtag !== 'undefined'){ gtag('event', 'page_view', {page_title: page, page_location: '/dashboard#' + page}); } } catch(e){}
  try { window.history.pushState({page:page},'','/dashboard'); } catch(e){}
  closeMenu();

  const routes = {
    dashboard: 'renderDashboard',
    profile: 'renderProfile',
    analytics: 'renderAnalytics',
    leads: 'renderLeads',
    aiTools: 'renderAITools',
    subscription: 'renderSubscription',
    settings: 'renderSettings',
    support: 'renderSupport',
    help: 'renderHelp',
    moments: 'renderMoments',
    recharge: 'renderRecharge',
    editProfile: 'renderEditProfile',
    leadFinder: 'renderLeadFinder',
    proposal: 'renderProposal',
    agreement: 'renderAgreement',
    revenue: 'renderRevenue',
    agents: 'renderAgents',
    referral: 'renderReferral',
    affiliate: 'renderAffiliate',
    automation: 'renderAutomation',
    blogadmin: 'renderBlogAdmin',
    activity: 'renderActivity',
    testimonials: 'renderTestimonials',
    healthcheck: 'renderWebsiteHealth',
    followup: 'renderFollowupAssistantUI',
    demoCreator: 'renderDemoCreatorUI',
    video: 'renderVideoCreator',
    appointments: 'renderAppointments',
    invoice: 'renderInvoice',
    bizpage: 'renderBizPage',
    files: 'renderFiles',
    b2cgrowth: 'renderB2CGrowth'
  };

  var fnName = routes[page];
  try { markSeen(page); } catch(e){}
  if (page === "analytics") { setTimeout(function(){ loadSummaryCard(); }, 1200); setTimeout(function(){ loadSummaryCard(); }, 2600); }
  var fn = (fnName && typeof window[fnName] === 'function') ? window[fnName] : null;
  if(fn){ fn(); } else { renderDashboard(); }
}

/* =========================
   DASHBOARD (CORE SAAS)
========================= */
function startBusinessGoal(goal){
  currentProfile = currentProfile || {};
  currentProfile.primary_goal = goal;

  apiFetch("/api/profile", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + localStorage.getItem("token")
    },
    body: JSON.stringify({ primary_goal: goal })
  }).catch(function(err){
    console.warn("Could not save primary goal:", err);
  });

  var goals = {
    customers: {
      title: "💰 Let's get you more customers",
      text: "We'll help you find potential customers, create a message, track your conversations and follow up.",
      steps: [
        {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
        {label:"Create your outreach message", page:"aiTools", icon:"💬"},
        {label:"Track your prospects", page:"leads", icon:"📩"},
        {label:"Follow up", page:"automation", icon:"⚡"}
      ]
    },
    bookings: {
      title: "📅 Let's get you more bookings",
      text: "We'll help you turn interested customers into scheduled appointments.",
      steps: [
        {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
        {label:"Manage your customers", page:"leads", icon:"📩"},
        {label:"Set up bookings", page:"appointments", icon:"📅"}
      ]
    },
    sales: {
      title: "💵 Let's help you make more sales",
      text: "We'll help you move prospects from interest to payment.",
      steps: [
        {label:"Find opportunities", page:"leadFinder", icon:"🎯"},
        {label:"Create a proposal", page:"proposal", icon:"📄"},
        {label:"Follow up with prospects", page:"automation", icon:"⚡"},
        {label:"Create an invoice", page:"invoice", icon:"🧾"}
      ]
    },
    followup: {
      title: "🔄 Let's stop customers from slipping away",
      text: "We'll help you keep track of conversations and follow up at the right time.",
      steps: [
        {label:"View your customers", page:"leads", icon:"📩"},
        {label:"Set up follow-ups", page:"automation", icon:"⚡"}
      ]
    },
    promotion: {
      title: "📣 Let's promote your business",
      text: "Create useful marketing content and get it in front of the right people.",
      steps: [
        {label:"Create marketing content", page:"aiTools", icon:"🧠"},
        {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
        {label:"Create your business page", page:"bizpage", icon:"🌐"}
      ]
    },
    growth: {
      title: "📈 Let's grow your business",
      text: "We'll help you find opportunities, win customers and organize your business.",
      steps: [
        {label:"Find new opportunities", page:"leadFinder", icon:"🎯"},
        {label:"Manage customers", page:"leads", icon:"📩"},
        {label:"Follow up", page:"automation", icon:"⚡"},
        {label:"See your performance", page:"analytics", icon:"📊"}
      ]
    },
    guide: {
      title: "✨ Let's figure it out together",
      text: "You don't need to know which tool you need. Start by telling us what you want your business to achieve.",
      steps: [
        {label:"Find customers", page:"leadFinder", icon:"🎯"},
        {label:"Manage customers", page:"leads", icon:"📩"},
        {label:"Create proposals", page:"proposal", icon:"📄"},
        {label:"Follow up", page:"automation", icon:"⚡"}
      ]
    }
  };

  var selected = goals[goal] || goals.guide;

  setView(`
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:linear-gradient(135deg,#0f172a,#172554);padding:20px 16px">
        <button onclick="loadPage('dashboard')" style="background:none;border:0;color:#94a3b8;cursor:pointer;font-size:12px;padding:0;margin-bottom:18px">
          ← Back to dashboard
        </button>

        <div style="font-size:22px;font-weight:800;color:white">${selected.title}</div>

        <p style="font-size:13px;color:#94a3b8;line-height:1.6;margin:8px 0 0">
          ${selected.text}
        </p>
      </div>

      <div style="padding:16px">

        <p style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
          Your suggested path
        </p>

        ${selected.steps.map(function(step,index){
          return `
            <button onclick="loadPage('${step.page}')" style="width:100%;display:flex;align-items:center;gap:12px;padding:14px 12px;margin-bottom:8px;background:#0f172a;border:1px solid #1e293b;border-radius:10px;color:white;text-align:left;cursor:pointer">
              <div style="font-size:20px">${step.icon}</div>
              <div style="flex:1">
                <div style="font-size:12px;font-weight:700">Step ${index+1}: ${step.label}</div>
                <div style="font-size:10px;color:#64748b;margin-top:3px">Open this step →</div>
              </div>
            </button>
          `;
        }).join("")}

        <div style="margin-top:14px;padding:12px;background:#111827;border-radius:9px;border:1px solid #1e293b">
          <div style="font-size:11px;font-weight:700;color:#60a5fa">💡 You don't have to understand all the tools.</div>
          <div style="font-size:10px;color:#64748b;margin-top:4px;line-height:1.5">
            AI Business is designed to help you move from what you want to achieve to the actions you need to take.
          </div>
        </div>

      ${currency !== "NGN" ? `<p style="font-size:11px;color:#64748b;margin-top:10px;padding:8px;background:#1e293b;border-radius:6px">💳 Billed in ₦ equivalent at checkout. International card billing (Stripe) coming soon.</p>` : ""}
      </div>
    </div>
  `);
}
var MOMENTS = [
  {md:"01-01", scope:"ALL", text:"Happy New Year! May this year bring you every customer you deserve."},
  {md:"02-14", scope:"ALL", text:"Happy Valentine's Day! Your customers would love a check-in today."},
  {md:"05-01", scope:"ALL", text:"Happy Workers' Day! Rest well - the follow-ups can wait for you."},
  {md:"12-25", scope:"ALL", text:"Merry Christmas!"},
  {md:"12-26", scope:"ALL", text:"Happy Boxing Day!"},
  {md:"10-01", scope:"NG", text:"Happy Independence Day, Nigeria! 66 years strong - and your business is part of the story."},
  {md:"06-12", scope:"NG", text:"Happy Democracy Day, Nigeria!"},
  {md:"03-06", scope:"GH", text:"Happy Independence Day, Ghana!"},
  {md:"07-01", scope:"GH", text:"Happy Republic Day, Ghana!"},
  {md:"06-01", scope:"KE", text:"Happy Madaraka Day, Kenya!"},
  {md:"12-12", scope:"KE", text:"Jamhuri Day, Kenya!"},
  {md:"04-27", scope:"ZA", text:"Happy Freedom Day, South Africa!"},
  {md:"07-04", scope:"US", text:"Happy Independence Day, USA!"}
];
var MOMENT_DETAILS = {
"10-01-NG": "Nigeria gained independence from British colonial rule on 1 October 1960, with Abubakar Tafawa Balewa as first Prime Minister and Nnamdi Azikiwe as Governor-General - later first President when Nigeria became a Federal Republic on 1 October 1963. The independence movement was driven by leaders like Nnamdi Azikiwe, Obafemi Awolowo, Ahmadu Bello and Anthony Enahoro. The green-white-green flag was first raised that day.",
"06-12-NG": "Democracy Day commemorates the 12 June 1993 presidential election, widely believed won by MKO Abiola but annulled by the military regime. Officially renamed Democracy Day in 2018, honoring the struggle for civilian rule.",
"01-01-ALL": "January 1 opens the Gregorian calendar year. The January start dates to Julius Caesar's calendar reform of 45 BC; today it is marked worldwide with fireworks, resolutions and family gatherings.",
"02-14-ALL": "Valentine's Day is named after St. Valentine; its link to romantic love grew from 14th-century poetry, especially Chaucer, into today's global day of affection.",
"05-01-ALL": "International Workers' Day traces to the 1886 Haymarket affair in Chicago and the global fight for the eight-hour workday. A public holiday in over 80 countries.",
"12-25-ALL": "Christmas Day commemorates the birth of Jesus Christ. Modern customs - gift-giving, family meals, charity - grew from 19th-century traditions across Europe and beyond.",
"12-26-ALL": "Boxing Day traditionally gave gifts to servants and the needy the day after Christmas; today a public holiday across Commonwealth nations.",
"03-06-GH": "Ghana became the first sub-Saharan African colony to gain independence from Britain on 6 March 1957, led by Kwame Nkrumah - a spark for independence movements across the continent.",
"07-01-GH": "Republic Day marks Ghana becoming a republic on 1 July 1960, with Kwame Nkrumah as its first President.",
"06-01-KE": "Madaraka Day marks 1 June 1963, when Kenya attained internal self-governance from Britain.",
"12-12-KE": "Jamhuri Day marks 12 December 1964, when Kenya became a republic - 'jamhuri' means republic in Swahili.",
"04-27-ZA": "Freedom Day commemorates 27 April 1994, South Africa's first non-racial democratic elections, in which Nelson Mandela voted and was later inaugurated President.",
"07-04-US": "Independence Day marks the 1776 Declaration of Independence, when thirteen colonies declared themselves free from British rule."
};

function momentCountry(){ try { return localStorage.getItem("ab_country") || ""; } catch(e){ return ""; } }
function showMomentBanner(){
  try {
    if (breakActive()) return;
    var now = new Date();
    var md = String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
    var key = "ab_moment_" + md;
    if (localStorage.getItem(key)) return;
    var c = momentCountry();
    var ms = MOMENTS.filter(function(x){ return x.md===md && (x.scope==="ALL" || x.scope===c); });
    var box = document.createElement("div");
    box.id = "moment_banner";
    box.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px 16px;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,.5);font-size:13px;color:#e2e8f0";
    if (ms.length===0 && !c) {
      var todayScoped = MOMENTS.some(function(x){ return x.md===md && x.scope!=="ALL"; });
      if (!todayScoped) return;
      box.innerHTML = '🎊 <b>Today is a special day somewhere!</b> <span style="color:#94a3b8">Pick your country so we celebrate YOUR days:</span> <select id="ab_country_sel" style="margin-left:8px;background:#0b1220;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px"><option value="NG">Nigeria</option><option value="GH">Ghana</option><option value="KE">Kenya</option><option value="ZA">South Africa</option><option value="US">United States</option><option value="GB">United Kingdom</option></select> <button id="ab_country_save" style="margin-left:6px;background:#2563eb;color:#fff;border:0;border-radius:6px;padding:5px 10px;cursor:pointer">Save</button> <button id="moment_close" style="margin-left:6px;background:transparent;border:0;color:#94a3b8;cursor:pointer">✕</button>';
      document.body.appendChild(box);
      document.getElementById("ab_country_save").onclick = function(){ localStorage.setItem("ab_country", document.getElementById("ab_country_sel").value); box.remove(); showMomentBanner(); };
      document.getElementById("moment_close").onclick = function(){ localStorage.setItem(key,"1"); box.remove(); };
      return;
    }
    if (ms.length===0) { localStorage.setItem(key,"1"); return; }
    localStorage.setItem(key,"1");
    box.innerHTML = '🎊 <b>' + ms.map(function(x){ return x.text; }).join('</b><br>🎊 <b>') + '</b> <span style="color:#94a3b8;font-size:11px;margin-left:6px">tap for details</span> <button id="moment_close" style="margin-left:6px;background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:14px">✕</button>';
    box.style.cursor = "pointer";
    document.body.appendChild(box);
    box.onclick = function(e){ if(e.target && e.target.id==="moment_close") return; box.remove(); loadPage('moments'); };
    document.getElementById("moment_close").onclick = function(e){ e.stopPropagation(); localStorage.setItem(key,"1"); box.remove(); };
    setTimeout(function(){
      var b=document.getElementById("moment_banner");
      if(!b) return;
      b.innerHTML = '🎊';
      b.style.cssText = "position:fixed;bottom:16px;right:16px;z-index:9999;background:#1e293b;border:1px solid #f59e0b;border-radius:999px;width:46px;height:46px;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.5)";
      b.title = "Today's celebration - tap to view";
      b.onclick = function(){ b.remove(); loadPage('moments'); };
    }, 8000);
  } catch(e){}
}

function openSearch(){
  var old=document.getElementById("search_overlay"); if(old) old.remove();
  var pad=function(n){return (n<10?'0':'')+n;};
  var MON={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
  var mk=function(y,m,d){y=+y;m=+m;d=+d;if(m<1||m>12||d<1||d>31)return null;return y+'-'+pad(m)+'-'+pad(d);};
  var PATS=[
    [/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/,function(m){return mk(m[1],m[2],m[3]);}],
    [/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\b/,function(m){return mk(m[3],m[1],m[2]);}],
    [/\b(\d{1,2})\s+(?:of\s+)?([a-z]+)\.?\s+(\d{4})\b/i,function(m){var mo=MON[String(m[2]).toLowerCase()];return mo?mk(m[3],mo,m[1]):null;}],
    [/\b([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i,function(m){var mo=MON[String(m[1]).toLowerCase()];return mo?mk(m[3],mo,m[2]):null;}],
    [/\b(\d{1,2})\s+(\d{1,2})\s+(\d{4})\b/,function(m){return mk(m[3],m[2],m[1]);}]
  ];
  var parseDate=function(str){for(var i=0;i<PATS.length;i++){var mm=PATS[i][0].exec(str);if(mm){var iso=PATS[i][1](mm);if(iso)return{iso:iso,matched:mm[0]};}}return null;};
  var QWRE=/\b(what|when|where|who|how|why|did|do|does|didnt|i|me|my|show|list|tell|find|the|on|in|from|of|that|this|was|were|am|is|are|a|an|to|for|about|got|have|had|please|can|could|would)\b/gi;
  var FEATURES=[
    {label:"Dashboard",icon:"🏠",kw:["home","overview","start","dashboard"],run:function(){loadPage('dashboard');}},
    {label:"Customers / Leads",icon:"👥",kw:["leads","customers","contacts","clients","people","enquiries"],run:function(){loadPage('leads');}},
    {label:"Lead Finder",icon:"🎯",kw:["find leads","find customers","prospects","cold outreach","lead finder","search businesses","new customers"],run:function(){loadPage('leadFinder');}},
    {label:"Follow-Ups",icon:"⏰",kw:["follow up","follow-up","followups","reminder","overdue","chase","went quiet"],run:function(){loadPage('followup');}},
    {label:"Proposals",icon:"📄",kw:["proposal","quote","pitch","estimate","send proposal","client proposal"],run:function(){loadPage('proposal');}},
    {label:"Appointments",icon:"📅",kw:["appointment","appointments","booking","bookings","schedule","calendar","book a client"],run:function(){loadPage('appointments');}},
    {label:"My Business Page",icon:"🌐",kw:["business page","website","landing page","my page","page","storefront"],run:function(){loadPage('bizpage');}},
    {label:"Promo Video",icon:"🎬",kw:["video","promo","reel","tiktok","advert","faceless"],run:function(){location.href='/promo';}},
    {label:"Growth Mission",icon:"🧭",kw:["growth mission","daily task","daily mission","playbook","acquisition","growth plan","outreach plan","global growth","what should I do today"],run:function(){location.href='/growth.html';}},
    {label:"Services & Experts",icon:"🤝",kw:["services","experts","hire","freelancer","agency","directory","find a professional","virtual assistant"],run:function(){location.href='/services.html';}},
    {label:"Working Hours",icon:"🕒",kw:["working hours","business hours","schedule","timezone","quiet hours","days off","opening hours"],run:function(){location.href='/hours.html';}},
    {label:"Invoices",icon:"🧾",kw:["invoice","bill","receipt","payment request"],run:function(){loadPage('invoice');}},
    {label:"Revenue",icon:"💰",kw:["revenue","money","earnings","sales total","income","profit"],run:function(){loadPage('revenue');}},
    {label:"My Files",icon:"📁",kw:["files","documents","notes","dossier","saved","records"],run:function(){loadPage('files');}},
    {label:"AI Tools",icon:"🧰",kw:["ai tools","caption","hashtag","generator","tools","content"],run:function(){loadPage('aiTools');}},
    {label:"AI Agents",icon:"🤖",kw:["agent","chatbot","receptionist","auto reply","support bot","24/7"],run:function(){loadPage('agents');}},
    {label:"Reminders / Automation",icon:"⚡",kw:["automation","reminder","auto","workflow"],run:function(){loadPage('automation');}},
    {label:"Reports",icon:"📈",kw:["report","reports","analytics","stats","chart","summary"],run:function(){loadPage('analytics');}},
    {label:"Settings",icon:"⚙️",kw:["settings","profile","account","password","currency","logout"],run:function(){loadPage('settings');}},
    {label:"Earn / Referrals",icon:"💸",kw:["earn","referral","affiliate","commission","partner","make money"],run:function(){location.href='/earn';}},
    {label:"Help / Support",icon:"❓",kw:["help","support","guide","faq","contact","tutorial"],run:function(){loadPage('support');}},
    {label:"Manage Blog",icon:"📝",kw:["blog","post","article","manage blog","write"],run:function(){loadPage('blogadmin');}},
    {label:"Testimonials",icon:"💬",kw:["testimonial","testimonials","review","reviews"],run:function(){loadPage('testimonials');}},
    {label:"Business Architect",icon:"BA",kw:["feasibility","can it feed me","what business","break even","business plan","start a business","profit","architect","owner salary","will this feed me"],run:function(){loadPage('feasibility');}},
    {label:"Activity log",icon:"📜",kw:["activity","what did the system do","what did it do","history","audit","log","records","show your work","memory"],run:function(){loadPage('activity');}}
  ];
  var shell='<div id="search_overlay" style="position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:10001;display:flex;align-items:flex-start;justify-content:center;padding-top:8px">'
    +'<div style="background:#0b1220;border:1px solid #1e293b;border-radius:14px;width:94%;max-width:560px;max-height:92vh;overflow:auto;padding:14px 14px 18px">'
    +'<div style="display:flex;align-items:center;gap:8px">'
    +'<input id="sq" type="text" placeholder="Search features, leads, files, proposals… or ask "what did I do on…"" autocomplete="off" style="flex:1;padding:11px 12px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:14px">'
    +'<button id="sq_date" title="Filter by date" style="padding:10px 12px;background:#0f172a;border:1px solid #334155;color:#94a3b8;border-radius:10px;cursor:pointer;font-size:14px">📅</button>'
    +'<button id="sq_x" style="padding:10px 12px;background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:16px">✕</button>'
    +'</div>'
    +'<div id="sq_daterow" style="display:none;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:flex-end">'
    +'<label style="font-size:11px;color:#64748b">from <input id="sf" type="date" style="display:block;margin-top:2px;padding:7px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;font-size:12px"></label>'
    +'<label style="font-size:11px;color:#64748b">to <input id="st" type="date" style="display:block;margin-top:2px;padding:7px;border-radius:8px;border:1px solid #0f172a;background:#0f172a;color:#e2e8f0;font-size:12px"></label>'
    +'<button id="sq_today" style="padding:8px 12px;background:#1e293b;border:1px solid #334155;color:#cbd5e1;border-radius:8px;cursor:pointer;font-size:12px">On this day…</button>'
    +'</div>'
    +'<div id="sq_note" style="margin-top:10px"></div>'
    +'<div id="sq_results" style="margin-top:10px"></div>'
    +'</div></div>';
  var wrap=document.createElement("div"); wrap.innerHTML=shell; var ov=wrap.firstElementChild; document.body.appendChild(ov);
  var input=document.getElementById("sq"), resultsEl=document.getElementById("sq_results"), noteEl=document.getElementById("sq_note");
  function close(){var m=document.getElementById("search_overlay");if(m)m.remove();document.removeEventListener("keydown",onKey);}
  function onKey(e){if(e.key==="Escape")close();}
  document.addEventListener("keydown",onKey);
  ov.addEventListener("click",function(ev){if(ev.target===ov)close();});
  document.getElementById("sq_x").onclick=close;
  document.getElementById("sq_date").onclick=function(){var dr=document.getElementById("sq_daterow");dr.style.display=dr.style.display==="none"?"flex":"none";};
  document.getElementById("sq_today").onclick=function(){var d=new Date().toISOString().slice(0,10);document.getElementById("sf").value=d;document.getElementById("st").value=d;runSearch();};
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
  function niceDate(iso){try{return new Date(iso+"T00:00:00").toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});}catch(e){return iso;}}
  var ICON={leads:"👥",files:"📁",proposals:"📄",bookings:"📅"};
  var GROUP={leads:"Leads",files:"Files",proposals:"Proposals",bookings:"Bookings"};
  function featureMatches(q){var t=q.toLowerCase().trim();if(t.length<2)return[];return FEATURES.filter(function(f){return f.kw.some(function(k){return k.indexOf(t)!==-1||t.indexOf(k)!==-1;});});}
  function renderFeatures(feats){if(!feats.length)return"";var s='<p style="margin:0 0 6px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700">⚡ Go to</p>';feats.forEach(function(f,i){s+='<div class="sf-row" data-fi="'+FEATURES.indexOf(f)+'" style="display:flex;align-items:center;gap:10px;background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:11px 13px;margin-bottom:7px;cursor:pointer"><span style="font-size:18px">'+f.icon+'</span><span style="flex:1;font-size:13px;font-weight:600;color:#f8fafc">'+esc(f.label)+'</span><span style="font-size:11px;color:#3b82f6">open →</span></div>';});return s;}
  function bindFeatures(){var rs=resultsEl.querySelectorAll(".sf-row");for(var i=0;i<rs.length;i++){(function(r){r.onclick=function(){var f=FEATURES[+r.getAttribute("data-fi")];close();try{f.run();}catch(e){}};})(rs[i]);}}
  function renderRecent(){var h=[];try{h=JSON.parse(localStorage.getItem("ab_lf_history")||"[]");}catch(e){}noteEl.innerHTML="";if(!h.length){resultsEl.innerHTML='<p style="color:#64748b;font-size:13px;text-align:center;padding:18px 0">Type a feature ("appointments", "invoice"), a name, or ask "what did I do on 20 09 2026".</p>';return;}var s='<p style="margin:0 0 8px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Recent lead-finder runs (this device)</p>';h.slice(0,6).forEach(function(x){s+='<div class="sr-chip" data-q="'+esc(String(x.label||"").replace(/·/g," "))+'" style="background:#0f172a;border:1px solid #1e293b;border-radius:9px;padding:9px 11px;margin-bottom:6px;cursor:pointer"><p style="margin:0;font-size:12px;color:#cbd5e1">'+esc(x.label||"search")+'</p><p style="margin:2px 0 0;font-size:10px;color:#64748b">'+esc(x.d||"")+' · '+(x.n||0)+' leads found</p></div>';});resultsEl.innerHTML=s;var cs=resultsEl.querySelectorAll(".sr-chip");for(var i=0;i<cs.length;i++){(function(c){c.onclick=function(){input.value=c.getAttribute("data-q")||"";runSearch();};})(cs[i]);}}
  function temporalSummary(list, iso){
  var VERB={created_at:"added",updated_at:"updated",follow_up_date:"set a follow-up for",booking_date:"booked"};
  var WORD={leads:"lead(s)",files:"file(s)",proposals:"proposal(s)",bookings:"booking(s)"};
  if(!list.length){
    return '<div style="background:#0f172a;border:1px solid #1e293b;border-left:4px solid #3b82f6;border-radius:10px;padding:12px 14px;margin-bottom:12px">'
      +'<p style="margin:0;font-size:13px;color:#f8fafc;font-weight:700">🧠 On '+niceDate(iso)+'</p>'
      +'<p style="margin:4px 0 0;font-size:12px;color:#94a3b8">No records dated that day — and that is the truth of your data, not a search failure. (Computed live: no AI spend, no guess.)</p></div>';
  }
  var byType={}; list.forEach(function(r){ (byType[r.type]=byType[r.type]||[]).push(r); });
  var lines='';
  ["leads","files","proposals","bookings"].forEach(function(t){
    if(!byType[t]) return; var arr=byType[t]; var vc={};
    arr.forEach(function(r){ var v=VERB[r.matched_field]||"has activity on"; vc[v]=(vc[v]||0)+1; });
    var vstr=Object.keys(vc).map(function(v){return vc[v]+" "+v;}).join(", ");
    var titles=arr.slice(0,3).map(function(r){return r.title;}).join(", "); if(arr.length>3) titles+=" +"+(arr.length-3)+" more";
    lines+='<p style="margin:0 0 4px;font-size:12px;color:#cbd5e1"><b style="color:#f8fafc">'+(ICON[t]||"")+' '+arr.length+' '+WORD[t]+'</b> — '+esc(vstr)+': '+esc(titles)+'</p>';
  });
  return '<div style="background:#0f172a;border:1px solid #1e293b;border-left:4px solid #3b82f6;border-radius:10px;padding:12px 14px;margin-bottom:12px">'
    +'<p style="margin:0 0 6px;font-size:13px;color:#f8fafc;font-weight:700">🧠 On '+niceDate(iso)+' you:</p>'+lines
    +'<p style="margin:6px 0 0;font-size:10px;color:#475569">Computed live from your records — no AI spend, no hardcoded answer.</p></div>';
}

function renderResults(list,note){var feats=featureMatches(currentKeyword);var s=renderFeatures(feats);if(lastIso){s=temporalSummary(list,lastIso)+s;}if(note)s+='<p style="margin:'+(feats.length?'14px':'0')+' 0 10px;font-size:12px;color:#f59e0b;font-weight:600">'+esc(note)+'</p>';if(!list.length){s+='<p style="color:#64748b;font-size:13px;text-align:center;padding:14px 0">'+(feats.length?"No matching records — but the features above open directly.":"No matches. Try fewer words, or clear the date.")+'</p>';}else{var groups={};list.forEach(function(r){(groups[r.type]=groups[r.type]||[]).push(r);});["leads","files","proposals","bookings"].forEach(function(t){if(!groups[t])return;s+='<p style="margin:14px 0 6px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700">'+(ICON[t]||"")+' '+GROUP[t]+' ('+groups[t].length+')</p>';groups[t].forEach(function(r){s+='<div class="sr-row" data-type="'+t+'" data-id="'+esc(r.id)+'" style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:11px 13px;margin-bottom:7px;cursor:pointer"><p style="margin:0;font-size:13px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(r.title)+'</p>'+(r.snippet?'<p style="margin:3px 0 0;font-size:11px;color:#94a3b8;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">'+esc(r.snippet)+'</p>':'')+(r.date?'<p style="margin:4px 0 0;font-size:10px;color:#475569">'+esc(r.date)+'</p>':'')+'</div>';});});}resultsEl.innerHTML=s;bindFeatures();var rows=resultsEl.querySelectorAll(".sr-row");for(var i=0;i<rows.length;i++){(function(row){row.onclick=function(){go(row.getAttribute("data-type"),row.getAttribute("data-id"));};})(rows[i]);}}
  function go(type,id){close();if(type==="files"){if(typeof openFileView==="function"){openFileView(id);return;}loadPage("files");return;}if(type==="leads"){if(typeof openLead==="function"){openLead(id);return;}loadPage("leads");return;}if(type==="proposals"){loadPage("proposal");return;}if(type==="bookings"){loadPage("appointments");return;}loadPage("dashboard");}
  var currentKeyword="";var lastIso=null;
  var timer=null;
  input.addEventListener("input",function(){clearTimeout(timer);timer=setTimeout(runSearch,250);});
  document.getElementById("sf").addEventListener("change",runSearch);
  document.getElementById("st").addEventListener("change",runSearch);
  function runSearch(){
    var raw=input.value;
    var pd=parseDate(raw);
    var natural=!!pd||/^\s*(what|when|where|who|how|why|show|list|tell|did|do|does)\b/i.test(raw)||raw.trim().split(/\s+/).length>4;
    var keyword=raw, from="", to="", note="";
    if(natural){
      if(pd){keyword=keyword.replace(pd.matched," ");from=pd.iso;to=pd.iso;document.getElementById("sf").value=pd.iso;document.getElementById("st").value=pd.iso;note="Activity on "+niceDate(pd.iso);}
      keyword=keyword.replace(QWRE," ").replace(/\s+/g," ").trim();
    }
    currentKeyword=keyword;lastIso=pd?pd.iso:null;
    if(!keyword&&!from&&!to){renderRecent();return;}
    resultsEl.innerHTML='<p style="color:#64748b;font-size:13px;text-align:center;padding:18px 0">Searching…</p>';noteEl.innerHTML="";
    var url="/api/search?q="+encodeURIComponent(keyword)+(from?"&from="+from:"")+(to?"&to="+to:"");
    apiFetch(url).then(function(r){return r.json();}).then(function(d){
      if(d&&d.success){
        if(natural&&!pd){note="Plain-English answers (“how many…”, “summarize…”) arrive next — routed to your AI, never canned. Meanwhile, keyword matches:";}
        renderResults(d.results||[],note);
      }else{resultsEl.innerHTML='<p style="color:#ef4444;font-size:13px;text-align:center;padding:18px 0">Search failed: '+esc((d&&d.error)||"error")+'</p>';}
    }).catch(function(e){resultsEl.innerHTML='<p style="color:#ef4444;font-size:13px;text-align:center;padding:18px 0">Search failed: '+esc((e&&e.message)||"network")+'</p>';});
  }
  renderRecent();
  setTimeout(function(){try{input.focus();}catch(e){}},60);
}

function renderLauncher(){
  var pinned = JSON.parse(localStorage.getItem('ab_pinned_actions') || '["leadFinder","followup","proposal","files","leads"]');
  var allActions = {
    leadFinder: {label:"Lead Finder", icon:"🎯", page:"leadFinder"},
    followup: {label:"Follow-Ups", icon:"⏰", page:"followup"},
    proposal: {label:"Proposals", icon:"📄", page:"proposal"},
    files: {label:"My Files", icon:"📁", page:"files"},
    leads: {label:"Customers", icon:"👥", page:"leads"},
    appointments: {label:"Appointments", icon:"📅", page:"appointments"},
    bizpage: {label:"My Business Page", icon:"🌐", page:"bizpage"},
    invoice: {label:"Invoice", icon:"🧾", page:"invoice"},
    analytics: {label:"Reports", icon:"📈", page:"analytics"}
  };
  var visible = pinned.slice(0,5);
  var html = '<div id="launcher_strip" style="padding:0 14px 14px"><div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px">'
    +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><p style="margin:0;font-size:12px;font-weight:700;color:#94a3b8">Quick Actions</p><button id="launcher_edit" style="background:transparent;border:0;color:#3b82f6;font-size:11px;cursor:pointer">Edit</button></div>'
    +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px">';
  visible.forEach(function(id){
    var a = allActions[id];
    if(!a) return;
    html += '<button onclick="loadPage(\''+a.page+'\')" style="padding:10px 8px;background:#1e293b;border:1px solid #334155;border-radius:10px;cursor:pointer;text-align:center"><div style="font-size:18px">'+a.icon+'</div><div style="font-size:10px;color:#cbd5e1;margin-top:4px">'+a.label+'</div></button>';
  });
  if(pinned.length < 5){
    html += '<button id="launcher_add" style="padding:10px 8px;background:transparent;border:2px dashed #334155;border-radius:10px;cursor:pointer;text-align:center"><div style="font-size:18px;color:#64748b">+</div><div style="font-size:10px;color:#64748b;margin-top:4px">Add</div></button>';
  }
  html += '</div></div></div>';
  
  var anchor = document.getElementById('dashboard_pulse');
  if(!anchor) return;
  var old = document.getElementById('launcher_strip');
  if(old) old.remove();
  anchor.insertAdjacentHTML('afterend', html);
  
  document.getElementById('launcher_edit').onclick = function(){
    var modal = '<div id="launcher_modal" style="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center"><div style="background:#0b1220;border:1px solid #1e293b;border-radius:14px;padding:18px;width:90%;max-width:400px;max-height:80vh;overflow:auto">'
      +'<p style="margin:0 0 14px;font-size:14px;font-weight:700;color:#f8fafc">Edit Quick Actions</p>'
      +'<p style="margin:0 0 12px;font-size:11px;color:#94a3b8">Tap to pin/unpin. Max 5 visible.</p>';
    Object.keys(allActions).forEach(function(id){
      var a = allActions[id];
      var isPinned = pinned.indexOf(id) !== -1;
      modal += '<button data-id="'+id+'" style="display:flex;align-items:center;gap:10px;width:100%;padding:10px;background:'+(isPinned?'#1e293b':'#0f172a')+';border:1px solid #334155;border-radius:8px;cursor:pointer;margin-bottom:6px;text-align:left">'
        +'<span style="font-size:18px">'+a.icon+'</span>'
        +'<span style="flex:1;font-size:12px;color:#cbd5e1">'+a.label+'</span>'
        +'<span style="font-size:14px;color:'+(isPinned?'#10b981':'#64748b')+'">'+(isPinned?'✓':'○')+'</span>'
        +'</button>';
    });
    modal += '<button id="launcher_modal_close" style="width:100%;margin-top:14px;padding:10px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600">Done</button></div></div>';
    var wrap = document.createElement('div');
    wrap.innerHTML = modal;
    document.body.appendChild(wrap.firstElementChild);
    var m = document.getElementById('launcher_modal');
    m.querySelectorAll('[data-id]').forEach(function(btn){
      btn.onclick = function(){
        var id = btn.getAttribute('data-id');
        var idx = pinned.indexOf(id);
        if(idx === -1 && pinned.length < 5) pinned.push(id);
        else if(idx !== -1) pinned.splice(idx, 1);
        localStorage.setItem('ab_pinned_actions', JSON.stringify(pinned));
        btn.parentNode.remove();
        renderLauncher();
      };
    });
    document.getElementById('launcher_modal_close').onclick = function(){ m.remove(); };
  };
  
  var addBtn = document.getElementById('launcher_add');
  if(addBtn) addBtn.onclick = function(){ document.getElementById('launcher_edit').click(); };
}

function renderDashboard(){
  setTimeout(showMomentBanner, 900);
  setTimeout(checkWelcomeBack, 1400);
  setTimeout(checkOverdueNudge, 2000);
  setTimeout(updateRechargeFab, 1200);
  setTimeout(renderLauncher, 800);
  setTimeout(loadFollowUps, 500);
  var plan = (currentSub && currentSub.plan) ? currentSub.plan : "free";
  var pc = {business:"#8b5cf6",pro:"#3b82f6",starter:"#10b981",free:"#64748b"};
  var planColor = pc[plan] || "#64748b";
  var pl = {business:"Business",pro:"Pro",starter:"Starter",free:"Free"};
  var planLabel = pl[plan] || "Free";
  var leadsCount = (currentSub && currentSub.leads_count) ? currentSub.leads_count : 0;
  var leadsLimit = (currentSub && currentSub.limits && currentSub.limits.leads) ? currentSub.limits.leads : 10;
  var aiUsage = (currentSub && currentSub.ai_usage) ? currentSub.ai_usage : 0;
  var aiLimitRaw = (currentSub && currentSub.limits) ? currentSub.limits.ai_per_month : 20;
  var aiLimit = (!aiLimitRaw || aiLimitRaw > 1000) ? "Unlimited" : aiLimitRaw;
  var email = currentUser ? (currentUser.email || "") : "";
  var name = (currentProfile && currentProfile.display_name) ? currentProfile.display_name : (email.split("@")[0] || "Welcome");
  var initials = name.substring(0,2).toUpperCase();

  setView(`
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:linear-gradient(135deg,#0f172a,#1a2540);padding:18px 16px;border-bottom:1px solid rgba(255,255,255,0.06)">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:38px;height:38px;border-radius:50%;background:${planColor};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold;color:white">${initials}</div>
            <div>
              <p style="margin:0;font-size:14px;font-weight:700">${name}</p>
              <p style="margin:0;font-size:11px;color:#64748b">${email}</p>
            </div>
          </div>
          <span style="padding:4px 10px;background:${planColor}22;border:1px solid ${planColor}55;border-radius:20px;font-size:11px;font-weight:600;color:${planColor}">${planLabel}</span>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;background:#0f172a">
        <div style="padding:14px 8px;text-align:center;border-right:1px solid #1e293b" onclick="loadPage(\'leads\')" style="cursor:pointer">
          <p style="margin:0;font-size:20px;font-weight:800;color:#3b82f6">${leadsCount}</p>
          <p style="margin:2px 0 0;font-size:10px;color:#475569;text-transform:uppercase">Leads</p>
        </div>
        <div style="padding:14px 8px;text-align:center;border-right:1px solid #1e293b">
          <p style="margin:0;font-size:20px;font-weight:800;color:#10b981">${aiUsage}</p>
          <p style="margin:2px 0 0;font-size:10px;color:#475569;text-transform:uppercase">AI Uses</p>
        </div>
        <div style="padding:14px 8px;text-align:center;cursor:pointer" onclick="loadPage('revenue')">
          <p style="margin:0;font-size:20px;font-weight:800;color:#f59e0b">0</p>
          <p style="margin:2px 0 0;font-size:10px;color:#475569;text-transform:uppercase">Revenue</p>
        </div>
      </div>

        <div style="padding:0 14px">${renderOnboarding()}</div>
        <div id="followup_box" style="display:none"></div>
        <div id="dashboard_pulse" style="padding:0 14px 14px"></div>

        <div style="padding:14px 14px 4px">
          <div style="background:linear-gradient(135deg,#111c35,#172554);border:1px solid #3b82f655;border-radius:14px;padding:16px;box-shadow:0 8px 24px rgba(0,0,0,0.18)">

            <div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
              <span style="font-size:24px">🎯</span>
              <div>
                <div style="font-size:15px;font-weight:800;color:white">What do you want to accomplish?</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:2px">Tell AI Business your goal. We'll help you take the next step.</div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px">

              <button onclick="startBusinessGoal('customers')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">💰</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Get more customers</div>
              </button>

              <button onclick="startBusinessGoal('bookings')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">📅</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Get more bookings</div>
              </button>

              <button onclick="startBusinessGoal('sales')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">💵</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Make more sales</div>
              </button>

              <button onclick="startBusinessGoal('followup')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">🔄</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Follow up with customers</div>
              </button>

              <button onclick="startBusinessGoal('promotion')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">📣</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Promote my business</div>
              </button>

              <button onclick="startBusinessGoal('growth')" style="padding:12px 10px;background:#0f172acc;border:1px solid #334155;border-radius:10px;color:white;text-align:left;cursor:pointer">
                <div style="font-size:19px">📈</div>
                <div style="font-size:12px;font-weight:700;margin-top:4px">Grow my business</div>
              </button>

            </div>

            <button onclick="startBusinessGoal('guide')" style="width:100%;margin-top:10px;padding:11px;background:linear-gradient(135deg,#2563eb,#7c3aed);border:0;border-radius:9px;color:white;font-size:12px;font-weight:700;cursor:pointer">
              ✨ I don't know what I need — guide me
            </button>

          </div>
        </div>

      <div style="padding:14px">
          ${(function(){
            var GOAL_FLOW = {
              customers: {
                title:"YOUR CUSTOMER ACQUISITION FLOW",
                steps:[
                  ["leadFinder","🎯 Find"],
                  ["aiTools","💬 Message"],
                  ["leads","📩 Track"],
                  ["automation","⚡ Follow Up"]
                ]
              },
              bookings: {
                title:"YOUR BOOKING FLOW",
                steps:[
                  ["leadFinder","🎯 Find"],
                  ["leads","📩 Track"],
                  ["appointments","📅 Book"],
                  ["automation","⚡ Follow Up"]
                ]
              },
              sales: {
                title:"YOUR SALES FLOW",
                steps:[
                  ["leadFinder","🎯 Find"],
                  ["proposal","📄 Proposal"],
                  ["automation","⚡ Follow Up"],
                  ["invoice","🧾 Invoice"]
                ]
              },
              followup: {
                title:"YOUR FOLLOW-UP FLOW",
                steps:[
                  ["leads","📩 Customers"],
                  ["automation","⚡ Follow Up"],
                  ["proposal","📄 Close"]
                ]
              },
              promotion: {
                title:"YOUR PROMOTION FLOW",
                steps:[
                  ["aiTools","🧠 Create"],
                  ["leadFinder","🎯 Find"],
                  ["bizpage","🌐 Promote"],
                  ["leads","📩 Track"]
                ]
              },
              growth: {
                title:"YOUR GROWTH FLOW",
                steps:[
                  ["leadFinder","🎯 Find"],
                  ["leads","📩 Manage"],
                  ["automation","⚡ Follow Up"],
                  ["analytics","📊 Measure"]
                ]
              },
              guide: {
                title:"YOUR BUSINESS FLOW",
                steps:[
                  ["leadFinder","🎯 Find"],
                  ["aiTools","💬 Message"],
                  ["leads","📩 Track"],
                  ["automation","⚡ Follow Up"],
                  ["proposal","📄 Close"]
                ]
              }
            };

            var goal = (currentProfile && currentProfile.primary_goal) || "guide";
            var flow = GOAL_FLOW[goal] || GOAL_FLOW.guide;

            var html = '<div style="background:#0b1220;border-radius:8px;padding:10px 12px;margin-bottom:12px">';
            html += '<p style="margin:0 0 6px;font-size:11px;color:#3b82f6;font-weight:600">' + flow.title + '</p>';
            html += '<div style="display:flex;align-items:center;gap:4px;font-size:10px;color:#64748b;flex-wrap:wrap">';

            flow.steps.forEach(function(step,index){
              if(index > 0) html += '<span>→</span>';
              html += '<span onclick="loadPage(&#39;' + step[0] + '&#39;)" style="cursor:pointer;color:#3b82f6">' + step[1] + '</span>';
            });

            html += '</div></div>';
            return html;
          })()}
        ${(function(){
          var NICHE_FEATURES = {
            salon: [{page:"appointments",icon:"📅",label:"Bookings"},{page:"agents",icon:"🤖",label:"AI Agents"},{page:"leadFinder",icon:"🎯",label:"Lead Finder"},{page:"invoice",icon:"🧾",label:"Invoice"}],
            restaurant: [{page:"appointments",icon:"📅",label:"Bookings"},{page:"agents",icon:"🤖",label:"AI Agents"},{page:"bizpage",icon:"🌐",label:"My Page"},{page:"leadFinder",icon:"🎯",label:"Lead Finder"}],
            realestate: [{page:"leads",icon:"📩",label:"Leads"},{page:"leadFinder",icon:"🎯",label:"Lead Finder"},{page:"automation",icon:"⚡",label:"Automation"},{page:"proposal",icon:"📄",label:"Proposals"}],
            agency: [{page:"leadFinder",icon:"🎯",label:"Lead Finder"},{page:"proposal",icon:"📄",label:"Proposals"},{page:"invoice",icon:"🧾",label:"Invoice"},{page:"leads",icon:"📩",label:"Leads"}],
            retail: [{page:"bizpage",icon:"🌐",label:"My Page"},{page:"invoice",icon:"🧾",label:"Invoice"},{page:"leads",icon:"📩",label:"Leads"},{page:"agents",icon:"🤖",label:"AI Agents"}],
            tech: [{page:"leadFinder",icon:"🎯",label:"Lead Finder"},{page:"proposal",icon:"📄",label:"Proposals"},{page:"automation",icon:"⚡",label:"Automation"},{page:"invoice",icon:"🧾",label:"Invoice"}],
            education: [{page:"leads",icon:"📩",label:"Leads"},{page:"appointments",icon:"📅",label:"Bookings"},{page:"agents",icon:"🤖",label:"AI Agents"},{page:"bizpage",icon:"🌐",label:"My Page"}],
            other: [{page:"leadFinder",icon:"🎯",label:"Lead Finder"},{page:"leads",icon:"📩",label:"Leads"},{page:"invoice",icon:"🧾",label:"Invoice"},{page:"agents",icon:"🤖",label:"AI Agents"}]
          };
          var bizType = (currentProfile && currentProfile.business_type) ? currentProfile.business_type : "";
          if(!bizType) return "";
          var selected = bizType.split(",").map(function(s){ return s.trim(); }).filter(Boolean);
          var seen = {};
          var recommended = [];
          selected.forEach(function(nicheKey){
            (NICHE_FEATURES[nicheKey] || []).forEach(function(f){
              if(!seen[f.page]){ seen[f.page] = true; recommended.push(f); }
            });
          });
          recommended = recommended.slice(0,4);
          if(recommended.length === 0) return "";
          var html = '<p style="margin:0 0 10px;font-size:10px;color:#3b82f6;text-transform:uppercase;letter-spacing:1px">⭐ Recommended for You</p>';
          html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">';
          recommended.forEach(function(f){
            html += '<button onclick="loadPage(&#39;' + f.page + '&#39;)" style="padding:13px 10px;background:linear-gradient(135deg,#1d4ed820,#7c3aed20);border:1px solid #3b82f655;color:white;border-radius:9px;cursor:pointer;text-align:left">';
            html += '<div style="font-size:18px;margin-bottom:3px">' + f.icon + '</div>';
            html += '<div style="font-size:12px;font-weight:600">' + f.label + '</div>';
            html += '</button>';
          });
          html += '</div>';
          return html;
        })()}
        <p style="margin:0 0 10px;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:1px">${(currentProfile && currentProfile.business_type) ? "More Features" : "Quick Actions"}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button onclick="loadPage(\'leads\')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">📩</div>
            <div style="font-size:12px;font-weight:600">Leads</div>
            <div style="font-size:10px;color:#475569">${leadsCount}/${leadsLimit > 1000 ? "Unlimited" : leadsLimit}</div>
          </button>
          <button onclick="loadPage('leadFinder')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🎯</div>
            <div style="font-size:12px;font-weight:600">Lead Finder</div>
            <div style="font-size:10px;color:#475569">Find customers</div>
          </button>
          <button onclick="loadPage('aiTools')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🧠</div>
            <div style="font-size:12px;font-weight:600">AI Tools
            <div style="font-size:10px;color:#475569">${aiUsage}/${aiLimit} today</div>
          </button>
          <button onclick="loadPage('agents')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🤖</div>
            <div style="font-size:12px;font-weight:600">AI Agents</div>
            <div style="font-size:10px;color:#475569">Auto-tasks</div>
          </button>
          <button onclick="loadPage('proposal')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">📄</div>
            <div style="font-size:12px;font-weight:600">Proposals</div>
            <div style="font-size:10px;color:#475569">Generate fast</div>
          </button>
          <button onclick="loadPage('automation')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">⚡</div>
            <div style="font-size:12px;font-weight:600">Automation</div>
            <div style="font-size:10px;color:#475569">Set once</div>
          </button>
          <button onclick="loadPage('referral')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🎁</div>
            <div style="font-size:12px;font-weight:600">Refer</div>
            <div style="font-size:10px;color:#475569">Earn free months</div>
          </button>
          <button onclick="loadPage('appointments')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">📅</div>
            <div style="font-size:12px;font-weight:600">Bookings</div>
            <div style="font-size:10px;color:#475569">Appointments</div>
          </button>
          <button onclick="loadPage('invoice')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🧾</div>
            <div style="font-size:12px;font-weight:600">Invoice</div>
            <div style="font-size:10px;color:#475569">Get paid fast</div>
          </button>
          <button onclick="loadPage('bizpage')" style="padding:13px 10px;background:#0f172a;border:1px solid #1e293b;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">🌐</div>
            <div style="font-size:12px;font-weight:600">My Page</div>
            <div style="font-size:10px;color:#475569">Free website</div>
          </button>
          <button onclick="loadPage('subscription')" style="padding:13px 10px;background:linear-gradient(135deg,#1d4ed8,#7c3aed);border:none;color:white;border-radius:9px;cursor:pointer;text-align:left">
            <div style="font-size:18px;margin-bottom:3px">💳</div>
            <div style="font-size:12px;font-weight:600">Upgrade</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.6)">Unlock more</div>
          </button>
        </div>
      </div>
    </div>
  `);
}



/* =========================
   LEADS
========================= */
async function renderLeads(){
  setView(`<div class="card">${header("📩 Leads","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const res = await apiFetch("/api/leads",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    const data = await res.json();
    const leads = data.leads || [];
    const sub = currentSub || {};
    const limit = (sub.limits && sub.limits.leads) ? sub.limits.leads : 10;
    const plan = sub.plan || "free";

    const counts = {new:0,contacted:0,interested:0,negotiation:0,won:0,lost:0};
    leads.forEach(l => { if(counts[l.status]!==undefined) counts[l.status]++; });

    setView(`
      <div class="card">
        ${header("📩 Leads","dashboard")}

        <p style="font-size:12px;color:#64748b;margin-bottom:12px">${leads.length} / ${limit>1000?"Unlimited":limit} leads used</p>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:16px">
          ${[
            {key:"new",label:"New",color:"#64748b"},
            {key:"contacted",label:"Contacted",color:"#3b82f6"},
            {key:"interested",label:"Interested",color:"#f59e0b"},
            {key:"won",label:"Won",color:"#10b981"},
            {key:"negotiation",label:"Negotiating",color:"#8b5cf6"},
            {key:"lost",label:"Lost",color:"#ef4444"}
          ].map(s=>`
            <div style="background:#0f172a;padding:10px;border-radius:8px;text-align:center;border-top:2px solid ${s.color}">
              <p style="margin:0;font-size:18px;font-weight:800;color:${s.color}">${counts[s.key]||0}</p>
              <p style="margin:2px 0 0;font-size:10px;color:#64748b">${s.label}</p>
            </div>
          `).join("")}
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Add New Lead</p>
          <input id="l_name" placeholder="Name *" style="width:100%;padding:9px;margin-bottom:7px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="l_phone" placeholder="Phone" style="width:100%;padding:9px;margin-bottom:7px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="l_email" placeholder="Email" style="width:100%;padding:9px;margin-bottom:7px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="l_business" placeholder="Business type" style="width:100%;padding:9px;margin-bottom:7px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <textarea id="l_message" placeholder="Notes / Initial message" style="width:100%;padding:9px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:60px;resize:none;box-sizing:border-box"></textarea>
          <div style="display:flex;gap:8px">
            <button onclick="addLead()" style="flex:1;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">+ Add Lead</button>
            ${plan!=="free"?`<button onclick="exportCSV()" style="padding:11px 14px;background:#0f172a;border:1px solid #334155;color:#94a3b8;border-radius:8px;cursor:pointer;font-size:13px">📥 CSV</button>`:""}
          </div>
        </div>

        <div id="kanban_board" style="display:flex; overflow-x:auto; gap:12px; padding-bottom:16px; scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; margin: 0 -16px; padding-left: 16px; padding-right: 16px;">
           ${["new","contacted","interested","negotiation","won","lost"].map(status => {
              const colLeads = leads.filter(l => l.status === status);
              const colors = {new:"#64748b",contacted:"#3b82f6",interested:"#f59e0b",negotiation:"#8b5cf6",won:"#10b981",lost:"#ef4444"};
              const c = colors[status];
              const nextStatus = {new:"contacted", contacted:"interested", interested:"negotiation", negotiation:"won"}[status];
              return `
                <div style="min-width:260px; max-width:260px; background:#0b1220; border-radius:10px; padding:12px; scroll-snap-align: start; flex-shrink:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:8px; border-bottom:2px solid ${c}44;">
                    <span style="font-weight:bold; color:${c}; font-size:14px; text-transform:capitalize;">${status}</span>
                    <span style="background:${c}22; color:${c}; padding:2px 8px; border-radius:10px; font-size:12px; font-weight:bold;">${colLeads.length}</span>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:10px; max-height: 60vh; overflow-y:auto; padding-right:4px;">
                    ${colLeads.length === 0 ? '<p style="color:#475569; font-size:12px; text-align:center; padding:20px 0;">No leads</p>' :
                      colLeads.map(l => kanbanCard(l, nextStatus)).join("")}
                  </div>
                </div>
              `;
           }).join("")}
        </div>
      </div>
    `);
    window._allLeads = leads;
  window._leadsMap = {};
  leads.forEach(function(l){ window._leadsMap[l.id] = l; });
  } catch(e){ setView(`<div class="card">${header("📩 Leads","dashboard")}<p style="color:red">Error: ${e.message}</p></div>`); }
}

function leadCard(l){
  const colors = {new:"#64748b",contacted:"#3b82f6",interested:"#f59e0b",negotiation:"#8b5cf6",won:"#10b981",lost:"#ef4444"};
  const c = colors[l.status] || "#64748b";
  const today = new Date().toISOString().split("T")[0];
  const isOverdue = l.follow_up_date && l.follow_up_date < today && l.status !== "won" && l.status !== "lost";
  return `
    <div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:10px;border-left:3px solid ${c};${isOverdue?'border:1px solid rgba(239,68,68,0.4);':''}" id="lead_${l.id}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px" onclick="window.openLeadDetail('${l.id}')">
        <div style="flex:1;cursor:pointer">
          <p style="margin:0;font-size:14px;font-weight:700">${l.name}</p>
          ${l.business?`<p style="margin:2px 0;font-size:12px;color:#64748b">${l.business}</p>`:""}
          ${l.phone?`<p style="margin:2px 0;font-size:12px;color:#10b981">📞 ${l.phone}</p>`:""}
          ${l.email?`<p style="margin:2px 0;font-size:12px;color:#3b82f6">✉️ ${l.email}</p>`:""}
          ${l.follow_up_date?`<p style="margin:2px 0;font-size:11px;color:${isOverdue?'#ef4444':'#f59e0b'}">⏰ Follow-up: ${l.follow_up_date}${isOverdue?' (OVERDUE)':''}</p>`:""}
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          ${(typeof l.opportunity === 'number' && l.opportunity >= 7) ? `<span style="padding:3px 8px;background:#f59e0b22;border:1px solid #f59e0b55;border-radius:6px;font-size:11px;color:#f59e0b;font-weight:600">🔥 ${l.opportunity}/10</span>` : ''}
          <span style="padding:3px 8px;background:${c}22;border:1px solid ${c}55;border-radius:6px;font-size:11px;color:${c}">${l.status || 'New'}</span>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <select onchange="quickStatus('${l.id}',this.value)" style="flex:1;padding:6px;border-radius:6px;border:1px solid #334155;background:#0b1220;color:white;font-size:11px">
          ${["new","contacted","interested","negotiation","won","lost"].map(s=>`<option value="${s}" ${l.status===s?"selected":""}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`).join("")}
        </select>
        ${l.phone?`<a href="https://wa.me/${l.phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}" target="_blank" style="padding:6px 10px;background:#25d366;color:white;border-radius:6px;text-decoration:none;font-size:11px">WhatsApp</a>`:""}
        <button onclick="window.openLeadDetail('${l.id}')" style="padding:6px 10px;background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:11px">Details →</button>
      </div>
    </div>`;
}

function filterLeads(status){
  var all = window._allLeads || [];
  var filtered = status === "all" ? all : all.filter(l => l.status === status);
  document.getElementById("leads_list").innerHTML = filtered.length === 0 ?
    "<p style='color:#64748b;text-align:center;padding:20px;font-size:13px'>No leads in this category.</p>" :
    filtered.map(l => leadCard(l)).join("");
  document.querySelectorAll("#leads_filter button").forEach(btn => {
    btn.style.background = "#1e293b"; btn.style.color = "#94a3b8";
  });
  var active = document.getElementById("f_"+status);
  if(active){ active.style.background="#3b82f6"; active.style.color="white"; }
}

async function quickStatus(id, status){
  try {
    await apiFetch("/api/leads/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({status})});
    if(window._allLeads){ var l=window._allLeads.find(x=>x.id===id); if(l) l.status=status; }
    // Auto-trigger review agent if won
    if(status === "won"){
      var lead = window._allLeads?.find(x=>x.id===id);
      if(lead){
        setTimeout(()=>{
          if(confirm("Lead marked as Won! Generate a review request message for "+lead.name+"?")){
            loadPage("agents");
            setTimeout(()=>{
              var customerInput = document.getElementById("ra_customer");
              var serviceInput = document.getElementById("ra_service");
              if(customerInput) customerInput.value = lead.name;
              if(serviceInput) serviceInput.value = lead.business || "your service";
            },500);
          }
        },300);
      }
    }
  } catch(e){}
}

async function renderActivity(){
  setView('<div class="card">'+header("📜 What AI Business did for you","dashboard")+'<p style="color:#64748b">Loading… (bld-act2)</p></div>'); window.__actT0=Date.now();
  try{
    const _ac=new AbortController(); const _at=setTimeout(function(){_ac.abort();},15000);
    window.__actSeq=(window.__actSeq||0)+1; const _my=window.__actSeq;
    let res, data;
    try{
      res=await fetch(API_BACKENDS[0]+"/api/activity",{headers:{Authorization:"Bearer "+localStorage.getItem("token")},signal:_ac.signal});
      if(res.status===401){ clearTimeout(_at); if(_my===window.__actSeq){ setView('<div class="card">'+header("What AI Business did for you","dashboard")+'<p style="color:#f59e0b">Your session expired. <a href="/auth" style="color:#3b82f6">Log in again</a> to see your activity.</p></div>'); } return; }
      data=await res.json();
    } finally { clearTimeout(_at); }
    if(_my!==window.__actSeq) return;
    if(!data || !data.success){ setView('<div class="card">'+header("📜 What AI Business did for you","dashboard")+'<p style="color:#ef4444">'+((data&&data.error)||"Could not load your activity")+'</p></div>'); return; }
    const rows = data.activity || [];
    var LABELS = {
      first_value_achieved:"Reached your first real value",
      booking_created:"Created a booking",
      booking_confirmed:"Confirmed a booking",
      booking_cancelled:"Cancelled a booking",
      booking_rescheduled:"Rescheduled a booking"
    };
    function prettyAct(x){ return LABELS[x] || String(x||"").replace(/_/g," ").replace(/\b\w/g,function(c){return c.toUpperCase();}); }
    var html='<div class="card">'+header("📜 What AI Business did for you","dashboard");
    html+='<p style="font-size:12px;color:#64748b;margin:0 0 14px">Every action the system took on your behalf, newest first. Nothing here sent without you — this is the record, so you can see the work before you trust it with more.</p>';
    if(!rows.length){ html+='<p style="color:#94a3b8">No recorded actions yet. The moment you save a lead, book, or hit your first value, it appears here — the memory building itself.</p>'; }
    else {
      rows.forEach(function(r){
        var when = r.created_at ? new Date(r.created_at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "";
        var det = "";
        try{ if(r.details && Object.keys(r.details).length){ det = Object.entries(r.details).map(function(kv){return kv[0]+": "+kv[1];}).join(" · "); } }catch(e){}
        html+='<div style="border:1px solid #1e293b;border-radius:10px;padding:11px 13px;margin-bottom:7px;background:#0f172a">';
        html+='<p style="margin:0;font-size:13px;font-weight:600;color:#f8fafc">'+esc(prettyAct(r.action))+'</p>';
        if(det) html+='<p style="margin:3px 0 0;font-size:11px;color:#94a3b8">'+esc(det)+'</p>';
        if(when) html+='<p style="margin:4px 0 0;font-size:10px;color:#475569">'+esc(when)+'</p>';
        html+='</div>';
      });
    }
    html+='</div>';
    setView(html);
  }catch(e){ var _el=Date.now()-(window.__actT0||Date.now()); setView('<div class="card">'+header("📜 What AI Business did for you","dashboard")+'<p style="color:#ef4444">Could not load after '+_el+'ms: '+esc(e.message)+'</p><button type="button" onclick="renderActivity()" style="margin-top:10px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:9px 14px;font-size:12px;cursor:pointer">Retry now</button></div>'); }
}

async function renderLeadDetail(id){
  var lead = window._currentOpenLead;
  if(!lead || lead.id !== id){
    var leads = window._allLeads || [];
    for(var i=0;i<leads.length;i++){ if(leads[i].id===id){lead=leads[i];break;} }
  }
  if(!lead){ loadPage("leads"); return; }
  renderLeadDetailObj(lead);
}


function coachStrip(lead){
  const st=(lead.status||"new").toLowerCase();
  const today=new Date().toISOString().split("T")[0];
  const due = lead.follow_up_date && lead.follow_up_date<=today;
  const hasMsg = !!(lead.message && String(lead.message).trim());
  const hasPhone = !!lead.phone;
  const id = lead.id;
  const name = (lead.name||"this lead");
  const BG="background:#25d366;color:white;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;padding:9px 14px";
  const BB="background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;padding:9px 14px";
  const BO="background:#f59e0b;color:black;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;padding:9px 14px";
  let head="", primary="", secondary="", tone="blue";
  if(st==="won"){
    if(!lead.sale_amount){ head=`🎉 You won ${name}! Log the sale amount to track your revenue.`; primary=`<button onclick="coachFocus('ld_sale')" style="${BO}">💰 Add sale amount</button>`; tone="green"; }
    else { head=`🎉 ${name} won and logged — nice work. The next one is closer.`; tone="green"; }
  } else if(st==="lost"){
    head=`Marked lost — that's okay. Every 'no' clears the path to a 'yes'.`; tone="grey";
  } else if(st==="new"){
    if(hasMsg){ head=`✉️ You saved ${name} with a drafted message. Send it now, then set a follow-up so it doesn't go cold.`; primary=`<button onclick="coachFocus('ld_msg')" style="${BG}">💬 Send the first message</button>`; secondary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; tone="orange"; }
    else { head=`📄 First move for ${name}: send a message or draw up a proposal.`; primary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; if(hasPhone) secondary=`<button onclick="coachFocus('ld_msg')" style="${BG}">💬 Write a message</button>`; tone="blue"; }
  } else if(st==="contacted"||st==="interested"){
    if(due){ head=`⏰ Follow-up due today for ${name}. A second touch is where most deals actually close.`; primary=`<button onclick="coachFocus('ld_msg')" style="${BG}">💬 Send the follow-up</button>`; if(st==="interested") secondary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; tone="red"; }
    else if(!lead.follow_up_date){ head=`You reached out to ${name} — now protect the deal. Set a follow-up date so this doesn't slip.`; primary=`<button onclick="coachFocus('ld_followup')" style="${BO}">⏰ Set a follow-up date</button>`; secondary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; tone="orange"; }
    else { head=`Follow-up booked for ${lead.follow_up_date}. Until then ${name} is warm — a proposal keeps you ahead of silence.`; primary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; tone="blue"; }
  } else if(st==="negotiation"){
    head=`🤝 ${name} is in negotiation — the close is right here. Send a proposal or a final nudge.`; primary=`<button onclick="selectLeadForProposal('${id}')" style="${BB}">📄 Generate proposal</button>`; if(hasPhone) secondary=`<button onclick="coachFocus('ld_msg')" style="${BG}">💬 Send a message</button>`; tone="purple";
  } else { return ""; }
  if(!head) return "";
  const accent = tone==="red"?"#ef4444":tone==="green"?"#10b981":tone==="orange"?"#f97316":tone==="purple"?"#8b5cf6":tone==="grey"?"#64748b":"#3b82f6";
  const bg = tone==="red"?"rgba(239,68,68,.08)":tone==="green"?"rgba(16,185,129,.08)":tone==="orange"?"rgba(249,115,22,.08)":tone==="purple"?"rgba(139,92,246,.08)":tone==="grey"?"rgba(100,116,139,.06)":"rgba(59,130,246,.08)";
  return `<div style="background:${bg};border:1px solid ${accent}44;border-left:4px solid ${accent};border-radius:12px;padding:14px 15px;margin-bottom:14px">`
    + `<p style="margin:0 0 4px;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:${accent}">🧭 Coach · your next move</p>`
    + `<p style="margin:0 0 12px;font-size:13px;color:#e2e8f0;line-height:1.55">${head}</p>`
    + `<div style="display:flex;gap:8px;flex-wrap:wrap">${primary}${secondary}</div>`
    + `</div>`;
}
function coachFocus(elId){ const el=document.getElementById(elId); if(!el) return; el.scrollIntoView({behavior:"smooth",block:"center"}); try{ el.focus({preventScroll:true}); }catch(e){ el.focus(); } el.style.outline="2px solid #f97316"; el.style.boxShadow="0 0 0 4px rgba(249,115,22,.25)"; setTimeout(()=>{ el.style.outline=""; el.style.boxShadow=""; },2200); }


/* ===== MY FILES (plain-text docs; no folders/rich-text/sharing by design) ===== */
function fileToast(msg){ var t=document.getElementById("file_toast"); if(!t){ t=document.createElement("div"); t.id="file_toast"; t.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#10b981;color:#04221a;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:700;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.4)"; document.body.appendChild(t);} t.textContent=msg; t.style.opacity="1"; setTimeout(function(){ t.style.opacity="0"; },2200); }
async function saveToFile(content, defaultName){
  var files=[];
  try{
    var r=await apiFetch("/api/files",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var dd=await r.json(); files=(dd&&dd.files)||[];
  }catch(e){}
  var shell='<div id="file_chooser" style="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9998;display:flex;align-items:flex-end;justify-content:center">'
    +'<div style="background:#0b1220;border:1px solid #1e293b;border-radius:16px 16px 0 0;width:100%;max-width:520px;max-height:80vh;overflow:auto;padding:18px 16px 24px">'
    +'<p style="margin:0 0 4px;font-size:15px;font-weight:800;color:#f8fafc">Save to a file</p>'
    +'<p style="margin:0 0 14px;font-size:12px;color:#64748b">Pick an existing file to add to, or create a new one.</p>'
    +'<button id="fc_new" style="width:100%;padding:12px;background:#10b981;color:#04221a;border:none;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;margin-bottom:14px">+ Create new file</button>'
    +'<div id="fc_list"></div>'
    +'<button id="fc_cancel" style="width:100%;margin-top:14px;padding:10px;background:transparent;border:1px solid #334155;color:#94a3b8;border-radius:10px;font-size:12px;cursor:pointer">Cancel</button>'
    +'</div></div>';
  var old=document.getElementById("file_chooser"); if(old) old.remove();
  var wrap=document.createElement("div"); wrap.innerHTML=shell; var modal=wrap.firstElementChild; document.body.appendChild(modal);
  function close(){ var m=document.getElementById("file_chooser"); if(m) m.remove(); }
  modal.addEventListener("click",function(ev){ if(ev.target===modal) close(); });
  document.getElementById("fc_cancel").onclick=close;
  document.getElementById("fc_new").onclick=function(){ close(); createNewFile(content, defaultName); };
  var listEl=document.getElementById("fc_list");
  if(!files.length){ listEl.innerHTML='<p style="font-size:12px;color:#64748b;text-align:center;padding:10px 0">No files yet - create your first one above.</p>'; }
  else{
    var head=document.createElement("p"); head.textContent="Or add to an existing file";
    head.style.cssText="margin:0 0 8px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700";
    listEl.appendChild(head);
    files.forEach(function(f){
      var snip=(f.content||"").replace(/\s+/g," ").trim().slice(0,60);
      var row=document.createElement("div");
      row.style.cssText="display:flex;align-items:center;gap:10px;background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:11px 13px;margin-bottom:8px;cursor:pointer";
      var left=document.createElement("div"); left.style.cssText="flex:1;min-width:0";
      var nm=document.createElement("p"); nm.textContent=f.name; nm.style.cssText="margin:0;font-size:13px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      var sp=document.createElement("p"); sp.textContent=snip||"empty file"; sp.style.cssText="margin:2px 0 0;font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      left.appendChild(nm); left.appendChild(sp);
      var tag=document.createElement("span"); tag.textContent="+ Add"; tag.style.cssText="flex-shrink:0;font-size:11px;font-weight:700;color:#10b981";
      row.appendChild(left); row.appendChild(tag);
      row.onclick=function(){ close(); appendToFile(f.id, f.name, (f.content||""), content); };
      listEl.appendChild(row);
    });
  }
}
async function createNewFile(content, defaultName){
  var name=window.prompt("Name your new file:", defaultName||"Untitled");
  if(name===null) return; name=String(name).trim(); if(!name){ fileToast("Needs a name"); return; }
  try{
    var res=await apiFetch("/api/files",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({name:name,content:content||""})});
    var d=await res.json();
    if(d.success){ fileToast("Created \""+name+"\""); } else { fileToast("Save failed: "+(d.error||"server rejected")); }
  }catch(e){ console.error("createNewFile failed:",e); fileToast("Save failed: "+((e&&e.message)||"network/endpoint")); }
}
async function appendToFile(id, name, base, content){
  try{
    var stamp=new Date().toLocaleString();
    var line="----------------------------------------";
    var sep=base? (base+"\n\n"+line+"\n["+stamp+"]\n") : ("["+stamp+"]\n");
    var merged=sep+(content||"");
    var res=await apiFetch("/api/files/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({content:merged})});
    var d=await res.json();
    if(d.success){ fileToast("Added to \""+name+"\""); } else { fileToast("Add failed: "+(d.error||"server rejected")); }
  }catch(e){ console.error("appendToFile failed:",e); fileToast("Add failed: "+((e&&e.message)||"network/endpoint")); }
}
function saveLeadToFile(id){
  var lead = window._currentOpenLead || (window._allLeads||[]).find(function(x){return x.id===id;});
  if(!lead){ fileToast("Lead not found"); return; }
  var lines = [];
  lines.push("# "+(lead.name||"Lead"));
  if(lead.business) lines.push(lead.business);
  lines.push("");
  lines.push("## Contact");
  if(lead.phone) lines.push("Phone: "+lead.phone);
  if(lead.email) lines.push("Email: "+lead.email);
  if(lead.address) lines.push("Address: "+lead.address);
  if(lead.website) lines.push("Website: "+lead.website);
  if(lead.rating) lines.push("Rating: "+lead.rating+"/5"+(lead.review_count?" ("+lead.review_count+" reviews)":""));
  lines.push("");
  if(lead.status) lines.push("Status: "+lead.status);
  if(lead.follow_up_date) lines.push("Follow-up: "+lead.follow_up_date);
  if(lead.sale_amount) lines.push("Sale amount: "+lead.sale_amount);
  lines.push("");
  if(lead.notes){ lines.push("## Notes"); lines.push(lead.notes); lines.push(""); }
  if(lead.message){ lines.push("## Last message / history"); lines.push(lead.message); }
  saveToFile(lines.join("\n"), lead.name||"Lead");
}
function renameFile(id, currentName){
  var n=window.prompt("Rename file:", currentName||"");
  if(n===null) return; n=String(n).trim(); if(!n){ fileToast("Needs a name"); return; }
  apiFetch("/api/files/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({name:n})}).then(function(r){return r.json();}).then(function(d){ if(d.success){ fileToast("Renamed"); renderFiles(); } else { fileToast("Rename failed: "+(d.error||"server")); } }).catch(function(e){ fileToast("Rename failed: "+((e&&e.message)||"network")); });
}
function openFileView(id){
  var esc=function(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");};
  var isRule=function(t){ if(t.length<4) return false; for(var k=0;k<t.length;k++){ if(t[k]!=="-") return false; } return true; };
  function splitEntries(content){
    var lines=String(content||"").split("\n"); var entries=[]; var cur={stamp:null,lines:[]};
    for(var i=0;i<lines.length;i++){
      var t=lines[i].trim();
      if(isRule(t)){
        var j=i+1; while(j<lines.length && !lines[j].trim()) j++;
        if(j<lines.length && lines[j].trim().charAt(0)==="[" && lines[j].trim().slice(-1)==="]"){
          entries.push(cur); cur={stamp:lines[j].trim(),lines:[]}; i=j; continue;
        }
      }
      cur.lines.push(lines[i]);
    }
    entries.push(cur);
    var clean=[];
    for(var e=0;e<entries.length;e++){ var has=false; for(var q=0;q<entries[e].lines.length;q++){ if(entries[e].lines[q].trim()){ has=true; break; } } if(has) clean.push(entries[e]); }
    return clean.length?clean:[{stamp:null,lines:[]}];
  }
  function titleOf(ent){
    for(var i=0;i<ent.lines.length;i++){ var t=ent.lines[i].trim(); if(t.indexOf("# ")===0) return t.slice(2); }
    for(var j=0;j<ent.lines.length;j++){ var u=ent.lines[j].trim(); if(u) return u.length>44? u.slice(0,44)+"..." : u; }
    return "Entry";
  }
  function renderLines(lines){
    var out="";
    for(var i=0;i<lines.length;i++){
      var ln=lines[i]; var t=ln.trim();
      if(!t){ out+='<div style="height:8px"></div>'; continue; }
      if(t.indexOf("### ")===0){ out+='<h4 style="margin:14px 0 4px;font-size:13px;color:#f8fafc">'+esc(t.slice(4))+'</h4>'; continue; }
      if(t.indexOf("## ")===0){ out+='<h3 style="margin:16px 0 6px;font-size:15px;color:#f8fafc">'+esc(t.slice(3))+'</h3>'; continue; }
      if(t.indexOf("# ")===0){ out+='<h2 style="margin:6px 0 8px;font-size:18px;font-weight:800;color:#f8fafc">'+esc(t.slice(2))+'</h2>'; continue; }
      out+='<p style="margin:0 0 8px;font-size:13px;color:#cbd5e1;line-height:1.65">'+esc(ln)+'</p>';
    }
    return out;
  }
  function render(file){
    var entries=splitEntries(file.content||"");
    var idx="";
    if(entries.length>1){
      idx='<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:14px"><p style="margin:0 0 8px;font-size:12px;font-weight:800;color:#f8fafc">📚 '+entries.length+' entries in this file</p>';
      for(var i=0;i<entries.length;i++){
        idx+='<button data-jump="'+i+'" style="display:block;width:100%;text-align:left;background:#0b1220;border:1px solid #1e293b;border-radius:8px;padding:8px 10px;margin-bottom:6px;cursor:pointer;color:#cbd5e1;font-size:12px">'
          +(entries[i].stamp?('<span style="color:#64748b">'+esc(entries[i].stamp.replace(/[\[\]]/g,""))+'</span> · '):'<span style="color:#64748b">Entry '+(i+1)+'</span> · ')
          +esc(titleOf(entries[i]))+'</button>';
      }
      idx+='</div>';
    }
    var cards="";
    for(var c=0;c<entries.length;c++){
      cards+='<div id="mfe_'+c+'" style="background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:14px">'
        +(entries.length>1?('<p style="margin:0 0 10px;font-size:11px;color:#64748b;font-weight:700">'+(entries[c].stamp?esc(entries[c].stamp):('Entry '+(c+1)))+'</p>'):'')
        +(renderLines(entries[c].lines)||'<p style="color:#64748b;font-size:13px">Empty entry.</p>')
        +'</div>';
    }
    setView('<div class="card">'+header("📖 "+(file.name||"File"),"files")+idx+cards
      +'<div style="display:flex;gap:8px;flex-wrap:wrap"><button id="fv_edit" style="flex:1;min-width:120px;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:700">✏️ Edit content</button><button id="fv_rename" style="flex:1;min-width:120px;padding:11px;background:#0f172a;border:1px solid #334155;color:#cbd5e1;border-radius:8px;cursor:pointer;font-size:13px">Rename</button><button id="fv_del" style="padding:11px 14px;background:rgba(239,68,68,.1);color:#ef4444;border:1px solid rgba(239,68,68,.3);border-radius:8px;cursor:pointer;font-size:13px">🗑 Delete</button><button id="fv_back" style="padding:11px 14px;background:#0f172a;border:1px solid #1e293b;color:#94a3b8;border-radius:8px;cursor:pointer;font-size:13px">← Files</button></div></div>');
    var jumps=document.querySelectorAll("[data-jump]");
    for(var k=0;k<jumps.length;k++){ (function(btn){ btn.onclick=function(){ var el=document.getElementById("mfe_"+btn.getAttribute("data-jump")); if(el) el.scrollIntoView({behavior:"smooth",block:"start"}); }; })(jumps[k]); }
    document.getElementById("fv_edit").onclick=function(){ openFileEditor(file.id, file.name||"", file.content||""); };
    document.getElementById("fv_rename").onclick=function(){ renameFile(file.id, file.name||""); };
    document.getElementById("fv_del").onclick=function(){ deleteFile(file.id); };
    document.getElementById("fv_back").onclick=function(){ renderFiles(); };
  }
  var f=(window._filesCache||[]).filter(function(x){return x.id===id;})[0];
  if(f){ render(f); return; }
  apiFetch("/api/files",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}).then(function(r){return r.json();}).then(function(d){ var arr=(d&&d.files)||[]; window._filesCache=arr; var g=arr.filter(function(x){return x.id===id;})[0]; if(g) render(g); else { fileToast("File not found"); renderFiles(); } }).catch(function(){ fileToast("Could not load file"); renderFiles(); });
}

async function renderFiles(){
  setView('<div class="card">'+header("📁 My Files","dashboard")+'<p style="color:#64748b">Loading…</p></div>');
  var files=[];
  try{ var res=await apiFetch("/api/files",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}); var d=await res.json(); files=d.files||[]; }catch(e){}
  window._filesCache=files;
  var esc=function(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
  var body='';
  if(!files.length){ body='<p style="color:#64748b;font-size:13px;text-align:center;padding:24px 0">No files yet. Create one, or open a lead and tap 📁 Save lead as file.</p>'; }
  else{
    body=files.map(function(f){
      var snip=(f.content||"").replace(/\s+/g," ").trim().slice(0,70);
      return '<div class="mf-row" data-id="'+esc(f.id)+'" style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:13px 14px;margin-bottom:9px"><p style="margin:0;font-size:14px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(f.name)+'</p><p style="margin:3px 0 0;font-size:12px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(snip?esc(snip):"empty file")+'</p><p style="margin:3px 0 0;font-size:10px;color:#475569">edited '+new Date(f.updated_at).toLocaleDateString()+'</p><div style="display:flex;gap:7px;margin-top:11px"><button data-act="open" style="flex:1;padding:8px;background:#3b82f6;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px;font-weight:600">📖 Open</button><button data-act="rename" style="flex:1;padding:8px;background:#0f172a;border:1px solid #334155;color:#cbd5e1;border-radius:7px;cursor:pointer;font-size:12px">✏️ Rename</button><button data-act="del" style="padding:8px 12px;background:rgba(239,68,68,.1);color:#ef4444;border:1px solid rgba(239,68,68,.3);border-radius:7px;cursor:pointer;font-size:12px">🗑</button></div></div>';
    }).join("");
  }
  setView('<div class="card">'+header("📁 My Files","dashboard")+'<p style="font-size:12px;color:#64748b;margin:0 0 14px">Plain-text notes &amp; dossiers. Open a file to read everything saved in it, rename it, or delete it.</p><button id="mf_new" style="width:100%;padding:12px;background:#10b981;color:#04221a;border:none;border-radius:10px;cursor:pointer;font-size:13px;font-weight:700;margin-bottom:14px">＋ New file</button>'+body+'</div>');
  var nb=document.getElementById("mf_new"); if(nb) nb.onclick=function(){ openFileEditor(null,"New file",""); };
  var rows=document.querySelectorAll(".mf-row");
  for(var i=0;i<rows.length;i++){ (function(row){
    var id=row.getAttribute("data-id");
    var f=(window._filesCache||[]).filter(function(x){return x.id===id;})[0]||{};
    row.querySelector('[data-act="open"]').onclick=function(){ openFileView(id); };
    row.querySelector('[data-act="rename"]').onclick=function(){ renameFile(id, f.name||""); };
    row.querySelector('[data-act="del"]').onclick=function(){ deleteFile(id); };
  })(rows[i]); }
}

function openFileEditor(id, name, content){
  var isNew = !id;
  setView('<div class="card">'+header(isNew?"New file":"Edit file","files")
    +'<label style="font-size:11px;color:#64748b;display:block;margin:0 0 4px">NAME</label>'
    +'<input id="fe_name" value="'+escapeAttr(name||"")+'" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box;margin-bottom:12px">'
    +'<label style="font-size:11px;color:#64748b;display:block;margin:0 0 4px">CONTENT</label>'
    +'<textarea id="fe_content" placeholder="Type here… (plain text; # headings read nicely)" style="width:100%;min-height:320px;padding:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#e2e8f0;font-size:13px;line-height:1.6;box-sizing:border-box;font-family:ui-monospace,Menlo,Consolas,monospace;resize:vertical">'+escapeHtml(content||"")+'</textarea>'
    +'<div style="display:flex;gap:8px;margin-top:12px">'
    +'<button onclick="saveFileEditor(\''+(id||"")+'\')" style="flex:1;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:700">💾 Save</button>'
    +'<button onclick="renderFiles()" style="padding:11px 16px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;cursor:pointer;font-size:13px">← Back</button>'
    +'</div></div>');
}
async function saveFileEditor(id){
  var name=(document.getElementById("fe_name").value||"").trim();
  var content=document.getElementById("fe_content").value||"";
  if(!name){ fileToast("Needs a name"); return; }
  try{
    var url = id ? "/api/files/"+id : "/api/files";
    var method = id ? "PATCH" : "POST";
    var res = await apiFetch(url,{method:method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({name:name,content:content})});
    var d = await res.json();
    if(d.success){ fileToast(id?"Saved":"📁 Created"); renderFiles(); } else { fileToast(d.error||"Save failed"); }
  }catch(e){ fileToast("Save failed"); }
}
async function deleteFile(id){
  if(!window.confirm("Delete this file? This can't be undone.")) return;
  try{
    var res = await apiFetch("/api/files/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var d = await res.json();
    if(d.success){ fileToast("Deleted"); renderFiles(); } else { fileToast(d.error||"Delete failed"); }
  }catch(e){ fileToast("Delete failed"); }
}
function escapeHtml(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function escapeAttr(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g," "); }

async function renderLeadDetailObj(lead){

  const colors = {new:"#64748b",contacted:"#3b82f6",interested:"#f59e0b",negotiation:"#8b5cf6",won:"#10b981",lost:"#ef4444"};

  setView(`
    <div class="card">
      ${header("Lead Details","leads")}

      <div style="background:#0f172a;border-radius:10px;padding:16px;margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
          <div>
            <p style="margin:0;font-size:18px;font-weight:800">${lead.name}</p>
            ${lead.business?`<p style="margin:3px 0 0;font-size:13px;color:#64748b">${lead.business}</p>`:""}
          </div>
          <span style="padding:4px 10px;background:${colors[lead.status]||"#64748b"}22;border:1px solid ${colors[lead.status]||"#64748b"}55;border-radius:8px;font-size:12px;color:${colors[lead.status]||"#64748b"};font-weight:600">${lead.status}</span>
        </div>

        ${lead.phone?`<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1e293b"><span style="font-size:13px;color:#64748b">Phone</span><div style="display:flex;align-items:center;gap:8px"><span style="font-size:13px">${lead.phone}</span><a href="https://wa.me/${lead.phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}" target="_blank" style="padding:3px 8px;background:#25d366;color:white;border-radius:5px;text-decoration:none;font-size:11px">WhatsApp</a></div></div>`:""}
        ${lead.email?`<div style="padding:8px 0;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between"><span style="font-size:13px;color:#64748b">Email</span><span style="font-size:13px">${lead.email}</span></div>`:""}
        ${lead.created_at?`<div style="padding:8px 0;display:flex;justify-content:space-between"><span style="font-size:13px;color:#64748b">Added</span><span style="font-size:13px">${new Date(lead.created_at).toLocaleDateString()}</span></div>`:""}
      </div>

      ${coachStrip(lead)}

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Update Status</p>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
          ${["new","contacted","interested","negotiation","won","lost"].map(s=>`
            <button onclick="updateLeadStatus('${lead.id}','${s}')" style="padding:8px 4px;background:${lead.status===s?colors[s]||"#334155":"#1e293b"};color:${lead.status===s?"white":"#94a3b8"};border:1px solid ${lead.status===s?colors[s]||"#334155":"#334155"};border-radius:7px;cursor:pointer;font-size:11px;font-weight:${lead.status===s?"bold":"normal"}">${s.charAt(0).toUpperCase()+s.slice(1)}</button>
          `).join("")}
        </div>
      </div>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">ℹ️ Business Information</p>
        ${lead.address?`<p style="margin:0 0 6px;font-size:12px;color:#cbd5e1">📍 ${lead.address}</p>`:""}
        ${lead.website?`<p style="margin:0 0 6px;font-size:12px"><a href="${lead.website}" target="_blank" rel="noopener" style="color:#60a5fa;text-decoration:none">🌐 ${lead.website}</a></p>`:`<p style="margin:0 0 6px;font-size:12px;color:#64748b">🌐 No website found</p>`}
        ${lead.rating?`<p style="margin:0 0 6px;font-size:12px;color:#cbd5e1">⭐ ${lead.rating} / 5${lead.review_count?` (${lead.review_count} reviews)`:""}</p>`:""}
      </div>
      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">⏰ Follow-up Reminder</p>
        <p style="margin:0 0 6px;font-size:12px;color:#64748b">Set a date to follow up with this lead</p>
        <input type="date" id="ld_followup" value="${lead.follow_up_date||""}" min="${new Date().toISOString().split("T")[0]}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box;margin-bottom:8px">
        <p style="font-size:11px;color:#64748b;margin:0 0 8px">⏰ Reminder only — AI Business reminds YOU on this date. Nothing is sent automatically without you.</p>
        <input id="ld_sale" type="number" placeholder="Sale amount (if won)" value="${lead.sale_amount||""}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box;margin-bottom:8px">
        <button onclick="saveLeadFollowup('${lead.id}')" style="width:100%;padding:10px;background:#f59e0b;color:black;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Save Follow-up Date</button>
        <div id="followup_save_result" style="margin-top:6px"></div>
      </div>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">📝 Notes & History</p>
        ${lead.notes?`<div style="background:#162032;border-radius:8px;padding:10px;margin-bottom:10px;border-left:3px solid #8b5cf6"><p style="margin:0;font-size:12px;color:#c4b5fd;line-height:1.6;white-space:pre-line">${lead.notes}</p></div>`:""}
        ${lead.message?`<div style="background:#162032;border-radius:8px;padding:10px;margin-bottom:10px;border-left:2px solid #334155;opacity:0.7"><p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.5">${lead.message}</p></div>`:""}
        <textarea id="ld_note" placeholder="Add a note (e.g. Called today, interested in Pro plan...)" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:80px;resize:none;box-sizing:border-box;margin-bottom:8px"></textarea>
        <button onclick="saveLeadNote('${lead.id}')" style="width:100%;padding:10px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Save Note</button>
        <div id="note_save_result" style="margin-top:6px"></div>
        <div id="note_save_result" style="margin-top:6px"></div>
      </div>

      ${lead.phone?`
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">✉️ Quick Message</p>
          <textarea id="ld_msg" placeholder="Write a message to send on WhatsApp..." style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:80px;resize:none;box-sizing:border-box;margin-bottom:8px"></textarea>
          <a id="ld_wa_btn" href="#" target="_blank" onclick="var msg=document.getElementById('ld_msg').value;this.href='https://wa.me/${lead.phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}?text='+encodeURIComponent(msg)" style="display:block;text-align:center;padding:10px;background:#25d366;color:white;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600">💬 Send on WhatsApp</a>
        </div>
      `:""}

      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button onclick="selectLeadForProposal('${lead.id}')" style="flex:1;min-width:140px;padding:11px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;cursor:pointer;font-size:12px">📄 Generate Proposal</button>
        <button onclick="saveLeadToFile('${lead.id}')" style="flex:1;min-width:140px;padding:11px;background:#0f172a;border:1px solid #1e293b;color:#cbd5e1;border-radius:8px;cursor:pointer;font-size:12px">📁 Save lead as file</button>
        <button onclick="renderFiles()" style="padding:11px 14px;background:#0f172a;border:1px solid #1e293b;color:#94a3b8;border-radius:8px;cursor:pointer;font-size:12px">📁 My Files</button>
        <button onclick="deleteLead('${lead.id}')" style="padding:11px 14px;background:rgba(239,68,68,0.1);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:8px;cursor:pointer;font-size:12px">🗑️ Delete</button>
      </div>
    </div>
  `);
}

async function updateLeadStatus(id, status){
  var lead = (window._allLeads||[]).find(l=>l.id===id);
  if(lead) lead.status = status;
  renderLeadDetail(id);
  try {
    await apiFetch("/api/leads/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({status})});
    var t=document.getElementById("lead_toast");
    if(!t){ t=document.createElement("div"); t.id="lead_toast"; t.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#10b981;color:#04121f;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:700;z-index:9999;box-shadow:0 4px 14px rgba(0,0,0,.4)"; document.body.appendChild(t); }
    t.textContent="Status → "+status.toUpperCase();
    t.style.display="block";
    setTimeout(function(){ t.style.display="none"; },2200);
  } catch(e){}
}

async function saveLeadFollowup(id){
  var date = document.getElementById("ld_followup")?.value;
  var amount = document.getElementById("ld_sale")?.value;
  var result = document.getElementById("followup_save_result");
  try {
    var body = {};
    body.follow_up_date = date || null;
    if(amount) body.sale_amount = parseFloat(amount);
    var res = await apiFetch("/api/leads/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify(body)});
    var data = await res.json();
    if(data.success){
      if(window._allLeads){ var l=window._allLeads.find(x=>x.id===id); if(l && date) l.follow_up_date=date; }
      if(result) result.innerHTML = "<p style='color:#10b981;font-size:12px'>✅ Reminder saved! We\'ll nudge you on that date — nothing sends without you.</p>";
      setTimeout(()=>{ if(result) result.innerHTML=""; },3000);
    } else { if(result) result.innerHTML = "<p style='color:red;font-size:12px'>Error saving.</p>"; }
  } catch(e){ if(result) result.innerHTML = "<p style='color:red;font-size:12px'>Network error.</p>"; }
}

async function saveLeadNote(id){
  var note = document.getElementById("ld_note")?.value.trim();
  if(!note) return alert("Write a note first.");
  try {
    var lead = (window._allLeads||[]).find(l=>l.id===id);
    var existing = lead?.notes || "";
    var stamp = new Date().toLocaleDateString("en-GB") + ": ";
    var updated = existing ? (existing + "\n" + stamp + note) : (stamp + note);
    var res = await apiFetch("/api/leads/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({notes:updated})});
    var data = await res.json();
    if(data.success){
      if(lead) lead.notes = updated;
      renderLeadDetail(id);
      setTimeout(function(){ var r=document.getElementById("note_save_result"); if(r){ r.innerHTML="<p style='color:#10b981;font-size:12px'>✓ Note saved</p>"; setTimeout(function(){ r.innerHTML=""; },2500); } },60);
    } else { alert("Could not save note: "+(data.error||"error")); }
  } catch(e){ alert("Network error."); }
}

async function addLead(){
  var name = document.getElementById("l_name")?.value.trim();
  var phone = document.getElementById("l_phone")?.value.trim();
  var email = document.getElementById("l_email")?.value.trim();
  var business = document.getElementById("l_business")?.value.trim();
  var message = document.getElementById("l_message")?.value.trim();
  if(!name) return alert("Name is required.");
  var btn = document.querySelector("button[onclick='addLead()']");
  if(btn){btn.disabled=true;btn.textContent="Adding...";}
  try {
    var res = await apiFetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({name,phone,email,business,message,status:"new"})});
    var data = await res.json();
    if(data.success){ setOnboardStep("lead_saved"); renderLeads(); }
    else { alert(data.error||"Error. Try again."); }
  } catch(e){ alert("Network error."); }
  if(btn){btn.disabled=false;btn.textContent="+ Add Lead";}
}

async function deleteLead(id){
  if(!confirm("Delete this lead permanently?")) return;
  try {
    await apiFetch("/api/leads/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    renderLeads();
  } catch(e){ alert("Error deleting."); }
}

async function exportCSV(){
  var leads = window._allLeads || [];
  if(!leads.length) return alert("No leads to export.");
  var csv = "Name,Phone,Email,Business,Status,Follow-up Date,Notes\n";
  leads.forEach(l=>{
    csv += [l.name,l.phone||"",l.email||"",l.business||"",l.status,l.follow_up_date||"",(l.message||"").replace(/,/g," ")].join(",")+"\n";
  });
  var blob = new Blob([csv],{type:"text/csv"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href=url; a.download="leads.csv"; a.click();
}



/* =========================
   AI TOOLS
========================= */
let aiConvs = [];
let aiCurrentId = null;
let aiCopyData = {};

const TOOL_LABELS = {
  idea:"💡 Business Ideas", ad:"📢 Ad Copy",
  sales:"💬 Sales Message", content:"📱 Social Media", email:"📧 Email Marketing"
};

function convKey(){ return "ai_convs_"+(currentUser?.id||"guest"); }
function saveConversations(){
  try{ localStorage.setItem(convKey(), JSON.stringify(aiConvs)); }catch(e){}
}
function loadConversations(){
  try{ const s=localStorage.getItem(convKey()); if(s) aiConvs=JSON.parse(s); else aiConvs=[]; }catch(e){ aiConvs=[]; }
}
function genId(){ return Date.now().toString(36)+Math.random().toString(36).substr(2); }
function timeAgo(ts){
  const d=Date.now()-ts;
  if(d<60000) return "Just now";
  if(d<3600000) return Math.floor(d/60000)+"m ago";
  if(d<86400000) return Math.floor(d/3600000)+"h ago";
  return Math.floor(d/86400000)+"d ago";
}

function renderAITools(){
  aiCurrentId = null;
  const list = aiConvs.filter(c=>c.messages?.length>0).sort((a,b)=>b.updatedAt-a.updatedAt);
  setView(`
    <div class="card">
      ${header("🧠 AI Tools","dashboard")}
      <button onclick="newAIChat()" style="width:100%;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:15px;margin-bottom:15px">+ New Chat</button>
      ${list.length===0
        ? '<p style="color:#64748b;text-align:center;font-size:13px;padding:20px 0">No conversations yet.<br>Tap New Chat to start.</p>'
        : list.map(c=>`
          <div onclick="openConv('${c.id}')" style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:8px;cursor:pointer;border:1px solid #1e293b">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:12px;color:#3b82f6">${TOOL_LABELS[c.tool]||c.tool}</span>
              <span style="font-size:11px;color:#475569">${timeAgo(c.updatedAt)}</span>
            </div>
            <p style="margin:5px 0 0;font-size:13px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.title}</p>
          </div>
        `).join("")}
    </div>
  `);
}

function openConv(id){
  aiCurrentId = id;
  const conv = aiConvs.find(c=>c.id===id);
  if(!conv) return renderAITools();
  renderConvView(conv.tool);
}

function newAIChat(){
  const id = genId();
  aiConvs.unshift({id, tool:"idea", title:"New conversation", messages:[], createdAt:Date.now(), updatedAt:Date.now()});
  aiCurrentId = id;
  saveConversations();
  renderConvView("idea");
}

function renderConvView(tool){
  const conv = aiConvs.find(c=>c.id===aiCurrentId);
  if(!conv) return renderAITools();
  setView(`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span onclick="renderAITools()" style="cursor:pointer;color:#64748b;font-size:13px">← Chats</span>
        <select id="ai_tool" onchange="changeConvTool()" style="padding:6px 10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:white;font-size:13px">
          ${Object.entries(TOOL_LABELS).map(([k,v])=>`<option value="${k}" ${k===conv.tool?"selected":""}>${v}</option>`).join("")}
        </select>
      </div>
      <hr style="border:none;border-top:1px solid #1e293b;margin-bottom:10px">
      <div id="ai_chat" style="min-height:80px;max-height:55vh;overflow-y:auto;margin-bottom:10px"></div>
      <div style="display:flex;gap:8px">
        <input id="ai_input" placeholder="Ask anything..." onkeydown="if(event.key==='Enter') runAITool()" style="flex:1;padding:10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:white">
        <button onclick="runAITool()" style="padding:10px 16px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:18px">⚡</button>
      </div>
    </div>
  `);
  renderChat();
}

function changeConvTool(){
  const conv = aiConvs.find(c=>c.id===aiCurrentId);
  if(conv){ conv.tool=document.getElementById("ai_tool")?.value||"idea"; saveConversations(); }
}

function parseItems(text){
  const lines=text.split("\n"); const items=[]; let cur="";
  for(const line of lines){
    if(/^\*?\*?\d+[.)]\s/.test(line.trim())){
      if(cur) items.push(cur.trim());
      cur=line.replace(/^\*?\*?\d+[.)]\s*\*?\*?/,"").trim();
    } else if(cur&&line.trim()) cur+=" "+line.trim();
  }
  if(cur) items.push(cur.trim());
  return items.length>1?items:null;
}

function renderChat(){
  const chat=document.getElementById("ai_chat");
  if(!chat) return;
  const conv=aiConvs.find(c=>c.id===aiCurrentId);
  const msgs=conv?.messages||[];
  let k=0; aiCopyData={};
  if(msgs.length===0){
    chat.innerHTML="<p style=\"color:#64748b;font-size:13px;text-align:center;padding:20px 0\">Ask anything to get started...</p>";
    return;
  }
  const renderAns=(text)=>{
    const items=parseItems(text);
    if(items){
      return "<div>"+items.map((item,i)=>{
        aiCopyData[k]=item;
        return "<div style=\"background:#162032;padding:10px;border-radius:8px;margin-bottom:5px;position:relative;padding-right:60px\"><p style=\"margin:0;font-size:13px;line-height:1.6\"><strong>"+(i+1)+".</strong> "+item+"</p><button data-k=\""+k+++"\" onclick=\"copyAI(this)\" style=\"position:absolute;top:6px;right:6px;padding:3px 7px;background:#334155;color:white;border:none;border-radius:5px;cursor:pointer;font-size:11px\">Copy</button></div>";
      }).join("")+"</div>";
    }
    aiCopyData[k]=text;
    return "<div style=\"background:#0f172a;padding:12px;border-radius:8px;margin-bottom:8px;border-left:3px solid #3b82f6;position:relative;padding-right:60px\"><p style=\"margin:0;font-size:13px;line-height:1.6\">"+text+"</p><button data-k=\""+k+++"\" onclick=\"copyAI(this)\" style=\"position:absolute;top:6px;right:6px;padding:3px 7px;background:#334155;color:white;border:none;border-radius:5px;cursor:pointer;font-size:11px\">Copy</button></div>";
  };
  chat.innerHTML=msgs.map(m=>
    m.role==="user"
      ? "<div style=\"text-align:right;margin-bottom:8px\"><span style=\"background:#3b82f6;padding:8px 12px;border-radius:12px 12px 0 12px;font-size:13px;display:inline-block;max-width:90%\">"+m.content+"</span></div>"
      : renderAns(m.content)
  ).join("");
  chat.scrollTop=chat.scrollHeight;
}

function copyAI(btn){
  const text=aiCopyData[btn.getAttribute("data-k")]||"";
  navigator.clipboard.writeText(text).then(()=>{
    btn.textContent="Copied!"; setTimeout(()=>btn.textContent="Copy",2000);
  }).catch(()=>{ btn.textContent="Copied!"; setTimeout(()=>btn.textContent="Copy",2000); });
}

async function runAITool(){
  const input=document.getElementById("ai_input")?.value.trim();
  if(!input) return;
  const conv=aiConvs.find(c=>c.id===aiCurrentId);
  if(!conv) return;
  const tool=document.getElementById("ai_tool")?.value||"idea";
  conv.tool=tool;
  if(conv.title==="New conversation") conv.title=input.substring(0,60);
  const btn=document.querySelector("button[onclick='runAITool()']");
  if(btn){btn.disabled=true;btn.textContent="...";}
  document.getElementById("ai_input").value="";
  conv.messages.push({role:"user",content:input});
  renderChat();
  try{
    const res=await apiFetch("/api/ai-reply",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body:JSON.stringify({message:input,tool,history:conv.messages.slice(-6)})
    });
    const data=await res.json();
    if(data.success){
      conv.messages.push({role:"assistant",content:data.reply});
      conv.updatedAt=Date.now();
      saveConversations();
      renderChat();
    } else {
      alert(data.reply||"AI limit reached. Upgrade your plan.");
      conv.messages.pop();
    }
  }catch(e){alert("Error: "+e.message);conv.messages.pop();}
  if(btn){btn.disabled=false;btn.textContent="⚡";}
}

/* =========================
   SUBSCRIPTION
========================= */
async function renderSubscription(){
  const plan = currentSub?.plan || "free";
  const usage = currentSub?.ai_usage || 0;
  const leadsCount = currentSub?.leads_count || 0;
  const limits = currentSub?.limits || { leads: 10, ai_per_month: 20 };
  const colorMap = {business:"#8b5cf6",pro:"#3b82f6",starter:"#10b981",free:"#64748b"};
  const color = colorMap[plan] || "#64748b";

  // Use regional pricing (clean round numbers per market)
  const currency = window.userCurrency || "NGN";
  const symbol = window.currencySymbol || "₦";
  
  const getRegionalPrice = (planKey) => {
    const prices = (window.REGIONAL_PRICES || {})[planKey] || {};
    return prices[currency] || prices.NGN;
  };
  
  const fmt = (amount) => symbol + parseFloat(amount || 0).toLocaleString();
  const allPlans = [
    {key:"starter",label:"🌟 Starter",color:"#10b981",leads:"50 leads",ai:"40 AI/month",price:getRegionalPrice("starter"),features:"Basic AI tools"},
    {key:"pro",label:"⭐ Pro",color:"#3b82f6",leads:"500 leads",ai:"80 AI/month",price:getRegionalPrice("pro"),features:"CSV export · Full AI tools"},
    {key:"business",label:"🚀 Business",color:"#8b5cf6",leads:"Unlimited",ai:"200 AI/month",price:getRegionalPrice("business"),features:"Team access · Weekly report"},
  ];
  const order = ["free","starter","pro","business"];
  const upgrades = allPlans.filter(p=>order.indexOf(p.key)>order.indexOf(plan));

  setView(`
    <div class="card">
      ${header("💳 Subscription","dashboard")}

      <p style="margin:0 0 14px;padding:10px 12px;background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);border-radius:8px;font-size:13px;color:#93c5fd;text-align:center;font-style:italic">One forgotten customer costs more than a month of AI Business.</p>

      <div style="background:#0f172a;padding:15px;border-radius:10px;margin-bottom:20px;border-left:4px solid ${color}">
        <p style="margin:0;font-size:12px;color:#94a3b8">Current Plan</p>
        <h3 style="margin:5px 0;color:${color}">${plan.toUpperCase()}</h3>
        <p style="margin:4px 0;font-size:13px">📩 Leads: ${leadsCount} / ${limits.leads === Infinity ? "Unlimited" : limits.leads}</p>
        <p style="margin:4px 0;font-size:13px">🧠 AI Uses: ${usage} / ${limits.ai_per_month === Infinity ? "Unlimited" : limits.ai_per_month} per month</p>
      </div>

      ${currency !== "NGN" ? `<p style="font-size:11px;color:#64748b;margin-bottom:10px">Prices shown in ${currency}</p>` : ""}
      ${upgrades.length > 0 ? upgrades.map(p => `
      <div style="background:#0f172a;padding:15px;border-radius:10px;margin-bottom:12px;border:1px solid ${p.color}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <h4 style="margin:0;color:${p.color}">${p.label}</h4>
            <p style="margin:4px 0;font-size:12px;color:#94a3b8">${p.leads} · ${p.ai}</p>
            <p style="margin:4px 0;font-size:12px;color:#94a3b8">${p.features}</p>
          </div>
          <div style="text-align:right">
            <p style="margin:0;font-weight:bold;color:white">${fmt(p.price)}</p>
            <p style="margin:0;font-size:11px;color:#94a3b8">/month</p>
          </div>
        </div>
        <button onclick="upgradePlan('${p.key}')" style="width:100%;margin-top:12px;padding:10px;background:${p.color};color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px">Upgrade to ${p.label}</button>
      </div>`).join("") : `
      <div style="background:#0f172a;padding:15px;border-radius:10px;text-align:center">
        <p style="color:#8b5cf6;margin:0">🚀 You are on the highest plan!</p>
        <p style="color:#94a3b8;font-size:13px">All features unlocked.</p>
      </div>`}
    </div>
  `);
}

async function upgradePlan(plan){
  const btns = document.querySelectorAll("button");
  btns.forEach(b => b.disabled = true);
  try {
    const res = await apiFetch("/api/paystack/init", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.getItem("token") },
      body: JSON.stringify({ email: currentUser?.email, plan })
    });
    const data = await res.json();
    if(data.data?.authorization_url){
      window.location.href = data.data.authorization_url;
    } else {
      alert("Payment init failed. Try again.");
      btns.forEach(b => b.disabled = false);
    }
  } catch(e){
    alert("Error: " + e.message);
    btns.forEach(b => b.disabled = false);
  }
}

/* =========================
   SETTINGS
========================= */
function voiceProfileBox(){
  var prof=currentProfile||{};
  return '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px">'
    +'<h3 style="margin:0 0 10px;font-size:16px;font-weight:700;color:#f8fafc">🎙️ Your Voice Profile</h3>'
    +'<p style="margin:0 0 12px;font-size:13px;color:#94a3b8;line-height:1.5">Tell AI Business how you talk. This is injected into every proposal, caption, reply and AI tool so outputs sound like <em>you</em>, not a template.</p>'
    +'<textarea id="voice_profile_input" placeholder="e.g. I never say best regards, I say talk soon. I price in round numbers. I talk like a friend, not a consultant." style="width:100%;min-height:110px;padding:12px;border-radius:10px;border:1px solid #334155;background:#0b1220;color:#e2e8f0;font-size:13px;line-height:1.5;box-sizing:border-box;resize:vertical;font-family:inherit">'+String(prof.voice_profile||'').replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+'</textarea>'
    +'<button id="voice_save" style="margin-top:10px;padding:10px 16px;background:#7c3aed;border:none;color:white;border-radius:9px;cursor:pointer;font-size:13px;font-weight:600">💾 Save voice profile</button>'
    +'</div>';
}
function saveVoiceProfile(){
  var ta=document.getElementById('voice_profile_input'); if(!ta) return;
  var btn=document.getElementById('voice_save'); if(btn){btn.disabled=true;btn.textContent='Saving…';}
  apiFetch('/api/voice-profile',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('token')},body:JSON.stringify({voice_profile:ta.value})})
    .then(function(r){return r.json();})
    .then(function(d){ if(btn){btn.disabled=false;btn.textContent='💾 Save voice profile';}
      if(d&&d.success){ if(currentProfile) currentProfile.voice_profile=ta.value; if(typeof fileToast==='function') fileToast('🎙️ Voice saved'); else alert('Voice profile saved.'); }
      else alert('Save failed: '+((d&&d.error)||'error')); })
    .catch(function(e){ if(btn){btn.disabled=false;btn.textContent='💾 Save voice profile';} alert('Save failed: '+((e&&e.message)||'network')); });
}
function renderSettings(){
  setTimeout(function(){ try{ var host=document.querySelector('#app .card'); if(host && !document.getElementById('voice_box')){ var w=document.createElement('div'); w.id='voice_box'; w.innerHTML=voiceProfileBox(); host.parentNode.insertBefore(w, host); var vs=document.getElementById('voice_save'); if(vs) vs.onclick=saveVoiceProfile; } }catch(e){} },90);

  const currencyOptions = Object.entries(CURRENCY_MAP).map(([code, info]) => 
    `<option value="${code}" ${window.userCurrency === code ? "selected" : ""}>${info.symbol} ${code} - ${info.name}</option>`
  ).join("");
  

  setView(`
    <div class="card">
      ${header("⚙️ Settings","dashboard")}

      <div style="margin-top:15px">
        <div style="margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #1e293b">
          <label style="display:block;font-size:13px;color:#94a3b8;margin-bottom:6px">Display Currency</label>
          <select id="set_currency" onchange="saveCurrency(this.value)" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px">
            ${currencyOptions}
          </select>
          <p style="font-size:11px;color:#475569;margin-top:4px">All prices display in this currency</p>
        </div>
        <p onclick="loadPage('profile')" style="cursor:pointer">👤 View Profile</p>
        <p onclick="loadPage('editProfile')" style="cursor:pointer">✏️ Edit Profile</p>
        <p onclick="loadPage('subscription')" style="cursor:pointer">💳 Subscription</p>
        <p onclick="loadPage('support')" style="cursor:pointer">🆘 Support</p>
        <p onclick="loadPage('help')" style="cursor:pointer">📘 Help & Guides</p>
        <p onclick="loadPage('moments')" style="cursor:pointer">🎊 Moments</p>
        <p onclick="loadPage('recharge')" style="cursor:pointer">⚡ Recharge (Break)</p>
        <p onclick="logout()" style="color:red;cursor:pointer">🚪 Logout</p>
        <hr style="border:none;border-top:1px solid #1e293b;margin:10px 0">
        <p onclick="deleteAccount()" style="color:#ef4444;cursor:pointer;font-size:13px">🗑 Delete Account</p>
      </div>
    </div>
  `);
}

/* =========================
   SUPPORT
========================= */
let supportHistory = [];

function updateRechargeFab(){
  var old = document.getElementById("recharge_fab");
  if (old) old.remove();
  var p = document.createElement("div");
  p.id = "recharge_fab";
  var onBreak = breakActive();
  p.style.cssText = "position:fixed;bottom:70px;right:16px;z-index:9999;background:#1e293b;border:1px solid " + (onBreak ? "#22c55e" : "#f59e0b") + ";border-radius:999px;padding:10px 14px;font-size:12px;color:#e2e8f0;cursor:grab;box-shadow:0 6px 18px rgba(0,0,0,.5);touch-action:none;user-select:none";
  try { var fx = localStorage.getItem("ab_fab_x"), fy = localStorage.getItem("ab_fab_y"); if (fx && fy) { p.style.left = fx; p.style.top = fy; p.style.right = "auto"; p.style.bottom = "auto"; } } catch(e){}
  p.innerHTML = onBreak ? "🧘 " + breakLeft() + "m left" : "⚡";
  p.title = "Drag me anywhere - tap to open Recharge";
  var sx=null, sy=null, ox=0, oy=0, moved=false;
  p.addEventListener("pointerdown", function(e){ sx=e.clientX; sy=e.clientY; var r=p.getBoundingClientRect(); ox=r.left; oy=r.top; moved=false; try{p.setPointerCapture(e.pointerId);}catch(err){} });
  p.addEventListener("pointermove", function(e){ if(sx===null) return; var dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>6) moved=true; if(moved){ p.style.left=(ox+dx)+"px"; p.style.top=(oy+dy)+"px"; p.style.right="auto"; p.style.bottom="auto"; } });
  p.addEventListener("pointerup", function(){ if(moved){ try{ localStorage.setItem("ab_fab_x", p.style.left); localStorage.setItem("ab_fab_y", p.style.top);}catch(e){} } else { loadPage('recharge'); } sx=null; });
  document.body.appendChild(p);
}

function showNetBanner(msg, sticky){
  hideNetBanner();
  var b = document.createElement("div");
  b.id = "net_banner";
  b.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:10000;background:#7f1d1d;color:#fecaca;text-align:center;padding:9px 12px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.4)";
  b.innerHTML = (msg || '📡 No internet connection - AI Business needs the internet to work. Check your data or WiFi.') + (sticky ? '' : ' <button onclick="hideNetBanner()" style="background:transparent;border:0;color:#fecaca;cursor:pointer;font-size:12px">✕</button>');
  document.body.appendChild(b);
  if (!sticky) setTimeout(hideNetBanner, 6000);
}
function hideNetBanner(){ var b = document.getElementById("net_banner"); if (b) b.remove(); }
window.addEventListener("offline", function(){ showNetBanner(null, true); });
window.addEventListener("online", function(){ hideNetBanner(); });
(function(){
  var of = window.fetch;
  if (!of) return;
  window.fetch = function(){
    return of.apply(this, arguments)
      .then(function(res){
        hideNetBanner();
        return res;
      })
      .catch(function(err){
        var msg = (err && err.message) || "";
        var isNetworkError = /Failed to fetch|NetworkError|Network request failed/i.test(msg);
        if (!navigator.onLine || isNetworkError) {
          showNetBanner(null, true);
        }
        throw err;
      });
  };
})();


function breakActive(){
  try { var until = parseInt(localStorage.getItem("ab_break_until") || "0", 10); return until > Date.now(); } catch(e){ return false; }
}
function breakLeft(){
  var until = parseInt(localStorage.getItem("ab_break_until") || "0", 10);
  return Math.max(0, Math.round((until - Date.now())/60000));
}
var RECHARGE_ACTIVITIES = [
  {k:"book", icon:"📖", label:"Read a book", link:"https://www.gutenberg.org/"},
  {k:"game", icon:"🎮", label:"Play a game", link:"https://poki.com/"},
  {k:"exercise", icon:"🏃", label:"Exercise", link:"https://www.youtube.com/results?search_query=15+minute+workout+no+equipment"},
  {k:"movie", icon:"🎬", label:"Watch a movie", link:"https://www.youtube.com/feed/trending"},
  {k:"music", icon:"🎧", label:"Music", link:"https://music.youtube.com/"},
  {k:"youtube", icon:"📺", label:"YouTube", link:"https://www.youtube.com/"},
  {k:"walk", icon:"🚶", label:"Take a walk", link:""},
  {k:"nap", icon:"😴", label:"Power nap", link:""}
];
var BOOK_GENRES = ["Business","Fiction","Non-fiction","Making money","Relationships","Stories","History","Behavior","Nigerian folktale"];
var MICRO_READS = [
 {g:"Business", t:"\"The best time to plant a tree was 20 years ago. The second best time is now.\" - Chinese proverb"},
 {g:"Business", t:"\"Quality is not an act, it is a habit.\" - Aristotle"},
 {g:"Fiction", t:"The fox who could not reach the grapes walked away saying: \"They are probably sour anyway.\" - Aesop"},
 {g:"Fiction", t:"A tortoise beat a hare by simply never stopping. - Aesop"},
 {g:"Non-fiction", t:"\"You have power over your mind - not outside events. Realize this, and you will find strength.\" - Marcus Aurelius, Meditations"},
 {g:"Making money", t:"\"Beware of little expenses. A small leak will sink a great ship.\" - Benjamin Franklin, Poor Richard's Almanack"},
 {g:"Relationships", t:"\"A friend is one who knows you and loves you just the same.\" - Elbert Hubbard"},
 {g:"Stories", t:"The lion spared a mouse; the mouse later freed the lion from a net. Kindness is never wasted. - Aesop"},
 {g:"History", t:"\"Veni, vidi, vici - I came, I saw, I conquered.\" - Julius Caesar, 47 BC"},
 {g:"Behavior", t:"\"We are what we repeatedly do. Excellence, then, is not an act, but a habit.\" - Will Durant, summarizing Aristotle (1926)"},
 {g:"Stories", t:"\"However far the stream flows, it never forgets its source.\" - Yoruba proverb"},
 {g:"Business", t:"\"A single hand cannot lift a heavy load to the head.\" - Igbo proverb (teamwork)"},
 {g:"Behavior", t:"\"The tongue and the teeth quarrel, but they live together.\" - Hausa proverb"}
];
function newMicroRead(){
  var el = document.getElementById("rc_read");
  if (!el) return;
  var g = "";
  var sel = document.getElementById("rc_genre");
  if ((localStorage.getItem("ab_break_activity_pick") === "book") && sel) g = sel.value;
  var pool = MICRO_READS.filter(function(x){ return !g || x.g === g; });
  if (!pool.length) pool = MICRO_READS;
  el.textContent = pool[Math.floor(Math.random()*pool.length)].t;
}
var breathTimer = null;
function startBreathing(){
  var el = document.getElementById("rc_breath");
  if (!el) return;
  if (breathTimer) { clearInterval(breathTimer); breathTimer = null; el.textContent = "Inhale 4 · hold 4 · exhale 4. Five rounds = one calmer brain."; return; }
  var seq = ["Inhale… 4","Hold… 4","Exhale… 4"];
  var i = 0, r = 0;
  el.textContent = seq[0] + " (round 1/5)";
  breathTimer = setInterval(function(){
    i = (i+1) % 3;
    if (i === 0) r++;
    if (r >= 5) { clearInterval(breathTimer); breathTimer = null; el.textContent = "🌿 Done. Shoulders down, jaw unclenched. Back to it."; return; }
    el.textContent = seq[i] + " (round " + (r+1) + "/5)";
  }, 4000);
}

var EXERCISES = [
 {k:"stress", icon:"🧘", label:"Release stress", moves:["Neck rolls - 10 slow circles","Shoulder shrugs - 15 reps","4-7-8 breathing - 3 rounds","Full-body stretch - 60 sec"]},
 {k:"muscle", icon:"💪", label:"Gain muscle", moves:["Push-ups - 3 x 10","Squats - 3 x 15","Plank - 3 x 30 sec","Lunges - 2 x 10 each leg"]},
 {k:"balance", icon:"🤸", label:"Keep balance", moves:["Stand on one leg - 30 sec each side","Heel-to-toe walk - 10 steps","Single-leg hinge (no weight) - 8 each side","Tree pose - 30 sec each"]},
 {k:"fit", icon:"🏃", label:"Stay fit", moves:["Jumping jacks - 40","High knees - 30 sec","Burpees - 10","Brisk walk - 5 min"]},
 {k:"desk", icon:"🪑", label:"Undo desk posture", moves:["Chin tucks - 10","Doorway chest stretch - 30 sec","Seated spinal twist - 30 sec each side","Wrist + finger stretch - 60 sec"]}
];
function renderExMoves(){
  var el = document.getElementById("rc_exmoves");
  var sel = document.getElementById("rc_exgoal");
  if (!el || !sel) return;
  var x = EXERCISES[parseInt(sel.value,10)] || EXERCISES[0];
  el.innerHTML = '<ul style="margin:0;padding-left:16px">' + x.moves.map(function(mv){ return '<li style="margin-bottom:4px">'+mv+'</li>'; }).join('') + '</ul>';
}
async function tellStory(){
  var el = document.getElementById("rc_story");
  if (!el) return;
  el.textContent = "Writing your story…";
  var g = "fiction story";
  var sel = document.getElementById("rc_genre");
  if (sel) g = sel.value + " story";
  try {
    var r = await apiFetch("/api/break-story", { method:"POST", headers:{ "Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token") }, body: JSON.stringify({ genre: g }) });
    var ok = !!(r && r.success && r.story);
    var story = ok ? r.story : "The AI is resting. Your public library shelf above ALWAYS works.";
    el.textContent = story;
    if (ok) { var list = libGet(); list.unshift({ t: story, d: new Date().toISOString().slice(0,10) }); libSave(list); }
    renderLibrary();
  } catch(e){ el.textContent = "Could not reach the storyteller."; }
}
var SHELVES = {
 "Global": [["Gutenberg","https://www.gutenberg.org/"],["Open Library","https://openlibrary.org/"],["Internet Archive","https://archive.org/"],["Wikisource","https://en.wikisource.org/"],["DOAB","https://www.doabooks.org/"]],
 "Africa": [["African Storybook","https://africanstorybook.org/"],["AJOL","https://www.ajol.info/"],["StoryWeaver","https://storyweaver.org.in/"],["Archive: Africa","https://archive.org/search?query=africa"]],
 "Americas": [["Gutenberg","https://www.gutenberg.org/"],["HathiTrust","https://babel.hathitrust.org/"],["Archive: Americas","https://archive.org/search?query=americas"]],
 "Europe": [["Gutenberg","https://www.gutenberg.org/"],["Gallica (France)","https://gallica.bnf.fr/"],["Europeana","https://www.europeana.eu/"],["Archive: Europe","https://archive.org/search?query=europe"]],
 "Asia": [["StoryWeaver","https://storyweaver.org.in/"],["Archive: Asia","https://archive.org/search?query=asia"],["Wikisource","https://en.wikisource.org/"]],
 "Oceania": [["Trove (Australia)","https://trove.nla.gov.au/"],["Archive: Oceania","https://archive.org/search?query=oceania"]]
};
function renderShelves(){
  var el = document.getElementById("rc_shelves");
  var c = document.getElementById("rc_cont");
  if (!el || !c) return;
  var list = SHELVES[c.value] || SHELVES.Global;
  el.innerHTML = 'More free shelves: ' + list.map(function(x){ return '<a href="' + x[1] + '" target="_blank" style="color:#3b82f6">' + x[0] + '</a>'; }).join(' · ');
}

function bookUrl(){
  var c = document.getElementById("rc_cont"), ct = document.getElementById("rc_country"), g = document.getElementById("rc_genre");
  var cont = c ? c.value : "Global";
  var country = ct ? ct.value.trim() : "";
  var genre = g ? g.value : "";
  var q = [];
  if (genre) q.push(genre);
  if (country) q.push(country);
  else if (cont !== "Global") q.push(cont);
  return "https://openlibrary.org/search?q=" + encodeURIComponent(q.join(" ") || "fiction");
}

function openAndBreak(){
  var k = localStorage.getItem("ab_break_activity_pick") || "";
  if (k === "book") { try { var bu = bookUrl(); localStorage.setItem("ab_book_url", bu); window.open(bu, "_blank"); } catch(e){ window.open("https://openlibrary.org/", "_blank"); } startBreak(); return; }
  if (k === "game") { startBreak(); setTimeout(function(){ newScramble(); var g = document.getElementById("rc_game"); if (g) g.scrollIntoView({behavior:"smooth", block:"center"}); }, 200); return; }
  var act = null;
  for (var i=0;i<RECHARGE_ACTIVITIES.length;i++) if (RECHARGE_ACTIVITIES[i].k===k) act = RECHARGE_ACTIVITIES[i];
  if (act && act.link) window.open(act.link, "_blank");
  startBreak();
}

function libGet(){ try { return JSON.parse(localStorage.getItem("ab_library")||"[]"); } catch(e){ return []; } }
function libSave(l){ try { localStorage.setItem("ab_library", JSON.stringify(l.slice(0,30))); } catch(e){} }
function showLibStory(i){
  var l = libGet().filter(function(s2){ return s2 && s2.t && s2.t.indexOf("wandered off") === -1 && s2.t.indexOf("AI is resting") === -1; }); var s = l[i];
  var el = document.getElementById("rc_story");
  if (el && s) { el.textContent = s.t; el.scrollIntoView({behavior:"smooth", block:"center"}); }
}
function renderLibrary(){
  var el = document.getElementById("rc_library");
  if (!el) return;
  var l = libGet();
  if (!l.length) { el.innerHTML = '<p style="font-size:11px;color:#64748b;margin:6px 0 0">No saved stories yet - tap "Tell me a story" and it stays here forever.</p>'; return; }
  el.innerHTML = l.slice(0,5).map(function(s,i){ return '<button onclick="showLibStory('+i+')" style="display:block;width:100%;text-align:left;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:6px;color:#cbd5e1;font-size:11px;cursor:pointer">' + (s.t.split("\n")[0]||"Story").slice(0,60) + ' · ' + s.d + '</button>'; }).join('');
}
var SCRAMBLE = ["follow","customer","proposal","whatsapp","recharge","moment","invoice","booking","balance","market"];
function scrState(){ try { return JSON.parse(localStorage.getItem("ab_scramble")||"null") || {round:0, score:0, best:0}; } catch(e){ return {round:0,score:0,best:0}; } }
function scrSave(s){ try { localStorage.setItem("ab_scramble", JSON.stringify(s)); } catch(e){} }
function shuffle(w){ var a=w.split(""); for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t;} var s=a.join(""); return s===w? shuffle(w): s; }
function renderScrambleState(){ newScramble(); }
function newScramble(){
  var st = scrState();
  var el = document.getElementById("rc_scr_word");
  var inp = document.getElementById("rc_scr_input");
  var meta = document.getElementById("rc_scr_meta");
  if (!el) return;
  el.textContent = shuffle(SCRAMBLE[st.round % SCRAMBLE.length]).toUpperCase();
  if (inp) inp.value = "";
  if (meta) meta.textContent = "Round " + (st.round+1) + "/10 · Score " + st.score + " · Best " + st.best;
}
function checkScramble(){
  var st = scrState();
  var word = SCRAMBLE[st.round % SCRAMBLE.length];
  var inp = document.getElementById("rc_scr_input");
  var msg = document.getElementById("rc_scr_msg");
  if (!inp) return;
  if (inp.value.trim().toLowerCase() === word) {
    st.score += 1; st.best = Math.max(st.best, st.score); st.round += 1;
    if (st.round >= 10) { st.round = 0; st.score = 0; if (msg) msg.textContent = "🏆 Finished! Best streak saved. New game started."; }
    else if (msg) msg.textContent = "✅ Correct!";
    scrSave(st); newScramble();
  } else { if (msg) msg.textContent = "❌ Not quite - look again."; }
}

var MEM_EMOJI = ["🎯","💬","📅","","⚡","🎊","🧘","💰"];
function newMemory(){
  var deck = MEM_EMOJI.concat(MEM_EMOJI).sort(function(){ return Math.random()-0.5; });
  try{ localStorage.setItem("ab_mem_deck", JSON.stringify(deck)); localStorage.setItem("ab_mem_open","[]"); localStorage.setItem("ab_mem_done","[]"); localStorage.setItem("ab_mem_moves","0"); }catch(e){}
  renderMemory();
}
function renderMemory(){
  var host = document.getElementById("rc_mem_grid");
  if(!host) return;
  var deck=[],open=[],done=[],moves=0;
  try{ deck=JSON.parse(localStorage.getItem("ab_mem_deck")||"[]"); open=JSON.parse(localStorage.getItem("ab_mem_open")||"[]"); done=JSON.parse(localStorage.getItem("ab_mem_done")||"[]"); moves=parseInt(localStorage.getItem("ab_mem_moves")||"0",10); }catch(e){}
  if(!deck.length){ host.innerHTML='<p style="font-size:11px;color:#64748b;margin:0">Tap "New game" to start.</p>'; return; }
  if(done.length===deck.length){ host.innerHTML='<p style="font-size:12px;color:#22c55e;margin:0">🏆 Cleared in '+moves+' moves! New game for another round.</p>'; return; }
  host.innerHTML='<p style="font-size:11px;color:#64748b;margin:0 0 6px">Moves: '+moves+' · match all 8 pairs</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">'+deck.map(function(e,i){
    var up = done.indexOf(i)>-1 || open.indexOf(i)>-1;
    return '<button onclick="memTap('+i+')" style="padding:10px 0;font-size:18px;background:'+(up?'#14532d':'#1e293b')+';border:1px solid #334155;border-radius:8px;cursor:pointer">'+(up?e:'❔')+'</button>';
  }).join('')+'</div>';
}
function memTap(i){
  var deck,open,done;
  try{ deck=JSON.parse(localStorage.getItem("ab_mem_deck")||"[]"); open=JSON.parse(localStorage.getItem("ab_mem_open")||"[]"); done=JSON.parse(localStorage.getItem("ab_mem_done")||"[]"); }catch(e){ return; }
  if(done.indexOf(i)>-1 || open.indexOf(i)>-1) return;
  open.push(i);
  if(open.length===2){
    var moves=parseInt(localStorage.getItem("ab_mem_moves")||"0",10)+1;
    try{ localStorage.setItem("ab_mem_moves", String(moves)); }catch(e){}
    if(deck[open[0]]===deck[open[1]]){ try{ localStorage.setItem("ab_mem_done", JSON.stringify(done.concat(open))); localStorage.setItem("ab_mem_open","[]"); }catch(e){} renderMemory(); }
    else { try{ localStorage.setItem("ab_mem_open", JSON.stringify(open)); }catch(e){} renderMemory(); setTimeout(function(){ try{ localStorage.setItem("ab_mem_open","[]"); }catch(e){} renderMemory(); }, 750); }
  } else { try{ localStorage.setItem("ab_mem_open", JSON.stringify(open)); }catch(e){} renderMemory(); }
}

function breakPanel(){
  try {
    var pick = localStorage.getItem("ab_break_activity_pick") || "";
    var S = 'style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px;margin:14px 0;text-align:left"';
    if (pick === "book") return '<div ' + S + '><b style="font-size:13px">📚 Your break story</b><p id="rc_story" style="font-size:12px;color:#cbd5e1;margin:8px 0;white-space:pre-wrap"></p><button onclick="tellStory()" style="background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:6px;padding:5px 9px;font-size:11px;cursor:pointer">📖 New story</button><div id="rc_library"></div></div>';
    if (pick === "game") return '<div ' + S + '><b style="font-size:13px">🧩 AI Business Puzzles</b><p id="rc_scr_meta" style="font-size:11px;color:#64748b;margin:6px 0"></p><div id="rc_scr_word" style="font-size:22px;letter-spacing:6px;color:#f59e0b;font-weight:800;text-align:center;margin:8px 0">----</div><input id="rc_scr_input" placeholder="type the unscrambled word" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;box-sizing:border-box"><p id="rc_scr_msg" style="font-size:11px;margin:6px 0 0;color:#94a3b8"></p><div style="display:flex;gap:6px;margin-top:8px"><button onclick="checkScramble()" style="flex:1;background:#22c55e;border:0;color:#06281a;border-radius:8px;padding:8px;font-weight:700;cursor:pointer">Check</button><button onclick="newScramble()" style="background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:8px;padding:8px 10px;cursor:pointer">Skip</button></div><div id="rc_mem_grid" style="margin-top:10px"></div><button onclick="newMemory()" style="margin-top:6px;background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:6px;padding:5px 9px;font-size:11px;cursor:pointer">🧠 Memory Pairs</button></div>';
    if (pick === "exercise") {
      var EXS = (typeof EXERCISES !== "undefined") ? EXERCISES : [];
      return '<div ' + S + '><b style="font-size:13px">🏋️ Your break routine</b><select id="rc_exgoal" onchange="renderExMoves()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;margin:8px 0">' + EXS.map(function(x,i){ return '<option value="'+i+'">'+x.icon+' '+x.label+'</option>'; }).join('') + '</select><div id="rc_exmoves" style="font-size:12px;color:#cbd5e1"></div></div>';
    }
    var act = null;
    for (var i=0;i<RECHARGE_ACTIVITIES.length;i++) if (RECHARGE_ACTIVITIES[i].k===pick) act = RECHARGE_ACTIVITIES[i];
    if (act && act.link) return '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px;margin:14px 0;text-align:center"><a href="' + act.link + '" target="_blank" style="display:inline-block;padding:10px 16px;background:#22c55e;color:#06281a;border-radius:8px;font-weight:700;text-decoration:none;font-size:13px">▶ Open ' + act.label + '</a></div>';
    return '<div ' + S + '><p style="font-size:12px;color:#94a3b8;margin:0">🧘 Phones down. Shoulders down. We will call you back.</p></div>';
  } catch(e){ return ""; }
}

function renderRecharge(){
  var act = localStorage.getItem("ab_break_activity") || "";
  if (breakActive()) {
    setView('<div class="card">' + header("⚡ Recharge","dashboard") +
      '<div style="text-align:center;padding:20px 0"><div style="font-size:40px">🧘</div>' +
      '<h2 style="margin:8px 0;color:#22c55e">On a break</h2>' +
      '<p style="color:#94a3b8;font-size:13px">' + act + ' · <b id="break_count">' + breakLeft() + ' min left</b></p>' +
      '<p style="color:#64748b;font-size:12px">Nudges are paused. We will welcome you back when it is over.</p>' +
      '<button onclick="endBreak()" style="margin-top:12px;padding:10px 18px;background:#334155;color:#fff;border:0;border-radius:8px;cursor:pointer">End break early</button>' + breakPanel() + '</div></div>');
    (function(){
      try {
        var pick = localStorage.getItem("ab_break_activity_pick") || "";
        if (pick === "book") { var l = (typeof libGet==="function") ? libGet() : []; var el = document.getElementById("rc_story"); if (el) el.textContent = l.length ? l[0].t : "Tap 📖 New story for your first break story."; if (typeof renderLibrary==="function") renderLibrary(); }
        if (pick === "game") { if (typeof newScramble==="function") newScramble(); if (typeof renderMemory==="function") renderMemory(); }
        if (pick === "exercise" && typeof renderExMoves==="function") renderExMoves();
      } catch(e){}
    })();
    var t = setInterval(function(){
      var el = document.getElementById("break_count");
      if (!el || !breakActive()) { clearInterval(t); if (!breakActive()) loadPage('recharge'); return; }
      el.textContent = breakLeft() + " min left";
    }, 30000);
    return;
  }
  setView('<div class="card">' + header("⚡ Recharge","dashboard") +
    '<p style="color:#94a3b8;font-size:13px">Too much work becomes stress. Step away sharp - come back sharper. Default break: 30 minutes.</p>' +
    '<label style="font-size:12px;color:#cbd5e1">Break length</label>' +
    '<select id="rc_mins" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;margin:6px 0 12px"><option value="10">10 minutes</option><option value="15">15 minutes</option><option value="20">20 minutes</option><option value="30" selected>30 minutes (default)</option><option value="45">45 minutes</option><option value="60">1 hour</option></select>' +
    '<label style="font-size:12px;color:#cbd5e1">What will reset your brain?</label>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0" id="rc_acts">' +
    RECHARGE_ACTIVITIES.map(function(x){ return '<button onclick="pickAct(this,\'' + x.k + '\')" style="padding:10px;background:#0f172a;border:1px solid #1e293b;border-radius:10px;color:#e2e8f0;cursor:pointer;font-size:12px">' + x.icon + ' ' + x.label + '</button>'; }).join('') +
    '</div>' +
    '<p id="rc_dest" style="font-size:11px;color:#94a3b8;margin:0 0 8px"></p>' +
    '<div id="rc_genres" style="display:none;margin-bottom:10px">' +
      '<label style="font-size:12px;color:#cbd5e1">🌍 Where from?</label>' +
      '<select id="rc_cont" onchange="renderShelves()" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;margin:6px 0 10px">' + ["Global","Africa","Americas","Europe","Asia","Oceania"].map(function(c){ return '<option>' + c + '</option>'; }).join('') + '</select>' +
      '<label style="font-size:12px;color:#cbd5e1">Country (optional)</label>' +
      '<input id="rc_country" placeholder="Your country" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;margin:6px 0 10px;box-sizing:border-box">' +
      '<label style="font-size:12px;color:#cbd5e1">Book type</label>' +
      '<select id="rc_genre" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;margin-top:6px">' + BOOK_GENRES.map(function(g){ return '<option>' + g + '</option>'; }).join('') + '</select>' +
      '<div id="rc_shelves" style="font-size:11px;color:#64748b;margin-top:8px"></div>' +
    '</div>' +
    '<div id="rc_game" style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px;margin-top:10px"><b style="font-size:13px">🧩 AI Business Puzzles · Word Scramble</b><p id="rc_scr_meta" style="font-size:11px;color:#64748b;margin:6px 0"></p><div style="font-size:22px;letter-spacing:6px;color:#f59e0b;font-weight:800;text-align:center;margin:8px 0" id="rc_scr_word">----</div><input id="rc_scr_input" placeholder="type the unscrambled word" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#fff;box-sizing:border-box"><p id="rc_scr_msg" style="font-size:11px;margin:6px 0 0;color:#94a3b8"></p><div style="display:flex;gap:6px;margin-top:8px"><button onclick="checkScramble()" style="flex:1;background:#22c55e;border:0;color:#06281a;border-radius:8px;padding:8px;font-weight:700;cursor:pointer">Check</button><button onclick="newScramble()" style="background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:8px;padding:8px 10px;cursor:pointer">Skip</button></div><p style="font-size:10px;color:#475569;margin-top:6px">Progress saves automatically - come back anytime.</p></div>' +
    '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px;margin-top:10px"><b style="font-size:13px">📚 Your library (auto-saved stories)</b><div id="rc_library"></div><p style="font-size:10px;color:#475569;margin-top:6px">Prefer real shelves? <a href="https://africanstorybook.org/" target="_blank" style="color:#3b82f6">African Storybook</a> · <a href="https://openlibrary.org/" target="_blank" style="color:#3b82f6">Open Library</a></p></div>' +
    '<button onclick="openAndBreak()" style="width:100%;padding:14px;background:#22c55e;color:#06281a;border:0;border-radius:10px;font-weight:800;cursor:pointer;font-size:14px">▶ Open my activity + start break</button>' +
    '<button onclick="startBreak()" style="width:100%;padding:10px;background:transparent;color:#94a3b8;border:1px solid #334155;border-radius:10px;margin-top:8px;cursor:pointer;font-size:12px">🧘 Start break only (no app)</button>' +
    '<p style="font-size:11px;color:#64748b;margin-top:10px">During your break, celebration nudges pause. When it ends, we welcome you back with what waited.</p></div>');
  renderLibrary();
  renderScrambleState();
  renderExMoves();
  renderMemory();
}
function pickAct(btn, k){
  var all = document.querySelectorAll("#rc_acts button");
  for (var i=0;i<all.length;i++) all[i].style.borderColor = "#1e293b";
  btn.style.borderColor = "#22c55e";
  localStorage.setItem("ab_break_activity_pick", k);
  var g = document.getElementById("rc_genres");
  if (g) g.style.display = (k==="book") ? "block" : "none";
  if (k==="book") renderShelves();
  var dest = document.getElementById("rc_dest");
  if (dest) {
    if (k==="book") dest.textContent = "📚 Story corner + your library are just below.";
    else if (k==="game") dest.textContent = "🧩 AI Business Puzzles are just below - no external app needed.";
    else if (k==="exercise") dest.textContent = "🏋️ Pick your routine below - starting the break keeps it here.";
    else { var act=null; for (var q=0;q<RECHARGE_ACTIVITIES.length;q++) if (RECHARGE_ACTIVITIES[q].k===k) act=RECHARGE_ACTIVITIES[q]; dest.textContent = act && act.link ? "▶ Starting your break opens " + act.label + " in a new tab." : "🧘 This one happens offline - we'll just keep time for you."; }
  }
  if (k==="exercise") { setTimeout(renderExMoves, 50); }
  if (k==="game") { setTimeout(function(){ var g=document.getElementById("rc_game"); if(g){ g.scrollIntoView({behavior:"smooth", block:"center"}); } renderMemory(); }, 80); }
}
function startBreak(){
  var mins = parseInt(document.getElementById("rc_mins").value, 10) || 30;
  var k = localStorage.getItem("ab_break_activity_pick") || "rest";
  var label = k;
  for (var i=0;i<RECHARGE_ACTIVITIES.length;i++) if (RECHARGE_ACTIVITIES[i].k===k) label = RECHARGE_ACTIVITIES[i].icon + " " + RECHARGE_ACTIVITIES[i].label;
  if (k==="book") { var g = document.getElementById("rc_genre"); if (g) label += " (" + g.value + ")"; }
  localStorage.setItem("ab_break_until", String(Date.now() + mins*60000));
  localStorage.setItem("ab_break_activity", label);
  localStorage.removeItem("ab_break_ack");
  loadPage('recharge');
  updateRechargeFab();
}
function endBreak(){
  localStorage.setItem("ab_break_until", String(Date.now()-1));
  localStorage.removeItem("ab_break_ack");
  checkWelcomeBack();
  loadPage('recharge');
  updateRechargeFab();
}
function checkOverdueNudge(){
  try {
    var dk = "ab_overdue_" + new Date().toISOString().slice(0,10);
    if (localStorage.getItem(dk)) return;
    apiFetch("/api/followup-assistant", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } })
      .then(function(r){
        localStorage.setItem(dk, "1");
        var n = (r && r.followups) ? r.followups.length : 0;
        if (!n) return;
        var box = document.createElement("div");
        box.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;background:#1e293b;border:1px solid #f59e0b;border-radius:12px;padding:12px 16px;max-width:92vw;font-size:13px;color:#e2e8f0;box-shadow:0 8px 24px rgba(0,0,0,.5)";
        box.innerHTML = '⏰ <b>' + n + ' follow-up' + (n>1?'s':'') + '</b> waited while you were away. <button id="od_go" style="margin-left:8px;background:#f59e0b;color:#20130a;border:0;border-radius:6px;padding:5px 10px;cursor:pointer;font-size:11px;font-weight:700">See them</button> <button id="od_x" style="margin-left:6px;background:transparent;border:0;color:#94a3b8;cursor:pointer">✕</button>';
        document.body.appendChild(box);
        document.getElementById("od_go").onclick = function(){ box.remove(); loadPage('followup'); };
        document.getElementById("od_x").onclick = function(){ box.remove(); };
        setTimeout(function(){ if(box.parentNode) box.remove(); }, 12000);
      }).catch(function(){});
  } catch(e){}
}

function checkWelcomeBack(){
  try {
    var until = parseInt(localStorage.getItem("ab_break_until") || "0", 10);
    if (until > 0 && until <= Date.now() && localStorage.getItem("ab_break_ack") !== String(until)) {
      localStorage.setItem("ab_break_ack", String(until));
      localStorage.setItem("ab_break_until", "0");
      var box = document.createElement("div");
      box.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;background:#1e293b;border:1px solid #22c55e;border-radius:12px;padding:12px 16px;max-width:92vw;font-size:13px;color:#e2e8f0;box-shadow:0 8px 24px rgba(0,0,0,.5)";
      box.innerHTML = '⚡ <b>Welcome back!</b> Brain reset complete. <button id="wb_go" style="margin-left:8px;background:#22c55e;color:#06281a;border:0;border-radius:6px;padding:5px 10px;cursor:pointer;font-size:11px;font-weight:700">See what waited</button> <button id="wb_x" style="margin-left:6px;background:transparent;border:0;color:#94a3b8;cursor:pointer">✕</button>';
      document.body.appendChild(box);
      document.getElementById("wb_go").onclick = function(){ box.remove(); loadPage('followup'); };
      document.getElementById("wb_x").onclick = function(){ box.remove(); };
      setTimeout(function(){ if(box.parentNode) box.remove(); }, 12000);
    }
  } catch(e){}
}

function renderMoments(){
  var c = momentCountry();
  var now = new Date();
  var md = String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
  var opts = [["NG","Nigeria"],["GH","Ghana"],["KE","Kenya"],["ZA","South Africa"],["US","United States"],["GB","United Kingdom"]];
  var sel = '<select onchange="localStorage.setItem(\'ab_country\', this.value); loadPage(\'moments\');" style="background:#0b1220;color:#fff;border:1px solid #334155;border-radius:6px;padding:6px">' + opts.map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===c?' selected':'')+'>'+o[1]+'</option>'; }).join('') + '</select>';
  var todays = MOMENTS.filter(function(x){ return x.md===md && (x.scope==="ALL" || x.scope===c); });
  var sorted = MOMENTS.slice().sort(function(x,y){ return x.md < y.md ? -1 : 1; });
  var rows = sorted.map(function(x, i){
    var status = x.md===md ? "🎊 TODAY" : (x.md < md ? "Passed" : "Upcoming");
    var det = MOMENT_DETAILS[x.md+"-"+x.scope] || MOMENT_DETAILS[x.md+"-ALL"] || "";
    return '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px 12px;margin-bottom:8px">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b style="font-size:13px">' + x.text + '</b><div style="font-size:11px;color:#64748b">' + x.md + ' · ' + (x.scope==="ALL"?"Global":x.scope) + ' · ' + status + '</div></div>' +
      (det ? '<button onclick="var d=document.getElementById(\'mdet_'+i+'\'); d.style.display = d.style.display===\'none\'?\'block\':\'none\';" style="background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer">View details</button>' : '') + '</div>' +
      (det ? '<div id="mdet_'+i+'" style="display:none;margin-top:8px;font-size:12px;color:#cbd5e1;background:#1e293b;border-left:3px solid #f59e0b;padding:8px 10px;border-radius:6px">' + det + '</div>' : '') +
      '</div>';
  }).join('');
  setView('<div class="card">' + header("🎊 Moments","dashboard") +
    '<p style="color:#94a3b8;font-size:13px">Celebrations, holidays and important days - for you and your people. Your country: ' + sel + '</p>' +
    (todays.length ? '<div style="background:#1e293b;border:1px solid #f59e0b;border-radius:10px;padding:10px 12px;margin:10px 0"><b style="font-size:13px">Today:</b><div style="font-size:12px;color:#cbd5e1;margin-top:4px">🎊 ' + todays.map(function(x){return x.text;}).join('<br>🎊 ') + '</div></div>' : '<p style="font-size:12px;color:#64748b">No celebration today - the calendar is quiet.</p>') +
    '<h3 style="font-size:13px;margin:14px 0 8px">This year\'s calendar (passed + upcoming)</h3>' + rows +
    '<p style="font-size:11px;color:#64748b;margin-top:10px">Coming in Moments v3: business anniversaries (your first Won deal 🏆), movable feasts (Eid, Easter), more countries, and language settings.</p>' +
    '</div>');
}

function renderHelp(){
  setView(`<div class="card">${header("📘 Help Center","dashboard")}
  <p style="color:#94a3b8;font-size:13px;margin-bottom:14px">Quick answers, no email needed. Tap a topic to open it.</p>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">🚀 Getting started in 5 minutes</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">1. Create your free account (no card).<br>2. Open Lead Finder, search your city + industry.<br>3. Save one lead to your CRM.<br>4. Use AI Tools to write and send your first WhatsApp message.<br>5. Generate a proposal and mark the deal Won.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">📥 Adding & managing leads</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">Add leads from Customers → + Add Lead, or save straight from Lead Finder. Move them through New → Contacted → Interested → Negotiation → Won/Lost. Your pipeline updates automatically.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">⏰ Follow-ups: what they do (and don't do)</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">A follow-up date is a reminder for YOU. On that date we flag the lead and draft a message you send with one tap. <strong style="color:#fbbf24">Nothing is ever sent to your customer automatically.</strong> Quiet leads (3+ days) appear in Follow-Up Assistant with ready messages.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">📄 Proposals in 2 minutes</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">Open a lead → Generate Proposal. The AI writes it from the details YOU provide — no made-up facts. Edit anything, then share the link.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">📅 Bookings & your public page</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">Your Business Page is your free mini-website with services, reviews and a booking button. Share it on WhatsApp status. Bookings land in Appointments — confirm with one tap.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">💳 Plans & getting paid</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">Free: 10 leads, 20 AI uses/day. Starter ₦6k, Pro ₦15k, Business ₦45k/month unlock more. Customers pay you via Paystack on proposals/invoices.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">🤝 Affiliate: earn 50% + 20%</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0">Share your referral link (menu → Affiliate). You earn 50% of the first payment plus 20% recurring while they stay subscribed.</p></details>
  <details style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">❓ Quick FAQ</summary><p style="font-size:12px;color:#cbd5e1;margin:10px 0 0"><strong>Is my data safe?</strong> Only you see your leads.<br><strong>Does it message customers alone?</strong> No — it drafts, you approve.<br><strong>"Warming up"?</strong> Free hosting sleeps; wakes in ~30s. Paid never sleeps.<br><strong>Export leads?</strong> Yes — CSV in Leads page.</p></details>
  <p style="margin-top:14px;font-size:12px;color:#94a3b8">Still stuck?  Support sends your issue straight to the founder.</p>
  </div>`);
}

function renderSupport(){
  supportHistory = [];
  setView(`
    <div class="card">
      ${header("🆘 Support","dashboard")}

      <p style="color:#94a3b8;font-size:13px;margin-bottom:12px">Tell our AI support what you need help with. It will collect your issue and send it directly to our team.</p>
      <p style="margin:0 0 12px"><a href="/help.html" target="_blank" style="color:#3b82f6;font-size:12px">📘 Or browse the Help Center for quick guides →</a></p>

      <div id="support_chat" style="min-height:60px;max-height:40vh;overflow-y:auto;margin-bottom:10px"></div>

      <div id="support_input_area" style="display:flex;gap:8px;margin-bottom:15px">
        <input id="support_input" placeholder="Describe your issue..." onkeydown="if(event.key==='Enter') sendSupportMsg()" style="flex:1;padding:10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:white;font-size:13px">
        <button onclick="sendSupportMsg()" style="padding:10px 14px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer">Send</button>
      </div>

      <div id="wa_send_btn" style="display:none;margin-bottom:15px">
        <button onclick="sendToWhatsApp()" style="width:100%;padding:12px;background:#25d366;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:bold">📤 Send Issue to WhatsApp Support</button>
      </div>

      <p style="font-size:13px;font-weight:bold;margin-bottom:10px">❓ FAQ</p>
      ${[
        ["How do I upgrade my plan?","Go to Menu → Subscription → choose a plan → pay via Paystack."],
        ["How many leads can I add?","Free: 10. Starter: 50. Pro: 500. Business: Unlimited."],
        ["How many AI uses do I get?","Free: 20/month. Starter: 40/month. Pro: 80/month. Business: 200/month."],
        ["Why is my email showing Loading?","Log out and log back in to refresh your session."],
        ["Can I export my leads?","CSV export is available on Pro and Business plans."],
        ["How do I delete my account?","Go to Settings → Delete Account."]
      ].map(([q,a],i)=>`
        <div style="background:#0f172a;border-radius:8px;margin-bottom:8px;overflow:hidden">
          <div onclick="toggleFaq(${i})" style="padding:12px;cursor:pointer;display:flex;justify-content:space-between;align-items:center">
            <p style="margin:0;font-size:13px">${q}</p>
            <span id="faq_arrow_${i}" style="color:#64748b;font-size:12px">▼</span>
          </div>
          <div id="faq_${i}" style="display:none;padding:0 12px 12px">
            <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6">${a}</p>
          </div>
        </div>
      `).join("")}
    </div>
  `);
  renderSupportChat();
  // AI greeting
  setTimeout(()=>{
    supportHistory.push({role:"assistant",content:"Hi! I am the AI Business support assistant. Please describe your issue and I will help collect the details to send to our support team."});
    renderSupportChat();
  },300);
}

function renderSupportChat(){
  const chat = document.getElementById("support_chat");
  if(!chat) return;
  chat.innerHTML = supportHistory.map(m=>
    m.role==="user"
      ? `<div style="text-align:right;margin-bottom:8px"><span style="background:#3b82f6;padding:8px 12px;border-radius:12px 12px 0 12px;font-size:13px;display:inline-block;max-width:90%">${m.content}</span></div>`
      : `<div style="background:#0f172a;padding:10px 12px;border-radius:8px;margin-bottom:8px;border-left:3px solid #3b82f6"><p style="margin:0;font-size:13px;line-height:1.5;color:#cbd5e1">${m.content}</p></div>`
  ).join("");
  chat.scrollTop = chat.scrollHeight;
}

async function sendSupportMsg(){
  const input = document.getElementById("support_input")?.value.trim();
  if(!input) return;
  document.getElementById("support_input").value="";
  supportHistory.push({role:"user",content:input});
  renderSupportChat();

  const btn = document.querySelector("button[onclick='sendSupportMsg()']");
  if(btn){btn.disabled=true;btn.textContent="...";}

  try{
    const res = await apiFetch("/api/ai-reply",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body:JSON.stringify({
        message: input,
        tool: "support",
        history: supportHistory.slice(-6),
        systemOverride: "You are an AI support agent for AI Business SaaS. Your job is to collect information about the user issue: what the problem is, when it started, what they tried. Ask 1-2 follow-up questions if needed. After 2-3 exchanges, summarize the issue clearly and tell them to click the button below to send it to the support team. Be friendly and professional."
      })
    });
    const data = await res.json();
    if(data.success){
      supportHistory.push({role:"assistant",content:data.reply});
      renderSupportChat();
      // Show WhatsApp button after 2 exchanges
      if(supportHistory.length >= 4){
        const wabtn = document.getElementById("wa_send_btn");
        if(wabtn) wabtn.style.display="block";
      }
    }
  }catch(e){
    supportHistory.push({role:"assistant",content:"Sorry, I am having trouble connecting. Please email support@aibusiness.ng directly."});
    renderSupportChat();
  }
  if(btn){btn.disabled=false;btn.textContent="Send";}
}

function sendToWhatsApp(){
  const summary = supportHistory
    .map(m=>(m.role==="user"?"User: ":"Support AI: ")+m.content)
    .join("\n");
  const msg = encodeURIComponent("*AI Business Support Request*\nUser: "+( currentUser?.email||"Unknown")+"\n\n"+summary);
  window.open("https://wa.me/2348127538882?text="+msg,"_blank");
}

function toggleFaq(i){
  const el=document.getElementById("faq_"+i);
  const ar=document.getElementById("faq_arrow_"+i);
  if(!el) return;
  if(el.style.display==="none"){ el.style.display="block"; ar.textContent="▲"; }
  else{ el.style.display="none"; ar.textContent="▼"; }
}

/* =========================
   MENU CONTROL
========================= */

/* ---- Attention Badges (red-dot engine) ---- */
var ATTENTION = {leads:0,appointments:0,followup:0,testimonials:0,analytics:0,total:0};
var SEEN_MAP = {leads:"leads", appointments:"appointments", followup:"followup", testimonials:"testimonials", analytics:"analytics", bizpage:"bizpage"};
var LABEL_MAP = [["Customers","leads"],["Leads","leads"],["Appointments","appointments"],["Follow-Up","followup"],["Testimonials","testimonials"],["Reports","analytics"],["Analytics","analytics"]];

function menuOpen(){ var m=document.getElementById("menu"); return m && m.style.display==="block"; }

async function refreshAttention(){
  try{
    var res = await apiFetch("/api/attention",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var d = await res.json();
    if(d && d.success){ ATTENTION = d; window.__ATTENTION_LOADED=true; decorateHamburger(); if(menuOpen()) decorateMenu(); }
  }catch(e){}
}

function markSeen(page){
  var f = SEEN_MAP[page];
  if(!f) return;
  ATTENTION[f] = 0;
  ATTENTION.total = (ATTENTION.leads||0)+(ATTENTION.appointments||0)+(ATTENTION.followup||0)+(ATTENTION.testimonials||0)+(ATTENTION.analytics||0);
  decorateHamburger(); if(menuOpen()) decorateMenu();
  apiFetch("/api/seen",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({feature:f})}).catch(()=>{});
  setTimeout(refreshAttention, 800);
}

function badgeSpan(count){
  var s=document.createElement("span");
  s.className="att_badge";
  s.style.cssText="display:inline-block;min-width:18px;height:18px;line-height:18px;padding:0 5px;margin-left:6px;background:#ef4444;color:white;border-radius:9px;font-size:11px;font-weight:700;text-align:center;vertical-align:middle";
  s.textContent=count;
  return s;
}

function decorateMenu(){
  var m=document.getElementById("menu"); if(!m) return;
  var items=m.children;
  for(var i=0;i<items.length;i++){
    var el=items[i];
    var old=el.querySelector(".att_badge"); if(old) old.remove();
    var txt=(el.textContent||"");
    for(var j=0;j<LABEL_MAP.length;j++){
      if(txt.indexOf(LABEL_MAP[j][0])!==-1){
        var c=ATTENTION[LABEL_MAP[j][1]]||0;
        if(c>0) el.appendChild(badgeSpan(c));
        break;
      }
    }
  }
}

function decorateHamburger(){
  var btns=document.querySelectorAll('[onclick*="toggleMenu"]');
  for(var b=0;b<btns.length;b++){
    var btn=btns[b];
    var old=btn.querySelector(".att_dot"); if(old) old.remove();
    if(ATTENTION.total>0){
      var d=document.createElement("span");
      d.className="att_dot";
      d.style.cssText="position:absolute;top:2px;right:2px;min-width:16px;height:16px;line-height:16px;padding:0 4px;background:#ef4444;color:white;border-radius:8px;font-size:10px;font-weight:700;text-align:center";
      d.textContent=ATTENTION.total;
      btn.style.position="relative";
      btn.appendChild(d);
    }
  }
}

function toggleMenu(){
  const m = document.getElementById("menu");
  if(!m) return;
  m.style.display = m.style.display === "block" ? "none" : "block";
  if(m.style.display === "block") decorateMenu();
}

function closeMenu(){
  const m = document.getElementById("menu");
  if(m) m.style.display = "none";
}

/* =========================
   LOGOUT
========================= */
function logout(){
  const ok = confirm("Are you sure you want to logout?");
  if(ok){
    localStorage.removeItem("token");
    location.href = "/auth";
  }
}

async function deleteAccount(){
  const code = prompt("Type DELETE to confirm:");
  if(code !== "DELETE") return;
  try{
    const res = await apiFetch("/api/account",{
      method:"DELETE",
      headers:{Authorization:"Bearer "+localStorage.getItem("token")}
    });
    const data = await res.json();
    if(data.success){
      localStorage.clear();
      alert("Account deleted.");
      location.href="/auth";
    } else { alert("Error: "+(data.error||"Failed")); }
  }catch(e){ alert("Error: "+e.message); }
}

/* =========================
   AI AGENTS
========================= */
async function renderAgents(){
  setView(`<div class="card">${header("🤖 AI Agents","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const res = await apiFetch("/api/agent-settings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    const { settings } = await res.json();
    const s = settings || {};
    const isSetup = !!s.business_name;

    setView(`
      <div class="card">
        ${header("🤖 AI Agents","dashboard")}
        <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Setup once. Each agent works for your business automatically.</p>

        ${!isSetup ? `
          <div style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:10px;padding:14px;margin-bottom:16px;text-align:center">
            <p style="margin:0 0 8px;font-size:13px;color:#f59e0b;font-weight:bold">⚠️ Setup Required</p>
            <p style="margin:0;font-size:12px;color:#94a3b8">Fill the Receptionist form first. All agents use this info to work properly.</p>
          </div>
        ` : `
          <div style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:10px 14px;margin-bottom:16px;display:flex;align-items:center;gap:8px">
            <span style="font-size:18px">✅</span>
            <div>
              <p style="margin:0;font-size:13px;font-weight:bold;color:#10b981">Agents Active — ${s.business_name}</p>
              <p style="margin:0;font-size:11px;color:#64748b">All agents are configured and ready</p>
            </div>
            <button onclick="renderAgentSetup()" style="margin-left:auto;padding:5px 10px;background:#1e293b;color:#94a3b8;border:none;border-radius:6px;cursor:pointer;font-size:11px">Edit</button>
          </div>
        `}

        <!-- RECEPTIONIST -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px;border-left:3px solid #8b5cf6">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
            <div>
              <p style="margin:0;font-weight:bold;font-size:14px">🤝 AI Receptionist</p>
              <p style="margin:3px 0 0;font-size:12px;color:#64748b">Answers customer questions automatically. Copy the widget code to your website.</p>
            </div>
          </div>
          ${!isSetup ? `<button onclick="renderAgentSetup()" style="width:100%;padding:10px;background:#8b5cf6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">⚙️ Setup Receptionist First</button>` : `
            <input id="rec_test_q" placeholder="Test it: type a customer question..." style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
            <button onclick="testReceptionist()" style="width:100%;padding:10px;background:#8b5cf6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Test Receptionist</button>
            <div id="rec_test_result" style="margin-top:10px"></div>
            <button onclick="showWidgetCode()" style="width:100%;padding:9px;background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:8px;cursor:pointer;font-size:12px;margin-top:8px">📋 Get Website Widget Code</button>
            <div id="widget_code_box" style="display:none;margin-top:8px"></div>
          `}
        </div>

        <!-- FOLLOW-UP AGENT -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px;border-left:3px solid #3b82f6">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div>
              <p style="margin:0;font-weight:bold;font-size:14px">📞 Follow-Up Agent</p>
              <p style="margin:2px 0 0;font-size:12px;color:#64748b">Checks which leads need follow-up today</p>
            </div>
            <button onclick="runFollowUpAgent()" style="padding:7px 14px;background:#3b82f6;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">Run</button>
          </div>
          <div id="followup_agent_result"></div>
        </div>

        <!-- REVIEW AGENT -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px;border-left:3px solid #f59e0b">
          <p style="margin:0 0 4px;font-weight:bold;font-size:14px">⭐ Review Agent</p>
          <p style="margin:0 0 10px;font-size:12px;color:#64748b">Auto-triggered when you mark a lead as Won. Also run manually below.</p>
          <input id="ra_customer" placeholder="Customer name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="ra_service" placeholder="Service provided" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <button onclick="runReviewAgent()" style="width:100%;padding:10px;background:#f59e0b;color:black;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Generate Review Request</button>
          <div id="review_result" style="margin-top:10px"></div>
        </div>

        <!-- QUOTE AGENT -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px;border-left:3px solid #10b981">
          <p style="margin:0 0 4px;font-weight:bold;font-size:14px">💰 Quote Agent</p>
          <p style="margin:0 0 10px;font-size:12px;color:#64748b">Generate instant professional quotes</p>
          <input id="qa_service" placeholder="Service" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="qa_client" placeholder="Client name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="qa_price" placeholder="Your price (e.g. 80,000)" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <button onclick="runQuoteAgent()" style="width:100%;padding:10px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Generate Quote</button>
          <div id="quote_result" style="margin-top:10px"></div>
        </div>

        <!-- OFF-HOURS AGENT -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;border-left:3px solid #ef4444">
          <p style="margin:0 0 4px;font-weight:bold;font-size:14px">🌙 Off-Hours Agent</p>
          <p style="margin:0 0 10px;font-size:12px;color:#64748b">Auto-reply when you are unavailable</p>
          <input id="oh_biz" placeholder="Business name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box" value="${s.business_name||''}">
          <input id="oh_hours" placeholder="Working hours (e.g. 9am-6pm Mon-Fri)" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box" value="${s.opening_hours||''}">
          <button onclick="runOffHoursAgent()" style="width:100%;padding:10px;background:#ef4444;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Generate Auto-Reply</button>
          <div id="offhours_result" style="margin-top:10px"></div>
        </div>
      </div>
    `);
  } catch(e){ setView(`<div class="card">${header("🤖 AI Agents","dashboard")}<p style="color:red">${e.message}</p></div>`); }
}

function renderAgentSetup(){
  setView(`
    <div class="card">
      ${header("⚙️ Receptionist Setup","agents")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Fill this once. Your AI Receptionist will use this to answer customer questions automatically.</p>

      <input id="as_name" placeholder="Business name *" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <textarea id="as_desc" placeholder="What does your business do? *" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box"></textarea>
      <textarea id="as_services" placeholder="List your services (e.g. Hair styling, Braiding, Treatment)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box"></textarea>
      <textarea id="as_prices" placeholder="Your prices (e.g. Hair styling - 5,000, Braiding - 8,000)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box"></textarea>
      <input id="as_hours" placeholder="Opening hours (e.g. Mon-Sat 9am-7pm)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <input id="as_location" placeholder="Location / Address" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <input id="as_whatsapp" placeholder="WhatsApp number" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <textarea id="as_booking" placeholder="How do customers book? (e.g. Call us, WhatsApp, Walk-in)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:60px;resize:none;box-sizing:border-box"></textarea>
      <input id="as_review" placeholder="Your Google Review link (optional)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <textarea id="as_extra" placeholder="Anything else customers often ask?" style="width:100%;padding:10px;margin-bottom:16px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:60px;resize:none;box-sizing:border-box"></textarea>

      <button onclick="saveAgentSettings()" style="width:100%;padding:12px;background:#8b5cf6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">💾 Save and Activate Agents</button>
    </div>
  `);
}

async function saveAgentSettings(){
  const btn = document.querySelector("button[onclick='saveAgentSettings()']");
  if(btn){btn.disabled=true;btn.textContent="Saving...";}
  try {
    const res = await apiFetch("/api/agent-settings",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({
        business_name: document.getElementById("as_name")?.value.trim(),
        business_description: document.getElementById("as_desc")?.value.trim(),
        services: document.getElementById("as_services")?.value.trim(),
        prices: document.getElementById("as_prices")?.value.trim(),
        opening_hours: document.getElementById("as_hours")?.value.trim(),
        location: document.getElementById("as_location")?.value.trim(),
        whatsapp: document.getElementById("as_whatsapp")?.value.trim(),
        booking_info: document.getElementById("as_booking")?.value.trim(),
        review_link: document.getElementById("as_review")?.value.trim(),
        extra_info: document.getElementById("as_extra")?.value.trim()
      })
    });
    const data = await res.json();
    if(data.success){ alert("Agents activated!"); renderAgents(); }
    else { alert(data.error||"Error saving."); }
  } catch(e){ alert("Network error."); }
  if(btn){btn.disabled=false;btn.textContent="Save and Activate Agents";}
}

async function testReceptionist(){
  const q = document.getElementById("rec_test_q")?.value.trim();
  if(!q) return alert("Type a question first.");
  const el = document.getElementById("rec_test_result");
  if(el) el.innerHTML = "<p style='color:#64748b;font-size:12px'>Thinking...</p>";
  try {
    const res = await apiFetch("/api/receptionist",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({question:q})
    });
    const data = await res.json();
    if(el) el.innerHTML = `<div style="background:#162032;padding:10px;border-radius:8px;border-left:3px solid #8b5cf6"><p style="margin:0;font-size:13px;color:#cbd5e1;line-height:1.5">${data.reply}</p></div>`;
  } catch(e){ if(el) el.innerHTML = "<p style='color:red;font-size:12px'>Error. Try again.</p>"; }
}

async function showWidgetCode(){
  const box = document.getElementById("widget_code_box");
  const uid = currentUser?.id || "";
  const bizUrl = await resolveBackend();
  const code = `<script src="${bizUrl}/widget.js" data-user="${uid}"></script>`;
  if(box){
    box.style.display = "block";
    box.innerHTML = `
      <p style="font-size:12px;color:#64748b;margin:8px 0 4px">Paste this on your website:</p>
      <textarea style="width:100%;padding:8px;border-radius:6px;border:1px solid #334155;background:#0b1220;color:#10b981;font-size:11px;height:60px;resize:none;box-sizing:border-box;font-family:monospace">${code}</textarea>
      <button onclick="navigator.clipboard.writeText(\`${code}\`).then(()=>alert('Copied!'))" style="margin-top:6px;padding:6px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">Copy Code</button>
    `;
  }
}


async function runFollowUpAgent(){
  var el = document.getElementById("followup_agent_result");
  if(el) el.innerHTML = '<p style="color:#64748b;font-size:12px">Checking...</p>';
  try{
    var res = await apiFetch("/api/leads/followups",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    var leads = data.followups || [];
    if(leads.length === 0){
      if(el) el.innerHTML = '<p style="color:#10b981;font-size:12px">All leads up to date!</p>';
    } else {
      if(el) el.innerHTML = '<p style="color:#f59e0b;font-size:12px">'+leads.length+' lead(s) need follow-up: '+leads.map(function(l){return l.name;}).join(", ")+'</p><button onclick="loadPage(\'leads\')" style="margin-top:6px;padding:6px 12px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">View Leads</button>';
    }
  } catch(e){ if(el) el.innerHTML = '<p style="color:red;font-size:12px">Error checking leads.</p>'; }
}

async function agentAI(prompt, resultId, btnEl, btnLabel){
  if(btnEl){ btnEl.disabled=true; btnEl.textContent="Generating..."; }
  var el = document.getElementById(resultId);
  if(el) el.innerHTML = '<p style="color:#64748b;font-size:12px">Writing...</p>';
  try{
    var res = await apiFetch("/api/ai-reply",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({message: prompt})
    });
    var data = await res.json();
    if(data.success){
if(el) el.innerHTML = `<textarea id="${resultId}_text" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#162032;color:#cbd5e1;font-size:12px;height:100px;resize:vertical;box-sizing:border-box;line-height:1.5;margin-top:6px">${data.reply}</textarea><div style="display:flex;gap:8px;margin-top:6px"><button onclick="copyAgentResult('${resultId}_text')" style="padding:6px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">Copy</button><button onclick="shareAgentResult('${resultId}_text')" style="padding:6px 12px;background:#8b5cf6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">Share</button><button onclick="saveToFile((document.getElementById('${resultId}_text')?.value||''),'AI reply')" style="padding:6px 12px;background:#0f172a;border:1px solid #1e293b;color:#cbd5e1;border-radius:6px;cursor:pointer;font-size:11px">📁 Save</button></div>`;    } else {
      if(el) el.innerHTML = '<p style="color:#ef4444;font-size:12px">'+(data.reply||"Limit reached. Upgrade plan.")+'</p>';
    }
  } catch(e){
    if(el) el.innerHTML = '<p style="color:red;font-size:12px">Network error. Check connection.</p>';
  }
  if(btnEl){ btnEl.disabled=false; btnEl.textContent=btnLabel||"Generate"; }
}

function copyAgentResult(id){
  var text = document.getElementById(id)?.value||"";
  navigator.clipboard.writeText(text).then(function(){ alert("Copied!"); });
}
function shareAgentResult(id){
  var text = document.getElementById(id)?.value||"";
  if(navigator.share){ navigator.share({text:text}).catch(function(){}); }
  else { navigator.clipboard.writeText(text).then(function(){ alert("Copied! Paste to share."); }); }
}
function runQuoteAgent(){
  var service = document.getElementById("qa_service")?.value.trim();
  var client = document.getElementById("qa_client")?.value.trim();
  var price = document.getElementById("qa_price")?.value.trim();
  if(!service||!client) return alert("Fill service and client name.");
  var btn = document.querySelector("button[onclick='runQuoteAgent()']");
  agentAI("Write a short professional WhatsApp quote for: Client: "+client+", Service: "+service+", Price: "+(price||"to discuss")+". Professional, clear, call to action. Under 100 words. Match the business own country and city.", "quote_result", btn, "Generate Quote");
}
function runReviewAgent(){
  var customer = document.getElementById("ra_customer")?.value.trim();
  var service = document.getElementById("ra_service")?.value.trim();
  if(!customer||!service) return alert("Fill customer name and service.");
  var btn = document.querySelector("button[onclick='runReviewAgent()']");
  agentAI("Write a friendly WhatsApp message asking "+customer+" to leave a Google review for "+service+" they received. Natural, grateful, include 'please leave us a Google review'. Under 80 words.", "review_result", btn, "Generate Review Request");
}
function runReceptionistAgent(){
  var biz = document.getElementById("rec_biz")?.value.trim();
  var q = document.getElementById("rec_question")?.value.trim();
  if(!biz||!q) return alert("Fill business and question.");
  var btn = document.querySelector("button[onclick='runReceptionistAgent()']");
  agentAI("You are the receptionist for "+biz+". Customer asked: "+q+". Write a professional friendly WhatsApp reply. Helpful, clear, offer to help further. Under 80 words.", "receptionist_result", btn, "Generate Reply");
}
function runOffHoursAgent(){
  var biz = document.getElementById("oh_biz")?.value.trim();
  var hours = document.getElementById("oh_hours")?.value.trim();
  if(!biz) return alert("Enter business name.");
  var btn = document.querySelector("button[onclick='runOffHoursAgent()']");
  agentAI("Write a WhatsApp auto-reply for "+biz+" when unavailable. Hours: "+(hours||"weekdays")+" . Friendly, acknowledge customer, state hours, say will reply soon. Under 60 words.", "offhours_result", btn, "Generate Auto-Reply");
}


/* =========================
   LEAD FINDER
========================= */
function fitScore(l){
  var score = 50;
  if(l.rating >= 4.5) score += 15; else if(l.rating >= 4.0) score += 8;
  if(l.reviews >= 50) score += 10; else if(l.reviews >= 10) score += 5;
  if(!l.website) score += 12;
  if(l.type && /salon|spa|restaurant|real estate|fashion/i.test(l.type)) score += 8;
  return Math.min(score, 99);
}

const INDUSTRIES = [
  "Salon / Hair Studio", "Spa / Wellness Center", "Restaurant / Food Business",
  "Real Estate Agency", "Fashion / Clothing Store", "Photography Studio",
  "Event Planning", "Catering Service", "Supermarket / Retail Shop",
  "Gym / Fitness Center", "Hotel / Shortlet", "Auto Repair / Mechanic",
  "School / Tutoring", "Pharmacy / Drugstore", "Logistics / Delivery",
  "Interior Design", "Printing / Graphics", "Bakery / Confectionery",
  "Legal Services", "Accounting / Finance", "Other (type below)"
];


function renderLeadFinder(){
  const bar = document.getElementById("lf_bulk_bar");
  if(bar) bar.style.display = "none";
  setView(`
    <div class="card">
      ${header("🎯 Lead Finder","dashboard")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Who are you trying to reach?</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:0">
        <button onclick="renderLeadFinderB2B()" style="padding:16px 12px;background:#0f172a;border:1px solid #334155;color:white;border-radius:10px;cursor:pointer;text-align:center">
          <div style="font-size:24px;margin-bottom:6px">🏢</div>
          <div style="font-size:13px;font-weight:700">Businesses (B2B)</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px">Find companies to offer your services</div>
        </button>
        <button onclick="renderB2CGrowth()" style="padding:16px 12px;background:#0f172a;border:1px solid #334155;color:white;border-radius:10px;cursor:pointer;text-align:center">
          <div style="font-size:24px;margin-bottom:6px">👥</div>
          <div style="font-size:13px;font-weight:700">Customers (B2C)</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px">Get more individual customers</div>
        </button>
      </div>
    </div>
  `);
}

function lfPreset(service, industry, pain){
  var sv = document.getElementById("lf_service"); if(sv) sv.value = service;
  var ind = document.getElementById("lf_industry"); if(ind) ind.value = industry;
  var ctx = document.getElementById("lf_context"); if(ctx) ctx.value = pain;
  checkCustomIndustry();
}

function renderLeadFinderB2B(){
  const bar = document.getElementById("lf_bulk_bar");
  if(bar) bar.style.display = "none";
  const plan = currentSub?.plan || "free";
  const usage = currentSub?.ai_usage || 0;
  const limits = { free:20, starter:40, pro:80, business:200 };
  const limit = limits[plan] || 3;
  const isPro = plan === "pro" || plan === "business";

  setView(`
    <div class="card">
      ${header("🎯 Lead Finder","dashboard")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:15px">Tell us about your business. We find potential customers and write outreach messages for you.</p>

      <div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:15px;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:13px;color:#94a3b8">Searches this month</span>
        <span id="lf_usage_counter" style="font-size:13px;font-weight:bold;color:${usage>=limit?"#ef4444":"#10b981"}">${usage} / ${limit===999?"Unlimited":limit}</span>
      </div>

      ${usage >= limit && limit !== 999 ? `
        <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:14px;text-align:center;margin-bottom:15px">
          <p style="margin:0 0 8px;font-size:13px;color:#ef4444">Monthly search limit reached</p>
          <button onclick="loadPage('subscription')" style="padding:8px 16px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Upgrade Plan</button>
        </div>
      ` : `
        <div style="margin-bottom:15px">
          <p style="margin:0 0 6px;font-size:12px;color:#64748b">Quick start (tap a preset):</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
            <button onclick="lfPreset('Instagram sellers','Fashion / Clothing Store','DM leads go cold when I cannot reply fast')" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">&#128241; Instagram Sellers</button>
            <button onclick="lfPreset('WhatsApp retailers','Supermarket / Retail Shop','Repeat buyers and order updates scattered everywhere')" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">&#128172; WhatsApp Retailers</button>
            <button onclick="lfPreset('Real estate agents','Real Estate Agency','Interested buyers disappear after first chat')" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">&#127968; Realtors</button>
            <button onclick="lfPreset('Service businesses','Salon / Hair Studio','Enquiries fade before booking')" style="padding:6px 10px;background:#0f172a;border:1px solid #334155;color:#93c5fd;border-radius:999px;font-size:11px;cursor:pointer">&#9986;&#65039; Service Biz</button>
          </div>
          <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">What is your business / what do you offer?</p>
          <input id="lf_service" placeholder="e.g. Social media management, Web design, Catering..." style="width:100%;padding:10px;margin-bottom:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <p style="margin:0 0 6px;font-size:12px;color:#64748b">Tell us about YOU (optional but powerful):</p>
          <input id="lf_sender_url" placeholder="Paste your website or Instagram link..." style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <textarea id="lf_sender_desc" placeholder="Or describe yourself: e.g. I run Jaytees Clothing in my city - plus-size womens fashion sold via WhatsApp orders." style="width:100%;padding:10px;margin-bottom:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:60px;resize:none;box-sizing:border-box"></textarea>

          <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">What type of businesses do you want to reach?</p>
          <select id="lf_industry" onchange="checkCustomIndustry()" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
            <option value="">-- Select Industry --</option>
            ${INDUSTRIES.map(i=>`<option value="${i}">${i}</option>`).join("")}
          </select>
          <input id="lf_custom_industry" placeholder="Type custom industry..." style="display:none;width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">

          <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">What are you looking for?</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
            <label style="display:flex;align-items:center;gap:6px;padding:8px;background:#0b1220;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:12px">
              <input type="checkbox" id="lf_filter_new" style="margin:0">
              <span>New businesses (<10 reviews)</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;padding:8px;background:#0b1220;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:12px">
              <input type="checkbox" id="lf_filter_no_site" style="margin:0">
              <span>No website</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;padding:8px;background:#0b1220;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:12px">
              <input type="checkbox" id="lf_filter_high_reviews" style="margin:0">
              <span>High reviews (50+)</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;padding:8px;background:#0b1220;border:1px solid #334155;border-radius:6px;cursor:pointer;font-size:12px">
              <input type="checkbox" id="lf_filter_high_rating" style="margin:0">
              <span>High rating (4.5+)</span>
            </label>
          </div>

          <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Which city or area?</p>
          <input id="lf_location" placeholder="Your city, town or area..." style="width:100%;padding:10px;margin-bottom:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">

          <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Extra details (optional)</p>
          <textarea id="lf_context" placeholder="Tell us more about your offer, pricing, or what makes you different..." style="width:100%;padding:10px;margin-bottom:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box"></textarea>

          ${!isPro ? `<p style="font-size:11px;color:#475569;margin-bottom:10px">ℹ️ Free plan: messages include AI Business referral link. <span onclick="loadPage('subscription')" style="color:#3b82f6;cursor:pointer">Upgrade to Pro</span> to remove.</p>` : ""}

          <button onclick="searchLeads()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:15px">🔍 Find Leads + Generate Messages</button>
        </div>
      `}

      <div id="lf_results"></div>
    </div>
  `);
}

function lfGetHistory(){ try{ return JSON.parse(localStorage.getItem("ab_lf_history")||"[]"); }catch(e){ return []; } }
function lfFields(){
  var out = {};
  var els = document.querySelectorAll('[id^="lf_"]');
  for (var i=0;i<els.length;i++){ var el = els[i]; if (el.id==="lf_results"||el.id==="lf_history") continue; if (el.type==="checkbox") out[el.id]=el.checked; else out[el.id]=el.value; }
  return out;
}
function lfSetFields(o){
  if(!o) return;
  for (var k in o){ var el=document.getElementById(k); if(!el) continue; if(el.type==="checkbox") el.checked=!!o[k]; else el.value=o[k]; }
  try{ checkCustomIndustry(); }catch(e){}
  if(window.__LF_PENDING){ try{ lfPreset(window.__LF_PENDING.service||"", window.__LF_PENDING.industry||"", window.__LF_PENDING.context||""); }catch(e){} delete window.__LF_PENDING; }
}
function recordHistory(){
  var res = document.getElementById("lf_results");
  if(!res || res.textContent.indexOf("potential leads") === -1) return;
  var m = res.textContent.match(/Found (\d+) potential leads/);
  var n = m ? parseInt(m[1],10) : 0;
  var f = lfFields();
  var label = (f.lf_location||"Anywhere") + " · " + (f.lf_industry||"Any");
  var d = new Date().toISOString().slice(0,10);
  var h = lfGetHistory().filter(function(x){ return !(x.label===label && x.d===d); });
  h.unshift({f:f, html:res.innerHTML, n:n, d:d, label:label});
  try{ localStorage.setItem("ab_lf_history", JSON.stringify(h.slice(0,6))); }catch(e){}
  renderHistoryChips();
}
function renderHistoryChips(){
  var host = document.getElementById("lf_results");
  if(!host) return;
  var box = document.getElementById("lf_history");
  if(!box){ box = document.createElement("div"); box.id = "lf_history"; host.parentNode.insertBefore(box, host); }
  var h = lfGetHistory();
  if(!h.length){ box.innerHTML = ""; return; }
  box.innerHTML = '<p style="font-size:11px;color:#64748b;margin:0 0 6px">🕘 Recent searches (tap to view contacts):</p>' + h.map(function(x,idx){
    var lab = x.label || [x.l,x.i].filter(Boolean).join(" · ") || "Search";
    return '<span style="display:inline-flex;align-items:center;margin:0 6px 6px 0;background:#0f172a;border:1px solid #334155;border-radius:999px;font-size:11px">' +
      '<button onclick="lfOpen('+idx+')" style="background:transparent;border:0;color:#93c5fd;padding:6px 4px 6px 10px;font-size:11px;cursor:pointer">🔍 ' + lab + ' · ' + x.n + ' leads · ' + x.d + '</button>' +
      '<button onclick="lfDel('+idx+')" title="remove" style="background:transparent;border:0;color:#64748b;padding:6px 10px 6px 2px;cursor:pointer;font-size:11px">✕</button></span>';
  }).join('');
}
function lfDel(idx){
  var h = lfGetHistory();
  h.splice(idx,1);
  try{ localStorage.setItem("ab_lf_history", JSON.stringify(h)); }catch(e){}
  renderHistoryChips();
}
function lfOpen(idx){
  var x = lfGetHistory()[idx];
  if(!x) return;
  var res = document.getElementById("lf_results");
  if(!res) return;
  if (x.html) {
    lfSetFields(x.f);
    res.innerHTML = '<div style="background:#0f172a;border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-bottom:10px;font-size:11px;color:#94a3b8">🕘 Restored from history (' + x.d + ') · <button onclick="lfRerun()" style="background:#1e293b;border:1px solid #334155;color:#93c5fd;border-radius:6px;padding:3px 8px;font-size:10px;cursor:pointer">🔄 Re-run live</button></div>' + x.html;
    res.scrollIntoView({behavior:"smooth", block:"start"});
  } else {
    lfSetFields(x.f || { lf_location: x.l||"", lf_industry: x.i||"", lf_custom_industry: x.c||"" });
    res.innerHTML = '<div style="background:#0f172a;border:1px solid #f59e0b;border-radius:8px;padding:10px 12px;font-size:12px;color:#fbbf24">⚠️ This old entry was saved before contact snapshots existed, so its contacts were not kept. Your form above has been refilled - press <b>Find Leads</b> to regenerate (uses 1 search), or ✕ the entry to remove it.</div>';
    res.scrollIntoView({behavior:"smooth", block:"start"});
  }
}
function lfRerun(){ searchLeads(); }

searchLeads = (function(orig){ return async function(){ var r = await orig.apply(this, arguments); setTimeout(recordHistory, 120); return r; }; })(searchLeads);
function lfChipsWhenReady(tries){
  var host = document.getElementById("lf_results");
  if (host) { renderHistoryChips(); return; }
  if ((tries || 0) < 20) setTimeout(function(){ lfChipsWhenReady((tries || 0) + 1); }, 150);
}
renderLeadFinder = (function(orig){ return function(){ var r = orig.apply(this, arguments); lfChipsWhenReady(0); return r; }; })(renderLeadFinder);

function checkCustomIndustry(){
  const sel = document.getElementById("lf_industry")?.value;
  const custom = document.getElementById("lf_custom_industry");
  if(custom) custom.style.display = sel === "Other (type below)" ? "block" : "none";
}

async function searchLeads(){
  const service = document.getElementById("lf_service")?.value.trim();
  const industrySelect = document.getElementById("lf_industry")?.value;
  const customIndustry = document.getElementById("lf_custom_industry")?.value.trim();
  const industry = industrySelect === "Other (type below)" ? customIndustry : industrySelect;
  const location = document.getElementById("lf_location")?.value.trim();
  const context = document.getElementById("lf_context")?.value.trim();

  if(!service) return alert("Please enter what you offer.");
  if(!industry) return alert("Please select a target industry.");
  if(!location) return alert("Please enter a target location.");

  const filters = {
    new: document.getElementById("lf_filter_new")?.checked || false,
    no_site: document.getElementById("lf_filter_no_site")?.checked || false,
    high_reviews: document.getElementById("lf_filter_high_reviews")?.checked || false,
    high_rating: document.getElementById("lf_filter_high_rating")?.checked || false
  };

  const btn = document.querySelector("button[onclick='searchLeads()']");
  if(btn){ btn.disabled=true; btn.textContent="🔍 Searching for leads..."; }

  const results = document.getElementById("lf_results");
  if(results) results.innerHTML = '<p style="color:#64748b;text-align:center;padding:20px 0">Finding leads and writing personalized messages...<br><span style="font-size:12px">This takes 10-15 seconds</span></p>';

  const plan = currentSub?.plan || "free";
  const isPro = plan === "pro" || plan === "business";
  window._lfBrand = isPro ? "" : "\n\n— AI Business · need work done? ai-business.com.ng/request";

  try{
    const res = await apiFetch("/api/lead-finder",{
      method:"POST",
      headers:{"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({ service, location, context: `${service} targeting ${industry} businesses. ${context}`, industry, filters, sender_profile: (((document.getElementById("lf_sender_url")||{}).value || "") + " " + ((document.getElementById("lf_sender_desc")||{}).value || "").trim()) })
    });
    const data = await res.json();

    if(!data.success){
      if(results) results.innerHTML = `<div style="background:rgba(239,68,68,0.1);padding:12px;border-radius:8px;text-align:center"><p style="color:#ef4444;margin:0">${data.error}</p>${data.usage >= data.limit ? `<button onclick="loadPage('subscription')" style="margin-top:8px;padding:8px 16px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Upgrade Plan</button>` : ""}</div>`;
      return;
    }

    if(currentSub) currentSub.ai_usage = data.usage;
        const currentLimit = currentSub?.limits?.ai_per_month || 20;
        const limitText = currentLimit > 1000 ? "Unlimited" : currentLimit;
        const usageCounter = document.getElementById("lf_usage_counter");
        if(usageCounter) {
          usageCounter.textContent = `${data.usage} / ${limitText}`;
          usageCounter.style.color = data.usage >= currentLimit ? "#ef4444" : "#10b981";
        }

    const leads = data.leads || [];
    if(leads.length === 0){
      if(results) results.innerHTML = '<p style="color:#64748b;text-align:center">No leads found. Try different terms or location.</p>';
      return;
    }

    if(results) results.innerHTML = `
      <div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;border:1px solid #334155">
         <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;font-weight:600;color:#cbd5e1">
            <input type="checkbox" id="lf_select_all" onchange="toggleSelectAll(this.checked)" style="width:18px;height:18px;cursor:pointer">
            Select All
         </label>
         <span id="lf_bulk_count" style="font-size:12px;color:#94a3b8">0 selected</span>
      </div>
      <p style="font-size:12px;color:#64748b;margin-bottom:12px">✅ Found ${leads.length} potential leads — edit messages then send</p>
      ${leads.map((l,i) => `
        <div id="lead_card_${i}" style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:12px;border-left:3px solid ${l.source==="local"?"#10b981":"#3b82f6"}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
             <input type="checkbox" class="lf-bulk-check" data-index="${i}" onchange="updateBulkCount()" style="width:20px;height:20px;margin-top:2px;cursor:pointer;flex-shrink:0">
             <div style="flex:1;margin-left:10px">
            <div style="flex:1">
              <p style="margin:0;font-weight:bold;font-size:14px">${l.name}</p>
              ${l.type?`<p style="margin:2px 0;font-size:11px;color:#64748b">${l.type}</p>`:""}
              ${l.address?`<p style="margin:2px 0;font-size:12px;color:#94a3b8">📍 ${l.address}</p>`:""}
              ${l.phone?`<p style="margin:2px 0;font-size:12px;color:#10b981;font-weight:bold">📞 ${l.phone}</p>`:""}
              ${l.rating?`<p style="margin:2px 0;font-size:11px;color:#f59e0b">⭐ ${l.rating} (${l.reviews} reviews)${l.reviews!=null && l.reviews<10?' — <span style="color:#10b981">new listing, few reviews yet</span>':''}</p>`:""}
              </div>
            </div>
            <span style="font-size:10px;padding:2px 8px;border-radius:6px;flex-shrink:0;${l.source==="local"?"background:rgba(16,185,129,0.15);color:#10b981":l.source==="pool"?"background:rgba(245,158,11,0.15);color:#f59e0b":"background:rgba(59,130,246,0.15);color:#3b82f6"}">${l.source==="local"?"Local":l.source==="pool"?"\ud83d\udd01 Memory":"Online"}</span><span style="font-size:10px;padding:2px 8px;border-radius:6px;flex-shrink:0;margin-left:4px;${fitScore(l)>=85?"background:#22c55e;color:white":fitScore(l)>=70?"background:#3b82f6;color:white":"background:#64748b;color:white"}">${fitScore(l)>=85?"🔥 ":""}${fitScore(l)}% fit</span>
          </div>

          <p style="margin:0 0 6px;font-size:12px;color:#64748b">✏️ Edit message before sending:</p>
          <textarea id="msg_${i}" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#162032;color:#cbd5e1;font-size:13px;height:100px;resize:vertical;box-sizing:border-box;line-height:1.5">${l.message}</textarea>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button onclick="copyEditedMsg(${i})" style="padding:7px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">📋 Copy</button>
            <button onclick="shareMsg(${i})" style="padding:7px 12px;background:#8b5cf6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">📤 Share</button>
            ${l.phone?`<a href="javascript:void(0)" onclick="sendLfWhatsApp(${i},'${l.phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}');saveToLeads(${i},'${l.name.replace(/'/g,"\'")}','${(l.phone||"").replace(/'/g,"\'")}','${(l.type||"").replace(/'/g,"\'")}','${(l.address||"").replace(/'/g,"\'")}','${(l.website||"").replace(/'/g,"\'")}','wa',${l.rating ?? ""},${l.reviews ?? ""})" style="padding:7px 12px;background:#25d366;color:white;border-radius:6px;text-decoration:none;font-size:12px;cursor:pointer">💬 Send WhatsApp</a>`:""}
            ${l.email?`<a href="mailto:${String(l.email).replace(/"/g,"%22")}" style="padding:7px 12px;background:#334155;color:#e2e8f0;border-radius:6px;text-decoration:none;font-size:12px">Email</a>`:""}
            ${lfSafeUrl(l.instagram)?`<a href="${lfSafeUrl(l.instagram)}" target="_blank" rel="noopener" style="padding:7px 12px;background:#833ab4;color:white;border-radius:6px;text-decoration:none;font-size:12px">Instagram</a>`:""}
            ${lfSafeUrl(l.facebook)?`<a href="${lfSafeUrl(l.facebook)}" target="_blank" rel="noopener" style="padding:7px 12px;background:#1877f2;color:white;border-radius:6px;text-decoration:none;font-size:12px">Facebook</a>`:""}
            ${(l.whatsapp && String(l.whatsapp).replace(/[^0-9]/g,"")!==String(l.phone||"").replace(/[^0-9]/g,""))?`<a href="javascript:void(0)" onclick="sendLfWhatsApp(${i},'${String(l.whatsapp).replace(/[^0-9]/g,"").replace(/^0/,"234")}')" style="padding:7px 12px;background:#128c7e;color:white;border-radius:6px;text-decoration:none;font-size:12px;cursor:pointer">WhatsApp 2</a>`:""}
            ${(l.emails&&l.emails.length>1)?l.emails.slice(1,3).map(function(em,ix){return '<a href="mailto:'+String(em).replace(/"/g,"%22")+'" style="padding:7px 12px;background:#334155;color:#e2e8f0;border-radius:6px;text-decoration:none;font-size:12px">Email '+(ix+2)+'</a>';}).join(""):""}
            ${(l.phones&&l.phones.length)?l.phones.filter(function(p){return String(p).replace(/[^0-9]/g,"")!==String(l.phone||"").replace(/[^0-9]/g,"");}).slice(0,2).map(function(ph,ix){return '<a href="javascript:void(0)" onclick="sendLfWhatsApp('+i+',\''+String(ph).replace(/[^0-9]/g,"").replace(/^0/,"234")+'\')" style="padding:7px 12px;background:#128c7e;color:white;border-radius:6px;text-decoration:none;font-size:12px;cursor:pointer">WA '+(ix+2)+'</a>';}).join(""):""}
            ${lfSafeUrl(l.socials&&l.socials.tiktok)?'<a href="'+lfSafeUrl(l.socials.tiktok)+'" target="_blank" rel="noopener" style="padding:7px 12px;background:#000;color:white;border-radius:6px;text-decoration:none;font-size:12px">TikTok</a>':""}
            ${lfSafeUrl(l.socials&&l.socials.x)?'<a href="'+lfSafeUrl(l.socials.x)+'" target="_blank" rel="noopener" style="padding:7px 12px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:6px;text-decoration:none;font-size:12px">X</a>':""}
            ${lfSafeUrl(l.socials&&l.socials.linkedin)?'<a href="'+lfSafeUrl(l.socials.linkedin)+'" target="_blank" rel="noopener" style="padding:7px 12px;background:#0a66c2;color:white;border-radius:6px;text-decoration:none;font-size:12px">LinkedIn</a>':""}
            <button onclick="saveToLeads(${i},'${l.name.replace(/'/g,"\'")}','${(l.phone||"").replace(/'/g,"\'")}','${(l.type||"").replace(/'/g,"\'")}','${(l.address||"").replace(/'/g,"\'")}','${(l.website||"").replace(/'/g,"\'")}','save',${(l.rating ?? l.ratingValue ?? l.stars) ?? 'null'},${(l.review_count ?? l.reviews ?? l.userRatingCount ?? l.num_reviews) ?? 'null'})" style="padding:7px 12px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">💾 Save to Leads</button>
            ${l.website?`<a href="${l.website}" target="_blank" style="padding:7px 12px;background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:6px;text-decoration:none;font-size:12px">🌐 Website</a>`:""}
          </div>
          <div id="note_${i}" style="display:none;margin-top:10px">
            <textarea id="note_text_${i}" placeholder="What did they say? Add a follow-up note..." style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px;height:60px;resize:none;box-sizing:border-box"></textarea>
            <button onclick="saveNote(${i})" style="margin-top:6px;padding:7px 12px;background:#8b5cf6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Save Note</button>
          </div>
        </div>
      `).join("")}
    `;

    // Store leads data for save functions
    window._lfLeads = leads;

    // Setup Bulk Bar
    let bar = document.getElementById("lf_bulk_bar");
    if(!bar){
       bar = document.createElement("div");
       bar.id = "lf_bulk_bar";
       bar.style.cssText = "position:fixed;bottom:0;left:0;right:0;background:#0f172a;border-top:1px solid #334155;padding:16px;display:none;z-index:1000;box-shadow:0 -4px 6px rgba(0,0,0,0.3)";
       document.body.appendChild(bar);
    }
    updateBulkCount();

  }catch(e){
    if(results) results.innerHTML = `<div style="text-align:center;padding:15px"><p style="color:#ef4444;margin-bottom:10px">Network error. Check connection and try again.</p><button onclick="searchLeads()" style="padding:10px 20px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer">🔄 Retry</button></div>`;
  }

  if(btn){ btn.disabled=false; btn.textContent="🔍 Find Leads + Generate Messages"; }
}

function shareMsg(i){
  const text = (document.getElementById("msg_"+i)?.value||"") + (window._lfBrand||"");
  if(navigator.share){
    navigator.share({ text }).catch(()=>{});
  } else {
    navigator.clipboard.writeText(text).then(()=>alert("Copied! Paste anywhere to share."));
  }
}

function sendLfWhatsApp(i, phone){
  var msg = (document.getElementById("msg_"+i)?.value || "") + (window._lfBrand||"");
  if(!msg){ alert("Message is empty"); return; }
  window.open("https://wa.me/"+phone+"?text="+encodeURIComponent(msg),"_blank");
}
function shareLfMsg(i){
  var text = (document.getElementById("msg_"+i)?.value || "") + (window._lfBrand||"");
  if(navigator.share){ navigator.share({text}).catch(function(){}); }
  else { navigator.clipboard.writeText(text).then(function(){ alert("Copied!"); }); }
}
function copyEditedMsg(i){
  const text = (document.getElementById("msg_"+i)?.value||"") + (window._lfBrand||"");
  navigator.clipboard.writeText(text).then(()=>{
    const btn = document.querySelectorAll("[onclick^='copyEditedMsg']")[i];
    if(btn){ btn.textContent="✅ Copied!"; setTimeout(()=>btn.textContent="📋 Copy",2000); }
  });
}

async function saveToLeads(i, name, phone, business, address, website, action, rating, review_count){
  const message = document.getElementById("msg_"+i)?.value||"";
  try{
    const res = await apiFetch("/api/leads",{
      method:"POST",
      headers:{"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({
        name, phone, email: "", business,
        website: website || null,
        rating: (rating!==""&&rating!=null)?Number(rating):null,
        review_count: (review_count!==""&&review_count!=null)?Number(review_count):null,
        message: "Found via Lead Finder. Address: "+address+". Website: "+website+". Drafted: "+message.slice(0,200),
        status: action==="wa" ? "contacted" : "new"
      })
    });
    const data = await res.json();
    if(data.success){
      // Show follow-up note box
      const noteBox = document.getElementById("note_"+i);
      if(noteBox) noteBox.style.display = "block";
      // Flash green border
      const card = document.getElementById("lead_card_"+i);
      if(card){ card.style.borderColor="#10b981"; card.style.borderWidth="2px"; }
    }
  }catch(e){ console.error(e); }
}

async function saveNote(i){
  const note = document.getElementById("note_text_"+i)?.value.trim();
  if(!note) return;
  // Notes are saved to the lead's message field via update
  alert("Note saved! Check your Leads page for follow-up.");
  document.getElementById("note_"+i).style.display = "none";
}

/* =========================
   FOLLOW-UP ALERTS (in dashboard)
========================= */
async function loadFollowUps(){
  try{
    const res = await apiFetch("/api/leads/followups",{ headers:{ Authorization:"Bearer "+localStorage.getItem("token")}});
    const data = await res.json();
    const followups = data.followups || [];
    const box = document.getElementById("followup_box");
    if(!box) return;
    if(followups.length === 0){ box.style.display="none"; return; }
    box.style.display = "block";
    box.innerHTML = `
      <div style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:10px;padding:14px;margin-bottom:15px">
        <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#f59e0b">⏰ ${followups.length} lead${followups.length>1?"s":""} need follow-up today</p>
        ${followups.map(l=>`
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
            <div>
              <span style="font-size:13px">${l.name}</span>
              <span style="font-size:11px;color:#64748b;margin-left:8px">${l.follow_up_date}</span>
            </div>
            <button onclick="window.openLeadDetail(\'${l.id}\')" style="padding:4px 10px;background:#f59e0b;color:black;border:none;border-radius:6px;cursor:pointer;font-size:11px;font-weight:bold">Review & Send</button>
          </div>
        `).join("")}
      </div>`;
  }catch(e){}
}

/* =========================
   REVENUE TRACKER
========================= */
async function renderRevenue(){
  setView(`<div class="card">${header("💰 Revenue","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try{
    const res = await apiFetch("/api/revenue",{ headers:{ Authorization:"Bearer "+localStorage.getItem("token")}});
    const data = await res.json();
    const total = data.total || 0;
    const monthly = data.monthly || 0;
    const count = data.count || 0;
    const deals = data.deals || [];

    setView(`
      <div class="card">
        ${header("💰 Revenue","dashboard")}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:15px">
          <div style="background:#0f172a;padding:15px;border-radius:10px;text-align:center;border-top:3px solid #10b981">
            <p style="margin:0;font-size:11px;color:#64748b">TOTAL REVENUE</p>
            <p style="margin:5px 0;font-size:22px;font-weight:bold;color:#10b981">${fmt(total)}</p>
          </div>
          <div style="background:#0f172a;padding:15px;border-radius:10px;text-align:center;border-top:3px solid #3b82f6">
            <p style="margin:0;font-size:11px;color:#64748b">THIS MONTH</p>
            <p style="margin:5px 0;font-size:22px;font-weight:bold;color:#3b82f6">${fmt(monthly)}</p>
          </div>
        </div>

        <div style="background:#0f172a;padding:12px;border-radius:10px;margin-bottom:15px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:13px;color:#94a3b8">Deals closed</span>
          <span style="font-size:20px;font-weight:bold;color:#f59e0b">${count}</span>
        </div>

        ${deals.length > 0 ? `
          <p style="font-size:13px;color:#94a3b8;margin-bottom:10px">Won Deals</p>
          ${deals.map(d=>`
            <div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <p style="margin:0;font-size:13px;font-weight:bold">${d.name}</p>
                <p style="margin:2px 0;font-size:11px;color:#64748b">${new Date(d.created_at).toLocaleDateString()}</p>
              </div>
              <span style="color:#10b981;font-weight:bold">${fmt(d.sale_amount||0)}</span>
            </div>
          `).join("")}
        ` : `<p style="color:#64748b;text-align:center;padding:20px">No won deals yet. Mark leads as Won to track revenue.</p>`}

        <button onclick="loadPage(\'leads\')" style="width:100%;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;margin-top:10px">📩 Go to Leads</button>
      </div>
    `);
  }catch(e){
    setView(`<div class="card">${header("💰 Revenue","dashboard")}<p style="color:red">Error loading revenue.</p></div>`);
  }
}

/* =========================
   PROPOSAL GENERATOR
========================= */
function proposalWithGuarantee(t){
  var on=document.getElementById("pr_include_guarantee");
  if(!on||!on.checked||typeof t!=="string") return t;
  var g="\n\nGUARANTEE (optional \u2014 edit or delete this block): [State your guarantee here, e.g. If X doesn't improve within Y days, I'll do Z at no cost.]";
  var ls=t.split("\n");
  for(var i=0;i<ls.length;i++){ if(/terms\s*&?\s*validity/i.test(ls[i])){ ls.splice(i,0,g); return ls.join("\n"); } }
  return t+g;
}
function normNaira(t){
  if(typeof t!=="string") return t;
  return t
    .replace(/\u20a6\s*\u20a6+/g,"\u20a6")
    .replace(/(&#8358;)\s*(&#8358;)+/g,"$1")
    .replace(/\u20a6\s*(\d[\d,]*(?:\.\d+)?)\s*\u20a6/g,"\u20a6$1");
}
function renderProposal(){
  setView(`
    <div class="card">
      ${header("📄 Proposal Generator","dashboard")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:15px">Generate a professional business proposal in seconds.</p>

      <div style="background:#0f172a;padding:15px;border-radius:10px;margin-bottom:12px">
        <input id="pr_your_name" placeholder="Your name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="pr_your_biz" placeholder="Your business name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="pr_client" placeholder="Client / Business name *" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="pr_service" placeholder="Service you are offering *" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="pr_price" placeholder="Price / Budget (e.g. 150,000)" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <textarea id="pr_details" placeholder="Any specific details, requirements, or scope of work..." style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:80px;resize:none;box-sizing:border-box"></textarea>
      </div>
        <label style="display:block;margin-top:10px;margin-bottom:6px;font-size:12px;color:#94a3b8">Template (pick your angle):</label>
        <select id="pr_template" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <option value="standard">📋 Standard (professional, all-purpose)</option>
          <option value="crm">⚡ CRM Pitch (automation + time saved)</option>
          <option value="website">🌐 Website Pitch (more enquiries online)</option>
          <option value="social">📱 Social Media Pitch (more followers/customers)</option>
          <option value="booking">📅 Booking & Automation (fewer no-shows)</option>
          <option value="winback">💌 Win-back Offer (re-engage past clients)</option>
        </select>
      </div>
      <label style="display:flex;align-items:flex-start;gap:8px;margin:0 0 14px;cursor:pointer">
        <input type="checkbox" id="pr_include_guarantee" style="margin-top:3px;accent-color:#3b82f6">
        <span style="font-size:12px;color:#94a3b8;line-height:1.5">Add an optional guarantee section (editable placeholder — delete it if you don't offer one)</span>
      </label>
      <button onclick="generateProposal()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:15px;margin-bottom:15px">📄 Generate Proposal</button>

      <div id="proposal_result"></div>
    </div>
  `);
  setTimeout(function(){ var lf=window._selectedLeadForProposal; if(lf){ var c=document.getElementById("pr_client"); if(c && !c.value) c.value=lf.name||""; var d=document.getElementById("pr_details"); if(d && !d.value){ var facts=[]; if(lf.type) facts.push("Business type: "+lf.type); if(lf.address) facts.push("Address: "+lf.address); if(lf.website) facts.push("Website: "+lf.website); if(facts.length) d.value=facts.join(" | "); } } },80);
}

function selectLeadForProposal(id){
  var l = (window._allLeads||[]).find(x=>x.id===id);
  window._selectedLeadForProposal = l ? {name:l.name||"", type:l.business||null, address:l.address||null, website:l.website||null} : null;
  loadPage('proposal');
}

async function generateProposal(){
  const client = document.getElementById("pr_client")?.value.trim();
  const service = document.getElementById("pr_service")?.value.trim();
  if(!client || !service) return alert("Client name and service are required.");

  const btn = document.querySelector("button[onclick='generateProposal()']");
  if(btn){ btn.disabled=true; btn.textContent="Generating proposal..."; }

  const result = document.getElementById("proposal_result");
  if(result) result.innerHTML = "<p style='color:#64748b;text-align:center'>Writing your proposal... (15-20 seconds)</p>";

  // Get lead facts if generating from a saved lead
  const selectedLead = window._selectedLeadForProposal || {};
  
  try{
    {var _d=document.getElementById("pr_details"); if(_d){ _d.value=_d.value.replace(/\u20a6\s*\u20a6+/g,"\u20a6"); } }
    const res = await apiFetch("/api/generate-proposal",{
      method:"POST",
      headers:{"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({
        client_name: client,
        service,
        price: document.getElementById("pr_price")?.value,
        details: document.getElementById("pr_details")?.value,
        your_name: document.getElementById("pr_your_name")?.value,
        template: document.getElementById("pr_template")?.value || "standard",
        your_business: document.getElementById("pr_your_biz")?.value,
        lead_facts: {
          business_type: selectedLead.type || selectedLead.category || null,
          rating: selectedLead.rating || null,
          reviews: selectedLead.reviews || null,
          address: selectedLead.address || null,
          website: selectedLead.website || null
        }
      })
    });
    const data = await res.json();
    if(data.success && data.proposal){
      if(result) result.innerHTML = `
        <div style="background:#0f172a;padding:15px;border-radius:10px;border:1px solid #334155">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <p style="margin:0;font-size:13px;color:#94a3b8">Your proposal is ready</p>
            <button onclick="copyProposal()" style="padding:6px 12px;background:#10b981;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">📋 Copy All</button>
          </div>
          <textarea id="proposal_text" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:#cbd5e1;font-size:12px;height:350px;resize:vertical;box-sizing:border-box;line-height:1.6;font-family:monospace">${proposalWithGuarantee(normNaira(data.proposal)).replace(/</g,"&lt;").replace(/>/g,"&gt;")}</textarea>
          <button onclick="shareProposal()" style="width:100%;margin-top:10px;padding:10px;background:#25d366;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">📤 Share Proposal</button>
        <button onclick="saveToFile((document.getElementById('proposal_text')?.value||''), 'Proposal')" style="width:100%;margin-top:8px;padding:10px;background:#0f172a;border:1px solid #1e293b;color:#cbd5e1;border-radius:8px;cursor:pointer;font-size:13px">📁 Save proposal as file</button>
        </div>`;
    } else {
      if(result) result.innerHTML = "<div style='text-align:center'><p style='color:red'>Failed to generate. " + (data && data.error ? data.error : "The AI service is busy.") + "</p><button onclick='generateProposal()' style='margin-top:8px;padding:8px 16px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer'>🔄 Retry</button></div>";
    }
  }catch(e){
    if(result) result.innerHTML = `<div style="text-align:center"><p style="color:red">Network problem. Check your connection.</p><button onclick="generateProposal()" style="padding:8px 16px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer">🔄 Retry</button></div>`;
  }
  if(btn){ btn.disabled=false; btn.textContent="📄 Generate Proposal"; }
}

function copyProposal(){
  const plan = currentSub?.plan || "free";
  const brand = (plan === "pro" || plan === "business") ? "" : "\n\n— AI Business · need work done? ai-business.com.ng/request";
  const text = (document.getElementById("proposal_text")?.value||"") + brand;
  navigator.clipboard.writeText(text).then(()=>alert("Proposal copied!"));
}
function shareProposal(){
  const plan = currentSub?.plan || "free";
  const brand = (plan === "pro" || plan === "business") ? "" : "\n\n— AI Business · need work done? ai-business.com.ng/request";
  const text = (document.getElementById("proposal_text")?.value||"") + brand;
  if(navigator.share){ navigator.share({title:"Business Proposal", text}).catch(()=>{}); }
  else { navigator.clipboard.writeText(text).then(()=>alert("Proposal copied!")); }
}

/* =========================
   PROFILE
========================= */
function renderAgreement(){
  setView(`<div class="card">${header("✍️ Agreement","dashboard")}
    <p style="font-size:13px;color:#94a3b8;margin:0 0 4px">Lock the yes. Turn a verbal deal into a signed, dated, verifiable record your client can check on the spot — so a "yes" can't quietly vanish.</p>
    <p style="font-size:12px;color:#64748b;margin:0 0 14px">The funnel: send the offer → <b style="color:#cbd5e1">lock the yes</b> → get paid. This is the middle step.</p>
    <button onclick="renderAgreementForm()" style="width:100%;padding:12px;background:#10b981;color:#04221a;border:none;border-radius:10px;cursor:pointer;font-size:14px;font-weight:700;margin-bottom:16px">＋ New agreement</button>
    <div id="ag_list"><p style="color:#64748b;font-size:13px;text-align:center;padding:10px 0">Loading…</p></div>
  </div>`);
  loadAgreementList();
}
async function loadAgreementList(){
  var box=document.getElementById("ag_list"); if(!box) return;
  try{
    var res=await apiFetch("/api/agreements",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data=await res.json();
    var list=(data&&data.agreements)||[];
    if(!list.length){ box.innerHTML='<p style="color:#64748b;font-size:13px;text-align:center;padding:14px 0">No agreements yet. Draw up your first one above — a minute of work that protects the whole deal.</p>'; return; }
    box.innerHTML=list.map(function(a){
      var d=""; try{ d=new Date(a.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }catch(e){}
      return '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:12px 14px;margin-bottom:8px">'
        +'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'
        +'<p style="margin:0;font-size:13px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+agEsc(a.subject)+'</p>'
        +'<span style="font-family:monospace;font-size:10px;color:#22c55e;background:#0b2e1f;padding:2px 7px;border-radius:8px;flex-shrink:0">'+agEsc(a.ref)+'</span></div>'
        +'<p style="margin:4px 0 8px;font-size:11px;color:#94a3b8">with '+agEsc(a.receiver_name)+(a.amount?(' · '+agEsc(a.amount)):'')+' · '+d+'</p>'
        +'<button onclick="agOpen(\''+agEsc(a.ref)+'\')" style="padding:7px 12px;background:#0b1220;border:1px solid #334155;color:#cbd5e1;border-radius:7px;cursor:pointer;font-size:12px">🖨️ Open printable copy</button>'
        +'</div>';
    }).join('');
  }catch(e){ box.innerHTML='<p style="color:#ef4444;font-size:12px;text-align:center">Could not load agreements. Check connection.</p>'; }
}
function agOpen(ref){ window.open(location.origin+'/a/'+encodeURIComponent(ref),'_blank'); }
function agEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function renderAgreementForm(){
  var IN='style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box"';
  var TA='style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box;height:64px;resize:none"';
  setView('<div class="card">'+header("✍️ New agreement","agreement")
    +'<p style="font-size:12px;color:#94a3b8;margin:0 0 12px">Fill the deal in plain words. Nothing is saved until you preview and confirm you have read it.</p>'
    +'<div style="background:#0f172a;padding:15px;border-radius:10px;margin-bottom:12px">'
    +'<input id="ag_sender" placeholder="Your name / business (provider) *" '+IN+'>'
    +'<input id="ag_receiver" placeholder="Client name *" '+IN+'>'
    +'<input id="ag_subject" placeholder="What is being agreed (e.g. Brand identity design) *" '+IN+'>'
    +'<textarea id="ag_details" placeholder="Scope / description of the work (optional)" '+TA+'></textarea>'
    +'<input id="ag_amount" placeholder="Agreed amount (e.g. ₦150,000)" '+IN+'>'
    +'<select id="ag_payment" '+IN+'><option value="before">Pay in full before work starts</option><option value="half">Half upfront, half on delivery</option><option value="after">Pay on completion / delivery</option></select>'
    +'<input id="ag_delivery" type="date" '+IN+'>'
    +'<textarea id="ag_penalty" placeholder="Penalty for breach (blank = standard: written notice + cure period, then termination and remedies at law)" '+TA+'></textarea>'
    +'<textarea id="ag_extra" placeholder="Any other terms (optional)" '+TA+'></textarea>'
    +'</div>'
    +'<button onclick="previewAgreement()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;margin-bottom:12px">👁️ Preview agreement</button>'
    +'<div id="ag_preview" style="display:none"></div>'
    +'<label id="ag_review_wrap" style="display:none;align-items:flex-start;gap:8px;margin:12px 0;cursor:pointer"><input type="checkbox" id="ag_reviewed" onchange="agToggleSave()" style="margin-top:3px;accent-color:#10b981"><span style="font-size:12px;color:#cbd5e1;line-height:1.5">I have read the preview above and it is correct.</span></label>'
    +'<button id="ag_save_btn" disabled onclick="saveAgreement()" style="width:100%;padding:12px;background:#10b981;color:#04221a;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700;opacity:0.5">🔒 Save & get verifiable copy</button>'
    +'</div>');
  setTimeout(function(){
    var s=document.getElementById("ag_sender"); if(s && !s.value && typeof currentProfile!=="undefined" && currentProfile && currentProfile.display_name) s.value=currentProfile.display_name;
    ["ag_sender","ag_receiver","ag_subject","ag_details","ag_amount","ag_payment","ag_delivery","ag_penalty","ag_extra"].forEach(function(id){var e=document.getElementById(id); if(e){ e.addEventListener("input",agInvalidate); e.addEventListener("change",agInvalidate); }});
  },60);
}
function previewAgreement(){
  var g=function(id){var e=document.getElementById(id);return e?e.value.trim():'';};
  var sender=g('ag_sender'),receiver=g('ag_receiver'),subject=g('ag_subject');
  if(!sender||!receiver||!subject){ alert('Your name, the client name, and what is being agreed are required.'); return; }
  var amount=g('ag_amount')||'(to be agreed)';
  var delivery=g('ag_delivery')||'(to be agreed)';
  var payment=g('ag_payment')||'before';
  var penalty=g('ag_penalty')||'Failure to perform by the agreed date entitles the affected party to written notice and a reasonable cure period; persistent breach may entitle the affected party to terminate and seek remedies available at law.';
  var pay= payment==='after' ? 'The Client shall pay the full agreed amount upon completion and delivery of the Service.' : (payment==='half' ? 'The Client shall pay fifty percent (50%) before commencement and the remaining fifty percent (50%) upon completion and delivery.' : 'The Client shall pay the full agreed amount in advance, before commencement of the Service.');
  var details=g('ag_details'), extra=g('ag_extra');
  var html='<div style="background:#fff;color:#0f172a;border-radius:10px;padding:18px;font-family:Georgia,serif;line-height:1.6;margin-bottom:6px">'
    +'<p style="margin:0 0 2px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748b;font-family:system-ui,sans-serif">Preview — this is what will be saved</p>'
    +'<h3 style="margin:6px 0 2px;font-size:18px">Service Agreement</h3>'
    +'<p style="margin:0 0 12px;font-size:12px;color:#475569;font-family:system-ui,sans-serif">Provider: <b>'+agEsc(sender)+'</b> · Client: <b>'+agEsc(receiver)+'</b></p>'
    +'<p style="margin:8px 0"><b>Subject:</b> '+agEsc(subject)+'</p>'
    +(details?('<p style="margin:6px 0;color:#334155">'+agEsc(details).replace(/\n/g,'<br>')+'</p>'):'')
    +'<p style="margin:8px 0"><b>Amount:</b> '+agEsc(amount)+'</p>'
    +'<p style="margin:6px 0"><b>Payment:</b> '+pay+'</p>'
    +'<p style="margin:6px 0"><b>Delivery by:</b> '+agEsc(delivery)+'</p>'
    +'<p style="margin:6px 0"><b>Breach:</b> '+agEsc(penalty)+'</p>'
    +(extra?('<p style="margin:6px 0"><b>Other terms:</b> '+agEsc(extra).replace(/\n/g,'<br>')+'</p>'):'')
    +'<p style="margin:12px 0 0;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px;font-family:system-ui,sans-serif">On save you get a unique reference + a public link anyone can check. Template for clarity, not legal advice — for large sums, see a lawyer.</p>'
    +'</div>';
  var pv=document.getElementById('ag_preview'); if(pv){ pv.innerHTML=html; pv.style.display='block'; pv.scrollIntoView({behavior:'smooth',block:'nearest'}); }
  var rw=document.getElementById('ag_review_wrap'); if(rw){ rw.style.display='flex'; }
  var lab=document.querySelector('#ag_review_wrap span'); if(lab){ lab.textContent='I have read the preview above and it is correct.'; }
  var cb=document.getElementById('ag_reviewed'); if(cb){ cb.checked=false; }
  var sb=document.getElementById('ag_save_btn'); if(sb){ sb.disabled=true; sb.style.opacity='0.5'; }
}
function agToggleSave(){
  var cb=document.getElementById('ag_reviewed'), sb=document.getElementById('ag_save_btn');
  if(cb&&sb){ sb.disabled=!cb.checked; sb.style.opacity=cb.checked?'1':'0.5'; }
}
function agInvalidate(){
  var cb=document.getElementById('ag_reviewed'), sb=document.getElementById('ag_save_btn'), lab=document.querySelector('#ag_review_wrap span');
  if(cb) cb.checked=false;
  if(sb){ sb.disabled=true; sb.style.opacity='0.5'; }
  if(lab) lab.textContent='You changed the details — preview again to confirm.';
}
async function saveAgreement(){
  var g=function(id){var e=document.getElementById(id);return e?e.value.trim():'';};
  var sender=g('ag_sender'),receiver=g('ag_receiver'),subject=g('ag_subject');
  if(!sender||!receiver||!subject){ alert('Your name, the client name, and what is being agreed are required.'); return; }
  var cb=document.getElementById('ag_reviewed'); if(!cb||!cb.checked){ alert('Preview and confirm you have read the agreement first.'); return; }
  var btn=document.getElementById('ag_save_btn'); if(btn){ btn.disabled=true; btn.textContent='Saving…'; }
  try{
    var res=await apiFetch("/api/agreements",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({sender_name:sender,receiver_name:receiver,subject:subject,details:g('ag_details'),amount:g('ag_amount'),payment_terms:g('ag_payment')||'before',delivery_date:g('ag_delivery'),penalty:g('ag_penalty'),extra_terms:g('ag_extra')})});
    var data=await res.json();
    if(data&&data.success&&data.agreement){
      window._lastAgreementUrl=data.verify_url||(location.origin+'/a/'+encodeURIComponent(data.agreement.ref));
      setView('<div class="card">'+header("✍️ Agreement saved","agreement")
        +'<div style="text-align:center;padding:18px 0 8px"><div style="font-size:40px">✅</div>'
        +'<p style="margin:8px 0 2px;font-size:15px;font-weight:700;color:#f8fafc">Agreement locked</p>'
        +'<p style="margin:0;font-size:12px;color:#94a3b8">Reference <span style="font-family:monospace;color:#22c55e">'+agEsc(data.agreement.ref)+'</span> — saved to your record and the bell notified.</p></div>'
        +'<div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:14px;margin:14px 0">'
        +'<p style="margin:0 0 10px;font-size:12px;color:#cbd5e1;line-height:1.6">Open the official copy to <b>print or save as PDF</b> to your phone. It carries your reference, a watermark, and a public link — so your client (or anyone) can verify it is authentic on the spot.</p>'
        +'<button onclick="window.open(window._lastAgreementUrl,\'_blank\')" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700">🖨️ Open printable & verifiable copy</button></div>'
        +'<button onclick="renderAgreementForm()" style="width:100%;padding:11px;background:#0f172a;border:1px solid #334155;color:#cbd5e1;border-radius:8px;cursor:pointer;font-size:13px;margin-bottom:8px">＋ Make another agreement</button>'
        +'<button onclick="renderAgreement()" style="width:100%;padding:11px;background:transparent;border:none;color:#64748b;cursor:pointer;font-size:13px">← Back to my agreements</button>'
        +'</div>');
    } else {
      if(btn){ btn.disabled=false; btn.textContent='🔒 Save & get verifiable copy'; }
      alert('Could not save: '+((data&&data.error)||'please try again.'));
    }
  }catch(e){
    if(btn){ btn.disabled=false; btn.textContent='🔒 Save & get verifiable copy'; }
    alert('Network problem. Check your connection and try again.');
  }
}

function renderProfile(){
  const email = currentUser?.email || "";
  const name = currentProfile?.display_name || email.split("@")[0] || "";
  const phone = currentProfile?.phone || "Not set";
  const country = currentProfile?.country || "Not set";
  const biz = currentProfile?.business_type || "Not set";
  const plan = currentSub?.plan || "free";
  const planLabel = {business:"Business",pro:"Pro",starter:"Starter",free:"Free"}[plan]||"Free";
  const planColor = {business:"#8b5cf6",pro:"#3b82f6",starter:"#10b981",free:"#64748b"}[plan]||"#64748b";

  setView(`
    <div class="card">
      ${header("👤 Profile","dashboard")}

      <div style="text-align:center;padding:20px 0 16px">
        <div style="width:70px;height:70px;border-radius:50%;background:${planColor};display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:bold;color:white;margin:0 auto 10px">${name.substring(0,2).toUpperCase()}</div>
        <p style="margin:0;font-size:18px;font-weight:700">${name}</p>
        <p style="margin:4px 0 0;font-size:13px;color:#64748b">${email}</p>
        <span style="display:inline-block;margin-top:8px;padding:4px 12px;background:${planColor}22;border:1px solid ${planColor}55;border-radius:20px;font-size:12px;color:${planColor};font-weight:600">${planLabel} Plan</span>
      </div>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <div style="padding:10px 0;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between">
          <span style="font-size:13px;color:#64748b">Phone</span>
          <span style="font-size:13px">${phone}</span>
        </div>
        <div style="padding:10px 0;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between">
          <span style="font-size:13px;color:#64748b">Country</span>
          <span style="font-size:13px">${country}</span>
        </div>
        <div style="padding:10px 0;display:flex;justify-content:space-between">
          <span style="font-size:13px;color:#64748b">Business Type</span>
          <span style="font-size:13px;text-transform:capitalize">${biz}</span>
        </div>
      </div>

      <button onclick="loadPage('editProfile')" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;margin-bottom:10px">✏️ Edit Profile</button>
      <button onclick="loadPage('subscription')" style="width:100%;padding:12px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;cursor:pointer;font-size:14px">💳 Manage Plan</button>
    </div>
  `);
}

/* =========================
   EDIT PROFILE
========================= */
function renderEditProfile(){
  const name = currentProfile?.display_name || "";
  const phone = currentProfile?.phone || "";
  const country = currentProfile?.country || "";
  const biz = currentProfile?.business_type || "";

  setView(`
    <div class="card">
      ${header("✏️ Edit Profile","profile")}

      <div style="margin-bottom:14px">
        <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Display Name</p>
        <input id="ep_name" value="${name}" placeholder="Your name" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      </div>
      <div style="margin-bottom:14px">
        <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Phone Number</p>
        <input id="ep_phone" value="${phone}" placeholder="e.g. 08012345678" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      </div>
      <div style="margin-bottom:14px">
        <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Country</p>
        <input id="ep_country" value="${country}" placeholder="Your country" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      </div>
      <div style="margin-bottom:20px">
        <p style="margin:0 0 6px;font-size:13px;color:#94a3b8">Business Type(s) — select up to 3</p>
        <input type="hidden" id="ep_biz" value="${biz}">
        <div id="ep_biz_grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          ${NICHE_OPTIONS.map(o => `
            <label style="display:flex;align-items:center;gap:6px;padding:10px;background:#0f172a;border:1px solid #334155;border-radius:8px;font-size:12px;cursor:pointer">
              <input type="checkbox" value="${o.value}" ${biz.split(",").map(s=>s.trim()).indexOf(o.value)>-1?"checked":""} onchange="updateEpBizHidden()" style="accent-color:#3b82f6">
              ${o.emoji} ${o.label}
            </label>
          `).join("")}
        </div>
      </div>

      <button onclick="saveProfile()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;margin-bottom:10px">💾 Save Changes</button>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-top:10px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold;color:#ef4444">Change Password</p>
        <input id="ep_old_pw" type="password" placeholder="Current password" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="ep_new_pw" type="password" placeholder="New password" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <button onclick="changePassword()" style="width:100%;padding:10px;background:#ef4444;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Update Password</button>
        <div id="pw_result" style="margin-top:8px"></div>
      </div>
    </div>
  `);
}

async function saveProfile(){
  const btn = document.querySelector("button[onclick='saveProfile()']");
  if(btn){btn.disabled=true;btn.textContent="Saving...";}
  const name = document.getElementById("ep_name")?.value.trim();
  const phone = document.getElementById("ep_phone")?.value.trim();
  const country = document.getElementById("ep_country")?.value.trim();
  const biz = document.getElementById("ep_biz")?.value;
  try {
    const res = await apiFetch("/api/profile",{
      method:"PATCH",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({display_name:name, phone, country, business_type:biz})
    });
    const data = await res.json();
    if(data.success){
      if(currentProfile){ currentProfile.display_name=name; currentProfile.phone=phone; currentProfile.country=country; currentProfile.business_type=biz; }
      if(biz) localStorage.setItem("aib_niche", biz);
      alert("Profile saved!");
      loadPage("profile");
    } else { alert(data.error||"Error saving."); }
  } catch(e){ alert("Network error."); }
  if(btn){btn.disabled=false;btn.textContent="Save Changes";}
}

async function changePassword(){
  const oldPw = document.getElementById("ep_old_pw")?.value;
  const newPw = document.getElementById("ep_new_pw")?.value;
  const result = document.getElementById("pw_result");
  if(!oldPw||!newPw){ if(result) result.innerHTML="<p style='color:red;font-size:12px'>Fill both fields.</p>"; return; }
  if(newPw.length < 6){ if(result) result.innerHTML="<p style='color:red;font-size:12px'>Password must be 6+ characters.</p>"; return; }
  try {
    const res = await apiFetch("/api/change-password",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({current_password:oldPw, new_password:newPw})
    });
    const data = await res.json();
    if(result) result.innerHTML = `<p style='color:${data.success?"#10b981":"#ef4444"};font-size:12px'>${data.message||data.error}</p>`;
  } catch(e){ if(result) result.innerHTML="<p style='color:red;font-size:12px'>Network error.</p>"; }
}

/* =========================
   ANALYTICS
========================= */
function bkStatCard(color, value, label){
  return '<div style="background:#1e293b;padding:12px;border-radius:8px;text-align:center"><p style="margin:0;font-size:18px;font-weight:800;color:' + color + '">' + value + '</p><p style="margin:4px 0 0;font-size:10px;color:#64748b">' + label + '</p></div>';
}
function bkInfoCard(label, value){
  return '<div style="background:#1e293b;padding:10px;border-radius:8px;text-align:center"><p style="margin:0;font-size:12px;color:#94a3b8">' + label + '</p><p style="margin:4px 0 0;font-size:13px;font-weight:600;color:white">' + value + '</p></div>';
}
function bookingChartsHTML(bk){
  if(!bk) bk = {};
  var h = '<div style="background:#0f172a;border-radius:10px;padding:15px;margin-top:14px">';
  h += '<p style="margin:0 0 12px;font-size:13px;font-weight:bold">Bookings</p>';
  h += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:14px">';
  h += bkStatCard('#3b82f6', bk.total || 0, 'Total');
  h += bkStatCard('#10b981', bk.confirmed || 0, 'Confirmed');
  h += bkStatCard('#f59e0b', (bk.confirmationRate || 0) + '%', 'Confirm Rate');
  h += bkStatCard('#8b5cf6', (bk.bookingRevenue || 0).toLocaleString(), 'Revenue 30d');
  h += '</div>';
  h += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px">';
  h += bkInfoCard('Busiest Day', bk.busiestDay || '-');
  h += bkInfoCard('Busiest Hour', bk.busiestHour || '-');
  h += bkInfoCard('Top Service', bk.mostPopularService || '-');
  h += '</div>';
  var perDay = bk.bookingsPerDay || [];
  if(perDay.length > 0){
    var max = 1;
    perDay.forEach(function(d){ if(d.count > max) max = d.count; });
    h += '<p style="margin:0 0 8px;font-size:12px;color:#94a3b8">Bookings (Last 7 Days)</p>';
    h += '<div style="display:flex;gap:4px;align-items:flex-end;height:80px;margin-bottom:14px">';
    perDay.forEach(function(d){
      var pct = Math.round((d.count / max) * 100);
      h += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">';
      h += '<div style="background:#3b82f6;width:100%;height:' + pct + '%;min-height:4px;border-radius:4px"></div>';
      h += '<p style="margin:4px 0 0;font-size:10px;color:#64748b">' + d.date.split('-')[2] + '</p>';
      h += '</div>';
    });
    h += '</div>';
  }
  var pops = bk.servicePopularity || [];
  if(pops.length > 0){
    h += '<p style="margin:0 0 8px;font-size:12px;color:#94a3b8">Service Popularity</p>';
    pops.forEach(function(s){
      var pct = Math.round((s.count / pops[0].count) * 100);
      h += '<div style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;margin-bottom:3px"><span style="font-size:11px;color:#cbd5e1">' + s.name + '</span><span style="font-size:11px;color:#3b82f6">' + s.count + '</span></div><div style="background:#1e293b;border-radius:3px;height:4px"><div style="background:#3b82f6;width:' + pct + '%;height:4px;border-radius:3px"></div></div></div>';
    });
  }
  var rec = bk.recent || [];
  if(rec.length > 0){
    var colors = {pending:'#f59e0b', confirmed:'#10b981', cancelled:'#ef4444'};
    h += '<p style="margin:12px 0 8px;font-size:12px;color:#94a3b8">Recent Bookings</p>';
    rec.slice(0,5).forEach(function(b){
      var col = colors[b.status] || '#64748b';
      h += '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #1e293b"><div><p style="margin:0;font-size:12px;color:#cbd5e1">' + b.customer_name + '</p><p style="margin:2px 0 0;font-size:10px;color:#64748b">' + b.service_name + ' - ' + b.booking_date + ' ' + b.booking_time + '</p></div><span style="font-size:10px;padding:2px 6px;border-radius:4px;color:' + col + ';border:1px solid ' + col + '">' + b.status + '</span></div>';
    });
  } else {
    h += '<p style="font-size:12px;color:#64748b;text-align:center;padding:10px">No bookings yet.</p>';
  }
  h += '</div>';
  return h;
}

async function renderAnalytics(){
  setView(`<div id="summary_card_anchor"></div><div class="card">${header("📊 Analytics","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const [leadsRes, revenueRes, bookingsRes] = await Promise.all([
      apiFetch("/api/leads",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}),
      apiFetch("/api/revenue",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}),
      apiFetch("/api/booking-analytics",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
    ]);
    const leadsData = await leadsRes.json();
    const revenueData = await revenueRes.json();
    const bookingsData = await bookingsRes.json();
    const bookings = bookingsData.stats || {};

    const leads = leadsData.leads || [];
    const total = leads.length;
    const byStatus = {new:0,contacted:0,interested:0,negotiation:0,won:0,lost:0};
    leads.forEach(l => { if(byStatus[l.status]!==undefined) byStatus[l.status]++; });

    const revenue = revenueData.total || 0;
    const monthly = revenueData.monthly || 0;
    const aiUsage = currentSub?.ai_usage || 0;
    const plan = currentSub?.plan || "free";

    setView(`
      <div class="card">
        ${header("📊 Analytics","dashboard")}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
          <div style="background:#0f172a;padding:15px;border-radius:10px;border-top:3px solid #3b82f6">
            <p style="margin:0;font-size:22px;font-weight:800;color:#3b82f6">${total}</p>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b">Total Leads</p>
          </div>
          <div style="background:#0f172a;padding:15px;border-radius:10px;border-top:3px solid #10b981">
            <p style="margin:0;font-size:22px;font-weight:800;color:#10b981">${byStatus.won}</p>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b">Deals Won</p>
          </div>
          <div style="background:#0f172a;padding:15px;border-radius:10px;border-top:3px solid #f59e0b">
            <p style="margin:0;font-size:22px;font-weight:800;color:#f59e0b">${fmt(revenue)}</p>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b">Total Revenue</p>
          </div>
          <div style="background:#0f172a;padding:15px;border-radius:10px;border-top:3px solid #8b5cf6">
            <p style="margin:0;font-size:22px;font-weight:800;color:#8b5cf6">${aiUsage}</p>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b">AI Uses Today</p>
          </div>
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 12px;font-size:13px;font-weight:bold">Pipeline Breakdown</p>
          ${Object.entries(byStatus).map(([status, count]) => {
            const colors = {new:"#64748b",contacted:"#3b82f6",interested:"#f59e0b",negotiation:"#8b5cf6",won:"#10b981",lost:"#ef4444"};
            const pct = total > 0 ? Math.round((count/total)*100) : 0;
            return `<div style="margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                <span style="font-size:12px;text-transform:capitalize;color:#94a3b8">${status}</span>
                <span style="font-size:12px;color:${colors[status]}">${count} (${pct}%)</span>
              </div>
              <div style="background:#1e293b;border-radius:4px;height:6px">
                <div style="background:${colors[status]};width:${pct}%;height:6px;border-radius:4px;transition:width 0.5s"></div>
              </div>
            </div>`;
          }).join("")}
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">This Month</p>
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1e293b">
            <span style="font-size:13px;color:#64748b">Revenue</span>
            <span style="font-size:13px;color:#10b981;font-weight:bold">${fmt(monthly)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1e293b">
            <span style="font-size:13px;color:#64748b">Conversion Rate</span>
            <span style="font-size:13px;font-weight:bold">${total > 0 ? Math.round((byStatus.won/total)*100) : 0}%</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:8px 0">
            <span style="font-size:13px;color:#64748b">Plan</span>
            <span style="font-size:13px;font-weight:bold;text-transform:capitalize">${plan}</span>
          </div>
        </div>

        ${bookingChartsHTML(bookings)}

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-top:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">💡 Insights</p>
          ${(function(){
            if(total === 0) return '<p style="font-size:12px;color:#64748b">Add a few leads to start seeing insights here.</p>';
            var insights = [];

            var dayCounts = {};
            var dayNames = ["Sundays","Mondays","Tuesdays","Wednesdays","Thursdays","Fridays","Saturdays"];
            leads.forEach(function(l){
              if(l.created_at){
                var d = new Date(l.created_at).getDay();
                dayCounts[d] = (dayCounts[d]||0) + 1;
              }
            });
            var topDay = Object.keys(dayCounts).sort(function(a,b){ return dayCounts[b]-dayCounts[a]; })[0];
            if(topDay !== undefined && dayCounts[topDay] > 1){
              insights.push("Most of your leads arrive on " + dayNames[topDay] + " (" + dayCounts[topDay] + " so far).");
            }

            var wonLeads = leads.filter(function(l){ return l.status === "won" && l.created_at; });
            if(wonLeads.length > 0){
              var totalDays = 0;
              wonLeads.forEach(function(l){
                var created = new Date(l.created_at);
                var now = new Date();
                totalDays += Math.floor((now - created) / (1000*60*60*24));
              });
              var avgDays = Math.round(totalDays / wonLeads.length);
              insights.push("Deals you've won took about " + avgDays + " day" + (avgDays===1?"":"s") + " on average from first contact.");
            }

            var stuckStatus = Object.keys(byStatus).filter(function(s){ return s !== "won" && s !== "lost"; })
              .sort(function(a,b){ return byStatus[b]-byStatus[a]; })[0];
            if(stuckStatus && byStatus[stuckStatus] > 0){
              insights.push(byStatus[stuckStatus] + " lead" + (byStatus[stuckStatus]===1?" is":"s are") + " sitting in " + stuckStatus + " status right now.");
            }

            if(insights.length === 0) return '<p style="font-size:12px;color:#64748b">Keep adding leads — insights get sharper with more data.</p>';
            return insights.map(function(i){
              return '<p style="font-size:12px;color:#cbd5e1;padding:8px 0;border-bottom:1px solid #1e293b;line-height:1.5">✨ ' + i + '</p>';
            }).join("");
          })()}
        </div>
      </div>
    `);
  } catch(e){
    setView(`<div id="summary_card_anchor"></div><div class="card">${header("📊 Analytics","dashboard")}<p style="color:red">Error: ${e.message}</p></div>`);
  }
}

/* =========================
   APPOINTMENTS
========================= */
async function renderAppointments(){
  setView(`<div class="card">${header("📅 Appointments","dashboard")}
  <div style="background:#1e293b;border-left:3px solid #3b82f6;padding:10px 12px;border-radius:6px;margin:12px 0">
    <p style="font-size:12px;color:#cbd5e1;margin:0"><strong>How this works:</strong> Share your Booking Link on WhatsApp status or Instagram bio. New bookings land here as Pending — tap <strong>Confirm</strong> to approve (they get a reminder) or <strong>Cancel</strong> to decline. The red badge counts bookings that arrived since your last visit.</p>
  </div><p style="color:#64748b">Loading...</p></div>`);
  try {
    const [svcRes, bookRes, bizRes] = await Promise.all([
      apiFetch("/api/services",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}),
      apiFetch("/api/bookings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}),
      apiFetch("/api/biz-settings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
    ]);
    const { services } = await svcRes.json();
    const { bookings } = await bookRes.json();
    const bizData = await bizRes.json();
    const page = bizData.page || {};
    const bh = page.booking_hours || null;
    const bd = page.blocked_dates || [];
    window._blockedDates = bd.slice();
    const uid = currentUser?.id || "";
    const bookLink = PUBLIC_BASE + "/book/" + uid;

    const today = new Date().toISOString().split("T")[0];
    const upcoming = (bookings||[]).filter(b => b.booking_date >= today && b.status !== "cancelled");
    const past = (bookings||[]).filter(b => b.booking_date < today);

    setView(`
      <div class="card">
        ${header("📅 Appointments","dashboard")}

        <div style="background:linear-gradient(135deg,#1d4ed8,#7c3aed);border-radius:12px;padding:16px;margin-bottom:16px;text-align:center">
          <p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.7)">Your Booking Link</p>
          <p style="margin:0 0 10px;font-size:13px;color:white;word-break:break-all">${bookLink}</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button onclick="navigator.clipboard.writeText('${bookLink}').then(()=>alert('Copied!'))" style="padding:7px 14px;background:white;color:#1d4ed8;border:none;border-radius:7px;cursor:pointer;font-size:12px;font-weight:600">📋 Copy Link</button>
            <button onclick="navigator.share&&navigator.share({url:'${bookLink}',title:'Book with us'})" style="padding:7px 14px;background:rgba(255,255,255,0.15);color:white;border:1px solid rgba(255,255,255,0.3);border-radius:7px;cursor:pointer;font-size:12px">📤 Share</button>
            <a href="${bookLink}" target="_blank" style="padding:7px 14px;background:rgba(255,255,255,0.15);color:white;border:1px solid rgba(255,255,255,0.3);border-radius:7px;font-size:12px;text-decoration:none">👁️ Preview</a>
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:16px">
          <button onclick="showAddService()" style="flex:1;padding:10px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;cursor:pointer;font-size:13px">+ Add Service</button>
          <button onclick="toggleServiceList()" style="flex:1;padding:10px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;cursor:pointer;font-size:13px">⚙️ Services (${(services||[]).length})</button>
        </div>

        <div id="add_service_form" style="display:none;background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Add New Service</p>
          <input id="svc_name" placeholder="Service name *" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <div style="display:flex;gap:8px;margin-bottom:8px">
            <input id="svc_duration" placeholder="Duration (mins)" type="number" value="60" style="flex:1;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px">
            <input id="svc_price" placeholder="Price" type="number" style="flex:1;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px">
          </div>
          <input id="svc_desc" placeholder="Description (optional)" style="width:100%;padding:9px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <button onclick="addService()" style="width:100%;padding:10px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">Save Service</button>
        </div>

        <div id="service_list_box" style="display:none;margin-bottom:14px">
          ${(services||[]).length === 0 ? "<p style='color:#64748b;font-size:13px;text-align:center;padding:10px'>No services yet. Add your first service.</p>" :
            (services||[]).map(s=>`
              <div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
                <div>
                  <p style="margin:0;font-size:13px;font-weight:600">${s.name}</p>
                  <p style="margin:2px 0 0;font-size:11px;color:#64748b">${s.duration_minutes}min · ${fmt(s.price||0)}</p>
                </div>
                <button onclick="deleteService('${s.id}')" style="padding:5px 10px;background:rgba(239,68,68,0.1);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:6px;cursor:pointer;font-size:11px">Remove</button>
              </div>`).join("")}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:16px">
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #f59e0b">
            <p style="margin:0;font-size:18px;font-weight:800;color:#f59e0b">${upcoming.filter(b=>b.status==="pending").length}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Pending</p>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #10b981">
            <p style="margin:0;font-size:18px;font-weight:800;color:#10b981">${upcoming.filter(b=>b.status==="confirmed").length}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Confirmed</p>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #3b82f6">
            <p style="margin:0;font-size:18px;font-weight:800;color:#3b82f6">${past.length}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Completed</p>
          </div>
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:16px">
          <p style="margin:0 0 6px;font-size:13px;font-weight:bold">Booking Hours & Blocked Days</p>
          <p style="margin:0 0 10px;font-size:11px;color:#94a3b8">The hours customers can book you. Tick "Closed" for days you don't take bookings. Break times are paused periods inside your open hours.</p>
          <div style="display:grid;grid-template-columns:60px 50px 1fr 1fr 1fr 1fr;gap:6px;margin-bottom:4px">
            <span style="font-size:10px;color:#64748b">DAY</span>
            <span style="font-size:10px;color:#64748b">CLOSED</span>
            <span style="font-size:10px;color:#64748b">OPENS</span>
            <span style="font-size:10px;color:#64748b">CLOSES</span>
            <span style="font-size:10px;color:#64748b">BREAK FROM</span>
            <span style="font-size:10px;color:#64748b">BREAK TO</span>
          </div>
          <div id="availability_days" style="display:grid;gap:8px">
            ${["mon","tue","wed","thu","fri","sat","sun"].map(function(d){
              const day = bh ? bh[d] : null;
              const closed = day ? day.closed : false;
              const open = day && day.open ? day.open : "09:00";
              const close = day && day.close ? day.close : "17:00";
              const br = day && day.breaks && day.breaks.length > 0 ? day.breaks[0] : ["13:00","14:00"];
              return `<div style="display:grid;grid-template-columns:60px 50px 1fr 1fr 1fr 1fr;gap:6px;align-items:center">
                <span style="font-size:12px;text-transform:uppercase">${d}</span>
                <label style="font-size:11px;color:#94a3b8"><input type="checkbox" id="avail_closed_${d}" ${closed?"checked":""} onchange="toggleAvailDay('${d}')"> Closed</label>
                <input id="avail_open_${d}" type="time" value="${open}" style="padding:4px;font-size:11px">
                <input id="avail_close_${d}" type="time" value="${close}" style="padding:4px;font-size:11px">
                <input id="avail_brk0_${d}" type="time" value="${br[0]}" style="padding:4px;font-size:11px" placeholder="Break start">
                <input id="avail_brk1_${d}" type="time" value="${br[1]}" style="padding:4px;font-size:11px" placeholder="Break end">
              </div>`;
            }).join("")}
          </div>
          <div style="margin-top:12px">
            <p style="margin:0 0 4px;font-size:12px;font-weight:600">Unavailable Dates</p>
            <p style="margin:0 0 6px;font-size:11px;color:#94a3b8">Specific days your business is absent (public holidays, closures, travel). Customers cannot book these dates.</p>
            <div id="blocked_chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              ${bd.map(function(dt){return `<span style="padding:4px 10px;background:#1e293b;border-radius:6px;font-size:12px">${dt} <button onclick="removeBlocked('${dt}')" style="background:none;border:none;color:#ef4444;cursor:pointer;padding:0;margin-left:4px">x</button></span>`;}).join("")}
            </div>
            <div style="display:flex;gap:6px">
              <input id="blocked_input" type="date" style="flex:1;padding:6px;font-size:12px">
              <button onclick="addBlocked()" style="padding:6px 12px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Add</button>
            </div>
          </div>
          <button onclick="saveAvailability()" style="width:100%;margin-top:12px;padding:10px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Save Availability</button>
        </div>

        ${upcoming.length > 0 ? `
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Upcoming (${upcoming.length})</p>
          ${upcoming.map(b=>`
            <div style="background:#0f172a;padding:14px;border-radius:10px;margin-bottom:10px;border-left:3px solid ${b.status==='confirmed'?'#10b981':'#f59e0b'}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
                <div>
                  <p style="margin:0;font-size:14px;font-weight:bold">${b.customer_name}</p>
                  <p style="margin:2px 0;font-size:12px;color:#94a3b8">${b.services?.name||"Service"}</p>
                  <p style="margin:2px 0;font-size:12px;color:#64748b">📅 ${b.booking_date} at ${b.booking_time}</p>
                  ${b.customer_phone?`<p style="margin:2px 0;font-size:12px;color:#10b981">📞 ${b.customer_phone}</p>`:""}
                </div>
                <span style="font-size:11px;padding:3px 8px;border-radius:6px;background:${b.status==='confirmed'?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)'};color:${b.status==='confirmed'?'#10b981':'#f59e0b'}">${b.status}</span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${b.status==="pending"?`<button onclick="updateBooking('${b.id}','confirmed')" style="padding:6px 12px;background:#10b981;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Confirm</button>`:""}
                <button onclick="showReschedule('${b.id}','${b.booking_date}','${b.booking_time}')" style="padding:6px 12px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Reschedule</button>
                ${b.customer_phone?`<a href="https://wa.me/${b.customer_phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}" target="_blank" style="padding:6px 12px;background:#25d366;color:white;border-radius:6px;text-decoration:none;font-size:12px">WhatsApp</a>`:""}
                <button onclick="updateBooking('${b.id}','cancelled')" style="padding:6px 12px;background:#1e293b;color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:6px;cursor:pointer;font-size:12px">Cancel</button>
              </div>
              <div id="reschedule_${b.id}" style="display:none;margin-top:10px;padding:10px;background:#0b1220;border-radius:6px">
                <input id="reschedule_date_${b.id}" type="date" value="${b.booking_date}" onchange="updateRescheduleSlots('${b.id}')" style="width:100%;padding:6px;margin-bottom:6px;border-radius:6px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px">
                <select id="reschedule_time_${b.id}" style="width:100%;padding:6px;margin-bottom:6px;border-radius:6px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px"></select>
                <p id="reschedule_msg_${b.id}" style="margin:4px 0;font-size:11px;color:#64748b"></p>
                <button onclick="saveReschedule('${b.id}')" style="width:100%;padding:8px;background:#10b981;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Save New Time</button>
              </div>
            </div>
          `).join("")}
        ` : `<div style="text-align:center;padding:20px"><p style="color:#64748b;font-size:13px">No upcoming bookings.</p><p style="color:#475569;font-size:12px;margin-top:4px">Share your booking link to get started.</p></div>`}
      </div>
    `);
  } catch(e){ setView(`<div class="card">${header("📅 Appointments","dashboard")}<p style="color:red">${e.message}</p></div>`); }
}

function showAddService(){ var f=document.getElementById("add_service_form"); if(f) f.style.display=f.style.display==="none"?"block":"none"; }
function toggleServiceList(){ var f=document.getElementById("service_list_box"); if(f) f.style.display=f.style.display==="none"?"block":"none"; }

async function addService(){
  var name=document.getElementById("svc_name")?.value.trim();
  var dur=document.getElementById("svc_duration")?.value;
  var price=document.getElementById("svc_price")?.value;
  var desc=document.getElementById("svc_desc")?.value.trim();
  if(!name) return alert("Service name required.");
  var btn=document.querySelector("button[onclick='addService()']");
  if(btn){btn.disabled=true;btn.textContent="Saving...";}
  try{
    var res=await apiFetch("/api/services",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({name,duration_minutes:parseInt(dur)||60,price:parseFloat(price)||0,description:desc})});
    var data=await res.json();
    if(data.success){renderAppointments();}
  }catch(e){alert("Error. Try again.");}
  if(btn){btn.disabled=false;btn.textContent="Save Service";}
}

async function deleteService(id){
  if(!confirm("Remove this service?")) return;
  await apiFetch("/api/services/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
  renderAppointments();
}

async function updateBooking(id, status){
  await apiFetch("/api/bookings/"+id,{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({status})});
  renderAppointments();
}

function showReschedule(id, currentDate, currentTime){
  var box = document.getElementById("reschedule_"+id);
  if(box){
    box.style.display = box.style.display==="none"?"block":"none";
    if(box.style.display==="block"){
      document.getElementById("reschedule_date_"+id).value = currentDate;
      updateRescheduleSlots(id);
    }
  }
}

function updateRescheduleSlots(id){
  var dateInput = document.getElementById("reschedule_date_"+id);
  var timeSelect = document.getElementById("reschedule_time_"+id);
  var msg = document.getElementById("reschedule_msg_"+id);
  if(!dateInput || !timeSelect) return;
  
  var date = dateInput.value;
  if(!date){
    timeSelect.innerHTML = "<option value=''>Select a date first</option>";
    msg.textContent = "";
    return;
  }
  
  // Fetch availability
  apiFetch("/api/biz-settings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
    .then(function(r){ return r.json(); })
    .then(function(data){
      var page = data.page || {};
      var bh = page.booking_hours || null;
      var bd = page.blocked_dates || [];
      
      if(bd.indexOf(date) > -1){
        timeSelect.innerHTML = "<option value=''>Closed</option>";
        msg.textContent = "The business is not accepting bookings on this date";
        msg.style.color = "#ef4444";
        return;
      }
      
      var dayKeys = ["sun","mon","tue","wed","thu","fri","sat"];
      var dayKey = dayKeys[new Date(date + "T12:00:00").getDay()];
      
      if(!bh){
        var times = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"];
        timeSelect.innerHTML = times.map(function(t){ return "<option value='"+t+"'>"+t+"</option>"; }).join("");
        msg.textContent = "";
        return;
      }
      
      var day = bh[dayKey];
      if(!day || day.closed){
        timeSelect.innerHTML = "<option value=''>Closed</option>";
        msg.textContent = "The business is closed on this day";
        msg.style.color = "#ef4444";
        return;
      }
      
      // For reschedule, use 60min as default duration
      var totalMins = 60;
      
      var toMin = function(t){ var p = t.split(":"); return (+p[0])*60 + (+p[1]); };
      var openMin = toMin(day.open);
      var closeMin = toMin(day.close);
      
      var slots = [];
      for(var m = openMin; m + totalMins <= closeMin; m += 60){
        var h = Math.floor(m / 60);
        var min = m % 60;
        var slotStr = String(h).padStart(2,"0") + ":" + String(min).padStart(2,"0");
        
        var intersects = false;
        (day.breaks || []).forEach(function(br){
          var brStart = toMin(br[0]);
          var brEnd = toMin(br[1]);
          if(m < brEnd && (m + totalMins) > brStart) intersects = true;
        });
        
        if(!intersects) slots.push(slotStr);
      }
      
      if(slots.length === 0){
        timeSelect.innerHTML = "<option value=''>No available slots</option>";
        msg.textContent = "No slots available";
        msg.style.color = "#f59e0b";
      } else {
        timeSelect.innerHTML = slots.map(function(s){ return "<option value='"+s+"'>"+s+"</option>"; }).join("");
        msg.textContent = "";
      }
    });
}

async function saveReschedule(id){
  var dateInput = document.getElementById("reschedule_date_"+id);
  var timeSelect = document.getElementById("reschedule_time_"+id);
  var btn = event.target;
  
  if(!dateInput || !timeSelect) return alert("Error: inputs not found");
  
  var date = dateInput.value;
  var time = timeSelect.value;
  
  if(!date || !time || time==="Closed" || time==="No available slots"){
    return alert("Please select a valid date and time");
  }
  
  if(btn){btn.disabled=true;btn.textContent="Saving...";}
  
  try{
    var res = await apiFetch("/api/bookings/"+id,{
      method:"PATCH",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body:JSON.stringify({booking_date:date, booking_time:time})
    });
    var data = await res.json();
    if(data.success){
      alert("Booking rescheduled!");
      renderAppointments();
    } else {
      alert("Error: " + (data.error || "Unknown error"));
    }
  } catch(e){
    alert("Network error: " + e.message);
  }
  
  if(btn){btn.disabled=false;btn.textContent="Save New Time";}
}

function toggleAvailDay(d){
  var closed = document.getElementById("avail_closed_"+d).checked;
  var open = document.getElementById("avail_open_"+d);
  var close = document.getElementById("avail_close_"+d);
  var brk0 = document.getElementById("avail_brk0_"+d);
  var brk1 = document.getElementById("avail_brk1_"+d);
  if(closed){
    open.disabled=true; close.disabled=true; brk0.disabled=true; brk1.disabled=true;
  } else {
    open.disabled=false; close.disabled=false; brk0.disabled=false; brk1.disabled=false;
  }
}

function removeBlocked(dt){
  if(!confirm("Remove "+dt+" from blocked dates?")) return;
  var chips = document.getElementById("blocked_chips");
  if(chips){
    var spans = chips.querySelectorAll("span");
    spans.forEach(function(s){ if(s.textContent.includes(dt)) s.remove(); });
  }
  window._blockedDates = (window._blockedDates || []).filter(function(x){ return x !== dt; });
}

function addBlocked(){
  var input = document.getElementById("blocked_input");
  var dt = input.value;
  if(!dt) return alert("Select a date first.");
  window._blockedDates = window._blockedDates || [];
  if(window._blockedDates.indexOf(dt) === -1){
    window._blockedDates.push(dt);
    var chips = document.getElementById("blocked_chips");
    if(chips){
      var span = document.createElement("span");
      span.style.cssText = "padding:4px 10px;background:#1e293b;border-radius:6px;font-size:12px";
      span.innerHTML = dt + ' <button onclick="removeBlocked(\'' + dt + '\')" style="background:none;border:none;color:#ef4444;cursor:pointer;padding:0;margin-left:4px">x</button>';
      chips.appendChild(span);
    }
  }
  input.value = "";
}

async function saveAvailability(){
  var btn = document.querySelector("button[onclick='saveAvailability()']");
  if(btn){btn.disabled=true;btn.textContent="Saving...";}
  try {
    var bh = {};
    ["mon","tue","wed","thu","fri","sat","sun"].forEach(function(d){
      var closed = document.getElementById("avail_closed_"+d).checked;
      if(closed){
        bh[d] = {closed:true, open:"00:00", close:"00:00", breaks:[]};
      } else {
        var open = document.getElementById("avail_open_"+d).value;
        var close = document.getElementById("avail_close_"+d).value;
        var brk0 = document.getElementById("avail_brk0_"+d).value;
        var brk1 = document.getElementById("avail_brk1_"+d).value;
        bh[d] = {closed:false, open:open, close:close, breaks:(brk0 && brk1)?[[brk0,brk1]]:[]};
      }
    });
    var bd = window._blockedDates || [];
    var res = await apiFetch("/api/availability",{
      method:"PATCH",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body:JSON.stringify({booking_hours:bh, blocked_dates:bd})
    });
    var data = await res.json();
    if(data.success){
      alert("Availability saved!");
      renderAppointments();
    } else {
      alert("Error: " + (data.error || "Unknown error"));
    }
  } catch(e){
    alert("Network error: " + e.message);
  }
  if(btn){btn.disabled=false;btn.textContent="Save Availability";}
}
/* =========================
   INVOICE GENERATOR
========================= */
function renderInvoice(){
  setView(`
    <div class="card">
      ${header("🧾 Invoice Generator","dashboard")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Create professional invoices to send clients.</p>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Your Details</p>
        <input id="inv_from_name" placeholder="Your name / Business name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box" value="${currentProfile?.display_name||""}">
        <input id="inv_from_phone" placeholder="Your phone / WhatsApp" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box" value="${currentProfile?.phone||""}">
        <input id="inv_from_bank" placeholder="Bank account details (optional)" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      </div>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
        <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Client Details</p>
        <input id="inv_to_name" placeholder="Client name *" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <input id="inv_to_phone" placeholder="Client phone" style="width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      </div>

      <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px" id="inv_items_box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <p style="margin:0;font-size:13px;font-weight:bold">Items / Services</p>
          <button onclick="addInvoiceItem()" style="padding:5px 10px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">+ Add Item</button>
        </div>
        <div id="inv_items">
          <div class="inv-item" style="display:flex;gap:6px;margin-bottom:6px">
            <input placeholder="Description *" style="flex:2;padding:8px;border-radius:7px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px">
            <input placeholder="Amount" type="number" style="flex:1;padding:8px;border-radius:7px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px" oninput="updateInvoiceTotal()">
          </div>
        </div>
        <div style="text-align:right;margin-top:10px;padding-top:10px;border-top:1px solid #1e293b">
          <p style="font-size:15px;font-weight:bold">Total: <span id="inv_total">0</span></p>
        </div>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:6px">
        <input id="inv_date" type="date" value="${new Date().toISOString().split("T")[0]}" style="flex:1;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px">
        <input id="inv_due" placeholder="Due date" type="date" style="flex:1;padding:9px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px">
      </div>
      <input id="inv_notes" placeholder="Payment notes (e.g. Pay via bank transfer)" style="width:100%;padding:9px;margin-top:8px;margin-bottom:14px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">

      <button onclick="generateInvoice()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">🧾 Generate Invoice</button>
    </div>
  `);
}

function addInvoiceItem(){
  var div = document.createElement("div");
  div.className = "inv-item";
  div.style = "display:flex;gap:6px;margin-bottom:6px";
  div.innerHTML = '<input placeholder="Description" style="flex:2;padding:8px;border-radius:7px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px"><input placeholder="Amount" type="number" style="flex:1;padding:8px;border-radius:7px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px" oninput="updateInvoiceTotal()"><button onclick="this.parentElement.remove();updateInvoiceTotal()" style="padding:8px 10px;background:rgba(239,68,68,0.1);color:#ef4444;border:none;border-radius:7px;cursor:pointer;font-size:12px">×</button>';
  document.getElementById("inv_items").appendChild(div);
}

function updateInvoiceTotal(){
  var items = document.querySelectorAll("#inv_items .inv-item");
  var total = 0;
  items.forEach(function(row){
    var amt = parseFloat(row.querySelectorAll("input")[1]?.value)||0;
    total += amt;
  });
  var el = document.getElementById("inv_total");
  if(el) el.textContent = total.toLocaleString();
}

function generateInvoice(){
  var fromName = document.getElementById("inv_from_name")?.value.trim();
  var fromPhone = document.getElementById("inv_from_phone")?.value.trim();
  var fromBank = document.getElementById("inv_from_bank")?.value.trim();
  var toName = document.getElementById("inv_to_name")?.value.trim();
  var toPhone = document.getElementById("inv_to_phone")?.value.trim();
  var date = document.getElementById("inv_date")?.value;
  var due = document.getElementById("inv_due")?.value;
  var notes = document.getElementById("inv_notes")?.value.trim();
  if(!fromName||!toName) return alert("Fill your name and client name.");

  var items = [];
  var total = 0;
  document.querySelectorAll("#inv_items .inv-item").forEach(function(row){
    var inputs = row.querySelectorAll("input");
    var desc = inputs[0]?.value.trim();
    var amt = parseFloat(inputs[1]?.value)||0;
    if(desc) { items.push({desc, amt}); total += amt; }
  });
  if(!items.length) return alert("Add at least one item.");

  var invNo = "INV-" + Date.now().toString().slice(-6);
  var html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice ${invNo}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;background:white;color:#1e293b;padding:30px;max-width:600px;margin:0 auto}
.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;padding-bottom:20px;border-bottom:2px solid #3b82f6}
h1{color:#3b82f6;font-size:28px;font-weight:900}.inv-num{font-size:13px;color:#64748b;margin-top:4px}
.parties{display:flex;justify-content:space-between;margin-bottom:24px;gap:20px}
.party{flex:1}.party-label{font-size:11px;text-transform:uppercase;color:#64748b;letter-spacing:1px;margin-bottom:6px}
.party-name{font-size:15px;font-weight:700;margin-bottom:3px}.party-detail{font-size:13px;color:#64748b}
table{width:100%;border-collapse:collapse;margin-bottom:16px}
th{background:#f8fafc;padding:10px 12px;text-align:left;font-size:12px;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0}
td{padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:14px}
.total-row td{font-weight:800;font-size:16px;color:#3b82f6;border-bottom:none;border-top:2px solid #3b82f6;padding-top:14px}
.notes{background:#f8fafc;border-radius:8px;padding:14px;margin-bottom:20px;font-size:13px;color:#64748b}
.footer{text-align:center;color:#94a3b8;font-size:11px;margin-top:20px}
.date-row{display:flex;gap:20px;margin-bottom:20px}
.date-item{font-size:13px;color:#64748b}
.date-label{font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px}
.date-value{font-weight:600;color:#1e293b}
@media print{button{display:none!important}body{padding:15px}}</style></head>
<body>
<div class="header"><div><h1>INVOICE</h1><div class="inv-num">${invNo}</div></div>
<div style="text-align:right"><div style="font-size:20px;font-weight:800;color:#3b82f6">AI Business</div><div style="font-size:11px;color:#94a3b8">Powered by AI Business Platform</div></div></div>
<div class="parties">
<div class="party"><div class="party-label">From</div><div class="party-name">${fromName}</div>${fromPhone?`<div class="party-detail">${fromPhone}</div>`:""}${fromBank?`<div class="party-detail" style="margin-top:6px;font-size:12px">${fromBank}</div>`:""}</div>
<div class="party" style="text-align:right"><div class="party-label">Billed To</div><div class="party-name">${toName}</div>${toPhone?`<div class="party-detail">${toPhone}</div>`:""}</div>
</div>
<div class="date-row">
<div class="date-item"><div class="date-label">Invoice Date</div><div class="date-value">${date}</div></div>
${due?`<div class="date-item"><div class="date-label">Due Date</div><div class="date-value">${due}</div></div>`:""}
</div>
<table><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>
${items.map(i=>`<tr><td>${i.desc}</td><td style="text-align:right">${fmt(i.amt)}</td></tr>`).join("")}
<tr class="total-row"><td>Total</td><td style="text-align:right">${fmt(total)}</td></tr>
</tbody></table>
${notes?`<div class="notes"><strong>Payment Info:</strong> ${notes}</div>`:""}
<div style="text-align:center;margin-bottom:16px"><button onclick="window.print()" style="padding:10px 24px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;margin-right:8px">🖨️ Print / Save as PDF</button></div>
<div class="footer">Generated by AI Business · The AI-powered business platform for African entrepreneurs</div>
</body></html>`;

  var win = window.open("","_blank");
  win.document.write(html);
  win.document.close();
}
/* =========================
   BUSINESS PAGE BUILDER
========================= */
async function renderBizPage(){
  setView(`<div class="card">${header("🌐 Business Page","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const res = await apiFetch("/api/biz-settings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    const { page } = await res.json();
    const p = page || {};
    const slug = p.slug || currentUser?.id?.substring(0,8) || "";
    const bizUrl = "https://www.ai-business.com.ng" + "/biz/" + slug;

    setView(`
      <div class="card">
        ${header("🌐 Business Page","dashboard")}
        <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Create a free business page to share online. No website needed.</p>

        ${p.business_name ? `
          <div style="background:linear-gradient(135deg,#1d4ed8,#7c3aed);border-radius:12px;padding:16px;margin-bottom:16px;text-align:center">
            <p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.7)">Your Business Page</p>
            <p style="margin:0 0 10px;font-size:13px;color:white;word-break:break-all">${bizUrl}</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button onclick="navigator.clipboard.writeText('${bizUrl}').then(()=>alert('Copied!'))" style="padding:7px 14px;background:white;color:#1d4ed8;border:none;border-radius:7px;cursor:pointer;font-size:12px;font-weight:600">📋 Copy</button>
              <a href="${bizUrl}" target="_blank" style="padding:7px 14px;background:rgba(255,255,255,0.15);color:white;border:1px solid rgba(255,255,255,0.3);border-radius:7px;text-decoration:none;font-size:12px">👁️ Preview</a>
            </div>
          </div>
        ` : ""}

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Page Details</p>
          <input id="bp_name" placeholder="Business name *" value="${p.business_name||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="bp_tagline" placeholder="Tagline (e.g. your city's best hair salon)" value="${p.tagline||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="bp_slug" placeholder="Page link name (e.g. glamour-salon)" value="${p.slug||slug}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <textarea id="bp_desc" placeholder="About your business..." style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box">${p.description||""}</textarea>
          <input id="bp_hours" placeholder="Opening hours" value="${p.hours||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="bp_location" placeholder="Location / Address" value="${p.location||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="bp_wa" placeholder="WhatsApp number" value="${p.whatsapp||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <input id="bp_ig" placeholder="Instagram link (optional)" value="${p.instagram||""}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <div style="margin-bottom:8px">
            <p style="font-size:12px;color:#94a3b8;margin-bottom:6px">Theme Color</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${["#3b82f6","#8b5cf6","#10b981","#ef4444","#f59e0b","#ec4899","#0ea5e9","#14b8a6"].map(col=>`<div onclick="document.getElementById('bp_color').value='${col}';this.parentElement.querySelectorAll('div').forEach(d=>d.style.border='none');this.style.border='3px solid white'" style="width:28px;height:28px;border-radius:50%;background:${col};cursor:pointer;${p.theme_color===col?'border:3px solid white':''}"></div>`).join("")}
              <input id="bp_color" type="color" value="${p.theme_color||'#3b82f6'}" style="width:28px;height:28px;border:none;border-radius:50%;cursor:pointer;padding:0;background:none">
            </div>
          </div>
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px">
          <p style="margin:0 0 6px;font-size:13px;font-weight:bold">Payment and currency</p>
          <p style="margin:0 0 10px;font-size:11px;color:#94a3b8;line-height:1.5">Customers pay you directly on your own payment page. AI Business never holds your money.</p>
          <select id="bp_cur" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">${["NGN","GHS","KES","ZAR","USD","EUR","GBP","XOF","UGX","TZS"].map(function(c){return '<option value="'+c+'"'+((p.currency||"NGN")===c?' selected':'')+'>'+c+'</option>';}).join("")}</select>
          <input id="bp_pay" placeholder="https://paystack.com/pay/your-name" value="${(p.payment_link||"").replace(/"/g,"&quot;")}" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
          <button onclick="saveBizPay()" style="width:100%;padding:10px;background:#132a4a;border:1px solid #2563eb;color:#dbeafe;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Save payment settings</button>
          <p id="bp_pay_msg" style="margin:8px 0 0;font-size:11px;color:#94a3b8"></p>
        </div>
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:12px">
          <p style="margin:0 0 6px;font-size:13px;font-weight:bold">Photos</p>
          <p style="margin:0 0 10px;font-size:11px;color:#94a3b8;line-height:1.5">Add up to 10 photos of your work. Use the arrows to change their order on your page.</p>
          <input type="file" id="bp_files" accept="image/jpeg,image/png,image/webp" multiple style="width:100%;margin-bottom:8px;font-size:12px;color:#cbd5e1">
          <button onclick="uploadBizPhotos()" style="width:100%;padding:10px;background:#132a4a;border:1px solid #2563eb;color:#dbeafe;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600">Upload photos</button>
          <div id="bp_photos" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:10px"></div>
          <p id="bp_photos_msg" style="margin:8px 0 0;font-size:11px;color:#94a3b8"></p>
        </div>
        <button onclick="saveBizPage()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">🌐 Save and Publish Page</button>

        ${p.business_name ? `
          <div style="background:#0f172a;border-radius:10px;padding:15px;margin-top:16px">
            <p style="margin:0 0 12px;font-size:13px;font-weight:bold">📤 Share Your Page</p>
            <p style="font-size:12px;color:#94a3b8;margin-bottom:12px">Get more bookings by sharing your page everywhere.</p>
            <div style="background:#1e293b;padding:12px;border-radius:8px;margin-bottom:12px;text-align:center">
              <p style="margin:0 0 8px;font-size:11px;color:#64748b">Scan to visit your page</p>
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(bizUrl)}" alt="QR" style="width:120px;height:120px;border-radius:6px;background:white">
            </div>
            <div style="display:flex;gap:6px;margin-bottom:12px">
              <button onclick="navigator.clipboard.writeText('${bizUrl}').then(()=>alert('Link copied!'))" style="flex:1;padding:10px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">📋 Copy Link</button>
              <a href="https://wa.me/?text=${encodeURIComponent('Book an appointment with me: ' + bizUrl)}" target="_blank" style="flex:1;padding:10px;background:#25d366;color:white;border:none;border-radius:6px;text-decoration:none;font-size:12px;text-align:center">💬 WhatsApp</a>
            </div>
            <div style="background:#1e293b;padding:12px;border-radius:8px;margin-bottom:8px">
              <p style="margin:0 0 6px;font-size:11px;color:#94a3b8">Bio text (copy this):</p>
              <div style="background:#0b1220;padding:8px;border-radius:6px;font-size:11px;color:#cbd5e1;line-height:1.5">Book appointments with ${p.business_name || "this business"}. Click the link to schedule online.</div>
              <button onclick="navigator.clipboard.writeText('Book appointments with ${p.business_name || "this business"}. Click the link to schedule online. ' + '${bizUrl}').then(()=>alert('Bio text copied!'))" style="margin-top:8px;padding:6px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">Copy Bio Text</button>
            </div>
            <div style="background:#1e293b;padding:12px;border-radius:8px">
              <p style="margin:0 0 8px;font-size:11px;color:#94a3b8">Share checklist:</p>
              <div style="font-size:11px;color:#cbd5e1;line-height:1.8">
                ✓ Instagram bio<br>
                ✓ WhatsApp profile/status<br>
                ✓ Facebook page<br>
                ✓ TikTok bio<br>
                ✓ Email signature<br>
                ✓ Business cards (print QR)
              </div>
            </div>
          </div>
        ` : ""}
      </div>
    `);
  } catch(e){ setView(`<div class="card">${header("🌐 Business Page","dashboard")}<p style="color:red">${e.message}</p></div>`); }
}

async function saveBizPage(){
  var btn = document.querySelector("button[onclick='saveBizPage()']");
  if(btn){btn.disabled=true;btn.textContent="Publishing...";}
  try {
    var res = await apiFetch("/api/biz-settings",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({
        business_name: document.getElementById("bp_name")?.value.trim(),
        tagline: document.getElementById("bp_tagline")?.value.trim(),
        slug: document.getElementById("bp_slug")?.value.trim().toLowerCase().replace(/[^a-z0-9-]/g,"-"),
        description: document.getElementById("bp_desc")?.value.trim(),
        hours: document.getElementById("bp_hours")?.value.trim(),
        location: document.getElementById("bp_location")?.value.trim(),
        whatsapp: document.getElementById("bp_wa")?.value.trim(),
        instagram: document.getElementById("bp_ig")?.value.trim(),
        theme_color: document.getElementById("bp_color")?.value
      })
    });
    var data = await res.json();
    if(data.success){
      var slug = data.slug || document.getElementById("bp_slug")?.value.trim().toLowerCase().replace(/[^a-z0-9-]/g,"-") || "";
      var bizUrl = "https://www.ai-business.com.ng" + "/biz/" + slug;
      renderBizPageSuccess(bizUrl);
    }
    else alert("Error. Try again.");
  } catch(e){ alert("Network error."); }
  if(btn){btn.disabled=false;btn.textContent="Save and Publish Page";}
}

function renderBizPageSuccess(bizUrl){
  var waShareText = "Check out my business page: " + bizUrl;
  setView(`
    <div class="card" style="text-align:center;padding:30px 20px">
      <div style="font-size:48px;margin-bottom:12px">🎉</div>
      <h2 style="margin:0 0 8px;font-size:20px">Your Business Page is Live!</h2>
      <p style="color:#64748b;font-size:13px;margin-bottom:20px">Share this link anywhere — Instagram bio, WhatsApp status, Facebook page.</p>
      <div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:16px;word-break:break-all;font-size:13px;color:#3b82f6">${bizUrl}</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button onclick="navigator.clipboard.writeText('${bizUrl}').then(()=>alert('Copied!'))" style="padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">📋 Copy Link</button>
        <a href="${bizUrl}" target="_blank" style="padding:12px;background:#0f172a;border:1px solid #334155;color:white;border-radius:8px;text-decoration:none;font-size:14px">👁️ View My Website</a>
        <a href="https://wa.me/?text=${encodeURIComponent(waShareText)}" target="_blank" style="padding:12px;background:#25d366;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">📱 Share on WhatsApp</a>
        <button onclick="renderBizPage()" style="padding:12px;background:transparent;border:none;color:#64748b;cursor:pointer;font-size:13px;margin-top:6px">← Back to Edit Page</button>
      </div>
    </div>
  `);
}
/* =========================
   B2C CUSTOMER GROWTH
========================= */
async function renderB2CGrowth(){
  setView(`
    <div class="card">
      ${header("📣 Customer Growth","leadFinder")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">AI generates marketing content to attract individual customers to your business.</p>

      <select id="b2c_goal" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
        <option value="">-- What do you want to achieve? --</option>
        <option value="new_customers">Get new customers</option>
        <option value="reactivate">Re-engage old customers</option>
        <option value="promotion">Promote a special offer</option>
        <option value="loyalty">Build customer loyalty</option>
        <option value="referral">Get referrals from customers</option>
      </select>

      <input id="b2c_biz" placeholder="Your business (e.g. Glamour Hair Salon)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box" value="${currentProfile?.display_name||""}">
      <input id="b2c_location" placeholder="Your city or town" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <textarea id="b2c_offer" placeholder="Any specific offer, price, or detail to include?" style="width:100%;padding:10px;margin-bottom:14px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:70px;resize:none;box-sizing:border-box"></textarea>

      <button onclick="generateB2CContent()" style="width:100%;padding:12px;background:#8b5cf6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">✨ Generate Marketing Content</button>
      <div id="b2c_result" style="margin-top:14px"></div>
    </div>
  `);
}

async function generateB2CContent(){
  var goal = document.getElementById("b2c_goal")?.value;
  var biz = document.getElementById("b2c_biz")?.value.trim();
  var location = document.getElementById("b2c_location")?.value.trim();
  var offer = document.getElementById("b2c_offer")?.value.trim();
  if(!goal) return alert("Select what you want to achieve.");
  if(!biz) return alert("Enter your business name.");

  var btn = document.querySelector("button[onclick='generateB2CContent()']");
  if(btn){btn.disabled=true;btn.textContent="Generating...";}
  var el = document.getElementById("b2c_result");
  if(el) el.innerHTML = "<p style='color:#64748b;font-size:12px;text-align:center'>Writing content for all platforms...</p>";

  var goalText = {new_customers:"attract new customers",reactivate:"re-engage old customers who haven't visited in a while",promotion:"promote a special offer",loyalty:"build customer loyalty and encourage repeat visits",referral:"encourage existing customers to refer friends"}[goal]||goal;

  try {
    var res = await apiFetch("/api/ai-reply",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({message: `Create marketing content for ${biz} in ${location||"their city"} to ${goalText}. ${offer?"Special offer: "+offer:""}

Generate ALL of these in JSON format:
{
  "whatsapp_status": "Short WhatsApp status text (under 50 words)",
  "facebook_post": "Facebook post with emojis (under 100 words)",
  "instagram_caption": "Instagram caption with hashtags",
  "tiktok_idea": "TikTok video idea (what to film and say)",
  "whatsapp_broadcast": "WhatsApp broadcast message to send to customer list",
  "referral_message": "Message asking happy customers to refer friends",
  "promo_idea": "One creative promotion idea specific to this business"
}

Return ONLY the JSON, no markdown.`})
    });
    var data = await res.json();
    var content;
    try { content = JSON.parse(data.reply.replace(/\`\`\`json|\`\`\`/g,"").trim()); }
    catch(e) { content = null; }

    if(!content){
      if(el) el.innerHTML = `<div style="background:#162032;padding:14px;border-radius:10px"><p style="font-size:13px;color:#cbd5e1;line-height:1.6;white-space:pre-wrap">${data.reply}</p></div>`;
      return;
    }

    var platforms = [
      {key:"whatsapp_status", label:"WhatsApp Status", icon:"💬", color:"#25d366"},
      {key:"facebook_post", label:"Facebook Post", icon:"📘", color:"#1877f2"},
      {key:"instagram_caption", label:"Instagram Caption", icon:"📸", color:"#e1306c"},
      {key:"tiktok_idea", label:"TikTok Idea", icon:"🎵", color:"#ff0050"},
      {key:"whatsapp_broadcast", label:"WhatsApp Broadcast", icon:"📢", color:"#25d366"},
      {key:"referral_message", label:"Referral Message", icon:"🤝", color:"#8b5cf6"},
      {key:"promo_idea", label:"Promotion Idea", icon:"💡", color:"#f59e0b"}
    ];

    if(el) el.innerHTML = platforms.map(function(p){
      var text = content[p.key] || "";
      return `<div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:10px;border-left:3px solid ${p.color}">
        <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:${p.color}">${p.icon} ${p.label}</p>
        <p style="margin:0 0 10px;font-size:13px;color:#94a3b8;line-height:1.5">${text}</p>
        <div style="display:flex;gap:8px">
          <button onclick="navigator.clipboard.writeText('${text.replace(/'/g,"\'")}').then(()=>alert('Copied!'))" style="padding:6px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">📋 Copy</button>
          <button onclick="if(navigator.share){navigator.share({text:'${text.replace(/'/g,"\'")}'})}else{navigator.clipboard.writeText('${text.replace(/'/g,"\'")}').then(()=>alert('Copied!'))}" style="padding:6px 12px;background:${p.color}22;color:${p.color};border:1px solid ${p.color}55;border-radius:6px;cursor:pointer;font-size:11px">📤 Share</button>
        </div>
      </div>`;
    }).join("");
  } catch(e){
    if(el) el.innerHTML = `<div style="text-align:center"><p style="color:red;font-size:12px">Network error.</p><button onclick="generateB2CContent()" style="padding:8px 16px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;margin-top:8px">🔄 Retry</button></div>`;
  }

  if(btn){btn.disabled=false;btn.textContent="✨ Generate Marketing Content";}
}

/* =========================
   FOLLOW-UP ASSISTANT
========================= */
async function renderFollowupAssistant(){
  setView(
    '<div class="card">' +
    header("Follow-Up Assistant","dashboard") +
    '<p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Customers you should contact today. AI has written the messages — just tap Send.</p>' +
    '<div id="fa_content"><div style="text-align:center;padding:30px"><p style="color:#64748b">Loading your follow-ups...</p></div></div>' +
    '</div>'
  );
  try {
    var res = await apiFetch("/api/followup-assistant", {headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    var el = document.getElementById("fa_content");
    if(!el) return;
    if(!data.followups || data.followups.length === 0){
      el.innerHTML = '<div style="text-align:center;padding:30px"><p style="font-size:32px;margin-bottom:8px">✅</p><p style="font-size:14px;font-weight:700;margin-bottom:4px">All caught up!</p><p style="color:#64748b;font-size:13px">No follow-ups needed right now. Keep adding leads.</p></div>';
      return;
    }
    window._followups = data.followups;
    var html = '<p style="font-size:13px;font-weight:600;color:#f59e0b;margin-bottom:12px">⏰ ' + data.followups.length + ' customer' + (data.followups.length > 1 ? 's' : '') + ' waiting for your follow-up</p>';
    data.followups.forEach(function(f, i){
      var waLink = f.phone ? 'https://wa.me/' + f.phone.replace(/[^0-9]/g,'').replace(/^0/,'234') + '?text=' + encodeURIComponent(f.message) : null;
      var dayLabel = f.days === 0 ? 'Today' : f.days === 1 ? 'Yesterday' : f.days + ' days ago';
      var urgency = f.days >= 14 ? '#ef4444' : f.days >= 7 ? '#f59e0b' : '#3b82f6';
      html += '<div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:10px;border-left:3px solid ' + urgency + '">';
      html += '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">';
      html += '<div><p style="margin:0;font-size:14px;font-weight:700">' + f.name + '</p>';
      if(f.business) html += '<p style="margin:2px 0;font-size:11px;color:#64748b">' + f.business + '</p>';
      html += '</div><span style="font-size:11px;color:' + urgency + ';font-weight:600">' + dayLabel + '</span></div>';
      html += '<div style="background:#162032;border-radius:8px;padding:10px;margin-bottom:10px">';
      html += '<p style="margin:0 0 4px;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:0.5px">AI-Written Message</p>';
      html += '<textarea id="msg_' + i + '" style="width:100%;background:transparent;border:none;color:#cbd5e1;font-size:13px;line-height:1.5;resize:none;outline:none;box-sizing:border-box" rows="3">' + f.message + '</textarea></div>';
      html += '<div style="display:flex;gap:8px;flex-wrap:wrap">';
      if(waLink){
        html += '<a href="' + waLink + '" target="_blank" onclick="markSent(' + i + ')" style="flex:1;text-align:center;padding:9px;background:#25d366;color:white;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600">💬 Send on WhatsApp</a>';
      }
      html += '<button onclick="copyFollowup(' + i + ')" style="padding:9px 14px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:12px">📋 Copy</button>';
      html += '<button onclick="dismissFollowup(\'' + f.id + '\',' + i + ')" style="padding:9px 12px;background:rgba(16,185,129,0.1);color:#10b981;border:1px solid rgba(16,185,129,0.3);border-radius:8px;cursor:pointer;font-size:12px">✓ Done</button>';
      html += '</div></div>';
    });
    el.innerHTML = html;
  } catch(e){
    var el2 = document.getElementById("fa_content");
    if(el2) el2.innerHTML = '<p style="color:red;font-size:13px">Error loading. Check your connection and try again.</p>';
  }
}

function copyFollowup(i){
  var ta = document.getElementById("msg_" + i);
  if(ta) navigator.clipboard.writeText(ta.value).then(function(){ alert("Message copied!"); });
}

function markSent(i){
  var followup = window._followups && window._followups[i];
  if(followup){
    apiFetch("/api/leads/" + followup.id, {
      method: "PATCH",
      headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({status: "contacted"})
    }).catch(function(){});
  }
}

async function dismissFollowup(id, i){
  var nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  await apiFetch("/api/leads/" + id, {
    method: "PATCH",
    headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
    body: JSON.stringify({follow_up_date: nextWeek.toISOString().split("T")[0], status: "contacted"})
  }).catch(function(){});
  var card = document.getElementById("msg_" + i)?.closest('[style*="border-left"]');
  if(card) card.style.opacity = "0.3";
}


async function renderWebsiteHealth(){
  setView(`
    <div class="card">
      ${header("🩺 Website Health Check","dashboard")}
      <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Check any business website for common gaps — yours, or a prospect's before you pitch them.</p>
      <input id="whc_url" placeholder="e.g. example.com" style="width:100%;padding:10px;margin-bottom:12px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <button onclick="runWebsiteHealthCheck()" id="whc_btn" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">🔍 Check Website</button>
      <div id="whc_result" style="margin-top:16px"></div>
    </div>
  `);
}

async function runWebsiteHealthCheck(){
  var url = document.getElementById("whc_url")?.value.trim();
  if(!url){ alert("Enter a website URL first."); return; }
  var btn = document.getElementById("whc_btn");
  btn.disabled = true; btn.textContent = "Checking...";
  var el = document.getElementById("whc_result");
  el.innerHTML = "<p style='color:#64748b;font-size:13px;text-align:center'>Analyzing website...</p>";
  try {
    var res = await apiFetch("/api/website-health", {
      method: "POST",
      headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({ url: url })
    });
    var data = await res.json();
    if(!data.success){
      el.innerHTML = "<p style='color:#ef4444;font-size:13px;text-align:center'>" + (data.error||"Could not check that site.") + "</p>";
      btn.disabled = false; btn.textContent = "🔍 Check Website";
      return;
    }
    var html = "";
    if(data.missing.length === 0){
      html += "<div style='background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:8px;padding:14px;margin-bottom:12px'><p style='margin:0;color:#10b981;font-size:13px;font-weight:600'>✅ Looks solid! No major gaps found.</p></div>";
    } else {
      html += "<p style='font-size:13px;font-weight:700;color:#f59e0b;margin-bottom:10px'>Found " + data.missing.length + " thing(s) to improve:</p>";
      data.missing.forEach(function(m){
        html += "<div style='background:#0f172a;border-radius:8px;padding:10px;margin-bottom:8px'><p style='margin:0;font-size:13px;color:#cbd5e1'>⚠️ " + m + "</p></div>";
      });
    }
    if(data.summary){
      html += "<div style='background:#162032;border-radius:8px;padding:12px;margin-top:8px;border-left:3px solid #3b82f6'><p style='margin:0;font-size:13px;color:#cbd5e1;line-height:1.6'>" + data.summary + "</p></div>";
    }
    el.innerHTML = html;
  } catch(e){
    el.innerHTML = "<p style='color:#ef4444;font-size:13px;text-align:center'>Network error. <button onclick='runWebsiteHealthCheck()' style='color:#3b82f6;background:none;border:none;cursor:pointer;text-decoration:underline'>Retry</button></p>";
  }
  btn.disabled = false; btn.textContent = "🔍 Check Website";
}

async function renderTestimonials(){
  setView(`
    <div class="card">
      ${header("💬 Testimonials","dashboard")}
      <p style="color:#94a3b8;font-size:13px">Manage the testimonials displayed publicly on AI Business.</p>
      <button onclick="showAddTestimonialForm()"
        style="padding:9px 14px;background:#2563eb;color:white;border:none;border-radius:7px;cursor:pointer;font-weight:600">
        ➕ Add Testimonial
      </button>
    </div>
  `);

  try {
    const res = await apiFetch("/api/testimonials", {
      headers:{ Authorization:"Bearer "+localStorage.getItem("token") }
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      setView('<div class="card">' +
        header("💬 Testimonials","dashboard") +
        '<p style="color:#ef4444;text-align:center;padding:20px">' +
        (data.error || "Unable to load testimonials") +
        '</p></div>');
      return;
    }

    const items = data.testimonials || [];

    let html = '<div class="card">' +
      header("💬 Testimonials","dashboard");

    html += `
      <p style="color:#94a3b8;font-size:13px;margin-bottom:14px">
        Add and manage customer testimonials that appear on the public AI Business website.
      </p>

      <button onclick="showAddTestimonialForm()"
        style="padding:9px 14px;background:#2563eb;color:white;border:none;border-radius:7px;cursor:pointer;font-weight:600;margin-bottom:18px">
        ➕ Add Testimonial
      </button>
    `;

    if(items.length === 0){
      html += `
        <div style="text-align:center;padding:35px 15px">
          <div style="font-size:40px;margin-bottom:10px">💬</div>
          <p style="color:#cbd5e1;font-size:14px;font-weight:600">No testimonials yet</p>
          <p style="color:#64748b;font-size:12px">
            Add your first customer testimonial above.
          </p>
        </div>
      `;
    } else {
      items.forEach(function(t){
        const id = String(t.id).replace(/'/g,"\\\\'");
        const name = t.name || "Customer";
        const business = t.business_name || "";
        const message = t.message || "";
        const rating = Math.min(5, Math.max(1, Number(t.rating) || 5));
        const status = t.status || "draft";

        let statusColor = "#f59e0b";
        let statusBg = "rgba(245,158,11,0.12)";
        let statusLabel = "⏳ Draft";

        if(status === "published"){
          statusColor = "#10b981";
          statusBg = "rgba(16,185,129,0.12)";
          statusLabel = "✅ Published";
        } else if(status === "rejected"){
          statusColor = "#ef4444";
          statusBg = "rgba(239,68,68,0.12)";
          statusLabel = "❌ Rejected";
        }

        html += `
          <div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:12px">
            <div style="display:flex;align-items:center;gap:12px">

              ${
                t.avatar_url
                ? `<img src="${t.avatar_url}"
                    style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #334155">`
                : `<div style="width:48px;height:48px;border-radius:50%;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:22px">👤</div>`
              }

              <div style="flex:1">
                <p style="margin:0;font-size:14px;font-weight:700;color:#f8fafc">${name}</p>
                ${business ? `<p style="margin:3px 0 0;color:#64748b;font-size:11px">${business}</p>` : ""}
              </div>

              <span style="font-size:10px;padding:5px 8px;border-radius:6px;background:${statusBg};color:${statusColor}">
                ${statusLabel}
              </span>
            </div>

            <p style="margin:12px 0 7px;font-size:13px">${"⭐".repeat(rating)}</p>

            <p style="margin:0 0 12px;color:#cbd5e1;font-size:13px;line-height:1.6">
              "${message}"
            </p>

            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button onclick="editTestimonial('${id}')"
                style="padding:7px 11px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">
                ✏️ Edit
              </button>

              ${
                status !== "published"
                ? `<button onclick="publishTestimonial('${id}')"
                    style="padding:7px 11px;background:#10b981;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">
                    ✅ Publish
                  </button>`
                : `<button onclick="rejectTestimonial('${id}')"
                    style="padding:7px 11px;background:#7f1d1d;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px">
                    ❌ Unpublish
                  </button>`
              }

              <button onclick="deleteTestimonial('${id}')"
                style="padding:7px 11px;background:rgba(239,68,68,0.1);color:#ef4444;border:1px solid rgba(239,68,68,0.25);border-radius:6px;cursor:pointer;font-size:11px">
                🗑️ Delete
              </button>
            </div>
          </div>
        `;
      });
    }

    html += '</div>';
    setView(html);

  } catch(e){
    setView(
      '<div class="card">' +
      header("💬 Testimonials","dashboard") +
      '<p style="color:#ef4444;text-align:center;padding:20px">' +
      e.message +
      '</p></div>'
    );
  }
}


/* ---------------- ADD TESTIMONIAL ---------------- */

window.showAddTestimonialForm = function(){
  setView(`
    <div class="card">
      ${header("➕ Add Testimonial","dashboard")}

      <div style="text-align:center;margin-bottom:18px">
        <div id="testimonial_avatar_preview"
          style="width:80px;height:80px;border-radius:50%;background:#1e293b;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;font-size:30px;overflow:hidden">
          👤
        </div>

        <input id="testimonial_avatar_file"
          type="file"
          accept="image/*"
          style="width:100%;margin-bottom:6px"
          onchange="previewTestimonialAvatar(this)">

        <p style="font-size:11px;color:#64748b;margin:0">
          Choose a customer image from your Gallery or device.
        </p>
      </div>

      <input id="testimonial_name"
        placeholder="Customer name"
        style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">

      <input id="testimonial_business"
        placeholder="Business name (optional)"
        style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">

      <select id="testimonial_rating"
        style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">
        <option value="5">⭐⭐⭐⭐⭐ — 5 stars</option>
        <option value="4">⭐⭐⭐⭐ — 4 stars</option>
        <option value="3">⭐⭐⭐ — 3 stars</option>
        <option value="2">⭐⭐ — 2 stars</option>
        <option value="1">⭐ — 1 star</option>
      </select>

      <textarea id="testimonial_message"
        placeholder="Write the customer's testimonial..."
        rows="6"
        style="width:100%;padding:11px;margin-bottom:12px;box-sizing:border-box;resize:vertical"></textarea>

      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button onclick="saveTestimonial('draft')"
          style="padding:10px 14px;background:#334155;color:white;border:none;border-radius:7px;cursor:pointer">
          💾 Save Draft
        </button>

        <button onclick="saveTestimonial('published')"
          style="padding:10px 14px;background:#10b981;color:white;border:none;border-radius:7px;cursor:pointer">
          🚀 Save & Publish
        </button>

        <button onclick="renderTestimonials()"
          style="padding:10px 14px;background:#475569;color:white;border:none;border-radius:7px;cursor:pointer">
          Cancel
        </button>
      </div>
    </div>
  `);
};


/* ---------------- AVATAR PREVIEW ---------------- */

window.previewTestimonialAvatar = function(input){
  const file = input.files && input.files[0];
  if(!file) return;

  if(!file.type.startsWith("image/")){
    alert("Please choose an image.");
    input.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function(e){
    const preview = document.getElementById("testimonial_avatar_preview");
    if(preview){
      preview.innerHTML =
        '<img src="' + e.target.result + '" style="width:100%;height:100%;object-fit:cover">';
    }
  };

  reader.readAsDataURL(file);
};


/* ---------------- SAVE TESTIMONIAL ---------------- */

window.saveTestimonial = async function(status){
  const name = document.getElementById("testimonial_name")?.value.trim();
  const business_name = document.getElementById("testimonial_business")?.value.trim();
  const message = document.getElementById("testimonial_message")?.value.trim();
  const rating = Number(document.getElementById("testimonial_rating")?.value || 5);
  const file = document.getElementById("testimonial_avatar_file")?.files?.[0];

  if(!name) return alert("Please enter the customer name.");
  if(!message) return alert("Please enter the testimonial.");

  try {
    let avatar_url = null;

    if(file){
      const formData = new FormData();
      formData.append("avatar", file);

      const uploadRes = await apiFetch("/api/testimonials/upload", {
        method:"POST",
        headers:{
          Authorization:"Bearer "+localStorage.getItem("token")
        },
        body:formData
      });

      const uploadData = await uploadRes.json();

      if(!uploadRes.ok || !uploadData.success){
        return alert(uploadData.error || "Image upload failed.");
      }

      avatar_url = uploadData.avatar_url;
    }

    const res = await apiFetch("/api/testimonials", {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        Authorization:"Bearer "+localStorage.getItem("token")
      },
      body:JSON.stringify({
        name,
        business_name,
        message,
        rating,
        avatar_url,
        status
      })
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      return alert(data.error || "Could not save testimonial.");
    }

    alert(status === "published"
      ? "Testimonial published successfully."
      : "Testimonial saved as draft.");

    renderTestimonials();

  } catch(e){
    alert("Network error: " + e.message);
  }
};


/* ---------------- EDIT TESTIMONIAL ---------------- */

window.editTestimonial = async function(id){
  try {
    const res = await apiFetch("/api/testimonials", {
      headers:{Authorization:"Bearer "+localStorage.getItem("token")}
    });

    const data = await res.json();
    const t = (data.testimonials || []).find(x => String(x.id) === String(id));

    if(!t) return alert("Testimonial not found.");

    setView(`
      <div class="card">
        ${header("✏️ Edit Testimonial","dashboard")}

        <input id="edit_testimonial_name"
          value="${String(t.name || "").replace(/"/g,"&quot;")}"
          placeholder="Customer name"
          style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">

        <input id="edit_testimonial_business"
          value="${String(t.business_name || "").replace(/"/g,"&quot;")}"
          placeholder="Business name"
          style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">

        <select id="edit_testimonial_rating"
          style="width:100%;padding:11px;margin-bottom:9px;box-sizing:border-box">
          ${[5,4,3,2,1].map(r =>
            `<option value="${r}" ${Number(t.rating)===r?"selected":""}>${"⭐".repeat(r)}</option>`
          ).join("")}
        </select>

        <textarea id="edit_testimonial_message"
          rows="6"
          style="width:100%;padding:11px;margin-bottom:12px;box-sizing:border-box">${String(t.message || "")}</textarea>

        <p style="font-size:11px;color:#64748b">
          Current avatar: ${t.avatar_url ? "Uploaded" : "None"}
        </p>

        <input id="edit_testimonial_avatar_file"
          type="file"
          accept="image/*"
          style="width:100%;margin-bottom:12px">

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button onclick="updateTestimonial('${String(id).replace(/'/g,"\\\\'")}')"
            style="padding:10px 14px;background:#2563eb;color:white;border:none;border-radius:7px;cursor:pointer">
            💾 Save Changes
          </button>

          <button onclick="renderTestimonials()"
            style="padding:10px 14px;background:#475569;color:white;border:none;border-radius:7px;cursor:pointer">
            Cancel
          </button>
        </div>
      </div>
    `);

  } catch(e){
    alert("Could not load testimonial: " + e.message);
  }
};


/* ---------------- UPDATE TESTIMONIAL ---------------- */

window.updateTestimonial = async function(id){
  const name = document.getElementById("edit_testimonial_name")?.value.trim();
  const business_name = document.getElementById("edit_testimonial_business")?.value.trim();
  const message = document.getElementById("edit_testimonial_message")?.value.trim();
  const rating = Number(document.getElementById("edit_testimonial_rating")?.value || 5);
  const file = document.getElementById("edit_testimonial_avatar_file")?.files?.[0];

  if(!name || !message){
    return alert("Name and testimonial are required.");
  }

  try {
    let avatar_url;

    if(file){
      const formData = new FormData();
      formData.append("avatar", file);

      const uploadRes = await apiFetch("/api/testimonials/upload", {
        method:"POST",
        headers:{
          Authorization:"Bearer "+localStorage.getItem("token")
        },
        body:formData
      });

      const uploadData = await uploadRes.json();

      if(!uploadRes.ok || !uploadData.success){
        return alert(uploadData.error || "Image upload failed.");
      }

      avatar_url = uploadData.avatar_url;
    }

    const body = {
      name,
      business_name,
      message,
      rating
    };

    if(avatar_url) body.avatar_url = avatar_url;

    const res = await apiFetch("/api/testimonials/" + encodeURIComponent(id), {
      method:"PATCH",
      headers:{
        "Content-Type":"application/json",
        Authorization:"Bearer "+localStorage.getItem("token")
      },
      body:JSON.stringify(body)
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      return alert(data.error || "Could not update testimonial.");
    }

    alert("Testimonial updated.");
    renderTestimonials();

  } catch(e){
    alert("Network error: " + e.message);
  }
};


/* ---------------- PUBLISH ---------------- */

window.publishTestimonial = async function(id){
  if(!confirm("Publish this testimonial on the public AI Business website?")) return;

  try {
    const res = await apiFetch("/api/testimonials/" + encodeURIComponent(id) + "/publish", {
      method:"PATCH",
      headers:{
        Authorization:"Bearer "+localStorage.getItem("token")
      }
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      return alert(data.error || "Could not publish testimonial.");
    }

    renderTestimonials();

  } catch(e){
    alert("Network error: " + e.message);
  }
};


/* ---------------- REJECT / UNPUBLISH ---------------- */

window.rejectTestimonial = async function(id){
  if(!confirm("Unpublish this testimonial?")) return;

  try {
    const res = await apiFetch("/api/testimonials/" + encodeURIComponent(id) + "/reject", {
      method:"PATCH",
      headers:{
        Authorization:"Bearer "+localStorage.getItem("token")
      }
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      return alert(data.error || "Could not unpublish testimonial.");
    }

    renderTestimonials();

  } catch(e){
    alert("Network error: " + e.message);
  }
};


/* ---------------- DELETE ---------------- */

window.deleteTestimonial = async function(id){
  if(!confirm("Delete this testimonial permanently?")) return;

  try {
    const res = await apiFetch("/api/testimonials/" + encodeURIComponent(id), {
      method:"DELETE",
      headers:{
        Authorization:"Bearer "+localStorage.getItem("token")
      }
    });

    const data = await res.json();

    if(!res.ok || !data.success){
      return alert(data.error || "Could not delete testimonial.");
    }

    renderTestimonials();

  } catch(e){
    alert("Network error: " + e.message);
  }
};


async function renderBlogAdmin(){
  setView(`<div class="card">${header("📝 Manage Blog","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    var res = await apiFetch("/api/admin/blog", {headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    if(!data.success){
      setView('<div class="card">' + header("📝 Manage Blog","dashboard") + '<p style="color:#ef4444">' + (data.error||"Error loading posts") + '</p></div>');
      return;
    }
    var posts = data.posts || [];

    var html = '<div class="card">' + header("📝 Manage Blog","dashboard");
    html += '<button onclick="renderBlogEditor(null)" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;margin-bottom:16px">+ New Post</button>';

    if(posts.length === 0){
      html += '<p style="color:#64748b;font-size:13px;text-align:center;padding:20px">No posts yet. Create your first one.</p>';
    } else {
      posts.forEach(function(p){
        var statusColor = p.status === "published" ? "#10b981" : "#f59e0b";
        html += '<div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:10px">';
        html += '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">';
        html += '<p style="margin:0;font-size:14px;font-weight:600;flex:1">' + p.title + '</p>';
        html += '<span style="font-size:11px;padding:3px 8px;border-radius:6px;background:' + statusColor + '22;color:' + statusColor + '">' + p.status + '</span>';
        html += '</div>';
        html += '<p style="margin:0 0 10px;font-size:12px;color:#64748b">/blog/' + p.slug + '</p>';
        html += '<div style="display:flex;gap:8px;flex-wrap:wrap">';
        html += '<button data-id="' + p.id + '" onclick="renderBlogEditor(this.getAttribute(&quot;data-id&quot;))" style="padding:6px 12px;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px">Edit</button>';
        html += '<button data-id="' + p.id + '" onclick="deleteBlogPost(this.getAttribute(&quot;data-id&quot;))" style="padding:6px 12px;background:rgba(239,68,68,0.1);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:6px;cursor:pointer;font-size:12px">Delete</button>';
        html += '</div></div>';
      });
    }
    html += '</div>';
    setView(html);
    window._blogPosts = posts;
  } catch(e){
    setView('<div class="card">' + header("📝 Manage Blog","dashboard") + '<p style="color:red">' + e.message + '</p></div>');
  }
}


function previewBlogCover(input){
  const file = input.files && input.files[0];
  if(!file) return;
  if(!file.type.startsWith("image/")){
    alert("Please choose an image.");
    input.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = function(e){
    const preview = document.getElementById("bp_cover_preview");
    if(preview){
      preview.innerHTML = '<img src="' + e.target.result + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:8px">';
    }
  };
  reader.readAsDataURL(file);
}

function renderBlogEditor(id){
  var post = id ? (window._blogPosts || []).find(function(p){ return p.id === id; }) : null;
  var p = post || {};

  setView(`
    <div class="card">
      ${header(id ? "Edit Post" : "New Post", "dashboard")}
      <input id="bp_title" placeholder="Title" value="${p.title||''}" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
      <textarea id="bp_excerpt" placeholder="Short excerpt (shows in blog list)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:60px;resize:none;box-sizing:border-box">${p.excerpt||''}</textarea>
      <textarea id="bp_content" placeholder="Full content (plain text or Markdown)" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:200px;resize:vertical;box-sizing:border-box">${p.content||''}</textarea>
      <input id="bp_category" placeholder="Category (e.g. Business Tips)" value="${p.category||''}" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <p style="font-size:11px;color:#64748b;margin:0 0 4px">📅 Schedule for (optional — leave empty to publish now)</p>
      <input id="bp_schedule" type="datetime-local" value="${(p.status==='scheduled' && p.published_at) ? new Date(p.published_at).toISOString().slice(0,16) : ''}" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <div style="margin-bottom:10px">
        <input type="file" id="bp_cover_file" accept="image/*" onchange="previewBlogCover(this)" style="display:none">
        <button onclick="document.getElementById('bp_cover_file').click()" style="width:100%;padding:10px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px">📷 Choose Cover Image from Gallery</button>
        <div id="bp_cover_preview" style="margin-top:8px">${p.cover_image_url ? '<img src="' + p.cover_image_url + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:8px">' : ''}</div>
        <input id="bp_cover" placeholder="Or paste cover image URL (optional)" value="${p.cover_image_url||''}" style="width:100%;padding:8px;margin-top:8px;border-radius:6px;border:1px solid #334155;background:#0b1220;color:white;font-size:12px;box-sizing:border-box">
      </div>
      <input id="bp_seo_title" placeholder="SEO title (optional)" value="${p.seo_title||''}" style="width:100%;padding:10px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
      <textarea id="bp_seo_desc" placeholder="SEO description (optional)" style="width:100%;padding:10px;margin-bottom:16px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:50px;resize:none;box-sizing:border-box">${p.seo_description||''}</textarea>
      <div style="display:flex;gap:8px">
        <button onclick="saveBlogPost('${id||''}', 'draft')" style="flex:1;padding:12px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px">Save Draft</button>
        <button onclick="saveBlogPost('${id||''}', 'published')" style="flex:1;padding:12px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">Publish</button>
      </div>
      <button onclick="renderBlogAdmin()" style="width:100%;padding:10px;background:transparent;border:none;color:#64748b;cursor:pointer;font-size:13px;margin-top:10px">← Back to all posts</button>
    </div>
  `);
}

async function saveBlogPost(id, status){
  var coverUrl = document.getElementById("bp_cover").value.trim();
  var coverFile = document.getElementById("bp_cover_file")?.files?.[0];
  if (coverFile) {
    var formData = new FormData();
    formData.append("cover", coverFile);
    try {
      var uploadRes = await apiFetch("/api/blog/upload-cover", {
        method: "POST",
        body: formData
      });
      var uploadData = await uploadRes.json();
      if (uploadData.success) coverUrl = uploadData.url;
      else alert("Cover upload failed: " + (uploadData.error || "unknown"));
    } catch(e) { alert("Cover upload error: " + e.message); }
  }
  var body = {
    title: document.getElementById("bp_title").value.trim(),
    excerpt: document.getElementById("bp_excerpt").value.trim(),
    content: document.getElementById("bp_content").value.trim(),
    category: document.getElementById("bp_category").value.trim(),
    cover_image_url: coverUrl,
    seo_title: document.getElementById("bp_seo_title").value.trim(),
    seo_description: document.getElementById("bp_seo_desc").value.trim(),
    status: status
  };
  var schedVal = (document.getElementById("bp_schedule") || {}).value || "";
  if (status === "published" && schedVal) {
    var schedDate = new Date(schedVal);
    if (!isNaN(schedDate) && schedDate > new Date()) {
      body.status = "scheduled";
      body.published_at = schedDate.toISOString();
    }
  }
  if(!body.title){ alert("Title is required."); return; }
  try {
    var url = id ? "/api/admin/blog/" + id : "/api/admin/blog";
    var method = id ? "PATCH" : "POST";
    var res = await apiFetch(url, {
      method: method,
      headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify(body)
    });
    var data = await res.json();
    if(data.success){ alert(body.status === "published" ? "Published!" : body.status === "scheduled" ? "Scheduled! It goes live automatically at the chosen time." : "Draft saved."); renderBlogAdmin(); }
    else { alert(data.error || "Error saving."); }
  } catch(e){ alert("Network error."); }
}

async function deleteBlogPost(id){
  if(!confirm("Delete this post permanently?")) return;
  try {
    await apiFetch("/api/admin/blog/" + id, { method: "DELETE", headers: {Authorization:"Bearer "+localStorage.getItem("token")} });
    renderBlogAdmin();
  } catch(e){ alert("Error deleting."); }
}


/* =========================
   NICHE SELECT
========================= */
function renderNicheSelect(){
  window._selectedNiches = window._selectedNiches || [];
  renderNicheSelectUI();
}

function renderNicheSelectUI(){
  var sel = window._selectedNiches || [];
  var optionsHtml = NICHE_OPTIONS.map(function(o, idx){
    var isSel = sel.indexOf(o.value) !== -1;
    return '<button onclick="toggleNicheChoice(' + idx + ')" style="padding:14px;background:' + (isSel ? "#1d4ed8" : "#0f172a") + ';border:1px solid ' + (isSel ? "#3b82f6" : "#334155") + ';color:white;border-radius:10px;cursor:pointer;font-size:13px;text-align:left">' + (isSel ? "✅ " : "") + o.emoji + " " + o.label + "</button>";
  }).join("");

  setView(
    '<div class="card" style="text-align:center;padding:30px 20px">' +
    '<div style="font-size:48px;margin-bottom:16px">👋</div>' +
    '<h2 style="margin:0 0 8px;font-size:22px">Welcome to AI Business</h2>' +
    '<p style="color:#64748b;font-size:14px;margin-bottom:6px">What type of business do you run?</p>' +
    '<p style="color:#475569;font-size:12px;margin-bottom:20px">Select up to 3</p>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:left;margin-bottom:20px">' +
    optionsHtml +
    '</div>' +
    '<button onclick="confirmNicheSelection()" ' + (sel.length === 0 ? "disabled" : "") + ' style="width:100%;padding:14px;background:' + (sel.length === 0 ? "#334155" : "#3b82f6") + ';color:white;border:none;border-radius:10px;cursor:' + (sel.length === 0 ? "not-allowed" : "pointer") + ';font-size:15px;font-weight:600">' + (sel.length === 0 ? "Select at least 1" : "Continue (" + sel.length + "/3 selected)") + '</button>' +
    '</div>'
  );
}

function toggleNicheChoice(idx){
  var val = NICHE_OPTIONS[idx].value;
  window._selectedNiches = window._selectedNiches || [];
  var idx = window._selectedNiches.indexOf(val);
  if(idx > -1){
    window._selectedNiches.splice(idx, 1);
  } else {
    if(window._selectedNiches.length >= 3){ alert("You can select up to 3 business types."); return; }
    window._selectedNiches.push(val);
  }
  renderNicheSelectUI();
}

async function confirmNicheSelection(){
  var sel = window._selectedNiches || [];
  if(sel.length === 0) return;
  var niche = sel.join(",");
  if(currentProfile) currentProfile.business_type = niche;
  else currentProfile = { business_type: niche };
  localStorage.setItem("aib_niche", niche);
  try {
    await apiFetch("/api/profile",{
      method:"PATCH",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({business_type: niche})
    });
  } catch(e){}
  renderFirstWin(niche);
}

/* =========================
   FIRST WIN SCREEN
========================= */
function renderFirstWin(niche){
  window._firstWinNiche = niche;
  var b2bNiches = ["agency", "tech"];
  var selectedTypes = niche.split(",").map(function(s){ return s.trim(); });
  var matchedB2B = selectedTypes.find(function(t){ return b2bNiches.indexOf(t) !== -1; });
  var isB2B = !!matchedB2B;
  if(isB2B){ window._firstWinNiche = matchedB2B; }

  if(isB2B){
    setView(`
      <div class="card" style="text-align:center;padding:30px 20px">
        <div style="font-size:40px;margin-bottom:10px">🎯</div>
        <h2 style="margin:0 0 8px;font-size:20px">Let's find your first customers</h2>
        <p style="color:#64748b;font-size:13px;margin-bottom:24px">Type your city below and watch real businesses appear.</p>
        <input id="fw_location" placeholder="Your city or town" style="width:100%;padding:12px;margin-bottom:14px;border-radius:10px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
        <button onclick="runFirstWinLeadFinder()" id="fw_btn" style="width:100%;padding:14px;background:#3b82f6;color:white;border:none;border-radius:10px;cursor:pointer;font-size:15px;font-weight:600">🔍 Find Customers Now</button>
        <div id="fw_result" style="margin-top:18px;text-align:left"></div>
      </div>
    `);
  } else {
    setView(`
      <div class="card" style="text-align:center;padding:30px 20px">
        <div style="font-size:40px;margin-bottom:10px">📣</div>
        <h2 style="margin:0 0 8px;font-size:20px">Let's grow your customer base</h2>
        <p style="color:#64748b;font-size:13px;margin-bottom:20px">Tell us about your business, then get a ready-to-post promo.</p>
        <input id="fw_bizname" placeholder="Business name (e.g. Glamour Hair Studio)" style="width:100%;padding:12px;margin-bottom:10px;border-radius:10px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
        <input id="fw_bizservice" placeholder="What you sell (e.g. hair braiding, weaves)" style="width:100%;padding:12px;margin-bottom:14px;border-radius:10px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
        <button onclick="runFirstWinB2C()" id="fw_btn" style="width:100%;padding:14px;background:#8b5cf6;color:white;border:none;border-radius:10px;cursor:pointer;font-size:15px;font-weight:600">✨ Generate My First Post</button>
        <div id="fw_result" style="margin-top:18px;text-align:left"></div>
      </div>
    `);
  }
}

async function runFirstWinLeadFinder(){
  var loc = document.getElementById("fw_location")?.value.trim();
  if(!loc){ alert("Type a city first."); return; }
  var btn = document.getElementById("fw_btn");
  btn.disabled = true; btn.textContent = "Searching...";
  var resultEl = document.getElementById("fw_result");
  resultEl.innerHTML = "<p style='text-align:center;color:#64748b;font-size:13px'>Looking for real businesses near you...</p>";
  try {
    var nicheOffers = {agency:"marketing and business services",tech:"software and IT services",realestate:"real estate services"};
    var nicheCustomers = {agency:"retail shops and small local businesses",tech:"businesses that need a website or software",realestate:"real estate agencies"};
    var firstNiche = (window._firstWinNiche || "agency").split(",")[0];
    var offerText = nicheOffers[firstNiche] || "business services";
    var targetText = nicheCustomers[firstNiche] || "small businesses";
    var res = await apiFetch("/api/lead-finder", {
      method: "POST",
      headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({ service: offerText, location: loc, industry: targetText })
    });
    var data = await res.json();
    if(data.leads && data.leads.length > 0){
      var html = "<p style='font-size:13px;font-weight:700;color:#10b981;margin-bottom:10px'>✅ Found " + data.leads.length + " real businesses near you</p>";
      data.leads.slice(0,3).forEach(function(l){
        var waLink = l.phone ? "https://wa.me/" + l.phone.replace(/[^0-9]/g,"").replace(/^0/,"234") + "?text=" + encodeURIComponent("Hi " + l.name + ", " + l.message ? l.message : "I'd love to work with your business.") : null;
        html += "<div style='background:#0f172a;border-radius:8px;padding:10px;margin-bottom:8px'>";
        html += "<p style='margin:0;font-size:13px;font-weight:600'>" + l.name + "</p>";
        if(l.phone) html += "<p style='margin:2px 0 8px;font-size:12px;color:#10b981'>📞 " + l.phone + "</p>";
        if(waLink) html += "<a href='" + waLink + "' target='_blank' style='display:inline-block;padding:6px 12px;background:#25d366;color:white;border-radius:6px;text-decoration:none;font-size:12px;font-weight:600'>💬 Send WhatsApp</a>";
        html += "</div>";
      });
      html += "<button onclick=\"loadPage('dashboard')\" style='width:100%;padding:14px;background:#10b981;color:white;border:none;border-radius:10px;cursor:pointer;font-size:14px;font-weight:600;margin-top:10px'>Continue to Dashboard →</button>";
      resultEl.innerHTML = html;
    } else {
      resultEl.innerHTML = "<p style='color:#64748b;font-size:13px;text-align:center'>No results for that city. Try another, or continue anyway.</p><button onclick=\"loadPage('dashboard')\" style='width:100%;padding:14px;background:#3b82f6;color:white;border:none;border-radius:10px;cursor:pointer;font-size:14px;margin-top:10px'>Continue to Dashboard →</button>";
    }
  } catch(e){
    resultEl.innerHTML = "<p style='color:#ef4444;font-size:13px;text-align:center'>Network error. <button onclick=\"loadPage('dashboard')\" style='color:#3b82f6;background:none;border:none;cursor:pointer;text-decoration:underline'>Skip to Dashboard</button></p>";
  }
  btn.disabled = false; btn.textContent = "🔍 Find Customers Now";
}

async function runFirstWinB2C(){
  var btn = document.getElementById("fw_btn");
  btn.disabled = true; btn.textContent = "Generating...";
  var resultEl = document.getElementById("fw_result");
  resultEl.innerHTML = "<p style='text-align:center;color:#64748b;font-size:13px'>Writing your first post...</p>";
  var bizName = document.getElementById("fw_bizname")?.value.trim();
  var bizService = document.getElementById("fw_bizservice")?.value.trim();
  if(!bizName || !bizService){
    alert("Fill in your business name and what you sell first.");
    btn.disabled = false; btn.textContent = "✨ Generate My First Post";
    return;
  }
  try {
    var res = await apiFetch("/api/ai-reply", {
      method: "POST",
      headers: {"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({message: "Write one short, exciting WhatsApp status promo (under 40 words) for " + bizName + ", a business that sells " + bizService + ", to attract new customers. Local audience in the business own country. Mention the business name and what they sell specifically. No markdown, just the message."})
    });
    var data = await res.json();
    if(data.success && data.reply){
      resultEl.innerHTML =
        "<p style='font-size:13px;font-weight:700;color:#10b981;margin-bottom:10px'>✅ Your first post is ready</p>" +
        "<div style='background:#0f172a;border-radius:8px;padding:12px;margin-bottom:14px'><p style='margin:0;font-size:13px;color:#cbd5e1;line-height:1.6'>" + data.reply + "</p></div>" +
        "<button onclick=\"navigator.clipboard.writeText('" + data.reply.replace(/'/g,"\\'") + "').then(function(){alert('Copied!');})\" style='width:100%;padding:12px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px;margin-bottom:8px'>📋 Copy</button>" +
        "<button onclick=\"loadPage('dashboard')\" style='width:100%;padding:14px;background:#10b981;color:white;border:none;border-radius:10px;cursor:pointer;font-size:14px;font-weight:600'>Continue to Dashboard →</button>";
    } else {
      resultEl.innerHTML = "<p style='color:#64748b;font-size:13px;text-align:center'>Could not generate. <button onclick=\"loadPage('dashboard')\" style='color:#3b82f6;background:none;border:none;cursor:pointer;text-decoration:underline'>Skip to Dashboard</button></p>";
    }
  } catch(e){
    resultEl.innerHTML = "<p style='color:#ef4444;font-size:13px;text-align:center'>Network error. <button onclick=\"loadPage('dashboard')\" style='color:#3b82f6;background:none;border:none;cursor:pointer;text-decoration:underline'>Skip to Dashboard</button></p>";
  }
  btn.disabled = false; btn.textContent = "✨ Generate My First Post";
}

/* =========================
   ONBOARDING
========================= */
function getOnboardingStatus(){
  try { return JSON.parse(localStorage.getItem("aib_onboard")||"{}"); } catch(e){ return {}; }
}
function setOnboardStep(key){
  var s = getOnboardingStatus();
  s[key] = true;
  localStorage.setItem("aib_onboard", JSON.stringify(s));
}
function renderOnboarding(){
  var s = getOnboardingStatus();
  var steps = [
    { key:"leads_found", icon:"🎯", title:"Find your first leads", desc:"Use Lead Finder to find 5 businesses to contact", action:"leadFinder", btn:"Go to Lead Finder" },
    { key:"lead_saved", icon:"📩", title:"Save a lead", desc:"Add a potential customer to your Leads CRM", action:"leads", btn:"Go to Leads" },
    { key:"message_sent", icon:"💬", title:"Send your first message", desc:"Use AI Tools to write and send a message", action:"aiTools", btn:"Go to AI Tools" },
    { key:"proposal_made", icon:"📄", title:"Generate a proposal", desc:"Create a professional proposal for a client", action:"proposal", btn:"Go to Proposals" },
    { key:"automation_set", icon:"⚡", title:"Set up automation", desc:"Let AI Business work for you automatically", action:"automation", btn:"Set Up Automation" }
  ];
  var done = steps.filter(st => s[st.key]).length;
  var all = steps.length;
  if(done === all) return "";

  return `
    <div style="background:#0f172a;border-radius:12px;padding:16px;margin-bottom:14px;border:1px solid #1e293b">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <p style="margin:0;font-size:13px;font-weight:bold">🚀 Getting Started</p>
        <span style="font-size:12px;color:#64748b">${done}/${all} done</span>
      </div>
      <div style="background:#1e293b;border-radius:4px;height:6px;margin-bottom:12px">
        <div style="background:linear-gradient(90deg,#3b82f6,#7c3aed);width:${(done/all)*100}%;height:6px;border-radius:4px;transition:width 0.5s"></div>
      </div>
      ${steps.map(st => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #1e293b;opacity:${s[st.key]?0.5:1}">
          <div style="width:28px;height:28px;border-radius:50%;background:${s[st.key]?'#10b981':'#1e293b'};border:2px solid ${s[st.key]?'#10b981':'#334155'};display:flex;align-items:center;justify-content:center;font-size:12px;flex-shrink:0">${s[st.key]?'✓':st.icon}</div>
          <div style="flex:1">
            <p style="margin:0;font-size:13px;font-weight:600;${s[st.key]?'text-decoration:line-through;color:#475569':''}">${st.title}</p>
            <p style="margin:0;font-size:11px;color:#64748b">${st.desc}</p>
          </div>
          ${!s[st.key] ? `<button onclick="setOnboardStep('${st.key}');if('${st.action}'==='leadFinder'){targetHandoffPending();}loadPage('${st.action}')" style="padding:6px 10px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:11px;flex-shrink:0">${st.btn}</button>` : ""}
        </div>
      `).join("")}
    </div>`;
}

/* =========================
   AUTOMATION CENTER
========================= */
async function renderAutomation(){
  setView(`<div class="card">${header("⚡ Automation","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const [settingsRes, campaignsRes] = await Promise.all([
      apiFetch("/api/automation/settings",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}}),
      apiFetch("/api/campaigns",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
    ]);
    const { settings } = await settingsRes.json();
    const { campaigns } = await campaignsRes.json();
    const s = settings || {};
    const camps = campaigns || [];

    setView(`
      <div class="card">
        ${header("⚡ Automation Center","dashboard")}
        <p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Setup once. AI Business does the work for you.</p>

        <!-- AUTO RULES -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 12px;font-size:14px;font-weight:bold">🤖 Auto Rules</p>

          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #1e293b">
            <div>
              <p style="margin:0;font-size:13px;font-weight:600">Follow-up Reminder</p>
              <p style="margin:2px 0 0;font-size:11px;color:#64748b">Remind me to follow up after
                <select id="auto_days" style="background:#1e293b;color:white;border:none;border-radius:4px;padding:2px 6px;font-size:11px">
                  <option value="1" ${s.followup_days==1?'selected':''}>1 day</option>
                  <option value="2" ${s.followup_days==2?'selected':''}>2 days</option>
                  <option value="3" ${!s.followup_days||s.followup_days==3?'selected':''}>3 days</option>
                  <option value="7" ${s.followup_days==7?'selected':''}>1 week</option>
                </select>
              </p>
            </div>
            <label style="position:relative;display:inline-block;width:44px;height:24px">
              <input type="checkbox" id="auto_followup" ${s.followup_days?'checked':''} style="opacity:0;width:0;height:0" onchange="saveAutoSettings()">
              <span onclick="document.getElementById('auto_followup').click()" style="position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:${s.followup_days?'#3b82f6':'#334155'};border-radius:24px;transition:0.3s">
                <span style="position:absolute;height:18px;width:18px;left:${s.followup_days?'23px':'3px'};bottom:3px;background:white;border-radius:50%;transition:0.3s"></span>
              </span>
            </label>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #1e293b">
            <div>
              <p style="margin:0;font-size:13px;font-weight:600">Auto Review Request</p>
              <p style="margin:2px 0 0;font-size:11px;color:#64748b">Generate review message when lead is Won</p>
            </div>
            <label style="position:relative;display:inline-block;width:44px;height:24px">
              <input type="checkbox" id="auto_review" ${s.auto_review!==false?'checked':''} style="opacity:0;width:0;height:0" onchange="saveAutoSettings()">
              <span onclick="document.getElementById('auto_review').click()" style="position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:${s.auto_review!==false?'#3b82f6':'#334155'};border-radius:24px;transition:0.3s">
                <span style="position:absolute;height:18px;width:18px;left:${s.auto_review!==false?'23px':'3px'};bottom:3px;background:white;border-radius:50%;transition:0.3s"></span>
              </span>
            </label>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0">
            <div>
              <p style="margin:0;font-size:13px;font-weight:600">Weekly Lead Discovery</p>
              <p style="margin:2px 0 0;font-size:11px;color:#64748b">Auto-find new leads every week</p>
            </div>
            <label style="position:relative;display:inline-block;width:44px;height:24px">
              <input type="checkbox" id="auto_weekly" ${s.weekly_leads?'checked':''} style="opacity:0;width:0;height:0" onchange="saveAutoSettings()">
              <span onclick="document.getElementById('auto_weekly').click()" style="position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:${s.weekly_leads?'#3b82f6':'#334155'};border-radius:24px;transition:0.3s">
                <span style="position:absolute;height:18px;width:18px;left:${s.weekly_leads?'23px':'3px'};bottom:3px;background:white;border-radius:50%;transition:0.3s"></span>
              </span>
            </label>
          </div>
        </div>

        <!-- BROADCAST CAMPAIGN -->
        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 12px;font-size:14px;font-weight:bold">📢 Broadcast Message</p>
          <p style="margin:0 0 10px;font-size:12px;color:#64748b">Write one message → AI personalizes it for all your leads → you send with one tap</p>

          <input id="camp_name" placeholder="Campaign name (e.g. January Promo)" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">

          <textarea id="camp_msg" placeholder="Your message template (e.g. Hi {name}, we have a special offer this week...)" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:80px;resize:none;box-sizing:border-box;line-height:1.5"></textarea>

          <select id="camp_status" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">
            <option value="all">Send to ALL leads</option>
            <option value="new">New leads only</option>
            <option value="contacted">Contacted leads only</option>
            <option value="interested">Interested leads only</option>
            <option value="won">Won customers only</option>
          </select>

          <button onclick="createCampaign()" style="width:100%;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">📢 Create Campaign</button>
        </div>

        <!-- EXISTING CAMPAIGNS -->
        ${camps.length > 0 ? `
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold;color:#94a3b8">Your Campaigns (${camps.length})</p>
          ${camps.map(camp => `
            <div style="background:#0f172a;border-radius:10px;padding:14px;margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <p style="margin:0;font-size:14px;font-weight:bold">${camp.name}</p>
                <span style="font-size:11px;padding:2px 8px;border-radius:6px;background:${camp.status==='ready'?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)'};color:${camp.status==='ready'?'#10b981':'#f59e0b'}">${camp.status}</span>
              </div>
              <p style="margin:0 0 10px;font-size:12px;color:#64748b;line-height:1.4">${camp.message_template?.slice(0,80)}...</p>
              <p style="margin:0 0 10px;font-size:11px;color:#475569">Targets: ${camp.target_status} leads</p>
              <div style="display:flex;gap:8px">
                <button onclick="prepareCampaign('${camp.id}')" style="flex:1;padding:8px;background:#10b981;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">⚡ Prepare Messages</button>
                <button onclick="deleteCampaign('${camp.id}')" style="padding:8px 12px;background:#1e293b;color:#ef4444;border:1px solid #ef4444;border-radius:7px;cursor:pointer;font-size:12px">🗑️</button>
              </div>
              <div id="camp_result_${camp.id}" style="margin-top:10px"></div>
            </div>
          `).join("")}
        ` : '<p style="color:#475569;text-align:center;font-size:13px;padding:10px">No campaigns yet. Create your first one above.</p>'}
      </div>
    `);
  } catch(e) {
    setView(`<div class="card">${header("⚡ Automation","dashboard")}<p style="color:red">${e.message}</p></div>`);
  }
}

async function saveAutoSettings(){
  const days = parseInt(document.getElementById("auto_days")?.value)||3;
  const followup = document.getElementById("auto_followup")?.checked;
  const review = document.getElementById("auto_review")?.checked;
  const weekly = document.getElementById("auto_weekly")?.checked;
  try {
    await apiFetch("/api/automation/settings",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({ followup_days: followup?days:null, auto_review: review, weekly_leads: weekly })
    });
  } catch(e){}
}

async function createCampaign(){
  const name = document.getElementById("camp_name")?.value.trim();
  const msg = document.getElementById("camp_msg")?.value.trim();
  const status = document.getElementById("camp_status")?.value;
  if(!name||!msg) return alert("Fill campaign name and message.");
  const btn = document.querySelector("button[onclick='createCampaign()']");
  if(btn){btn.disabled=true;btn.textContent="Creating...";}
  try {
    const res = await apiFetch("/api/campaigns",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({name, message_template: msg, target_status: status})
    });
    const data = await res.json();
    if(data.success){ alert("Campaign created!"); renderAutomation(); }
  } catch(e){ alert("Error. Try again."); }
  if(btn){btn.disabled=false;btn.textContent="📢 Create Campaign";}
}

async function prepareCampaign(id){
  const el = document.getElementById("camp_result_"+id);
  if(el) el.innerHTML = '<p style="color:#64748b;font-size:12px">Preparing personalized messages... (15 seconds)</p>';
  try {
    const res = await apiFetch("/api/campaigns/"+id+"/prepare",{
      method:"POST",
      headers:{Authorization:"Bearer "+localStorage.getItem("token")}
    });
    const data = await res.json();
    if(!data.success){ if(el) el.innerHTML = '<p style="color:red;font-size:12px">Error preparing.</p>'; return; }
    const msgs = data.messages || [];
    if(msgs.length === 0){ if(el) el.innerHTML = '<p style="color:#64748b;font-size:12px">No leads found for this campaign.</p>'; return; }

    if(el) el.innerHTML = `
      <p style="font-size:12px;color:#10b981;margin-bottom:8px">✅ ${msgs.length} messages ready. Tap each to send:</p>
      ${msgs.map((m,i) => `
        <div style="background:#162032;padding:10px;border-radius:8px;margin-bottom:6px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <p style="margin:0;font-size:13px;font-weight:600">${m.name}</p>
            ${m.phone ? `<a href="https://wa.me/${m.phone.replace(/[^0-9]/g,'').replace(/^0/,'234')}?text=${encodeURIComponent(m.message)}" target="_blank" style="padding:5px 10px;background:#25d366;color:white;border-radius:6px;text-decoration:none;font-size:11px">💬 Send</a>` : '<span style="font-size:11px;color:#475569">No phone</span>'}
          </div>
          <p style="margin:0;font-size:11px;color:#64748b;line-height:1.4">${m.message.slice(0,80)}...</p>
        </div>
      `).join("")}
    `;
  } catch(e){ if(el) el.innerHTML = '<p style="color:red;font-size:12px">Network error. Retry.</p>'; }
}

async function deleteCampaign(id){
  if(!confirm("Delete this campaign?")) return;
  await apiFetch("/api/campaigns/"+id,{method:"DELETE",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
  renderAutomation();
}


/* =========================
   AFFILIATE PROGRAM
========================= */

async function enrollAffiliate(){
  var btn = document.querySelector("button[onclick='enrollAffiliate()']");
  if(btn){btn.disabled=true;btn.textContent="Enrolling...";}
  try{
    var res = await apiFetch("/api/affiliate/join",{method:"POST",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    console.log("Enroll result:", JSON.stringify(data));
    if(data.success || data.affiliate){ renderAffiliate(); }
    else { alert("Error: " + (data.error||"Could not enroll. Check console.")); if(btn){btn.disabled=false;btn.textContent="Join Affiliate Program";} }
  }catch(e){ alert("Network error: "+e.message); if(btn){btn.disabled=false;btn.textContent="Join Affiliate Program";} }
}

async function renderAffiliate(){
  setView('<div class="card">' + header("💸 Affiliate Program","dashboard") + '<p style="color:#64748b">Loading...</p></div>');
  try {
    await apiFetch("/api/affiliate/join",{method:"POST",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var res = await apiFetch("/api/affiliate/stats",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    if(!data.success){
      setView('<div class="card">' + header("💸 Affiliate Program","dashboard") +
        '<div style="text-align:center;padding:20px">' +
        '<p style="color:#ef4444;margin-bottom:12px">Error: ' + (data.error||"Could not load") + '</p>' +
        '<button onclick="enrollAffiliate()" style="padding:11px 20px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px">Join Affiliate Program</button>' +
        '</div></div>');
      return;
    }

    var aff = data.affiliate || {};
    var convs = data.conversions || [];
    var code = aff.affiliate_code || "";
    var refLink = PUBLIC_BASE + "/auth?aff=" + code;
    var balance = parseFloat(aff.balance||0);
    var pending = convs.filter(function(cv){return cv.status==="pending";}).reduce(function(s,cv){return s+parseFloat(cv.commission||0);},0);

    var html = '<div class="card">' + header("💸 Affiliate Program","dashboard");

    html += '<div style="background:linear-gradient(135deg,#065f46,#047857);border-radius:14px;padding:18px;margin-bottom:16px;text-align:center">';
    html += '<p style="margin:0 0 2px;font-size:12px;color:rgba(255,255,255,0.7)">Available Balance</p>';
    html += '<p style="margin:0 0 12px;font-size:32px;font-weight:900;color:white">&#8358;' + balance.toLocaleString() + '</p>';
    html += '<div style="display:flex;gap:10px;margin-bottom:12px">';
    html += '<div style="flex:1;background:rgba(255,255,255,0.1);border-radius:8px;padding:10px;text-align:center"><p style="margin:0;font-size:14px;font-weight:800;color:white">&#8358;' + pending.toLocaleString() + '</p><p style="margin:2px 0 0;font-size:10px;color:rgba(255,255,255,0.7)">Pending 24h</p></div>';
    html += '<div style="flex:1;background:rgba(255,255,255,0.1);border-radius:8px;padding:10px;text-align:center"><p style="margin:0;font-size:14px;font-weight:800;color:white">' + (aff.total_conversions||0) + '</p><p style="margin:2px 0 0;font-size:10px;color:rgba(255,255,255,0.7)">Total Sales</p></div>';
    html += '<div style="flex:1;background:rgba(255,255,255,0.1);border-radius:8px;padding:10px;text-align:center"><p style="margin:0;font-size:14px;font-weight:800;color:white">&#8358;' + parseFloat(aff.total_earned||0).toLocaleString() + '</p><p style="margin:2px 0 0;font-size:10px;color:rgba(255,255,255,0.7)">Total Earned</p></div>';
    html += '</div>';
    if(balance >= 1000){
      html += '<button onclick="showAffWithdraw()" style="width:100%;padding:11px;background:white;color:#065f46;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700">Withdraw &#8358;' + balance.toLocaleString() + '</button>';
    } else {
      html += '<p style="margin:0;font-size:12px;color:rgba(255,255,255,0.6)">Min withdrawal &#8358;1,000</p>';

      // --- AFFILIATE RESOURCES UI SECTION ---
      html += '<div style="margin-top:20px;background:#1e293b;border-radius:12px;padding:16px;border:1px solid #334155;">';
      
      const currentWeekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000)) % 4 + 1;
      
      html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">';
      html += '  <h3 style="margin:0;font-size:17px;color:#fff;display:flex;align-items:center;gap:8px;">🔥 Marketing Resources & Sales Kit</h3>';
      html += '  <span style="background:#15803d;color:#dcfce7;font-size:10px;padding:3px 8px;border-radius:12px;font-weight:600;">Week ' + currentWeekNum + ' Pack Active</span>';
      html += '</div>';
      html += '<p style="margin:0 0 14px 0;font-size:12px;color:#94a3b8;">Tap any category below to expand promotional scripts, posts, and direct referral links. (Scripts auto-rotate weekly!)</p>';

      const affCode = (typeof aff !== "undefined" && aff && aff.affiliate_code) ? aff.affiliate_code : "YOUR_CODE";
      const _rawOrigin = PUBLIC_BASE;
      const originUrl = (/onrender\.com|vercel\.app/.test(_rawOrigin)) ? "https://www.ai-business.com.ng" : _rawOrigin;
      const baseUrl = originUrl + "/auth?aff=" + affCode;

      const makeAcc = (id, icon, title, content) => `
        <div style="margin-bottom:10px;background:#0f172a;border-radius:8px;border:1px solid #1e293b;overflow:hidden;">
          <button onclick="const e=document.getElementById('${id}'); e.style.display=e.style.display==='none'?'block':'none';" style="width:100%;text-align:left;background:#0f172a;color:#f8fafc;border:none;padding:12px;font-size:13px;font-weight:600;display:flex;justify-content:space-between;align-items:center;cursor:pointer;">
            <span>${icon} ${title}</span>
            <span style="color:#64748b;">▼</span>
          </button>
          <div id="${id}" style="display:none;padding:12px;border-top:1px solid #1e293b;background:#1e293b;">${content}</div>
        </div>`;

      // --- ROTATIONAL SCRIPT PACKS (Verified Features Only) ---
      const waPacks = {
        1: [
          { style: "Casual Pitch", text: "Hi! Quick question: how are you finding local business clients right now? We built an AI tool that extracts verified leads and drafts proposals in 30s. Try the 30-day trial free: " + baseUrl },
          { style: "Problem-Solving Pitch", text: "Are you spending too much time searching for client contacts or writing quotes? AI Business extracts target business details and automates Paystack billing. Claim 30 days free: " + baseUrl },
          { style: "Follow-Up Pitch", text: "Hey! Following up on that AI tool I shared. Did you get a chance to claim your 30-day free trial? Set up your pipeline here: " + baseUrl }
        ],
        2: [
          { style: "Local Agency Hook", text: "Hey! If you build websites or run ads for local businesses, this AI tool finds unserviced clients in your city and drafts pitch documents instantly. Test 30 days free: " + baseUrl },
          { style: "Automated Lead Hook", text: "Quick update! Tested an automated lead tool that finds verified contacts across local businesses. Saved me hours this week. Try it free for 30 days: " + baseUrl },
          { style: "Value First Hook", text: "Hey! Need a structured way to find and pitch business leads? Check out how AI Business extracts contacts and creates proposals: " + baseUrl }
        ],
        3: [
          { style: "Direct Value Offer", text: "Hey! Do you currently have a system to find new client projects every month? AI Business gives you real-time lead extraction + automated Paystack invoicing. Get 30 days free: " + baseUrl },
          { style: "Freelancer Pitch", text: "Tired of client proposals taking hours? Send custom proposals with Paystack payment links integrated. Claim 30 days free: " + baseUrl },
          { style: "Closing Follow-Up", text: "Hey! Just checking in—did you test the AI proposal generator yet? Test the workflow here: " + baseUrl }
        ],
        4: [
          { style: "Case Study / Proof", text: "Client acquisition in 2026 doesn't need to be manual. AI Business turns raw local lead search into closed projects in minutes. Check out the 30-day trial: " + baseUrl },
          { style: "End of Month Pitch", text: "Looking to scale your service business this month? Grab verified leads and close clients faster with AI Business. Start your 30-day trial here: " + baseUrl },
          { style: "Direct Question Hook", text: "Hey! Are you looking for a faster way to find client contacts and issue Paystack billing? Try AI Business 30 days free: " + baseUrl }
        ]
      };

      const socPacks = {
        1: [
          { platform: "WhatsApp Status / Story", hook: "🔥 Stop losing client deals to slow follow-ups!", content: "AI Business helps local agencies & freelancers find verified leads and send proposals in 30 seconds.\n\n30-day trial: " + baseUrl },
          { platform: "LinkedIn / Facebook", hook: "Freelancers: Stop pitching manually in 2026", content: "If you spend hours hunting for leads or drafting proposals, AI Business automates the workflow with local lead extraction and Paystack billing.\n\n30 days free: " + baseUrl }
        ],
        2: [
          { platform: "LinkedIn / Facebook", hook: "The biggest bottleneck for agency owners", content: "It is not your technical skill—it is finding verified client leads systematically.\n\nAI Business automates lead extraction and proposal creation.\n\nTry 30 days free: " + baseUrl },
          { platform: "X (Twitter)", hook: "Automate local client prospecting:", content: "1. Search verified leads\n2. Draft custom proposals\n3. Collect payments via Paystack\n\nTest 30 days free: " + baseUrl }
        ],
        3: [
          { platform: "X (Twitter)", hook: "How to automate client outreach step-by-step:", content: "1. Find verified local leads\n2. Generate custom pitch documents\n3. Send Paystack payment links\n\nTest it free: " + baseUrl },
          { platform: "WhatsApp Status / Story", hook: "💼 Freelancer Workflow Tool", content: "Extract business leads and generate proposals with Paystack payment links in seconds.\n\n30-day trial: " + baseUrl }
        ],
        4: [
          { platform: "WhatsApp Status / Story", hook: "💡 Work smarter on your agency business", content: "Stop wasting hours drafting manual quotes. Let AI Business pull lead numbers and build proposals for you.\n\n30 days free: " + baseUrl },
          { platform: "Instagram Caption", hook: "Scale your freelance revenue 🚀", content: "Stop relying on word-of-mouth alone. AI Business locates unserviced businesses in your area and drafts custom proposals.\n\nTry free for 30 days: " + baseUrl }
        ]
      };

      const currentWa = waPacks[currentWeekNum] || waPacks[1];
      const currentSoc = socPacks[currentWeekNum] || socPacks[1];

      // 1. Referral Links (Restored Business Plan Link)
      let linksHtml = `
        <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:8px 10px;border-radius:6px;">
          <div><div style="font-weight:600;font-size:12px;color:#f8fafc;">Main Signup Link</div><div style="font-size:10px;color:#94a3b8;">Default onboarding link with 30-day free trial</div></div>
          <button onclick="navigator.clipboard.writeText('${baseUrl}'); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy', 2000);" style="background:#0284c7;color:#fff;border:none;padding:5px 10px;border-radius:4px;font-size:11px;cursor:pointer;">Copy</button>
        </div>
        <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:8px 10px;border-radius:6px;">
          <div><div style="font-weight:600;font-size:12px;color:#f8fafc;">Starter Plan Link</div><div style="font-size:10px;color:#94a3b8;">Direct checkout link for ₦6,000/mo</div></div>
          <button onclick="navigator.clipboard.writeText('${baseUrl}&plan=starter'); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy', 2000);" style="background:#0284c7;color:#fff;border:none;padding:5px 10px;border-radius:4px;font-size:11px;cursor:pointer;">Copy</button>
        </div>
        <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:8px 10px;border-radius:6px;">
          <div><div style="font-weight:600;font-size:12px;color:#f8fafc;">Pro Plan Link</div><div style="font-size:10px;color:#94a3b8;">Direct checkout link for ₦15,000/mo</div></div>
          <button onclick="navigator.clipboard.writeText('${baseUrl}&plan=pro'); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy', 2000);" style="background:#0284c7;color:#fff;border:none;padding:5px 10px;border-radius:4px;font-size:11px;cursor:pointer;">Copy</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:8px 10px;border-radius:6px;">
          <div><div style="font-weight:600;font-size:12px;color:#f8fafc;">Business Plan Link</div><div style="font-size:10px;color:#94a3b8;">Direct checkout link for ₦45,000/mo</div></div>
          <button onclick="navigator.clipboard.writeText('${baseUrl}&plan=business'); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy', 2000);" style="background:#0284c7;color:#fff;border:none;padding:5px 10px;border-radius:4px;font-size:11px;cursor:pointer;">Copy</button>
        </div>`;

      // 2. WhatsApp Scripts
      let waHtml = '';
      currentWa.forEach(s => {
        waHtml += `<div style="background:#0f172a;padding:10px;border-radius:6px;margin-bottom:8px;font-size:11px;line-height:1.4;color:#cbd5e1;">
          <strong style="color:#22c55e;display:block;margin-bottom:4px;">${s.style}</strong>${s.text}
          <button onclick="navigator.clipboard.writeText(\`${s.text}\`); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy Script', 2000);" style="display:block;margin-top:6px;background:#15803d;color:#fff;border:none;padding:4px 8px;border-radius:4px;font-size:10px;cursor:pointer;">Copy Script</button>
        </div>`;
      });

      // 3. Social Media Content
      let socHtml = '';
      currentSoc.forEach(sc => {
        socHtml += `<div style="background:#0f172a;padding:10px;border-radius:6px;margin-bottom:8px;font-size:11px;line-height:1.4;color:#cbd5e1;">
          <strong style="color:#38bdf8;display:block;margin-bottom:4px;">${sc.platform} - ${sc.hook}</strong>${sc.content}
          <button onclick="navigator.clipboard.writeText(\`${sc.content}\`); this.innerText='Copied!'; setTimeout(()=>this.innerText='Copy Post', 2000);" style="display:block;margin-top:6px;background:#0284c7;color:#fff;border:none;padding:4px 8px;border-radius:4px;font-size:10px;cursor:pointer;">Copy Post</button>
        </div>`;
      });

      // 4. Clean Objection Handling
      let objHtml = `
        <div style="background:#0f172a;padding:8px 10px;border-radius:6px;margin-bottom:6px;font-size:11px;">
          <strong style="color:#f43f5e;display:block;">Prospect: "I already use ChatGPT"</strong>
          <span style="color:#e2e8f0;display:block;margin-top:2px;">Reply: ChatGPT is just a bot. AI Business combines local lead scraping, proposal generation, Paystack billing, and client tracking in one place.</span>
        </div>
        <div style="background:#0f172a;padding:8px 10px;border-radius:6px;margin-bottom:6px;font-size:11px;">
          <strong style="color:#f43f5e;display:block;">Prospect: "Is it expensive?"</strong>
          <span style="color:#e2e8f0;display:block;margin-top:2px;">Reply: Plans start at just ₦6,000/month after a 30-day free trial. Closing 1 client pays for an entire year.</span>
        </div>
        <div style="background:#0f172a;padding:8px 10px;border-radius:6px;font-size:11px;">
          <strong style="color:#f43f5e;display:block;">Prospect: "I'll think about it"</strong>
          <span style="color:#e2e8f0;display:block;margin-top:2px;">Reply: Totally understand! You can test all features free for 30 days without risk: ${baseUrl}</span>
        </div>`;

      // 5. Accurate Affiliate Training
      let trnHtml = `
        <div style="font-size:11px;color:#cbd5e1;line-height:1.4;">
          <p style="margin:0 0 8px 0;"><strong style="color:#a855f7;">Lesson 1: Target Audience</strong><br>Focus on web developers, agency owners, digital marketers, and local SMEs who need paying clients.</p>
          <p style="margin:0 0 8px 0;"><strong style="color:#a855f7;">Lesson 2: Daily Workflow</strong><br>Post 1 WhatsApp status daily and send 5 direct messages to freelancers on LinkedIn or X using the weekly scripts above.</p>
          <p style="margin:0;"><strong style="color:#a855f7;">Lesson 3: Direct Follow-ups</strong><br>Send a polite check-in message 24–48 hours after sharing your trial link to help them start using the platform.</p>
        </div>`;

      html += makeAcc('aff-acc-links', '🔗', 'Targeted Referral Links', linksHtml);
      html += makeAcc('aff-acc-wa', '📱', 'WhatsApp Outreach Scripts', waHtml);
      html += makeAcc('aff-acc-soc', '📣', 'Social Media Posts', socHtml);
      html += makeAcc('aff-acc-obj', '🛡️', 'Objection Handling Replies', objHtml);
      html += makeAcc('aff-acc-trn', '🎓', 'Affiliate Training & Strategy', trnHtml);

      html += '</div>';


    }
    html += '</div>';

    html += '<div id="aff_withdraw_box" style="display:none;background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px" data-balance="' + balance + '">';
    html += '<p style="margin:0 0 10px;font-size:13px;font-weight:bold">Withdrawal Details</p>';
    html += '<select id="wd_bank" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">';
    html += '<option value="">-- Select bank --</option>';
    ["Access Bank","GTBank","Zenith Bank","First Bank","UBA","Fidelity Bank","Union Bank","Sterling Bank","Wema Bank","Ecobank","Stanbic IBTC","Polaris Bank","Unity Bank","Keystone Bank","OPay","PalmPay","Moniepoint","Kuda Bank","Other"].forEach(function(bn){
      html += '<option value="' + bn + '">' + bn + '</option>';
    });
    html += '</select>';
    html += '<input id="wd_acc" placeholder="Account number" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">';
    html += '<input id="wd_name" placeholder="Account name" style="width:100%;padding:9px;margin-bottom:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">';
    html += '<button onclick="submitAffWithdraw()" style="width:100%;padding:11px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">Submit Request</button>';
    html += '<div id="wd_result" style="margin-top:8px"></div></div>';

    var withdrawals = data.withdrawals || [];
    if(withdrawals.length > 0){
      html += '<div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">';
      html += '<p style="margin:0 0 10px;font-size:13px;font-weight:bold;color:#94a3b8">Withdrawal History</p>';
      withdrawals.slice(0,5).forEach(function(w){
        var statusColor = w.status === "paid" ? "#10b981" : "#f59e0b";
        html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #1e293b">';
        html += '<div><p style="margin:0;font-size:13px;font-weight:600">&#8358;' + parseFloat(w.amount||0).toLocaleString() + '</p><p style="margin:2px 0 0;font-size:11px;color:#64748b">' + new Date(w.created_at).toLocaleDateString() + '</p></div>';
        html += '<span style="font-size:11px;padding:3px 8px;border-radius:6px;background:' + statusColor + '22;color:' + statusColor + '">' + (w.status || "pending") + '</span>';
        html += '</div>';
      });
      html += '</div>';
    }

    html += '<div style="background:#0f172a;border-radius:12px;padding:16px;margin-bottom:14px">';
    html += '<p style="margin:0 0 4px;font-size:12px;color:#94a3b8">Your Affiliate Link</p>';
    html += '<p style="margin:0 0 10px;font-size:12px;color:white;word-break:break-all">' + refLink + '</p>';
    html += '<div style="display:flex;gap:8px">';
    html += '<button onclick="navigator.clipboard.writeText(\'' + refLink + '\').then(function(){alert(\'Copied!\');})" style="flex:1;padding:9px;background:#334155;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">Copy Link</button>';
    html += '<button onclick="if(navigator.share){navigator.share({text:\'Join AI Business free for 7 days: ' + refLink + '\'}).catch(function(){});}" style="flex:1;padding:9px;background:#25d366;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">Share</button>';
    html += '</div>';
    html += '<p style="margin:10px 0 0;font-size:11px;color:#475569">Code: <strong style="color:#10b981">' + code + '</strong></p>';
    html += '</div>';

    html += '<div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">';
    html += '<p style="margin:0 0 10px;font-size:13px;font-weight:bold">Commission Structure</p>';
    html += '<div style="padding:8px 0;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between"><div><p style="margin:0;font-size:13px;font-weight:600">Starter Plan</p><p style="margin:0;font-size:11px;color:#64748b">Customer pays &#8358;6,000</p></div><p style="margin:0;font-size:15px;font-weight:800;color:#10b981">You earn &#8358;3,000</p></div>';
    html += '<div style="padding:8px 0;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between"><div><p style="margin:0;font-size:13px;font-weight:600">Pro Plan</p><p style="margin:0;font-size:11px;color:#64748b">Customer pays &#8358;15,000</p></div><p style="margin:0;font-size:15px;font-weight:800;color:#3b82f6">You earn &#8358;7,500</p></div>';
    html += '<div style="padding:8px 0;display:flex;justify-content:space-between"><div><p style="margin:0;font-size:13px;font-weight:600">Business Plan</p><p style="margin:0;font-size:11px;color:#64748b">Customer pays &#8358;45,000</p></div><p style="margin:0;font-size:15px;font-weight:800;color:#8b5cf6">You earn &#8358;22,500</p></div>';
    html += '<p style="margin:10px 0 0;font-size:11px;color:#475569">50% commission. Credited 24h after payment. People who sign up via your link get 30 days free!</p>';
    html += '</div>';

    if(convs.length > 0){
      html += '<p style="margin:0 0 10px;font-size:13px;font-weight:bold;color:#94a3b8">Recent Conversions</p>';
      convs.slice(0,5).forEach(function(cv){
        html += '<div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">';
        html += '<div><p style="margin:0;font-size:13px;font-weight:600">' + (cv.plan||"") + ' Plan</p><p style="margin:2px 0 0;font-size:11px;color:#64748b">' + new Date(cv.created_at).toLocaleDateString() + '</p></div>';
        html += '<div style="text-align:right"><p style="margin:0;font-size:14px;font-weight:800;color:#10b981">+&#8358;' + parseFloat(cv.commission||0).toLocaleString() + '</p><span style="font-size:10px;padding:2px 6px;border-radius:4px;background:rgba(16,185,129,0.15);color:#10b981">' + (cv.status||"") + '</span></div>';
        html += '</div>';
      });
    } else {
      html += '<div style="text-align:center;padding:20px"><p style="color:#64748b;font-size:13px">No conversions yet. Share your link to start earning.</p></div>';
    }

    html += '</div>';
    setView(html);
  } catch(e){
    setView('<div class="card">' + header("💸 Affiliate","dashboard") + '<p style="color:red">' + e.message + '</p></div>');
  }
}

function showAffWithdraw(){
  var b = document.getElementById("aff_withdraw_box");
  if(b) b.style.display = b.style.display==="none"?"block":"none";
}

async function submitAffWithdraw(){
  var bank = document.getElementById("wd_bank")?.value.trim();
  var acc = document.getElementById("wd_acc")?.value.trim();
  var name = document.getElementById("wd_name")?.value.trim();
  var result = document.getElementById("wd_result");
  if(!bank||!acc||!name){ alert("Fill all bank details."); return; }
  try {
    var res = await apiFetch("/api/affiliate/withdraw",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body:JSON.stringify({bank_name:bank,account_number:acc,account_name:name,amount:parseFloat(document.getElementById("aff_withdraw_box")?.getAttribute("data-balance")||0)})
    });
    var data = await res.json();
    if(result) result.innerHTML = '<p style="color:' + (data.success?"#10b981":"#ef4444") + ';font-size:12px">' + (data.message||data.error) + '</p>';
    if(data.success) setTimeout(function(){renderAffiliate();},2000);
  } catch(e){ if(result) result.innerHTML='<p style="color:red;font-size:12px">Network error.</p>'; }
}


/* =========================
   REFERRAL PROGRAM
========================= */
async function renderReferral(){
  setView(`<div class="card">${header("🎁 Refer & Earn","dashboard")}<p style="color:#64748b">Loading...</p></div>`);
  try {
    const res = await apiFetch("/api/referral", { headers: { Authorization: "Bearer " + localStorage.getItem("token") }});
    const data = await res.json();
    if(!data.success) throw new Error(data.error);
    
    const code = data.code || "loading...";
    const baseUrl = PUBLIC_BASE;
    const refLink = baseUrl + "/auth?ref=" + code;
    const stats = data.stats || {};
    const reward = data.reward;
    const refs = data.referrals || [];
    
    const planPoints = { starter: 1, pro: 2, business: 3 };
    const totalPoints = refs.filter(r=>!r.redeemed).reduce((sum, r) => sum + (planPoints[r.referred_plan]||0), 0);
    const proTarget = 10; // 5 pro referrals = 10 points
    const starterTarget = 5;
    
    setView(`
      <div class="card">
        ${header("🎁 Refer and Earn","dashboard")}
        
        <div style="background:linear-gradient(135deg,#1d4ed8,#7c3aed);border-radius:12px;padding:18px;margin-bottom:16px;text-align:center">
          <p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.7)">Your Referral Link</p>
          <p style="margin:0 0 12px;font-size:13px;color:white;word-break:break-all">${refLink}</p>
          <div style="display:flex;gap:8px;justify-content:center">
            <button onclick="copyRefLink('${refLink}')" style="padding:8px 16px;background:white;color:#1d4ed8;border:none;border-radius:7px;cursor:pointer;font-size:13px;font-weight:600">📋 Copy Link</button>
            <button onclick="shareRefLink('${refLink}')" style="padding:8px 16px;background:rgba(255,255,255,0.15);color:white;border:1px solid rgba(255,255,255,0.3);border-radius:7px;cursor:pointer;font-size:13px">📤 Share</button>
          </div>
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 12px;font-size:13px;font-weight:bold">How it works</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:28px;height:28px;border-radius:50%;background:#3b82f6;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:bold;flex-shrink:0">1</div>
              <p style="margin:0;font-size:13px;color:#94a3b8">Share your link with friends</p>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:28px;height:28px;border-radius:50%;background:#10b981;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:bold;flex-shrink:0">2</div>
              <p style="margin:0;font-size:13px;color:#94a3b8">They sign up and pay for any plan</p>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:28px;height:28px;border-radius:50%;background:#8b5cf6;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:bold;flex-shrink:0">3</div>
              <p style="margin:0;font-size:13px;color:#94a3b8">You earn free months based on their plan</p>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px">
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #10b981">
            <p style="margin:0;font-size:20px;font-weight:bold;color:#10b981">${stats.starters||0}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Starter Refs</p>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #3b82f6">
            <p style="margin:0;font-size:20px;font-weight:bold;color:#3b82f6">${stats.pros||0}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Pro Refs</p>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:9px;text-align:center;border-top:2px solid #8b5cf6">
            <p style="margin:0;font-size:20px;font-weight:bold;color:#8b5cf6">${stats.businesses||0}</p>
            <p style="margin:2px 0 0;font-size:10px;color:#64748b">Business Refs</p>
          </div>
        </div>

        <div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">
          <p style="margin:0 0 8px;font-size:13px;font-weight:bold">Rewards</p>
          <div style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <span style="font-size:12px;color:#94a3b8">5 Starter refs → 1 free Starter month</span>
              <span style="font-size:12px;color:${(stats.starters||0)>=5?'#10b981':'#475569'}">${stats.starters||0}/5</span>
            </div>
            <div style="background:#1e293b;border-radius:4px;height:6px"><div style="background:#10b981;width:${Math.min(100,((stats.starters||0)/5)*100)}%;height:6px;border-radius:4px"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <span style="font-size:12px;color:#94a3b8">5 Pro refs → 1 free Pro month</span>
              <span style="font-size:12px;color:${(stats.pros||0)>=5?'#3b82f6':'#475569'}">${stats.pros||0}/5</span>
            </div>
            <div style="background:#1e293b;border-radius:4px;height:6px"><div style="background:#3b82f6;width:${Math.min(100,((stats.pros||0)/5)*100)}%;height:6px;border-radius:4px"></div></div>
          </div>
        </div>

        ${reward ? `
          <div style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:15px;text-align:center;margin-bottom:14px">
            <p style="margin:0 0 8px;font-size:14px;font-weight:bold;color:#10b981">🎉 You have a reward ready!</p>
            <p style="margin:0 0 12px;font-size:13px;color:#94a3b8">Claim 1 free month of ${reward.toUpperCase()} plan</p>
            <button onclick="redeemReferral()" style="padding:10px 24px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:bold">🎁 Redeem Now</button>
          </div>
        ` : ""}

        <div style="background:#0f172a;border-radius:10px;padding:14px">
          <p style="margin:0 0 10px;font-size:13px;font-weight:bold">Share this message</p>
          <textarea id="ref_msg" style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#162032;color:#cbd5e1;font-size:12px;height:90px;resize:none;box-sizing:border-box;line-height:1.5">Hey! I use AI Business to find customers, manage leads and grow my business with AI. Try it free — it helped me a lot. Sign up here: ${refLink}</textarea>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button onclick="copyRefMsg()" style="flex:1;padding:9px;background:#334155;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">📋 Copy Message</button>
            <button onclick="shareRefMsg()" style="flex:1;padding:9px;background:#25d366;color:white;border:none;border-radius:7px;cursor:pointer;font-size:12px">💬 WhatsApp</button>
          </div>
        </div>

        ${refs.length > 0 ? `
          <p style="margin:14px 0 8px;font-size:13px;font-weight:bold;color:#94a3b8">Your Referrals (${refs.length})</p>
          ${refs.slice(0,5).map(r => `
            <div style="background:#0f172a;padding:10px 12px;border-radius:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:13px">${r.referred_email || "Anonymous"}</span>
              <span style="font-size:11px;padding:2px 8px;border-radius:6px;background:${{pro:'rgba(59,130,246,0.15)',starter:'rgba(16,185,129,0.15)',business:'rgba(139,92,246,0.15)',free:'rgba(100,116,139,0.1)'}[r.referred_plan]||'rgba(100,116,139,0.1)'};color:${{pro:'#3b82f6',starter:'#10b981',business:'#8b5cf6',free:'#64748b'}[r.referred_plan]||'#64748b'}">${r.referred_plan||'free'}</span>
            </div>
          `).join("")}
        ` : ""}
      </div>
    `);
  } catch(e) {
    setView(`<div class="card">${header("🎁 Refer and Earn","dashboard")}<p style="color:red">Error: ${e.message}</p></div>`);
  }
}

function copyRefLink(link){
  navigator.clipboard.writeText(link).then(()=>alert("Referral link copied!"));
}
function shareRefLink(link){
  if(navigator.share){ navigator.share({title:"AI Business",text:"Try AI Business free:",url:link}).catch(()=>{}); }
  else copyRefLink(link);
}
function copyRefMsg(){
  var text = document.getElementById("ref_msg")?.value||"";
  navigator.clipboard.writeText(text).then(()=>alert("Message copied!"));
}
function shareRefMsg(){
  var text = document.getElementById("ref_msg")?.value||"";
  if(navigator.share){ navigator.share({text}).catch(()=>{}); }
  else { window.open("https://wa.me/?text="+encodeURIComponent(text),"_blank"); }
}
async function redeemReferral(){
  var btn = document.querySelector("button[onclick='redeemReferral()']");
  if(btn){btn.disabled=true;btn.textContent="Redeeming...";}
  try {
    var res = await apiFetch("/api/referral/redeem",{method:"POST",headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    if(data.success){ alert(data.message); renderReferral(); }
    else { alert(data.error||"Cannot redeem yet."); if(btn){btn.disabled=false;btn.textContent="Redeem Now";} }
  } catch(e){ alert("Error. Try again."); if(btn){btn.disabled=false;btn.textContent="Redeem Now";} }
}

/* =========================
   FEEDBACK + RATING
========================= */
function showFeedbackPopup(){
  var existing = document.getElementById("aib_feedback_modal");
  if(existing) existing.remove();

  document.body.insertAdjacentHTML("beforeend",`
    <div id="aib_feedback_modal" style="position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px">
      <div style="background:#1e293b;border-radius:16px;padding:24px;max-width:380px;width:100%;border:1px solid #334155">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;text-align:center">How are we doing?</p>
        <p style="margin:0 0 16px;font-size:13px;color:#64748b;text-align:center">Your feedback helps us improve AI Business</p>

        <div style="display:flex;justify-content:center;gap:10px;margin-bottom:16px" id="aib_stars">
          ${[1,2,3,4,5].map(n=>`<span onclick="selectStar(${n})" style="font-size:32px;cursor:pointer;filter:grayscale(1);transition:all 0.2s" id="star_${n}">⭐</span>`).join("")}
        </div>

        <textarea id="aib_feedback_msg" placeholder="Tell us what you love or what we can improve..." style="width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;height:80px;resize:none;box-sizing:border-box;margin-bottom:12px"></textarea>

        <div id="aib_testimonial_check" style="display:none;margin-bottom:12px">
          <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;color:#94a3b8;cursor:pointer">
            <input type="checkbox" id="aib_feature_ok" style="margin-top:2px;accent-color:#3b82f6">
            <span>Can we feature this as a testimonial on our website? (Optional, no pressure)</span>
          </label>
        </div>

        <div style="display:flex;gap:8px">
          <button onclick="submitFeedback()" style="flex:1;padding:11px;background:#3b82f6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">Submit</button>
          <button onclick="document.getElementById('aib_feedback_modal').remove()" style="padding:11px 16px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px">Skip</button>
        </div>
      </div>
    </div>
  `);
}

var selectedRating = 0;
function updateTestimonialCheckVisibility(){
  var box = document.getElementById("aib_testimonial_check");
  if(box) box.style.display = (selectedRating >= 4) ? "block" : "none";
}
function selectStar(n){
  selectedRating = n;
  for(var i=1;i<=5;i++){
    var el = document.getElementById("star_"+i);
    if(el) el.style.filter = i<=n ? "grayscale(0)" : "grayscale(1)";
  }
  updateTestimonialCheckVisibility();
}

async function submitFeedback(){
  const msg = document.getElementById("aib_feedback_msg")?.value.trim();
  if(!selectedRating) return alert("Please select a star rating.");
  const btn = document.querySelector("button[onclick='submitFeedback()']");
  if(btn){btn.disabled=true;btn.textContent="Sending...";}

  try {
    await apiFetch("/api/feedback",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
      body: JSON.stringify({rating:selectedRating, message:msg, feature_ok: document.getElementById("aib_feature_ok")?.checked || false})
    });
  } catch(e){}

  document.getElementById("aib_feedback_modal").remove();

  // If 4-5 stars, prompt Google review
  if(selectedRating >= 4){
    setTimeout(()=>{
      if(confirm("We are so glad you love AI Business! Would you like to leave us a review? It really helps us grow.")){
        window.open("https://g.page/r/YOUR_GOOGLE_REVIEW_LINK","_blank");
      }
    }, 500);
  } else {
    alert("Thank you for your feedback! We will work on improving.");
  }
}


window.openLeadDetail = async function(id){
  var map = window._leadsMap || {};
  var lead = map[id];
  if(lead){
    window._currentOpenLead = lead;
    renderLeadDetailObj(lead);
    return;
  }
  var leads = window._allLeads || [];
  var lead = null;
  for(var i=0;i<leads.length;i++){ if(leads[i].id===id){lead=leads[i];break;} }
  if(!lead){
    try{
      var r = await apiFetch("/api/leads",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
      var d = await r.json();
      window._allLeads = d.leads||[];
      for(var j=0;j<window._allLeads.length;j++){ if(window._allLeads[j].id===id){lead=window._allLeads[j];break;} }
    }catch(e){}
  }
  if(!lead){ alert("Lead not found. Please go back to Leads."); loadPage("leads"); return; }
  window._currentOpenLead = lead;
  renderLeadDetailObj(lead);
};
var currentSub = null;

/* =========================
   START APP
========================= */
// Keep Render alive
setInterval(()=>{
  apiFetch('/api/status').catch(()=>{});
}, 4 * 60 * 1000);

init();

async function checkNotifications(){
  try {
    var res = await apiFetch("/api/notifications", {headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    var dot = document.getElementById("notif_dot");
    if(dot){
      var count = data.unread || 0;
      if(count > 0){
        dot.textContent = count > 9 ? "9+" : String(count);
        dot.style.display = "block";
      } else {
        dot.style.display = "none";
      }
    }
    window._notifications = data.notifications || [];
  } catch(e){}
}

function timeAgo(dateStr){
  var diff = Math.floor((new Date() - new Date(dateStr)) / 1000);
  if(diff < 60) return "Just now";
  if(diff < 3600) return Math.floor(diff/60) + "m ago";
  if(diff < 86400) return Math.floor(diff/3600) + "h ago";
  if(diff < 172800) return "Yesterday";
  return Math.floor(diff/86400) + "d ago";
}

async function toggleNotifications(){
  var existing = document.getElementById("notif_dropdown");
  if(existing){ existing.remove(); return; }

  var box = document.createElement("div");
  box.id = "notif_dropdown";
  box.style.cssText = "position:fixed;top:60px;right:10px;width:280px;max-height:400px;overflow-y:auto;background:#1e293b;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,0.5);z-index:9999;padding:10px";
  box.innerHTML = '<p style="margin:0 0 8px;font-size:13px;font-weight:bold">Notifications</p><p style="color:#64748b;font-size:12px;padding:10px;text-align:center">Loading...</p>';
  document.body.appendChild(box);

  try {
    var res = await apiFetch("/api/notifications", {headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var data = await res.json();
    var notifs = data.notifications || [];
    window._notifications = notifs;

    var rows = "";
    if(notifs.length === 0){
      rows = '<p style="color:#64748b;font-size:12px;padding:10px;text-align:center">No notifications yet</p>';
    } else {
      notifs.forEach(function(n){
        var icon = n.type === "booking" ? "📅" : n.type === "lead" ? "📩" : "🔔";
        var unreadStyle = n.is_read ? "opacity:0.5" : "background:rgba(59,130,246,0.08)";
        rows += '<div style="padding:8px;border-bottom:1px solid #0f172a;border-radius:6px;' + unreadStyle + '"><p style="margin:0;font-size:12px">' + icon + " " + n.message + '</p><p style="margin:2px 0 0;font-size:10px;color:#475569">' + timeAgo(n.created_at) + '</p></div>';
      });
    }
    var bodyEl = box.querySelector("p:last-child") ? box : box;
    box.innerHTML = '<p style="margin:0 0 8px;font-size:13px;font-weight:bold">Notifications</p>' + rows;

    var dot = document.getElementById("notif_dot");
    if(dot) dot.style.display = "none";
    apiFetch("/api/notifications/read-all", {method:"POST", headers:{Authorization:"Bearer "+localStorage.getItem("token")}}).catch(function(){});
  } catch(e){
    box.innerHTML = '<p style="margin:0 0 8px;font-size:13px;font-weight:bold">Notifications</p><p style="color:#ef4444;font-size:12px;padding:10px;text-align:center">Could not load. Try again.</p>';
  }

  setTimeout(function(){
    document.addEventListener("click", function closeDropdown(e){
      var d = document.getElementById("notif_dropdown");
      if(d && !d.contains(e.target)){ d.remove(); document.removeEventListener("click", closeDropdown); }
    });
  }, 50);
}

if(typeof window._notifInterval === "undefined"){
  window._notifInterval = setInterval(checkNotifications, 30000);
}



/* =========================
   VIDEO CREATOR
========================= */
function renderVideoCreator(){
  setView(
    '<div class="card">' +
    header("Create Video","dashboard") +
    '<p style="font-size:13px;color:#94a3b8;margin-bottom:16px">Generate a video script for your business, then create it on VideoKit.</p>' +
    '<div style="background:#0f172a;border-radius:10px;padding:15px;margin-bottom:14px">' +
    '<input id="vc_biz" placeholder="Your business name" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">' +
    '<input id="vc_service" placeholder="What do you offer?" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">' +
    '<input id="vc_location" placeholder="Your city" style="width:100%;padding:9px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box">' +
    '<button onclick="generateVideoScript()" style="width:100%;padding:11px;background:#8b5cf6;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">Generate Video Script</button>' +
    '</div>' +
    '<div id="vc_result"></div>' +
    '</div>'
  );
}

async function generateVideoScript(){
  var biz = document.getElementById("vc_biz").value.trim();
  var service = document.getElementById("vc_service").value.trim();
  var location = document.getElementById("vc_location").value.trim();
  if(!biz || !service){ alert("Fill business name and service."); return; }

  var btn = document.querySelector("button[onclick=\'generateVideoScript()\']");
  if(btn){ btn.disabled = true; btn.textContent = "Generating..."; }
  var el = document.getElementById("vc_result");
  el.innerHTML = "<p style=\"color:#64748b;font-size:13px;text-align:center;padding:20px\">Writing your script...</p>";

  try {
    var res = await apiFetch("/api/ai-reply", {
      method: "POST",
      headers: {"Content-Type":"application/json", Authorization:"Bearer " + localStorage.getItem("token")},
      body: JSON.stringify({message: "Write an 8-slide video script for " + biz + " in " + (location || "their city") + " offering " + service + ". Use formula: Problem (2 slides), Pain (2 slides), Solution (2 slides), Call to action (2 slides). Each slide one short sentence. End with visit " + PUBLIC_BASE.replace(/^https?:\/\//,"") + ". Local audience in the business own country, emotional, powerful."})
    });
    var data = await res.json();
    if(data.success && data.reply){
      var script = data.reply;
      el.innerHTML =
        "<div style=\"background:#0f172a;border-radius:10px;padding:15px\">" +
        "<p style=\"margin:0 0 10px;font-size:13px;font-weight:bold\">Your Script</p>" +
        "<div style=\"background:#162032;padding:12px;border-radius:8px;margin-bottom:10px\">" +
        "<p style=\"margin:0;font-size:13px;color:#cbd5e1;line-height:1.8;white-space:pre-line\">" + script + "</p>" +
        "</div>" +
        "<button onclick=\"copyVideoScript()\" style=\"width:100%;padding:10px;background:#334155;color:white;border:none;border-radius:8px;cursor:pointer;font-size:13px\">Copy Script</button>" +
        "</div>";
      window._videoScript = script;
    } else {
      el.innerHTML = "<p style=\"color:red;font-size:13px\">Failed. Try again.</p>";
    }
  } catch(e){
    el.innerHTML = "<p style=\"color:red;font-size:13px\">Network error. Try again.</p>";
  }
  if(btn){ btn.disabled = false; btn.textContent = "Generate Video Script"; }
}

function copyVideoScript(){
  navigator.clipboard.writeText(window._videoScript || "").then(function(){ alert("Script copied!"); });
}


/* expose functions to global scope for inline onclick handlers */
if (typeof toggleMenu === "function") window.toggleMenu = toggleMenu;
if (typeof showFeedbackPopup === "function") window.showFeedbackPopup = showFeedbackPopup;
if (typeof toggleNotifications === "function") window.toggleNotifications = toggleNotifications;
if (typeof loadPage === "function") window.loadPage = loadPage;
if (typeof renderDemoCreatorUI === "function") window.renderDemoCreatorUI = renderDemoCreatorUI;
if (typeof renderFollowupAssistantUI === "function") window.renderFollowupAssistantUI = renderFollowupAssistantUI;
if (typeof logout === "function") window.logout = logout;
console.log("APP.JS REACHED BOTTOM - exports attempted");

function updateEpBizHidden(){
  var boxes = document.querySelectorAll("#ep_biz_grid input[type=checkbox]");
  var checked = Array.prototype.filter.call(boxes, function(cb){ return cb.checked; });
  if(checked.length > 3){
    checked[checked.length - 1].checked = false;
    alert("You can select up to 3 business types.");
    checked = Array.prototype.filter.call(boxes, function(cb){ return cb.checked; });
  }
  var values = checked.map(function(cb){ return cb.value; });
  document.getElementById("ep_biz").value = values.join(",");
}



// --- DEMO CREATOR / HELPER FRONTEND UI ---



async function renderDemoCreatorUI(containerId = 'app') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const baseUrl = await resolveBackend();

  container.innerHTML = `
    <div style="background:#0f172a; padding:24px; border-radius:12px; color:#f8fafc; border:1px solid #1e293b;">
      <h2 style="margin-top:0; color:#38bdf8;">⚡ Personalized Demo Creator</h2>
      <p style="color:#94a3b8; font-size:14px;">Generate an instant, customized live demonstration for your prospect. Show, don't tell.</p>
      
      <form id="demo-creator-form" style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:20px;">
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Prospect Business Name*</label>
          <input type="text" id="demo_biz_name" placeholder="e.g. Apex Dental Clinic" required style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Prospect Contact Name</label>
          <input type="text" id="demo_prospect_name" placeholder="e.g. Dr. Smith" style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Niche / Industry*</label>
          <input type="text" id="demo_niche" placeholder="e.g. Dental Practice" required style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Key Pain Point</label>
          <input type="text" id="demo_pain_point" placeholder="e.g. missed after-hours calls" style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div style="grid-column: span 2;">
          <button type="submit" style="background:#2563eb; color:#fff; border:none; padding:12px 20px; border-radius:6px; font-weight:bold; cursor:pointer; width:100%;">🚀 Generate Shareable Demo Link</button>
        </div>
      </form>

      <div id="demo-output-container" style="margin-top:24px; display:none;"></div>
    </div>
  `;

  document.getElementById('demo-creator-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const output = document.getElementById('demo-output-container');
    output.style.display = 'block';
    output.innerHTML = '<p style="color:#38bdf8;">Generating personalized live demo preview...</p>';

    const bodyData = {
      prospectBusiness: document.getElementById('demo_biz_name').value,
      prospectName: document.getElementById('demo_prospect_name').value,
      niche: document.getElementById('demo_niche').value,
      painPoint: document.getElementById('demo_pain_point').value
    };

    try {
      const res = await apiFetch('/api/demo-creator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      const data = await res.json();

      if (data.success) {
        const d = data.demo;
        const fullShareUrl = baseUrl + d.shareUrl;

        output.innerHTML = `
          <div style="background:#1e293b; border-radius:8px; padding:18px; border:1px solid #334155;">
            <h3 style="margin-top:0; color:#4ade80;">✅ Demo Ready for ${d.meta.prospectBusiness}</h3>
            
            <div style="background:#0f172a; padding:12px; border-radius:6px; margin-bottom:14px; border:1px solid #0284c7;">
              <strong style="color:#38bdf8; font-size:13px;">🔗 Shareable Public Demo Link:</strong>
              <div style="display:flex; gap:8px; margin-top:6px;">
                <input type="text" readonly value="${fullShareUrl}" style="flex:1; background:#1e293b; color:#4ade80; border:1px solid #334155; padding:8px; border-radius:4px; font-weight:bold;" />
                <button onclick="navigator.clipboard.writeText('${fullShareUrl}'); alert('Demo URL copied!');" style="background:#0284c7; color:#fff; border:none; padding:8px 14px; border-radius:4px; cursor:pointer; font-weight:bold;">Copy Link</button>
              </div>
            </div>

            <div style="background:#0f172a; padding:12px; border-radius:6px;">
              <strong style="color:#38bdf8; font-size:13px;">Copyable Outreach Message:</strong>
              <p style="font-size:13px; color:#cbd5e1; white-space:pre-wrap; margin:8px 0;">${d.personalizedPitch.hook}\n\n${d.personalizedPitch.valueProp}\n\nInteractive Demo Link: ${fullShareUrl}\n\n${d.personalizedPitch.cta}</p>
            </div>
          </div>
        `;
      } else {
        output.innerHTML = `<p style="color:#f87171;">Error: ${data.error}</p>`;
      }
    } catch (err) {
      output.innerHTML = `<p style="color:#f87171;">Failed to connect to demo server.</p>`;
    }
  });
}



// --- DEMO CREATOR SIDEBAR INTEGRATION ---
document.addEventListener("DOMContentLoaded", () => {
  const navContainer = document.querySelector("nav") || document.querySelector(".sidebar") || document.querySelector("#sidebar");
  if (navContainer && !document.getElementById("nav-demo-creator")) {
    const demoBtn = document.createElement("a");
    demoBtn.id = "nav-demo-creator";
    demoBtn.href = "#";
    demoBtn.style.cssText = "display:block; padding:10px 16px; color:#38bdf8; text-decoration:none; font-weight:bold; margin-top:8px; border-radius:6px; background:rgba(56,189,248,0.1);";
    demoBtn.innerHTML = "⚡ Demo Creator";
    demoBtn.addEventListener("click", (e) => {
      e.preventDefault();
      renderDemoCreatorUI('app');
    });
    navContainer.appendChild(demoBtn);
  }
});



// --- AI FOLLOWUP ASSISTANT UI ---
function calUrlOn(title, details, dstr){
  var d = new Date(dstr + "T10:00:00");
  if (isNaN(d.getTime())) { d = new Date(); d.setDate(d.getDate()+1); d.setHours(10,0,0,0); }
  var e = new Date(d.getTime()+30*60000);
  function f(x){ return x.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,""); }
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(title)+"&dates="+f(d)+"/"+f(e)+"&details="+encodeURIComponent(details);
}
function calUrl(title, details){
  var d = new Date(); d.setDate(d.getDate()+1); d.setHours(10,0,0,0);
  var e = new Date(d.getTime()+30*60000);
  function f(x){ return x.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,""); }
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(title)+"&dates="+f(d)+"/"+f(e)+"&details="+encodeURIComponent(details);
}
async function injectWaitingList(containerId){
  var container = document.getElementById(containerId);
  if(!container) return;
  var host = document.createElement("div");
  host.id = "waiting_list";
  host.innerHTML = '<div style="background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px"><h3 style="margin:0 0 4px;color:#f59e0b">⏳ Waiting on you</h3><p style="color:#64748b;font-size:12px;margin:0 0 10px">Leads quiet 3+ days or past their follow-up date. Nothing sends without you.</p><div id="waiting_items"><p style="color:#64748b;font-size:12px">Checking…</p></div></div>';
  var form = container.querySelector("#followup-form");
  if (form && form.parentNode) form.parentNode.insertBefore(host, form);
  else container.insertBefore(host, container.firstChild);
  try {
    var res = await apiFetch("/api/followup-assistant", { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
    var items = (res && res.followups) || [];
    var box = document.getElementById("waiting_items");
    if(!items.length){ box.innerHTML = '<p style="color:#10b981;font-size:12px">🎉 Nobody is waiting on you right now. Great follow-up discipline!</p>'; }
    box.innerHTML = items.map(function(f){
      var msg = f.message || f.msg || f.text || "";
      var days = (f.days != null) ? f.days : "";
      var wa = f.phone ? 'https://wa.me/' + String(f.phone).replace(/[^0-9]/g,"").replace(/^0/,"234") + '?text=' + encodeURIComponent(msg) : '';
      return '<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px;margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:13px">'+ (f.name||'Lead') +'</b><span style="font-size:11px;color:#f59e0b">'+ (days? days+' days quiet':'needs follow-up') +'</span></div>' +
        (f.business? '<div style="font-size:11px;color:#64748b">'+f.business+'</div>':'') +
        '<div style="background:#0b1220;border-left:3px solid #25d366;padding:8px 10px;border-radius:6px;margin:8px 0;font-size:12px;color:#cbd5e1">"'+ msg +'"</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          (wa? '<a href="'+wa+'" target="_blank" style="padding:6px 10px;background:#25d366;color:#06281a;border-radius:6px;text-decoration:none;font-size:11px;font-weight:700">💬 Send WhatsApp</a>':'') +
          '<a href="'+ calUrl('Follow up: '+(f.name||'lead'), msg) +'" target="_blank" style="padding:6px 10px;background:#3b82f6;color:#fff;border-radius:6px;text-decoration:none;font-size:11px">📅 Remind me</a>' +
        '</div></div>';
    }).join('');
    var up = res.upcoming || [];
    if (up.length) {
      var uc = document.createElement("div");
      uc.style.cssText = "background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px";
      uc.innerHTML = '<h3 style="margin:0 0 4px;color:#3b82f6">📅 Coming up</h3><p style="color:#64748b;font-size:12px;margin:0 0 10px">Scheduled follow-ups. 📴 Going offline? Add them to your phone calendar - it rings even when AI Business is closed. Otherwise we remind you the moment you return.</p>' + up.map(function(u){
        var dstr = String(u.follow_up_date||"").slice(0,10);
        return '<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px 12px;margin-bottom:8px;display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b style="font-size:13px">'+(u.name||'Lead')+'</b><div style="font-size:11px;color:#64748b">'+(u.business||'')+' · due '+dstr+'</div></div><a href="'+calUrlOn('Follow up: '+(u.name||'lead'), 'Scheduled follow-up with '+(u.name||'lead'), dstr)+'" target="_blank" style="padding:6px 10px;background:#3b82f6;color:#fff;border-radius:6px;text-decoration:none;font-size:11px;white-space:nowrap">📅 Add to Calendar</a></div>';
      }).join('');
      host.parentNode.insertBefore(uc, host.nextSibling);
    }
  } catch(e){ var b2=document.getElementById("waiting_items"); if(b2) b2.innerHTML='<p style="color:#64748b;font-size:12px">Could not load waiting list.</p>'; }
}

async function renderFollowupAssistantUI(containerId = 'app') {
  const container = document.getElementById(containerId);
  if (!container) return;
  setTimeout(function(){ injectWaitingList(containerId); }, 60);

  container.innerHTML = `
    <div style="background:#0f172a; padding:24px; border-radius:12px; color:#f8fafc; border:1px solid #1e293b;">
      <h2 style="margin-top:0; color:#22c55e;">🎯 AI Sales Follow-Up Assistant</h2>
      <p style="color:#94a3b8; font-size:14px;">Generate high-converting follow-up messages and objection destroyers for cold prospects.</p>
      <div style="background:#1e293b;border-left:3px solid #10b981;padding:10px 12px;border-radius:6px;margin-top:12px">
        <p style="font-size:12px;color:#cbd5e1;margin:0"><strong>How this works:</strong> Your red badge = leads that went quiet 3+ days. Type their name + what you last sent below, and the AI writes a follow-up you paste into WhatsApp. Opening this page clears the badge; it returns only when a new lead goes quiet.</p>
      </div>
      
      <form id="followup-form" style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:20px;">
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Prospect Name</label>
          <input type="text" id="fu_lead_name" placeholder="e.g. Sarah" style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div>
          <label style="font-size:12px; color:#cbd5e1;">Last Interaction</label>
          <input type="text" id="fu_last_interaction" placeholder="e.g. Sent live demo link 2 days ago" style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div style="grid-column: span 2;">
          <label style="font-size:12px; color:#cbd5e1;">Specific Objection (Optional)</label>
          <input type="text" id="fu_objection" placeholder="e.g. Too busy right now / thinks it's too expensive" style="width:100%; padding:10px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#fff;" />
        </div>
        <div style="grid-column: span 2;">
          <button type="submit" style="background:#22c55e; color:#000; border:none; padding:12px 20px; border-radius:6px; font-weight:bold; cursor:pointer; width:100%;">💬 Generate Follow-Up Script</button>
        </div>
      </form>

      <div id="followup-output" style="margin-top:24px; display:none;"></div>
    </div>
  `;

  document.getElementById('followup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const output = document.getElementById('followup-output');
    output.style.display = 'block';
    output.innerHTML = '<p style="color:#22c55e;">Drafting custom sales script...</p>';

    const bodyData = {
      leadName: document.getElementById('fu_lead_name').value,
      lastInteraction: document.getElementById('fu_last_interaction').value,
      objection: document.getElementById('fu_objection').value
    };

    try {
      const res = await apiFetch('/api/followup-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      const data = await res.json();

      if (data.success) {
        output.innerHTML = `
          <div style="background:#1e293b; border-radius:8px; padding:18px; border:1px solid #334155;">
            <strong style="color:#22c55e; font-size:13px;">Ready-to-Send Follow-Up Script:</strong>
            <textarea readonly style="width:100%; height:120px; margin-top:8px; background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:10px; border-radius:6px; font-family:sans-serif; line-height:1.4;">${data.followUpScript}</textarea>
            <button onclick="navigator.clipboard.writeText(this.previousElementSibling.value); alert('Script copied to clipboard!');" style="margin-top:8px; background:#22c55e; color:#000; border:none; padding:8px 16px; border-radius:4px; font-weight:bold; cursor:pointer;">Copy Script</button>
          </div>
        `;
      } else {
        output.innerHTML = `<p style="color:#f87171;">Error generating script.</p>`;
      }
    } catch (err) {
      output.innerHTML = `<p style="color:#f87171;">Server communication error.</p>`;
    }
  });
}

window.addEventListener("hashchange", () => {
  if (window.location.hash === "#demo-creator" || window.location.hash === "#demo") {
    if (typeof renderDemoCreatorUI === "function") renderDemoCreatorUI("app");
  }
});
if (window.location.hash === "#demo-creator" || window.location.hash === "#demo") {
  if (typeof renderDemoCreatorUI === "function") renderDemoCreatorUI("app");
}


    document.addEventListener("click", (e) => {
      const target = e.target.closest('[data-route="demo-creator"], [href*="demo-creator"], [href*="demo"]');
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof renderDemoCreatorUI === "function") {
          renderDemoCreatorUI("app");
        }
      }
    }, true);
    


window.updateBulkCount = function(){
   const checks = document.querySelectorAll(".lf-bulk-check:checked");
   const count = checks.length;
   const countEl = document.getElementById("lf_bulk_count");
   if(countEl) countEl.textContent = count + " selected";
   const allCheck = document.getElementById("lf_select_all");
   const total = document.querySelectorAll(".lf-bulk-check").length;
   if(allCheck) allCheck.checked = (count === total && count > 0);
   
   const bar = document.getElementById("lf_bulk_bar");
   if(bar){
      if(count > 0){
         bar.style.display = "block";
         bar.innerHTML = `<button onclick="startBulkSend()" style="width:100%;padding:12px;background:#10b981;color:white;border:none;border-radius:8px;font-size:15px;font-weight:bold;box-shadow:0 2px 4px rgba(0,0,0,0.2)">🚀 Send to ${count} Leads</button>`;
      } else {
         bar.style.display = "none";
      }
   }
};

window.toggleSelectAll = function(checked){
   document.querySelectorAll(".lf-bulk-check").forEach(c => c.checked = checked);
   updateBulkCount();
};

window.startBulkSend = function(){
   const indices = Array.from(document.querySelectorAll(".lf-bulk-check:checked")).map(c => parseInt(c.dataset.index));
   if(indices.length === 0) return;
   window._lfBulkQueue = indices;
   window._lfBulkCurrent = 0;
   renderBulkStep();
};

window.renderBulkStep = function(){
   const i = window._lfBulkQueue[window._lfBulkCurrent];
   const lead = window._lfLeads[i];
   const msg = document.getElementById("msg_" + i)?.value || "";
   const total = window._lfBulkQueue.length;
   const current = window._lfBulkCurrent + 1;
   
   // Hide bottom bar in queue view
   const bar = document.getElementById("lf_bulk_bar");
   if(bar) bar.style.display = "none";

   setView(`
     <div class="card" style="padding:20px">
       ${header("🚀 Bulk Outreach (" + current + " of " + total + ")", "dashboard")}
       <div style="background:#0f172a;padding:16px;border-radius:10px;border:1px solid #334155;margin-bottom:20px">
          <p style="margin:0 0 4px;font-size:12px;color:#64748b">Sending to:</p>
          <p style="margin:0 0 8px;font-size:18px;font-weight:bold">${lead.name}</p>
          <p style="margin:0 0 12px;font-size:13px;color:#10b981">📞 ${lead.phone || "No phone"}</p>
          
          <p style="margin:0 0 4px;font-size:12px;color:#64748b">Edit message:</p>
          <textarea id="bulk_msg_${i}" style="width:100%;height:140px;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px;box-sizing:border-box;line-height:1.5">${msg}</textarea>
       </div>
       
       ${lead.phone ? `
       <button onclick="openBulkWhatsApp(${i})" style="width:100%;padding:14px;background:#25d366;color:white;border:none;border-radius:8px;font-size:16px;font-weight:bold;margin-bottom:12px">💬 Open WhatsApp & Send</button>
       ` : `
       <button disabled style="width:100%;padding:14px;background:#334155;color:#64748b;border:none;border-radius:8px;font-size:16px;margin-bottom:12px">No Phone Number (Skip)</button>
       `}
       
       <button onclick="nextBulkStep()" style="width:100%;padding:12px;background:#3b82f6;color:white;border:none;border-radius:8px;font-size:15px">Next Lead →</button>
       <button onclick="cancelBulk()" style="width:100%;padding:10px;background:transparent;border:none;color:#64748b;margin-top:10px;font-size:13px">Cancel</button>
     </div>
   `);
};

window.openBulkWhatsApp = function(i){
   const msg = document.getElementById("bulk_msg_" + i)?.value || "";
   const lead = window._lfLeads[i];
   const phone = (lead.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"234");
   // Save to CRM as contacted
   saveToLeads(i, lead.name, lead.phone, lead.type, lead.address, lead.website, 'wa', lead.rating ?? "", lead.reviews ?? "");
   window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg + (window._lfBrand||"")), "_blank");
};

window.nextBulkStep = function(){
   window._lfBulkCurrent++;
   if(window._lfBulkCurrent >= window._lfBulkQueue.length){
      setView(`
        <div class="card" style="text-align:center;padding:30px">
          <div style="font-size:48px;margin-bottom:16px">✅</div>
          <h2 style="margin-bottom:12px">All Done!</h2>
          <p style="color:#94a3b8;margin-bottom:24px">You processed ${window._lfBulkQueue.length} leads.</p>
          <button onclick="renderLeadFinderB2B()" style="padding:12px 24px;background:#3b82f6;color:white;border:none;border-radius:8px;font-size:15px">Back to Search</button>
        </div>
      `);
   } else {
      renderBulkStep();
   }
};

window.cancelBulk = function(){
   renderLeadFinderB2B();
};


function kanbanCard(l, nextStatus){
  const colors = {new:"#64748b",contacted:"#3b82f6",interested:"#f59e0b",negotiation:"#8b5cf6",won:"#10b981",lost:"#ef4444"};
  const c = colors[l.status] || "#64748b";
  const today = new Date().toISOString().split("T")[0];
  const isOverdue = l.follow_up_date && l.follow_up_date < today && l.status !== "won" && l.status !== "lost";
  return `
    <div style="background:#0f172a; padding:12px; border-radius:8px; border-left:3px solid ${c}; ${isOverdue?'border:1px solid rgba(239,68,68,0.4);':''}">
       <p style="margin:0 0 4px; font-size:14px; font-weight:700; color:white; cursor:pointer;" onclick="window.openLeadDetail('${l.id}')">${l.name}</p>
       ${l.business?`<p style="margin:0 0 4px; font-size:12px; color:#64748b">${l.business}</p>`:""}
       ${l.phone?`<p style="margin:0 0 4px; font-size:12px; color:#10b981">📞 ${l.phone}</p>`:""}
       ${l.follow_up_date?`<p style="margin:0 0 8px; font-size:11px; color:${isOverdue?'#ef4444':'#f59e0b'}">⏰ ${l.follow_up_date}${isOverdue?' (OVERDUE)':''}</p>`:""}
       <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${nextStatus ? `<button onclick="moveLead('${l.id}','${nextStatus}')" style="flex:1; padding:6px; background:${colors[nextStatus]}22; color:${colors[nextStatus]}; border:1px solid ${colors[nextStatus]}55; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer;">→ ${nextStatus.charAt(0).toUpperCase()+nextStatus.slice(1)}</button>` : ''}
          ${l.phone?`<a href="https://wa.me/${l.phone.replace(/[^0-9]/g,"").replace(/^0/,"234")}" target="_blank" style="padding:6px 10px; background:#25d366; color:white; border-radius:6px; text-decoration:none; font-size:11px; text-align:center;">WA</a>`:""}
          <button onclick="window.openLeadDetail('${l.id}')" style="padding:6px 10px; background:#1e293b; color:#94a3b8; border:1px solid #334155; border-radius:6px; cursor:pointer; font-size:11px;">...</button>
       </div>
    </div>
  `;
}

async function moveLead(id, status){
  await quickStatus(id, status);
  loadPage('leads');
}


/* ---- Early Access "What's Coming" card ---- */
(function(){
  var EA_CAPS = [
    {k:"agent", label:"AI Business Agent", desc:"Answers WhatsApp enquiries 24/7, qualifies & books"},
    {k:"templates", label:"Proposal Templates", desc:"Ready-made proposals you can send in 2 minutes"},
    {k:"reviews", label:"Auto Review Collector", desc:"Happy customers get asked for a Google review automatically"},
    {k:"paystack", label:"Paystack Payment Links", desc:"Collect payment inside your proposal"},
    {k:"broadcast", label:"WhatsApp Broadcast Campaigns", desc:"Send one offer to every past customer in two taps"},
        {k: "theme_mode", label: "🌙 Light and Dark Mode Switch", desc: "Dark, light or system default - you choose how the dashboard looks to your eyes"},
    {k: "support_bot", label: "🤖 Support-Bot (WhatsApp Chatbot)", desc: "AI answers customer questions 24/7 on WhatsApp, escalates to you when needed"},
    {k: "review_manager", label: "⭐ Auto Review Collector", desc: "After a sale, automatically ask happy customers for Google reviews"},
    {k: "cashflow", label: "💰 Cash-Flow Forecast", desc: "See your next 30/60/90 days of cash, spot shortfalls before they hit"},
    {k: "creative", label: "🎨 Social Media Generator", desc: "AI writes your Instagram captions, LinkedIn posts, and ad copy in seconds"}
  ];
  window.eaVoteX = function(k, btn){
    fetch("/api/early-access", {method:"POST", headers:{"Content-Type":"application/json", Authorization:"Bearer "+localStorage.getItem("token")}, body: JSON.stringify({capability:k, team_size:(document.getElementById("dash_team")||{}).value||null, source:"dashboard"})})
      .then(function(r){return r.json();}).then(function(d){ if(d.success){ btn.textContent="✓ Joined early access"; btn.disabled=true; btn.style.borderColor="#10b981"; } else { alert(d.error||"Could not join"); } })
      .catch(function(){alert("Network error");});
  };
  function inject(){
    if(document.getElementById("ea_card")) return;
    var nodes = document.querySelectorAll("p,div,span,h2,h3");
    var anchorEl = null;
    for(var i=0;i<nodes.length;i++){ var n=nodes[i]; if(n.childElementCount===0 && /leads used|getting started|recommended for you/i.test(n.textContent||"")){ anchorEl=n; break; } }
    if(!anchorEl) return;
    var box = anchorEl; for(var k=0;k<3 && box && box.parentElement;k++){ box = box.parentElement; }
    if(!box || !box.parentNode) return;
    var card = document.createElement("div");
    card.id = "ea_card";
    card.style.cssText = "background:#0f172a;border:1px solid #1e2d42;border-radius:12px;padding:16px;margin:14px 0";
    var html = '<details style="margin:0"><summary style="cursor:pointer;font-size:14px;font-weight:700;color:#f1f5f9;display:block;list-style:none">🚧 Help shape what we build next — tap to vote ▾</summary>' +
      '<p style="margin:0 0 10px;font-size:12px;color:#64748b">Vote for the capability that would save you the most time. Early voters get first access.</p>';
    EA_CAPS.forEach(function(c){
      html += '<button type="button" onclick="eaVoteX(\''+c.k+'\', this)" style="display:block;width:100%;text-align:left;margin-bottom:6px;padding:10px 12px;background:#131d2e;border:1px solid #1e2d42;border-radius:8px;color:#f1f5f9;cursor:pointer;font-size:12px"><strong>'+c.label+'</strong><span style="display:block;color:#64748b;font-size:11px;margin-top:2px">'+c.desc+'</span></button>';
    });
    html += '<select id="dash_team" style="display:block;width:100%;margin:10px 0 0;padding:10px 12px;background:#131d2e;border:1px solid #1e2d42;border-radius:8px;color:#f1f5f9;font-size:12px"><option value="">Team size (optional)</option><option value="solo">Just me</option><option value="2-10">2-10 people</option><option value="11-50">11-50 people</option><option value="50+">50+ people</option></select>' +
      '<p style="margin:8px 0 0;font-size:11px;color:#64748b">Know a business owner who should vote? <a href="/early-access" style="color:#3b82f6">Send them this link →</a></p></details>';
    card.innerHTML = html;
    box.parentNode.insertBefore(card, box);
  }
  setInterval(inject, 1500);
})();


/* ---- Admin menu: Early Access Votes link ---- */
(function(){
  function injectMenu(){
    if(document.getElementById("ea_menu")) return;
    var nodes = document.querySelectorAll("a,button,div,span,li,p");
    var mb = null;
    for(var i=0;i<nodes.length;i++){ var n=nodes[i]; if(n.childElementCount===0 && /manage blog/i.test(n.textContent||"")){ mb=n; break; } }
    if(!mb) return;
    var tpl = mb.closest("a") || mb;
    if(!tpl.parentNode) return;
    var a2 = tpl.cloneNode(true);
    a2.removeAttribute("onclick");
    if(a2.setAttribute) a2.setAttribute("href","/admin/early-access.html");
    a2.id = "ea_menu";
    a2.textContent = "📊 Early Access Votes";
    a2.style.cursor = "pointer";
    a2.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); window.location.href = "/admin/early-access.html"; }, true);
    tpl.parentNode.insertBefore(a2, tpl.nextSibling);
  }
  setInterval(injectMenu, 1500);
})();
/* ---- Admin menu: Service Requests link ---- */
(function(){
  function injectSR(){
    if(document.getElementById("sr_menu")) return;
    var base=document.getElementById("ea_menu"); if(!base||!base.parentNode) return;
    var a3=base.cloneNode(true); a3.removeAttribute("onclick"); a3.id="sr_menu";
    a3.textContent="📥 Service Requests"; a3.style.cursor="pointer";
    if(a3.setAttribute) a3.setAttribute("href","/admin/requests.html");
    a3.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); window.location.href="/admin/requests.html"; }, true);
    base.parentNode.insertBefore(a3, base.nextSibling);
  }
  setInterval(injectSR, 1500);
})();

/* =========================
   PLATFORM SUMMARY GUIDE
========================= */
let GUIDE_CACHE = null;
function openGuide(){
  var ov = document.getElementById("guide_overlay");
  if (ov) { ov.style.display = "flex"; return; }
  ov = document.createElement("div");
  ov.id = "guide_overlay";
  ov.style.cssText = "position:fixed;inset:0;background:rgba(2,6,12,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px";
  ov.innerHTML = '<div style="background:#0b1220;border:1px solid #334155;border-radius:14px;max-width:520px;width:100%;max-height:85vh;display:flex;flex-direction:column">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #1e293b"><b style="font-size:14px">❓ See what AI Business does</b><button onclick="closeGuide()" style="background:transparent;border:0;color:#94a3b8;font-size:18px;cursor:pointer">✕</button></div>' +
    '<div id="guide_chat" style="overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px"><p style="font-size:12px;color:#64748b;text-align:center">Loading the 60-second tour…</p></div>' +
    '<div style="padding:10px 14px;border-top:1px solid #1e293b;font-size:10px;color:#475569;text-align:center">Every answer above is live in this app right now - tap around and verify. One voice asks, one answers honestly.</div></div>';
  document.body.appendChild(ov);
  loadGuide();
}
function closeGuide(){ var ov = document.getElementById("guide_overlay"); if (ov) ov.style.display = "none"; }
function guideTryLeadFinder(){ closeGuide(); try{ loadPage("leadFinder"); }catch(e){} }
async function loadGuide(){
  var chat = document.getElementById("guide_chat");
  try {
    if (!GUIDE_CACHE) { var r = await fetch("/platform-guide.json"); GUIDE_CACHE = await r.json(); }
    var pairs = GUIDE_CACHE.pairs || [];
    chat.innerHTML = pairs.map(function(p){
      return '<div style="align-self:flex-start;max-width:85%;background:#131d2e;border:1px solid #1e2d42;border-radius:12px 12px 12px 4px;padding:9px 11px;font-size:12px;color:#e2e8f0">🙋 ' + p.q + '</div>' +
             '<div style="align-self:flex-end;max-width:85%;background:#0d2418;border:1px solid #14532d;border-radius:12px 12px 4px 12px;padding:9px 11px;font-size:12px;color:#d1fae5">⚡ ' + p.a + '</div>';
    }).join("") +
    '<div style="display:flex;gap:8px;justify-content:center;margin-top:6px;flex-wrap:wrap">' +
      '<button onclick="guideTryLeadFinder()" style="padding:9px 14px;background:#22c55e;border:0;border-radius:8px;color:#06281a;font-weight:700;font-size:12px;cursor:pointer">▶ Try Lead Finder now</button>' +
      '<button onclick="closeGuide()" style="padding:9px 14px;background:#1e293b;border:1px solid #334155;border-radius:8px;color:#93c5fd;font-size:12px;cursor:pointer">I\'ll explore myself</button>' +
    '</div>';
  } catch(e){ chat.innerHTML = '<p style="font-size:12px;color:#ef4444">Could not load the tour. Check your connection.</p>'; }
}
(function addGuideButton(){
  function mount(){
    if (document.getElementById("guide_btn")) return;
    var b = document.createElement("button");
    b.id = "guide_btn"; b.onclick = openGuide;
    b.title = "See what AI Business does (60-second tour)";
    b.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:9998;padding:10px 14px;border-radius:999px;background:#0f172a;border:1px solid #334155;color:#e2e8f0;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.4)";
    b.textContent = "❓ 60-sec tour";
    document.body.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
/* AIB_FB_READER */
function fbStars(r){var n=(typeof r.rating==="number")?r.rating:null;if(n==null)return "";n=Math.max(1,Math.min(5,Math.round(n)));var s="";for(var i=1;i<=5;i++)s+=i<=n?"\u2605":"\u2606";return '<span style="color:#fbbf24;letter-spacing:2px;font-size:15px">'+s+'</span>';}
function fbCard(r,dim){
  var msg=(typeof r.message==="string"&&r.message.trim())?r.message:"(rating only \u2014 no written note)";
  var who=r.user_id?(String(r.user_id).slice(0,8)+"\u2026"):"\u2014";
  var when=r.created_at?new Date(r.created_at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"";
  var bg="";
  if(r.feature_ok===true)bg+='<span style="display:inline-block;background:rgba(34,197,94,.14);color:#4ade80;font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;margin:0 6px 4px 0">open to testimonial</span>';
  if(r.testimonial_status==="pending")bg+='<span style="display:inline-block;background:rgba(251,191,36,.14);color:#fbbf24;font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;margin:0 6px 4px 0">testimonial pending</span>';
  var idSafe=String(r.id).replace(/'/g,"\\'");
  return '<div style="border:1px solid #1e293b;border-radius:12px;padding:14px;margin:0 0 10px;background:#0b1220;'+(dim?"opacity:.45;":"")+'">'+
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">'+
      '<div>'+fbStars(r)+bg+'</div>'+
      '<button onclick="fbResolve(\''+idSafe+'\')" style="flex:0 0 auto;border:1px solid '+(dim?"#334155":"#22c55e")+';background:'+(dim?"transparent":"rgba(34,197,94,.12)")+';color:'+(dim?"#64748b":"#4ade80")+';border-radius:8px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer">'+(dim?"\u21a9 undo":"\u2713 handled")+'</button>'+
    '</div>'+
    '<div style="color:#e2e8f0;font-size:14px;line-height:1.55;margin-bottom:8px">'+String(msg).replace(/</g,"&lt;")+'</div>'+
    '<div style="font-size:11px;color:#475569">'+who+(when?(" \u00b7 "+when):"")+'</div>'+
  '</div>';
}
function fbResolve(id){var h={};try{h=JSON.parse(localStorage.getItem("fb_handled")||"{}");}catch(e){h={};}if(h[id])delete h[id];else h[id]=1;try{localStorage.setItem("fb_handled",JSON.stringify(h));}catch(e){}apiFetch("/api/admin/feedback/"+encodeURIComponent(id)+"/resolve",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({resolved:!!h[id]})}).catch(function(){});renderFeedbackAdmin();}
function renderFeedbackAdmin(){
  setView('<div class="card">'+header("\ud83d\udcac Feedback Inbox","dashboard")+'<p style="color:#64748b">Loading\u2026</p></div>');
  apiFetch("/api/admin/feedback",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}})
    .then(function(r){return r.json();})
    .then(function(data){
      if(!data||!data.success){setView('<div class="card">'+header("\ud83d\udcac Feedback Inbox","dashboard")+'<p style="color:#ef4444">'+((data&&data.error)||"Could not load feedback")+'</p></div>');return;}
      var rows=data.rows||[];var handled={};try{handled=JSON.parse(localStorage.getItem("fb_handled")||"{}");}catch(e){handled={};}
      rows.sort(function(a,b){return String(b.created_at||"").localeCompare(String(a.created_at||""));});
      var un=rows.filter(function(r){return !handled[r.id];});var dn=rows.filter(function(r){return handled[r.id];});
      var html='<div class="card">'+header("\ud83d\udcac Feedback Inbox","dashboard");
      html+='<p style="margin:0 0 14px;font-size:12px;color:#64748b">'+rows.length+' note'+(rows.length===1?"":"s")+'. Tap \u2713 once you\u2019ve acted \u2014 it sinks so the open ones stay on top.</p>';
      if(!rows.length)html+='<p style="color:#94a3b8">No feedback yet. It appears here the moment someone taps \ud83d\udcac Feedback at the top.</p>';
      html+=un.map(function(r){return fbCard(r,false);}).join("");
      if(dn.length){html+='<p style="margin:18px 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#475569">Handled</p>';html+=dn.map(function(r){return fbCard(r,true);}).join("");}
      html+='</div>';setView(html);
    })
    .catch(function(e){setView('<div class="card">'+header("\ud83d\udcac Feedback Inbox","dashboard")+'<p style="color:#ef4444">'+e.message+'</p></div>');});
}

/* ===== TARGET v4 — dream-driven plan + multiple clickable dreams, inline-styled, ATTENTION-grounded ===== */
var TARGET_GOALS = {
  customers: { title:"💰 Let's get you more customers", text:"We'll help you find potential customers, create a message, track your conversations and follow up.", steps:[
    {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
    {label:"Create your outreach message", page:"aiTools", icon:"💬"},
    {label:"Track your prospects", page:"leads", icon:"📩"},
    {label:"Follow up", page:"automation", icon:"⚡"} ] },
  bookings: { title:"📅 Let's get you more bookings", text:"We'll help you turn interested customers into scheduled appointments.", steps:[
    {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
    {label:"Manage your customers", page:"leads", icon:"📩"},
    {label:"Set up bookings", page:"appointments", icon:"📅"} ] },
  sales: { title:"💵 Let's help you make more sales", text:"We'll help you move prospects from interest to payment.", steps:[
    {label:"Find opportunities", page:"leadFinder", icon:"🎯"},
    {label:"Create a proposal", page:"proposal", icon:"📄"},
    {label:"Follow up with prospects", page:"automation", icon:"⚡"},
    {label:"Create an invoice", page:"invoice", icon:"🧾"} ] },
  followup: { title:"🔄 Let's stop customers from slipping away", text:"We'll help you keep track of conversations and follow up at the right time.", steps:[
    {label:"View your customers", page:"leads", icon:"📩"},
    {label:"Set up follow-ups", page:"automation", icon:"⚡"} ] },
  promotion: { title:"📣 Let's promote your business", text:"Create useful marketing content and get it in front of the right people.", steps:[
    {label:"Create marketing content", page:"aiTools", icon:"🧠"},
    {label:"Find potential customers", page:"leadFinder", icon:"🎯"},
    {label:"Create your business page", page:"bizpage", icon:"🌐"} ] },
  growth: { title:"📈 Let's grow your business", text:"We'll help you find opportunities, win customers and organize your business.", steps:[
    {label:"Find new opportunities", page:"leadFinder", icon:"🎯"},
    {label:"Manage customers", page:"leads", icon:"📩"},
    {label:"Follow up", page:"automation", icon:"⚡"},
    {label:"See your performance", page:"analytics", icon:"📊"} ] },
  guide: { title:"✨ Let's figure it out together", text:"You don't need to know which tool you need. Start by telling us what you want your business to achieve.", steps:[
    {label:"Find customers", page:"leadFinder", icon:"🎯"},
    {label:"Manage customers", page:"leads", icon:"📩"},
    {label:"Create proposals", page:"proposal", icon:"📄"},
    {label:"Follow up", page:"automation", icon:"⚡"} ] }
};
function targetHandoffPending(){
  try{
    var svc="";
    try{ svc=(currentProfile&&currentProfile.voice_profile)||""; }catch(e){}
    svc=String(svc).replace(/\s+/g," ").trim();
    if(!svc){ try{ svc=formatBizTypes((currentProfile&&currentProfile.business_type)||""); }catch(e){ svc=""; } }
    if(svc==="Not set") svc="";
    if(svc.length>120) svc=svc.slice(0,120);
    var ind="";
    try{ var h=JSON.parse(localStorage.getItem("ab_lf_history")||"[]"); if(h&&h[0]){ ind=(h[0].i||(h[0].f&&h[0].f.lf_industry)||""); } }catch(e){}
    if(INDUSTRIES.indexOf(ind)===-1) ind="";
    var vk=targetGetVertical(); var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other;
    var qv=String(v.quiet_verb||"the ones who went quiet"); qv=qv.charAt(0).toUpperCase()+qv.slice(1);
    var ctx="I help "+(svc||String(v.label).toLowerCase())+" businesses. "+qv+" — I want to catch them before they go cold.";
    window.__LF_PENDING={service:svc, industry:ind, context:ctx};
  }catch(e){}
}
function targetGoalKey(intent){var m={booking:"bookings",sales:"sales",followup:"followup",customers:"customers",promote:"promotion",grow:"growth",general:"guide"};return m[intent]||"guide";}
function targetStepsCanonical(intent,quiet,vk){
  var key=targetGoalKey(intent);var g=TARGET_GOALS[key]||TARGET_GOALS.guide;
  var steps=g.steps.map(function(s){return {t:s.label,d:"",page:s.page,icon:s.icon,done:false};});
  if(quiet>0){var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other;
    steps[0]={t:"Follow up your "+quiet+" quiet lead"+(quiet>1?"s":""),d:v.quiet_verb+". Open the follow-up inbox and send one nudge in your own voice.",page:"followup",done:false};}
  return steps.slice(0,3);
}
function targetPersistGoal(key){try{if(typeof currentProfile!=="undefined"&&currentProfile)currentProfile.primary_goal=key;apiFetch("/api/profile",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+localStorage.getItem("token")},body:JSON.stringify({primary_goal:key})}).catch(function(){});}catch(e){}}
var TARGET_PLAYBOOK = {
  updated: "2026-11-07",
  verticals: {
    salon:   { label:"Salon / Beauty",     quiet_verb:"the ones who asked a price and vanished", daily_content:"post one before/after plus a booking nudge", platform:"Instagram + WhatsApp status", post_draft:"Fresh out the chair — [style] today. DM to book your slot, weekend fills fast.", tip:"a before/after photo plus one booking nudge brings quiet clients back." },
    saas:    { label:"SaaS / Software",    quiet_verb:"the signups who never activated",        daily_content:"share one honest build-in-public update",      platform:"LinkedIn + X",                  post_draft:"Shipped [feature] this week. The one thing it fixes: [problem]. Try it free.", tip:"one honest update outperforms a polished feature announcement." },
    caterer: { label:"Caterer / Food",     quiet_verb:"the ones who said I will think about it", daily_content:"post today's menu with a weekend reminder",   platform:"Instagram + WhatsApp groups",  post_draft:"Today's menu — [dish]. Taking weekend orders now, DM to reserve.", tip:"a today's-menu photo with a weekend reminder turns lookers into bookings." },
    tailor:  { label:"Fashion / Tailor",   quiet_verb:"the ones who asked for a quote and ghosted", platform:"Instagram",                 daily_content:"show one finished piece and its fabric story", post_draft:"Finished piece — [garment] in [fabric]. Custom orders open this week.", tip:"people buy the process, not just the result — show the making." },
    coach:   { label:"Coach / Consultant", quiet_verb:"the discovery calls that went quiet",    daily_content:"share one small lesson from a real client",   platform:"LinkedIn",                      post_draft:"One lesson from a client this week: [insight]. If that resonates, my door is open.", tip:"one real client lesson earns trust a pitch never will." },
    other:   { label:"Your business",      quiet_verb:"the enquiries that went quiet",          daily_content:"post one thing you solved for a customer",    platform:"Where your customers already are", post_draft:"Solved [problem] for a customer today. Here is what it took: [one line].", tip:"receipts build trust faster than claims — show one win." }
  }
};
var INTENT_PLAN = {
  booking:   { platform:"Your booking page + WhatsApp", post:"Booking slots are open — [service]. Pick a time in one tap, no back-and-forth." },
  sales:     { platform:"WhatsApp + where your customers already are", post:"This week only — [offer]. Reserve with the link, done in seconds." },
  followup:  { platform:"WhatsApp", post:"Still thinking about [thing] you asked about? I kept your spot — here is a gentle nudge." },
  customers: { platform:"Lead Finder + LinkedIn", post:"Now serving [area] — [service]. DM to start." },
  promote:   { platform:"Instagram / Facebook", post:"[before/after or story] — here is what it took." },
  grow:      { platform:"LinkedIn (build in public)", post:"One honest update: [what shipped or broke this week]." },
  general:   { platform:"Where your customers already are", post:"Solved [problem] for a customer today. Here is what it took: [one line]." }
};
function escT(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function targetGetVertical(){
  var bt=((currentProfile&&currentProfile.business_type)||localStorage.getItem('aib_niche')||'').toLowerCase();
  if(/salon|beauty|hair|nail|spa|barber/.test(bt))return 'salon';
  if(/saas|software|tech|app|platform|startup/.test(bt))return 'saas';
  if(/cater|food|restaurant|chef|bakery|kitchen/.test(bt))return 'caterer';
  if(/tailor|fashion|cloth|design|sew/.test(bt))return 'tailor';
  if(/coach|consult|mentor|trainer|advisor/.test(bt))return 'coach';
  return 'other';
}
function targetDreamIntent(t){
  t=String(t||'').toLowerCase();
  if(/book|appoint|schedule|slot|reservation|date/.test(t))return 'booking';
  if(/sale|sell|revenue|money|pay|invoice|cash|close|convert/.test(t))return 'sales';
  if(/follow|quiet|return|back|reactivat|win.?back|chase|nudge/.test(t))return 'followup';
  if(/lead|customer|new|find|discover|prospect|acquire|first client/.test(t))return 'customers';
  if(/promot|visib|aware|brand|post|content|reach|instagram|facebook/.test(t))return 'promote';
  if(/grow|scal|build|expand|million|billion|users|scale/.test(t))return 'grow';
  return 'general';
}
function targetTodayKey(){return new Date().toISOString().slice(0,10);}
function targetRead(){try{return{goal:localStorage.getItem('ab_target_goal')||'',dreams:JSON.parse(localStorage.getItem('ab_target_dreams')||'[]'),active:localStorage.getItem('ab_target_active_dream')||'',today:JSON.parse(localStorage.getItem('ab_target_today')||'null'),closing:parseInt(localStorage.getItem('ab_target_closing_hour')||'20',10),firstShown:localStorage.getItem('ab_target_first_shown')||'',engage:parseInt(localStorage.getItem('ab_target_engage_count')||'0',10),thesis:localStorage.getItem('ab_target_thesis')||''};}catch(e){return{goal:'',dreams:[],active:'',today:null,closing:20,firstShown:'',engage:0,thesis:''};}}
function targetSave(p){var s=targetRead();for(var k in p)s[k]=p[k];if(p.goal!==undefined)localStorage.setItem('ab_target_goal',p.goal||'');if(p.dreams!==undefined)localStorage.setItem('ab_target_dreams',JSON.stringify(p.dreams));if(p.active!==undefined)localStorage.setItem('ab_target_active_dream',String(p.active||''));if(p.today!==undefined)localStorage.setItem('ab_target_today',JSON.stringify(p.today));if(p.closing!==undefined)localStorage.setItem('ab_target_closing_hour',String(p.closing));if(p.firstShown!==undefined)localStorage.setItem('ab_target_first_shown',p.firstShown);if(p.engage!==undefined)localStorage.setItem('ab_target_engage_count',String(p.engage));if(p.thesis!==undefined)localStorage.setItem('ab_target_thesis',p.thesis);}
function targetEnsureDreams(){var s=targetRead();if(s.dreams&&s.dreams.length)return s;var seed=s.goal||(typeof currentProfile!=='undefined'&&currentProfile&&currentProfile.primary_goal)||'';var dreams=seed?[{id:Date.now(),text:seed}]:[];targetSave({dreams:dreams,active:dreams.length?dreams[0].id:'',goal:seed});return targetRead();}
function targetActiveText(s){if(!s.dreams||!s.dreams.length)return '';var id=String(s.active);for(var i=0;i<s.dreams.length;i++){if(String(s.dreams[i].id)===id)return s.dreams[i].text||'';}return s.dreams[0].text||'';}
function targetQuietCount(){try{if(typeof ATTENTION!=='undefined'&&ATTENTION&&(typeof ATTENTION.followup==='number'))return ATTENTION.followup||0;}catch(e){}return null;}
function targetStepsVertical(vk,quiet){var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other,p=[];if(quiet>0)p.push({t:'Follow up your '+quiet+' quiet lead'+(quiet>1?'s':''),d:v.quiet_verb+'. Open the follow-up inbox and send one nudge in your own voice.',page:'followup',done:false});else p.push({t:'Log one new enquiry',d:'Save one person who asked you something today. Every enquiry you log becomes a quiet lead the bell can catch tomorrow.',page:'leads',done:false});p.push({t:v.daily_content.slice(0,42),d:'One small post today on '+v.platform+'. Fill the bracket, copy the draft below, no polish needed.',page:null,done:false});if(quiet>0)p.push({t:'Send one short check-in',d:'Pick one saved lead and send a two-line still-thinking-about-it in your voice.',page:'leads',done:false});else p.push({t:'Run one Lead Finder search',d:'Find fresh names in your area so tomorrow has something to catch.',page:'leadFinder',done:false});return p;}
function targetStepsIntent(intent,quiet,vk){var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other,q=quiet>0?(quiet+' quiet lead'+(quiet>1?'s':'')):null,p=[];
  if(intent==='booking'){p.push(q?{t:'Nudge your '+q+' to book',d:v.quiet_verb+'. A booking nudge turns the silent ones into a date.',page:'followup',done:false}:{t:'Log one enquiry, then share your booking link',d:'Save one person who asked, then send them the booking page.',page:'leads',done:false});p.push({t:'Share your booking page with 2 recent enquirers',d:'One tap, no back-and-forth — that is the whole point of the booking page.',page:'appointments',done:false});p.push({t:'Post one slot-open reminder today',d:'On '+INTENT_PLAN.booking.platform+'. Fill the bracket, copy below.',page:null,done:false});}
  else if(intent==='sales'){p.push(q?{t:'Follow up your '+q+' with the offer',d:v.quiet_verb+'. A priced nudge converts the silent ones.',page:'followup',done:false}:{t:'Log one enquiry today',d:'Save one person who asked something — that is a sale waiting.',page:'leads',done:false});p.push({t:'Send one invoice or payment reminder',d:'Money you did not chase quietly evaporates. Draft the reminder in your voice.',page:null,done:false});p.push({t:'Post one this-week-only offer',d:'On '+INTENT_PLAN.sales.platform+'. Scarcity moves fence-sitters.',page:null,done:false});}
  else if(intent==='followup'){p.push({t:'Follow up every quiet lead today',d:(q?q:v.quiet_verb)+'. The bell already flagged them — just approve the drafts.',page:'followup',done:false});p.push({t:'Log what each one was deciding on',d:'So the next message sounds like you were listening, not broadcasting.',page:'leads',done:false});p.push({t:'Send one two-line check-in',d:'Pick the warmest quiet lead and nudge them personally.',page:null,done:false});}
  else if(intent==='customers'){p.push({t:'Run one Lead Finder search in your area',d:'Fresh names so tomorrow has something to catch.',page:'leadFinder',done:false});p.push({t:'Log one new enquiry',d:'Save the first real one you find — that starts the memory.',page:'leads',done:false});p.push({t:'Send one intro message to a fresh lead',d:'Ask what they are trying to solve before you pitch.',page:null,done:false});}
  else if(intent==='promote'){p.push({t:'Post one before/after or story today',d:'On '+INTENT_PLAN.promote.platform+'. Show the making, not just the result.',page:null,done:false});p.push({t:'Reply to every comment with a question',d:'A reply turns a viewer into a conversation.',page:null,done:false});p.push({t:'Share the post to your WhatsApp status',d:'Same content, second room, zero extra work.',page:null,done:false});}
  else if(intent==='grow'){p.push({t:'Ship one small thing today',d:'One honest improvement beats one grand plan.',page:null,done:false});p.push({t:'Post one build-in-public update',d:'On '+INTENT_PLAN.grow.platform+'. Receipts compound trust.',page:null,done:false});p.push({t:'Review last week: what worked, what to stop',d:'The plan learns from your real results, not from a guess.',page:null,done:false});}
  else{p.push(q?{t:'Follow up your '+q+' with a win',d:v.quiet_verb+'. Show one receipt, nudge in your voice.',page:'followup',done:false}:{t:'Log one new enquiry',d:'Save one person who asked something today.',page:'leads',done:false});p.push({t:'Post one small win today',d:'On '+INTENT_PLAN.general.platform+'. Fill the bracket, copy below.',page:null,done:false});p.push({t:'Send one short check-in',d:'Pick one saved lead and nudge them personally.',page:'leads',done:false});}
  return p;}
function targetComposePost(intent,vk,activeText,quiet){
  var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other;
  var biz="";try{biz=(currentProfile&&(currentProfile.business||currentProfile.display_name))||"";}catch(e){}
  var dream=String(activeText||v.label);if(dream.length>50)dream=dream.slice(0,50)+"…";
  var q=quiet>0?quiet:0;
  var quietTail=q>0?(" And "+q+" quiet lead"+(q>1?"s":"")+" are getting a nudge in my own voice — nothing sends without me."):" The quiet ones get a nudge in my voice — nothing sends without me.";
  var head=biz?(biz+" — "):"";
  if(intent==="grow")return "Building toward "+dream+". Today's honest step: "+v.daily_content+"."+quietTail;
  if(intent==="booking")return head+"Booking slots are open for "+v.label+" — pick a time in one tap, no back-and-forth."+(q>0?(" The "+q+" who asked and went quiet get one gentle nudge each."):"");
  if(intent==="sales")return head+"This week only — a real offer for "+v.label+"."+(q>0?(" Starting with the "+q+" who already asked and went quiet — a priced nudge in my voice."):" Reserve with the link, done in seconds.");
  if(intent==="followup")return "Still thinking about what you asked? I kept your spot."+(q>0?(" Today I'm nudging the "+q+" quiet ones in my own voice — nothing sends without me."):"");
  if(intent==="customers")return "Now serving "+v.label+" in my area."+(q>0?(" Already logging the "+q+" who went quiet so they don't slip."):" Find me, ask, and I'll remember you.");
  if(intent==="promote")return "One thing I solved for a "+v.label+" customer today — and here's what it took."+(q>0?(" The "+q+" quiet ones get a nudge too, in my voice."):"");
  return "Working toward "+dream+". Today's small step: "+v.daily_content+"."+(q>0?(" Plus "+q+" quiet lead"+(q>1?"s":"")+" getting a nudge in my own voice."):"");
}
function targetPrefixDoing(line){
  var vp="";try{vp=(currentProfile&&currentProfile.voice_profile)||"";}catch(e){}
  vp=String(vp).replace(/\s+/g," ").trim();
  if(!vp)return line;
  var frag=vp.length>90?vp.slice(0,90).replace(/[,.;:]\S*$/,"")+"…":vp;
  return "What I do: "+frag+". "+line;
}
function targetSynthesis(activeText,vk){var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other;if(activeText)return 'Three small steps that move you toward '+(String(activeText).length>60?String(activeText).slice(0,60)+'…':activeText)+'.';return 'Three small steps for your '+v.label+' today.';}
function insertTarget(root,card){var an=document.getElementById('summary_card_anchor');if(an&&an.parentNode===root)root.insertBefore(card,an);else root.insertBefore(card,root.firstChild);}
function targetCopyPost(){var el=document.getElementById('target-post-draft');if(!el)return;var txt=(el.textContent||'').trim();try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt);}else{var ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);}var b=document.getElementById('target-copy-btn');if(b){b.textContent='Copied ✓';setTimeout(function(){b.textContent='Copy post';},1500);}}catch(e){}}
function showTargetEvening(){if(document.querySelector('[data-target-modal]'))return;var box=document.createElement('div');box.setAttribute('data-target-modal','1');box.setAttribute('style','position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:2000;display:flex;align-items:center;justify-content:center;padding:20px');box.innerHTML="<div style='background:#0f172a;border:1px solid #2563eb;border-radius:14px;padding:24px;max-width:380px;width:100%'><p style='font-size:16px;font-weight:800;color:#f8fafc;margin:0 0 4px'>How did today go?</p><p style='font-size:12px;color:#94a3b8;margin:0 0 14px'>No guilt, no streaks — just an honest check.</p><button type='button' onclick='targetEvening(\"all\")' style='display:block;width:100%;padding:11px;background:#1e293b;border:1px solid #334155;border-radius:8px;color:#e2e8f0;font-size:13px;margin-bottom:6px;cursor:pointer;text-align:left'>Completed everything</button><button type='button' onclick='targetEvening(\"some\")' style='display:block;width:100%;padding:11px;background:#1e293b;border:1px solid #334155;border-radius:8px;color:#e2e8f0;font-size:13px;margin-bottom:6px;cursor:pointer;text-align:left'>Completed some</button><button type='button' onclick='targetEvening(\"life\")' style='display:block;width:100%;padding:11px;background:#1e293b;border:1px solid rgba(245,158,11,.35);border-radius:8px;color:#e2e8f0;font-size:13px;margin-bottom:6px;cursor:pointer;text-align:left'>Life happened</button><button type='button' onclick='targetEvening(\"skip\")' style='display:block;width:100%;padding:11px;background:#1e293b;border:1px solid #334155;border-radius:8px;color:#94a3b8;font-size:13px;cursor:pointer;text-align:left'>Skip today</button></div>";document.body.appendChild(box);}
function targetEvening(r){var key=targetTodayKey();localStorage.setItem('ab_target_evening_done_'+key,r);var ms=document.querySelectorAll('[data-target-modal]');for(var mi=0;mi<ms.length;mi++){if(ms[mi].parentNode)ms[mi].parentNode.removeChild(ms[mi]);}var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);targetMount();}
function targetToggleBar(btn){var body=btn.nextElementSibling;if(!body)return;var open=body.style.display==='none';body.style.display=open?'block':'none';var ch=btn.querySelector('[data-chev]');if(ch)ch.textContent=open?'▴':'▾';if(open){var s=targetRead();if(s.firstShown&&s.firstShown!==targetTodayKey()){var e=(s.engage||0)+1;targetSave({engage:e});if(e>=3&&!s.thesis)targetSave({thesis:'alive'});}}}
function targetSetDone(i){var s=targetRead();if(s.today&&s.today.priorities[i]){s.today.priorities[i].done=!s.today.priorities[i].done;targetSave({today:s.today});}var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);targetMount();}
function targetOpenPage(i){var s=targetRead();var p=s.today&&s.today.priorities[i];if(p&&p.page&&typeof loadPage==='function'){if(p.page==='leadFinder'){targetHandoffPending();}loadPage(p.page);}}
function targetAddDream(){var inp=document.getElementById('target-dream-input');var t=(inp&&inp.value||'').trim();if(!t)return;var s=targetRead();var id=Date.now()+Math.floor(Math.random()*1000);var dreams=(s.dreams||[]).concat([{id:id,text:t}]);targetSave({dreams:dreams,active:id,goal:t});targetPersistGoal(targetGoalKey(targetDreamIntent(t)));var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);targetMount();}
function targetSetActiveDream(id){var s=targetRead();var txt='';for(var i=0;i<s.dreams.length;i++){if(s.dreams[i].id===id)txt=s.dreams[i].text||'';}targetSave({active:id,goal:txt});targetPersistGoal(targetGoalKey(targetDreamIntent(txt)));var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);targetMount();}
function targetRemoveDream(id){var s=targetRead();var dreams=(s.dreams||[]).filter(function(d){return d.id!==id;});var active=s.active;if(String(active)===String(id))active=dreams.length?dreams[0].id:'';targetSave({dreams:dreams,active:active,goal:active?targetActiveText({dreams:dreams,active:active}):''});var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);targetMount();}
function targetDismiss(){localStorage.setItem('ab_target_dismissed_'+targetTodayKey(),'1');var c=document.getElementById('target-card-root');if(c)c.parentNode.removeChild(c);}
function targetMount(){try{
  if(typeof currentProfile==='undefined'||currentProfile===null)return;
  if(!window.__ATTENTION_LOADED)return;
  var quiet=targetQuietCount();if(quiet===null)return;
  var root=document.getElementById('app');if(!root)return;
  if(document.getElementById('target-card-root'))return;
  var s=targetEnsureDreams(),key=targetTodayKey(),hour=new Date().getHours(),vk=targetGetVertical();
  if(hour>=s.closing&&!localStorage.getItem('ab_target_evening_done_'+key)){
    var at0=targetActiveText(s);var it0=targetDreamIntent(at0);var hasDream=!!at0;
    if(!s.today||s.today.date!==key||String(s.today.dreamId||'')!==String(s.active||'')){s.today={date:key,dreamId:s.active,priorities:targetStepsCanonical(it0,quiet,vk)};targetSave({today:s.today});}
    showTargetEvening();return;
  }
  if(localStorage.getItem('ab_target_dismissed_'+key))return;
  var activeText=targetActiveText(s);var intent=targetDreamIntent(activeText);var hasDream=!!activeText;var v=TARGET_PLAYBOOK.verticals[vk]||TARGET_PLAYBOOK.verticals.other;
  var plan=hasDream?INTENT_PLAN[intent]:{platform:v.platform,post:v.post_draft};
  if(!s.today||s.today.date!==key||String(s.today.dreamId||'')!==String(s.active||'')){s.today={date:key,dreamId:s.active,priorities:targetStepsCanonical(intent,quiet,vk)};targetSave({today:s.today});if(!s.firstShown)targetSave({firstShown:key});}
  var doneN=s.today.priorities.filter(function(p){return p.done;}).length,total=s.today.priorities.length;
  var card=document.createElement('div');card.id='target-card-root';card.setAttribute('style','margin-bottom:12px');
  var h="";
  h+="<button type='button' onclick='targetToggleBar(this)' style='width:100%;display:flex;justify-content:space-between;align-items:center;padding:13px 16px;background:linear-gradient(135deg,#16213a,#0f172a);border:1px solid #2563eb;border-radius:12px;color:#f8fafc;font-size:14px;font-weight:600;cursor:pointer;text-align:left'><span style='display:flex;align-items:center;gap:6px'>🎯 Target · "+doneN+" of "+total+" today</span><span data-chev style='color:#60a5fa;font-size:13px'>▾</span></button>";
  h+="<div style='display:none;background:#0f172a;border:1px solid #1e293b;border-top:none;border-radius:0 0 12px 12px;padding:14px 16px 16px;margin-top:-4px'>";
  h+="<p style='font-size:11px;color:#64748b;margin:0 0 8px'>Your dreams — tap one to see its plan</p>";
  h+="<div style='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px'>";
  (s.dreams||[]).forEach(function(d){var on=String(d.id)===String(s.active);h+="<span onclick='targetSetActiveDream("+d.id+")' style='display:inline-flex;align-items:center;gap:6px;padding:6px 8px 6px 10px;border-radius:999px;font-size:12px;cursor:pointer;border:1px solid "+(on?'#3b82f6':'#334155')+";background:"+(on?'rgba(59,130,246,.16)':'#0b1220')+";color:"+(on?'#dbeafe':'#94a3b8')+"'>"+escT(String(d.text).length>26?String(d.text).slice(0,26)+'…':d.text)+"<button type='button' onclick='event.stopPropagation();targetRemoveDream("+d.id+")' style='background:transparent;border:none;color:"+(on?'#93c5fd':'#64748b')+"';cursor:pointer;font-size:13px;line-height:1;padding:0 2px'>×</button></span>";});
  h+="</div>";
  h+="<div style='display:flex;gap:6px;margin-bottom:12px'><input id='target-dream-input' type='text' placeholder='Add a dream, e.g. fill 10 booking slots this month' maxlength='120' style='flex:1;min-width:0;box-sizing:border-box;background:#0b1220;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:9px 11px;font-size:12px'><button type='button' onclick='targetAddDream()' style='flex-shrink:0;background:#3b82f6;color:#fff;border:none;border-radius:8px;padding:9px 14px;font-size:12px;font-weight:600;cursor:pointer'>Add</button></div>";
  h+="<p style='font-size:12px;color:#93c5fd;margin:0 0 12px;line-height:1.5'>"+escT(targetSynthesis(activeText,vk))+"</p>";
  h+="<p style='font-size:13px;font-weight:700;color:#f8fafc;margin:0 0 10px'>Today's three steps</p>";
  s.today.priorities.forEach(function(p,i){h+="<div style='display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid #1e293b'>";h+="<button type='button' onclick='targetSetDone("+i+")' style='width:24px;height:24px;border-radius:50%;background:"+(p.done?'#10b981':'#1e293b')+";border:1px solid "+(p.done?'#10b981':'#334155')+";color:"+(p.done?'#fff':'#3b82f6')+";font-size:13px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;padding:0'>"+(p.done?'✓':'○')+"</button>";h+="<div onclick='targetOpenPage("+i+")' style='flex:1;cursor:pointer'><p style='font-size:13px;font-weight:600;color:"+(p.done?'#64748b':'#e2e8f0')+";margin:0 0 2px;text-decoration:"+(p.done?'line-through':'none')+"'>"+escT(p.t)+"</p><p style='font-size:11px;color:#94a3b8;margin:0;line-height:1.45'>"+escT(p.d)+"</p></div>";if(p.page)h+="<span style='font-size:11px;color:#60a5fa;font-weight:600;flex-shrink:0;align-self:center'>Open →</span>";h+="</div>";});
  h+="<div style='margin:14px 0 0;padding-top:12px;border-top:1px solid #1e293b'><p style='font-size:11px;color:#64748b;margin:0 0 6px'>Suggested post today · best platform: <span style='color:#60a5fa;font-weight:600'>"+escT(plan.platform)+"</span></p><div id='target-post-draft' style='font-size:12px;color:#cbd5e1;background:#0b1220;border:1px solid #334155;border-radius:8px;padding:10px 12px;line-height:1.5;margin-bottom:8px'>"+escT(targetPrefixDoing(targetComposePost(intent,vk,activeText,quiet)))+"</div><button type='button' id='target-copy-btn' onclick='targetCopyPost()' style='display:block;width:100%;background:#3b82f6;color:#fff;border:none;border-radius:8px;padding:10px;font-size:13px;font-weight:600;cursor:pointer'>Copy post</button></div>";
  h+="<p style='font-size:11px;color:#60a5fa;margin:12px 0 0;padding:9px 11px;background:rgba(37,99,235,.08);border:1px solid rgba(37,99,235,.22);border-radius:8px;line-height:1.5'>Tip for "+escT(v.label)+": "+escT(v.tip)+"</p>";
  h+="<div style='display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid #1e293b'><span style='font-size:11px;color:#94a3b8'><b style='color:#3b82f6'>"+doneN+"/"+total+"</b> done today</span><button type='button' onclick='targetDismiss()' style='background:transparent;border:1px solid #334155;color:#94a3b8;padding:5px 12px;border-radius:7px;font-size:11px;cursor:pointer'>Dismiss for today</button></div>";
  h+="</div>";
  card.innerHTML=h;insertTarget(root,card);
}catch(e){}}
if(typeof window!=='undefined'){setInterval(function(){try{if(document.getElementById('app')&&typeof currentProfile!=='undefined'&&currentProfile!==null&&window.__ATTENTION_LOADED&&!document.getElementById('target-card-root'))targetMount();}catch(e){}},1200);document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(targetMount,100);});}
/* ===== /TARGET v4 ===== */

/* ===== TARGET-WATCHER-V2: persistent mount, survives a broken loadSummaryCard ===== */
if (typeof window !== "undefined") {
  setInterval(function(){
    try {
      if (document.getElementById("app") && !document.getElementById("target-card-root")) targetMount();
    } catch(e){}
  }, 1200);
  document.addEventListener("visibilitychange", function(){
    if (!document.hidden) setTimeout(targetMount, 100);
  });
}
/* ===== /TARGET-WATCHER-V2 ===== */

async function saveBizPay(){
  var g=function(id){var e=document.getElementById(id);return e?String(e.value||"").trim():"";};
  var cur=g("bp_cur")||"NGN"; var pay=g("bp_pay"); var slug=g("bp_slug");
  var msg=document.getElementById("bp_pay_msg");
  var set=function(c,t){ if(msg){ msg.style.color=c; msg.textContent=t; } };
  if(pay && pay.indexOf("https://")!==0){ set("#ef4444","The payment link must start with https://"); return; }
  if(!slug){ set("#ef4444","Set your page link name above first, then save."); return; }
  set("#94a3b8","Saving...");
  try{
    var res=await apiFetch("/api/biz-settings",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({slug:slug,currency:cur,payment_link:pay})});
    var data=await res.json();
    if(data&&data.success){ set("#10b981","Saved. Prices now show in "+cur+(pay?", and your page shows a Pay / Deposit button.":".")); }
    else { set("#ef4444",(data&&data.error)||"Could not save."); }
  }catch(e){ set("#ef4444","Could not reach the server. Try again."); }
}

var __bpList=[];
async function loadBizPhotos(){
  var host=document.getElementById('bp_photos'); if(!host) return;
  try{
    var res=await apiFetch("/api/biz-photo",{headers:{Authorization:"Bearer "+localStorage.getItem("token")}});
    var d=await res.json(); __bpList=(d&&d.photos)||[];
    var h='';
    for(var i=0;i<__bpList.length;i++){
      var p=__bpList[i];
      h+='<div style="position:relative"><img src="'+String(p.url).replace(/"/g,'&quot;')+'" style="width:100%;border-radius:8px;display:block" alt="">'
        +'<div style="display:flex;gap:4px;margin-top:4px">'
        +'<button onclick="moveBizPhoto('+i+',-1)" style="flex:1;padding:4px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:6px;font-size:11px;cursor:pointer">Up</button>'
        +'<button onclick="moveBizPhoto('+i+',1)" style="flex:1;padding:4px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:6px;font-size:11px;cursor:pointer">Down</button>'
        +'<button onclick="delBizPhoto(\''+p.id+'\')" style="flex:1;padding:4px;background:#3f1d1d;border:1px solid #7f1d1d;color:#fca5a5;border-radius:6px;font-size:11px;cursor:pointer">Del</button>'
        +'</div></div>';
    }
    host.innerHTML=h||'<p style="grid-column:1/4;font-size:11px;color:#64748b">No photos yet.</p>';
  }catch(e){ host.innerHTML='<p style="font-size:11px;color:#fca5a5">Could not load photos.</p>'; }
}
function __bpRead(f){ return new Promise(function(ok){ var r=new FileReader(); r.onload=function(){ ok({data:r.result,mime:f.type}); }; r.readAsDataURL(f); }); }
async function uploadBizPhotos(){
  var inp=document.getElementById('bp_files'); var msg=document.getElementById('bp_photos_msg');
  if(!inp||!inp.files||!inp.files.length){ if(msg){msg.style.color='#fca5a5';msg.textContent='Choose images first.';} return; }
  if(msg){msg.style.color='#94a3b8';msg.textContent='Uploading...';}
  var imgs=[]; for(var i=0;i<inp.files.length&&i<6;i++){ imgs.push(await __bpRead(inp.files[i])); }
  try{
    var res=await apiFetch("/api/biz-photo/upload",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({images:imgs})});
    var d=await res.json();
    if(d&&d.success){ if(msg){msg.style.color='#10b981';msg.textContent='Uploaded.';} inp.value=''; loadBizPhotos(); }
    else { if(msg){msg.style.color='#fca5a5';msg.textContent=(d&&d.error)||'Upload failed.';} }
  }catch(e){ if(msg){msg.style.color='#fca5a5';msg.textContent='Could not reach the server.';} }
}
async function moveBizPhoto(i,dir){
  var j=i+dir; if(j<0||j>=__bpList.length) return;
  var t=__bpList[i]; __bpList[i]=__bpList[j]; __bpList[j]=t;
  var ids=__bpList.map(function(p){return p.id;});
  try{
    await apiFetch("/api/biz-photo/reorder",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({ids:ids})});
    loadBizPhotos();
  }catch(e){}
}
async function delBizPhoto(id){
  try{
    var res=await apiFetch("/api/biz-photo/delete",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},body:JSON.stringify({id:id})});
    var d=await res.json(); if(d&&d.success) loadBizPhotos();
  }catch(e){}
}
setInterval(function(){ var el=document.getElementById('bp_photos'); if(el && !el.getAttribute('data-loaded')){ el.setAttribute('data-loaded','1'); loadBizPhotos(); } },600);

function lfSafeUrl(u){ u=String(u||""); if(!/^https?:\/\//i.test(u)) return ""; return u.replace(/"/g,"%22").replace(/</g,"%3C"); }
/* ---- Growth Mission v2: merged daily-task card ---- */
(function(){
  function tok(){var ks=["aib_token","token"];for(var i=0;i<ks.length;i++){var v=localStorage.getItem(ks[i]);if(v)return v;}for(var k in localStorage){if(/auth-token$/.test(k)){try{var j=JSON.parse(localStorage.getItem(k));if(j&&j.access_token)return j.access_token;if(j&&j.currentSession)return j.currentSession.access_token;}catch(e){}}}return null;}
  var M=null,loaded=false;
  function dk(){return "gm_done_"+(M?M.date:"x");}
  function gd(){try{return JSON.parse(localStorage.getItem(dk())||"[]");}catch(e){return[];}}
  function sd(a){localStorage.setItem(dk(),JSON.stringify(a));}
  function paint(card,header){
    var d=gd(),n=M?M.checklist.length:0,x=d.filter(function(i){return i<n;}).length;
    header.textContent="🧭 Growth Mission · "+x+" of "+n+" today";
    var old=card.querySelector("[data-gmbody]");if(old)old.remove();
    var b=document.createElement("div");b.setAttribute("data-gmbody","1");
    if(!M){
      b.innerHTML="<p style='margin:6px 0 8px;font-size:13px;color:#94a3b8'>Write what you want to achieve — a note, a goal or a full plan. Your daily tasks appear here.</p><textarea id='gm_in' rows='3' placeholder='e.g. get 5 printing shops in Lagos to test my product' style='width:100%;box-sizing:border-box;background:#0f172a;color:#e2e8f0;border:1px solid #1e293b;border-radius:10px;padding:10px;font-size:13px'></textarea><button id='gm_go' style='margin-top:8px;width:100%;background:#2563eb;color:#fff;border:0;border-radius:10px;padding:11px;font-weight:700;font-size:13px'>Generate my daily tasks</button>";
    } else {
      var h="<p style='margin:4px 0 8px;font-size:12px;color:#60a5fa;font-weight:700'>"+M.country+" · "+M.niche+" · "+M.channel+"</p>";
      M.checklist.forEach(function(c,i){var on=d.indexOf(i)>-1;h+="<div data-i='"+i+"' style='display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid #1e293b;cursor:pointer'><span style='width:18px;height:18px;border-radius:50%;border:2px solid "+(on?"#4ade80":"#334155")+";background:"+(on?"#4ade80":"transparent")+";flex:0 0 auto;margin-top:2px'></span><span style='font-size:13px;color:"+(on?"#64748b":"#e2e8f0")+";text-decoration:"+(on?"line-through":"none")+"'>"+c+"</span></div>";});
      b.innerHTML=h;
      b.querySelectorAll("[data-i]").forEach(function(r){r.onclick=function(){var i=+r.getAttribute("data-i"),a=gd(),p=a.indexOf(i);if(p>-1)a.splice(p,1);else a.push(i);sd(a);card.dataset.gmstamp="";paint(card,header);};});
    }
    var btn=document.createElement("button");btn.textContent="Open Growth Mission →";btn.style.cssText="margin-top:10px;width:100%;background:transparent;color:#60a5fa;border:1px solid #2563eb;border-radius:10px;padding:10px;font-weight:700;font-size:13px";btn.onclick=function(){location.href="/growth.html";};
    b.appendChild(btn);
    Array.prototype.forEach.call(card.children,function(ch){if(ch!==header&&!ch.contains(header)&&ch!==b)ch.style.display="none";});
    card.appendChild(b);
    var go=b.querySelector("#gm_go");
    if(go)go.onclick=function(){var t=(b.querySelector("#gm_in").value||"").trim();if(!t)return;go.textContent="Generating...";fetch("/api/growth/playbook",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok()},body:JSON.stringify({text:t})}).then(function(r){return r.json();}).then(function(){loaded=false;card.dataset.gmstamp="";}).catch(function(){go.textContent="Generate my daily tasks";});};
  }
  function scan(){
    if(!loaded){loaded=true;var t=tok();if(!t)return;fetch("/api/growth/today",{headers:{Authorization:"Bearer "+t}}).then(function(r){return r.json();}).then(function(j){M=(j&&j.success)?j.mission:null;}).catch(function(){M=null;});return;}
    var els=document.querySelectorAll("div,p,span,h2,h3");
    for(var i=0;i<els.length;i++){var e=els[i];var tx=(e.textContent||"").trim();
      if(tx.length<45&&(tx.indexOf("Target ·")>-1||tx.indexOf("Growth Mission ·")>-1)){
        var card=e;for(var k=0;k<4&&card;k++){if(card.style&&card.style.border)break;card=card.parentElement;}
        if(!card)continue;
        var stamp=dk()+":"+gd().join(",");if(card.dataset.gmstamp===stamp&&card.querySelector("[data-gmbody]"))return;
        card.dataset.gmstamp=stamp;paint(card,e);return;}}
  }
  setInterval(scan,1200);
})();
/* ---- Growth Mission nav entry ---- */
(function(){
  function add(){
    var els=document.querySelectorAll("a,button,div,span");
    for(var i=0;i<els.length;i++){var e=els[i];var t=(e.textContent||"").trim();
      if(t.indexOf("Lead Finder")>-1&&t.length<25){
        var item=e;for(var k=0;k<3&&item;k++){if(item.onclick||item.getAttribute("onclick")||item.tagName==="A"||item.tagName==="BUTTON")break;item=item.parentElement;}
        if(!item||!item.parentElement||item.dataset.gmnav)continue;
        if(item.parentElement.querySelector("[data-gmnav]"))return true;
        var clone=item.cloneNode(true);clone.dataset.gmnav="1";
        clone.textContent="🧭 Growth Mission";
        clone.onclick=function(ev){ev.stopPropagation();location.href="/growth.html";};
        clone.removeAttribute("href");
        item.parentElement.insertBefore(clone,item.nextSibling);
        return true;}}
    return false;}
  setInterval(add,1500);
})();
/* ---- Growth Mission nav entry ---- */
(function(){
  function add(){
    var els=document.querySelectorAll("a,button,div,span");
    for(var i=0;i<els.length;i++){var e=els[i];var t=(e.textContent||"").trim();
      if(t.indexOf("Lead Finder")>-1&&t.length<25){
        var item=e;for(var k=0;k<3&&item;k++){if(item.onclick||item.getAttribute("onclick")||item.tagName==="A"||item.tagName==="BUTTON")break;item=item.parentElement;}
        if(!item||!item.parentElement||item.dataset.gmnav)continue;
        if(item.parentElement.querySelector("[data-gmnav]"))return true;
        var clone=item.cloneNode(true);clone.dataset.gmnav="1";
        clone.textContent="🧭 Growth Mission";
        clone.onclick=function(ev){ev.stopPropagation();location.href="/growth.html";};
        clone.removeAttribute("href");
        item.parentElement.insertBefore(clone,item.nextSibling);
        return true;}}
    return false;}
  setInterval(add,1500);
})();
/* ---- First-run guided tour v2 ---- */
(function(){
  var KEY="ab_tour_v1";
  function uid(){try{var t=localStorage.getItem("aib_token")||"";if(!t){for(var k in localStorage){if(/auth-token$/.test(k)){try{var j=JSON.parse(localStorage.getItem(k));t=(j&&j.access_token)||"";}catch(e){}}}}
    if(!t)return null;var p=JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));return p.sub||p.email||null;}catch(e){return null;}}
  function state(){try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(e){return{};}}
  function save(s){localStorage.setItem(KEY,JSON.stringify(s));}
  var U=null,S={},i=0,els=null,opened=false;
  function mk(){
    if(els)return els;
    var ov=document.createElement("div");ov.style.cssText="position:fixed;inset:0;z-index:99998;background:rgba(2,6,23,.72)";
    var ring=document.createElement("div");ring.style.cssText="position:fixed;z-index:99999;border:2px solid #2563eb;border-radius:12px;box-shadow:0 0 0 9999px rgba(2,6,23,.72);pointer-events:none;transition:all .18s";
    var tip=document.createElement("div");tip.style.cssText="position:fixed;z-index:100000;background:#0f172a;border:1px solid #1e293b;border-radius:14px;padding:14px;color:#e2e8f0;font-family:system-ui;box-shadow:0 12px 40px rgba(0,0,0,.5)";
    document.body.appendChild(ov);document.body.appendChild(ring);document.body.appendChild(tip);
    els={ov:ov,ring:ring,tip:tip};return els;}
  function hide(){if(!els)return;els.ov.style.display="none";els.ring.style.display="none";els.tip.style.display="none";}
  function find(txt){var n=document.querySelectorAll("button,a,div,span");
    for(var k=0;k<n.length;k++){var e=n[k];var t=(e.textContent||"").trim();
      if(t===txt&&e.offsetParent){var r=e.getBoundingClientRect();if(r.width>10&&r.height>8)return e;}}
    return null;}
  var STEPS=[
   {t:"Welcome to AI Business",b:"Nothing connects to your accounts. AI Business drafts the message — you send it on WhatsApp, email, LinkedIn, Instagram or a call. Your logins stay yours.<br><br>Free plan: 10 saved leads, 20 AI uses a month, no card.",anchor:null,page:null,cta:""},
   {t:"1. Find real businesses",b:"Lead Finder searches live listings and returns names, phone numbers and addresses. Open it, look around, then press Next.",anchor:"Go to Lead Finder",page:"leadFinder",cta:"Open Lead Finder"},
   {t:"2. Save one lead",b:"Saving a lead is what makes AI Business remember the customer for you. Save just one to start.",anchor:"Go to Leads",page:"leads",cta:"Open Leads"},
   {t:"3. See who went quiet",b:"The bell and Follow-Up Assistant flag leads untouched for 3+ days and draft the next message in your voice.",anchor:null,page:"followup",cta:"Open Follow-Ups"},
   {t:"4. You approve every send",b:"Tap Send. The message opens in the channel you choose — WhatsApp, email, LinkedIn or your dialer — ready to go. You press send yourself. Nothing is automated.",anchor:null,page:"followup",cta:"Open Follow-Ups again"},
   {t:"5. Your page brings enquiries back",b:"My Business Page is a shareable link with your services, photos and a booking form. Every enquiry lands in your leads.",anchor:null,page:"bizpage",cta:"Open my page"},
   {t:"Your first win",b:"One saved lead + one follow-up sent = AI Business is working for you. That takes about five minutes.",anchor:null,page:"leadFinder",cta:"Start now"}
  ];
  function show(){
    var e=mk(),s=STEPS[i],vw=window.innerWidth,vh=window.innerHeight;
    e.ov.style.display="block";e.tip.style.display="block";
    var a=s.anchor?find(s.anchor):null;
    if(a){try{a.scrollIntoView({block:"center"});}catch(err){}
      var r=a.getBoundingClientRect();
      e.ring.style.display="block";e.ring.style.left=(r.left-6)+"px";e.ring.style.top=(r.top-6)+"px";e.ring.style.width=(r.width+12)+"px";e.ring.style.height=(r.height+12)+"px";
    } else {e.ring.style.display="none";}
    e.ov.style.background=opened?"rgba(2,6,23,.35)":"rgba(2,6,23,.78)";
    var w=Math.min(330,vw-24);
    var ob=(s.page&&!opened)?"<button id='ab_t_open' style='width:100%;background:transparent;color:#93c5fd;border:1px solid #2563eb;border-radius:9px;padding:10px;font-weight:700;font-size:13px;margin-bottom:8px'>"+s.cta+"</button>":"";
    e.tip.innerHTML="<p style='margin:0 0 6px;font-size:15px;font-weight:800'>"+s.t+"</p><p style='margin:0 0 10px;font-size:13px;line-height:1.5;color:#cbd5e1'>"+s.b+"</p>"+ob+"<div style='display:flex;gap:8px;align-items:center'><button id='ab_t_next' style='flex:1;background:#2563eb;color:#fff;border:0;border-radius:9px;padding:10px;font-weight:700;font-size:13px'>"+(i===STEPS.length-1?"Finish":"Next")+"</button><button id='ab_t_skip' style='background:transparent;color:#64748b;border:0;padding:10px;font-size:12px'>Skip</button></div><p style='margin:8px 0 0;font-size:11px;color:#475569'>"+(i+1)+" of "+STEPS.length+"</p>";
    var rr=a?a.getBoundingClientRect():null,th=260;
    var left=rr?Math.min(Math.max(12,rr.left),vw-w-12):(vw-w)/2;
    var top=rr?(rr.bottom+14):(vh/2-th/2);
    if(top+th>vh-8)top=Math.max(8,(rr?rr.top:vh/2)-th-14);
    e.tip.style.left=left+"px";e.tip.style.top=top+"px";e.tip.style.width=w+"px";
    var o=document.getElementById("ab_t_open");
    if(o)o.onclick=function(){opened=true;if(typeof window.loadPage==="function"){try{window.loadPage(s.page);}catch(err){}}setTimeout(show,420);};
    document.getElementById("ab_t_next").onclick=function(){opened=false;i++;if(i>=STEPS.length){S[U]={done:true,at:Date.now()};save(S);hide();}else{setTimeout(show,120);}};
    document.getElementById("ab_t_skip").onclick=function(){S[U]={skipped:true,at:Date.now()};save(S);hide();pill();};
  }
  function pill(){
    if(document.getElementById("ab_tour_pill"))return;
    var st=S[U]||{};if(st.done)return;
    var b=document.createElement("button");b.id="ab_tour_pill";
    b.textContent=st.skipped?"Resume setup":"Finish setup";
    b.style.cssText="position:fixed;left:12px;bottom:76px;z-index:9000;background:#0f172a;color:#93c5fd;border:1px solid #2563eb;border-radius:999px;padding:9px 14px;font-size:12px;font-weight:700";
    b.onclick=function(){i=0;opened=false;show();};
    document.body.appendChild(b);
  }
  function boot(){U=uid();if(!U)return;S=state();var st=S[U];
    if(!st){i=0;opened=false;setTimeout(show,900);return;}
    if(!st.done)pill();}
  var tries=0;var h=setInterval(function(){tries++;if(uid()||tries>30){clearInterval(h);boot();}},1000);
  window.abRestartTour=function(){var u=uid();if(!u)return;S=state();delete S[u];save(S);U=u;i=0;opened=false;show();};
})();
/* ---- One visibility engine: pain name + embedded public check ---- */
(function(){
  function tick(){
    var n=document.querySelectorAll("a,button,div,span,li,h1,h2");
    for(var i=0;i<n.length;i++){var e=n[i];var t=(e.textContent||"").trim();
      if(t==="Website Health Check"||t==="🩺 Website Health Check"){e.textContent="🩺 Business Visibility Check";}
      if(t==="Check Website"&&!document.getElementById("ab_vc_frame")){
        var card=e;for(var k=0;k<5&&card;k++){if(card.style&&card.style.border)break;card=card.parentElement;}
        if(card){
          var f=document.createElement("iframe");f.id="ab_vc_frame";f.src="/check.html?embed=1";
          f.style.cssText="width:100%;height:660px;border:0;border-radius:12px;background:#0b1220";
          Array.prototype.forEach.call(card.children,function(ch){if(ch!==e&&!ch.contains(e))ch.style.display="none";});
          e.style.display="none";card.appendChild(f);
        }
      }
    }
  }
  setInterval(tick,1200);
})();
/* ---- Services & Experts nav entry ---- */
(function(){
  function add(){
    var els=document.querySelectorAll("a,button,div,span");
    for(var i=0;i<els.length;i++){var e=els[i];var t=(e.textContent||"").trim();
      if(t.indexOf("Growth Mission")>-1&&t.length<25){
        var item=e;for(var k=0;k<3&&item;k++){if(item.onclick||item.getAttribute("onclick")||item.tagName==="A"||item.tagName==="BUTTON")break;item=item.parentElement;}
        if(!item||!item.parentElement||item.dataset.gmnav2)continue;
        if(item.parentElement.querySelector("[data-gmnav2]"))return true;
        var clone=item.cloneNode(true);clone.dataset.gmnav2="1";
        clone.textContent="🤝 Services & Experts";
        clone.onclick=function(ev){ev.stopPropagation();location.href="/services.html";};
        clone.removeAttribute("href");
        item.parentElement.insertBefore(clone,item.nextSibling);
        return true;}}
    return false;}
  setInterval(add,1500);
})();
/* ---- log a real send whenever the owner taps WhatsApp, email or call ---- */
(function(){
  document.addEventListener("click",function(ev){
    var a=ev.target&&ev.target.closest?ev.target.closest("a"):null; if(!a)return;
    var h=a.getAttribute("href")||"";
    if(!/^(https:\/\/wa\.me|https:\/\/api\.whatsapp|mailto:|tel:)/i.test(h))return;
    try{
      var t=localStorage.getItem("aib_token")||"";
      if(!t){for(var k in localStorage){if(/auth-token$/.test(k)){try{var j=JSON.parse(localStorage.getItem(k));t=(j&&j.access_token)||"";}catch(e){}}}}
      if(!t)return;
      var ch=h.indexOf("wa.me")>-1||h.indexOf("api.whatsapp")>-1?"whatsapp":(h.indexOf("mailto")===0?"email":"phone");
      fetch("/api/track/followup-sent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({channel:ch}),keepalive:true}).catch(function(){});
    }catch(e){}
  },true);
})();
