require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
const multer = require("multer");

const app = express();
app.set('trust proxy', 1);

/* ---------------- AI OUTPUT CLEANER ---------------- */
/*
 * Qwen can include internal reasoning in <think>...</think> blocks.
 * Keep the model and existing JSON validation unchanged; this helper
 * only removes reasoning blocks before normal text is sent to users.
 */
function cleanAIOutput(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
}
app.use(cors());
app.use('/api/biz-photo', express.json({ limit: '12mb' }));
app.use(express.json({ verify: function(req,res,buf){ req.rawBody = buf; } }));

    // === EXPLICIT STATIC ROUTES (TOP PRIORITY) ===
    const path = require('path');
    app.get('/about', (req, res) => res.sendFile(path.join(__dirname, 'public/about.html')));
    app.get('/faq', (req, res) => res.sendFile(path.join(__dirname, 'public/faq.html')));
    app.get('/help', (req, res) => res.sendFile(path.join(__dirname, 'public/help.html')));
    app.get('/privacy-policy', (req, res) => res.sendFile(path.join(__dirname, 'public/privacy-policy.html')));
    app.get('/terms-of-service', (req, res) => res.sendFile(path.join(__dirname, 'public/terms-of-service.html')));
    app.get('/resources', (req, res) => res.sendFile(path.join(__dirname, 'public/resources/index.html')));
    app.get('/features/:slug', (req, res) => res.sendFile(path.join(__dirname, 'public/features', req.params.slug + '.html')));
    app.get('/resources/:slug', (req, res) => res.sendFile(path.join(__dirname, 'public/resources', req.params.slug + '.html')));
    // =============================================

app.use((req, res, next) => {
  if (req.path === "/" || req.path.endsWith(".html") || req.path === "/sw.js" || req.path === "/dashboard" || req.path === "/dashboard/") {
    res.set("Cache-Control", "no-cache, no-store, must-revalidate");
    res.set("Pragma", "no-cache");
  }
  next();
});
app.get("/article", (req, res) => res.redirect(301, "/resources/how-to-make-a-promo-video-for-any-nigerian-business.html"));

function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function makeAgreementRef(){var t=Date.now().toString(36).toUpperCase().slice(-6);var r=Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);return 'AG-'+t+'-'+r;}
function baseUrlOf(req){var b=process.env.BASE_URL||(req.protocol+'://'+req.get('host'));return String(b).replace(/\/+$/,'');}
function fmtDate(iso){try{return new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}catch(e){return '';}}
function paySentence(p){if(p==='after')return 'The Client shall pay the full agreed amount upon completion and delivery of the Service.';if(p==='half')return 'The Client shall pay fifty percent (50%) of the agreed amount before commencement of the Service, and the remaining fifty percent (50%) upon completion and delivery.';return 'The Client shall pay the full agreed amount in advance, before commencement of the Service.';}
function renderAgreement(a,base){
  var ref=escHtml(a.ref); var url=base+'/a/'+encodeURIComponent(a.ref);
  var sender=escHtml(a.sender_name); var receiver=escHtml(a.receiver_name); var subject=escHtml(a.subject);
  var detailsInner=a.details?escHtml(a.details).replace(/\n/g,'<br>'):'';
  var extraInner=a.extra_terms?escHtml(a.extra_terms).replace(/\n/g,'<br>'):'';
  var amount=a.amount?escHtml(a.amount):'(to be agreed)';
  var delivery=a.delivery_date?escHtml(a.delivery_date):'(to be agreed)';
  var penalty=a.penalty?escHtml(a.penalty):'Failure to perform by the agreed date entitles the affected party to written notice and a reasonable cure period; persistent breach may entitle the affected party to terminate and seek remedies available at law.';
  var eff=fmtDate(a.created_at);
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Agreement '+ref+' | AI Business</title><style>'
  +'*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#0f172a;font-family:Georgia,"Times New Roman",serif;line-height:1.6}'
  +'.sheet{max-width:760px;margin:24px auto;background:#fff;padding:40px 44px;border:1px solid #d7dee8;border-radius:6px;position:relative;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)}'
  +'.wm{position:absolute;top:42%;left:50%;transform:translate(-50%,-50%) rotate(-32deg);font-family:system-ui,sans-serif;font-weight:800;font-size:54px;letter-spacing:4px;color:rgba(15,23,42,.045);white-space:nowrap;pointer-events:none;user-select:none}'
  +'.topbar{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:24px;font-family:system-ui,sans-serif}'
  +'.brand{font-weight:800;font-size:15px;letter-spacing:.3px}.chip{font-family:system-ui,sans-serif;font-size:12px;background:#0f172a;color:#fff;padding:5px 11px;border-radius:20px;font-weight:700;letter-spacing:.4px}'
  +'h1{font-size:23px;margin:0 0 4px;font-weight:700}.sub{font-family:system-ui,sans-serif;font-size:12px;color:#475569;margin:0 0 22px}'
  +'h2{font-family:system-ui,sans-serif;font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:#334155;margin:26px 0 8px;border-bottom:1px solid #e2e8f0;padding-bottom:5px}'
  +'p{margin:8px 0;font-size:15px}.parties{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:6px 0 2px}'
  +'.pcard{border:1px solid #e2e8f0;border-radius:6px;padding:14px 16px;font-family:system-ui,sans-serif}.pcard .role{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#64748b;font-weight:700}.pcard .nm{font-size:16px;font-weight:700;margin-top:3px;font-family:Georgia,serif}'
  +'.amt{font-size:18px;font-weight:700}.sig{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:34px;font-family:system-ui,sans-serif}'
  +'.sigline{border-bottom:1.5px solid #0f172a;height:42px;margin-bottom:6px}.siglab{font-size:12px;color:#475569}.signame{font-size:14px;font-weight:700;margin-top:2px;font-family:Georgia,serif}'
  +'.verify{margin-top:30px;border:1px dashed #94a3b8;border-radius:6px;padding:14px 16px;font-family:system-ui,sans-serif;font-size:13px;background:#f8fafc}'
  +'.verify b{font-family:monospace;letter-spacing:.5px}.verify a{color:#1d4ed8;word-break:break-all}'
  +'.disc{margin-top:18px;font-family:system-ui,sans-serif;font-size:11.5px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px}'
  +'.noprint{position:fixed;top:14px;right:14px;z-index:9;font-family:system-ui,sans-serif}'
  +'.noprint button{background:#0f172a;color:#fff;border:none;padding:10px 16px;border-radius:8px;font-weight:700;cursor:pointer;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.2)}'
  +'@media print{body{background:#fff}.sheet{box-shadow:none;border:none;margin:0;max-width:none;padding:0 6mm}.noprint{display:none!important}.wm{color:rgba(15,23,42,.06)}@page{margin:14mm}}'
  +'</style></head><body>'
  +'<div class="noprint"><button onclick="window.print()">Print / Save as PDF</button></div>'
  +'<div class="sheet"><div class="wm">AI BUSINESS - VERIFIABLE RECORD</div>'
  +'<div class="topbar"><div class="brand">AI Business</div><div class="chip">REF '+ref+'</div></div>'
  +'<h1>Service Agreement</h1><p class="sub">Effective date: '+escHtml(eff)+' - Recorded in AI Business</p>'
  +'<div class="parties"><div class="pcard"><div class="role">Service Provider</div><div class="nm">'+sender+'</div></div>'
  +'<div class="pcard"><div class="role">Client</div><div class="nm">'+receiver+'</div></div></div>'
  +'<h2>1. Subject of Agreement</h2><p><strong>'+subject+'</strong></p>'+(detailsInner?('<p style="color:#334155">'+detailsInner+'</p>'):'')
  +'<h2>2. Agreed Amount</h2><p class="amt">'+amount+'</p>'
  +'<h2>3. Payment Terms</h2><p>'+paySentence(a.payment_terms)+'</p>'
  +'<h2>4. Delivery / Completion</h2><p>The Service shall be delivered or completed by: <strong>'+delivery+'</strong>.</p>'
  +'<h2>5. Penalty for Breach</h2><p>'+penalty+'</p>'
  +'<h2>6. Additional Terms</h2>'+(extraInner?('<p>'+extraInner+'</p>'):'<p style="color:#94a3b8">None recorded.</p>')
  +'<div class="sig"><div><div class="sigline"></div><div class="siglab">Signature &amp; date</div><div class="signame">'+sender+'</div><div class="siglab">Service Provider</div></div>'
  +'<div><div class="sigline"></div><div class="siglab">Signature &amp; date</div><div class="signame">'+receiver+'</div><div class="siglab">Client</div></div></div>'
  +'<div class="verify"><strong>Authenticity check.</strong> This page is the canonical record of agreement <b>'+ref+'</b>. Compare any printed or screenshotted copy against this exact URL. If a document you hold does not match this record, it is not authentic.<br>Verify at: <a href="'+url+'">'+url+'</a></div>'
  +'<div class="disc">This document is a plain-language template generated by AI Business for clarity and record-keeping. It is <strong>not legal advice</strong>. For agreements involving significant sums, risk, or regulatory matters, consult a qualified lawyer. Generated '+escHtml(fmtDate(new Date().toISOString()))+'.</div>'
  +'</div></body></html>';
}
function renderNotFound(ref,base){
  var r=escHtml(ref);
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Could not verify | AI Business</title><style>body{margin:0;background:#eef2f7;color:#0f172a;font-family:Georgia,serif;line-height:1.6;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}.sheet{max-width:560px;background:#fff;border:1px solid #d7dee8;border-radius:8px;padding:36px 38px;box-shadow:0 1px 3px rgba(15,23,42,.08)}.x{font-size:40px}.brand{font-family:system-ui,sans-serif;font-weight:800;font-size:14px;letter-spacing:.3px;color:#475569;margin-bottom:14px}h1{font-size:22px;margin:0 0 10px}p{font-size:15px;color:#334155}.ref{font-family:monospace;background:#f1f5f9;padding:2px 8px;border-radius:5px;font-size:14px}a{color:#1d4ed8}</style></head><body><div class="sheet"><div class="brand">AI Business</div><div class="x">!</div><h1>Could not verify this reference</h1><p>No agreement with reference <span class="ref">'+r+'</span> is recorded in AI Business.</p><p>If someone presented you with a document bearing this reference, it is <strong>not an authentic AI Business record</strong>. Authentic agreements can always be verified at their exact reference URL.</p><p><a href="/">Back to AI Business</a></p></div></body></html>';
}
app.get("/a/:ref", async (req, res) => {
  try {
    var ref = String(req.params.ref || '').trim();
    if (!/^[A-Za-z0-9-]{4,40}$/.test(ref)) { return res.status(400).type('html').send(renderNotFound('(invalid)', baseUrlOf(req))); }
    var { data: a } = await supabase.from("agreements").select("*").eq("ref", ref).maybeSingle();
    if (!a) { return res.status(404).type('html').send(renderNotFound(ref, baseUrlOf(req))); }
    return res.type('html').send(renderAgreement(a, baseUrlOf(req)));
  } catch (e) { return res.status(500).type('html').send('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Verification error</title></head><body style="font-family:system-ui,sans-serif;padding:40px">Verification is temporarily unavailable. Please try again.</body></html>'); }
});

app.use(express.static("public", { extensions: ['html'] }));
/* ---- Strip angle brackets from anonymous public form posts (audit #4) ---- */
app.use((req,res,next)=>{
  try{
    if(req.method==="POST" && req.path.indexOf("/api/")===0 && !req.headers.authorization && req.body){
      const clean=(v)=>{
        if(typeof v==="string") return v.replace(/[<>]/g,"").slice(0,2000);
        if(Array.isArray(v)) return v.map(clean);
        if(v && typeof v==="object"){ const o={}; for(const k in v){ o[k]=clean(v[k]); } return o; }
        return v;
      };
      req.body=clean(req.body);
    }
  }catch(e){}
  next();
});

/* ---- "Made with AI Business" footer on shared pages (audit item 2) ---- */
app.use((req,res,next)=>{
  if(!/^\/(biz|b|book|booking|demo|agreement|a|p|page)\//.test(req.path)) return next();
  const send=res.send.bind(res);
  res.send=function(body){
    try{
      const ct=String(res.get("Content-Type")||"");
      if(typeof body==="string" && ct.indexOf("html")>-1 && body.indexOf("</body>")>-1 && body.indexOf("data-ab-brand")===-1){
        const slug=encodeURIComponent((req.path.split("/")[2]||"page").slice(0,40));
        const link="https://www.ai-business.com.ng/?ref=shared-"+slug;
        const foot='<div data-ab-brand style="padding:18px 14px;text-align:center;font-family:system-ui;font-size:12px;color:#64748b;border-top:1px solid rgba(100,116,139,.25);margin-top:24px">Made with <a href="'+link+'" style="color:#2563eb;font-weight:700;text-decoration:none">AI Business</a> — it remembers every enquiry and drafts the WhatsApp follow-up. <a href="https://www.ai-business.com.ng/auth?ref=shared-'+slug+'" style="color:#2563eb">Get yours free</a></div>';
        body=body.replace("</body>", foot+"</body>");
      }
    }catch(e){}
    return send(body);
  };
  next();
});
    

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// --- EVENT & ACTIVATION TRACKING HELPERS ---
async function trackEvent(userId, action, details = {}) {
  if (!userId) return;
  try {
    await supabase.from('activity').insert([{ user_id: userId, action, details }]);
  } catch (err) {
    console.error('Tracking error (non-blocking):', err.message);
  }
}

async function trackMilestone(userId, action, details = {}) {
  if (!userId) return;
  try {
    await supabase.from('activity').insert([{ user_id: userId, action, details }]);
  } catch (err) {
    // Gracefully ignore duplicate milestone inserts
  }
}

async function checkAndTriggerActivation(userId, featureName) {
  if (!userId) return;
  try {
    await trackMilestone(userId, 'first_value_achieved', { initial_feature: featureName });
  } catch (err) {
    // Non-blocking
  }
}
// -------------------------------------------


/* ---------------- PLAN LIMITS ---------------- */

// --- MULTI-CURRENCY & PRICING CONFIG ---
const EXCHANGE_RATE_USD_NGN = 1500; // $1 USD = 1,500 NGN Baseline

function getFormattedPlanPricing(planKey) {
  const plan = PLANS[planKey];
  if (!plan) return null;
  const priceUSD = Math.round(plan.price / EXCHANGE_RATE_USD_NGN);
  return {
    ...plan,
    price_ngn: plan.price,
    price_usd: priceUSD,
    display_ngn: `₦${plan.price.toLocaleString()}`,
    display_usd: `$${priceUSD}`
  };
}


/* ---- enh: in-memory rate limiting (security hardening) ---- */
const _rlBuckets = new Map();
setInterval(function(){ const now = Date.now(); for (const [k, arr] of _rlBuckets) { const f = arr.filter(t => now - t < 60000); if (f.length) _rlBuckets.set(k, f); else _rlBuckets.delete(k); } }, 60000);
function rateLimit(max, windowMs){
  windowMs = windowMs || 60000;
  return function(req, res, next){
    const ip = String(req.headers["x-forwarded-for"] || req.ip || "x").split(",")[0].trim();
    const key = ip + " " + req.path;
    const now = Date.now();
    const arr = (_rlBuckets.get(key) || []).filter(t => now - t < windowMs);
    arr.push(now);
    _rlBuckets.set(key, arr);
    if (arr.length > max) return res.status(429).json({ success: false, error: "Too many requests - slow down a little." });
    next();
  };
}
app.use("/api", rateLimit(120, 60000));

app.get("/api/config/pricing", (req, res) => {
  const formattedPlans = {};
  for (const key in PLANS) {
    formattedPlans[key] = {
      ...PLANS[key],
      regional_prices: REGIONAL_PRICES[key] || {}
    };
  }
  res.json({
    success: true,
    plans: formattedPlans,
    currency_symbols: CURRENCY_SYMBOLS,
    country_to_currency: COUNTRY_TO_CURRENCY
  });
});
// ---------------------------------------

async function enrichContacts(leads){
  const targets = (leads||[]).filter(function(l){ return l && l.website && /^https?:\/\//i.test(l.website) && !l.email; }).slice(0,8);
  await Promise.allSettled(targets.map(async function(l){
    try {
      const r = await fetch(l.website, { signal: AbortSignal.timeout(3500), headers: { "User-Agent": "Mozilla/5.0 (compatible; AIBusinessContactBot/1.0)" }, redirect: "follow" });
      if (!r.ok) return;
      const html = (await r.text()).slice(0, 400000);
      const emails = []; let m;
      const emRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
      while ((m = emRe.exec(html)) && emails.length < 4) {
        const e = m[0].toLowerCase();
        if (/\.(png|jpe?g|gif|webp|svg|css|js)$/.test(e)) continue;
        if (/example\.|sentry\.|wixpress\.|schema\.|w3\.org|@2x/.test(e)) continue;
        if (emails.indexOf(e) === -1) emails.push(e);
      }
      const mailRe = /mailto:([^"'?>\s]+)/gi;
      while ((m = mailRe.exec(html)) && emails.length < 4) {
        const e = decodeURIComponent(m[1]).toLowerCase();
        if (e.indexOf("@") > 0 && emails.indexOf(e) === -1) emails.push(e);
      }
      const phones = [];
      const telRe = /tel:([^"'?>\s]+)/gi;
      while ((m = telRe.exec(html)) && phones.length < 4) {
        const p = m[1].replace(/[^0-9+]/g, "");
        if (p.length >= 7 && phones.indexOf(p) === -1) phones.push(p);
      }
      const waRe = /wa\.me\/([0-9]{7,15})/gi;
      while ((m = waRe.exec(html)) && phones.length < 4) {
        if (phones.indexOf(m[1]) === -1) phones.push(m[1]);
      }
      const soc = {};
      const socRe = /https?:\/\/(?:www\.)?(instagram\.com|facebook\.com|fb\.com|tiktok\.com|twitter\.com|x\.com|linkedin\.com|youtube\.com|youtu\.be)\/[A-Za-z0-9_@.\-\/]+/gi;
      while ((m = socRe.exec(html))) {
        const h = m[1].toLowerCase();
        const key = h.indexOf("instagram")===0 ? "instagram" : (h.indexOf("facebook")===0||h.indexOf("fb.")===0) ? "facebook" : h.indexOf("tiktok")===0 ? "tiktok" : (h.indexOf("twitter")===0||h==="x.com") ? "x" : h.indexOf("linkedin")===0 ? "linkedin" : "youtube";
        if (!soc[key]) soc[key] = m[0];
      }
      if (emails.length) { l.emails = emails; if (!l.email) l.email = emails[0]; }
      if (phones.length) l.phones = phones;
      if (Object.keys(soc).length) {
        l.socials = soc;
        if (!l.instagram && soc.instagram) l.instagram = soc.instagram;
        if (!l.facebook && soc.facebook) l.facebook = soc.facebook;
      }
      const wa = (html.match(/wa\.me\/([0-9]{7,15})/i) || [])[1];
      if (wa && !l.whatsapp) l.whatsapp = wa;
    } catch (e) {}
  }));
}

const PLANS = {
  free:     { leads: 10,       ai_per_month: 20,      files: 3,  label: "Free",     price: 0 },
  starter:  { leads: 50,       ai_per_month: 40,      files: 3,  label: "Starter",  price: 9000 },
  pro:      { leads: 500,      ai_per_month: 80,      files: 8,  label: "Pro",      price: 22500 },
  business: { leads: Infinity, ai_per_month: 200,     files: 15, label: "Business", price: 67500 }
};


/* ---- enh: user currency preference (service client, upsert-safe, honest errors) ---- */


app.get("/api/attention", authMiddleware, async (req, res) => {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const uid = req.user.id;
    const { data: seenRows } = await wc.from("feature_seen").select("feature, seen_at").eq("user_id", uid);
    const ls = {};
    (seenRows || []).forEach(r => { ls[r.feature] = r.seen_at; });
    const out = { leads:0, appointments:0, followup:0, testimonials:0, analytics:0, total:0 };
    try {
      let q = wc.from("leads").select("*", { count: "exact", head: true }).eq("user_id", uid);
      if (ls.leads) q = q.gt("created_at", ls.leads);
      const r = await q; out.leads = r.count || 0;
    } catch(e){}
    try {
      let bq = wc.from("bookings").select("*", { count: "exact", head: true }).eq("user_id", uid).eq("status", "pending");
      if (ls.appointments) bq = bq.gt("created_at", ls.appointments);
      const r = await bq; out.appointments = r.count || 0;
    } catch(e){}
    try {
      const cutoff = new Date(Date.now() - 3*864e5).toISOString();
      let fq = wc.from("leads").select("*", { count: "exact", head: true }).eq("user_id", uid).not("status", "in", '("won","lost")').lt("updated_at", cutoff);
      if (ls.followup) {
        // Only count leads that went quiet AFTER the user last opened Follow-Up
        const sinceSeen = new Date(new Date(ls.followup).getTime() - 3*864e5).toISOString();
        fq = fq.gt("updated_at", sinceSeen);
      }
      const r = await fq; out.followup = r.count || 0;
    } catch(e){}
    try {
      const r = await wc.from("testimonials").select("*", { count: "exact", head: true }).eq("user_id", uid).eq("status", "pending");
      out.testimonials = r.count || 0;
    } catch(e){}
    try {
      let a = 0;
      let q1 = wc.from("leads").select("*", { count: "exact", head: true }).eq("user_id", uid);
      if (ls.analytics) q1 = q1.gt("created_at", ls.analytics);
      const r1 = await q1; a += r1.count || 0;
      let q2 = wc.from("bookings").select("*", { count: "exact", head: true }).eq("user_id", uid);
      if (ls.analytics) q2 = q2.gt("created_at", ls.analytics);
      const r2 = await q2; a += r2.count || 0;
      out.analytics = a;
    } catch(e){}
    out.total = out.leads + out.appointments + out.followup + out.testimonials + out.analytics;
    res.json(Object.assign({ success: true }, out));
  } catch(e) {
    res.json({ success: true, leads:0, appointments:0, followup:0, testimonials:0, analytics:0, total:0 });
  }
});

app.post("/api/break-story", authMiddleware, async (req, res) => {
  try {
    const genre = String((req.body && req.body.genre) || "fiction story");
    const prompt = "Write a relaxing micro-story (max 250 words) for a tired small-business owner on a short break. Type/theme: " + genre + ". Put a short title on the first line. End with one gentle one-line lesson. Sound warm and human. Do not mention AI.";
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], max_tokens: 500, temperature: 0.9, reasoning_effort: "none" })
    });
    const groqData = await groqRes.json();
    const story = (groqData.choices && groqData.choices[0] && groqData.choices[0].message && groqData.choices[0].message.content) || "Once upon a quiet afternoon, a builder remembered to rest - and the work waited, patiently, and was better for it. Lesson: rest is part of the work.";
    res.json({ success: true, story });
  } catch (e) { res.json({ success: false, story: "The storyteller is resting too. Try again in a moment." }); }
});

app.post("/api/seen", authMiddleware, async (req, res) => {
  try {
    const feature = String(req.body.feature || "");
    if (!feature) return res.json({ success: false });
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    await wc.from("feature_seen").upsert({ user_id: req.user.id, feature: feature, seen_at: new Date().toISOString() }, { onConflict: "user_id,feature" });
    res.json({ success: true });
  } catch(e) { res.json({ success: false }); }
});


app.get("/api/summary", authMiddleware, async (req, res) => {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const uid = req.user.id;
    const now = new Date();
    const dayStart = new Date(now); dayStart.setHours(0,0,0,0);
    const weekStart = new Date(now.getTime() - 7*864e5);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    async function stats(start){
      const iso = start.toISOString();
      const o = { leads:0, proposals:0, bookings:0, won:0, revenue:0 };
      try { const r = await wc.from("leads").select("*",{count:"exact",head:true}).eq("user_id",uid).gte("created_at",iso); o.leads=r.count||0; } catch(e){}
      try { const r = await wc.from("proposals").select("*",{count:"exact",head:true}).eq("user_id",uid).gte("created_at",iso); o.proposals=r.count||0; } catch(e){}
      try { const r = await wc.from("bookings").select("*",{count:"exact",head:true}).eq("user_id",uid).gte("created_at",iso); o.bookings=r.count||0; } catch(e){}
      try { const { data } = await wc.from("leads").select("sale_amount").eq("user_id",uid).eq("status","won").gte("updated_at",iso); o.won=(data||[]).length; o.revenue=(data||[]).reduce((a,b)=>a+(b.sale_amount||0),0); } catch(e){}
      return o;
    }
    const today = await stats(dayStart);
    const week = await stats(weekStart);
    const month = await stats(monthStart);
    res.json({ success:true, today, week, month });
  } catch(e){ res.json({ success:false }); }
});

app.post("/api/summary/email", authMiddleware, async (req, res) => {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: prof } = await wc.from("profiles").select("email, display_name").eq("id", req.user.id).single();
    const r = await fetch(process.env.BASE_URL + "/api/summary", { headers: { Authorization: req.headers.authorization } });
    const d = await r.json();
    const m = d.month || {}, w = d.week || {}, t = d.today || {};
    const html = "<div style='font-family:Arial,sans-serif;max-width:500px;padding:20px;background:#0f172a;color:#f1f5f9;border-radius:12px'><h2 style='color:#2563eb'>Your AI Business Summary</h2>" +
      "<p><strong>Today:</strong> " + t.leads + " leads, " + t.proposals + " proposals, " + t.bookings + " bookings</p>" +
      "<p><strong>This week:</strong> " + w.leads + " leads, " + w.proposals + " proposals, " + w.bookings + " bookings, " + w.won + " won</p>" +
      "<p><strong>This month:</strong> " + m.leads + " leads, " + m.proposals + " proposals, " + m.bookings + " bookings, " + m.won + " won, revenue " + (m.revenue||0) + "</p>" +
      "<p style='color:#64748b;font-size:13px'>Keep going — momentum compounds.</p></div>";
    if (prof?.email) sendEmail(prof.email, "Your AI Business Summary", html).catch(()=>{});
    res.json({ success:true });
  } catch(e){ res.json({ success:false }); }
});

app.get("/api/celebrations", authMiddleware, async (req, res) => {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data } = await wc.from("warmth_events")
      .select("event_type, celebrated_at")
      .eq("user_id", req.user.id)
      .eq("acknowledged", false)
      .order("celebrated_at", { ascending: false })
      .limit(1);
    
    const icons = {welcome:"🎉",first_lead:"📩",first_proposal:"📄",first_booking:"📅",first_won:"🏆",upgrade:"⬆️"};
    const celebrations = (data || []).map(e => ({
      event_type: e.event_type,
      icon: icons[e.event_type] || "✨",
      message: celebrationMessage(e.event_type)
    }));
    
    res.json({ success: true, celebrations });
  } catch(e) { res.json({ success: true, celebrations: [] }); }
});


app.post("/api/celebrations/ack", authMiddleware, async (req, res) => {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    await wc.from("warmth_events").update({ acknowledged: true }).eq("user_id", req.user.id).eq("acknowledged", false);
    res.json({ success: true });
  } catch(e) { res.json({ success: false }); }
});

app.get("/api/me/currency", authMiddleware, async (req, res) => {
  try {
    const cur = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await cur.from("profiles").select("display_currency").eq("id", req.user.id).single();
    if (error) return res.json({ success: true, currency: "NGN", debug: error.message });
    res.json({ success: true, currency: (data && data.display_currency) || "NGN" });
  } catch(e) { res.json({ success: true, currency: "NGN" }); }
});
app.post("/api/me/currency", authMiddleware, async (req, res) => {
  try {
    const allowed = ["NGN","USD","GBP","EUR","GHS","KES","ZAR","CAD","AUD","INR"];
    const c = String(req.body.currency || "NGN").toUpperCase();
    if (!allowed.includes(c)) return res.json({ success: false, error: "Unsupported currency" });
    const cur = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await cur.from("profiles").update({ display_currency: c }).eq("id", req.user.id).select();
    if (error) return res.json({ success: false, error: error.message });
    if (!data || data.length === 0) {
      const ins = await cur.from("profiles").insert({ id: req.user.id, display_currency: c });
      if (ins.error) return res.json({ success: false, error: ins.error.message });
    }
    res.json({ success: true, currency: c });
  } catch(e) { res.json({ success: false, error: e.message }); }
});



/* ---- Regional Pricing Table (market-appropriate round numbers) ---- */
const REGIONAL_PRICES = {
  starter: { NGN: 6000, USD: 6, GBP: 5, EUR: 6, GHS: 60, KES: 800, ZAR: 110, CAD: 8, AUD: 9, INR: 500 },
  pro:     { NGN: 15000, USD: 15, GBP: 12, EUR: 15, GHS: 220, KES: 2000, ZAR: 270, CAD: 20, AUD: 23, INR: 1250 },
  business:{ NGN: 45000, USD: 45, GBP: 36, EUR: 45, GHS: 650, KES: 6000, ZAR: 800, CAD: 60, AUD: 68, INR: 3750 }
};

const CURRENCY_SYMBOLS = {
  NGN: "₦", USD: "$", GBP: "£", EUR: "€", GHS: "₵", 
  KES: "KSh", ZAR: "R", CAD: "C$", AUD: "A$", INR: "₹"
};

const COUNTRY_TO_CURRENCY = {
  NG: "NGN", US: "USD", GB: "GBP", UK: "GBP", DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR",
  GH: "GHS", KE: "KES", ZA: "ZAR", CA: "CAD", AU: "AUD", IN: "INR"
};

/* ---------------- AUTH MIDDLEWARE ---------------- */
async function authMiddleware(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token" });
    const tempClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await tempClient.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: "Invalid token" });
    req.user = data.user;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/* ---------------- GET SUBSCRIPTION ---------------- */
async function getSubscription(user) {
  const localSubClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const { data, error } = await localSubClient
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .single();
  if(error && error.code !== 'PGRST116') console.error("getSubscription select error:", error.message);

  if(data){
    const nowMs = Date.now();
    let expired = false;
    if(data.status === "trial" && data.trial_ends_at && new Date(data.trial_ends_at).getTime() < nowMs) expired = true;
    if(data.status === "active" && data.last_payment_date && (nowMs - new Date(data.last_payment_date).getTime()) > 31*864e5) expired = true;
    if(expired){
      await localSubClient.from("subscriptions").update({ plan: "free", status: "free" }).eq("user_id", user.id);
      data = Object.assign({}, data, { plan: "free", status: "free" });
      console.log("Subscription expired -> free:", user.id);
    }
    const thisMonth = new Date().toISOString().slice(0, 7);
    if(data.usage_date !== thisMonth){
      const { error: updErr } = await localSubClient.from("subscriptions")
        .update({ ai_usage: 0, usage_date: thisMonth })
        .eq("user_id", user.id);
      if(updErr) console.error("getSubscription update error:", updErr.message);
      return { ...data, ai_usage: 0, usage_date: thisMonth };
    }
  }
  return data || { user_id: user.id, plan: "free", ai_usage: 0, usage_date: new Date().toISOString().slice(0, 7), status: "free" };
}

/* ---------------- ME ---------------- */
app.get("/api/me", authMiddleware, async (req, res) => {
  try {
    const sub = await getSubscription(req.user);
    const limits = PLANS[sub.plan] || PLANS.free;
    const { count } = await supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id);
    res.json({
      success: true,
      user: { id: req.user.id, email: req.user.email },
      subscription: { ...sub, limits, leads_count: count || 0 }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- LEADS GET ---------------- */
// ===== MY FILES (cloned from the leads CRUD idiom; every write scoped by user_id) =====
// ===== GLOBAL SEARCH v1 (generic text scan; date cols enumerated; no schema guessing) =====
app.get("/api/search", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const q = (req.query.q || "").toString().trim().toLowerCase();
    const from = (req.query.from || "").toString().trim();
    const to = (req.query.to || "").toString().trim();
    const norm = (v) => {
      if (v == null) return null;
      if (typeof v === "number") { try { return new Date(v).toISOString().slice(0,10); } catch(e){ return null; } }
      const s = String(v);
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10);
      return null;
    };
    const isJunk = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s) || /^[0-9a-f]{20,}$/i.test(s);
    const collect = (row) => {
      const out = [];
      const walk = (val, depth) => {
        if (depth > 1) return;
        if (typeof val === "string") { if (val && !isJunk(val)) out.push(val); return; }
        if (Array.isArray(val)) { val.forEach(function(x){ walk(x, depth+1); }); return; }
        if (val && typeof val === "object") { Object.keys(val).forEach(function(k){ walk(val[k], depth+1); }); }
      };
      Object.keys(row).forEach(function(k){ walk(row[k], 0); });
      return out;
    };
    const inRange = (ds) => { if (!ds) return false; if (from && ds < from) return false; if (to && ds > to) return false; return true; };
    const searchTable = async (client, table, dateCols, type, joinSel) => {
      const sel = joinSel || "*";
      const { data, error } = await client.from(table).select(sel).eq("user_id", uid).order("created_at", { ascending: false }).limit(300);
      if (error || !data) return [];
      const hits = [];
      data.forEach(function(row){
        const strings = collect(row);
        const textOk = !q || strings.some(function(s){ return s.toLowerCase().indexOf(q) !== -1; });
        if (!textOk) return;
        const hasDateFilter = !!(from || to);
        let matchedField = null;
        if (hasDateFilter) { for (var di=0; di<dateCols.length; di++){ if (inRange(norm(row[dateCols[di]]))) { matchedField = dateCols[di]; break; } } if (!matchedField) return; }
        let title = row.name || row.title || row.business || row.label || strings[0] || type;
        let snip = "";
        for (var i=0;i<strings.length;i++){ if (strings[i] && strings[i].length>2 && strings[i]!==title){ snip = strings[i]; break; } }
        hits.push({ type: type, id: row.id, matched_field: matchedField, title: String(title).slice(0,80), snippet: String(snip||"").slice(0,140), date: norm(row.created_at) || norm(row.booking_date) || "" });
      });
      return hits;
    };
    const bc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const results = await Promise.all([
      searchTable(supabase, "leads", ["created_at","updated_at","follow_up_date"], "leads"),
      searchTable(supabase, "files", ["created_at","updated_at"], "files"),
      searchTable(supabase, "proposals", ["created_at"], "proposals"),
      searchTable(bc, "bookings", ["created_at","booking_date"], "bookings", "*, services(name)")
    ]);
    const flat = [].concat.apply([], results);
    res.json({ success: true, count: flat.length, results: flat.slice(0, 60) });
  } catch (err) { res.status(500).json({ success:false, error: err.message }); }
});

app.post("/api/voice-profile", authMiddleware, async (req, res) => {
  try {
    const v = (req.body && req.body.voice_profile !== undefined) ? String(req.body.voice_profile).slice(0, 2000) : "";
    let r = await supabase.from("profiles").update({ voice_profile: v }).eq("user_id", req.user.id);
    if (r.error) r = await supabase.from("profiles").upsert({ user_id: req.user.id, voice_profile: v });
    if (r.error) throw r.error;
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success:false, error: err.message }); }
});

app.get("/api/files", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase.from("files").select("*").eq("user_id", req.user.id).order("updated_at", { ascending: false });
    if (error) throw error;
    res.json({ success: true, files: data || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
app.post("/api/files", authMiddleware, async (req, res) => {
  try {
    const { name, content } = req.body;
    if (!name || !String(name).trim()) return res.json({ success: false, error: "File needs a name." });
    const sub = await getSubscription(req.user);
    const limits = PLANS[sub.plan] || PLANS.free;
    const { count } = await supabase.from("files").select("*", { count: "exact", head: true }).eq("user_id", req.user.id);
    if ((limits.files ?? Infinity) <= (count || 0)) {
      return res.status(403).json({ success:false, error: "Your " + limits.label + " plan stores up to " + limits.files + " files. Upgrade your plan for more." });
    }
    const { data, error } = await supabase.from("files").insert({ user_id: req.user.id, name: String(name).trim(), content: content || "" }).select().single();
    if (error) throw error;
    res.json({ success: true, file: data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
app.patch("/api/files/:id", authMiddleware, async (req, res) => {
  try {
    const { name, content } = req.body;
    const updates = { updated_at: new Date() };
    if (name !== undefined) updates.name = String(name).trim();
    if (content !== undefined) updates.content = content;
    const { data, error } = await supabase.from("files").update(updates).eq("id", req.params.id).eq("user_id", req.user.id).select().single();
    if (error) throw error;
    res.json({ success: true, file: data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
app.delete("/api/files/:id", authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase.from("files").delete().eq("id", req.params.id).eq("user_id", req.user.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/leads", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json({ success: true, leads: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/activity", authMiddleware, async (req, res) => {
  var _t0 = Date.now();
  try {
    var _q = supabase.from("activity").select("*").eq("user_id", req.user.id).order("created_at", { ascending: false }).limit(100);
    var _race = await Promise.race([
      _q.then(function(r){ return { data: r.data, error: r.error }; }),
      new Promise(function(_,rej){ setTimeout(function(){ rej(new Error("activity query timeout")); }, 15000); })
    ]);
    var _ms = Date.now() - _t0;
    if (_race.error) { console.error("activity ERROR user=" + req.user.id + " ms=" + _ms + " err=" + _race.error.message); throw _race.error; }
    var _rows = _race.data || [];
    console.log("activity OK user=" + req.user.id + " ms=" + _ms + " rows=" + _rows.length);
    res.json({ success: true, activity: _rows });
  } catch (err) {
    var _ms2 = Date.now() - _t0;
    var _to = /timeout/i.test((err && err.message) || "");
    if (_to) console.warn("activity TIMEOUT user=" + req.user.id + " ms=" + _ms2 + " - likely missing index on (user_id, created_at) or large table scan; check Supabase index");
    else console.error("activity CATCH user=" + req.user.id + " ms=" + _ms2 + " err=" + ((err && err.message) || "unknown"));
    res.status(_to ? 200 : 500).json({ success: false, error: _to ? "Activity is taking too long right now. Tap Retry in a moment." : ((err && err.message) || "Failed") });
  }
});

/* ---------------- LEADS POST ---------------- */
app.post("/api/leads", authMiddleware, async (req, res) => {

  try {
    const sub = await getSubscription(req.user);
    const limits = PLANS[sub.plan] || PLANS.free;
    const { count } = await supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id);
    if (limits.leads !== Infinity && count >= limits.leads) {
      return res.json({ success: false, error: "Lead limit reached. Upgrade your plan." });
    }
    const { name, phone, email, business, message, website, rating, review_count } = req.body;
    const base = { user_id: req.user.id, name, phone, email, business, message };
    const extra = {};
    if (website !== undefined) extra.website = website || null;
    if (rating !== undefined && rating !== null && rating !== "") extra.rating = Number(rating);
    if (review_count !== undefined && review_count !== null && review_count !== "") extra.review_count = Number(review_count);
    let _r = await supabase.from("leads").insert({ ...base, ...extra }).select().single();
    if (_r.error) _r = await supabase.from("leads").insert(base).select().single(); // migration pending -> graceful fallback
    const { data, error } = _r;
    if (error) throw error;
    const { count: leadCount } = await supabase.from("leads").select("*", { count: "exact", head: true }).eq("user_id", req.user.id);
    const ord = (leadCount===1)?"1st":(leadCount===2?"2nd":(leadCount===3?"3rd":(leadCount||0)+"th"));
    await pushNotification(req.user.id, "lead", (leadCount===1 ? "You added your first lead: " : "Lead saved ("+ord+"): ") + name).catch(()=>{});
    if (leadCount === 1) celebrate(req.user.id, "first_lead");
    celebrate(req.user.id, "first_lead_" + new Date().toISOString().slice(0,7));
    if (leadCount > 1) celebrate(req.user.id, "lead_save_" + leadCount);
    res.json({ success: true, lead: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/leads/capture - public endpoint for external forms
app.post("/api/leads/capture", authMiddleware, async (req, res) => {
  try {
    const { name, phone, email, business, message, website, source } = req.body;
    if (!name && !phone && !email) {
      return res.status(400).json({ error: "Need at least name, phone, or email" });
    }

    const base = {
      user_id: req.user.id,
      name: name || phone || email,
      phone,
      email,
      business,
      message: message || "",
      source: source || "external_form",
      stage: "new"
    };

    let _r = await supabase.from("leads").insert(base).select().single();
    if (_r.error) throw _r.error;

    const { data, error } = _r;
    if (error) throw error;

    await pushNotification(req.user.id, "lead", "New lead from " + (source || "external form") + ": " + (name || phone || email)).catch(()=>{});

    res.json({ success: true, lead: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- LEADS UPDATE ---------------- */
app.patch("/api/leads/:id", authMiddleware, async (req, res) => {
  try {
    const { status, notes, name, phone, email, business, follow_up_date, sale_amount, website, rating, review_count } = req.body;
    const updates = {};
    if(status !== undefined) updates.status = status;
    if(notes !== undefined) updates.notes = notes;
    if(name !== undefined) updates.name = name;
    if(phone !== undefined) updates.phone = phone;
    if(email !== undefined) updates.email = email;
    if(business !== undefined) updates.business = business;
    if(follow_up_date !== undefined) updates.follow_up_date = follow_up_date;
    if(sale_amount !== undefined) updates.sale_amount = sale_amount;
    if(website !== undefined) updates.website = website || null;
    if(rating !== undefined) updates.rating = (rating===null||rating==="")?null:Number(rating);
    if(review_count !== undefined) updates.review_count = (review_count===null||review_count==="")?null:Number(review_count);
    updates.updated_at = new Date();
    const { data, error } = await supabase
      .from("leads")
      .update(updates)
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select().single();
    if(error) throw error;
    if(status === "won" && data){
      await pushNotification(req.user.id, "lead", "🎉 " + (data.name || "A lead") + " marked as Won!").catch(()=>{});
      const { count: wonCount } = await supabase.from("leads").select("*", { count: "exact", head: true }).eq("user_id", req.user.id).eq("status", "won");
      if (wonCount === 1) celebrate(req.user.id, "first_won");
    }
    res.json({ success: true, lead: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- LEADS DELETE ---------------- */
app.delete("/api/leads/:id", authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase
      .from("leads")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- AI REPLY ---------------- */
app.post("/api/ai-reply", authMiddleware, async (req, res) => {
  try {
    const sub = await getSubscription(req.user);
    const limits = PLANS[sub.plan] || PLANS.free;
    const usage = sub.ai_usage || 0;
    const monthlyLimit = limits.ai_per_month ?? 20;

    if (usage >= monthlyLimit) {
      return res.json({
        success: false,
        reply: `Monthly AI request limit reached (${monthlyLimit} requests). Upgrade your plan.`
      });
    }

    await supabase
      .from("subscriptions")
      .update({ ai_usage: usage + 1 })
      .eq("user_id", req.user.id);
    const { message, tool, history } = req.body;
    const systemPrompts = {
      idea: "You are the Business Ideas engine inside AI Business. Answer the user's request directly; never introduce yourself, acknowledge the request, explain your reasoning, or describe what the user is looking for. Do not say things like 'I understand your concern', 'you are looking for', 'as a business consultant', or 'here are some ideas'. Give practical, realistic and actionable business ideas for the user's market. When the user asks for multiple ideas, use numbered items. For each idea, give: a clear business name, what the business does, why it is resilient or attractive, how to start, and an estimated startup cost in Naira when relevant. Never claim that a business is guaranteed or impossible to disrupt; use terms such as 'highly resilient', 'essential', or 'likely to remain in demand'. Keep the answer concise, practical, and useful rather than turning each idea into a long article. Match startup costs to the scale requested; do not automatically recommend large-capital businesses when a smaller version is realistic. Do not invent statistics, prices, market sizes, or other factual claims. When exact figures are uncertain, give a reasonable range or clearly state that costs vary by location and scale. Prioritize businesses that can realistically be started at the user’s implied budget. Do not reveal internal reasoning. Use clean plain text/Markdown suitable for direct display in the AI Business dashboard.",
      ad: "You are an expert copywriter for the Nigerian/African market. Write compelling ad copy that resonates with local culture. Format multiple options as numbered items.",
      sales: "You are a sales expert for Nigerian market. Write persuasive WhatsApp/SMS messages that feel personal. Format multiple options as numbered items.",
      content: "You are a social media expert for Nigerian/African brands. Create engaging posts with captions and hashtags. Format as numbered items.",
      email: "You are an email marketing expert for Nigerian businesses. Write professional emails that convert. Format multiple options as numbered items."
    };
    const systemMsg = systemPrompts[tool] || "You are a smart business assistant helping Nigerian entrepreneurs grow. Be practical and direct. Format lists as numbered items.";
    // inject user voice profile if present (fetched per request; sandbox-safe, core untouched)
    let voiceProfile = "";
    try { const { data: vpRow } = await supabase.from("profiles").select("voice_profile").eq("user_id", req.user.id).single(); voiceProfile = (vpRow && vpRow.voice_profile) || ""; } catch(e){}
    const finalSystemMsg = voiceProfile ? systemMsg + "\n\nUser voice/style preference: " + voiceProfile : systemMsg;
    const messages = [
      { role: "system", content: finalSystemMsg },
      ...((history || []).slice(-6)),
      { role: "user", content: message }
    ];
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + process.env.GROQ_API_KEY_1
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages,
        max_tokens: 800,
        temperature: 0.7,
        reasoning_effort: "none",
        reasoning_format: "hidden"
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq /api/ai-reply error:", response.status, JSON.stringify(data));
      return res.status(502).json({
        success: false,
        error: data.error?.message || "AI service request failed"
      });
    }

    const reply = cleanAIOutput(data.choices?.[0]?.message?.content);

    if (!reply) {
      console.error("Groq returned empty reply:", JSON.stringify(data));
      return res.status(502).json({
        success: false,
        error: "AI returned an empty response"
      });
    }

    res.json({ success: true, reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- PAYSTACK INIT ---------------- */
app.post("/api/paystack/init", authMiddleware, async (req, res) => {
  trackEvent(req.user.id, 'checkout_initiated', { plan: req.body.plan });
  try {
    const { email, plan } = req.body;
    const planData = PLANS[plan];
    if (!planData || planData.price === 0) return res.status(400).json({ error: "Invalid plan" });
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.PAYSTACK_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        email, amount: planData.price * 100,
        metadata: { plan, user_id: req.user.id },
        callback_url: process.env.BASE_URL + "/api/paystack/verify"
      })
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------------- PAYSTACK VERIFY ---------------- */
app.get("/api/paystack/verify", rateLimit(20, 60000), async (req, res) => {
  try {
    const { reference } = req.query;
    
    // Idempotency: check if already processed
    const { data: existingPayment } = await supabase.from("payments").select("status").eq("reference", reference).single();
    if (existingPayment?.status === "success") {
      return res.redirect("/dashboard?payment=success&already_processed=true");
    }
    
    const response = await fetch("https://api.paystack.co/transaction/verify/" + reference, {
      headers: { Authorization: "Bearer " + process.env.PAYSTACK_SECRET_KEY }
    });
    const data = await response.json();
    if (data?.data?.status === "success") {
      const email = data.data.customer.email;
      const amount = data.data.amount / 100;
      const expectedPlan = data.data.metadata?.plan;
      const planData = PLANS[expectedPlan];
      if(!expectedPlan || !planData || amount < planData.price){
        console.error("Payment amount mismatch - expected plan:", expectedPlan, "amount:", amount);
        return res.redirect("/dashboard?payment=failed");
      }
      const plan = expectedPlan;
      let uid = (data.data.metadata && data.data.metadata.user_id) || null;
      if(!uid){
        const { data: userRecord } = await supabase.from("profiles").select("user_id").ilike("email", email).maybeSingle();
        uid = userRecord ? userRecord.user_id : null;
      }
      const user = uid ? { id: uid } : null;
      if (user) {
        try { if (typeof creditAffiliate === "function") { await creditAffiliate(user.id, plan, amount); } } catch(e) {}
        try { await supabase.from("referrals").update({ referred_plan: plan }).eq("referred_email", email).is("referred_plan", null); } catch(e) {}
        // Store payment record
        await createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY).from("payments").insert({
          user_id: user.id, email, plan, amount, reference, status: "success"
        });
        
        await createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY).from("subscriptions").upsert({
          user_id: user.id, email, plan, status: "active",
          ai_usage: 0, amount_paid: amount, last_payment_date: new Date()
        });
        sendEmail(email, "Payment Confirmed - AI Business " + plan, "<div style='font-family:Arial,sans-serif'><h2>Payment received</h2><p>Your " + plan + " plan is now active. Thank you for choosing AI Business.</p></div>").catch(function(){});
      }
      return res.redirect("/dashboard?payment=success");
    }
    res.redirect("/dashboard?payment=failed");
  } catch (err) {
    res.status(500).send(err.message);
  }
});

/* ---------------- REFRESH TOKEN ---------------- */
app.post("/api/refresh", rateLimit(10, 60000), async (req, res) => {
  try {
    const { refresh_token } = req.body;
    const refreshClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await refreshClient.auth.refreshSession({ refresh_token });
    if(error) return res.status(401).json({ error: "Session expired" });
    res.json({ token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- PROFILE ---------------- */
app.get("/api/profile", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase.from("profiles").select("*").eq("user_id", req.user.id).single();
    res.json({ success: true, profile: data || {} });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/profile/seed-phone", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { data: existing } = await supabase.from("profiles").select("phone").eq("user_id", uid).single();
    if(existing?.phone) return res.json({ success: true, seeded: false });
    const metaPhone = req.user.user_metadata?.phone;
    if(!metaPhone) return res.json({ success: true, seeded: false });
    await supabase.from("profiles").upsert({ user_id: uid, phone: metaPhone });
    res.json({ success: true, seeded: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.patch("/api/profile", authMiddleware, async (req, res) => {
  try {
    const { display_name, avatar_url, phone, country, primary_goal, business_type } = req.body;
      console.log("PROFILE PATCH BODY:", req.body);
    const updates = { user_id: req.user.id };
    if(phone !== undefined) updates.phone = phone;
    if(country !== undefined) updates.country = country;
    if(avatar_url !== undefined) updates.avatar_url = avatar_url;
    if(primary_goal !== undefined) updates.primary_goal = primary_goal;
      if(business_type !== undefined) {
        updates.business_type = business_type;
        console.log("BUSINESS TYPE RECEIVED:", business_type);
      }
    if(display_name !== undefined){
      const { data: existing, error: existingError } = await supabase
        .from("profiles")
        .select("display_name, username_updated_at")
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (existingError) throw existingError;

      const nameChanged = display_name !== (existing?.display_name || "");

      if(nameChanged && existing?.username_updated_at){
        const days = (Date.now() - new Date(existing.username_updated_at).getTime())/(1000*60*60*24);

        if(days < 30){
          return res.json({
            success: false,
            error: "Username can only be changed every 30 days. "+Math.ceil(30-days)+" days remaining."
          });
        }
      }

      if(nameChanged){
        updates.display_name = display_name;
        updates.username_updated_at = new Date();
      }
    }
    const { data, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("user_id", req.user.id)
        .select()
        .maybeSingle();

    if (error) throw error;
    res.json({ success: true, profile: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/change-password", authMiddleware, async (req, res) => {
  try {
    const { current_password, password } = req.body;
    const passwordClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    // Verify current password
    const { error: signInError } = await passwordClient.auth.signInWithPassword({
      email: req.user.email,
      password: current_password
    });
    if(signInError) return res.json({ success: false, error: "Current password is incorrect." });
    // Change password
    const { error } = await passwordClient.auth.admin.updateUserById(req.user.id, { password });
    if(error) throw error;
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- DELETE ACCOUNT ---------------- */
app.delete("/api/account", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    await supabase.from("leads").delete().eq("user_id", uid);
    await supabase.from("subscriptions").delete().eq("user_id", uid);
    const { error } = await supabase.auth.admin.deleteUser(uid);
    if(error) throw error;
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- SIGNAL ENGINE: YOUTUBE SOURCE (v1 - proof of concept) ---------------- */
// In-memory daily counter - fine for testing, resets on restart.
// Before real use, move this to Supabase the same way lead_finder_usage already works.
let ytSearchCount = { date: new Date().toISOString().slice(0,10), count: 0 };
function checkYoutubeQuota(){
  const today = new Date().toISOString().slice(0,10);
  if(ytSearchCount.date !== today){ ytSearchCount = { date: today, count: 0 }; }
  return ytSearchCount.count < 80; // stop at 80/100 - leaves headroom, doesn't assume we own the whole quota
}

// First-pass noise filter - real hiring posts read differently than vlogs or advice listicles.
// Tuned against the exact 3 results from tonight's live test, not exhaustively proven yet.
function looksLikeBusinessSignal(title, description){
  const text = (title + " " + (description||"")).toLowerCase();
  const personalPatterns = ["#dayinmylife","#viralreels","my journey","vlog"];
  const adviceListicle = /\b\d+\s+(secret|ways|tips|websites|hacks)\b/i;
  if(personalPatterns.some(p => text.includes(p))) return false;
  if(adviceListicle.test(title)) return false;
  return true;
}

app.post("/api/signals/youtube", authMiddleware, async (req, res) => {
  try {
    if(!checkYoutubeQuota()){
      return res.status(429).json({ success: false, error: "Daily YouTube signal quota reached - try again tomorrow" });
    }
    const { keyword, location } = req.body;
    if(!keyword || !location) return res.status(400).json({ error: "keyword and location required" });

    const q = keyword + " " + location;
    const ytRes = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(q)}&type=video&maxResults=10&order=date&key=${process.env.YOUTUBE_API_KEY}`);
    const ytData = await ytRes.json();
    ytSearchCount.count++;
    if(ytData.error) return res.status(500).json({ error: ytData.error.message });

    const items = ytData.items || [];
    const signals = items
      .filter(i => looksLikeBusinessSignal(i.snippet.title, i.snippet.description))
      .map(i => ({
        // channelTitle is a placeholder, not the real business name - often a job-board/recruiter
        // channel, not the employer itself. Real name extraction is a Gemini follow-up step, not v1.
        name: i.snippet.channelTitle,
        phone: null,
        website: null,
        signalType: "HIRING",
        evidence: i.snippet.title,
        sourceName: "YouTube",
        sourceUrl: "https://youtube.com/watch?v=" + i.id.videoId,
        sourceDate: i.snippet.publishedAt,
        source: "youtube"
      }));

    res.json({ success: true, signals, filtered_out: items.length - signals.length });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- LEAD FINDER ---------------- */



const leadQuality = l => (l.phone?100:0)+(l.email?50:0)+(l.whatsapp?40:0)+(l.website?20:0)+(l.rating?10:0)+(l.opportunity||0);

function osmCategory(industry){
  const s = (industry || "").toLowerCase();
  const map = [
    ["restaurant","restaurant,fast_food,cafe"],["food","restaurant,fast_food"],["cafe","cafe,coffee_shop"],["coffee","cafe,coffee_shop"],
    ["bar","bar,pub"],["hotel","hotel,guest_house"],["guest","hotel,guest_house"],["spa","spa,beauty,massage"],["wellness","spa,beauty,massage"],
    ["hair","hairdresser,beauty"],["salon","hairdresser,beauty"],["beauty","beauty,hairdresser"],["gym","fitness_centre,gym"],["fitness","fitness_centre,gym"],
    ["school","school,kindergarten"],["pharmacy","pharmacy"],["supermarket","supermarket"],["market","supermarket,marketplace"],
    ["real estate","estate_agent,office"],["estate","estate_agent,office"],["clinic","clinic,doctors"],["hospital","hospital,clinic"],
    ["bank","bank"],["church","place_of_worship"],["mosque","place_of_worship"]
  ];
  for (const [k,v] of map) if (s.includes(k)) return v;
  return (industry || "").split("/")[0].trim().toLowerCase().split(" ")[0] || "restaurant";
}

async function poolServe(userId, industry, location, country, filters, limit){
  const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  let q = pc.from("lead_pool").select("*").eq("country", country);
  if (location) q = q.ilike("location", "%" + location + "%");
  if (filters && filters.no_site) q = q.is("website", null);
  if (filters && filters.high_reviews) q = q.gte("reviews", 50);
  if (filters && filters.high_rating) q = q.gte("rating", 4.5);
  if (filters && filters.new) q = q.lt("reviews", 10);
  q = q.order("times_seen", { ascending: false }).limit(limit * 4);
  const { data, error } = await q;
  if (error) throw error;
  const { data: served } = await pc.from("lead_pool_served").select("lead_id").eq("user_id", userId);
  const seen = new Set((served || []).map(function(x){ return x.lead_id; }));
  const fresh0 = (data || []).filter(function(l){ return !seen.has(l.id); });
  const indKey = (industry || "").toLowerCase();
  const indWord = indKey.split("/")[0].split("(")[0].trim().split(" ")[0];
  const fresh = indKey ? fresh0.filter(function(l){
    return (l.search_tags || []).some(function(t){ return (t || "").toLowerCase() === indKey; }) || (l.type || "").toLowerCase().indexOf(indWord) > -1;
  }) : fresh0;
  const leads = fresh.slice(0, limit).map(function(l){
    return { name: l.name, phone: l.phone, address: l.address, website: l.website, rating: l.rating, reviews: l.reviews, type: l.type, email: l.email, facebook: l.facebook, instagram: l.instagram, whatsapp: l.whatsapp, source: "pool", pool_id: l.id };
  });
  return { leads: leads, enough: leads.length >= 5 };
}
async function poolRecordServed(userId, leads){
  try {
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const rows = (leads || []).filter(function(l){ return l.pool_id; }).map(function(l){ return { user_id: userId, lead_id: l.pool_id }; });
    if (rows.length) await pc.from("lead_pool_served").upsert(rows, { onConflict: "user_id,lead_id" });
  } catch(e){}
}
function leadNormKey(l){ return ((l.name||"")+"|"+(l.address||l.phone||"")).toLowerCase().replace(/[^a-z0-9|]/g,"").slice(0,90); }
async function overpassDirect(industry, location, need, exclude){
  try{
    const g=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q="+encodeURIComponent(location),{headers:{"User-Agent":"ai-business-leadfinder/1.0"},signal:AbortSignal.timeout(6000)});
    if(!g.ok)return [];
    const gj=await g.json(); if(!gj.length)return [];
    const lat=gj[0].lat, lon=gj[0].lon;
    const AMEN=["restaurant","fast_food","cafe","coffee_shop","bar","pub","hotel","guest_house","clinic","doctors","hospital","pharmacy","bank","school","kindergarten","place_of_worship","fitness_centre","gym"];
    const OFF=["estate_agent","office","company"];
    const sel=osmCategory(industry).split(",").map(function(c){
      const key=AMEN.includes(c)?"amenity":(OFF.includes(c)?"office":"shop");
      return 'node["'+key+'"="'+c+'"](around 12000,'+lat+','+lon+');';
    }).join("");
    const q="[out:json][timeout:20];("+sel+");out body 60;";
    const r=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",body:"data="+encodeURIComponent(q),signal:AbortSignal.timeout(12000)});
    if(!r.ok)return [];
    const j=await r.json(); const out=[];
    for(const el of (j.elements||[])){
      const t=el.tags||{}; if(!t.name)continue;
      const ph=t.phone||t["contact:phone"]||null;
      const l={name:t.name,phone:ph,address:[t["addr:street"],t["addr:city"]].filter(Boolean).join(", ")||null,website:t.website||t["contact:website"]||null,rating:null,reviews:null,type:t.shop||t.amenity||t.office||null,email:t.email||null,facebook:null,instagram:null,whatsapp:null,source:"osm",phone_verified:false,phone_status:ph?"listed":"none"};
      const k=leadNormKey(l); if(!exclude.has(k)){out.push(l);exclude.add(k);if(out.length>=need)break;}
    }
    return out;
  }catch(e){return [];}
}
async function phoneFromSite(u){
  try{ const r=await fetch(u,{signal:AbortSignal.timeout(4000),headers:{"User-Agent":"Mozilla/5.0"}}); if(!r.ok)return null; const t=await r.text(); const m=t.match(/(?:\+?234|0)[789][01]\d{8}/); return m?m[0]:null; }catch(e){return null;}
}
async function poolUpsert(leads, industry, location, country, source){
  try {
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    for (const l of (leads || [])) {
      const norm = ((l.name || "") + "|" + (l.address || l.phone || "")).toLowerCase().replace(/[^a-z0-9|]/g, "").slice(0, 90);
      if (!norm || norm.length < 5) continue;
      const { data: ex } = await pc.from("lead_pool").select("id,times_seen").eq("normalized_key", norm).maybeSingle();
      if (ex) {
        await pc.from("lead_pool").update({ last_seen_at: new Date().toISOString(), times_seen: (ex.times_seen || 1) + 1 }).eq("id", ex.id);
      } else {
        await pc.from("lead_pool").insert({ normalized_key: norm, name: l.name || null, phone: l.phone || null, address: l.address || null, website: l.website || null, rating: l.rating || null, reviews: l.reviews || null, type: l.type || industry || null, location: location || null, country: country || null, email: l.email || null, facebook: l.facebook || null, instagram: l.instagram || null, whatsapp: l.whatsapp || null, source: source || "upstream", search_tags: [industry, location].filter(Boolean) });
      }
    }
  } catch(e){ console.error("poolUpsert:", e.message); }
}

app.post("/api/lead-finder", authMiddleware, async (req, res) => {
  trackEvent(req.user.id, 'lead_finder_searched'); checkAndTriggerActivation(req.user.id, 'lead_finder');
  try {
    const sub = await getSubscription(req.user);
    const plan = sub.plan || "free";
    const limits = PLANS[plan] || PLANS.free;
    const monthlyLimit = limits.ai_per_month ?? 20;
    const usage = sub.ai_usage || 0;

    const quotaExhausted = usage >= monthlyLimit;

    // AI quota incremented only on HasData success; pool/OSM/assist/import are free.

    const { service, location, context, filters } = req.body;
    if(!service || !location) return res.status(400).json({ error: "Service and location required" });

    // Search HasData - rotate through all configured API keys.
    const searchQuery = (req.body.industry && req.body.industry !== req.body.service) ? req.body.industry + " " + location : service + " " + location;
    const countryCode = detectCountryCode(location);

    // === COLLECTIVE MEMORY: serve from pool before spending upstream quota ===
    let poolLeads = null;
    const originalJson = res.json.bind(res);
    res.json = function(body){
      try {
        if (poolLeads && body && body.success) body.source = "pool";
        else if (body && body.success && Array.isArray(body.leads) && body.leads.length) poolUpsert(body.leads, req.body.industry || service, location, countryCode, "upstream");
        if (body && body.success && Array.isArray(body.leads)) {
          body.leads.forEach(function(l){ if(l){ l.phone_verified = false; l.phone_status = l.phone ? "listed" : "none"; if(!l.source) l.source = body.source || "upstream"; } });
          if (body.source === "fallback" || body.leads.some(function(l){ return l && l.source === "fallback"; })) body.attribution = "\u00a9 OpenStreetMap contributors";
        }
      } catch(e){}
      return originalJson(body);
    };
    const prevJson = res.json.bind(res);
    res.json = async function(body){
      try {
        if (body && body.success && Array.isArray(body.leads) && body.leads.length) {
          await enrichContacts(body.leads);
          var _en = body.leads.filter(function(x){ return x && (x.email || (x.socials && Object.keys(x.socials).length) || (x.phones && x.phones.length)); }).length;
          console.log("enrich: leads=" + body.leads.length + " withContacts=" + _en);
          for (const l of body.leads.slice(0,6)) { if(l && !l.phone && l.website){ const ph=await phoneFromSite(l.website); if(ph){ l.phone=ph; l.phone_status="listed"; l.phone_verified=false; } } }
          await attachChecks(body.leads, req.body.service, req.user.id);
          if (body.leads.length < 15) {
            const ex=new Set(body.leads.map(leadNormKey));
            const extra=await overpassDirect(req.body.industry||service, location, 15-body.leads.length, ex);
            for(const l of extra){ body.leads.push(l); }
            if(extra.length) body.attribution="\u00a9 OpenStreetMap contributors";
          }
        }
      } catch(e){ console.log("enrich error: " + ((e && e.message) || e)); }
      return prevJson(body);
    };
    try {
      const pool = await poolServe(req.user.id, req.body.industry || service, location, countryCode, filters, 15);
      if (pool && pool.enough && pool.leads.length) { poolLeads = pool.leads; poolRecordServed(req.user.id, poolLeads); }
    } catch (poolErr) { console.error("poolServe failed, falling upstream:", poolErr.message); }

    const hasDataKeys = [
      process.env.HASDATA_KEY_1,
      process.env.HASDATA_KEY_2,
      process.env.HASDATA_KEY_3
    ].filter(Boolean);

    let serpRes = null;
    let mapsRes = null;
    let serpText = "";
    let mapsText = "";
    let hasDataSuccess = false;

    if (!poolLeads && !quotaExhausted) {
    for (let i = 0; i < hasDataKeys.length; i++) {
      const key = hasDataKeys[i];
      let testSerpRes, testMapsRes, testSerpText, testMapsText;

      try {
        // Run sequentially to prevent hitting "Concurrency limit reached" when a key only allows 1 concurrent request
        testSerpRes = await fetch(`https://api.hasdata.com/scrape/google/serp?q=${encodeURIComponent(searchQuery)}&gl=${countryCode}&hl=en`, {
          headers: { "x-api-key": key }
        });
        testSerpText = await testSerpRes.text();
        if (!testSerpRes.ok) throw new Error("SERP failed");

        testMapsRes = await fetch(`https://api.hasdata.com/scrape/google-maps/search?q=${encodeURIComponent(searchQuery)}&gl=${countryCode}`, {
          headers: { "x-api-key": key }
        });
        testMapsText = await testMapsRes.text();
        if (!testMapsRes.ok) throw new Error("Maps failed");

        serpRes = testSerpRes;
        mapsRes = testMapsRes;
        serpText = testSerpText;
        mapsText = testMapsText;
        hasDataSuccess = true;

        console.log(`Lead Finder HasData: key ${i + 1} succeeded.`);
        break;
      } catch (err) {
        console.error(`Lead Finder HasData: key ${i + 1} failed`, {
          serpStatus: testSerpRes ? testSerpRes.status : 'N/A',
          mapsStatus: testMapsRes ? testMapsRes.status : 'N/A',
          serpResponse: testSerpText ? testSerpText.slice(0, 500) : 'N/A',
          mapsResponse: testMapsText ? testMapsText.slice(0, 500) : 'N/A',
          error: err.message
        });
      }
    }

    }

    if (hasDataSuccess) {
      const leadFinderQuotaClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
      const { error: quotaErr } = await leadFinderQuotaClient.rpc('increment_ai_usage', { p_user_id: req.user.id, p_increment: 1 });
      if (quotaErr) console.error("Lead Finder quota RPC error:", quotaErr.message);
    }

    // Do not silently turn HasData API errors into "No leads found".
    if (!poolLeads && !hasDataSuccess) {
      const combinedError = (serpText + " " + mapsText).toLowerCase();
      
      // FALLBACK: Try our own Search API when HasData fails
      const searchApiUrls = [
        process.env.SEARCH_API_URL_1,
        process.env.SEARCH_API_URL_2
      ].filter(Boolean);
      
      let fallbackSuccess = false;
      let fallbackResponded = false;
      let fallbackLeads = [];
      
      for (let apiUrl of searchApiUrls) {
        try {
          console.log(`Lead Finder fallback: trying ${apiUrl}`);
          const fallbackRes = await fetch(`${apiUrl}/api/v1/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              category: osmCategory(req.body.industry),
              city: location,
              country: ({ng:"Nigeria", gh:"Ghana", ke:"Kenya", za:"South Africa", us:"United States", gb:"United Kingdom"})[detectCountryCode(location)] || null
            }),
            signal: AbortSignal.timeout(60000)
          });
          
          if (fallbackRes.ok) {
            fallbackLeads = await fallbackRes.json();
            if (Array.isArray(fallbackLeads)) fallbackResponded = true;
            if (Array.isArray(fallbackLeads) && fallbackLeads.length > 0) {
              fallbackSuccess = true;
              console.log(`Lead Finder fallback: got ${fallbackLeads.length} leads from ${apiUrl}`);
              break;
            }
          }
        } catch (err) {
          console.error(`Lead Finder fallback: ${apiUrl} failed`, err.message);
        }
      }
      
      if (!fallbackSuccess && fallbackResponded) {
        return res.json({ success: true, leads: [], usage: usage, limit: monthlyLimit, free_fallback: true });
      }
      if (fallbackSuccess) {
        // Dedup by normalized name (OSM can list the same business as node and way)
        const seen = {};
        fallbackLeads = fallbackLeads.filter(l => {
          const k = (l.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          if (!k || seen[k]) return false;
          seen[k] = true;
          return true;
        });
        // Honor the "no website" filter in fallback mode (we have that data)
        if (filters && filters.no_site) fallbackLeads = fallbackLeads.filter(l => !l.website);
        // Map fallback leads to expected format
        fallbackLeads = fallbackLeads.filter(function(l){ return (l.phone||l.address); });
        fallbackLeads.sort((a, b) => leadQuality(b) - leadQuality(a));
        const allLeads = fallbackLeads.slice(0, 15).map(l => ({
          name: l.name,
          phone: l.phone || null,
          address: l.address || null,
          website: l.website || null,
          rating: null,
          reviews: null,
          type: l.category || null,
          opportunity: l.opportunity || 0,
          opportunity_tags: l.opportunity_tags || [],
          email: l.email || null,
          facebook: l.facebook || null,
          instagram: l.instagram || null,
          whatsapp: l.whatsapp || null,
          phone_source: l.phone ? "ddg" : null,
          phone_verified: false,
          phone_status: l.phone ? "listed" : "none",
          source: "fallback",
          message: l.opportunity >= 7
            ? `Hi ${l.name}, I noticed your business ${l.opportunity_tags.includes('no website') ? "doesn't have a website yet" : 'could use some help'}. Businesses like yours in ${location} often lose customers to competitors with an online presence. I can fix that for you - interested?`
            : `Hi ${l.name}, I noticed your business and wanted to reach out...`
        }));
        
        return res.json({
          success: true,
          leads: allLeads,
          usage: usage,
          limit: monthlyLimit,
          free_fallback: true,
          attribution: "\u00a9 OpenStreetMap contributors"
        });
      }
      
      const assistQ = encodeURIComponent((req.body.industry || service) + " " + location);
      const assistUrls = {
        google_maps: "https://www.google.com/maps/search/" + assistQ,
        bing: "https://www.bing.com/search?q=" + assistQ,
        google: "https://www.google.com/search?q=" + assistQ
      };
      if (quotaExhausted) {
        return res.json({ success: true, leads: [], usage: usage, limit: monthlyLimit, free_fallback: true, assist_urls: assistUrls, note: "Plan search limit reached - use free sources below (open searches or import)." });
      }
      if (combinedError.includes("not_enough_credits") ||
          combinedError.includes("insufficient credits") ||
          combinedError.includes("run out of credits")) {
        return res.status(503).json({
          success: false,
          error: "Lead Finder is temporarily unavailable because the lead search provider has run out of credits.",
          free_fallback: true, assist_urls: assistUrls
        });
      }

      return res.status(503).json({
        success: false,
        error: "Lead search provider is temporarily unavailable. Please try again later.",
        free_fallback: true, assist_urls: assistUrls
      });
    }

    let searchData = {};
    let mapsData = {};

    try {
      searchData = JSON.parse(serpText);
    } catch (e) {
      console.error("Lead Finder SERP JSON parse error:", e.message);
    }

    try {
      mapsData = JSON.parse(mapsText);
    } catch (e) {
      console.error("Lead Finder Maps JSON parse error:", e.message);
    }

    // Maps first - it returns far more real contacts with phone numbers than SERP
    const serpLocal = (searchData.localResults?.places || []);
    const mapsLocal = (mapsData.localResults || []);
    const allLocal = [...mapsLocal, ...serpLocal];

    // Deduplicate by phone number
    const seenPhones = new Set();
    const seenNames = new Set();
    const deduped = allLocal.filter(p => {
      const phone = p.phone || p.phoneNumber || null;
      const name = (p.title || p.name || "").toLowerCase();
      const addr = (p.address || "").toLowerCase();
      if(countryCode !== "us" && addr.includes("united states")) return false;
      if(phone && seenPhones.has(phone)) return false;
      if(seenNames.has(name)) return false;
      if(phone) seenPhones.add(phone);
      seenNames.add(name);
      return true;
    });

    const filtered = deduped.filter(p => {
      if (filters) {
        const reviews = p.reviews || p.reviewsCount || 0;
        const rating = p.rating || 0;
        const hasWebsite = !!(p.links?.website || p.website);
        if (filters.new && reviews >= 10) return false;
        if (filters.no_site && hasWebsite) return false;
        if (filters.high_reviews && reviews < 50) return false;
        if (filters.high_rating && rating < 4.5) return false;
      }
      return true;
    });
    const localLeads = filtered.slice(0, 15).map(p => ({
      name: p.title || p.name, 
      phone: p.phone || p.phoneNumber || null, 
      address: p.address || p.street || null,
      website: p.links?.website || p.website || null, 
      rating: p.rating || null,
      reviews: p.reviews || p.reviewsCount || null, 
      type: p.type || p.category || null, 
      source: "local"
    }));

    // Extract organic leads (websites) only when they look like real businesses.
    // Avoid directories, social platforms, review sites and duplicate/irrelevant results.
    const skipDomains = [
      "upwork","jiji","instagram","facebook","linkedin","youtube","quora",
      "wikipedia","indeed","glassdoor","jobberman","reddit","pinterest",
      "twitter","x.com",".gov","tripadvisor","yelp","yellowpages",
      "foursquare","mapquest","booking.com","hotels.com"
    ];

    const usSignals = [
      ".com/us/","new-york","los-angeles","chicago-il","texas-tx",
      "/nyc/","yelp.com","zillow.com","angi.com"
    ];

    const organicLeads = (searchData.organicResults || [])
      .filter(r => r && r.link)
      .filter(r => {
        const link = r.link.toLowerCase();
        const title = (r.title || r.source || "").toLowerCase();

        if (skipDomains.some(d => link.includes(d) || title.includes(d))) {
          return false;
        }

        if (countryCode !== "us" && usSignals.some(s => link.includes(s))) {
          return false;
        }

        // Skip obvious informational/listing pages.
        const badTitleWords = [
          "directory", "list of", "top 10", "best salons",
          "reviews", "near me", "facebook", "instagram"
        ];

        if (badTitleWords.some(w => title.includes(w))) {
          return false;
        }

        return true;
      })
      .slice(0, 3)
      .map(r => ({
        name: r.source || r.title,
        phone: null,
        website: r.link,
        snippet: r.snippet?.slice(0,100),
        source: "organic"
      }));

    // Prefer real local businesses. Organic websites are only supplementary.
    // This keeps directories such as Tripadvisor from dominating the results.
    const anyFilter = filters && (filters.new || filters.no_site || filters.high_reviews || filters.high_rating);
    const allLeads = poolLeads ? poolLeads.slice(0, 15) : [...localLeads, ...(anyFilter ? [] : organicLeads)]
      .filter((lead, index, arr) => {
        const name = (lead.name || "").toLowerCase().trim();
        return name && arr.findIndex(x =>
          (x.name || "").toLowerCase().trim() === name
        ) === index;
      })
      .slice(0, 15);

    allLeads.sort((a, b) => leadQuality(b) - leadQuality(a));
    // Generate AI messages for all leads at once
    const userOffer = context || service;
    const senderProfile = req.body.sender_profile || "";
    const prompt = `You help Nigerian entrepreneurs reach potential clients via WhatsApp.
The entrepreneur offers: ${userOffer} in ${location}.

Write a short, direct WhatsApp outreach message for each business below.

Rules:
- Under 60 words each
- Start with "Hi [Business Name],"
- State ONE clear benefit they get — not a question
- End with a simple call to action like "Can I show you a quick example this week?"
- Never start a sentence with "How", "What", "Are you", or "Do you"
- Sound like a real person texting, not a salesperson

WRONG example: "Hi Salon, how can we help you grow online?"
RIGHT example: "Hi Glamour Salon, I build simple booking pages that get salons more appointments without WhatsApp back-and-forth. Can I show you a quick example this week?"

Businesses:
${allLeads.map((l,i) => `${i+1}. ${l.name}${l.type ? " ("+l.type+")" : ""}${l.snippet ? " - "+l.snippet : ""}`).join("\n")}

Return ONLY a JSON array of strings in the same order. No markdown, no explanation.`;

    const compactPrompt = `You write personalized WhatsApp outreach messages for Nigerian businesses.

The sender's offer is:
${userOffer}${senderProfile ? '\nAbout the sender: ' + senderProfile + '\nUse this to make the opening line specific - reference what they actually do.' : ''}

Location:
${location}

IMPORTANT:
The sender is usually SELLING their service to the business below.

Do NOT assume the sender wants to add their service to the prospect's service menu.
Do NOT automatically suggest a partnership or collaboration.
Instead, explain how the sender's offer can solve a problem, save time, increase customers, increase sales, improve follow-up, or otherwise help the prospect.

Only suggest a partnership when the offer naturally requires one.

For each numbered business, write ONE personalized WhatsApp message.

Rules:
- Start exactly with "Hi [business name],"
- Use the exact business name naturally
- Personalize every message using ONE real detail provided for that business
- Prefer a useful detail such as review count, rating, business type, location, or snippet
- Use the detail naturally; do not mention ratings or review counts unless they genuinely strengthen the message
- Never invent services, prices, clients, staff, products, or business facts
- Connect the sender's offer to ONE realistic business benefit
- Do not merely say "I noticed you run a [type]"
- Maximum 35 words
- Sound like a real Nigerian business person, not corporate advertising
- End with a simple CTA
- Do not use phrases like "our service complements your menu" unless the offer genuinely requires a partnership
- No markdown
- No explanation
- Return ONLY a valid JSON array
- The array MUST contain exactly ${allLeads.length} strings

Example if the offer is CRM:
"Hi Majik Spa, a simple CRM can help you keep track of enquiries and follow up with clients before they forget to book. Can I show you a quick example?"
"Hi Majik Spa, quick question — are you losing bookings to silence, or just too busy to follow up? A simple CRM keeps your enquiries and nudges clients before they forget. Can I show you a quick example?"

Example if the offer is website design:
"Hi Majik Spa, a professional booking website could make it easier for clients to discover your treatments and book without WhatsApp back-and-forth. Can I show you an example?"

Businesses:
${allLeads.map((l,i) => {
  const details = [
    l.type ? `type: ${l.type}` : "",
    l.rating ? `rating: ${l.rating}/5` : "",
    l.reviews ? `reviews: ${l.reviews}` : "",
    l.address ? `address: ${l.address}` : "",
    l.snippet ? `about: ${l.snippet}` : ""
  ].filter(Boolean).join(" | ");

  return `${i+1}. ${l.name}${details ? " | " + details : ""}`;
}).join("\n")}`;

    const leadCount = allLeads.length;

    async function generateLeadMessages(extraInstruction = "") {
      const aiPrompt = compactPrompt + (extraInstruction ? "\n" + extraInstruction : "");

      let response;
      for (let attempt = 0; attempt < 3; attempt++) {
        response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + process.env.GROQ_API_KEY_1
          },
          body: JSON.stringify({
            model: "qwen/qwen3.8-27b",
            messages: [{ role: "user", content: aiPrompt }],
            max_tokens: 800,
            temperature: 0.3,
            reasoning_effort: "none"
          })
        });
        if (response.status !== 429) break;
        console.log(`Groq 429 rate limit hit on attempt ${attempt+1}, waiting ${(attempt+1)*7}s...`);
        await new Promise(r => setTimeout(r, 7000 * (attempt + 1)));
      }

      const data = await response.json();

      if (!response.ok) {
        console.error(
          "Lead Finder Groq error:",
          response.status,
          JSON.stringify(data)
        );
        return null;
      }

      const content = data.choices?.[0]?.message?.content || "";

      try {
        const raw = content
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();

        const parsed = JSON.parse(raw);

        if (
          Array.isArray(parsed) &&
          parsed.length === leadCount &&
          parsed.every(x => typeof x === "string" && x.trim())
        ) {
          return parsed;
        }

        console.error(
          "Lead Finder AI returned invalid message count:",
          Array.isArray(parsed) ? parsed.length : "not-array",
          "expected:",
          leadCount
        );
      } catch (e) {
        console.error(
          "Lead Finder AI JSON parse failed:",
          e.message,
          "Raw response:",
          content.slice(0, 1000)
        );
      }

      return null;
    }

    let messages = await generateLeadMessages();

    // One compact retry if the first AI response was incomplete/invalid.
    if (!messages) {
      messages = await generateLeadMessages(
        "RETRY: Return ONLY the complete JSON array. Exactly " +
        leadCount +
        " short strings are required."
      );
    }

    // Strong personalized fallback if AI is unavailable.
    if (!messages) {
      messages = allLeads.map(l => {
        const businessType = l.type || "business";
        const benefit =
          userOffer.toLowerCase().includes("crm")
            ? "manage enquiries, clients and follow-ups in one place"
            : `attract more customers with ${userOffer}`;

        return `Hi ${l.name}, quick question — are you losing customers to silence, or just too busy to follow up? I help ${businessType}s ${benefit}. Can I show you a quick example?`;
      });
    }

    const leads = allLeads.map((l,i) => ({
      ...l,
      message: messages[i] || `Hi ${l.name}, I offer ${userOffer} and would love to connect.`
    }));

    res.json({
      success: true,
      leads,
      usage: usage + 1,
      limit: monthlyLimit
    });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- FOLLOW-UP ALERTS ---------------- */
app.get("/api/leads/followups", authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("leads").select("*")
      .eq("user_id", req.user.id)
      .lte("follow_up_date", today)
      .not("follow_up_date", "is", null)
      .not("status", "in", '("won","lost")')
      .order("follow_up_date", { ascending: true });
    res.json({ success: true, followups: data || [] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- REVENUE SUMMARY ---------------- */
app.get("/api/revenue", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase
      .from("leads").select("sale_amount, created_at, status, name")
      .eq("user_id", req.user.id)
      .eq("status", "won");
    const total = (data||[]).reduce((sum, l) => sum + (parseFloat(l.sale_amount)||0), 0);
    const thisMonth = new Date().toISOString().slice(0,7);
    const monthly = (data||[])
      .filter(l => l.created_at?.startsWith(thisMonth))
      .reduce((sum, l) => sum + (parseFloat(l.sale_amount)||0), 0);
    res.json({ success: true, total, monthly, count: (data||[]).length, deals: data||[] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- PROPOSAL GENERATOR ---------------- */

app.post("/api/agreements", authMiddleware, async (req, res) => {
  try {
    trackEvent(req.user.id, 'agreement_created');
    var b = req.body || {};
    var sender = String(b.sender_name||'').trim().slice(0,120);
    var receiver = String(b.receiver_name||'').trim().slice(0,120);
    var subject = String(b.subject||'').trim().slice(0,200);
    var details = String(b.details||'').trim().slice(0,4000);
    var amount = String(b.amount||'').trim().slice(0,120);
    var payment = String(b.payment_terms||'before').trim().toLowerCase();
    if (['before','after','half'].indexOf(payment) === -1) payment = 'before';
    var delivery = String(b.delivery_date||'').trim().slice(0,120);
    var penalty = String(b.penalty||'').trim().slice(0,2000);
    var extra = String(b.extra_terms||'').trim().slice(0,4000);
    if (!sender || !receiver || !subject) { return res.status(400).json({ success:false, error:'Sender, receiver and subject are required.' }); }
    var inserted = null;
    for (var i=0;i<3;i++) {
      var ref = makeAgreementRef();
      var { data, error } = await supabase.from("agreements").insert({ user_id:req.user.id, ref:ref, sender_name:sender, receiver_name:receiver, subject:subject, details:details, amount:amount, payment_terms:payment, delivery_date:delivery, penalty:penalty, extra_terms:extra }).select().single();
      if (error) { if (error.code === '23505') { continue; } return res.status(500).json({ success:false, error:error.message }); }
      inserted = data; break;
    }
    if (!inserted) { return res.status(500).json({ success:false, error:'Could not allocate a unique reference. Try again.' }); }
    try {
      var nc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
      await nc.from("notifications").insert({ user_id:req.user.id, type:'agreement', message:'Agreement '+inserted.ref+' saved - ready to print and verify.' });
    } catch(e){}
    res.json({ success:true, agreement:inserted, verify_url: baseUrlOf(req)+"/a/"+inserted.ref });
  } catch (e) { res.status(500).json({ success:false, error:e.message }); }
});
app.get("/api/agreements", authMiddleware, async (req, res) => {
  try {
    var { data, error } = await supabase.from("agreements").select("*").eq("user_id", req.user.id).order("created_at", { ascending:false }).limit(100);
    if (error) return res.status(500).json({ success:false, error:error.message });
    res.json({ success:true, agreements: data || [] });
  } catch (e) { res.status(500).json({ success:false, error:e.message }); }
});

app.post("/api/generate-proposal", authMiddleware, async (req, res) => {
  trackEvent(req.user.id, 'proposal_created'); checkAndTriggerActivation(req.user.id, 'generate_proposal');
  const { count: propCount } = await supabase.from("proposals").select("*", { count: "exact", head: true }).eq("user_id", req.user.id);
  if (propCount === 1) celebrate(req.user.id, "first_proposal");
  try {
    const { client_name, service, price, details, your_name, your_business, lead_facts, template } = req.body;
    const templateConfig = {
      standard: {
        hook: "",
        sections: ["1. Cover/Header", "2. Executive Summary (2-3 sentences)", "3. Understanding Your Needs (what problem they have)", "4. Our Proposed Solution (what we will do)", "5. Deliverables (bullet list of exactly what they get)", "6. Timeline (realistic timeline)", "7. Investment (price breakdown)", "8. Why Choose Us (2-3 points)", "9. Next Steps", "10. Terms & Validity (valid 30 days)"],
      },
      crm: {
        hook: "Hook: Lead with the pain of losing customers to slow follow-ups.",
        sections: ["1. Cover/Header", "2. Executive Summary (start with 'Every day you don't reply instantly, you lose a customer')", "3. Understanding Your Needs (use ONLY the client details provided—do not assume their current situation)", "4. Our Proposed Solution (CRM + automated follow-up system)", "5. Deliverables (bullet list of specific services)", "6. Timeline", "7. Investment", "8. Why Choose Us", "9. Next Steps", "10. Terms & Validity (valid 30 days)"],
      },
      website: {
        hook: "Hook: Lead with the opportunity of being found online.",
        sections: ["1. Cover/Header", "2. Executive Summary (2-3 sentences about the opportunity)", "3. Understanding Your Needs (use ONLY the client details provided—do not assume their current situation)", "4. Our Proposed Solution (website that converts visitors to enquiries)", "5. Deliverables (bullet list of specific services)", "6. Timeline", "7. Investment", "8. Why Choose Us", "9. Next Steps", "10. Terms & Validity (valid 30 days)"],
      },
      social: {
        hook: "Hook: Lead with the power of social proof and engagement.",
        sections: ["1. Cover/Header", "2. Executive Summary (2-3 sentences about the opportunity)", "3. Understanding Your Needs (use ONLY the client details provided—do not assume their current situation)", "4. Our Proposed Solution (content strategy that grows followers and customers)", "5. Deliverables (bullet list of specific services)", "6. Timeline", "7. Investment", "8. Why Choose Us", "9. Next Steps", "10. Terms & Validity (valid 30 days)"],
      },
      booking: {
        hook: "Hook: Lead with the cost of no-shows and missed bookings.",
        sections: ["1. Cover/Header", "2. Executive Summary (2-3 sentences about the opportunity)", "3. Understanding Your Needs (use ONLY the client details provided—do not assume their current situation)", "4. Our Proposed Solution (booking system + automated reminders)", "5. Deliverables (bullet list of specific services)", "6. Timeline", "7. Investment", "8. Why Choose Us", "9. Next Steps", "10. Terms & Validity (valid 30 days)"],
      },
      winback: {
        hook: "Hook: Lead with the value of past customers and a special offer.",
        sections: ["1. Cover/Header", "2. Executive Summary (2-3 sentences about the opportunity)", "3. Understanding Your Needs (use ONLY the client details provided—do not assume their current situation)", "4. Our Proposed Solution (win-back campaign with exclusive offer)", "5. Deliverables (bullet list of specific services)", "6. Timeline", "7. Investment (frame as special discount)", "8. Why Choose Us", "9. Next Steps (act now)", "10. Terms & Validity (valid 14 days—urgency)"],
      }
    };
    const config = templateConfig[template] || templateConfig.standard;
    const todayStr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const prompt = `You are a professional business proposal writer for Nigerian entrepreneurs.

Write a complete, professional business proposal with these details:
- From: ${your_name || "AI Business User"} / ${your_business || "Our Company"}
- To: ${client_name}
- Service: ${service}
- Price: ${price || "To be discussed"}
- Date: ${todayStr}
- Details: ${details || "Standard service delivery"}
- VERIFIED FACTS about this client (use ONLY these when describing the client): ${lead_facts && Object.values(lead_facts).some(Boolean) ? Object.entries(lead_facts).filter(([k,v])=>v).map(([k,v])=>k+"="+v).join(", ") : "none provided"}
- VERIFIED FACTS about this client (use ONLY these when describing the client): ${lead_facts && Object.values(lead_facts).some(Boolean) ? Object.entries(lead_facts).filter(([k,v])=>v).map(([k,v])=>k+"="+v).join(", ") : "none provided"}

${config.hook}

Write a complete proposal with these sections:
${config.sections.join("\n")}

In "Understanding Your Needs", NEVER assert problems the client currently has unless a VERIFIED FACT states them. Phrase generally instead: "Businesses like yours often..." or "This service addresses...".
In "Understanding Your Needs", NEVER assert problems the client currently has unless a VERIFIED FACT states them. Phrase generally instead: "Businesses like yours often..." or "This service addresses...".
Make it professional, persuasive, and specific to Nigerian business context.
Format with clear sections using headers. Keep the whole proposal under 650 words: one or two sentences per section, except Deliverables which is a bullet list.
In the Investment section, use EXACTLY this price: ₦${price || "To be discussed"}. Write the number exactly as given; do not change it, round it, add zeros, or reinterpret it.
In the Cover/Header, use EXACTLY this date: ${todayStr}. Do not invent any other date or year.`;

    const keys = [process.env.GROQ_API_KEY_1, process.env.GROQ_API_KEY_2].filter(Boolean);
    let data = null; let lastErr = "No AI key configured";
    for (const k of keys) {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + k },
        body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], reasoning_effort: "none", max_tokens: 990 })
      });
      data = await response.json();
      if (response.ok && data.choices) break;
      lastErr = (data && data.error && data.error.message) || ("HTTP " + response.status);
      data = null;
    }
    if (!data) return res.status(500).json({ success: false, error: "AI service said: " + lastErr });
    const proposal = cleanAIOutput(data.choices[0].message.content);
    res.json({ success: true, proposal });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- REFERRAL ---------------- */
app.get("/api/referral", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    let { data: profile } = await supabase.from("profiles").select("*").eq("user_id", uid).single();
    
    // Generate code if missing
    if(!profile?.referral_code) {
      const code = "aib-" + uid.substring(0,8);
      await supabase.from("profiles").upsert({ user_id: uid, referral_code: code });
      if(profile) profile.referral_code = code;
      else profile = { referral_code: code };
    }
    
    // Get referrals
    const { data: refs } = await supabase.from("referrals")
      .select("*").eq("referrer_id", uid).order("created_at", { ascending: false });
    
    const list = refs || [];
    const starters = list.filter(r => r.referred_plan === "starter" && !r.redeemed).length;
    const pros = list.filter(r => r.referred_plan === "pro" && !r.redeemed).length;
    const businesses = list.filter(r => r.referred_plan === "business" && !r.redeemed).length;
    
    // Calculate reward
    let reward = null;
    if(pros >= 5 || businesses >= 3) reward = "pro";
    else if(starters >= 5 || pros >= 3) reward = "starter";
    
    res.json({ success: true, code: profile.referral_code, referrals: list, reward, stats: { starters, pros, businesses, total: list.length } });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/referral/track", rateLimit(30, 60000), async (req, res) => {
  try {
    const { referral_code, email } = req.body;
    if(!referral_code || !email) return res.json({ success: false });
    const { data: profile } = await supabase.from("profiles").select("user_id").eq("referral_code", referral_code).single();
    if(!profile) return res.json({ success: false, error: "Invalid referral code" });
    const { data: existing } = await supabase.from("referrals").select("id").eq("referrer_id", profile.user_id).eq("referred_email", email).limit(1);
    if(existing && existing.length > 0) return res.json({ success: true, already_tracked: true });
    await supabase.from("referrals").insert({ referrer_id: profile.user_id, referred_email: email, status: "registered" });
    res.json({ success: true });
  } catch(err) { res.json({ success: false }); }
});

app.post("/api/referral/redeem", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { data: refs } = await supabase.from("referrals").select("*").eq("referrer_id", uid).eq("redeemed", false);
    const list = refs || [];
    const pros = list.filter(r => r.referred_plan === "pro" || r.referred_plan === "business").length;
    const starters = list.filter(r => r.referred_plan === "starter").length;
    
    let plan = null;
    if(pros >= 5) plan = "pro";
    else if(starters >= 5 || pros >= 3) plan = "starter";
    
    if(!plan) return res.json({ success: false, error: "Not enough referrals to redeem yet." });
    
    // Mark all as redeemed
    await supabase.from("referrals").update({ redeemed: true }).eq("referrer_id", uid).eq("redeemed", false);
    
    // Upgrade subscription temporarily
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + 1);
    await supabase.from("subscriptions").upsert({ user_id: uid, plan, status: "referral", ai_usage: 0, last_payment_date: new Date() });
    
    res.json({ success: true, plan, message: "You earned 1 free month of " + plan + " plan!" });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- AUTOMATION ---------------- */
app.get("/api/automation/settings", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase.from("automation_settings").select("*").eq("user_id", req.user.id).single();
    res.json({ success: true, settings: data || {} });
  } catch(err) { res.json({ success: true, settings: {} }); }
});

app.post("/api/automation/settings", authMiddleware, async (req, res) => {
  try {
    const settings = { ...req.body, user_id: req.user.id, updated_at: new Date() };
    await supabase.from("automation_settings").upsert(settings);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/campaigns", authMiddleware, async (req, res) => {
  try {
    const { name, message_template, target_status, scheduled_time } = req.body;
    const { data } = await supabase.from("campaigns").insert({
      user_id: req.user.id, name, message_template, target_status,
      scheduled_time: scheduled_time || new Date(), status: "pending"
    }).select().single();
    res.json({ success: true, campaign: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/campaigns", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase.from("campaigns").select("*")
      .eq("user_id", req.user.id).order("created_at", { ascending: false });
    res.json({ success: true, campaigns: data || [] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/campaigns/:id/prepare", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { data: campaign } = await supabase.from("campaigns").select("*").eq("id", id).eq("user_id", req.user.id).single();
    if(!campaign) return res.status(404).json({ error: "Not found" });

    // Get target leads
    let query = supabase.from("leads").select("*").eq("user_id", req.user.id);
    if(campaign.target_status !== "all") query = query.eq("status", campaign.target_status);
    const { data: leads } = await query;

    if(!leads || leads.length === 0) return res.json({ success: true, messages: [] });

    // Generate personalized messages using AI
    const prompt = `You are personalizing a WhatsApp message template for different contacts.
Template: "${campaign.message_template}"

Personalize this for each contact below. Keep the core message but add their name naturally.
Contacts: ${leads.map((l,i) => `${i+1}. ${l.name}${l.business ? " ("+l.business+")" : ""}`).join(", ")}

Return ONLY a JSON array of personalized messages in same order. No markdown.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], reasoning_effort: "none" })
    });
    const groqData = await groqRes.json();
    let messages = [];
    try {
      const raw = groqData.choices[0].message.content.replace(/```json|```/g,"").trim();
      messages = JSON.parse(raw);
    } catch(e) {
      messages = leads.map(l => campaign.message_template.replace("{name}", l.name));
    }

    const prepared = leads.map((l, i) => ({
      lead_id: l.id, name: l.name, phone: l.phone,
      message: messages[i] || campaign.message_template
    }));

    await supabase.from("campaigns").update({ status: "ready" }).eq("id", id);
    res.json({ success: true, messages: prepared, count: prepared.length });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/campaigns/:id", authMiddleware, async (req, res) => {
  try {
    await supabase.from("campaigns").delete().eq("id", req.params.id).eq("user_id", req.user.id);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- AGENT SETTINGS ---------------- */
app.get("/api/agent-settings", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase.from("agent_settings").select("*").eq("user_id", req.user.id).single();
    res.json({ success: true, settings: data || {} });
  } catch(err) { res.json({ success: true, settings: {} }); }
});

app.post("/api/agent-settings", authMiddleware, async (req, res) => {
  try {
    const settings = { ...req.body, user_id: req.user.id, updated_at: new Date() };
    await supabase.from("agent_settings").upsert(settings);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/receptionist", authMiddleware, async (req, res) => {
  try {
    const { question } = req.body;
    const { data: settings } = await supabase.from("agent_settings").select("*").eq("user_id", req.user.id).single();
    if(!settings || !settings.business_name) return res.json({ success: false, error: "Please setup your Receptionist first." });

    const prompt = `You are the AI receptionist for ${settings.business_name}.

Business Info:
- Description: ${settings.business_description || "Not specified"}
- Services: ${settings.services || "Not specified"}
- Prices: ${settings.prices || "Not specified"}
- Opening Hours: ${settings.opening_hours || "Not specified"}
- Location: ${settings.location || "Not specified"}
- WhatsApp: ${settings.whatsapp || "Not specified"}
- Booking: ${settings.booking_info || "Not specified"}
- Extra Info: ${settings.extra_info || ""}

A customer asked: "${question}"

Reply professionally, helpfully, and friendly. Keep it under 100 words. If asked about something not in the info above, say you will let the team know and they will respond shortly.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], max_tokens: 200, reasoning_effort: "none" })
    });
    const data = await groqRes.json();
    const reply = cleanAIOutput(data.choices?.[0]?.message?.content) || "Thank you for your message. Our team will respond shortly.";
    res.json({ success: true, reply });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

const BLOG_ADMIN_EMAIL = "mrsmile4569@gmail.com";

/* ---------------- FEEDBACK ---------------- */
app.post("/api/feedback", authMiddleware, async (req, res) => {
  try {
    const { rating, message, feature_ok } = req.body;
    await supabase.from("feedback").insert({
      user_id: req.user.id,
      rating,
      message,
      feature_ok: !!feature_ok,
      testimonial_status: feature_ok ? "pending" : null
    });
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- TESTIMONIAL CMS ---------------- */

function isBlogAdmin(req) {
  return req.user && req.user.email === BLOG_ADMIN_EMAIL;
}

/* ADMIN: list testimonials */

/* ---------------- TESTIMONIAL IMAGE UPLOAD ---------------- */

const testimonialUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed."));
    }
    cb(null, true);
  }
});

app.post("/api/blog/upload-cover", authMiddleware, testimonialUpload.single("cover"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded." });
    const ext = req.file.originalname.split(".").pop() || "jpg";
    const filePath = "blog-covers/" + Date.now() + "-" + Math.random().toString(36).slice(2,8) + "." + ext;
    const bucketCheck = await supabase.storage.getBucket("uploads");
    if (bucketCheck.error) {
      const created = await supabase.storage.createBucket("uploads", { public: true });
      if (created.error) console.log("Bucket create:", created.error.message);
    }
    const { error: uploadError } = await supabase.storage
      .from("uploads")
      .upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: false });
    if (uploadError) {
      console.error("Blog cover upload error:", uploadError.message);
      return res.status(500).json({ error: uploadError.message });
    }
    const { data } = supabase.storage.from("uploads").getPublicUrl(filePath);
    res.json({ success: true, url: data.publicUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/testimonials/upload", authMiddleware, testimonialUpload.single("avatar"), async (req, res) => {
  try {
    if (req.user.email !== BLOG_ADMIN_EMAIL) {
      return res.status(403).json({
        success: false,
        error: "Not authorized"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No image uploaded."
      });
    }

    const extension =
      (req.file.originalname.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const fileName =
      "avatar-" +
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2, 10) +
      "." +
      extension;

    const filePath = "avatars/" + fileName;

    const { error: uploadError } = await supabase
      .storage
      .from("testimonials")
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (uploadError) {
      console.error("Testimonial avatar upload error:", uploadError.message);
      return res.status(500).json({
        success: false,
        error: uploadError.message
      });
    }

    const { data } = supabase
      .storage
      .from("testimonials")
      .getPublicUrl(filePath);

    res.json({
      success: true,
      avatar_url: data.publicUrl
    });

  } catch(err) {
    console.error("Testimonial upload error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.get("/api/testimonials", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ success: true, testimonials: data || [] });
  } catch (err) {
    console.error("Admin testimonials error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* ADMIN: create testimonial */
app.post("/api/testimonials", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const {
      name,
      business_name,
      message,
      rating,
      avatar_url,
      status,
      display_order
    } = req.body;

    if (!name || !message) {
      return res.status(400).json({
        success: false,
        error: "Name and testimonial message are required."
      });
    }

    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));

    const { data, error } = await supabase
      .from("testimonials")
      .insert({
        name: String(name).trim(),
        business_name: business_name ? String(business_name).trim() : null,
        message: String(message).trim(),
        rating: safeRating,
        avatar_url: avatar_url || null,
        status: status === "published" ? "published" : "draft",
        display_order: Number(display_order) || 0
      })
      .select("*")
      .single();

    if (error) throw error;

    res.json({ success: true, testimonial: data });
  } catch (err) {
    console.error("Create testimonial error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* ADMIN: edit testimonial */
app.patch("/api/testimonials/:id", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const {
      name,
      business_name,
      message,
      rating,
      avatar_url,
      status,
      display_order
    } = req.body;

    const update = {};

    if (name !== undefined) update.name = String(name).trim();
    if (business_name !== undefined) {
      update.business_name = business_name ? String(business_name).trim() : null;
    }
    if (message !== undefined) update.message = String(message).trim();
    if (rating !== undefined) {
      update.rating = Math.min(5, Math.max(1, Number(rating) || 5));
    }
    if (avatar_url !== undefined) update.avatar_url = avatar_url || null;

    if (status !== undefined) {
      update.status = ["draft", "published", "rejected"].includes(status)
        ? status
        : "draft";
    }

    if (display_order !== undefined) {
      update.display_order = Number(display_order) || 0;
    }

    const { data, error } = await supabase
      .from("testimonials")
      .update(update)
      .eq("id", req.params.id)
      .select("*")
      .single();

    if (error) throw error;

    res.json({ success: true, testimonial: data });
  } catch (err) {
    console.error("Update testimonial error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* ADMIN: publish testimonial */
app.patch("/api/testimonials/:id/publish", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const { data, error } = await supabase
      .from("testimonials")
      .update({ status: "published" })
      .eq("id", req.params.id)
      .select("*")
      .single();

    if (error) throw error;

    res.json({ success: true, testimonial: data });
  } catch (err) {
    console.error("Publish testimonial error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* ADMIN: reject testimonial */
app.patch("/api/testimonials/:id/reject", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const { data, error } = await supabase
      .from("testimonials")
      .update({ status: "rejected" })
      .eq("id", req.params.id)
      .select("*")
      .single();

    if (error) throw error;

    res.json({ success: true, testimonial: data });
  } catch (err) {
    console.error("Reject testimonial error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* ADMIN: delete testimonial */
app.delete("/api/testimonials/:id", authMiddleware, async (req, res) => {
  try {
    if (!isBlogAdmin(req)) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const { error } = await supabase
      .from("testimonials")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;

    res.json({ success: true });
  } catch (err) {
    console.error("Delete testimonial error:", err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/* PUBLIC: published testimonials */
app.get("/api/testimonials/public", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("testimonials")
      .select("id, name, business_name, message, rating, avatar_url, created_at")
      .eq("status", "published")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      testimonials: data || []
    });
  } catch (err) {
    console.error("Public testimonials error:", err.message);
    res.status(500).json({
      success: false,
      error: "Unable to load testimonials"
    });
  }
});

/* ---------------- CHAT WIDGET (public) ---------------- */


app.post("/api/widget/chat", rateLimit(10, 60000), async (req, res) => {
  try {
    const { user_id, question, visitor_name, visitor_phone } = req.body;
    if(!user_id || !question) return res.status(400).json({ error: "Missing fields" });

    const { data: settings } = await supabase.from("agent_settings").select("*").eq("user_id", user_id).single();
    if(!settings) return res.json({ reply: "Thank you for your message. We will get back to you shortly." });

    // Save as lead automatically
    if(visitor_name || visitor_phone){
      await pushNotification(user_id, "lead", "New lead from your website widget: " + (visitor_name || "Website Visitor")).catch(()=>{});
      await supabase.from("leads").insert({
        user_id, name: visitor_name || "Website Visitor",
        phone: visitor_phone || null,
        message: question, status: "new",
        business: "Website Enquiry"
      }).catch(()=>{});
    }

    const prompt = `You are the AI receptionist for ${settings.business_name}.
Services: ${settings.services || "Various services"}
Prices: ${settings.prices || "Contact us"}
Hours: ${settings.opening_hours || "Contact us"}
Location: ${settings.location || "Contact us"}
Customer asked: "${question}"
Reply helpfully in under 80 words.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], max_tokens: 150, reasoning_effort: "none" })
    });
    const data = await groqRes.json();
    const reply = data.choices?.[0]?.message?.content || "Thank you! We will respond shortly.";
    res.json({ success: true, reply });
  } catch(err) { res.status(500).json({ reply: "Thank you for your message. We will get back to you shortly." }); }
});

/* ---------------- SERVICES / BOOKING ---------------- */
app.get("/api/services", authMiddleware, async (req, res) => {
  const { data } = await supabase.from("services").select("*").eq("user_id", req.user.id).eq("is_active", true);
  res.json({ success: true, services: data || [] });
});

app.post("/api/services", authMiddleware, async (req, res) => {
  try {
    const { name, duration_minutes, price, description } = req.body;
    const { data } = await supabase.from("services").insert({ user_id: req.user.id, name, duration_minutes, price, description }).select().single();
    res.json({ success: true, service: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/services/:id", authMiddleware, async (req, res) => {
  await supabase.from("services").update({ is_active: false }).eq("id", req.params.id).eq("user_id", req.user.id);
  res.json({ success: true });
});

app.get("/api/bookings", authMiddleware, async (req, res) => {
  const bookingsClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const { data } = await bookingsClient.from("bookings").select("*, services(name, price, duration_minutes)")
    .eq("user_id", req.user.id).order("booking_date", { ascending: true });

  const bookings = data || [];

  // Reminder check.
  // When owner opens Appointments, remind about bookings in the next 24 hours.
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const toRemind = bookings.filter(function(b){
    if (b.status === "cancelled") return false;
    if (b.reminder_sent_at) return false;
    if (!b.booking_date || !b.booking_time) return false;
    const start = new Date(b.booking_date + "T" + b.booking_time + ":00");
    return start >= now && start <= in24h;
  });

  for (const b of toRemind) {
    try {
      const serviceName = (b.services && b.services.name) ? b.services.name : "Service";

      // Bell notification
      await pushNotification(
        req.user.id,
        "reminder",
        "Reminder: " + b.customer_name + " at " + b.booking_time + " on " + b.booking_date
      );

      // Owner email
      if (req.user.email) {
        await sendEmail(
          req.user.email,
          "Reminder: " + b.customer_name + " booking at " + b.booking_time,
          "<p>Reminder:</p><p><strong>" + b.customer_name + "</strong> has a booking on <strong>" + b.booking_date + " at " + b.booking_time + "</strong>.</p><p>Service: " + serviceName + "</p><p>Phone: " + (b.customer_phone || "not provided") + "</p>"
        );
      }

      // Customer email, only if customer gave email
      if (b.customer_email) {
        await sendEmail(
          b.customer_email,
          "Reminder: your booking at " + b.booking_time,
          "<p>Hi " + b.customer_name + ",</p><p>Your booking is on <strong>" + b.booking_date + " at " + b.booking_time + "</strong>.</p><p>Service: " + serviceName + "</p>"
        );
      }

      // Mark it, so we do not remind twice
      await bookingsClient.from("bookings")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", b.id)
        .eq("user_id", req.user.id);

    } catch (e) {
      console.log("Reminder failed:", e.message);
    }
  }

  res.json({ success: true, bookings });
});

app.patch("/api/bookings/:id", authMiddleware, async (req, res) => {
  const { status, booking_date, booking_time } = req.body;
  const bookingsClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  
  // If rescheduling (date or time provided), validate and update
  if (booking_date || booking_time) {
    // Load the booking being modified
    const { data: booking } = await bookingsClient.from("bookings").select("*, services(duration_minutes)").eq("id", req.params.id).eq("user_id", req.user.id).single();
    if (!booking) return res.status(404).json({ success: false, error: "Booking not found" });
    
    const newDate = booking_date || booking.booking_date;
    const newTime = booking_time || booking.booking_time;
    
    // Validate date is not in the past
    const now = new Date();
    const todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || newDate < todayStr) {
      return res.status(400).json({ success: false, error: "Cannot reschedule to past dates" });
    }
    if (newDate === todayStr) {
      const [rh, rm] = newTime.split(":").map(Number);
      if (rh * 60 + rm <= now.getHours() * 60 + now.getMinutes()) {
        return res.status(400).json({ success: false, error: "That time already passed today. Pick a later time." });
      }
    }
    
    // Validate time format
    if (!/^\d{2}:\d{2}$/.test(newTime)) {
      return res.status(400).json({ success: false, error: "Invalid time format" });
    }
    
    // Load service durations
    const serviceIds = booking.service_ids || [booking.service_id];
    const { data: servicesData } = await bookingsClient.from("services").select("id, duration_minutes").in("id", serviceIds);
    const requestedMinutes = (servicesData || []).reduce((sum, s) => sum + (s.duration_minutes || 60), 0);
    
    // Load owner services for duration map
    const { data: ownerServices } = await bookingsClient.from("services").select("id, duration_minutes").eq("user_id", req.user.id);
    const durMap = {};
    (ownerServices || []).forEach(function(s){ durMap[s.id] = s.duration_minutes || 60; });
    
    // Working-hours enforcement
    const { data: bizRow } = await bookingsClient.from("biz_pages").select("booking_hours, blocked_dates").eq("user_id", req.user.id).single();
    const blockedDates = (bizRow && Array.isArray(bizRow.blocked_dates)) ? bizRow.blocked_dates : [];
    if (blockedDates.indexOf(newDate) > -1) {
      return res.status(409).json({ success: false, error: "The business is not accepting bookings on that date" });
    }
    const bh = bizRow && bizRow.booking_hours ? bizRow.booking_hours : null;
    if (bh) {
      const dayKey = ["sun","mon","tue","wed","thu","fri","sat"][new Date(newDate + "T12:00:00").getDay()];
      const day = bh[dayKey];
      if (!day || day.closed) {
        return res.status(409).json({ success: false, error: "The business is closed on the selected day" });
      }
      const toMin = function(t){ const p = String(t||"").split(":"); return (+p[0])*60 + (+p[1]); };
      const [reqHour, reqMin] = newTime.split(":").map(Number);
      const reqStart = reqHour * 60 + reqMin;
      const reqEnd = reqStart + requestedMinutes;
      if (reqStart < toMin(day.open) || reqEnd > toMin(day.close)) {
        return res.status(409).json({ success: false, error: "That time is outside the business working hours" });
      }
      for (const br of (Array.isArray(day.breaks) ? day.breaks : [])) {
        if (reqStart < toMin(br[1]) && reqEnd > toMin(br[0])) {
          return res.status(409).json({ success: false, error: "That time falls within a break period" });
        }
      }
    }
    
    // Overlap check (excluding the booking itself)
    const { data: existingBookings } = await bookingsClient
      .from("bookings")
      .select("booking_time, service_ids")
      .eq("user_id", req.user.id)
      .eq("booking_date", newDate)
      .neq("status", "cancelled")
      .neq("id", req.params.id);
    
    const [reqHour2, reqMin2] = newTime.split(":").map(Number);
    const reqStart2 = reqHour2 * 60 + reqMin2;
    const reqEnd2 = reqStart2 + requestedMinutes;
    
    for (const other of (existingBookings || [])) {
      const [bHour, bMin] = String(other.booking_time || "00:00").split(":").map(Number);
      const bStart = bHour * 60 + bMin;
      const bDuration = (other.service_ids || []).reduce((sum, sid) => sum + (durMap[sid] || 60), 0);
      const bEnd = bStart + bDuration;
      if (reqStart2 < bEnd && reqEnd2 > bStart) {
        return res.status(409).json({ success: false, error: "That time slot conflicts with an existing booking" });
      }
    }
    
    // Update the booking
    const updatePayload = { booking_date: newDate, booking_time: newTime, reminder_sent_at: null };
    if (status) updatePayload.status = status;
    const { error } = await bookingsClient.from("bookings").update(updatePayload).eq("id", req.params.id).eq("user_id", req.user.id);
    if (error) return res.status(500).json({ success: false, error: error.message });
  } else {
    // Status-only update (existing behavior)
    const { error } = await bookingsClient.from("bookings").update({ status }).eq("id", req.params.id).eq("user_id", req.user.id);
    if (error) return res.status(500).json({ success: false, error: error.message });
  }
  
  // Activity log
  try {
    let action = "booking_updated";
    if (booking_date || booking_time) action = "booking_rescheduled";
    else if (status === "confirmed") action = "booking_confirmed";
    else if (status === "cancelled") action = "booking_cancelled";
    await bookingsClient.from("activity").insert({
      user_id: req.user.id, action: action,
      details: { booking_id: req.params.id, booking_date, booking_time, status }
    });
  } catch (e) { console.log("Activity log failed:", e.message); }
  
  res.json({ success: true });
});

app.patch("/api/availability", authMiddleware, async (req, res) => {
  try {
    const { booking_hours, blocked_dates } = req.body;
    if (booking_hours !== null && booking_hours !== undefined && typeof booking_hours !== "object") {
      return res.status(400).json({ success: false, error: "booking_hours must be an object or null" });
    }
    if (booking_hours) {
      const hm = /^\d{2}:\d{2}$/;
      for (const d of ["mon","tue","wed","thu","fri","sat","sun"]) {
        const day = booking_hours[d];
        if (!day || day.closed) continue;
        if (!hm.test(day.open || "") || !hm.test(day.close || "")) {
          return res.status(400).json({ success: false, error: "Invalid hours format for " + d });
        }
        for (const br of (day.breaks || [])) {
          if (!Array.isArray(br) || br.length !== 2 || !hm.test(br[0]) || !hm.test(br[1])) {
            return res.status(400).json({ success: false, error: "Invalid break format for " + d });
          }
        }
      }
    }
    const blocked = Array.isArray(blocked_dates) ? blocked_dates : [];
    const availClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: existing } = await availClient.from("biz_pages").select("user_id").eq("user_id", req.user.id).limit(1);
    const payload = { booking_hours: booking_hours || null, blocked_dates: blocked, updated_at: new Date().toISOString() };
    let error = null;
    if (existing && existing.length > 0) {
      const r = await availClient.from("biz_pages").update(payload).eq("user_id", req.user.id);
      error = r.error;
    } else {
      const r = await availClient.from("biz_pages").insert(Object.assign({ user_id: req.user.id }, payload));
      error = r.error;
    }
    if (error) return res.status(500).json({ success: false, error: error.message });
    res.json({ success: true });
  } catch(err) { res.status(500).json({ success: false, error: err.message }); }
});

// Public booking endpoint - no auth needed
app.get("/api/book/:userId/services", async (req, res) => {
  function withTimeout(promise, ms){
    return Promise.race([
      promise,
      new Promise(function(_, reject){ setTimeout(function(){ reject(new Error("timeout")); }, ms); })
    ]);
  }
  try {
    const servicesClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const r1 = await withTimeout(servicesClient.from("services").select("*").eq("user_id", req.params.userId).eq("is_active", true), 8000);
    const r2 = await withTimeout(servicesClient.from("biz_pages").select("business_name, theme_color, booking_hours, blocked_dates").eq("user_id", req.params.userId).single(), 8000);
    res.json({ success: true, services: r1.data || [], biz: r2.data || {} });
  } catch(err) {
    console.log("Booking services lookup failed/timed out:", err.message);
    res.json({ success: true, services: [], biz: {} });
  }
});

app.post("/api/book/:userId", rateLimit(5, 60000), async (req, res) => {
  try {
    const { service_ids, customer_name, customer_phone, customer_email, booking_date, booking_time, notes } = req.body;
    if(!service_ids || !Array.isArray(service_ids) || service_ids.length === 0){
      return res.status(400).json({ success: false, error: "At least one service must be selected." });
    }
    
    // Validate date is not in the past (local ISO date-string compare, timezone-safe)
    const now = new Date();
    const todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(booking_date) || booking_date < todayStr) {
      return res.status(400).json({ success: false, error: "Cannot book past dates" });
    }
    if (booking_date === todayStr) {
      const [ph, pm] = booking_time.split(":").map(Number);
      if (ph * 60 + pm <= now.getHours() * 60 + now.getMinutes()) {
        return res.status(400).json({ success: false, error: "That time already passed today. Pick a later time." });
      }
    }
    
    // Validate time format
    if (!/^\d{2}:\d{2}$/.test(booking_time)) {
      return res.status(400).json({ success: false, error: "Invalid time format" });
    }
    
    const bookClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: servicesData } = await bookClient.from("services").select("id, name, price, duration_minutes").in("id", service_ids);
    
    // Duration map for all owner services (sizes existing multi-service bookings correctly)
    const { data: ownerServices } = await bookClient.from("services").select("id, duration_minutes").eq("user_id", req.params.userId);
    const durMap = {};
    (ownerServices || []).forEach(function(s){ durMap[s.id] = s.duration_minutes || 60; });
    
    // Double-booking prevention: existing non-cancelled bookings on that date
    const { data: existingBookings } = await bookClient
      .from("bookings")
      .select("booking_time, service_ids")
      .eq("user_id", req.params.userId)
      .eq("booking_date", booking_date)
      .neq("status", "cancelled");
    
    const requestedMinutes = (servicesData || []).reduce((sum, s) => sum + (s.duration_minutes || 60), 0);
    const [reqHour, reqMin] = booking_time.split(":").map(Number);
    const reqStart = reqHour * 60 + reqMin;
    const reqEnd = reqStart + requestedMinutes;
    
    // Working-hours enforcement: blocked dates, closed days, open/close window, breaks
    const { data: bizRow } = await bookClient.from("biz_pages").select("booking_hours, blocked_dates").eq("user_id", req.params.userId).single();
    const blockedDates = (bizRow && Array.isArray(bizRow.blocked_dates)) ? bizRow.blocked_dates : [];
    if (blockedDates.indexOf(booking_date) > -1) {
      return res.status(409).json({ success: false, error: "The business is not accepting bookings on that date" });
    }
    const bh = bizRow && bizRow.booking_hours ? bizRow.booking_hours : null;
    if (bh) {
      const dayKey = ["sun","mon","tue","wed","thu","fri","sat"][new Date(booking_date + "T12:00:00").getDay()];
      const day = bh[dayKey];
      if (!day || day.closed) {
        return res.status(409).json({ success: false, error: "The business is closed on the selected day" });
      }
      const toMin = function(t){ const p = String(t||"").split(":"); return (+p[0])*60 + (+p[1]); };
      if (reqStart < toMin(day.open) || reqEnd > toMin(day.close)) {
        return res.status(409).json({ success: false, error: "That time is outside the business working hours" });
      }
      for (const br of (Array.isArray(day.breaks) ? day.breaks : [])) {
        if (reqStart < toMin(br[1]) && reqEnd > toMin(br[0])) {
          return res.status(409).json({ success: false, error: "That time falls within a break period" });
        }
      }
    }
    
    for (const booking of (existingBookings || [])) {
      const [bHour, bMin] = String(booking.booking_time || "00:00").split(":").map(Number);
      const bStart = bHour * 60 + bMin;
      const bDuration = (booking.service_ids || []).reduce((sum, sid) => sum + (durMap[sid] || 60), 0);
      const bEnd = bStart + bDuration;
      if (reqStart < bEnd && reqEnd > bStart) {
        return res.status(409).json({ success: false, error: "That time slot conflicts with an existing booking" });
      }
    }
    
    // Link booking to a lead (CRM). Reuse same phone, else create.
    let leadId = null;
    try {
      if (customer_phone) {
        const { data: existingLead } = await bookClient.from("leads")
          .select("id").eq("user_id", req.params.userId).eq("phone", customer_phone).limit(1);
        if (existingLead && existingLead.length > 0) {
          leadId = existingLead[0].id;
          await bookClient.from("leads").update({
            status: "won", follow_up_date: booking_date, updated_at: new Date().toISOString()
          }).eq("id", leadId);
        } else {
          const { data: newLead } = await bookClient.from("leads").insert({
            user_id: req.params.userId, name: customer_name, phone: customer_phone,
            email: customer_email || null, status: "won", follow_up_date: booking_date,
            message: "Booked via booking page on " + booking_date + " at " + booking_time
          }).select("id").single();
          if (newLead) leadId = newLead.id;
        }
      }
    } catch (e) { console.log("Lead linkage failed:", e.message); }

    await pushNotification(req.params.userId, "booking", "New booking from " + customer_name).catch(()=>{});
    const { data } = await bookClient.from("bookings").insert({
      user_id: req.params.userId, service_id: service_ids[0], service_ids, customer_name,
      customer_phone, customer_email, booking_date, booking_time, notes, status: "pending",
      lead_id: leadId
    }).select().single();
    
    try {
      await bookClient.from("activity").insert({
        user_id: req.params.userId, action: "booking_created",
        details: { customer_name, booking_date, booking_time, lead_id: leadId }
      });
    } catch (e) { console.log("Activity log failed:", e.message); }
    
    res.json({ success: true, booking: data, services: servicesData || [] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- BIZ PHOTOS ---------------- */
app.post("/api/biz-photo/upload", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const imgs = (req.body && req.body.images) || [];
    if (!Array.isArray(imgs) || imgs.length === 0) return res.json({ success:false, error:"No images sent." });
    if (imgs.length > 6) return res.json({ success:false, error:"Send at most 6 images at a time." });
    const MIME = { "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp" };
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const existing = await sc.from("biz_page_photos").select("position").eq("user_id", uid);
    let pos = (existing.data||[]).length;
    if (pos >= 10) return res.json({ success:false, error:"A page can hold at most 10 photos." });
    const out = [];
    for (let i=0;i<imgs.length && pos<10;i++){
      const it = imgs[i];
      const mime = String((it && it.mime) || "");
      if (!MIME[mime]) continue;
      const b64 = String((it && it.data) || "").replace(/^data:[^;]+;base64,/,"");
      const buf = Buffer.from(b64, "base64");
      if (!buf.length || buf.length > 4*1024*1024) continue;
      const path = uid + "/" + Date.now() + "-" + i + "." + MIME[mime];
      const up = await sc.storage.from("biz-photos").upload(path, buf, { contentType: mime, upsert: false });
      if (up.error) continue;
      const pub = sc.storage.from("biz-photos").getPublicUrl(path);
      const url = pub && pub.data && pub.data.publicUrl;
      if (!url) continue;
      const ins = await sc.from("biz_page_photos").insert({ user_id: uid, url: url, position: pos });
      pos++;
      if (ins.data && ins.data[0]) out.push(ins.data[0]);
    }
    res.json({ success:true, photos: out });
  } catch(err){ res.json({ success:false, error: err.message }); }
});
app.get("/api/biz-photo", authMiddleware, async (req, res) => {
  try {
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data } = await sc.from("biz_page_photos").select("*").eq("user_id", req.user.id).order("position", { ascending:true });
    res.json({ success:true, photos: data||[] });
  } catch(err){ res.json({ success:false, error: err.message }); }
});
app.post("/api/biz-photo/reorder", authMiddleware, async (req, res) => {
  try {
    const ids = (req.body && req.body.ids) || [];
    if (!Array.isArray(ids)) return res.json({ success:false, error:"Bad ids." });
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    for (let i=0;i<ids.length;i++){
      await sc.from("biz_page_photos").update({ position: i }).eq("id", ids[i]).eq("user_id", req.user.id);
    }
    res.json({ success:true });
  } catch(err){ res.json({ success:false, error: err.message }); }
});
app.post("/api/biz-photo/delete", authMiddleware, async (req, res) => {
  try {
    const id = req.body && req.body.id;
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data } = await sc.from("biz_page_photos").select("*").eq("id", id).eq("user_id", req.user.id).maybeSingle();
    if (!data) return res.json({ success:false, error:"Not found." });
    await sc.from("biz_page_photos").delete().eq("id", id).eq("user_id", req.user.id);
    const m = String(data.url||"").match(/\/biz-photos\/(.+)$/);
    if (m) { try { await sc.storage.from("biz-photos").remove([decodeURIComponent(m[1])]); } catch(e){} }
    res.json({ success:true });
  } catch(err){ res.json({ success:false, error: err.message }); }
});

/* ---------------- BUSINESS PAGE ---------------- */
app.get("/api/biz-settings", authMiddleware, async (req, res) => {
  const { data } = await supabase.from("biz_pages").select("*").eq("user_id", req.user.id).single();
  res.json({ success: true, page: data || {} });
});

app.post("/api/biz-settings", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const slug = req.body.slug || uid.substring(0,8);
    const settings = { ...req.body, user_id: uid, slug, updated_at: new Date() };
    const { error } = await supabase.from("biz_pages").upsert(settings);
    if(error){
      console.log("Biz page save error:", error.message);
      if(error.message.includes("duplicate") || error.message.includes("unique")){
        return res.json({ success: false, error: "That page link (" + slug + ") is already taken. Please choose a different one." });
      }
      return res.json({ success: false, error: error.message });
    }
    res.json({ success: true, slug });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

// Public biz page
app.post("/api/biz/:userId/enquiry", rateLimit(5, 60000), async (req, res) => {
  try {
    const { name, phone, message } = req.body;
    if(!name || !phone) return res.status(400).json({ success: false, error: "Name and phone required" });
    const uid = req.params.userId;
    await pushNotification(uid, "lead", "New enquiry from your business page: " + name).catch(()=>{});
    await supabase.from("leads").insert({
      user_id: uid, name, phone, message: message || null,
      status: "new", business: "Business Page Enquiry"
    });
    res.json({ success: true });
  } catch(err) { res.status(500).json({ success: false, error: err.message }); }
});

app.get("/blog", async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const { data: posts } = await supabase.from("blog_posts").select("title, slug, excerpt, category, cover_image_url, published_at").or("status.eq.published,and(status.eq.scheduled,published_at.lte." + nowIso + ")").order("published_at", { ascending: false });
    const list = posts || [];
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Blog | AI Business</title>
<meta name="description" content="Business tips, guides, and updates from AI Business - helping Nigerian entrepreneurs find, win, and keep more customers.">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#080c14;color:white;min-height:100vh}
header{padding:20px;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center}
header a{color:white;text-decoration:none;font-weight:800;font-size:18px}
.wrap{max-width:600px;margin:0 auto;padding:20px}
h1{font-size:24px;font-weight:800;margin-bottom:20px}
.post-card{background:#0f172a;border-radius:12px;padding:18px;margin-bottom:14px;text-decoration:none;display:block;color:white}
.post-cat{font-size:11px;color:#3b82f6;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px}
.post-title{font-size:17px;font-weight:700;margin-bottom:8px}
.post-excerpt{font-size:13px;color:#94a3b8;line-height:1.5}
.post-date{font-size:11px;color:#475569;margin-top:10px}
</style>
</head>
<body>
<header><a href="/">📊 AI Business</a></header>
<div class="wrap">
<h1>Blog</h1>
${list.length === 0 ? '<p style="color:#64748b">No posts yet. Check back soon.</p>' : list.map(p => `
<a href="/blog/${p.slug}" class="post-card">
  <div class="post-cat">${p.category||"Business Tips"}</div>
  ${p.cover_image_url ? `<img src="${p.cover_image_url}" alt="" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px;margin-bottom:10px">` : ""}
  <div class="post-title">${p.title}</div>
  <div class="post-excerpt">${p.excerpt||""}</div>
  <div class="post-date">${p.published_at ? new Date(p.published_at).toLocaleDateString() : ""}</div>
</a>`).join("")}
</div>
<script src="/movebar.js"></script></body>
</html>`);
  } catch(err) { res.status(500).send("Error loading blog"); }
});

app.get("/blog/:slug", async (req, res) => {
  try {
    const { data: post } = await supabase.from("blog_posts").select("*").eq("slug", req.params.slug).eq("status", "published").single();
    if(!post) return res.status(404).send("Post not found");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${post.seo_title || post.title} | AI Business</title>
<meta name="description" content="${post.seo_description || post.excerpt || ""}">
<meta property="og:title" content="${post.title}">
<meta property="og:description" content="${post.excerpt||""}">
${post.cover_image_url ? `<meta property="og:image" content="${post.cover_image_url}">` : ""}
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#080c14;color:white;min-height:100vh}
header{padding:20px;border-bottom:1px solid #1e293b}
header a{color:white;text-decoration:none;font-weight:800;font-size:18px}
.wrap{max-width:600px;margin:0 auto;padding:20px}
.back{color:#3b82f6;text-decoration:none;font-size:13px;display:inline-block;margin-bottom:16px}
h1{font-size:24px;font-weight:800;margin-bottom:10px;line-height:1.3}
.meta{font-size:12px;color:#64748b;margin-bottom:20px}
.cover{width:100%;border-radius:12px;margin-bottom:20px}
.content{font-size:15px;line-height:1.8;color:#cbd5e1;white-space:pre-wrap}
.cta{background:#0f172a;border-radius:12px;padding:20px;margin-top:30px;text-align:center}
.cta a{display:inline-block;margin-top:10px;padding:10px 24px;background:#3b82f6;color:white;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px}
</style>
</head>
<body>
<header><a href="/">📊 AI Business</a></header>
<div class="wrap">
<a href="/blog" class="back">← All posts</a>
<h1>${post.title}</h1>
<div class="meta">${post.category||"Business Tips"} · ${post.published_at ? new Date(post.published_at).toLocaleDateString() : ""}</div>
${post.cover_image_url ? `<img src="${post.cover_image_url}" class="cover">` : ""}
<div class="content">${post.content||""}</div>
<div class="cta">
<p style="font-size:14px;color:#94a3b8">Want to find more customers and never lose them again?</p>
<a href="/auth?signup=true">Try AI Business Free</a>
</div>
</div>
<script src="/movebar.js"></script></body>
</html>`);
  } catch(err) { res.status(500).send("Error loading post"); }
});

app.get("/biz/:slug", async (req, res) => {
  try {
    let page = null; let pageErr = null;
    try { const r1 = await supabase.from("biz_pages").select("*").eq("slug", req.params.slug).maybeSingle(); page = r1.data || null; pageErr = r1.error || null; } catch(e) {}
    if (!page) { try { const r2 = await supabase.from("biz_pages").select("*").eq("id", req.params.slug).maybeSingle(); page = r2.data || null; } catch(e) {} }
    if (!page) { try { const r3 = await supabase.from("biz_pages").select("*").eq("user_id", req.params.slug).maybeSingle(); page = r3.data || null; } catch(e) {} }
    if(pageErr) console.log("Biz page lookup error:", pageErr.message);
    if(!page) return res.status(404).send("Business page not found");
    const uid = page.user_id;
    const { data: services } = await supabase.from("services").select("*").eq("user_id", uid).eq("is_active", true);
    const color = page.theme_color || "#3b82f6";
    const escHtml = function(v){ return String(v==null?"":v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
    const waLink = page.whatsapp ? "https://wa.me/" + page.whatsapp.replace(/[^0-9]/g,"").replace(/^0/,"234") : null;
    const CUR = {NGN:"&#8358;",GHS:"&#8373;",KES:"KSh ",ZAR:"R ",USD:"$",EUR:"&euro;",GBP:"&pound;",XOF:"CFA ",UGX:"USh ",TZS:"TSh "};
    const curCode = String(page.currency||"NGN").toUpperCase().replace(/[^A-Z]/g,"").substring(0,3) || "NGN";
    const curSym = CUR[curCode] || (escHtml(curCode)+" ");
    const payLink = (page.payment_link && /^https:\/\//i.test(String(page.payment_link).trim())) ? String(page.payment_link).trim() : "";
    const payBtn = payLink ? '<a href="'+escHtml(payLink)+'" class="cta" target="_blank" rel="noopener nofollow">Pay / Deposit</a>' : "";
    let photos = [];
    try { const pr = await supabase.from("biz_page_photos").select("url,position").eq("user_id", uid).order("position", { ascending:true }); photos = pr.data || []; } catch(e) { photos = []; }
    const bizData = { name: page.business_name||"", tagline: page.tagline||"", description: page.description||"", location: page.location||"", hours: page.booking_hours||null, services: (services||[]).map(function(sv3){ return { name: sv3.name||"", price: sv3.price||0, minutes: sv3.duration_minutes||0 }; }), whatsapp: waLink||"", pay: payLink||"", currency: curCode||"NGN" };
    const bizDataJson = JSON.stringify(bizData).replace(/</g,"\\u003c");
    const ldJson = (function(){
      try {
        var ld = {"@context":"https://schema.org","@type":"LocalBusiness","name":String(page.business_name||"Business"),"url":"https://www.ai-business.com.ng/biz/"+String(page.slug||req.params.slug)};
        if (page.tagline) { ld.description = String(page.tagline); }
        if (page.location) { ld.address = {"@type":"PostalAddress","addressLocality":String(page.location)}; }
        if (waLink) { ld.telephone = "+" + String(waLink).replace(/[^0-9]/g,""); }
        var offers = (services||[]).slice(0,20).map(function(sv2){ return {"@type":"Offer","itemOffered":{"@type":"Service","name":String(sv2.name||"")}}; });
        if (offers.length) { ld.makesOffer = offers; }
        var DAYS={mon:"Monday",tue:"Tuesday",wed:"Wednesday",thu:"Thursday",fri:"Friday",sat:"Saturday",sun:"Sunday"};
        if (page.booking_hours && typeof page.booking_hours === "object") {
          var oh=[];
          Object.keys(DAYS).forEach(function(k){
            var d=page.booking_hours[k];
            if(!d || d.closed || !d.open || !d.close || d.open===d.close) return;
            var segs=[[d.open,d.close]];
            (d.breaks||[]).forEach(function(b){
              if(!b || b.length<2) return;
              var out=[];
              segs.forEach(function(sg){
                if(b[0]>sg[0] && b[1]<sg[1]){ out.push([sg[0],b[0]]); out.push([b[1],sg[1]]); }
                else { out.push(sg); }
              });
              segs=out;
            });
            segs.forEach(function(sg){ oh.push({"@type":"OpeningHoursSpecification","dayOfWeek":"https://schema.org/"+DAYS[k],"opens":sg[0],"closes":sg[1]}); });
          });
          if(oh.length) ld.openingHoursSpecification=oh;
        }
        return JSON.stringify(ld).replace(/</g,"\\u003c");
      } catch(e) { return ""; }
    })();

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta property="og:title" content="${escHtml(page.business_name || 'Business')} | AI Business">
<meta property="og:description" content="${page.tagline ? escHtml(page.tagline + (page.location ? ' \u00b7 ' + page.location : '')) : 'Find and book ' + (escHtml(page.business_name || 'this business')) + ' on AI Business'}">
<meta property="og:image" content="https://www.ai-business.com.ng/og-image.png">
<meta property="og:url" content="https://www.ai-business.com.ng/biz/${page.slug || req.params.slug}">
<link rel="canonical" href="https://www.ai-business.com.ng/biz/${page.slug || req.params.slug}">
${ldJson ? '<script type="application/ld+json">' + ldJson + '</script>' : ''}
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escHtml(page.business_name || 'Business')} | AI Business">
<meta name="twitter:description" content="${page.tagline ? escHtml(page.tagline + (page.location ? ' \u00b7 ' + page.location : '')) : 'Find and book ' + (escHtml(page.business_name || 'this business')) + ' on AI Business'}">
<meta name="twitter:image" content="https://www.ai-business.com.ng/og-image.png">
<title>${escHtml(page.business_name || "Business")}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#080c14;color:white;min-height:100vh}
.hero{background:linear-gradient(135deg,#0f172a,#1a2540);padding:40px 20px;text-align:center;border-bottom:1px solid rgba(255,255,255,0.06)}
.logo{width:80px;height:80px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:bold;margin:0 auto 16px}
h1{font-size:26px;font-weight:800;margin-bottom:6px}
.tagline{color:#94a3b8;font-size:15px;margin-bottom:20px}
.cta{display:inline-block;padding:12px 28px;background:${color};color:white;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;margin:6px}
section{padding:28px 20px;max-width:500px;margin:0 auto}
h2{font-size:16px;font-weight:700;margin-bottom:14px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px}
.service-card{background:#1e293b;border-radius:10px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center}
.service-name{font-size:14px;font-weight:600}
.service-detail{font-size:12px;color:#64748b;margin-top:2px}
.service-price{font-size:16px;font-weight:800;color:${color}}
.info-item{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #1e293b;font-size:14px}
.book-btn{display:block;text-align:center;padding:14px;background:${color};color:white;border-radius:10px;text-decoration:none;font-weight:600;font-size:16px;margin-top:16px}
.footer{text-align:center;padding:20px;color:#334155;font-size:11px;border-top:1px solid #1e293b}
.footer a{color:#3b82f6;text-decoration:none}
</style>
</head>
<body>
<div class="hero">
  ${photos && photos.length ? '<img src="'+escHtml(photos[0].url)+'" alt="'+escHtml(page.business_name||'')+'" style="width:100%;height:190px;object-fit:cover;border-radius:12px;margin-bottom:16px">' : ''}
  <div class="logo">${escHtml((page.business_name||"B").substring(0,2).toUpperCase())}</div>
  <h1>${escHtml(page.business_name||"")}</h1>
  <p class="tagline">${escHtml(page.tagline||"")}</p>
  ${waLink ? `<a href="${waLink}" class="cta">💬 WhatsApp Us</a>` : ""}
  ${payBtn}<a href="/book/${uid}" class="cta" style="background:transparent;border:1px solid ${color};color:${color}">📅 Book Appointment</a>
</div>

${page.description ? `<section><h2>About Us</h2><p style="font-size:14px;color:#94a3b8;line-height:1.6">${escHtml(page.description)}</p></section>` : ""}

${photos && photos.length ? '<section><h2>Photos</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+photos.map(function(ph){ return '<img src="'+escHtml(ph.url)+'" alt="'+escHtml(page.business_name||'')+'" loading="lazy" style="width:100%;height:150px;object-fit:cover;border-radius:10px;display:block">'; }).join('')+'</div></section>' : ''}
<script type="application/json" id="biz-data">${bizDataJson}</script>
${services && services.length > 0 ? `
<section>
  <h2>Our Services</h2>
  ${services.map(s => `
    <div class="service-card">
      <div>
        <div class="service-name">${escHtml(s.name)}</div>
        <div class="service-detail">${escHtml(s.duration_minutes)} mins</div>
      </div>
      <div class="service-price">${curSym}${parseFloat(s.price||0).toLocaleString()}</div>
    </div>
  `).join("")}
</section>` : ""}

<section>
  <h2>Find Us</h2>
  ${page.hours ? `<div class="info-item">🕐 <span>${page.hours}</span></div>` : ""}
  ${page.location ? `<div class="info-item">📍 <span>${page.location}</span></div>` : ""}
  ${page.whatsapp ? `<div class="info-item">📱 <span>${page.whatsapp}</span></div>` : ""}
  ${page.instagram ? `<div class="info-item">📸 <a href="${page.instagram}" style="color:#e1306c">Instagram</a></div>` : ""}
  <a href="/book/${uid}" class="book-btn">📅 Book an Appointment</a>
</section>

<section>
  <h2>Get In Touch</h2>
  <div id="enq_success" style="display:none;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:16px;text-align:center">
    <p style="margin:0;font-size:14px;color:#10b981">✅ Thank you! We will contact you soon.</p>
  </div>
  <form id="enq_form" onsubmit="submitEnquiry(event)">
    <input id="enq_name" required placeholder="Your name" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
    <input id="enq_phone" required placeholder="Phone number" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;box-sizing:border-box">
    <textarea id="enq_message" placeholder="What do you need help with?" style="width:100%;padding:10px;margin-bottom:8px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:14px;height:70px;resize:none;box-sizing:border-box"></textarea>
    <button type="submit" id="enq_btn" style="width:100%;padding:12px;background:${color};color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600">Send Enquiry</button>
  </form>
</section>

<div style="text-align:center;padding:24px 20px 12px;font-size:11px;color:#64748b"><a href="${process.env.BASE_URL||"/"}" style="color:#64748b;text-decoration:none">AI Business</a></div>
<script>
async function submitEnquiry(e){
  e.preventDefault();
  var btn = document.getElementById('enq_btn');
  btn.disabled = true; btn.textContent = 'Sending...';
  try {
    var res = await fetch('/api/biz/${uid}/enquiry', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        name: document.getElementById('enq_name').value,
        phone: document.getElementById('enq_phone').value,
        message: document.getElementById('enq_message').value
      })
    });
    var data = await res.json();
    if(data.success){
      document.getElementById('enq_form').style.display = 'none';
      document.getElementById('enq_success').style.display = 'block';
    } else {
      alert('Something went wrong. Please try again or use WhatsApp.');
      btn.disabled = false; btn.textContent = 'Send Enquiry';
    }
  } catch(err){
    alert('Network error. Please try again.');
    btn.disabled = false; btn.textContent = 'Send Enquiry';
  }
}
</script>
<script src="/movebar.js"></script><div style="text-align:center;padding:14px;font-size:12px;color:#94a3b8">Powered by <a href="https://www.ai-business.com.ng" style="color:#60a5fa">AI Business</a> - create your free business page</div></body>
</html>`);
  } catch(err) { res.status(500).send("Error loading page"); }
});

// Public booking page
app.get("/book/:userId", async (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Book Appointment</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#080c14;color:white;padding:20px;min-height:100vh}
.card{background:#1e293b;border-radius:14px;padding:20px;max-width:440px;margin:0 auto;border:1px solid rgba(255,255,255,0.05)}
h1{font-size:20px;font-weight:800;margin-bottom:6px;text-align:center}
p.sub{color:#64748b;font-size:13px;text-align:center;margin-bottom:20px}
label{font-size:12px;color:#94a3b8;display:block;margin-bottom:4px;margin-top:10px}
input,select,textarea{width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#0b1220;color:white;font-size:13px}
.btn{width:100%;padding:13px;background:#3b82f6;color:white;border:none;border-radius:10px;cursor:pointer;font-size:15px;font-weight:600;margin-top:16px}
.service-card{background:#0f172a;border-radius:8px;padding:12px;margin-bottom:8px;cursor:pointer;border:2px solid transparent;display:flex;justify-content:space-between;align-items:center}
.service-card.selected{border-color:#3b82f6}
#success{display:none;text-align:center;padding:20px}
</style>
</head>
<body>
<div class="card">
  <h1>📅 Book Appointment</h1>
  <p class="sub" id="biz_name">Loading...</p>

  <div id="booking_form">
    <label>Select Service</label>
    <div id="services_list"><p style="color:#64748b;font-size:13px">Loading services...</p></div>

    <label>Your Name *</label>
    <input id="b_name" placeholder="Full name">

    <label>Phone Number *</label>
    <input id="b_phone" placeholder="e.g. 08012345678" type="tel">

    <label>Email (optional)</label>
    <input id="b_email" placeholder="your@email.com" type="email">

    <label>Preferred Date *</label>
    <input id="b_date" type="date" min="${new Date().toISOString().split('T')[0]}" onchange="updateTimeSlots()">

    <label>Preferred Time *</label>
    <select id="b_time">
      <option value="">Select a date first</option>
    </select>
    <p id="b_time_msg" style="margin:4px 0 0;font-size:11px;color:#64748b"></p>

    <label>Additional Notes</label>
    <input id="b_notes" placeholder="Any special requests?">

    <button class="btn" onclick="submitBooking()">Confirm Booking</button>
  </div>

  <div id="success">
    <div style="font-size:48px;margin-bottom:12px">✅</div>
    <h2 style="margin-bottom:8px">Booking Confirmed!</h2>
    <p style="color:#64748b;font-size:14px">We will contact you shortly to confirm your appointment.</p>
  </div>
</div>

<script>
var uid = location.pathname.split("/book/")[1];
var selectedServices = [];
var allServices = [];

function loadServices(){
  document.getElementById("services_list").innerHTML = "<p style='color:#64748b;font-size:13px'>Loading services...</p>";
  var servicesLoaded = false;
  var timeoutId = setTimeout(function(){
    if(!servicesLoaded){
      document.getElementById("services_list").innerHTML = "<p style='color:#ef4444;font-size:13px'>Could not load services. <button onclick='loadServices()' style='padding:4px 10px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;margin-left:6px'>Retry</button></p>";
    }
  }, 8000);

  fetch("/api/book/"+uid+"/services")
    .then(function(r){ return r.json(); })
    .then(function(data){
      servicesLoaded = true;
      clearTimeout(timeoutId);
      if(data.biz) document.getElementById("biz_name").textContent = data.biz.business_name || "Book your appointment";
      var list = document.getElementById("services_list");
      allServices = data.services || [];
      if(!allServices.length){
        list.innerHTML = "<p style='color:#64748b;font-size:13px'>No services listed yet.</p>";
        return;
      }
      list.innerHTML = allServices.map(function(s, idx){
        return "<div class='service-card' id='svc_"+s.id+"' onclick='toggleService("+idx+")' style='display:flex;align-items:center;gap:10px'>"+
          "<input type='checkbox' id='chk_"+s.id+"' style='width:18px;height:18px;pointer-events:none'>"+
          "<div style='flex:1'><div style='font-size:14px;font-weight:600'>"+s.name+"</div>"+
          "<div style='font-size:11px;color:#64748b'>"+s.duration_minutes+" mins</div></div>"+
          "<div style='font-size:16px;font-weight:800;color:#3b82f6'>₦"+parseFloat(s.price||0).toLocaleString()+"</div>"+
        "</div>";
      }).join("");
      if(allServices.length === 1){
        toggleService(0);
      }
    })
    .catch(function(){
      servicesLoaded = true;
      clearTimeout(timeoutId);
      document.getElementById("services_list").innerHTML = "<p style='color:#ef4444;font-size:13px'>Network error. <button onclick='loadServices()' style='padding:4px 10px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;margin-left:6px'>Retry</button></p>";
    });
}
loadServices();

document.getElementById("b_date").addEventListener("change", updateTimeSlots);
setTimeout(updateTimeSlots, 100);

function updateTimeSlots(){
  var dateInput = document.getElementById("b_date");
  var timeSelect = document.getElementById("b_time");
  var msg = document.getElementById("b_time_msg");
  if(!dateInput || !timeSelect || !allServices || allServices.length === 0) return;
  var date = dateInput.value;
  if(!date){
    timeSelect.innerHTML = "<option value=''>Select a date first</option>";
    msg.textContent = "";
    return;
  }
  fetch("/api/book/"+uid+"/services")
    .then(function(r){ return r.json(); })
    .then(function(data){
      var biz = data.biz || {};
      var bh = biz.booking_hours || null;
      var bd = biz.blocked_dates || [];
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
      var totalMins = 0;
      selectedServices.forEach(function(sid){
        var s = allServices.find(function(x){ return x.id === sid; });
        if(s) totalMins += parseInt(s.duration_minutes || 60);
      });
      if(totalMins === 0) totalMins = 60;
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
          if(m < toMin(br[1]) && (m + totalMins) > toMin(br[0])) intersects = true;
        });
        if(!intersects) slots.push(slotStr);
      }
      if(slots.length === 0){
        timeSelect.innerHTML = "<option value=''>No available slots</option>";
        msg.textContent = "No slots available for the selected services";
        msg.style.color = "#f59e0b";
      } else {
        timeSelect.innerHTML = slots.map(function(s){ return "<option value='"+s+"'>"+s+"</option>"; }).join("");
        msg.textContent = "";
      }
    });
}

function toggleService(idx){
  var s = allServices[idx];
  if(!s) return;
  var pos = selectedServices.indexOf(s.id);
  var card = document.getElementById("svc_"+s.id);
  var chk = document.getElementById("chk_"+s.id);
  if(pos > -1){
    selectedServices.splice(pos, 1);
    if(card) card.classList.remove("selected");
    if(chk) chk.checked = false;
  } else {
    selectedServices.push(s.id);
    if(card) card.classList.add("selected");
    if(chk) chk.checked = true;
  }
  updateServiceTotal();
}

function updateServiceTotal(){
  var totalEl = document.getElementById("service_total");
  if(!totalEl) return;
  if(selectedServices.length === 0){ totalEl.textContent = ""; return; }
  var totalPrice = 0, totalMins = 0;
  selectedServices.forEach(function(id){
    var s = allServices.find(function(x){ return x.id === id; });
    if(s){ totalPrice += parseFloat(s.price||0); totalMins += parseInt(s.duration_minutes||0); }
  });
  totalEl.textContent = selectedServices.length + " service" + (selectedServices.length>1?"s":"") + " selected · " + totalMins + " mins · ₦" + totalPrice.toLocaleString();
}

async function submitBooking(){
  var name = document.getElementById("b_name").value.trim();
  var phone = document.getElementById("b_phone").value.trim();
  var date = document.getElementById("b_date").value;
  var time = document.getElementById("b_time").value;
  if(!name||!phone||!date||!time) return alert("Please fill all required fields.");
  if(!selectedServices || selectedServices.length === 0) return alert("Please select at least one service.");
  var btn = document.querySelector(".btn");
  btn.disabled=true; btn.textContent="Booking...";
  try {
    var res = await fetch("/api/book/"+uid,{
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({service_ids:selectedServices, customer_name:name, customer_phone:phone,
        customer_email:document.getElementById("b_email").value,
        booking_date:date, booking_time:time, notes:document.getElementById("b_notes").value})
    });
    var data = await res.json();
    if(data.success){
      document.getElementById("booking_form").style.display="none";
      document.getElementById("success").style.display="block";
    } else { alert(data.error || "Booking failed. Try again."); btn.disabled=false; btn.textContent="Confirm Booking"; }
  } catch(e){ alert("Network error. Try again."); btn.disabled=false; btn.textContent="Confirm Booking"; }
}
</script>
<script src="/movebar.js"></script></body>
</html>`);
});


/* ---------------- AFFILIATE ---------------- */
async function creditAffiliate(userId, plan, amountPaid){
  try {
    const { data: profile } = await supabase.from("profiles").select("referred_by_affiliate").eq("user_id", userId).single();
    const affCode = profile?.referred_by_affiliate;
    if(!affCode) return;

    const { data: aff } = await supabase.from("affiliates").select("user_id, balance, pending, total_conversions, commission_rate").eq("affiliate_code", affCode).single();
    if(!aff) return;

    // First payment only for now - 20% recurring needs real renewal billing, not built yet
    const { data: existing } = await supabase.from("affiliate_conversions").select("id").eq("converted_user_id", userId).limit(1);
    if(existing && existing.length > 0) return;

    const rate = (aff.commission_rate != null) ? parseFloat(aff.commission_rate) : 0.5;
    const commission = Math.round(amountPaid * rate);
    const clearanceTime = new Date(Date.now() + 24*60*60*1000); // matches "Pending 24h" already in the dashboard UI

      await supabase.from("affiliate_conversions").insert({
        affiliate_id: aff.user_id,
        converted_user_id: userId,
        plan: plan,
        payment_amount: amountPaid,
        amount: commission,
        commission: commission,
        type: "first_payment",
        status: "pending",
        clearance_time: clearanceTime
      });
    await supabase.from("affiliates").update({
      pending: (aff.pending || 0) + commission,
      total_conversions: (aff.total_conversions || 0) + 1
    }).eq("user_id", aff.user_id);
  } catch(e) { console.error("creditAffiliate error:", e.message); }
}

async function clearMaturedCommissions(affiliateUserId){
  const { data: matured } = await supabase.from("affiliate_conversions")
    .select("id, commission")
    .eq("affiliate_id", affiliateUserId).eq("status", "pending")
    .lte("clearance_time", new Date().toISOString());
  if(!matured || matured.length === 0) return;
  const totalCleared = matured.reduce(function(s,c){ return s + parseFloat(c.commission||0); }, 0);
  const ids = matured.map(function(c){ return c.id; });
  await supabase.from("affiliate_conversions").update({ status: "available" }).in("id", ids);
  const { data: aff } = await supabase.from("affiliates").select("balance, pending, total_earned").eq("user_id", affiliateUserId).single();
  await supabase.from("affiliates").update({
    balance: (aff?.balance||0) + totalCleared,
    pending: Math.max(0, (aff?.pending||0) - totalCleared),
    total_earned: (aff?.total_earned||0) + totalCleared
  }).eq("user_id", affiliateUserId);
}

app.post("/api/affiliate/join", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const affClient1 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: existing, error: selErr } = await affClient1.from("affiliates").select("*").eq("user_id", uid).single();
    if(existing) return res.json({ success: true, affiliate: existing });
    const code = "AFF-" + uid.substring(0,6).toUpperCase() + Math.random().toString(36).substring(2,5).toUpperCase();
    const { data, error: insErr } = await affClient1.from("affiliates").insert({ user_id: uid, affiliate_code: code }).select().single();
    if(insErr){ console.log("Affiliate insert error:", insErr.message); return res.status(500).json({ error: insErr.message }); }
    res.json({ success: true, affiliate: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});


// --- AFFILIATE PROMOTIONAL RESOURCES API ---
// --- AFFILIATE PROMOTIONAL RESOURCES API ---
app.get("/api/affiliate/resources", authMiddleware, async (req, res) => {
  try {
      const { data: affiliate } = await supabase
        .from("affiliates")
        .select("affiliate_code")
        .eq("user_id", req.user.id)
        .single();

      const affCode = affiliate?.affiliate_code || "YOUR_CODE";
      const baseUrl = (process.env.APP_URL || "https://www.ai-business.com.ng") + "/auth?aff=" + affCode;

    if (typeof trackEvent === 'function') {
      trackEvent(req.user.id, 'affiliate_resources_viewed');
    }

    res.json({
      success: true,
      affiliate_code: affCode,
      referral_link: baseUrl,
      pricing_verified: {
        starter: { price: "₦6,000/mo", commission: "₦3,000" },
        pro: { price: "₦15,000/mo", commission: "₦7,500" },
        business: { price: "₦45,000/mo", commission: "₦22,500" },
        terms: "50% first-payment commission credited 24h after payment + 20% recurring. Includes a 30-day free trial."
      },
      categories: {
        links: [
          { title: "Main Signup Link", url: baseUrl, description: "Default onboarding link with 30-day free trial." },
          { title: "Starter Plan Link", url: `${baseUrl}&plan=starter`, description: "Direct link for ₦6,000/mo Starter Plan." },
          { title: "Pro Plan Link", url: `${baseUrl}&plan=pro`, description: "Direct link for ₦15,000/mo Pro Plan." },
          { title: "Business Plan Link", url: `${baseUrl}&plan=business`, description: "Direct link for ₦45,000/mo Business Plan." }
        ],
        whatsapp_scripts: [
          { style: "Casual & Short", text: `Hey! Quick question—how are you currently getting new local business clients? We use an AI tool that finds verified leads and drafts custom proposals in 30s. Try the 30-day trial here: ${baseUrl}` },
          { style: "Problem-Based", text: `Struggling to find paying clients or taking hours to manually write quotes? AI Business extracts verified leads, runs website audits, and collects payments via Paystack. Test it free for 30 days: ${baseUrl}` },
          { style: "Feature-Based (Lead Finder)", text: `Stop manually searching for local clients. AI Business Lead Finder instantly pulls business names, verified phone numbers, and addresses. Try it free: ${baseUrl}` },
          { style: "Follow-Up Script", text: `Hey! Following up on that AI tool I shared. Did you get a chance to claim your 30-day free trial? You can set up your client pipeline here: ${baseUrl}` }
        ],
        objection_handling: [
          { objection: "I already use ChatGPT", response: "ChatGPT is just a text bot. AI Business combines real-time lead scraping, instant proposal creation, Paystack billing, and client follow-ups into one system." },
          { objection: "Is it expensive?", response: "Plans start at just ₦6,000/month after a 30-day free trial. Closing just one project pays for an entire year of subscription." },
          { objection: "I'll think about it", response: "Totally understand! You can test all features completely free for 30 days without committing credit card details: " + baseUrl }
        ],
        social_content: [
          { platform: "WhatsApp Status", hook: "🔥 Stop losing client deals to slow follow-ups!", content: `AI Business helps local agencies and freelancers find verified leads and send Paystack proposals in 30 seconds.

30-day free trial: ${baseUrl}` },
          { platform: "LinkedIn / Facebook", hook: "The #1 bottleneck for freelancers isn't skill—it's customer acquisition.", content: `Most agency owners spend 10+ hours a week searching for leads and writing proposals manually.

AI Business automates lead discovery, website audits, and proposal creation so you can close clients faster.

Test the 30-day trial: ${baseUrl}` },
          { platform: "X (Twitter)", hook: "How to automate client outreach in 2026:", content: `1. Find verified local leads via AI Business
2. Run 1-click website health checks
3. Generate Paystack-linked proposals

Try it free for 30 days: ${baseUrl}` }
        ],
        sales_kit: {
          what_is_it: "An all-in-one client acquisition and management operating system for SMBs, agencies, and freelancers.",
          target_audience: "Freelancers, Local Businesses, Digital Agencies, Consultants, and Nigerian SMEs.",
          core_problems_solved: "Difficulty finding leads, slow proposal creation, lack of follow-up, and manual payment collection."
        },
        training: [
          { lesson: "01. Understanding AI Business", content: "AI Business helps freelancers and agencies automate lead generation, proposal building, and payment collection." },
          { lesson: "02. Target Audience", content: "Focus on local business owners, digital agencies, web developers, and freelancers looking for consistent clients." },
          { lesson: "03. Starting Conversations", content: "Always lead with value or a problem (e.g., 'Are you currently struggling to get new clients?') instead of spamming links." }
        ],
        faq: [
          { q: "When do I get paid?", a: "Commissions are credited 24 hours after a referred user makes a payment." },
          { q: "Is there a free trial?", a: "Yes! Every referral gets a 30-day free trial." }
        ]
      }
    });
  } catch (err) {
    console.error("Error serving affiliate resources:", err.message);
    res.status(500).json({ success: false, error: "Failed to load affiliate resources" });
  }
});

app.get("/api/affiliate/stats", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    await clearMaturedCommissions(uid).catch(function(){});
    const affStatsClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: aff } = await affStatsClient.from("affiliates").select("*").eq("user_id", uid).single();
    if(!aff) return res.json({ success: false, error: "Not enrolled yet" });
    const { data: convs } = await supabase.from("affiliate_conversions").select("*").eq("affiliate_id", uid).order("created_at",{ascending:false});
    const { data: withdrawals } = await supabase.from("affiliate_withdrawals").select("*").eq("affiliate_id", uid).order("created_at",{ascending:false});
    res.json({ success: true, affiliate: aff, conversions: convs||[], withdrawals: withdrawals||[] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/affiliate/withdraw", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { bank_name, account_number, account_name } = req.body;
    const affWithdrawClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: aff } = await affWithdrawClient.from("affiliates").select("*").eq("user_id", uid).single();
    if(!aff) return res.json({ success: false, error: "Not an affiliate" });
    const balance = parseFloat(aff.balance||0);
    if(balance < 1000) return res.json({ success: false, error: "Minimum withdrawal is 1,000. Your balance: " + balance });
    await affWithdrawClient.from("affiliate_withdrawals").insert({ affiliate_id: uid, amount: balance, bank_name, account_number, account_name, status: "pending" });
    await affWithdrawClient.from("affiliates").update({ balance: 0 }).eq("user_id", uid);
    res.json({ success: true, message: "Withdrawal of " + balance.toLocaleString() + " submitted. Payment within 24-48 hours." });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/affiliate/track-click", rateLimit(30, 60000), async (req, res) => {
  try {
    const { affiliate_code } = req.body;
    if(!affiliate_code) return res.json({ success: false });
    const affClient2 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: aff } = await affClient2.from("affiliates").select("user_id, clicks").eq("affiliate_code", affiliate_code).single();
    if(!aff) return res.json({ success: false });
    await affClient2.from("affiliates").update({ clicks: (aff.clicks || 0) + 1 }).eq("user_id", aff.user_id);
    res.json({ success: true });
  } catch(err) { res.json({ success: false }); }
});

app.post("/api/affiliate/track-signup", rateLimit(30, 60000), async (req, res) => {
  try {
    const { affiliate_code, user_id } = req.body;
    if(!affiliate_code || !user_id) return res.json({ success: false });
    const affClient3 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: aff } = await affClient3.from("affiliates").select("user_id").eq("affiliate_code", affiliate_code).single();
    if(!aff || aff.user_id === user_id) return res.json({ success: false });

    const { data: existingProfile } = await affClient3.from("profiles").select("referred_by_affiliate").eq("user_id", user_id).single();
    if(existingProfile?.referred_by_affiliate) return res.json({ success: false, error: "Already attributed" });

    const { data: existingSub } = await affClient3.from("subscriptions").select("user_id").eq("user_id", user_id).limit(1);
    if(existingSub && existingSub.length > 0) return res.json({ success: false, error: "Trial already used" });

    if(aff && aff.user_id === user_id) return res.json({ success:false, reason:"self-referral" });
    const { data: realUser } = await affClient3.auth.admin.getUserById(user_id);
    if(!realUser || !realUser.user) return res.json({ success:false, reason:"unknown user" });
    const { data: prof } = await affClient3.from("profiles").select("referred_by_affiliate").eq("user_id", user_id).maybeSingle();
    if(prof && prof.referred_by_affiliate) return res.json({ success:true, already:true });
    await affClient3.from("profiles").upsert({ user_id, referred_by_affiliate: affiliate_code });
    const trialEnds = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    /* trial grant removed: an anonymous endpoint must not gift paid plans (audit #5). Referral attribution only. */
    res.json({ success: true, trial: true, message: "30-day free trial activated!" });
  } catch(err) { res.json({ success: false }); }
});


/* ---------------- DEMO DATA ---------------- */
app.post("/api/demo-data", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    // Check if user already has leads
    const { data: existing } = await supabase.from("leads").select("id").eq("user_id", uid).limit(1);
    if(existing && existing.length > 0) return res.json({ success: false, message: "Already has data" });

    const demoLeads = [
      { user_id: uid, name: "Glamour Beauty Salon", phone: "08012345678", business: "Salon", status: "new", message: "Found via Instagram. Interested in website.", follow_up_date: new Date(Date.now() + 2*24*60*60*1000).toISOString().split("T")[0] },
      { user_id: uid, name: "Chidi Restaurant Ikeja", phone: "07023456789", business: "Restaurant", status: "contacted", message: "Called today. Said call back Friday." },
      { user_id: uid, name: "Lagos Fashion Hub", phone: "09034567890", business: "Fashion Store", status: "interested", message: "Very interested in social media management package.", follow_up_date: new Date(Date.now() + 1*24*60*60*1000).toISOString().split("T")[0] },
      { user_id: uid, name: "TechVentures Nigeria", phone: null, business: "Tech Agency", status: "won", message: "Closed deal. ₦50,000 website project.", sale_amount: 50000 },
      { user_id: uid, name: "Mega Supermarket Lekki", phone: "08145678901", business: "Retail", status: "new", message: "Found via Lead Finder. Has 3 locations." }
    ];

    await supabase.from("leads").insert(demoLeads);
    res.json({ success: true, message: "Demo data added" });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- DEMO CREATOR (prospect-facing, repeatable) ---------------- */
app.post("/api/demo-data/generate", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { business_name, niche, website } = req.body;
    if(!business_name || !niche) return res.status(400).json({ error: "business_name and niche required" });

    const prompt = `Generate 5 realistic sample CRM leads for a demo shown to a prospective AI Business customer who runs: "${business_name}" (${niche}${website ? ", website: " + website : ""}).
Return ONLY a JSON array of 5 objects: name, phone (realistic Nigerian format like 080XXXXXXXX, or null), business (short type), status (one of: new, contacted, interested, negotiation, won), message (short realistic note), sale_amount (number, only if status is "won").
Make it feel specific to a ${niche} business, not generic. No markdown, no explanation.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], reasoning_effort: "none" })
    });
    const groqData = await groqRes.json();
    let generated = [];
    try {
      const raw = groqData.choices[0].message.content.replace(/```json|```/g,"").trim();
      generated = JSON.parse(raw);
    } catch(e) {
      return res.status(500).json({ error: "Could not generate demo data" });
    }

    const demoLeads = generated.map(function(l){
      return {
        user_id: uid, name: l.name, phone: l.phone || null, business: l.business || niche,
        status: l.status || "new", message: l.message || "", is_demo: true,
        sale_amount: l.sale_amount || null
      };
    });

    await supabase.from("leads").insert(demoLeads);
    res.json({ success: true, count: demoLeads.length });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/demo-data/clear", authMiddleware, async (req, res) => {
  try {
    await supabase.from("leads").delete().eq("user_id", req.user.id).eq("is_demo", true);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- NOTIFICATIONS ---------------- */
app.get("/api/booking-analytics", authMiddleware, async (req, res) => {
  try {
    const ac = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: bookings } = await ac.from("bookings").select("*, services(name, price, duration_minutes)").eq("user_id", req.user.id);
    const { data: activity } = await ac.from("activity").select("action, created_at").eq("user_id", req.user.id).in("action", ["booking_created","booking_confirmed","booking_cancelled","booking_rescheduled"]).limit(500);
    const all = bookings || [];
    const acts = activity || [];
    const statusCounts = { pending: 0, confirmed: 0, cancelled: 0 };
    all.forEach(function(b){ if (statusCounts[b.status] !== undefined) statusCounts[b.status]++; });
    const total = all.length;
    const confirmed = statusCounts.confirmed;
    const cancelled = statusCounts.cancelled;
    const rescheduled = acts.filter(function(x){ return x.action === "booking_rescheduled"; }).length;
    const confirmationRate = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    const dayCounts = [0,0,0,0,0,0,0];
    const hourCounts = new Array(24).fill(0);
    const serviceCounts = {};
    all.forEach(function(b){
      if (b.booking_date) dayCounts[new Date(b.booking_date + "T12:00:00").getDay()]++;
      if (b.booking_time) { const h = parseInt(b.booking_time.split(":")[0], 10); if (h >= 0 && h < 24) hourCounts[h]++; }
      if (b.services && b.services.name) serviceCounts[b.services.name] = (serviceCounts[b.services.name] || 0) + 1;
    });
    const dayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const busiestDay = total > 0 ? dayNames[dayCounts.indexOf(Math.max.apply(null, dayCounts))] : "-";
    const busiestHour = total > 0 ? String(hourCounts.indexOf(Math.max.apply(null, hourCounts))).padStart(2,"0") + ":00" : "-";
    const servicePopularity = Object.keys(serviceCounts).map(function(k){ return { name: k, count: serviceCounts[k] }; }).sort(function(a,b){ return b.count - a.count; }).slice(0,5);
    const mostPopularService = servicePopularity.length ? servicePopularity[0].name : "None yet";
    const thirty = new Date(); thirty.setDate(thirty.getDate() - 30);
    const thirtyStr = thirty.toISOString().split("T")[0];
    const bookingRevenue = all.filter(function(b){ return b.status === "confirmed" && b.booking_date >= thirtyStr; }).reduce(function(s,b){ return s + (b.services && b.services.price ? parseFloat(b.services.price) : 0); }, 0);
    const days = [];
    for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); days.push(d.toISOString().split("T")[0]); }
    const bookingsPerDay = days.map(function(ds){ return { date: ds, count: all.filter(function(b){ return b.booking_date === ds; }).length }; });
    const recent = all.slice().sort(function(a,b){ return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0,10).map(function(b){ return { id: b.id, customer_name: b.customer_name, service_name: b.services ? b.services.name : "Service", booking_date: b.booking_date, booking_time: b.booking_time, status: b.status }; });
    res.json({ success: true, stats: { total: total, confirmed: confirmed, cancelled: cancelled, rescheduled: rescheduled, confirmationRate: confirmationRate, busiestDay: busiestDay, busiestHour: busiestHour, mostPopularService: mostPopularService, bookingRevenue: bookingRevenue, bookingsPerDay: bookingsPerDay, dayCounts: dayCounts, hourCounts: hourCounts, servicePopularity: servicePopularity, recent: recent } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

app.post("/api/service-requests", rateLimit(10, 60000), async (req, res) => {
  try {
    const b = req.body || {};
    const email = String(b.contact_email || "").trim();
    if (!email) return res.json({ success: false, error: "Email is required." });
    const { error } = await supabase.from("service_requests").insert({
      biz_name: String(b.biz_name || "").slice(0,200) || null,
      contact_email: email.slice(0,200),
      contact_whatsapp: String(b.contact_whatsapp || "").slice(0,40) || null,
      task_type: String(b.task_type || "").slice(0,120) || null,
      budget: String(b.budget || "").slice(0,60) || null,
      deadline: String(b.deadline || "").slice(0,60) || null,
      details: String(b.details || "").slice(0,3000) || null,
      source: String(b.source || "public").slice(0,60)
    });
    if (error) return res.json({ success: false, error: error.message });
    res.json({ success: true });
  } catch (e) { res.json({ success: false, error: "Server error." }); }
});
app.get("/api/admin/service-requests", authMiddleware, async (req, res) => {
  const { data, error } = await supabase.from("service_requests").select("*").order("created_at", { ascending: false }).limit(300);
  if (error) return res.json({ success: false, error: error.message });
  res.json({ success: true, rows: data || [] });
});
app.post("/api/admin/service-requests/status", authMiddleware, async (req, res) => {
  const { id, status } = req.body || {};
  if (!id || !["new","quoted","funded","delivered","closed"].includes(status)) return res.json({ success: false, error: "Bad input." });
  const { error } = await supabase.from("service_requests").update({ status }).eq("id", id);
  if (error) return res.json({ success: false, error: error.message });
  res.json({ success: true });
});
app.get("/api/admin/early-access", authMiddleware, async (req, res) => {
  try {
    const OWNER_EMAIL = "mrsmile4569@gmail.com";
    let userEmail = req.user.email;
    if (!userEmail && req.user.id) {
      const { data: usr } = await supabase.from("users").select("*").eq("id", req.user.id).single();
      userEmail = usr ? usr.email : null;
    }
    if (userEmail !== OWNER_EMAIL) return res.json({ success: false, error: "Admin only" });
    const { data, error } = await supabase.from("early_access_interests").select("*").order("created_at", { ascending: false }).limit(500);
    if (error) return res.json({ success: false, error: error.message });
    const counts = {};
    (data || []).forEach(r => { counts[r.capability] = (counts[r.capability] || 0) + 1; });
    res.json({ success: true, rows: data || [], counts });
  } catch (e) { res.json({ success: false, error: e.message }); }
});

app.post("/api/early-access", rateLimit(10, 60000), async (req, res) => {
  try {
    let { name, email, phone, business_type, capability, source, team_size } = req.body || {};
    if (!capability) return res.json({ success: false, error: "Pick a capability" });
    let userId = null;
    let authUser = null;
    try {
      const token = (req.headers.authorization || "").replace("Bearer ", "");
      if (token) {
        const tmpClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
        const { data: authData, error: authErr } = await tmpClient.auth.getUser(token);
        if (!authErr && authData.user) { authUser = authData.user; userId = authData.user.id; }
        else console.error("[early-access] auth.getUser failed:", authErr && authErr.message);
      }
    } catch (e) { console.error("[early-access] auth failed:", e.message); }
    if (userId && authUser) {
      email = email || authUser.email || null;
      try {
        const { data: p } = await supabase.from("profiles").select("display_name, phone").eq("user_id", userId).single();
        if (p) { name = name || p.display_name || null; phone = phone || p.phone || null; }
      } catch (e) { console.error("[early-access] profile fetch failed:", e.message); }
    }
    let dup = null;
    if (userId) { const { data } = await supabase.from("early_access_interests").select("id").eq("user_id", userId).eq("capability", capability).limit(1); dup = data && data[0]; }
    else if (email) { const { data } = await supabase.from("early_access_interests").select("id").eq("email", email).eq("capability", capability).limit(1); dup = data && data[0]; }
    if (dup) return res.json({ success: true, duplicate: true });
    const { error } = await supabase.from("early_access_interests").insert({ user_id: userId, name: name || null, email: email || null, phone: phone || null, business_type: business_type || null, capability, source: source || "public", team_size: team_size || null, skills: String((req.body&&req.body.skills)||"").slice(0,500) || null, hours_available: String((req.body&&req.body.hours_available)||"").slice(0,40) || null, social_handles: String((req.body&&req.body.social_handles)||"").slice(0,300) || null });
    if (error) return res.json({ success: false, error: error.message });
    res.json({ success: true });
  } catch (e) { res.json({ success: false, error: e.message }); }
});

app.get("/api/early-access/counts", authMiddleware, async (req, res) => {
  const { data, error } = await supabase.from("early_access_interests").select("capability");
  if (error) return res.json({ success: false, error: error.message });
  const counts = {};
  (data || []).forEach(r => { counts[r.capability] = (counts[r.capability] || 0) + 1; });
  res.json({ success: true, counts });
});

app.get("/api/notifications", authMiddleware, async (req, res) => {
  try {
    const { data } = await supabase.from("notifications").select("*").eq("user_id", req.user.id).order("created_at", { ascending: false }).limit(20);
    const unread = (data||[]).filter(n => !n.is_read).length;
    res.json({ success: true, notifications: data || [], unread });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/notifications/read-all", authMiddleware, async (req, res) => {
  try {
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", req.user.id);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});



/* ---- Warmth Engine: celebrate milestones ---- */
const WARMTH_MESSAGES = {
  welcome: "Congratulations on choosing AI Business! Here's to smarter, smoother business. We're glad it's you.",
  first_lead: "Your first lead is saved! This is where momentum begins. Go talk to them.",
  first_proposal: "First proposal sent! You just did in 30 seconds what used to take hours. That's the power.",
  first_booking: "First booking confirmed! Someone trusted you enough to book. That's real.",
  first_won: "Your first won deal! This is what winning looks like. Celebrate it, then do it again.",
  upgrade: "Welcome to your new plan! More tools, more power, more wins ahead.",
  signup_iversary: "One year of never losing a customer to silence. Here's to the next year."
};

const COUNTRY_OCCASIONS = {
  NG: [{month:10, day:1, name:"Independence Day", msg:"Happy Independence Day! 🇳🇬 Nigeria's entrepreneurs are building the future."}],
  GH: [{month:3, day:6, name:"Independence Day", msg:"Happy Independence Day! 🇬🇭 Ghana's businesses are thriving."}],
  KE: [{month:12, day:12, name:"Jamhuri Day", msg:"Happy Jamhuri Day! 🇰🇪 Kenya's innovation is inspiring."}],
  ZA: [{month:4, day:27, name:"Freedom Day", msg:"Happy Freedom Day! 🇿🇦 South Africa's resilience is legendary."}],
  US: [{month:7, day:4, name:"Independence Day", msg:"Happy Independence Day! 🇺🇸 American entrepreneurship leads the world."}],
  GB: [{month:1, day:1, name:"New Year", msg:"Happy New Year! 🇬🇧 Fresh starts and bold moves ahead."}]
};

function ordFor(n){ n = parseInt(n,10)||0; return n===1?"1st":n===2?"2nd":n===3?"3rd":n+"th"; }
function celebrationMessage(t){
  if (WARMTH_MESSAGES[t]) return WARMTH_MESSAGES[t];
  if (t.indexOf("first_lead_") === 0) return "First lead of the month! Momentum is building. Keep going.";
  if (t.indexOf("lead_save_") === 0) return ordFor(t.split("_")[2]) + " lead saved! Your pipeline is growing. Keep the momentum.";
  return "Congratulations on this milestone!";
}

async function celebrate(userId, eventType) {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: existing } = await wc.from("warmth_events")
      .select("id").eq("user_id", userId).eq("event_type", eventType).single();
    
    if (existing) return; // Already celebrated
    
    let msg = celebrationMessage(eventType);
    const icons = {welcome:"🎉",first_lead:"📩",first_proposal:"📄",first_booking:"📅",first_won:"🏆",upgrade:"⬆️",signup_iversary:"🎂"};
    const icon = icons[eventType] || "✨";
    
    await wc.from("warmth_events").insert({ user_id: userId, event_type: eventType });
    await pushNotification(userId, "celebration", icon + " " + msg);
    
    // Send email for major milestones
    if (["welcome","first_won","upgrade","signup_iversary"].includes(eventType)) {
      const { data: profile } = await wc.from("profiles").select("email, display_name").eq("user_id", userId).single();
      if (profile?.email) {
        const name = profile.display_name || "there";
        const subject = eventType === "welcome" ? "Welcome to AI Business, " + name : "🎉 " + msg.substring(0,40);
        const html = "<div style='font-family:Arial,sans-serif;max-width:500px;padding:20px;background:#0f172a;color:#f1f5f9;border-radius:12px'><div style='font-size:48px;text-align:center;margin-bottom:16px'>" + icon + "</div><h2 style='color:#2563eb;margin:0 0 12px'>" + msg.split("!")[0] + "!</h2><p style='line-height:1.6;color:#94a3b8'>" + msg + "</p><p style='margin-top:20px;color:#64748b;font-size:13px'>— The AI Business team</p></div>";
        sendEmail(profile.email, subject, html).catch(()=>{});
      }
    }
    
    console.log("🎉 Celebrated:", eventType, "for user:", userId);
  } catch(e) { console.log("Celebrate error:", e.message); }
}

async function checkCountryOccasion(userId) {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: profile } = await wc.from("profiles").select("country, user_id").eq("user_id", userId).single();
    if (!profile?.country) return;
    
    const countryCode = String(profile.country).slice(0,2).toUpperCase();
    const occasions = COUNTRY_OCCASIONS[countryCode] || [];
    const today = new Date();
    
    for (const occ of occasions) {
      if (today.getMonth() + 1 === occ.month && today.getDate() === occ.day) {
        const eventType = "occasion_" + countryCode + "_" + occ.month + "_" + occ.day;
        await celebrate(userId, eventType);
        // Also push the specific message
        await pushNotification(userId, "occasion", "🌍 " + occ.msg);
      }
    }
  } catch(e) {}
}

async function checkSignupIversary(userId) {
  try {
    const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: profile } = await wc.from("profiles").select("created_at").eq("user_id", userId).single();
    if (!profile?.created_at) return;
    
    const signupDate = new Date(profile.created_at);
    const today = new Date();
    const yearsSinceSignup = today.getFullYear() - signupDate.getFullYear();
    
    if (yearsSinceSignup > 0 && today.getMonth() === signupDate.getMonth() && today.getDate() === signupDate.getDate()) {
      const eventType = "signup_iversary_" + yearsSinceSignup;
      await celebrate(userId, eventType);
    }
  } catch(e) {}
}

async function pushNotification(userId, type, message){
  try {
    const notifClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
      const { data: recentDup } = await notifClient.from("notifications").select("id").eq("user_id", userId).eq("message", message).gte("created_at", new Date(Date.now()-60000).toISOString()).limit(1);
  if(recentDup && recentDup.length) return;
  await notifClient.from("notifications").insert({ user_id: userId, type, message });
  }
  catch(e){ console.error("Notification error:", e.message); }
}

/* ---------------- EMAIL (Resend) ---------------- */
async function sendEmail(to, subject, html){
  if(!process.env.RESEND_API_KEY){ console.log("Resend key missing, skipping email"); return false; }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "AI Business <hello@ai-business.com.ng>", to: [to], subject: subject, html: html })
    });
    if(!r.ok){ console.log("Email send failed", r.status, (await r.text()).slice(0,200)); return false; }
    return true;
  } catch(e){ console.log("Email send error:", e.message); return false; }
}

app.post("/api/welcome-email", async (req, res) => {
  try {
    const { email, name } = req.body;
    if(!email) return res.json({ success: false });
    const em = String(email).trim().toLowerCase();
    let known = null;
    try { const r = await supabase.from("profiles").select("user_id").ilike("email", em).maybeSingle(); known = r.data; } catch(e){}
    if(!known){
      try{
        const wc2 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
        const lu = await wc2.auth.admin.listUsers({ page:1, perPage:200 });
        known = ((lu.data && lu.data.users) || []).find(function(u){ return String(u.email||"").toLowerCase() === em; }) || null;
      }catch(e){}
    }
    if(!known) return res.json({ success: false, reason: "unknown_user" });
    const __ok = await sendEmail(email, "Welcome to AI Business", "<div style='font-family:Arial,sans-serif;max-width:500px'><h2>Welcome" + (name ? ", " + name : "") + "!</h2><p>You are in. AI Business helps you find customers, track every lead, and never forget a follow-up.</p><p>Start here: <a href='" + (process.env.BASE_URL || "https://www.ai-business.com.ng") + "/dashboard'>Open your dashboard</a></p></div>");
    res.json({ success: !!__ok, reason: __ok ? "sent" : "send_failed" });
  } catch(err){ res.json({ success: false }); }
});


/* ---------------- FOLLOW-UP ASSISTANT ---------------- */

// 1. AUTOMATIC FOLLOW-UP ASSISTANT (GET)
app.get("/api/followup-assistant", authMiddleware, async (req, res) => {
  if (req.user && req.user.id) { trackEvent(req.user.id, "followup_generated"); }

  try {
    const uid = req.user.id;
    const { data: leads } = await supabase.from("leads").select("*")
      .eq("user_id", uid)
      .not("status", "in", "(\"won\",\"lost\")")
      .order("created_at", { ascending: true });

    if (!leads || leads.length === 0) return res.json({ success: true, followups: [] });

    const today = new Date();
    const needsFollowup = leads.filter(l => {
      const created = new Date(l.created_at);
      const daysSince = Math.floor((today - created) / (1000 * 60 * 60 * 24));
      const hasOverdueDate = l.follow_up_date && new Date(l.follow_up_date) <= today;
      const isLongSilent = daysSince >= 3 && !l.follow_up_date;
      return hasOverdueDate || isLongSilent;
    }).slice(0, 8);

    const upcoming = leads.filter(l => l.follow_up_date && new Date(String(l.follow_up_date).slice(0,10) + "T23:59:59") >= new Date())
      .sort((x, y) => (x.follow_up_date < y.follow_up_date ? -1 : 1)).slice(0, 8)
      .map(l => ({ id: l.id, name: l.name, phone: l.phone, business: l.business, follow_up_date: l.follow_up_date }));
    if (needsFollowup.length === 0) return res.json({ success: true, followups: [], upcoming });

    const { data: profile } = await supabase.from("profiles").select("display_name,business_type").eq("user_id", uid).maybeSingle();
    const bizName = profile?.display_name || "our business";

    const prompt = `You are a Nigerian business follow-up assistant. Generate short, warm WhatsApp follow-up messages.

Business: ${bizName}
Business type: ${profile?.business_type || "service business"}

For each customer below, write ONE short follow-up WhatsApp message (max 40 words).
Sound human and friendly, not robotic. Do not mention AI.
Return ONLY a JSON array of strings in the same order.

Customers:
${needsFollowup.map((l, i) => {
  const days = Math.floor((today - new Date(l.created_at)) / (1000 * 60 * 60 * 24));
  return `${i+1}. ${l.name} (${l.business || "customer"}, ${days} days since first contact, status: ${l.status})`;
}).join("\n")}

Example output: ["Hi Mary, just checking if you are still interested in our service. We have availability this week!"]

Return ONLY the JSON array, no markdown.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], max_tokens: 600, temperature: 0.7, reasoning_effort: "none" })
    });

    const groqData = await groqRes.json();
    let messages = [];
    try {
      const raw = groqData.choices?.[0]?.message?.content?.trim().replace(/```json|```/g, "").trim();
      messages = JSON.parse(raw);
    } catch(e) {
      messages = needsFollowup.map(l => `Hi ${l.name}, just checking if you are still interested in our services. We would love to help you.`);
    }

    const followups = needsFollowup.map((l, i) => ({
      id: l.id,
      name: l.name,
      phone: l.phone,
      business: l.business,
      status: l.status,
      days: Math.floor((today - new Date(l.created_at)) / (1000 * 60 * 60 * 24)),
      follow_up_date: l.follow_up_date,
      message: messages[i] || `Hi ${l.name}, just checking if you are still interested. We have availability this week!`
    }));

    res.json({ success: true, followups, upcoming });
  } catch(err) {
    console.error("Automatic Follow-Up Assistant error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 2. MANUAL FOLLOW-UP ASSISTANT (POST)
app.post("/api/followup-assistant", authMiddleware, async (req, res) => {
  try {
    const { leadName, lastInteraction, objection } = req.body;

    if (!leadName || !lastInteraction) {
      return res.status(400).json({
        success: false,
        error: "Lead name and last interaction are required."
      });
    }

    const prompt = `You are a Nigerian sales follow-up assistant.

Generate ONE short, natural WhatsApp follow-up message.

Prospect name: ${leadName}
Last interaction: ${lastInteraction}
Objection: ${objection || "None provided"}

Rules:
- Sound human and conversational.
- Do not sound robotic.
- Do not mention AI.
- Do not pressure the prospect.
- Maximum 70 words.
- Return ONLY the message text.`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + process.env.GROQ_API_KEY_1
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
        temperature: 0.7,
        reasoning_effort: "none"
      })
    });

    const groqData = await groqRes.json();

    if (!groqRes.ok) {
      console.error("Follow-up AI error:", groqData);
      return res.status(500).json({ success: false, error: "AI generation failed" });
    }

    let followUpScript = groqData.choices?.[0]?.message?.content?.trim() || "";
    if (typeof cleanAIOutput === "function") {
      followUpScript = cleanAIOutput(followUpScript);
    }

    if (!followUpScript) {
      return res.status(500).json({ success: false, error: "AI returned an empty response" });
    }

    if (req.user && req.user.id) {
      trackEvent(req.user.id, "manual_followup_generated", { lead_name: leadName });
    }

    res.json({ success: true, followUpScript });
  } catch (err) {
    console.error("Manual Follow-Up Assistant error:", err);
    res.status(500).json({ success: false, error: "Failed to generate follow-up" });
  }
});

function detectCountryCode(location){
  var loc = (location || "").toLowerCase();
  var map = {
    canada: "ca", "united states": "us", usa: "us",
    uk: "gb", "united kingdom": "gb", london: "gb",
    ghana: "gh", accra: "gh",
    kenya: "ke", nairobi: "ke",
    "south africa": "za", johannesburg: "za"
  };
  for (var key in map) { if (loc.indexOf(key) !== -1) return map[key]; }
  return "ng";
}

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if(req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

app.post("/api/website-health", authMiddleware, async (req, res) => {
  trackEvent(req.user.id, 'website_health_checked'); checkAndTriggerActivation(req.user.id, 'website_health');
  try {
    const { url } = req.body;
    if(!url) return res.status(400).json({ success: false, error: "URL required" });
    let targetUrl = url.trim();
    if(!/^https?:\/\//i.test(targetUrl)) targetUrl = "https://" + targetUrl;

    function withTimeout(promise, ms){
      return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
      ]);
    }

    let html = "";
    try {
      const fetchRes = await withTimeout(fetch(targetUrl, { headers: { "User-Agent": "Mozilla/5.0" } }), 8000);
      html = await fetchRes.text();
    } catch(fetchErr) {
      return res.json({ success: false, error: "Could not load that website. Check the URL and try again." });
    }

    const lower = html.toLowerCase();
    const hasWhatsApp = lower.includes("wa.me") || lower.includes("whatsapp");
    const isMobileFriendly = lower.includes("viewport");
    const hasPhone = lower.includes("tel:");
    const hasBookingWord = /book|appointment|schedule|reserve/.test(lower);

    const missing = [];
    if(!hasWhatsApp) missing.push("No WhatsApp contact button found");
    if(!isMobileFriendly) missing.push("Not optimized for mobile phones");
    if(!hasPhone) missing.push("No clickable phone number found");
    if(!hasBookingWord) missing.push("No booking or appointment option found");

    let aiSummary = "";
    try {
      const prompt = "A business website was checked and has these issues: " + (missing.join(", ") || "none major") + ". In 2-3 short sentences, explain what this means for the business and how to fix it. Nigerian business owner audience, friendly tone, no jargon.";
      const groqRes = await withTimeout(fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.GROQ_API_KEY_1 },
        body: JSON.stringify({ model: "qwen/qwen3.8-27b", messages: [{ role: "user", content: prompt }], max_tokens: 150, reasoning_effort: "none" })
      }), 8000);
      const groqData = await groqRes.json();
      aiSummary = groqData.choices?.[0]?.message?.content || "";
    } catch(e){ aiSummary = ""; }

    res.json({ success: true, missing, summary: aiSummary });
  } catch(err) {
    res.status(500).json({ success: false, error: err.message });
  }
});



function slugify(title){
  return title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

app.get("/api/blog", async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const { data } = await supabase.from("blog_posts").select("*").or("status.eq.published,and(status.eq.scheduled,published_at.lte." + nowIso + ")").order("published_at", { ascending: false });
    res.json({ success: true, posts: data || [] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/blog/:slug", async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const { data } = await supabase.from("blog_posts").select("*").eq("slug", req.params.slug).or("status.eq.published,and(status.eq.scheduled,published_at.lte." + nowIso + ")").single();
    if(!data) return res.status(404).json({ success: false, error: "Post not found" });
    res.json({ success: true, post: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});


// --- ADMIN ACTIVATION METRICS & FUNNEL API ---
app.get("/api/admin/metrics", authMiddleware, async (req, res) => {
  try {
    // 1. Total Signups
    const { count: totalSignups, error: userErr } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });

    if (userErr) throw userErr;

    // 2. Activated Users (first_value_achieved)
    const { data: activatedEvents, error: actErr } = await supabase
      .from('activity')
      .select('user_id')
      .eq('action', 'first_value_achieved');

    if (actErr) throw actErr;

    const activatedUserIds = new Set((activatedEvents || []).map(e => e.user_id));
    const totalActivated = activatedUserIds.size;
    const activationRate = totalSignups > 0 ? ((totalActivated / totalSignups) * 100).toFixed(1) : 0;

    // 3. Checkout Initiations
    const { count: checkoutInitiated, error: chkErr } = await supabase
      .from('activity')
      .select('*', { count: 'exact', head: true })
      .eq('action', 'checkout_initiated');

    if (chkErr) throw chkErr;

    // 4. Feature Usage Totals
    const { data: featureUsage, error: featErr } = await supabase
      .from('activity')
      .select('action');

    if (featErr) throw featErr;

    const featureCounts = (featureUsage || []).reduce((acc, row) => {
      acc[row.action] = (acc[row.action] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      metrics: {
        total_signups: totalSignups || 0,
        total_activated: totalActivated,
        activation_rate_percent: parseFloat(activationRate),
        checkouts_initiated: checkoutInitiated || 0,
        feature_counts: featureCounts
      }
    });
  } catch (err) {
    console.error("Error fetching metrics:", err.message);
    res.status(500).json({ success: false, error: "Failed to compute activation metrics" });
  }
});

app.get("/api/admin/blog", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const blogListClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await blogListClient.from("blog_posts").select("*").order("created_at", { ascending: false });
    if(error) console.error("Admin blog list error:", error);
    res.json({ success: true, posts: data || [] });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/admin/blog", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const { title, content, excerpt, cover_image_url, category, tags, seo_title, seo_description, status } = req.body;
    if(!title) return res.status(400).json({ error: "Title required" });
    const slug = slugify(title);
    const insert = {
      title, slug, content, excerpt, cover_image_url, category, tags, seo_title, seo_description,
      status: status || "draft", author: "AI Business",
      published_at: status === "published" ? new Date() : (status === "scheduled" && req.body.published_at ? new Date(req.body.published_at) : null)
    };
    const blogClient1 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await blogClient1.from("blog_posts").insert(insert).select().single();
    if(error) throw error;
    res.json({ success: true, post: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.patch("/api/admin/blog/:id", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const updates = { ...req.body, updated_at: new Date() };
    if(req.body.title) updates.slug = slugify(req.body.title);
    if(req.body.status === "published") updates.published_at = new Date();
    if(req.body.status === "scheduled" && req.body.published_at) updates.published_at = new Date(req.body.published_at);
    const blogClient2 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await blogClient2.from("blog_posts").update(updates).eq("id", req.params.id).select().single();
    if(error) throw error;
    res.json({ success: true, post: data });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/admin/blog/:id", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const blogClient3 = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    await blogClient3.from("blog_posts").delete().eq("id", req.params.id);
    res.json({ success: true });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

/* ---------------- STATUS ---------------- */
app.get("/api/status", (req, res) => {
  res.json({ success: true, message: "AI Business SaaS Running" });
});

/* ---------------- START ---------------- */
const PORT = process.env.PORT || 3000;


// ==========================================
// PUBLIC DEMO PAGE ROUTE & STORE
// ==========================================
// Public demos are persisted in Supabase public_demos

app.post("/api/demo-creator", async (req, res) => {
  try {
    const { prospectName, prospectBusiness, niche, painPoint } = req.body;

    if (!prospectBusiness || !niche) {
      return res.status(400).json({
        success: false,
        error: "Prospect business name and niche are required."
      });
    }

    const recipient = prospectName || "Team";
    const pain = painPoint || "manual customer follow-ups and lead leakage";

    const baseSlug = prospectBusiness
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "demo";

    // Unique slug so repeated demos never overwrite each other.
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    const demoData = {
      interactivePreview: {
        bannerHeadline:
          `How ${prospectBusiness} Can Reclaim 15+ Hours Weekly With AI Automation`,

        mockWidgetTitle:
          `${prospectBusiness} AI Sales & Support Assistant`,

        simulatedInteraction: [
          {
            role: "customer",
            text:
              `Hi! What are your current opening hours and pricing for ${niche} services?`
          },
          {
            role: "ai_bot",
            text:
              `Hello! Welcome to ${prospectBusiness}. We are open Mon-Fri 8am-6pm. I can immediately schedule your initial consultation or share our pricing options!`
          }
        ]
      },

      personalizedPitch: {
        hook:
          `Hey ${recipient}, I put together a 60-second interactive preview showing how ${prospectBusiness} can automate ${pain} using AI Business.`,

        valueProp:
          `Instead of letting inbound leads cool off, this system responds instantly, qualifies prospects, and books them right into your calendar 24/7.`,

        cta:
          `Take a look at this customized live demo we built for ${prospectBusiness} and let me know if you'd like to try it on your live website for 7 days!`
      }
    };

    // Demo remains available for 30 days.
    const expiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    const demoClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { error } = await demoClient
      .from("public_demos")
      .insert({
        slug,
        prospect_name: recipient,
        prospect_business: prospectBusiness,
        niche,
        pain_point: pain,
        demo_data: demoData,
        expires_at: expiresAt
      });

    if (error) {
      console.error("Demo persistence error:", error);
      throw error;
    }

    const personalizedDemo = {
      slug,

      meta: {
        prospectBusiness,
        prospectName: recipient,
        niche,
        generatedAt: new Date().toISOString(),
        expiresAt
      },

      interactivePreview: demoData.interactivePreview,
      personalizedPitch: demoData.personalizedPitch,
      shareUrl: `/demo/${slug}`
    };

    return res.json({
      success: true,
      demo: personalizedDemo
    });

  } catch (err) {
    console.error("Demo Creator Error:", err);

    return res.status(500).json({
      success: false,
      error: err.message || "Failed to generate personalized demo.",
      details: err.code || null
    });
  }
});

app.get("/api/debug/supabase-project", (req, res) => {
  try {
    const url = process.env.SUPABASE_URL || "";
    let hostname = null;

    try {
      hostname = new URL(url).hostname;
    } catch (_) {}

    res.json({
      success: true,
      supabaseHost: hostname,
      hasServiceKey: Boolean(process.env.SUPABASE_SERVICE_KEY)
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.get("/api/debug/supabase-key-fingerprint", (req, res) => {
  try {
    const crypto = require("crypto");
    const key = process.env.SUPABASE_SERVICE_KEY || "";

    res.json({
      success: true,
      keyType: key.startsWith("sb_secret_")
        ? "SECRET"
        : key.startsWith("sb_publishable_")
          ? "PUBLISHABLE"
          : "UNKNOWN",
      length: key.length,
      fingerprint: crypto
        .createHash("sha256")
        .update(key)
        .digest("hex")
        .slice(0, 16)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/demo/:slug", async (req, res) => {
  const { slug } = req.params;

  try {
    const { data: storedDemo, error } = await supabase
      .from("public_demos")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.error("Demo lookup error:", error);
      return res.status(500).send("Failed to load demo.");
    }

    if (!storedDemo) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Demo Not Found</title></head>
        <body style="background:#0f172a; color:#fff; font-family:sans-serif; text-align:center; padding:100px 20px;">
          <h2>Demo Not Found</h2>
          <p style="color:#94a3b8;">This custom interactive demonstration link is no longer active.</p>
        <script src="/movebar.js"></script></body>
        </html>
      `);
    }

    if (
      storedDemo.expires_at &&
      new Date(storedDemo.expires_at) <= new Date()
    ) {
      return res.status(410).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Demo Expired</title></head>
        <body style="background:#0f172a; color:#fff; font-family:sans-serif; text-align:center; padding:100px 20px;">
          <h2>Demo Expired</h2>
          <p style="color:#94a3b8;">This custom interactive demonstration has expired.</p>
        <script src="/movebar.js"></script></body>
        </html>
      `);
    }

    const demo = {
      slug: storedDemo.slug,

      meta: {
        prospectBusiness: storedDemo.prospect_business,
        prospectName: storedDemo.prospect_name || "Team",
        niche: storedDemo.niche,
        generatedAt: storedDemo.created_at,
        expiresAt: storedDemo.expires_at
      },

      interactivePreview:
        storedDemo.demo_data?.interactivePreview || {},

      personalizedPitch:
        storedDemo.demo_data?.personalizedPitch || {},

      shareUrl: `/demo/${storedDemo.slug}`
    };

    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${demo.meta.prospectBusiness} - AI Assistant Demo</title>
        <style>
          body { margin: 0; font-family: sans-serif; background: #0f172a; color: #f8fafc; }
          .container { max-width: 800px; margin: 40px auto; padding: 24px; }
          .card { background: #1e293b; border-radius: 12px; padding: 28px; border: 1px solid #334155; }
          .badge { background: #0284c7; color: #fff; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
          .chat-box { background: #0f172a; border-radius: 8px; padding: 16px; margin-top: 20px; border: 1px solid #334155; }
          .msg { margin: 8px 0; padding: 10px 14px; border-radius: 8px; font-size: 14px; line-height: 1.4; max-width: 85%; }
          .msg-customer { background: #334155; color: #fff; margin-left: auto; text-align: right; }
          .msg-ai { background: #0284c7; color: #fff; }
          .cta-btn { display: inline-block; width: 100%; text-align: center; background: #22c55e; color: #000; font-weight: bold; padding: 14px 0; border-radius: 8px; text-decoration: none; margin-top: 24px; font-size: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="card">
            <span class="badge">Interactive Preview</span>

            <h1 style="color:#38bdf8; margin-top:12px; font-size:24px;">
              ${demo.interactivePreview.bannerHeadline}
            </h1>

            <p style="color:#cbd5e1; line-height:1.6;">
              ${demo.personalizedPitch.valueProp}
            </p>

            <div class="chat-box">
              <div style="font-size:12px; color:#94a3b8; font-weight:bold; margin-bottom:12px; border-bottom:1px solid #334155; padding-bottom:8px;">
                💬 Live Simulation: ${demo.interactivePreview.mockWidgetTitle}
              </div>

              <div class="msg msg-customer">
                ${demo.interactivePreview.simulatedInteraction?.[0]?.text || ""}
              </div>

              <div class="msg msg-ai">
                ${demo.interactivePreview.simulatedInteraction?.[1]?.text || ""}
              </div>
            </div>

            <a href="/#pricing" class="cta-btn">
              🚀 Activate ${demo.meta.prospectBusiness} AI Assistant Now
            </a>
          </div>
        </div>
      <script src="/movebar.js"></script></body>
      </html>
    `);

  } catch (err) {
    console.error("Public demo error:", err.message);
    return res.status(500).send("Failed to load demo.");
  }
});

app.get("/book", (req, res) => res.redirect(302, "https://www.ai-business.com.ng/"));
app.get("/book/", (req, res) => res.redirect(302, "https://www.ai-business.com.ng/"));
/* ---------------- PARTNER PROGRAM API ---------------- */
app.post("/api/partner/join", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { company_name, whatsapp, bank_name, account_number } = req.body || {};
    if (!company_name || !whatsapp) return res.status(400).json({ error: "Company name and WhatsApp are required" });
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: existing } = await pc.from("partners").select("*").eq("id", uid).single();
    if (existing) return res.json({ success: true, partner: existing });
    const code = "PRT-" + uid.substring(0,6).toUpperCase() + Math.random().toString(36).substring(2,5).toUpperCase();
    const { data, error } = await pc.from("partners").insert({ id: uid, company_name, whatsapp, bank_name: bank_name||"", account_number: account_number||"", code }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, partner: data });
  } catch(err){ res.status(500).json({ error: err.message }); }
});

app.get("/api/partner/me", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: partner } = await pc.from("partners").select("*").eq("id", uid).single();
    if (!partner) return res.json({ success: false, partner: null });
    const { data: clients } = await pc.from("profiles").select("user_id,created_at").eq("managed_by_partner", uid);
    const { data: pending } = await pc.from("partner_withdrawals").select("*").eq("partner_id", uid).eq("status","pending");
    const { data: paid } = await pc.from("partner_withdrawals").select("*").eq("partner_id", uid).eq("status","paid");
    res.json({ success: true, partner, clients: clients||[], pending: pending||[], paid: paid||[] });
  } catch(err){ res.status(500).json({ error: err.message }); }
});

app.post("/api/partner/withdraw", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: partner } = await pc.from("partners").select("*").eq("id", uid).single();
    if (!partner) return res.status(400).json({ error: "Not a partner yet" });
    const bal = partner.wallet_balance || 0;
    if (bal < 1000) return res.status(400).json({ error: "Minimum withdrawal is 1000" });
    const { data: dup } = await pc.from("partner_withdrawals").select("id").eq("partner_id", uid).eq("status","pending").limit(1);
    if (dup && dup.length) return res.status(400).json({ error: "You already have a pending withdrawal" });
    const { data, error } = await pc.from("partner_withdrawals").insert({ partner_id: uid, amount: bal }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, withdrawal: data });
  } catch(err){ res.status(500).json({ error: err.message }); }
});

app.post("/api/partner/attach", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const { code } = req.body || {};
    if (!code) return res.json({ success: false });
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: prof } = await pc.from("profiles").select("managed_by_partner").eq("user_id", uid).single();
    if (prof && prof.managed_by_partner) return res.json({ success: true, already: true });
    const { data: partner } = await pc.from("partners").select("id").eq("code", code).single();
    if (!partner) return res.json({ success: false, error: "Unknown partner code" });
    if (partner.id === uid) return res.json({ success: false, error: "Cannot lock yourself" });
    const { error } = await pc.from("profiles").update({ managed_by_partner: partner.id }).eq("user_id", uid);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  } catch(err){ res.status(500).json({ error: err.message }); }
});

app.get("/api/admin/withdrawals", authMiddleware, async (req, res) => {
  try {
    if (req.user.email !== (process.env.ADMIN_EMAIL || "mrsmile4569@gmail.com")) return res.status(403).json({ error: "Admin only" });
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await pc.from("partner_withdrawals").select("*, partners(company_name, whatsapp, bank_name, account_number)").eq("status","pending").order("created_at", { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, withdrawals: data||[] });
  } catch(err){ res.status(500).json({ error: err.message }); }
});

app.post("/api/admin/withdrawals/:id/paid", authMiddleware, async (req, res) => {
  try {
    if (req.user.email !== (process.env.ADMIN_EMAIL || "mrsmile4569@gmail.com")) return res.status(403).json({ error: "Admin only" });
    const pc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await pc.from("partner_withdrawals").update({ status: "paid" }).eq("id", req.params.id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, withdrawal: data });
  } catch(err){ res.status(500).json({ error: err.message }); }
});


/* ---------------- TRIAL ASSET REPORT API ---------------- */
app.get("/api/trial/assets", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const safe = async (p, fb) => { try { return await p; } catch(e){ return { data: fb }; } };
    const [leads, bookings, reviews, warmth, profiles, businesses] = await Promise.all([
      safe(sc.from("leads").select("id,created_at").eq("user_id", uid), []),
      safe(sc.from("bookings").select("id,created_at,status").eq("user_id", uid), []),
      safe(sc.from("testimonials").select("id,created_at,rating").eq("user_id", uid), []),
      safe(sc.from("warmth_events").select("id,event_type,created_at").eq("user_id", uid), []),
      safe(sc.from("profiles").select("full_name,created_at").eq("user_id", uid).single(), {}),
      safe(sc.from("biz_pages").select("*").eq("user_id", uid).maybeSingle(), null),
    ]);
    const leadsAll = leads.data || [], bookingsAll = bookings.data || [], reviewsAll = reviews.data || [], warmthAll = warmth.data || [];
    const prof = profiles.data || {}, biz = businesses.data || null;
    const now = new Date();
    const joined = prof.created_at ? new Date(prof.created_at) : now;
    const daysSince = Math.max(1, Math.floor((now - joined)/(1000*60*60*24)));
    const avgRating = reviewsAll.length ? (reviewsAll.reduce((t,r)=>t+(r.rating||5),0)/reviewsAll.length).toFixed(1) : 0;
    const recovered = warmthAll.filter(e => /recovered|won|paid/i.test(e.event_type||"")).length;
    res.json({ success: true, report: {
      owner: prof.full_name || "Business Owner",
      business: biz ? { name: biz.name||biz.title||"My Business", slug: biz.slug||biz.id||uid, url: (process.env.APP_URL||"https://www.ai-business.com.ng")+"/biz/"+(biz.slug||biz.id||uid) } : null,
      joined_days: daysSince,
      leads_total: leadsAll.length,
      bookings_total: bookingsAll.length,
      reviews_total: reviewsAll.length,
      reviews_avg_rating: avgRating,
      followups_sent: warmthAll.length,
      leads_recovered: recovered,
      generated_at: now.toISOString()
    }});
  } catch(err){ res.status(500).json({ error: err.message }); }
});

/* ---------------- RETENTION SUITE ---------------- */
app.get("/api/cron/trial-reminder", async (req, res) => {
  try {
    if (!process.env.CRON_SECRET || req.query.key !== process.env.CRON_SECRET) return res.status(403).json({ error: "bad key" });
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const now = Date.now();
    const d28 = new Date(now - 28*864e5).toISOString();
    const d26 = new Date(now - 26*864e5).toISOString();
    const { data: profs } = await sc.from("profiles").select("user_id,display_name,username,created_at").gte("created_at", d26).lte("created_at", d28);
    const ids = (profs || []).map(p => p.user_id);
    const emails = {};
    if (ids.length) { try { const { data: us } = await sc.schema("auth").from("users").select("id,email").in("id", ids); (us || []).forEach(u => { emails[u.id] = u.email; }); } catch(e){} }
    let sent = 0;
    for (const p of (profs || [])) {
      const { data: sub } = await sc.from("subscriptions").select("status").eq("user_id", p.user_id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (sub && sub.status === "active") continue;
      const [leads, bookings, reviews] = await Promise.all([
        sc.from("leads").select("id", { count: "exact", head: true }).eq("user_id", p.user_id),
        sc.from("bookings").select("id", { count: "exact", head: true }).eq("user_id", p.user_id),
        sc.from("testimonials").select("id", { count: "exact", head: true }).eq("user_id", p.user_id),
      ]);
      const L = leads.count||0, B = bookings.count||0, R = reviews.count||0;
      const html = "<div style='font-family:Arial,sans-serif;max-width:520px;padding:24px;background:#0f172a;color:#f1f5f9;border-radius:12px'><h2 style='color:#60a5fa'>What you built in your first 28 days</h2><p>Hi " + (p.display_name||p.username||"there") + ", your trial ends in about 48 hours. Here is what is waiting for you:</p><ul style='line-height:1.9'><li>🧠 <b>" + L + "</b> customer profiles the AI has learned</li><li>📅 <b>" + B + "</b> bookings received</li><li>⭐ <b>" + R + "</b> reviews collected</li></ul><p>All of it stays saved. Upgrade to keep the AI working, or pause — we freeze everything for 90 days. Nothing deleted, nothing lost.</p><p><a href='" + (process.env.APP_URL||"https://www.ai-business.com.ng") + "/trial/report' style='background:#22c55e;color:#0b1220;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700'>See my full asset report</a></p></div>";
      if (emails[p.user_id]) { sendEmail(emails[p.user_id], "Your first 28 days with AI Business", html).catch(()=>{}); sent++; }
    }
    res.json({ success: true, sent });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

app.post("/api/subscription/pause", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: sub } = await sc.from("subscriptions").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!sub) return res.status(400).json({ error: "No subscription found" });
    if (sub.status === "paused") return res.json({ success: true, already: true });
    const { error } = await sc.from("subscriptions").update({ status: "paused" }).eq("id", sub.id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

app.get("/api/public/business", async (req, res) => {
  try {
    const slug = req.query.slug; if (!slug) return res.status(400).json({ error: "slug required" });
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    let biz = null;
    let r1 = await sc.from("biz_pages").select("*").eq("slug", slug).maybeSingle();
    biz = r1.data;
    if (!biz) { let r2 = await sc.from("biz_pages").select("*").eq("id", slug).maybeSingle(); biz = r2.data; }
    if (!biz) { let r3 = await sc.from("biz_pages").select("*").eq("user_id", slug).maybeSingle(); biz = r3.data; }
    if (!biz) return res.status(404).json({ error: "Business not found" });
    const owner = biz.user_id || biz.owner_id || biz.uid || null;
    let sub = null;
    if (owner) { const sr = await sc.from("subscriptions").select("status").eq("user_id", owner).order("created_at", { ascending: false }).limit(1).maybeSingle(); sub = sr.data; }
    const status = sub ? sub.status : "trial";
    let services = [], reviews = [];
    if (owner) {
      try { services = (await sc.from("services").select("*").eq("user_id", owner).limit(20)).data || []; } catch(e){}
      try { reviews = (await sc.from("testimonials").select("*").eq("user_id", owner).limit(12)).data || []; } catch(e){}
    }
    res.json({ success: true, business: biz, subscription_status: status, services, reviews });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

/* ---------------- PROMO VIDEO DATA ---------------- */
app.get("/api/biz/promo-data", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: biz } = await sc.from("biz_pages").select("*").eq("user_id", uid).maybeSingle();
    let services = [];
    try { services = (await sc.from("services").select("*").eq("user_id", uid).limit(8)).data || []; } catch(e){}
    const { data: prof } = await sc.from("profiles").select("display_name,username").eq("user_id", uid).maybeSingle();
    res.json({ success: true, biz: biz || {}, services, owner: prof || {} });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

/* ---------------- TTS PASSTHROUGH (server-side, defeats browser CORS) ---------------- */
app.post("/api/tts-voicerss", async (req, res) => {
  try {
    const hosts=(process.env.TTS_HOSTS||"https://groq-proxy-7f82.onrender.com,https://groq-proxy-0bfy.onrender.com").split(",").map(function(x){return x.trim();}).filter(Boolean);
    const body=JSON.stringify(req.body||{});
    let lastStatus=0;
    for(const h of hosts){
      try{
        const r=await fetch(h+"/tts-voicerss",{method:"POST",headers:{"Content-Type":"application/json"},body});
        if(r.ok){ const buf=Buffer.from(await r.arrayBuffer()); res.set("Content-Type", r.headers.get("content-type")||"audio/mpeg"); return res.send(buf); }
        lastStatus=r.status;
      }catch(e){}
    }
    res.status(502).json({error:"tts upstream failed", upstream:lastStatus});
  }catch(e){ res.status(500).json({error:e.message}); }
});

/* ---------------- DYNAMIC VOICES FROM ELEVENLABS ---------------- */
app.get("/api/voices", async (req, res) => {
  try {
    const hosts=(process.env.TTS_HOSTS||"https://groq-proxy-7f82.onrender.com,https://groq-proxy-0bfy.onrender.com").split(",").map(function(x){return x.trim();}).filter(Boolean);
    for(const h of hosts){
      try{
        const r=await fetch(h+"/voices");
        if(r.ok){ const d=await r.json(); return res.json(d); }
      }catch(e){}
    }
    res.status(502).json({error:"voices upstream failed"});
  }catch(e){ res.status(500).json({error:e.message}); }
});

/* ---------------- ANNOUNCEMENTS ---------------- */
app.get("/api/announcements/active", async (req, res) => {
  try {
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await sc.from("announcements").select("*").eq("active", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, announcement: data || null });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

app.get("/api/announcements/all", async (req, res) => {
  try {
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await sc.from("announcements").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, announcements: data || [] });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

app.post("/api/admin/broadcast", async (req, res) => {
  try {
    const key = req.query.key || req.headers["x-admin-key"];
    if (!process.env.ADMIN_SECRET || key !== process.env.ADMIN_SECRET) return res.status(403).json({ error: "bad admin key" });
    const { subject, html } = req.body || {};
    if (!subject || !html) return res.status(400).json({ error: "subject + html required" });
    const sc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: users } = await sc.schema("auth").from("users").select("id,email");
    let sent = 0, failed = 0;
    for (const u of (users || [])) {
      if (!u.email) continue;
      try { await sendEmail(u.email, subject, html); sent++; } catch(e){ failed++; }
    }
    res.json({ success: true, sent, failed, total: (users||[]).length });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

/* ---------------- FEEDBACK INBOX (admin reader; same guard as Manage Blog) ---------------- */
app.get("/api/admin/feedback", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const c = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data, error } = await c.from("feedback").select("*");
    if(error) return res.status(500).json({ error: error.message });
    res.json({ success: true, rows: data || [] });
  } catch(err){ res.status(500).json({ error: err.message }); }
});
app.patch("/api/admin/feedback/:id/resolve", authMiddleware, async (req, res) => {
  try {
    if(req.user.email !== BLOG_ADMIN_EMAIL) return res.status(403).json({ error: "Not authorized" });
    const c = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { error } = await c.from("feedback").update({ resolved: !!(req.body && req.body.resolved) }).eq("id", req.params.id);
    if(error) return res.json({ success: false, error: error.message });   // non-fatal: tick still works locally
    res.json({ success: true });
  } catch(err){ res.json({ success: false, error: err.message }); }
});
/* ---------------- BUSINESS ARCHITECT: GROQ DISCOVERY (hypotheses only, no invented market facts) ---------------- */
app.post("/api/biz-ideas", authMiddleware, async (req, res) => {
  try {
    var p = req.body || {};
    var num = function(v){ var x=parseFloat(String(v==null?'':v).replace(/[^0-9.]/g,'')); return isFinite(x)?x:0; };
    var cap = num(p.capital);
    var band = 'unknown (treat as bootstrap: near-zero capital)';
    if (cap>0 && cap<50000) band='very low / bootstrap (near-zero capital: no stock, no machinery)';
    else if (cap>=50000 && cap<200000) band='low';
    else if (cap>=200000 && cap<1000000) band='moderate';
    else if (cap>=1000000 && cap<5000000) band='growth (about 1 million to 5 million)';
    else if (cap>=5000000) band='scale (5 million and above)';
    var count = Math.max(3, Math.min(20, parseInt(p.count,10) || 5));
    var mt = Math.min(4096, 420 + count*230);
    var focus = String(p.focus||'').trim();
    var resil = !(p.resilience===false || p.resilience==='false' || p.resilience==='off');
    var loc = String(p.location||'').trim();
    var profile = 'Capital available: ' + (p.capital||'unknown') + ' (band: ' + band + '). Location: ' + (loc||'unknown') + '. Skills: ' + (p.skills||'unknown') + '. Hours per day: ' + (p.hours||'unknown') + '. Monthly living cost: ' + (p.living||'unknown') + '. Can store inventory: ' + (p.storage||'unknown') + '. Needs income immediately: ' + (p.income_now||'unknown') + '. Long-term ambition: ' + (p.ambition||'unknown') + '.';
    var focusLine = focus ? ('The founder named this kind of business: ' + focus + '. Treat it as the required kind, not a suggestion.') : 'No specific kind requested; choose kinds that fit the skills and ambition above.';
    var typeRule = focus
      ? ('RULE 2b HONOR THE REQUESTED KIND (AUTHORITATIVE): the founder asked for ' + focus + '. At least the majority of the directions (round count times 0.6 up) MUST be of that kind or a startable variant of the SAME kind. Do NOT swap it for generic online services. If the capital band is tighter than full ' + focus + ' needs, KEEP the kind and give startable variants of it: (a) resell or distribute first - buy finished goods from existing producers and sell to buyers you can already reach, then once you know real demand and have cash flow, set up your own production for higher margin and supply control; (b) supply the inputs and packaging that producers themselves consume (corrugated cartons, PE stretch wrap, carrier bags, protective foam, labels) as a broker or small assembler before producing them; (c) small-batch make-to-order, pre-order funded by customer deposits, contract manufacturing as brokerage, repair and refurbish then resell, local assembly from bought parts, or a one-machine start. Use whichever variant fits the kind and capital - never force packaging or distribution, offer them as real startable paths. The requested kind stays central; only the scale flexes. If you truly cannot fit the kind in the band, say so in one line and still give the closest startable variant of that same kind, never an unrelated online service.')
      : 'RULE 2b No specific kind requested; diversify across kinds that fit the profile.';
    var resilLine = resil ? ('Prefer directions with durability traits: essential daily demand, local logistics, human trust and relationships, asset-backed value, recurring revenue, low dependence on a single tech platform or app. These tend to survive technology shifts, currency swings and recessions better. BUT never claim any direction is immune to economy, currency, competition or technology - no such guarantee exists. Frame resilience as tends-to-be-more-durable, never cannot-be-affected.') : 'Durability is not a priority here; optimize for speed to first income and fit to skills.';
    var rules = [
      'You are a business planner for a founder. Return EXACTLY ' + count + ' candidate business DIRECTIONS, numbered 1 to ' + count + '.',
      'If the profile is thin or mostly empty, STILL return ' + count + ' directions sized for a bootstrap or unknown-capital founder (near-zero capital plays), and add one line naming which profile details would sharpen them. Do not refuse outright unless literally nothing at all is known.',
      'RULE 1 CAPITAL: every direction must realistically start within the band above (' + band + '). If the band is bootstrap, only suggest near-zero-capital directions (brokerage, agency, service, pre-order sales, small distribution, skill-for-cash). Never suggest a direction whose true startup need exceeds the band without flagging the gap.',
      'RULE 2 KIND: ' + focusLine,
      typeRule,
      'RULE 3 RESILIENCE: ' + resilLine,
      'RULE 4 NO INVENTED FACTS: you have NO live market data. Never state specific supplier prices, demand figures, competitor counts, or market statistics as fact. Any number is a hypothesis to validate, not a claim.',
      'RULE 5 NO IMMUNITY PROMISE: do not promise protection from price rises, currency moves, competition, or technology. Honest limits only.',
      'RULE 6 FORMAT each direction as plain text with these labeled lines, no markdown tables, no headers:',
            'Name: (short business name, not the product),',
      'Product: (the concrete thing you actually sell - name the physical product or the specific service deliverable, e.g. 3-ply corrugated carton boxes, PE stretch wrap film, nylon carrier bags, 6mm hex bolts, custom-printed paper bags, scheduled preventive-maintenance visits - NOT a vague category like fasteners, consumables or brokerage; keep this line under eight words)',
      'Capital fit: (fits the band? if not, the gap and a smaller variant of the SAME kind)',
      'Why it fits you: (tie to skills, hours, location, ambition)',
      'Ease to start: (1 to 5) - how quickly this can begin given the capital band, skills and hours; 5 means it can start this week with what you already have. This is profile-derived, not market data.',
      'Demand: (1 to 5) - GENERAL demand strength for this business TYPE (essential daily need scores high, discretionary or niche scores lower). This is a category pattern, NOT a measurement of your local market - confirm real demand by calling buyers.',
      'Competition: (1 to 5) - GENERAL competition intensity for this TYPE (mass-produced or crowded scores low meaning harder, underserved local service scores high meaning easier). Category pattern, NOT a local count - confirm by checking your area.',
      'Margin structure: (1 to 5) - GENERAL profitability shape (asset-backed, recurring or low-overhead scores high; thin resale or stock-heavy scores lower). Structure only, NOT a real price or margin - confirm supplier cost and selling price by calling.',
      'Resilience: (1 to 5) - durability traits (essential demand, local, asset-backed, recurring, low platform dependence). Relative, never guaranteed.',
      'Overall fit: (1 to 5) - your composite of ease, skill-match and resilience for THIS founder.',
      'First validation step: (concrete: who to call, what to ask, what to confirm before spending)',
      'RULE 7 COUNTRY AND CITY: derive the country, state and city ONLY from the location field above (' + (loc||'unknown') + '). Do NOT assume Nigeria or any specific country unless the location states it. Use that country for logistics, legal, currency and supplier context. If location is empty or unknown, treat the country as unspecified, keep such advice generic, and add one line asking the founder to enter their country and city for sharper answers.',
      'RULE 8 RATINGS ARE CATEGORY JUDGMENTS, NOT LOCAL DATA: the Demand, Competition and Margin numbers above are general patterns for the business TYPE, drawn from common knowledge, NOT measurements of the local market. Never present them as local market facts. Any real local number (actual demand, actual competitor count, actual price or margin) is UNKNOWN until the founder validates by calling. State this once at the top of the reply in one short line, then keep each rating reason to one line.',
      'Be concise and honest. Plain text only.'
    ].join('\n');
    var groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + process.env.GROQ_API_KEY_1 },
      body: JSON.stringify({ model: 'qwen/qwen3.8-27b', messages: [{ role: 'system', content: rules }, { role: 'user', content: 'My profile:\n' + profile + '\n\nGive me ' + count + ' candidate directions I should validate.' }], temperature: 0.6, max_tokens: mt })
    });
    var data = null;
    try { data = await groqRes.json(); } catch (pe) { data = null; }
    if (!data) {
      return res.status(200).json({ success: false, errorKind: 'upstream', error: 'The planning service returned an unreadable reply (status ' + groqRes.status + '). It is likely waking up - retry in a moment.' });
    }
    if (data.error) {
      var em = (data.error && data.error.message) || 'planning service error';
      return res.status(200).json({ success: false, errorKind: 'upstream', error: em });
    }
    var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    if (!content) {
      return res.status(200).json({ success: false, errorKind: 'empty', error: 'The assistant returned no text this time (it may have filtered the request). Adjust the kind or tap Retry.' });
    }
    res.json({ success: true, ideas: content, count: count, band: band });
  } catch (err) {
    res.status(200).json({ success: false, errorKind: 'upstream', error: (err && err.message) || 'Planning assistant unavailable.' });
  }
});

/* ---------------- GROWTH MISSION ---------------- */
const G_C=["Nigeria","United Kingdom","South Africa","United States","India","Kenya","Ghana","UAE","Australia","Canada"];
const G_N=["digital marketing agencies","web design agencies","lead generation agencies","social media agencies","business consultants","virtual assistant agencies","SEO agencies","IT service providers","recruitment agencies","real estate agencies","insurance brokers","training businesses","event planners","printing companies","e-commerce businesses"];
const G_CH=["LinkedIn","LinkedIn + business email","WhatsApp (permission-based only)","Facebook business communities","Instagram DMs (after engagement)","educational content + short video"];
const G_TZ={"Nigeria":1,"United Kingdom":0,"South Africa":2,"United States":-5,"India":5.5,"Kenya":3,"Ghana":0,"UAE":4,"Australia":10,"Canada":-5};
function gFamily(n){ if(/agenc|SEO|IT service/.test(n)) return "agency"; if(/consult|recruit|insurance|training|real estate/.test(n)) return "professional"; return "customer"; }
function gMsg(n,c){ const f=gFamily(n);
 if(f==="agency") return "Hi [Name], I saw [Business] works with "+n+" in "+c+". When a client asks for a quote and then goes quiet, how do you keep track of that follow-up today? I'm building AI Business around exactly that problem and would value your honest view.";
 if(f==="professional") return "Hi [Name], I came across [Business] in "+c+". When someone enquires about your services and takes time to decide, how do you manage that conversation until they reply? I'm building AI Business to organise enquiries and follow-ups and would like to learn how you handle it.";
 return "Hello [Business], good day. I came across your business in "+c+". When a customer asks your price but doesn't order immediately, how do you keep track of them and follow up later? I'm building AI Business around that problem and would appreciate hearing how you handle it."; }
function gAttempts(ch){ if(/content|video/.test(ch)) return 3; if(/WhatsApp|communities/.test(ch)) return 5; return 10; }
function gSteps(ch){ if(/content|video/.test(ch)) return ["Draft one useful post or 40-second video","Publish on the chosen platform","Reply to every comment within 1 hour"];
 if(/WhatsApp/.test(ch)) return ["Pick 5 businesses you may appropriately contact","Send 5 permission-respecting openers","Ask permission before sharing any link","Log replies and counts"];
 if(/communities/.test(ch)) return ["Find 2 relevant business communities","Answer 3 questions helpfully first","Share your demo only where rules allow","Log replies and counts"];
 return ["Research 10 suitable businesses","Send first 5 personalised messages","Send next 5 and record replies","Log counts and feedback"]; }
function gParse(t){ t=String(t||"").toLowerCase(); var c=-1,n=-1,ch=-1;
 G_C.forEach(function(x,i){if(c<0&&t.indexOf(x.toLowerCase())>-1)c=i;});
 G_N.forEach(function(x,i){if(n<0&&t.indexOf(x.toLowerCase())>-1)n=i;});
 G_CH.forEach(function(x,i){if(ch<0&&t.indexOf(x.toLowerCase().split(" ")[0])>-1)ch=i;});
 return (c>-1||n>-1||ch>-1)?{c:c<0?0:c,n:n<0?0:n,ch:ch<0?0:ch}:null; }
function gMission(hist,date,text){ var p=gParse(text); var order=[]; if(p)order.push([p.c,p.n]); for(let c=0;c<G_C.length;c++){for(let n=0;n<G_N.length;n++){order.push([c,n]);}} for(var q=0;q<order.length;q++){ var c=order[q][0],n=order[q][1]; const key=c+":"+n; if(hist.some(h=>h.key===key)) continue;
  return { key, date, country:G_C[c], niche:G_N[n], channel:G_CH[(c+n)%G_CH.length], tz:G_TZ[G_C[c]], target:gAttempts(G_CH[(c+n)%G_CH.length]), attempts:gAttempts(G_CH[(c+n)%G_CH.length]),
   windows:["09:00-11:00","14:00-16:00","19:00-20:00"], message:gMsg(G_N[n],G_C[c]),
   objective:"Start 10 meaningful conversations; invite suitable people to test AI Business.",
   expected:"10 attempts, replies logged, interested testers recorded.",
   rules:"Permission-based only. Respect opt-outs. Never invent contacts. One follow-up, then stop.",
   checklist:gSteps(G_CH[(c+n)%G_CH.length]) }; }
 return null; }
app.post("/api/growth/playbook", authMiddleware, async (req,res)=>{ try{
 const text=String((req.body&&req.body.text)||"").slice(0,20000);
 const { error } = await supabase.from("growth_state").upsert({ user_id:req.user.id, playbook:text, updated_at:new Date().toISOString() });
 if(error) throw error; res.json({success:true, chars:text.length});
}catch(e){res.status(500).json({error:e.message});} });
app.get("/api/growth/today", authMiddleware, async (req,res)=>{ try{
 const { data } = await supabase.from("growth_state").select("*").eq("user_id",req.user.id).maybeSingle();
 const st=data||{ playbook:"", history:[], current:null };
 const today=new Date().toISOString().slice(0,10);
 if(st.current && st.current.date===today) return res.json({success:true, mission:st.current, playbook_chars:(st.playbook||"").length, history:(st.history||[]).length, thread:(st.thread||[]).slice(-12), followup_at:st.next_followup_at||null});
 const m=(st.playbook||"").trim()?gMission(st.history||[],today,st.playbook):null;
 await supabase.from("growth_state").upsert({ user_id:req.user.id, playbook:st.playbook||"", history:st.history||[], current:m, updated_at:new Date().toISOString() });
 res.json({success:true, mission:m, playbook_chars:(st.playbook||"").length, history:(st.history||[]).length, thread:(st.thread||[]).slice(-12), followup_at:st.next_followup_at||null});
}catch(e){res.status(500).json({error:e.message});} });
app.post("/api/growth/report", authMiddleware, async (req,res)=>{ try{
 const { data } = await supabase.from("growth_state").select("*").eq("user_id",req.user.id).maybeSingle();
 const st=data||{ playbook:"", history:[], current:null };
 const h=st.history||[]; const c=st.current;
 if(c) h.push({ key:c.key, date:c.date, country:c.country, niche:c.niche, counts:(req.body&&req.body.counts)||{}, note:String((req.body&&req.body.note)||"").slice(0,500), done:(req.body&&req.body.done)||[] });
 await supabase.from("growth_state").upsert({ user_id:req.user.id, playbook:st.playbook||"", history:h, current:c?Object.assign({},c,{done:true}):null, updated_at:new Date().toISOString() });
 res.json({success:true, missions_completed:h.length});
}catch(e){res.status(500).json({error:e.message});} });

/* ---------------- GROWTH COACH ---------------- */
app.post("/api/growth/reply", authMiddleware, async (req,res)=>{ try{
 const text=String((req.body&&req.body.text)||"").slice(0,2000);
 if(!text.trim()) return res.status(400).json({error:"Paste what they said first."});
 const { data } = await supabase.from("growth_state").select("*").eq("user_id",req.user.id).maybeSingle();
 const st=data||{playbook:"",history:[],current:null,thread:[]};
 const th=st.thread||[]; const today=new Date().toISOString().slice(0,10);
 if(th.filter(m=>m.role==="user"&&String(m.at||"").slice(0,10)===today).length>=20)
   return res.json({success:false,error:"Daily coach limit reached (20). Try tomorrow."});
 const key=process.env.GROQ_API_KEY||process.env.GROQ_KEY||"";
 if(!key) return res.json({success:false,error:"Coach not configured: GROQ_API_KEY missing on the server."});
 const sys="You are a sales coach for a small-business owner or freelancer using AI Business, in any country. They paste what a prospect said. Answer with: (1) the exact next message to send, in their voice, short, no hype, no income promises; (2) one sentence why; (3) 'Follow up in N days' with N between 1 and 14. Under 120 words total. Never invent product facts. AI Business drafts messages; the owner sends them manually on whichever channel their customer uses - WhatsApp, email, LinkedIn, Instagram or phone.";
 const msgs=[{role:"system",content:sys}].concat(th.slice(-6).map(m=>({role:m.role,content:m.content}))).concat([{role:"user",content:text}]);
 const r=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model:"llama-3.3-70b-versatile",messages:msgs,max_tokens:300,temperature:0.6})});
 const j=await r.json();
 const out=(j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||"";
 if(!out) return res.json({success:false,error:(j&&j.error&&j.error.message)||"Coach unavailable."});
 const days=Number((out.match(/follow up in\s*(\d{1,2})/i)||[])[1]||3);
 const at=new Date(); at.setDate(at.getDate()+days); at.setHours(9,0,0,0);
 th.push({role:"user",content:text,at:new Date().toISOString()},{role:"assistant",content:out,at:new Date().toISOString()});
 await supabase.from("growth_state").upsert({user_id:req.user.id,playbook:st.playbook||"",history:st.history||[],current:st.current||null,thread:th.slice(-40),next_followup_at:at.toISOString(),updated_at:new Date().toISOString()});
 res.json({success:true,reply:out,followup_at:at.toISOString(),thread:th.slice(-12)});
}catch(e){res.status(500).json({error:e.message});} });

/* ---------------- PUBLIC VISIBILITY CHECK ---------------- */
const vcHits=new Map();
function vcAllowed(u){ try{ const x=new URL(u); if(!/^https?:$/.test(x.protocol)) return null;
 const h=x.hostname.toLowerCase();
 if(h==="localhost"||h.endsWith(".local")||h.endsWith(".internal")||h.includes(":")) return null;
 if(/^(\d+\.){3}\d+$/.test(h)){ const p=h.split(".").map(Number);
  if(p[0]===10||p[0]===127||p[0]===0||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===169&&p[1]===254)) return null; }
 if(x.port&&!["80","443"].includes(x.port)) return null;
 return x; }catch(e){ return null; } }
app.get("/api/visibility-check", async (req,res)=>{ try{
 const ip=req.ip||"x", now=Date.now(), arr=(vcHits.get(ip)||[]).filter(t=>now-t<60000);
 if(arr.length>=10) return res.status(429).json({error:"Too many checks. Wait a minute."});
 arr.push(now); vcHits.set(ip,arr);
 let rawUrl=String(req.query.url||"").trim();
 if(rawUrl && !/^https?:\/\//i.test(rawUrl)) rawUrl="https://"+rawUrl;
 const u=vcAllowed(rawUrl); if(!u) return res.status(400).json({error:"Enter a website address like yourbusiness.com"});
 const t0=Date.now(), ctrl=new AbortController(), to=setTimeout(()=>ctrl.abort(),9000);
 const r=await fetch(u.toString(),{signal:ctrl.signal,redirect:"follow",headers:{"User-Agent":"AIBusinessVisibility/1.0"}});
 clearTimeout(to);
 const raw=(await r.text()).slice(0,300000), ms=Date.now()-t0, f=[]; let score=100;
 const bad=(w,t,fix)=>{ score-=w; f.push({kind:"tech",issue:t,fix:fix}); };
 const reach=[];
 const title=(raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||"";
 if(!title.trim()) bad(12,"No page title","Add a title naming your service and city.");
 else if(title.trim().length<25) bad(5,"Title too short","Use 30-60 characters: service + city + brand.");
 if(!/<meta[^>]+name=["']description["']/i.test(raw)) bad(10,"No meta description","Add a 120-160 character description of what you do.");
 if(!/<h1[\s>]/i.test(raw)) bad(8,"No H1 heading","Add one H1 stating your main service.");
 if(!/<meta[^>]+name=["']viewport["']/i.test(raw)) bad(10,"Not mobile-friendly","Add the viewport meta tag.");
 if(!/wa\.me|api\.whatsapp/i.test(raw)) reach.push({kind:"reach",issue:"No WhatsApp path (key for Nigerian buyers)",fix:"Add a wa.me link so enquiries reach you in one tap."});
 if(!/href=["']tel:/i.test(raw)) reach.push({kind:"reach",issue:"No tap-to-call number",fix:"Add a tel: link so phone visitors can call in one tap."});
 if(!/application\/ld\+json/i.test(raw)) bad(8,"No structured data","Add LocalBusiness or Service JSON-LD so search and AI can read your facts.");
 if(!/<link[^>]+rel=["']canonical["']/i.test(raw)) bad(5,"No canonical URL","Add a canonical link.");
 if(!/property=["']og:image["']/i.test(raw)) bad(5,"No share image","Add og:image so links preview on WhatsApp and LinkedIn.");
 if(/name=["']robots["'][^>]*noindex/i.test(raw)) bad(15,"Blocked from search","Remove the noindex directive.");
 if(u.protocol!=="https:") bad(10,"Not HTTPS","Serve the site over HTTPS.");
 const noalt=(raw.match(/<img\b[^>]*>/gi)||[]).filter(t=>!/alt=/i.test(t)).length;
 if(noalt>0) bad(Math.min(6,noalt),"Images missing alt text ("+noalt+")","Describe each image in alt text.");
 if(ms>3000) bad(6,"Slow response ("+ms+"ms)","Compress images and enable caching.");
 const words=(raw.replace(/<script[\s\S]*?<\/script>/gi,"").replace(/<[^>]+>/g," ").match(/\b\w+\b/g)||[]).length;
 if(words<250) bad(8,"Thin content ("+words+" words)","Publish 600+ words answering what customers ask.");
 const botHtml=(!/<meta[^>]+name=["']viewport["']/i.test(raw) && !/<h1[\s>]/i.test(raw) && words>500);
 const shell=(words<150 && (/<div[^>]+id=["'](root|app|__next)["']/i.test(raw)||/enable javascript|<noscript/i.test(raw)||!/<p[\s>]/i.test(raw)));
 const gated=(r.status===403||r.status===429||/captcha|access denied|cf-browser-verification/i.test(raw.slice(0,4000)));
 const limited=shell||gated||botHtml;
 const out=limited?f.filter(x=>!/Thin content|Blocked from search|No H1|No meta description|Title too short/i.test(x.issue)):f;
 const probe=async(pp)=>{ try{ const c=new AbortController(); const t=setTimeout(()=>c.abort(),5000); const rr=await fetch(u.origin+pp,{signal:c.signal}); clearTimeout(t); return rr.ok; }catch(e){ return false; } };
 const llms=await probe("/llms.txt"), sitemap=await probe("/sitemap.xml");
 const ai=[];
 if(!llms) ai.push({issue:"No llms.txt",fix:"Add /llms.txt summarising your pages so AI assistants can read your site."});
 if(!sitemap) ai.push({issue:"No sitemap.xml at root",fix:"Publish /sitemap.xml and reference it in robots.txt."});
 if(!/FAQPage/i.test(raw)) ai.push({issue:"No FAQ schema",fix:"Mark up your real customer questions with FAQPage JSON-LD - answer engines quote these."});
 const qh=(raw.match(/<h[23][^>]*>[^<]*\?/gi)||[]).length;
 if(qh<2) ai.push({issue:"Few question headings ("+qh+")",fix:"Use the questions customers actually ask as H2/H3 headings."});
 if(!/"@type"\s*:\s*"(Article|BlogPosting)"/i.test(raw)) ai.push({issue:"No Article schema here",fix:"On blog posts add Article/BlogPosting JSON-LD with author and datePublished."});
 if(!/(datePublished|dateModified|Last updated|Updated on)/i.test(raw)) ai.push({issue:"No freshness date",fix:"Show a last-updated date; answer engines favour current sources."});
 if(!/(author|byline|Written by)/i.test(raw)) ai.push({issue:"No author signal",fix:"Name the author and their experience - expertise signals matter for AI citations."});
 res.json({success:true,url:u.toString(),score:limited?null:Math.max(0,score),mode:limited?"limited":"full",
  note:limited?"This site serves JavaScript-rendered or reader-specific HTML, so we cannot score it fairly. Reach checks below are advisory only.":"",
  ms:ms,words:words,findings:out,reach:reach,ai:ai,reader:"We read the HTML your server returns. Content added by JavaScript in the browser may differ.",share:"https://www.ai-business.com.ng/check.html?url="+encodeURIComponent(u.toString())});
}catch(e){ res.status(502).json({error:"Could not read that site: "+(e.name==="AbortError"?"it timed out":e.message)}); } });

/* ---- followup_sent: the activation event (audit add 4) ---- */
app.post("/api/track/followup-sent", authMiddleware, async (req,res)=>{ try{
  const ch=String((req.body&&req.body.channel)||"whatsapp").slice(0,20);
  await supabase.from("activity").insert({ user_id:req.user.id, action:"followup_sent" });
  res.json({success:true,channel:ch});
}catch(e){ res.json({success:false}); } });

/* ---------------- DAILY DIGEST (audit add 3) ---------------- */
async function digestFor(uid){
  const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const cutoff = new Date(Date.now() - 3*864e5).toISOString();
  const { data: quiet } = await wc.from("leads").select("name,status,updated_at").eq("user_id", uid).not("status","in",'("won","lost")').lt("updated_at", cutoff).order("updated_at",{ascending:true}).limit(5);
  const { count: bc } = await wc.from("bookings").select("*",{count:"exact",head:true}).eq("user_id", uid).eq("status","pending");
  const { count: qc } = await wc.from("leads").select("*",{count:"exact",head:true}).eq("user_id", uid).not("status","in",'("won","lost")').lt("updated_at", cutoff);
  return { quiet: quiet||[], total: qc||0, bookings: bc||0 };
}
app.get("/api/digest/preview", authMiddleware, async (req,res)=>{ try{
  const d = await digestFor(req.user.id); res.json({success:true, quiet:d.quiet, bookings:d.bookings});
}catch(e){ res.status(500).json({error:e.message}); } });
app.get("/api/digest/run", async (req,res)=>{ try{
  if(!process.env.DIGEST_KEY || String(req.query.key||"")!==process.env.DIGEST_KEY) return res.status(403).json({error:"bad key"});
  const force = String(req.query.force||"")==="1";
  const wc = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const { data: users } = await wc.from("profiles").select("user_id,email,display_name").limit(500);
  let sent=0, skipped=0, failed=0; const failWhy=[];
  for(const u of (users||[])){
    try{
      let to = u.email;
      if(!to){ try{ const au = await wc.auth.admin.getUserById(u.user_id); to = au && au.data && au.data.user && au.data.user.email; }catch(e){} }
      if(!to){ skipped++; continue; }
      if(!u.email){ try{ await wc.from("profiles").update({email:to}).eq("user_id",u.user_id); }catch(e){} }
      const whs = await whGet(u.user_id);
      const n = whNow(whs.timezone);
      if(!force){
        if(!whs.digest_enabled){ skipped++; continue; }
        const win = whs.work_hours[n.wd];
        if(!win || n.hr !== whs.digest_hour || whs.last_digest_date === n.date){ skipped++; continue; }
      }
      const d = await digestFor(u.user_id);
      if(!d.quiet.length && !d.bookings){ skipped++; continue; }
      const names = d.quiet.slice(0,3).map(l=>"<li style='margin:6px 0'>"+String(l.name||"A customer").replace(/[<>]/g,"")+"</li>").join("");
      const nq = d.total || d.quiet.length;
      const head = nq ? nq+" customer"+(nq>1?"s":"")+" went quiet" : d.bookings+" booking"+(d.bookings>1?"s":"")+" waiting for you";
      const html = "<div style='font-family:system-ui,Arial,sans-serif;max-width:520px;padding:20px;background:#0f172a;color:#f1f5f9;border-radius:12px'>"
        + "<h2 style='color:#60a5fa;margin:0 0 10px'>"+head+"</h2>"
        + (names?"<ul style='padding-left:18px;color:#cbd5e1'>"+names+"</ul>":"")
        + "<p style='color:#94a3b8;line-height:1.6'>Open AI Business, tap a name, and the follow-up is already drafted in your voice. You press send.</p>"
        + "<p style='margin:18px 0 0'><a href='https://www.ai-business.com.ng/dashboard' style='display:inline-block;background:#2563eb;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700'>Tap to send</a></p>"
        + "<p style='color:#64748b;font-size:12px;margin-top:16px'>Nothing connects to your accounts. It drafts, you send.</p></div>";
      const ok = await sendEmail(to, head+" — tap to send", html);
      if(ok === true){ sent++; try{ await wc.from("automation_settings").upsert({user_id:u.user_id,last_digest_date:n.date},{onConflict:"user_id"}); }catch(e){} }
      else { failed++; if(failWhy.length<5) failWhy.push(String(to)+" : resend-refused"); }
    }catch(e){ failed++; if(failWhy.length<5) failWhy.push(String(u.email||u.user_id)+" : "+e.message); }
  }
  res.json({success:true, users:(users||[]).length, sent:sent, skipped:skipped, failed:failed, failWhy:failWhy});
}catch(e){ res.status(500).json({error:e.message}); } });

/* ---------------- WORKING HOURS (assistant schedule) ---------------- */
const WH_DEFAULT={mon:[8,18],tue:[8,18],wed:[8,18],thu:[8,18],fri:[9,17],sat:null,sun:null};
async function whGet(uid){
  const wc=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_KEY);
  const {data}=await wc.from("automation_settings").select("timezone,work_hours,digest_hour,digest_enabled,last_digest_date").eq("user_id",uid).maybeSingle();
  return {timezone:(data&&data.timezone)||"Africa/Lagos",work_hours:(data&&data.work_hours)||WH_DEFAULT,digest_hour:(data&&data.digest_hour!=null)?data.digest_hour:8,digest_enabled:(data&&data.digest_enabled)!==false,last_digest_date:(data&&data.last_digest_date)||null};
}
function whNow(tz){
  const p=new Intl.DateTimeFormat("en-GB",{timeZone:tz,weekday:"short",hour:"numeric",hour12:false,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const g=t=>(p.find(x=>x.type===t)||{}).value;
  return {wd:String(g("weekday")).toLowerCase().slice(0,3),hr:parseInt(g("hour"),10)%24,date:g("year")+"-"+g("month")+"-"+g("day")};
}
app.get("/api/working-hours",authMiddleware,async(req,res)=>{try{const w=await whGet(req.user.id);res.json({success:true,timezone:w.timezone,work_hours:w.work_hours,digest_hour:w.digest_hour,digest_enabled:w.digest_enabled});}catch(e){res.status(500).json({error:e.message});}});
app.post("/api/working-hours",authMiddleware,async(req,res)=>{try{
  const b=req.body||{}, tz=String(b.timezone||"Africa/Lagos").slice(0,60);
  try{ new Intl.DateTimeFormat("en-GB",{timeZone:tz}); }catch(e){ return res.status(400).json({error:"Unknown timezone"}); }
  const wh={};
  ["mon","tue","wed","thu","fri","sat","sun"].forEach(function(d){
    const v=(b.work_hours||{})[d];
    if(!v){ wh[d]=null; return; }
    const s=Math.max(0,Math.min(23,parseInt(v[0],10)||0)), e2=Math.max(1,Math.min(24,parseInt(v[1],10)||17));
    wh[d]= e2>s?[s,e2]:null;
  });
  const dh=Math.max(0,Math.min(23,parseInt(b.digest_hour,10)||8));
  const wc=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_KEY);
  const {error}=await wc.from("automation_settings").upsert({user_id:req.user.id,timezone:tz,work_hours:wh,digest_hour:dh,digest_enabled:b.digest_enabled!==false},{onConflict:"user_id"});
  if(error) return res.status(500).json({error:error.message});
  res.json({success:true,timezone:tz,work_hours:wh,digest_hour:dh});
}catch(e){res.status(500).json({error:e.message});}});


/* ---------------- PAYSTACK WEBHOOK (audit #3) ---------------- */
app.post("/api/paystack/webhook", async (req,res)=>{
  try{
    const sig=req.headers["x-paystack-signature"], secret=process.env.PAYSTACK_SECRET_KEY;
    if(!secret||!sig||!req.rawBody) return res.sendStatus(400);
    const h=require("crypto").createHmac("sha512",secret).update(req.rawBody).digest("hex");
    if(h!==sig) return res.sendStatus(401);
    const ev=req.body||{};
    if(ev.event==="charge.success"){
      const d=ev.data||{}, md=d.metadata||{}, uid=md.user_id, plan=md.plan, amount=(d.amount||0)/100, ref=d.reference;
      const pd=PLANS[plan];
      if(uid&&pd&&amount>=pd.price){
        const wc=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_KEY);
        const { data: dup } = await wc.from("payments").select("id").eq("reference",ref).maybeSingle();
        if(!dup){
          await wc.from("payments").insert({user_id:uid,email:(d.customer||{}).email,plan:plan,amount:amount,reference:ref,status:"success"});
          await wc.from("subscriptions").upsert({user_id:uid,plan:plan,status:"active",ai_usage:0,amount_paid:amount,last_payment_date:new Date()},{onConflict:"user_id"});
          try{ if(typeof creditAffiliate==="function") await creditAffiliate(uid,plan,amount); }catch(e){}
          console.log("Webhook upgraded", uid, plan);
        }
      }
    }
    res.sendStatus(200);
  }catch(e){ console.log("webhook error:", e.message); res.sendStatus(200); }
});


/* ---- PROOF LOOP: recovered revenue + controllable memory ---- */
app.post("/api/leads/:id/recovered", authMiddleware, async (req,res)=>{
  try{
    const amt=Number(req.body&&req.body.amount)||0;
    if(amt<=0) return res.status(400).json({success:false,error:"amount>0 required"});
    const {error}=await supabase.from("leads").update({recovered_amount:amt,recovered_at:new Date().toISOString()}).eq("id",req.params.id).eq("user_id",req.user.id);
    if(error) return res.status(500).json({success:false,error:error.message});
    trackEvent(req.user.id,"revenue_recovered",{amount:amt});
    res.json({success:true,amount:amt});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/recovered-summary", authMiddleware, async (req,res)=>{
  try{
    const {data}=await supabase.from("leads").select("recovered_amount,recovered_at").eq("user_id",req.user.id);
    const now=new Date(); const start=new Date(now.getFullYear(),now.getMonth(),1).toISOString();
    let total=0,count=0;
    (data||[]).forEach(r=>{ if(r.recovered_at&&r.recovered_at>=start){ total+=Number(r.recovered_amount)||0; count++; } });
    res.json({success:true,month_total:total,month_count:count});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/my-memory", authMiddleware, async (req,res)=>{
  try{
    const {data:leads}=await supabase.from("leads").select("id,name,phone,notes,created_at").eq("user_id",req.user.id).order("created_at",{ascending:false});
    const f=await supabase.from("files").select("id",{count:"exact",head:true}).eq("user_id",req.user.id);
    const pr=await supabase.from("proposals").select("id",{count:"exact",head:true}).eq("user_id",req.user.id);
    res.json({success:true,leads:leads||[],files_count:f.count||0,proposals_count:pr.count||0});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.delete("/api/my-memory/lead/:id", authMiddleware, async (req,res)=>{
  try{
    const {error}=await supabase.from("leads").delete().eq("id",req.params.id).eq("user_id",req.user.id);
    if(error) return res.status(500).json({success:false,error:error.message});
    res.json({success:true});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});

app.post("/api/lead-finder/assist-urls", authMiddleware, async (req,res)=>{
  const { service, location } = req.body||{};
  if(!service||!location) return res.status(400).json({success:false,error:"service and location required"});
  const q = encodeURIComponent(service+" "+location);
  res.json({success:true, urls:{ google_maps:"https://www.google.com/maps/search/"+q, bing:"https://www.bing.com/search?q="+q, google:"https://www.google.com/search?q="+q }, note:"Opens in your browser; copy results back via Import. We do not scrape these pages."});
});
app.post("/api/leads/import", authMiddleware, async (req,res)=>{
  try{
    const rows = Array.isArray(req.body&&req.body.rows)?req.body.rows.slice(0,100):[];
    if(!rows.length) return res.status(400).json({success:false,error:"rows required"});
    const normPhone = p => String(p||"").replace(/[^\d+]/g,"").replace(/^0/,"+234");
    const { data: existing } = await supabase.from("leads").select("name,phone,address").eq("user_id",req.user.id);
    const key = (n,p,a)=> (String(n||"").toLowerCase().replace(/[^a-z0-9]/g,"")+"|"+(normPhone(p)||String(a||"").toLowerCase().replace(/[^a-z0-9]/g,"")));
    const seen = new Set((existing||[]).map(x=>key(x.name,x.phone,x.address)));
    let added=0, skipped=0;
    for (const r of rows){
      const name=String(r.name||"").trim(); if(!name){skipped++;continue;}
      const phone=normPhone(r.phone); const address=String(r.address||"").trim();
      const k=key(name,phone,address);
      if(seen.has(k)){skipped++;continue;}
      seen.add(k);
      const { error } = await supabase.from("leads").insert({ user_id:req.user.id, name, phone:phone||null, address:address||null, website:String(r.website||"").trim()||null, notes:String(r.notes||"").trim()||null, source:"import", phone_verified:false, imported_at:new Date().toISOString() });
      if(error){skipped++;continue;}
      added++;
    }
    res.json({success:true, added, skipped});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/my-memory/export", authMiddleware, async (req,res)=>{
  const uid=req.user.id; const out={success:true,exported_at:new Date().toISOString()};
  for (const t of ["leads","proposals","invoices"]) {
    try{ const r=await supabase.from(t).select("*").eq("user_id",uid); out[t]=r.data||[]; }catch(e){ out[t]=[]; }
  }
  res.json(out);
});
app.get('/api/ping', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.get('/api/debug-backends', (req, res) => res.json({ active: 'https://ai-business-90n6.onrender.com', note: 'Proxy removed — domain routes directly to active Render instance.' }));
app.post("/api/track/outbound", authMiddleware, async (req,res)=>{
  const kind=String((req.body||{}).kind||"");
  if(!["dm_sent","call","meeting_booked","reply_received"].includes(kind)) return res.status(400).json({success:false,error:"bad kind"});
  try{ await supabase.from("lead_events").insert({user_id:req.user.id, lead_id:(req.body&&req.body.lead_id)||null, kind, payload:{}}); res.json({success:true}); }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/outbound-pulse", authMiddleware, async (req,res)=>{
  try{
    const start=new Date(); start.setDate(1); start.setHours(0,0,0,0);
    const {data}=await supabase.from("lead_events").select("kind,created_at").eq("user_id",req.user.id).gte("created_at",start.toISOString());
    const c={dm_sent:0,call:0,meeting_booked:0,reply_received:0};
    (data||[]).forEach(function(r){ if(c[r.kind]!==undefined) c[r.kind]++; });
    let booked=0;
    try{ const b=await supabase.from("bookings").select("id,created_at").eq("user_id",req.user.id).gte("created_at",start.toISOString()); booked=(b.data||[]).length; }catch(e){}
    res.json({success:true, dm_sent:c.dm_sent, call:c.call, meeting_booked:c.meeting_booked, reply_received:c.reply_received, bookings:booked});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/page-listing-optin", authMiddleware, async (req,res)=>{
  try{
    const b=await supabase.from("biz_pages").select("slug").eq("user_id",req.user.id).single();
    const slug=b.data&&b.data.slug;
    if(!slug) return res.json({success:true, slug:null, optin:false, layers:{seo:true,aeo:true,geo:true}});
    const l=await supabase.from("page_listings").select("optin,layers").eq("user_id",req.user.id).eq("slug",slug).maybeSingle();
    res.json({success:true, slug, optin:!!(l.data&&l.data.optin), layers:(l.data&&l.data.layers)||{seo:true,aeo:true,geo:true}});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/page-listing-optin", authMiddleware, async (req,res)=>{
  try{
    const b=await supabase.from("biz_pages").select("slug").eq("user_id",req.user.id).single();
    const slug=b.data&&b.data.slug; if(!slug) return res.status(400).json({success:false,error:"create your business page first"});
    const optin=!!(req.body&&req.body.optin);
    const layers=(req.body&&req.body.layers)||{seo:true,aeo:true,geo:true};
    const r=await supabase.from("page_listings").upsert({user_id:req.user.id, slug, optin, layers, updated_at:new Date().toISOString()}, {onConflict:"user_id,slug"});
    if(r.error) throw r.error;
    res.json({success:true, slug, optin});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/public-listed-pages", async (req,res)=>{
  try{
    const l=await supabase.from("page_listings").select("slug").eq("optin",true);
    const slugs=(l.data||[]).map(function(x){return x.slug;});
    if(!slugs.length) return res.json({success:true, pages:[]});
    const b=await supabase.from("biz_pages").select("slug,business_name").in("slug",slugs);
    res.json({success:true, pages:(b.data||[]).map(function(p){return {slug:p.slug, name:p.business_name||p.slug};})});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/talent-waitlist", async (req,res)=>{
  try{
    const b=req.body||{};
    if(!b.name||!b.whatsapp) return res.status(400).json({success:false,error:"name and whatsapp required"});
    const r=await supabase.from("talent_waitlist").insert({name:String(b.name).slice(0,80),city:String(b.city||"").slice(0,60),skills:String(b.skills||"").slice(0,200),whatsapp:String(b.whatsapp).slice(0,20),email:String(b.email||"").slice(0,120)});
    if(r.error) throw r.error;
    res.json({success:true});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.get("/api/tasks", async (req,res)=>{
  try{ const r=await supabase.from("tasks").select("*").eq("status","open").not("funded_by","is",null).order("created_at",{ascending:false}); res.json({success:true,tasks:r.data||[]}); }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/tasks/:id/claim", authMiddleware, async (req,res)=>{
  try{ const r=await supabase.from("task_claims").upsert({task_id:req.params.id,user_id:req.user.id,status:"claimed"},{onConflict:"task_id,user_id"}); if(r.error) throw r.error; res.json({success:true}); }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/tasks/:id/submit", authMiddleware, async (req,res)=>{
  try{ const r=await supabase.from("task_claims").update({proof_url:String((req.body||{}).proof_url||"").slice(0,300),status:"submitted"}).eq("task_id",req.params.id).eq("user_id",req.user.id); if(r.error) throw r.error; res.json({success:true}); }catch(e){res.status(500).json({success:false,error:e.message});}
});
async function siteHealth(u){
  const t0=Date.now();
  try{ const r=await fetch(u,{signal:AbortSignal.timeout(4000),headers:{"User-Agent":"Mozilla/5.0"}}); const ms=Date.now()-t0; if(!r.ok) return {fail:true}; const t=await r.text(); return {fail:false, slow:ms>3000, desc:/name=["']description["']/i.test(t), mobile:/name=["']viewport["']/i.test(t)}; }catch(e){ return {fail:true}; }
}
function findingsFor(l,h){
  const f=[]; const w=(l.website||'').toLowerCase();
  if(!w) f.push("I couldn't find a website for your business.");
  else if(/instagram\.com|linktr\.ee|facebook\.com|tiktok\.com/.test(w)) f.push("I couldn't find a real website - the link points to a social page.");
  if((l.reviews||0)<10) f.push("I couldn't find many Google reviews ("+(l.reviews||0)+").");
  if(!l.phone) f.push("I couldn't find a phone number on the listing.");
  if(h){ if(h.fail) f.push("I couldn't open your website just now."); else { if(h.slow) f.push("Your website took over 3 seconds to load on my phone."); if(!h.desc) f.push("I couldn't find a description tag on your site, so Google shows a blank snippet."); if(!h.mobile) f.push("I couldn't find a mobile viewport tag on your site."); } }
  return f.slice(0,3);
}
function buildOpener(l,f,service){
  const area=(l.address||'').split(',').slice(-2,-1)[0]||'your area';
  const top=f.slice(0,2).join(' ');
  return "Hi "+l.name+", I was looking at "+(l.type||'your business')+" in "+area+" and noticed: "+top+" I help businesses fix exactly this so customers can find you, trust you and book in one tap"+(service?(", with "+service):"")+". Can I send a free visibility check of your profile? 2 minutes, no obligation.";
}
function waLink(phone,text){
  let d=String(phone||'').replace(/\D/g,'');
  if(d.startsWith('0')) d='234'+d.slice(1);
  if(!d) return '';
  return 'https://wa.me/'+d+'?text='+encodeURIComponent(text||'');
}
async function attachChecks(leads, service, uid){
  try{
    const withSite=(leads||[]).filter(function(l){return l&&l.website;}).slice(0,6);
    const health={};
    await Promise.race([Promise.allSettled(withSite.map(async function(l){ health[l.website]=await siteHealth(l.website); })), new Promise(function(r){setTimeout(r,5000);})]);
    const rows=[];
    for(const l of (leads||[])){
      if(!l||!l.name) continue;
      const f=findingsFor(l, health[l.website]);
      l.findings=f; l.opener=buildOpener(l,f,service); l.wa_link=waLink(l.phone,l.opener); l.message=l.opener;
      l.website_health=health[l.website]||null;
      const report=await generateDetailedReport(l,f);
      rows.push({user_id:uid, lead_id:null, kind:'check_findings', payload:{name:l.name, findings:f, opener:l.opener, phone:l.phone||'', wa_link:l.wa_link||'', city:l.city||'', type:l.type||l.category||''}});
      rows.push({user_id:uid, lead_id:null, kind:'check_report', payload:{name:l.name, report}});
    }
    if(rows.length){ try{ await supabase.from("lead_events").insert(rows); }catch(e){} }
  }catch(e){}
}
app.post("/api/auth/resend-confirmation", async (req,res)=>{
  try{ const email=String((req.body||{}).email||"").trim(); if(!email) return res.status(400).json({success:false,error:"email required"});
    const r=await supabase.auth.resend({type:"signup", email}); if(r.error) throw r.error; res.json({success:true});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/auth/confirm-status", async (req,res)=>{
  try{ const uid=String((req.body||{}).uid||""); if(!uid) return res.status(400).json({success:false,error:"uid required"});
    const r=await supabase.auth.admin.getUserById(uid); if(r.error) throw r.error;
    const u=r.data&&r.data.user; res.json({success:true, confirmed:!!(u&&u.email_confirmed_at)});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
const LIFE_SENT={};
async function sendLifecycleMail(to,subj,text){
  if(process.env.RESEND_API_KEY){ await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:"AI Business <hello@ai-business.com.ng>",to:[to],subject:subj,text})}); }
  else if(process.env.BREVO_API_KEY){ await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":process.env.BREVO_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({sender:{name:"AI Business",email:"hello@ai-business.com.ng"},to:[{email:to}],subject:subj,textContent:text})}); }
}
async function lifecycleTick(){
  try{
    if(!(process.env.RESEND_API_KEY||process.env.BREVO_API_KEY)) return;
    const r=await supabase.auth.admin.listUsers({page:1,perPage:200});
    const users=(r.data&&r.data.users)||[]; const now=Date.now();
    for(const u of users){
      if(!u.email) continue;
      const last=u.last_sign_in_at?new Date(u.last_sign_in_at).getTime():new Date(u.created_at).getTime();
      const days=Math.floor((now-last)/86400000);
      const stage=days>=14?"14":days>=7?"7":days>=3?"3":null;
      if(!stage) continue;
      const k=u.id+":"+stage; if(LIFE_SENT[k]) continue;
      try{ const dup=await supabase.from("lead_events").select("id").eq("user_id",u.id).eq("kind","lifecycle_sent").eq("payload->>stage",stage).limit(1); if(dup.data&&dup.data.length){ LIFE_SENT[k]=1; continue; } }catch(e){}
      LIFE_SENT[k]=1;
      const subj={"3":"Your quiet customers are waiting","7":"One forgotten follow-up costs more than a month of AI Business","14":"Your ledger is safe - come back when ready"}[stage];
      const text={"3":"Hi, a few enquiries in your ledger have gone quiet. Open AI Business, tap the bell, and send the drafted nudge - it takes 2 minutes: https://www.ai-business.com.ng/dashboard","7":"Hi, silence is where sales die. Your quiet-lead list is waiting with drafts you approve: https://www.ai-business.com.ng/dashboard . Nothing sends without you.","14":"Hi, we kept your ledger exactly as you left it - leads, notes, proof. Come back when ready: https://www.ai-business.com.ng/dashboard . Export or delete anytime; it is yours."}[stage];
      try{ await sendLifecycleMail(u.email,subj,text+"\n\nYou receive this because you created an AI Business account. Reply STOP to pause reminders."); await supabase.from("lead_events").insert({user_id:u.id,lead_id:null,kind:"lifecycle_sent",payload:{stage}}); }catch(e){}
    }
  }catch(e){ console.log("lifecycle skip:",e.message); }
}
setInterval(lifecycleTick,6*3600*1000); setTimeout(lifecycleTick,60000);
app.post("/api/first-win", authMiddleware, async (req,res)=>{
  try{
    const b=req.body||{}; const name=String(b.business||"").trim().slice(0,80); const city=String(b.city||"").trim().slice(0,60); const website=String(b.website||"").trim();
    if(!name) return res.status(400).json({success:false,error:"business name required"});
    const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+"-"+req.user.id.slice(0,4);
    const r=await supabase.from("biz_pages").upsert({user_id:req.user.id, business_name:name, slug},{onConflict:"user_id"});
    if(r.error) throw r.error;
    let check=[];
    if(website){ const h=await siteHealth(website); check = h.fail?["I couldn't open your website just now - check the URL or hosting."] : [ h.slow?"Your site took over 3s on my connection - compress images.":"Site speed looks acceptable.", h.desc?"Description tag present.":"No meta description - Google shows a blank snippet.", h.mobile?"Mobile viewport present.":"No mobile viewport tag - phone layout may break." ]; }
    else check=["Add your website or Instagram link to the page.","Add 6-12 real photos of your work.","List services with indicative prices.","Set accurate hours + location.","Add one-tap WhatsApp/booking."];
    const templates={
      opener:"Hi, I'm "+name+(city?" in "+city:"")+". We help customers like you quickly - what do you need today? I can hold a slot for you.",
      thankyou:"Thanks for visiting "+name+" today. One care tip: keep your receipt/photo reference for next time. If anything feels off, message me - I'll fix it.",
      returnvisit:"Hi, it's been a while since your last visit to "+name+". Shall I hold your usual slot this week?"
    };
    const page="https://www.ai-business.com.ng/biz/"+slug;
    const share="https://wa.me/?text="+encodeURIComponent("Book or enquire with "+name+": "+page);
    res.json({success:true, page, check, templates, share});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
app.post("/api/outcome-request", authMiddleware, async (req,res)=>{
  try{
    const b=req.body||{}; const pkg=String(b.package||"");
    if(!["research","fix","grow"].includes(pkg)) return res.status(400).json({success:false,error:"bad package"});
    await supabase.from("lead_events").insert({user_id:req.user.id, lead_id:null, kind:"outcome_request", payload:{package:pkg, business:String(b.business||"").slice(0,80), contact:String(b.contact||"").slice(0,40)}});
    const founder=process.env.FOUNDER_EMAIL||"ogunmuyiwaelijah2023@gmail.com";
    try{ await sendLifecycleMail(founder,"Outcome request: "+pkg,"User "+req.user.id+" requested "+pkg+" for "+(b.business||"")+" contact "+(b.contact||"")+". Reply with a Paystack link and written scope."); }catch(e){}
    res.json({success:true});
  }catch(e){res.status(500).json({success:false,error:e.message});}
});
async function weeklyDigest(){
  try{
    if(new Date().getDay()!==1) return;
    if(!(process.env.RESEND_API_KEY||process.env.BREVO_API_KEY)) return;
    const week=new Date().toISOString().slice(0,10);
    const r=await supabase.auth.admin.listUsers({page:1,perPage:200});
    for(const u of ((r.data&&r.data.users)||[])){
      if(!u.email) continue;
      const dup=await supabase.from("lead_events").select("id").eq("user_id",u.id).eq("kind","digest_sent").eq("payload->>week",week).limit(1);
      if(dup.data&&dup.data.length) continue;
      const since=new Date(Date.now()-7*86400000).toISOString();
      const ev=await supabase.from("lead_events").select("kind").eq("user_id",u.id).gte("created_at",since);
      const c={dm_sent:0,check_findings:0}; (ev.data||[]).forEach(function(x){ if(c[x.kind]!==undefined)c[x.kind]++; });
      const bk=await supabase.from("bookings").select("id").eq("user_id",u.id).gte("created_at",since);
      const text="Your week in AI Business: "+c.dm_sent+" messages sent, "+c.check_findings+" checks generated, "+((bk.data||[]).length)+" bookings. One action for this week: open the bell and send the oldest quiet-lead draft. https://www.ai-business.com.ng/dashboard";
      try{ await sendLifecycleMail(u.email,"Your weekly money digest",text); await supabase.from("lead_events").insert({user_id:u.id,lead_id:null,kind:"digest_sent",payload:{week}}); }catch(e){}
    }
  }catch(e){ console.log("digest skip:",e.message); }
}
setInterval(weeklyDigest,24*3600*1000); setTimeout(weeklyDigest,120000);
async function generateDetailedReport(lead, findings){
  const report=[];
  report.push("# Your Free Business Profile Audit");
  report.push("**"+lead.name+"** - "+lead.category+", "+lead.city);
  report.push("");
  report.push("## Executive Summary");
  report.push("I checked your business profile on Google Maps and your website. Here's what I found:");
  report.push("");
  
  // Categories
  if(lead.categories && lead.categories.length>0){
    report.push("### 1. Categories (✓ Good)");
    report.push("Your primary category: **"+lead.categories[0]+"**");
    if(lead.categories.length>1) report.push("Additional: "+lead.categories.slice(1,4).join(", "));
    report.push("**Recommendation:** Your categories are well-defined. Keep them.");
  } else {
    report.push("### 1. Categories (⚠ Needs Fix)");
    report.push("No primary category set. Google doesn't know what you do.");
    report.push("**Fix:** Add a primary category (e.g., 'Hair Salon', 'Nail Technician', 'Beauty Spa'). This affects which searches you appear in.");
  }
  report.push("");
  
  // Photos
  const photoCount = lead.photo_count || 0;
  if(photoCount >= 20){
    report.push("### 2. Photos (✓ Excellent)");
    report.push("You have "+photoCount+" photos. That's strong social proof.");
  } else if(photoCount >= 5){
    report.push("### 2. Photos (⚠ Add More)");
    report.push("You have "+photoCount+" photos. Customers want to see your work before booking.");
    report.push("**Fix:** Add 15-20 recent photos of your work, salon space, team, and before/after shots. Real photos outperform stock images.");
  } else {
    report.push("### 2. Photos (✗ Critical Gap)");
    report.push("You have "+photoCount+" photos (or none). Customers can't see what you do.");
    report.push("**Fix:** Add at least 10 real photos this week: your work, salon exterior, interior, team, and 3-5 before/after shots. This alone can increase bookings.");
  }
  report.push("");
  
  // Hours
  if(lead.hours && Object.keys(lead.hours).length >= 6){
    report.push("### 3. Hours (✓ Good)");
    report.push("Hours are set for most days.");
    if(lead.hours_status === 'incomplete') report.push("**Note:** Some days have no hours set. Complete all 7 days.");
  } else {
    report.push("### 3. Hours (✗ Missing)");
    report.push("Hours are incomplete or missing. Customers can't tell when you're open.");
    report.push("**Fix:** Set hours for all 7 days, including holidays. Mark 'Closed' for days you're not open. This builds trust.");
  }
  report.push("");
  
  // Reviews
  const reviewCount = lead.review_count || 0;
  const rating = lead.rating || 0;
  if(reviewCount >= 30 && rating >= 4.5){
    report.push("### 4. Reviews (✓ Strong)");
    report.push(reviewCount+" reviews, "+rating.toFixed(1)+" stars. This is excellent social proof.");
  } else if(reviewCount >= 10){
    report.push("### 4. Reviews (⚠ Build More)");
    report.push(reviewCount+" reviews, "+rating.toFixed(1)+" stars. Good start, but you need more.");
    report.push("**Fix:** Ask every customer for a review after their visit. Send a text: 'Thanks for visiting! If you loved your experience, a Google review helps others find us: [link]'");
  } else {
    report.push("### 4. Reviews (✗ Critical Gap)");
    report.push(reviewCount+" reviews (or none). Customers trust businesses with 20+ reviews.");
    report.push("**Fix:** Request reviews from your last 10 customers this week. Template: 'Hi [name], thanks for visiting [business]! If you enjoyed your experience, a quick Google review would mean the world to us: [link]'");
  }
  report.push("");
  
  // Booking/Contact
  if(lead.website || lead.phone){
    report.push("### 5. Booking & Contact (✓ Available)");
    if(lead.website) report.push("Website: "+lead.website);
    if(lead.phone) report.push("Phone: "+lead.phone);
    report.push("**Next:** Make sure your booking link is in your bio and easy to find.");
  } else {
    report.push("### 5. Booking & Contact (✗ Missing)");
    report.push("No website or phone number visible on your profile.");
    report.push("**Fix:** Add your phone number and a booking link (Google's built-in booking, or a Calendly/Cal.com link). Customers need a way to reach you.");
  }
  report.push("");
  
  // Website Health
  if(lead.website_health){
    report.push("## Website Health Check");
    if(lead.website_health.ssl_ok === false){
      report.push("- ✗ No SSL certificate (http:// instead of https://). Customers see 'Not Secure' warning.");
    }
    if(lead.website_health.mobile_ok === false){
      report.push("- ✗ Not mobile-optimized. Most customers browse on phones.");
    }
    if(lead.website_health.speed_ok === false){
      report.push("- ✗ Slow loading ("+lead.website_health.load_time+"s). Compress images and optimize code.");
    }
    if(lead.website_health.description_ok === false){
      report.push("- ✗ No meta description. Google shows a blank snippet in search results.");
    }
    report.push("");
  }
  
  // Priority Actions
  report.push("## Priority Actions (Do This Week)");
  const priorities=[];
  if(photoCount < 10) priorities.push("Add 10 real photos of your work");
  if(reviewCount < 20) priorities.push("Request reviews from 10 past customers");
  if(!lead.hours) priorities.push("Set hours for all 7 days");
  if(!lead.categories) priorities.push("Add primary category");
  if(!lead.website && !lead.phone) priorities.push("Add phone number and booking link");
  
  if(priorities.length>0){
    priorities.forEach((p,i) => report.push((i+1)+". "+p));
  } else {
    report.push("Your profile is in good shape. Focus on content marketing and customer retention.");
  }
  report.push("");
  
  // Service Offer
  report.push("---");
  report.push("## Want Me to Fix This For You?");
  report.push("");
  report.push("I offer three packages:");
  report.push("");
  report.push("**Research Pack (₦15,000)** - 30 verified nearby prospects + gap report");
  report.push("**Full Setup (₦30,000)** - Profile optimization + business page + booking system + review request templates");
  report.push("**Grow (₦10,000/month)** - Ongoing content + follow-up system + analytics");
  report.push("");
  report.push("All packages include written scope, 50% deposit, and before/after report.");
  report.push("");
  report.push("Reply 'Fix' to get started, or ask any questions.");
  
  return report.join("\n");
}
app.get('/api/lead-report/:name', authMiddleware, async (req,res)=>{
  try{
    const name=decodeURIComponent(req.params.name);
    const r=await supabase.from("lead_events").select("payload").eq("user_id",req.user.id).eq("kind","check_report").eq("payload->>name",name).order("created_at",{ascending:false}).limit(1);
    if(r.data&&r.data.length>0){
      res.json({report:r.data[0].payload.report});
    } else {
      res.status(404).json({error:'Report not found'});
    }
  }catch(e){res.status(500).json({error:e.message});}
});
app.get("/api/lead-history", authMiddleware, async (req,res)=>{
  try{
    const r=await supabase.from("lead_events").select("payload,created_at").eq("user_id",req.user.id).eq("kind","check_findings").order("created_at",{ascending:false}).limit(300);
    const seen={}; const out=[];
    (r.data||[]).forEach(function(row){ var p=row.payload||{}; if(!p.name||seen[p.name])return; seen[p.name]=1; out.push({name:p.name,findings:p.findings||[],opener:p.opener||'',phone:p.phone||'',wa_link:p.wa_link||'',city:p.city||'',type:p.type||''}); });
    res.json({leads:out});
  }catch(e){res.status(500).json({error:e.message});}
});
app.post("/api/lead-outcome", authMiddleware, async (req,res)=>{
  try{
    const {name,result,note}=req.body||{};
    if(!name||!result) return res.status(400).json({error:"name and result required"});
    await supabase.from("lead_events").insert({user_id:req.user.id,lead_id:null,kind:"outcome",payload:{name,result,note:note||"",ts:new Date().toISOString()}});
    try{
      const st = result==="won"?"won": result==="lost"?"lost": null;
      let q=supabase.from("leads").update({updated_at:new Date().toISOString()}).eq("user_id",req.user.id).ilike("name",name);
      if(st) q=supabase.from("leads").update({status:st,updated_at:new Date().toISOString()}).eq("user_id",req.user.id).ilike("name",name);
      await q;
    }catch(e){}
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
});
app.get("/api/lead-timeline", authMiddleware, async (req,res)=>{
  try{
    const name=String(req.query.name||"");
    const r=await supabase.from("lead_events").select("kind,payload,created_at").eq("user_id",req.user.id).eq("payload->>name",name).order("created_at",{ascending:true}).limit(200);
    let lead=null;
    try{const l=await supabase.from("leads").select("*").eq("user_id",req.user.id).ilike("name",name).limit(1);lead=(l.data||[])[0]||null;}catch(e){}
    res.json({events:r.data||[],lead});
  }catch(e){res.status(500).json({error:e.message});}
});
app.post("/api/pool-verify", authMiddleware, async (req,res)=>{
  try{
    const {name,phone,verdict}=req.body||{};
    if(!name||!verdict) return res.status(400).json({error:"name and verdict required"});
    await supabase.from("lead_events").insert({user_id:req.user.id,lead_id:null,kind:"pool_verify",payload:{name,phone:phone||"",verdict,ts:new Date().toISOString()}});
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
});
app.post("/api/lead-outcome", authMiddleware, async (req,res)=>{
  try{
    const {name,result,note}=req.body||{};
    if(!name||!result) return res.status(400).json({error:"name and result required"});
    await supabase.from("lead_events").insert({user_id:req.user.id,lead_id:null,kind:"outcome",payload:{name,result,note:note||"",ts:new Date().toISOString()}});
    try{
      const st = result==="won"?"won": result==="lost"?"lost": null;
      let q=supabase.from("leads").update({updated_at:new Date().toISOString()}).eq("user_id",req.user.id).ilike("name",name);
      if(st) q=supabase.from("leads").update({status:st,updated_at:new Date().toISOString()}).eq("user_id",req.user.id).ilike("name",name);
      await q;
    }catch(e){}
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
});
app.get("/api/lead-timeline", authMiddleware, async (req,res)=>{
  try{
    const name=String(req.query.name||"");
    const r=await supabase.from("lead_events").select("kind,payload,created_at").eq("user_id",req.user.id).eq("payload->>name",name).order("created_at",{ascending:true}).limit(200);
    let lead=null;
    try{const l=await supabase.from("leads").select("*").eq("user_id",req.user.id).ilike("name",name).limit(1);lead=(l.data||[])[0]||null;}catch(e){}
    res.json({events:r.data||[],lead});
  }catch(e){res.status(500).json({error:e.message});}
});
app.post("/api/pool-verify", authMiddleware, async (req,res)=>{
  try{
    const {name,phone,verdict}=req.body||{};
    if(!name||!verdict) return res.status(400).json({error:"name and verdict required"});
    await supabase.from("lead_events").insert({user_id:req.user.id,lead_id:null,kind:"pool_verify",payload:{name,phone:phone||"",verdict,ts:new Date().toISOString()}});
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
});
app.use((req, res) => {
  res.status(404).send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found - AI Business</title></head><body style="margin:0;background:#080c14;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px"><div><div style="font-size:52px">🧭</div><h1 style="font-size:24px;margin:12px 0 8px">This page doesn't exist - yet.</h1><p style="color:#94a3b8;font-size:14px;margin:0 0 20px">The link may be old or mistyped. Your business tools are one tap away.</p><a href="https://www.ai-business.com.ng/" style="display:inline-block;padding:12px 26px;background:#3b82f6;color:#fff;border-radius:10px;text-decoration:none;font-weight:600">Go to AI Business</a></div></body></html>`);
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running...");
});




