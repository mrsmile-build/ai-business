# AI BUSINESS BACKLOG — source of truth, 24 Nov 2026
Rule: nothing in NEXT or GATED gets built while NOW is open or paying customers = 0, except what a paying customer asks for.

## NOW — blocks money or safety
1. Expiry: downgrade to free when a trial passes trial_ends_at or last_payment_date > 31 days (getSubscription :469; :876 sets no end date; :3601 writes trial_ends_at, never read). Run SQL query 5 first; 7 days grace + message to current payers. [audit #1]
2. Email sender: verify ai-business.com.ng in Resend, send from hello@ai-business.com.ng via env var, log non-2xx (sendEmail :3930 uses onboarding@resend.dev). Test with a fresh Gmail. [audit #2]
3. Paystack webhook: charge.success verified with HMAC SHA512; user_id in payment metadata; use logged-in user's email in init (:822 trusts body email). [audit #3]
4. XSS remainder: esc() wherever dashboard prints leads/bookings (app.js :4303, :4030); wrap /demo/:slug stored text in escHtml (:4547-4588). Server-side strip of < > on anonymous posts DONE (e76c889). [audit #4]
5. Open doors: delete /api/debug/* (:4431,:4453) and /api/debug-backends (:4968); login on /api/welcome-email (:3935), /api/tts-voicerss and /api/voices (:4802,:4819); admin check on /api/admin/metrics (:4198); user id from token in /api/affiliate/track-signup (:3585). [audit #5]
6. Rate limiter: app.set('trust proxy',1), key on req.ip (:174 keys on spoofable X-Forwarded-For). [audit #6]
7. Pricing truth: one list everywhere (landing 9,000/22,500/67,500 at index.html:501-516 vs checkout 6,000/15,000/45,000 at :254); mark "Team access" coming soon or build it; drop "cancel anytime" until renewals exist. [audit #8]

## NEXT — sanctioned additions + measurement
8. Renewing billing: one monthly Paystack plan per tier; webhook updates subscriptions; day-25 reminder email; handle invoice.payment_failed. [audit add 1]
9. Daily digest email: "N customers went quiet, M follow-ups due, tap to send" from /api/attention (:283) + fixed sender. [audit add 3]
10. followup_sent event on every wa.me tap (15 links in dashboard); define activated = 1 saved lead + 1 sent follow-up within 7 days. [audit add 4]
11. Welcome/auth screen line: "Nothing connects to your accounts. It drafts, you send - on any channel." (tour step 1 has it; auth screen does not). [audit 5-min]
12. Landing page: pain headline; remove placeholder hero stats; make Start Free the loud button; fix 60-sec tour pill overlap; testimonials loading state. [audit landing]
13. Search Console + Bing Webmaster verification; submit sitemap; see which queries bring strangers before writing new guides. [visibility]
14. Lead Finder: name-guard at message assignment (message must start with its own lead's name, else safe template); accurate product description when sender is AI Business. [session]
15. AI cap: one useAI(req) helper before all Groq call sites (proposals, follow-up GET/POST, receptionist, widget chat, campaigns, demo data, website health, biz-ideas, break-story, coach). [audit #7]
16. Hosting: one vercel.json; rewrites for /demo/:slug and /a/:ref; one always-on Render instance (~$7) before any campaign. [audit #9]
17. Retire /api/admin/metrics whole-table read; use the five SQL queries instead. [audit #10]
18. Repo: git rm -r --cached node_modules; delete server.js.* backups; rewrite or delete HANDOFF.md. [audit #11]
19. Data law: product line — message about the business's own work, stop when asked; one hour with a Nigerian data-protection lawyer before ads. [audit law]
20. Founding 50: first 50 payers keep today's price 12 months + direct WhatsApp line. Ship only after items 1, 3, 7. [audit offer]

## GATED — after paying customers exist
21. Services marketplace phases 2-4: job requests, quotations, hiring, payments, commission, disputes, AI matching. Phase 1 directory LIVE at /services.html. [session]
22. Visibility Engine modules 2-6: Search Console integration, competitor intelligence, AI-citation monitoring, content calendar, conversion analytics. Module 1 LIVE (public check + pillar guide). [session]
23. Provider self-listing: opt-in flag on business pages auto-adding to providers.json (needs a column). Until then listings are added by hand. [session]
24. Native growth screen (growth.tsx) with in-app mission UI; WebView covers it today. [session]
25. Team mode, agents expansion, global pricing/currency, multi-language, HasData replacement. [audit gated]
26. Paid plans can hide the "Made with AI Business" footer (needs renewals first). [audit add 2]

## STANDING — weekly, not code
27. Friday numbers: signups, activated, paying, MRR, replies per 100 touches. If under a third of signups activate, fix onboarding before adding traffic.
28. Run the five Supabase queries monthly; your numbers replace all guesses by day 14 of any campaign.
29. Daily ~90 min: 10 useful comments where customers ask for clients (no link), 5 DMs to engagers offering a live search, 1 real screen recording (30-45s), message every new signup within a day and every silent signup on day 3.
30. Log outreach counts in the Growth Mission report nightly; tomorrow's mission comes from evidence, not mood.

## FROM THE NINE VIDEOS (24 Nov 2026)
31. Double-sided product-value referral, separate from cash affiliate: referrer AND friend each get +10 leads / +20 AI uses or a free Starter month. Customers won't take cash to recommend to a friend. [Wardell]
32. Commission guardrails: 12-month duration cap, negative commission on refund, documented 60-day cookie window. Test tracking against our own checkout before recruiting. [Vlasyev]
33. Output-quality log: score every AI draft next to the prompt and inputs that produced it; fix the prompt weekly. Started manually in a spreadsheet. [Henry]
34. Public changelog + "you asked, we built it" messages to everyone who requested a fix (Precious, Samuel, Daniel). [Burr]
35. Replace feature-pitch outreach with pain diagnosis: what is it costing you, what happens if unfixed for 6 months, what have you tried. Show at most three packages. Track new quality connections weekly. [Leese]
36. Content collaboration, zero cash: two guest appearances or lead-magnet swaps per month with audiences of freelancers and agencies. [Wardell]
37. GATED: hand-off button in the app that passes a job to a listed provider, with the platform taking a slice - all four partnership models in one. Needs payments + commission first. [Wardell's SEO-tool story]

## AFFILIATE PROGRAM SPECIFICS (26 Nov 2026)
38. Affiliate page as a sales page: headline "Earn N33,750 per Business sale (50% of first payment)" - lead with the highest tier, not the cheapest. Add commission table, cookie window, payout date, and the kit download. [Martell, Shopify]
39. Document and enforce a 90-day cookie window and pick first-touch or last-touch attribution. Currently undocumented. [Martell, Rewardful]
40. Earnings-per-click proof: once 3 conversions exist, publish real EPC and partner earnings screenshots. Until then show the honest offer, not invented numbers. [Martell]
41. Tiered commission: base rate, bump after 5 paying referrals, bump after 20. Rewards partners who keep going. [Shopify]
42. Post-checkout recruit prompt: after a successful payment, offer "earn 50% by referring a colleague" with their code pre-filled. Cheapest recruiting placement we own. [Shopify]
43. Fraud: lock /api/affiliate/track-signup to the token (audit #5), one trial per user, block self-referral, flag repeated codes from one IP. [Rewardful]
44. Partner onboarding sequence: 3 messages (day 0 kit + link, day 3 first-post template, day 7 check-in) plus a monthly note sharing what top partners did. Sales kit endpoint already exists. [Martell]
45. Growth stacking rule: once a channel produces signups, keep it running weekly before adding a new one. Never swap channels. [Martell]
46. Two or three free launch directories in week 3, only after renewals ship. Not now. [launch-platforms short]

## REAL NUMBERS, 26 NOV 2026 (from Supabase)
47. Funnel: 44 signups, 15 reachable emails, 11 activated (25%), 2 checkout attempts, 3 trials, 0 paying, MRR N0. Signups ~1/week since late Oct. Activation under one-third: onboarding before traffic.
48. No payments table exists; money truth = subscriptions + activity.checkout_initiated. Retire audit query 3b.
49. Two parallel partner systems (affiliates vs partners/partner_withdrawals/partner_public). Pick one before renewals; retire the other.
50. Convert the 3 trials by hand this week (script 3); message silent signups daily (script 4). They are cheaper than any new channel.

## CLOSED 26 NOV 2026 (verified, not assumed)
- Audit #2 email: domain verified in Resend (DKIM/rsend/send all Verified), EMAIL_FROM live, sends reach strangers. Digest run: sent 7, failed 0.
- Audit add #3 daily digest: live, built on the real quiet-lead query; cron file shipped (GitHub secret pending).
- Audit add #4 followup_sent: logged on every real send tap.
- Audit #9 hosting: single backend 90n6 for /api, /a, /demo, /biz.
- Audit #5 partial: welcome-email guarded to known users and reports real send result.

## STRATEGY DECISIONS (28 Nov 2026)
51. Category claim is LIVE, not aspirational: remembers enquiries, flags quiet customers, drafts the follow-up, owner approves and sends. Verified: digest sent 7, cron success x5, working-hours delivery.
52. No feature-for-feature war with HubSpot/Zoho/Salesforce. Study only three: GoHighLevel (agency/reseller recurring), Intercom/Fin (assistant resolves, not answers), Apollo (prospect data quality).
53. Reputation work (Product Hunt, G2, Capterra, GetApp, TAAFT, founder visibility push) GATED behind 5 paying customers + 3 documented stories. Directories pour strangers into a product that must retain them first.
54. Original research GATED behind 100+ active businesses. With 15 accounts any published statistic would be manufactured.
55. Fourteen-day plan, one number: 2 messages today (Precious, Boubacary) -> 10 practitioner conversations -> 3 paying by day 14.
56. Three-year strategy gets written the week we reach 10 paying customers, not before.
57. Never auto-send. "AI execution" = drafts + human approval. Trust line stays on every surface.

## FROM THE FIRST REAL CHURN FEEDBACK (Boubacary, 28 Nov)
58. Outcome visibility, not activity counts: let the owner mark a lead "replied" / "won", and show "3 conversations started this week" instead of "16 actions". GATED until 3+ interviews confirm the same gap.
59. Lead-to-offer fit: Lead Finder returns local phone-first businesses; practitioners hunt global B2B on email/LinkedIn. Test in interviews whether the leads are the wrong kind or unreachable in their channel. Do not rebuild for n=1.
60. Against an 18-tool stack we are the 19th tool. Win by replacing three steps with one outcome, or by plugging into their stack. Decide after the ten interviews.

## AI BUSINESS 2027 DIRECTION (logged 29 Nov 2026, gated)
61. Vision kept as FUTURE: everyday companion + business memory + connected execution. UNLOCKS AT 10 PAYING CUSTOMERS, not before.
62. Taken now (cheap, reuses shipped code): in-app "Today" screen from digestFor() (rule-based, zero AI cost); account-aware assistant scoped to the user's own leads/invoices.
63. Refused now: general chatbot, idea generator for non-owners, seven-pillar nav, multi-model orchestration, 12-deliverable audit. Reason: free-tier AI burn with no revenue; solo-founder weeks are the scarce resource.
64. One-hour targeted audit instead of Phase 0: assistant count/context, history storage, AI cost per tier, mobile reach, dead tables.
65. Preservation register (verified this week): auth, Paystack verify+webhook, digest+hours cron, lead finder, follow-up drafts, invoices, bookings, partners kit, pricing truth. Nothing may break when the Today screen lands.

70. RULE: no whole-file rewrites of existing public pages. Inspect, then surgical edits. The 28 Nov landing rewrite lost SEO/FAQ/footer and had to be reverted.

## DECISIONS (Nov 30)
- Explee gaps (Competitor Watch, decision-maker links): NOT built. Backlog only.
- Affiliate: keep 50% first + 20% recurring until first 10 paying customers; then 25% recurring capped at 36 months. No lifetime promises yet.
- Auto-send: opt-in, OFF by default, official APIs only (WhatsApp Business API approved templates, email via SMTP/Resend, Telegram bot). NEVER personal WhatsApp or LinkedIn. Guardrails: per-channel revoke, quiet hours, rate limits, opt-out, audit log, kill switch, inbound-replies-only at first. Integrations via webhooks/Zapier before native OAuth.

## FEATURE REQUESTS (logged Dec 2, gated at 3 paying customers)
- Competitor Watch: map how crowded a niche is from Lead Finder results (market verdict line on lead cards)
- Decision-maker links per lead: inject LinkedIn/Google owner searches into Lead Finder result cards
- Auto-send opt-in: WhatsApp Business API only, email via SMTP/Resend, never personal WhatsApp/LinkedIn
- Connect other apps: webhooks/Zapier first, native OAuth later
- 2027 vision: everyday companion, memory, projects, execution — UNLOCKS AT 10 PAYING CUSTOMERS
- Conversational setup (Ada pattern, NO mascot): collapse welcome tour + Getting Started + Growth Mission into ONE 3-question path ending in first saved lead + first draft. Gated at 3 paying customers.
- Omnichannel inbox plugin: GATED. First slice = Gmail+Calendar official OAuth (opt-in) to detect replies. Then WhatsApp Business API, then Meta Graph. NEVER personal WhatsApp/LinkedIn DOM scraping. LinkedIn accepts/DMs not available officially.
- EVIDENCE (Dec 2, founder-as-user): Lead Finder LinkedIn button opens company PAGE not person; Page inbox rarely reaches founder. Mission niche repeats same niche weekly (no rotation). For Lagos agencies phone/WhatsApp > LinkedIn Page inbox.
- FIX SHIPPED: owner-links.js adds "Find the owner" + "LinkedIn people" per lead card (reuses decision-makers page, zero API).
- BACKLOG: Growth Mission niche rotation; Lead Finder owner-name enrichment v2 (needs endpoint).
- CONTENT ENGINE (Jan 2027, forever): see CONTENT_PLAN.md. Standing rule: propose one article per session, check existing first, improve /about.
- EVIDENCE (Dec 3, Moses Okoroafor / 247AIWorkforce Zapier post): inbound budget/urgency tiering + auto-extract intent/budget = real gaps. Follow-up-after-first-touch ALREADY SHIPPED - do not rebuild.
- BACKLOG: inbound enquiry routing + auto-organisation; webhook intake so external Zaps push leads (partner integration).
- RELATIONSHIP: Moses = partner/services lead. Comment, then DM after reply.
- Night Shift mission preset (finite, named days, finish line) - gated at 3 paying.
- Selar pillar-article engine: top 1-2 books by demand first, not 17.
- Book-from-articles pipeline: chapters as articles -> compile to Selar.
- COMPETITOR: porchvine.ai (warm LinkedIn leads every morning) - direct rival to morning brief + Lead Finder. Watch.
- Growth Mission LinkedIn preset: comment -> 2-3d -> connect -> 1-2d -> warm DM (validated by porchvine founder).
- Positioning: "supervised agent / agent with a human seatbelt" for the silence problem.
- GLOBAL DISCOVERY PROJECT (gated, free-first): Phase1 consistency+schema+og (now); Phase2 evidence (5-10 case studies from real users) THEN free directories (SaaSHub/AlternativeTo/ProductHunt); Phase3 honest comparisons (vs HubSpot/Zoho/Bitrix24 = angles 14-16); Phase4 monthly AI-visibility prompt tests logged. No paid directories before evidence. No fake reviews.
- Phase 1 DONE Dec 5: consistency wording, about og:image, SoftwareApplication schema, robots/sitemap verified, branded 1200x630 og-cover (94f8b2f). Phase 2 gated on real case studies.
- NORTH STAR (option C): assistant + workspace; memory spine; orchestrate models; six experiences (time-saver, task-saver, hustle-friend, money-helper, future-builder, company-builder) = ROADMAP, gated.
- WOW #1: notebook-photo -> customer list + drafted follow-ups. MANUAL test with 10 people first; build minimal only after 2+ pay/tell signals.
- AMBASSADORS: 20 trusted teachers/owners, free Pro + 60s demo.
- Reliability blockers (welcome email, payment upgrade) fixed BEFORE wow demo.
- Auto demo-video builder (tell it the video -> it lists needed assets -> generates from script): GATED; reuse existing Promo Video engine later.
- PARK (keep code, stop investing, hide from nav later): promo video, world celebrations, receptionist auto-answer, moments, six-experiences breadth.
- PROOF LOOP live: /proof.html + recovered-revenue + controllable memory. Next: wire nav link + recovered tile on dashboard; review prompt at moment of recovery.
- Fit-score v2 (Cynthia, SDR review): scoring must consider the USER'S offer/service, not only industry/location/web presence. Evidence-backed; build after 3-paying gate or as part of proof-loop polish.
- Done-for-you visibility service = premium upsell tier later (not separate company). Validate after 3 paying.
- Research (later): which visibility service outsources most / recurring demand / sellable without references / deliverable internationally; agency & freelancer packages/pricing.
- Durability: append-only lead history/audit; capture-once prefill (lead->proposal->invoice->booking); weekly digest email; service-job routing rules (quote/inspection/escalate).
- Lead Finder deeper novelty: query variation / area-splitting / HasData pagination for beyond-OSM inventory (after novelty fix proven).
- Salon test niche (NOT permanent): 20 established/premium salons; one-time presence-improvement first offer; track replies/problem-recognition/interest/ability-to-pay/sales. Four pillars: visibility/content/bookings/retention -> Health+Visibility/Moments/booking/follow-up+proof.
- Offer-aware pains: integrate /api/pain-angles into lead-finder auto-drafts (next).
- MOAT P0: lead_events append-only + relations + audit (SQL below). P1 learned voice from recovered-revenue. P2 permanent living links. P3 RLS+security page+no-train promise. P4 collective benchmarks. P5 team roles.
- AI code/site editor: POSSIBLE but NOT now as public sandboxed code-runner (security+cost+focus). Safe middle later (gated): site-brief -> template+AI one-page draft, static output, no user code execution (extends My Page). Meanwhile use v0/Bolt/Cursor ourselves for client delivery.
- Glow Atelier concept demo live at /glow-atelier/ (fictional, labelled); pitch asset for salon niche.
- Client-site modern checklist: sticky book/call/WhatsApp, click-to-call, prices, reviews, gallery, FAQ+LocalBusiness schema, fast mobile, analytics; AI-assisted enquiry widget (capture+draft+approve, NOT autonomous) gated.
- Differentiation ladder: no presence->create; present->audit+close gaps; then convert+remember (booking/reviews/follow-up/recovered report). Presence is commodity; outcome is the product.
- Glow v2 milestone 1 DONE in place: trust fixes (no testimonials, agency identity), logo, about/work/insights/faq/contact, 9 posts, GBP before/after, journey+retention, blog+1 full article. Next: 3 promo variations + 2 video storyboards as files; personalised per-client proposal swap.
- Client send sequence: intro + genuine observation -> ask permission -> send demo URL + portfolio PDF + one line what to look at -> mini-audit of their actual business. Never send bare URL cold.
- Glow photos: 8 legal images (hero + 6 services + work) into public/glow-atelier/assets/ then run wiring script. Sources: own shots / licensed stock / client-permissioned only.
- Get Listed engine v1 live (/get-listed.html): packet generator + tracked checklist (localStorage). v2: wire into every public business page (CTA "Get your business listed"), store status server-side via lead_events, add journalist/source monitoring (Featured/Qwoted free tiers) + competitor-backlink pitching cadence (2/week). Cadence: 5 directory submissions/week for ai-business itself.
- VERDICT getviralseo: free "bot" link 404 = lead magnet; real product is $496-$3890/mo agency doing manual directory listings + competitor pitching. Copy the SYSTEM not the bot; never spam-submit.
- Listing consent v1 live: opt-in card in bizpage editor (default OFF), /api/page-listing-optin get/post, /api/public-listed-pages, /listed.html hub, RLS public-read opted-only. v2: badge on /biz/ pages when opted; dynamic llms/sitemap entries per opted page; packet auto-fill from biz_pages fields.
- Tech Faculty lessons: 3-door onboarding; page-strength %; vetted badges; opt-in leaderboard; weekly payout day; position paper (Quiet Customer Index). TASK MARKETPLACE: demand-first (service catalog buy-side -> orders fund tasks -> vetted bench 5-10 -> QA -> weekly pay). No empty pool, no pay-for-joining.
- Content series calendar (1-2/day batched): cost guides (website, logo, social mgmt, SEO audit, video, photography); comparisons (Jiji vs Instagram; WhatsApp Business vs memory layer; ChatGPT vs AI Business follow-up); trust (fake task apps DONE, fake ranking promises, WhatsApp ban risks); how-tos per feature (booking, quiet flags, proposals, invoices, celebrations, offline).
- DECISION: B-first (business growth platform), A-later (ecosystem). Brother-approved staged plan; marketplace only after funded orders.
- AI-citation corroboration cadence: 5 directory submissions/week; 2 honest Quora/Reddit answers/week; pitch 3 Nigerian listicles/month; partner posts mentioning us; publish real proof numbers monthly; trust/security page next.
- Task engine v1: schema (talent_waitlist/tasks/task_claims/task_payouts) + endpoints + /tasks.html (honest empty board + waitlist + standards + levels). Funded-task rollout: first funder = a paying Fix/Grow client; unit economics Fix 50k -> talent 10k (lead list 2k/25, conversation 500/approved, engagement 200/proof); Grow 30k -> 8k/mo. Admin creates tasks via SQL with funded_by set. Bug-report + Naija-Bench-style consented dataset tasks later (separate opt-in, anonymised, never the user ledger).
- Research SKU (₦15,000 / 30 verified weak-GBP leads, 3-day) = first fundable task. Trigger: client pays -> insert tasks row with funded_by -> pilot 2-3 waitlist workers -> QA -> Friday payout -> expand only if repeat purchase.
-- later, when funded: insert into public.tasks (id,kind,title,brief,proof_standard,pay_ngn,places,funded_by,status) values ('RES-001','research','30 verified weak-GBP leads for <client>','<brief>','viewer sheet + same-day verification screenshots',2000,3,'<order_id>','open');
- DECISION reaffirmed: skip TF unpaid entry tasks; do SAL-02 exercise for OUR pipeline and keep the sheet as asset + outreach list.
- Auth weak-net v2: switch Supabase Confirm-signup template to {{ .Token }} (OTP code) + in-app verifyOtp UI so users never leave the app; set Supabase Auth Site URL + redirect allowlist to www.ai-business.com.ng (and vercel preview); shrink dashboard bundle / code-split later.
- Launch submission batches (5/week): W1 Crunchbase,F6S,AlternativeTo,SaaSHub,Toolify; W2 TAAFT,neilpatel-aitools,aidirectori,magicbox,althunt; W3 500tools,uneed,toolpilot,startuptfa,peerlist; W4 stackshare,brownbook,linkcentre,viesearch,activesearchresults; W5 betalist,microlaunch,productsboost,submitsaas,saasworthy; W6 foundrlist,fazier,tinystartups,another.directory,shipx; W7 goodfirms,devpost,hashnode-article,indiehackers,reddit-rSaaS(participate-first). Review platforms: claim now, reviews after first paying customers.
- GEO cadence (Forbes Dec-2026 validated): weekly manual AI-visibility audit (AI_VISIBILITY_LOG.md, 5 queries x 4 assistants + AI Overview); pitch sites AI already cites; refresh exact-match pages on gaps; no paid visibility tools until revenue covers them.
- GA: define key events sign_up / first_search / first_send so conversion is measurable (currently 0% because undefined). Landing / avg 33s: add above-fold instant-value CTA (free check / demo) to cut bounce.
- GSC: fix 404s from sitemap scan; add canonical to any duplicate-without-canonical; request indexing for wedge + new articles; lift position-18 pages via internal links + directory backlinks.
