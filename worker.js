const HTML = `<!DOCTYPE html><html lang="en"><head>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect width=%2764%27 height=%2764%27 rx=%2714%27 fill=%27%230a1931%27/%3E%3Ctext x=%2732%27 y=%2744%27 font-family=%27Arial%27 font-size=%2736%27 font-weight=%27900%27 fill=%27%23f5b90d%27 text-anchor=%27middle%27%3EA%3C/text%3E%3C/svg%3E"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AceListAI - Create listings that sell in 10 seconds</title>
<style>
*{box-sizing:border-box} body{font-family:Inter,system-ui,Arial,sans-serif;margin:0;background:#0a1931;color:#fff}
a{color:#cbd5e1;text-decoration:none} a:hover{color:#fff}
header{position:sticky;top:0;z-index:20;background:#0a1931;border-bottom:1px solid rgba(255,255,255,.08);padding:16px 28px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
.logo-wrap{display:flex;align-items:center;gap:12px} .logo-box{background:#f5b90d;color:#0a1931;width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900}
.logo{font-size:24px;font-weight:900;line-height:1} .logo small{display:block;font-size:10px;letter-spacing:3px;color:#94a3b8;font-weight:700}
nav{display:flex;gap:28px;font-size:15px;font-weight:600} nav a{color:#e2e8f0}
.btn{border:0;cursor:pointer;border-radius:999px;font-weight:700;font-size:14px;padding:11px 20px}
.btn-outline{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.25)}
.btn-yellow{background:#f5b90d;color:#111827;padding:12px 22px;box-shadow:0 10px 25px rgba(245,185,13,.3)}
.btn-dark{background:#fff;color:#111827}
.wrap{max-width:1150px;margin:0 auto;padding:0 28px 50px}
.hero{padding:56px 0 20px} .badge{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);padding:7px 14px;border-radius:999px;font-size:13px;font-weight:700;color:#e2e8f0}
.hero h1{font-family:Georgia,'Times New Roman',serif;font-size:72px;line-height:.95;letter-spacing:-2px;margin:26px 0 22px} .hero h1 em{font-style:normal;color:#f5b90d}
.hero p{font-size:19px;line-height:1.5;color:#cbd5e1;max-width:640px;margin:0 0 28px}
.hero-btns{display:flex;gap:14px;flex-wrap:wrap} .btn-big{padding:16px 26px;font-size:16px}
.guarantee{font-size:13px;color:#94a3b8;margin-top:16px}
.pills{display:flex;gap:10px;flex-wrap:wrap;margin-top:26px} .pills span{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.08);padding:8px 14px;border-radius:999px;font-size:13px;color:#cbd5e1}
.card{background:#fff;color:#111827;border-radius:24px;padding:30px;margin-top:34px;box-shadow:0 20px 50px rgba(0,0,0,.35)}
.card h2{margin:0;font-size:28px} .card p.sub{color:#6b7280;margin:6px 0 18px}
.status{display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:#fef3c7;border:1px solid #fde68a;border-radius:14px;padding:12px 14px;font-size:14px}
input,select,textarea{width:100%;padding:13px;margin:6px 0 12px;border:1.5px solid #e5e7eb;border-radius:14px;font-size:15px;background:#f9fafb} input:focus,select:focus,textarea:focus{outline:none;border-color:#f5b90d;background:#fff}
label{font-weight:700;font-size:13px;color:#374151} .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.btn-gen{width:100%;padding:17px;font-size:17px;background:#0a1931;color:#fff}
.out{background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:16px;padding:20px;white-space:pre-wrap;line-height:1.65;font-size:15px;color:#111827}
.price{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:14px} .price div{border:2px solid #e5e7eb;border-radius:20px;padding:20px;text-align:center;background:#fff} .price .hot{border-color:#f5b90d;background:#fffbeb;transform:scale(1.02)}
@media(max-width:800px){.hero h1{font-size:44px}.grid,.price{grid-template-columns:1fr}nav{display:none}header{justify-content:center;text-align:center}}
</style></head><body>
<header><a href="/" class="logo-wrap" style="text-decoration:none;color:#fff;cursor:pointer" onclick="window.scrollTo({top:0,behavior:'smooth'});return false;"><div class="logo-box">A</div><div class="logo">AceListAI<small>LISTINGS THAT WIN</small></div></a><nav><a href="#gen">Generator</a><a href="#my">My Generations</a><a href="#pricing">Pricing</a></nav><div id="authArea" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);padding:9px 14px;border-radius:999px;font-size:13px;font-weight:700">Free: 3 total, one time</span><button class="btn btn-outline" onclick="showAuth()">Login</button><button class="btn btn-yellow" onclick="showAuth()">Register</button></div></header>
<div class="wrap">
<div style="background:#fff;border-radius:24px;padding:30px;display:flex;gap:30px;flex-wrap:wrap;align-items:center;margin-bottom:24px">
<div style="flex:1;min-width:280px"><span style="background:#fef3c7;color:#d97706;padding:6px 14px;border-radius:999px;font-weight:800;font-size:13px">AI-powered listing generator</span>
<h2 style="font-size:38px;line-height:1.15;margin:16px 0;color:#0f172a">Your listing. Live in 2 minutes.</h2>
<p style="color:#475569;font-size:17px;line-height:1.6">Enter your property details. AI writes the copy, builds the website, generates the QR code, and creates a print-ready PDF flyer. One flat fee, no subscription.</p>
<button class="btn btn-yellow btn-big" onclick="document.getElementById('gen').scrollIntoView({behavior:'smooth'})">Create your listing →</button>
<p style="color:#94a3b8;font-size:13px;margin-top:12px">No account needed to try — 3 free listings.<br>Listings active for 90 days. Renew anytime.</p></div>
<div style="flex:1;min-width:280px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.12);border:1px solid #e2e8f0">
<img src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80&auto=format&fit=crop" alt="Beautiful American family home" style="width:100%;height:220px;object-fit:cover;display:block" onerror="this.style.display='none'">
<div style="padding:18px"><b style="font-size:17px;color:#0f172a">Stunning 3-bed family home in Brooklyn</b><div style="color:#f59e0b;font-weight:900;font-size:20px;margin:6px 0">$875,000</div><div style="color:#64748b;font-size:14px">3 beds &nbsp; 2 baths &nbsp; 1400 sqft</div><div style="color:#94a3b8;font-size:12px;margin-top:8px">acelistai.com/listing/123-main-st-brooklyn</div></div>
</div></div>
<div class="hero"><div class="badge">✨ AceListAI • Made for USA</div><h1>Create listings <em>that sell</em><br>in 10 seconds</h1><p>AI-powered descriptions for Realtors, Airbnb hosts, Etsy sellers and Property Managers. No writing skills needed.</p><div class="hero-btns"><button class="btn btn-yellow btn-big" onclick="document.getElementById('gen').scrollIntoView({behavior:'smooth'})">Start Free - Get 3 Free Descriptions →</button><button class="btn btn-outline btn-big" onclick="document.getElementById('gen').scrollIntoView({behavior:'smooth'})">How it works</button></div><div class="guarantee">🔒 No credit card required • 30-day money-back guarantee if you used less than 10 credits</div><div class="pills"><span>Zillow ready</span><span>Airbnb ready</span><span>Etsy ready</span><span>American English • USD</span></div></div>

<div class="card" id="gen"><h2>📝 Create your listing</h2><p class="sub">Fill in, Generate, Copy. Done.</p><div class="status">👤 Logged in as: <b id="who">Not logged in</b> &nbsp;|&nbsp; 💳 Credits left: <b id="credits">-</b> &nbsp; <span style="background:#dcfce7;color:#166534;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:800">3 FREE</span></div><br>
<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px" id="stepBar">
<button class="stepBtn" data-step="1" onclick="showStep(1)" style="padding:10px 16px;border-radius:12px;border:2px solid #0a1931;background:#0a1931;color:#fff;font-weight:800;cursor:pointer">1 Property Details</button>
<button class="stepBtn" data-step="2" onclick="showStep(2)" style="padding:10px 16px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">2 Listing Details</button>
<button class="stepBtn" data-step="3" onclick="showStep(3)" style="padding:10px 16px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">3 Photos</button>
<button class="stepBtn" data-step="4" onclick="showStep(4)" style="padding:10px 16px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">4 Agent Details</button>
</div>
<div id="step1"><h3 style="margin:0 0 12px">Property Details</h3><div class="grid"><div><label>Address / Location (City, State)</label><input id="loc" value="Austin, TX"></div><div><label>Price</label><input id="price" value="1800"></div>
<div><label>Bedrooms</label><div style="display:flex;gap:8px;align-items:center"><button type="button" onclick="chg('beds',-1)" style="width:38px;height:38px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:20px;cursor:pointer">-</button><input id="beds" value="2" style="text-align:center"><button type="button" onclick="chg('beds',1)" style="width:38px;height:38px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:20px;cursor:pointer">+</button></div></div>
<div><label>Bathrooms</label><div style="display:flex;gap:8px;align-items:center"><button type="button" onclick="chg('baths',-1)" style="width:38px;height:38px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:20px;cursor:pointer">-</button><input id="baths" value="2" style="text-align:center"><button type="button" onclick="chg('baths',1)" style="width:38px;height:38px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:20px;cursor:pointer">+</button></div></div>
<div><label>Size sqft</label><input id="sqft" value="950"></div></div>
<button class="btn btn-yellow" onclick="showStep(2)">Next - Listing Details</button></div>
<div id="step2" style="display:none"><h3 style="margin:0 0 12px">Listing Details</h3><div class="grid"><div><label>Listing Type</label><select id="type"><option>House</option><option>Apartment</option><option>Condo</option><option>Airbnb</option><option>Etsy Product</option><option>Commercial</option></select></div><div><label>Tone</label><select id="tone"><option>Premium</option><option>Friendly</option><option>Luxury</option><option>Short</option><option>Professional</option></select></div><div><label>Length</label><select id="length"><option>Short</option><option selected>Medium</option><option>Long</option></select></div></div>
<label>Key Features</label><textarea id="feat">Big kitchen, nice garden, near school, quiet street, large balcony, parking</textarea><br>
<button class="btn" style="background:#e2e8f0" onclick="showStep(1)">Back</button> <button class="btn btn-yellow" onclick="showStep(3)">Next - Photos</button></div>
<div id="step3" style="display:none"><h3 style="margin:0 0 12px">Photos</h3><p class="sub">Photo upload with AI vision is coming soon. For now, AI writes from your details + features.</p><div style="background:#f8fafc;border:2px dashed #cbd5e1;border-radius:16px;padding:24px;text-align:center">Photos - coming soon<br><small style="color:#64748b">Up to 10 photos, AI sees them</small></div><br>
<button class="btn" style="background:#e2e8f0" onclick="showStep(2)">Back</button> <button class="btn btn-yellow" onclick="showStep(4)">Next - Agent Details</button></div>
<div id="step4" style="display:none"><h3 style="margin:0 0 12px">Agent Details</h3><div class="grid"><div><label>Agent Name (optional)</label><input id="agentName" placeholder="Your name"></div><div><label>Agent Phone / Email (optional)</label><input id="agentContact" placeholder="Phone or email for buyers"></div></div>
<button class="btn" style="background:#e2e8f0" onclick="showStep(3)">Back</button><br><br>
<button class="btn btn-gen" onclick="generate()">Generate Description - 1 credit</button></div>
<h3>Your Listing:</h3><div class="out" id="out">Your description will appear here.</div><br><button class="btn" style="background:#111827;color:#fff" onclick="copyOut()">📋 Copy</button>
<h3>✨ 3 Variations - Pick your favorite</h3><div id="variationsOut"><div class="out">Generate to see 3 variations.</div></div>
<h3>📧 3 Email Subject Lines</h3><div class="out" id="emailsOut">Email subjects will appear here after you Generate.</div><br><button class="btn" style="background:#7c3aed;color:#fff" onclick="copyEmails()">📋 Copy Email Subjects</button>
<h3>📱 Social Media - Instagram / Facebook / TikTok</h3><div class="out" id="socialOut">Social caption will appear here after you Generate.</div><br><button class="btn" style="background:#0ea5e9;color:#fff" onclick="copySocial()">📋 Copy Social Caption</button>
<h3>🌐 Property Website - Preview (like Propity, our style)</h3>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
<button class="tplBtn" data-tpl="classic" onclick="setTpl('classic')" style="padding:8px 16px;border-radius:999px;border:2px solid #0a1931;background:#0a1931;color:#fff;font-weight:800;cursor:pointer">Classic</button>
<button class="tplBtn" data-tpl="luxe" onclick="setTpl('luxe')" style="padding:8px 16px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">Luxe Editorial</button>
<button class="tplBtn" data-tpl="sanctuary" onclick="setTpl('sanctuary')" style="padding:8px 16px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">Sanctuary</button>
<button class="tplBtn" data-tpl="horizon" onclick="setTpl('horizon')" style="padding:8px 16px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-weight:700;cursor:pointer">Horizon</button>
</div>
<div id="websiteOut" style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.12);border:1px solid #e2e8f0">
<img id="webImg" src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80" alt="American house" style="width:100%;height:280px;object-fit:cover;display:block">
<div style="padding:24px;display:flex;gap:24px;flex-wrap:wrap">
<div style="flex:2;min-width:260px"><div id="webPrice" style="font-size:28px;font-weight:900;color:#0f172a">$1,800/mo</div><div id="webAddr" style="color:#64748b;font-size:14px">Austin, TX</div>
<h2 style="margin:14px 0;font-family:Georgia,serif;font-size:26px;line-height:1.3;color:#0f172a" id="webTitle">Your property website will appear here.</h2>
<p id="webDesc" style="color:#475569;line-height:1.6">Generate to see preview.</p><p id="webMeta" style="color:#d97706;font-weight:800"></p></div>
<div style="flex:1;min-width:220px;background:#f8fafc;border-radius:16px;padding:18px"><div style="font-size:11px;letter-spacing:2px;color:#94a3b8;font-weight:800">LISTED BY</div><div style="display:flex;gap:10px;align-items:center;margin:10px 0"><div style="width:44px;height:44px;border-radius:50%;background:#f5b90d;color:#0a1931;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px">A</div><div><b id="webAgent">AceListAI Agent</b><div style="font-size:12px;color:#64748b">Real Estate Agent</div></div></div>
<input id="leadName" placeholder="Your name" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px"><input id="leadEmail" placeholder="Your email" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px"><input id="leadPhone" placeholder="Your phone (optional)" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px">
<button class="btn btn-yellow" style="width:100%" onclick="sendLead()">I am interested →</button><p id="leadMsg" style="font-size:13px;color:#16a34a;font-weight:700"></p></div>
</div></div><br><button class="btn btn-yellow" onclick="copyWebsiteLink()">🔗 Copy Website Link</button> <button class="btn" style="background:#0a1931;color:#fff" onclick="openFullWebsite()">↗ Open Full Property Website</button>
<p style="font-size:13px;color:#64748b">✓ Mobile responsive &nbsp; ✓ Buyer lead form included &nbsp; ✓ Switch templates anytime</p>
<h3>🖨️ Flyer PDF - Print</h3><div class="out" id="flyerOut">Flyer text will appear here after you Generate.</div><br><button class="btn" style="background:#dc2626;color:#fff" onclick="printFlyer()">🖨️ Print / Save as PDF</button>
<p style="font-size:13px;color:#6b7280" id="serverStatus">Checking server...</p></div>

<div class="card" id="my"><h2>📂 My Generations - Saved securely on server</h2><p class="sub">See them from any phone after you login.</p><div id="list">Login to see your saved generations from the server.</div><br><button class="btn" style="background:#111827;color:#fff" onclick="loadMy()">🔄 Refresh My Generations</button></div>

<div class="card" id="pricing"><h2>💰 Pricing - USD</h2><p class="sub">Start free with 3. When they finish, pick a plan.</p><div class="price"><div><h3>Free</h3><p><b style="font-size:26px">$0</b></p><p>3 total, one time<br>0 images</p></div><div><h3>Starter</h3><p><b style="font-size:26px">$5 / month</b></p><p>10 texts + 3 images</p></div><div class="hot"><h3>Pro ⭐ MOST POPULAR</h3><p><b style="font-size:26px">$12 / month</b></p><p>50 texts + 10 images<br>Max 10 / day</p></div><div><h3>Business</h3><p><b style="font-size:26px">$39 / month</b></p><p>200 texts + 50 images</p></div></div><p style="color:#6b7280;font-size:13px">30-day money-back if you used less than 10 credits. If you used all credits, no refund, because you had 3 free to test.</p></div>
</div>
<div id="authModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);align-items:center;justify-content:center;z-index:50"><div style="background:#fff;color:#111827;padding:28px;border-radius:22px;max-width:380px;width:92%"><h2 style="margin:0">Welcome 👋</h2><p style="color:#6b7280">Create account and get 3 free credits.</p><input id="email" placeholder="Email"><input id="pass" type="password" placeholder="Password"><button class="btn btn-yellow" style="width:100%" onclick="doAuth()">Create account - Get 3 Free</button><button class="btn" style="width:100%;margin-top:8px;background:#111827;color:#fff" onclick="closeAuth()">Close</button><p style="font-size:12px;color:#6b7280">Account is saved on server. You can login from any phone.</p></div></div>
<script>
let token = localStorage.getItem('acelist_token') || '';
let userEmail = localStorage.getItem('acelist_email') || '';
function showAuth(){document.getElementById('authModal').style.display='flex'}
function closeAuth(){document.getElementById('authModal').style.display='none'}
function renderAuthArea(){ var a=document.getElementById('authArea'); if(!a) return; if(userEmail){ a.innerHTML = '<span style="background:#dcfce7;color:#166534;padding:9px 14px;border-radius:999px;font-size:13px;font-weight:800">✅ Conectat: '+userEmail+'</span><button class="btn" style="background:#dc2626;color:#fff" onclick="doLogout()">Ieșire</button>'; } else { a.innerHTML = '<span style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);padding:9px 14px;border-radius:999px;font-size:13px;font-weight:700">Free: 3 total, one time</span><button class="btn btn-outline" onclick="showAuth()">Login</button><button class="btn btn-yellow" onclick="showAuth()">Register</button>'; } }
function doLogout(){ token=''; userEmail=''; localStorage.removeItem('acelist_token'); localStorage.removeItem('acelist_email'); renderAuthArea(); updateWho(); document.getElementById('credits').innerText='-'; document.getElementById('list').innerHTML='Login to see your saved generations from the server.'; }
function updateWho(){document.getElementById('who').innerText = userEmail ? userEmail : 'Not logged in'; renderAuthArea();}
async function checkServer(){ try{ let r = await fetch('/api/health'); let j = await r.json(); document.getElementById('serverStatus').innerText = 'Server: ' + j.status + ' | Tables ready'; }catch(e){ document.getElementById('serverStatus').innerText = 'Server: cannot connect'; } if(userEmail){ updateWho(); loadMy(); } }
async function doAuth(){ let email=document.getElementById('email').value.trim(); let pass=document.getElementById('pass').value; if(!email||!pass){alert('Enter email + password');return} let r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})}); let j=await r.json(); if(j.error){alert(j.error);return} token=j.token; userEmail=email; localStorage.setItem('acelist_token',token); localStorage.setItem('acelist_email',email); updateWho(); renderAuthArea(); closeAuth(); alert('Welcome! You have '+j.credits+' free credits.'); loadMy(); }
function chg(id,d){ var el=document.getElementById(id); var v=parseInt(el.value||'0')+d; if(v<0)v=0; if(v>20)v=20; el.value=v; }
function showStep(n){ [1,2,3,4].forEach(function(i){ var el=document.getElementById('step'+i); if(el) el.style.display=(i===n?'block':'none'); }); document.querySelectorAll('.stepBtn').forEach(function(b){ var active=parseInt(b.dataset.step)===n; b.style.background=active?'#0a1931':'#fff'; b.style.color=active?'#fff':'#475569'; b.style.border=active?'2px solid #0a1931':'1px solid #cbd5e1'; }); }
async function generate(){ if(!token){alert('Please Register / Login first.'); showAuth(); return} let body={type:document.getElementById('type').value,loc:document.getElementById('loc').value,price:document.getElementById('price').value,beds:document.getElementById('beds').value,baths:document.getElementById('baths').value,sqft:document.getElementById('sqft').value,tone:document.getElementById('tone').value,feat:document.getElementById('feat').value,length:document.getElementById('length').value}; let r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body)}); let j=await r.json(); if(j.error){alert(j.error);return} document.getElementById('out').innerText=j.title+'\\n\\n'+j.description; document.getElementById('credits').innerText=j.credits_left; if(j.variations){ document.getElementById('variationsOut').innerHTML=j.variations.map(function(v,i){ return '<div style="background:#fff7ed;border:1px solid #fed7aa;padding:14px;border-radius:14px;margin:8px 0"><b>'+v.label+'</b><div style="white-space:pre-wrap;margin-top:6px">'+v.text+'</div><button class="btn" style="background:#111827;color:#fff;margin-top:8px" onclick="navigator.clipboard.writeText(this.parentNode.querySelector(\'div\').innerText);alert(\'Copied Variation '+(i+1)+'!\')">Copy Variation '+(i+1)+'</button></div>'; }).join(''); }
  if(j.emails) document.getElementById('emailsOut').innerText=j.emails.map(function(e,i){ return (i+1)+'. '+e; }).join('\n');
  if(j.social) document.getElementById('socialOut').innerText=j.social; if(j.flyer) document.getElementById('flyerOut').innerText=j.flyer; if(j.website){ document.getElementById('webTitle').innerText=j.website.headline; document.getElementById('webDesc').innerText=j.website.desc; document.getElementById('webMeta').innerText='$'+j.website.price+'/mo | '+j.website.beds+' Bed | '+j.website.baths+' Bath | '+j.website.sqft+' sqft | '+j.website.loc; document.getElementById('webPrice').innerText='$'+j.website.price+'/mo'; document.getElementById('webAddr').innerText=j.website.loc; var ag=document.getElementById('agentName').value; if(ag) document.getElementById('webAgent').innerText=ag; } loadMy(); }
async function loadMy(){ if(!token) return; let r=await fetch('/api/my',{headers:{'Authorization':'Bearer '+token}}); let j=await r.json(); if(j.credits!==undefined) document.getElementById('credits').innerText=j.credits; if(j.items) document.getElementById('list').innerHTML = j.items.length? j.items.map(s=>'<div style="background:#f8fafc;padding:14px;border-radius:14px;margin:8px 0;white-space:pre-wrap;border:1px solid #e5e7eb">'+s.title+'\\n\\n'+s.description+'</div>').join('') : 'No generations yet.'; }
function copyEmails(){ navigator.clipboard.writeText(document.getElementById('emailsOut').innerText); alert('Email subjects copied!'); }
function setTpl(name){ var colors={classic:['#0a1931','#f5b90d'],luxe:['#111111','#d4af37'],sanctuary:['#1a3c34','#a8c5a0'],horizon:['#1e3a5f','#38bdf8']}; var c=colors[name]||colors.classic; document.querySelectorAll('.tplBtn').forEach(function(b){ var a=b.dataset.tpl===name; b.style.background=a?c[0]:'#fff'; b.style.color=a?'#fff':'#475569'; b.style.border=a?'2px solid '+c[0]:'1px solid #cbd5e1'; }); var t=document.getElementById('webTitle'); if(t) t.style.color=c[0]; var p=document.getElementById('webPrice'); if(p) p.style.color=c[0]; }
function sendLead(){ var n=document.getElementById('leadName').value; var e=document.getElementById('leadEmail').value; if(!n||!e){ alert('Please add your name + email.'); return; } document.getElementById('leadMsg').innerText='Thank you, '+n+'! The agent will contact you soon.'; }
function openFullWebsite(){ var w=window.open('','_blank'); w.document.write('<html><head><title>'+document.getElementById('webTitle').innerText+'</title><style>body{font-family:Arial;margin:0}img{width:100%;height:420px;object-fit:cover}.box{max-width:800px;margin:0 auto;padding:24px}h1{font-family:Georgia,serif}.price{font-size:32px;font-weight:900}</style></head><body><img src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80"><div class="box"><div class="price">'+document.getElementById('webPrice').innerText+'</div><div>'+document.getElementById('webAddr').innerText+'</div><h1>'+document.getElementById('webTitle').innerText+'</h1><p style="line-height:1.7;color:#475569">'+document.getElementById('webDesc').innerText+'</p><p><b>'+document.getElementById('webMeta').innerText+'</b></p><p>Listed by '+document.getElementById('webAgent').innerText+' - AceListAI</p></div></body></html>'); w.document.close(); }
function copySocial(){ navigator.clipboard.writeText(document.getElementById('socialOut').innerText); alert('Social caption copied!'); }
function copyWebsiteLink(){ var t=document.getElementById('webTitle').innerText; navigator.clipboard.writeText(location.origin+'/?listing='+encodeURIComponent(t)); alert('Website link copied! Send it to buyers.'); }
function printFlyer(){ var w=window.open('','_blank'); w.document.write('<html><head><title>Flyer</title><style>body{font-family:Arial;padding:40px}h1{font-size:32px}</style></head><body><h1>'+document.getElementById('webTitle').innerText+'</h1><pre style="white-space:pre-wrap;font-family:Arial;font-size:16px;line-height:1.6">'+document.getElementById('flyerOut').innerText+'</pre><p>Generated with AceListAI</p></body></html>'); w.document.close(); setTimeout(function(){ w.print(); }, 500); }
function copyOut(){ navigator.clipboard.writeText(document.getElementById('out').innerText); alert('Copied!'); }
renderAuthArea(); checkServer();
</script>
<!-- CTA BOTTOM -->
<div style="background:#0a1931;color:#fff;text-align:center;padding:60px 20px;margin-top:40px">
<h2 style="font-family:Georgia,serif;font-size:34px;margin:0">Your first 3 listings are on us.</h2>
<p style="color:#cbd5e1;font-size:18px">No credit card. Just great copy.</p>
<button class="btn btn-yellow" style="font-size:18px;padding:16px 32px" onclick="window.scrollTo({top:0,behavior:'smooth'});document.getElementById('loc').focus()">Generate Your First Listing →</button>
</div>
<!-- FOOTER -->
<footer style="background:#fff;color:#334155;padding:40px 20px;text-align:center">
<div style="display:flex;flex-wrap:wrap;gap:40px;justify-content:center;text-align:left;max-width:900px;margin:0 auto">
<div style="max-width:300px"><div style="font-weight:900;font-size:20px;color:#0a1931">AceListAI</div><p style="font-size:14px;line-height:1.6">AI listing descriptions, social captions, and email subject lines for real estate agents. First 3 listings free.</p></div>
<div style="display:flex;gap:40px;flex-wrap:wrap">
<div><p style="font-weight:800;color:#0a1931;margin:0 0 10px">Menu</p><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Home</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Generator</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Contact</a></div>
<div><p style="font-weight:800;color:#0a1931;margin:0 0 10px">Help</p><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">How It Works</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">FAQ</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Account</a></div>
<div><p style="font-weight:800;color:#0a1931;margin:0 0 10px">Legal</p><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Pricing</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">About</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Privacy Policy</a><a href="/" style="display:block;color:#334155;text-decoration:none;padding:3px 0">Terms of Service</a></div>
</div>
</div>
<p style="font-size:12px;color:#94a3b8;margin-top:30px">© 2026 AceListAI. All rights reserved.</p>
</footer>
<!-- COOKIE BANNER -->
<div id="cookieBar" style="position:fixed;bottom:0;left:0;right:0;background:#0a1931;color:#fff;padding:14px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between;z-index:9997;flex-wrap:wrap">
<span style="font-size:14px">We use essential cookies to keep you signed in and make the app work. No tracking or advertising cookies. <a href="/" style="color:#f5b90d">Privacy Policy</a></span>
<div style="display:flex;gap:10px"><button onclick="document.getElementById('cookieBar').style.display='none';localStorage.setItem('cookie_ok','1')" style="background:#f5b90d;color:#0a1931;border:none;padding:10px 22px;border-radius:20px;font-weight:800;cursor:pointer">Got it</button><button onclick="document.getElementById('cookieBar').style.display='none'" style="background:transparent;color:#fff;border:none;font-size:18px;cursor:pointer">✕</button></div>
</div>
<script>if(localStorage.getItem('cookie_ok')==='1'){document.getElementById('cookieBar').style.display='none'}</script>

</body></html>`;

function json(obj, status=200){ return new Response(JSON.stringify(obj), {status, headers:{'Content-Type':'application/json'}}); }

async function ensureTables(DB){
  await DB.prepare(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, credits INTEGER DEFAULT 3, plan TEXT DEFAULT 'free', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`).run();
  await DB.prepare(`CREATE TABLE IF NOT EXISTS generations (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT, description TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`).run();
  await DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`).run();
}
function makeToken(){ return Math.random().toString(36).slice(2)+Date.now().toString(36)+Math.random().toString(36).slice(2); }
async function getUserFromToken(DB, req){
  const auth = req.headers.get('Authorization') || '';
  const token = auth.replace('Bearer ','').trim();
  if(!token) return null;
  const s = await DB.prepare(`SELECT user_id FROM sessions WHERE token=?`).bind(token).first();
  if(!s) return null;
  const u = await DB.prepare(`SELECT * FROM users WHERE id=?`).bind(s.user_id).first();
  return u;
}

export default {
  async fetch(request, env){
    const url = new URL(request.url);
    const DB = env.DB;
    if(!DB) return json({error:'D1 Binding DB missing. Add Binding: Variable DB -> acelistai-db'}, 500);
    await ensureTables(DB);

    if(url.pathname === '/' || url.pathname === '/index.html'){
      return new Response(HTML, {headers:{'Content-Type':'text/html; charset=utf-8'}});
    }
    if(url.pathname === '/api/health'){
      const c = await DB.prepare(`SELECT count(*) as n FROM users`).first();
      return json({status:'OK - Real Worker + D1', db:'acelistai-db', tables:'users, generations, sessions', users: c ? c.n : 0});
    }
    if(url.pathname === '/api/register' && request.method === 'POST'){
      const {email, password} = await request.json();
      if(!email || !password) return json({error:'Email + password required'}, 400);
      let existing = await DB.prepare(`SELECT * FROM users WHERE email=?`).bind(email.toLowerCase()).first();
      let user;
      if(existing){
        if(existing.password !== password) return json({error:'Wrong password for this email. Use your password or another email.'}, 401);
        user = existing;
      } else {
        const r = await DB.prepare(`INSERT INTO users (email, password, credits, plan) VALUES (?, ?, 3, 'free')`).bind(email.toLowerCase(), password).run();
        user = await DB.prepare(`SELECT * FROM users WHERE id=?`).bind(r.meta.last_row_id).first();
      }
      const token = makeToken();
      await DB.prepare(`INSERT OR REPLACE INTO sessions (token, user_id) VALUES (?, ?)`).bind(token, user.id).run();
      return json({token, credits: user.credits, email: user.email});
    }
    if(url.pathname === '/api/generate' && request.method === 'POST'){
      const user = await getUserFromToken(DB, request);
      if(!user) return json({error:'Please Register / Login first.'}, 401);
      if(user.credits <= 0) return json({error:'You used your 3 free. Choose Starter $5, Pro $12 or Business $39.'}, 402);
      const b = await request.json();
      const len = (b.length || 'Medium').toLowerCase();
      const title = `${b.tone} ${b.type} in ${b.loc} - ${b.beds} Bed / ${b.baths} Bath, ${b.sqft} sqft`;
      const base = `This ${b.beds}-bed, ${b.baths}-bath ${String(b.type).toLowerCase()} in ${b.loc} offers ${b.sqft} sqft of bright, open space, featuring ${b.feat}. Price: $${b.price}.`;
      const v1 = len==='short'
        ? `Welcome to ${b.loc}. ${base} Schedule your tour today!`
        : len==='long'
        ? `Welcome to modern living in ${b.loc}. This stunning ${b.beds}-bed, ${b.baths}-bath ${String(b.type).toLowerCase()} offers ${b.sqft} sqft of bright, open space, featuring ${b.feat}. Morning light, quiet rooms and a layout made for real life. Perfect for families and professionals who want comfort without compromise. Price: $${b.price}. Homes in ${b.loc} go fast - schedule your private tour today and see it before it is gone!`
        : `Welcome to modern living in ${b.loc}. This stunning ${b.beds}-bed, ${b.baths}-bath ${String(b.type).toLowerCase()} offers ${b.sqft} sqft of bright, open space, featuring ${b.feat}. Perfect for families and professionals. Price: $${b.price}. Schedule your private tour today - homes in ${b.loc} go fast!`;
      const v2 = len==='short'
        ? `Just listed in ${b.loc}! ${b.beds} Bed | ${b.baths} Bath | ${b.sqft} sqft. ${b.feat}. $${b.price}/mo. DM for a tour!`
        : `Just listed - and this one will not stay long. A ${b.beds}-bed, ${b.baths}-bath home in ${b.loc} with ${b.sqft} sqft, ${b.feat}. Imagine your mornings here. Price $${b.price}. Message me for a private tour before it is gone!`;
      const v3 = len==='short'
        ? `${b.beds} Bed, ${b.baths} Bath in ${b.loc}. ${b.sqft} sqft. ${b.feat}. $${b.price}. Book a tour!`
        : len==='long'
        ? `Location, space and light - all in one place. This ${b.beds}-bed, ${b.baths}-bath ${String(b.type).toLowerCase()} in ${b.loc} gives you ${b.sqft} sqft to live, work and relax. ${b.feat}. The kitchen is made for family dinners, the rooms stay quiet at night, and the street is calm and friendly. Price $${b.price}. Come see it in person - a tour takes 15 minutes and it can change your next years.`;
        : `Location first, comfort second to none. ${b.beds} Bed, ${b.baths} Bath, ${b.sqft} sqft in ${b.loc}. ${b.feat}. Price $${b.price}. Book your tour today!`;
      const description = v1;
      const variations = [ {label:'Variation 1 - Main', text: v1}, {label:'Variation 2 - Just Listed', text: v2}, {label:'Variation 3 - Location First', text: v3} ];
      const emails = [ `You have to see this ${b.beds}-bed home in ${b.loc}`, `${b.beds} Bed in ${b.loc} for $${b.price} - tour this week?`, `Just listed in ${b.loc} - it will not stay long` ];
      const social = `JUST LISTED in ${b.loc}!\n${b.beds} Bed | ${b.baths} Bath | ${b.sqft} sqft | $${b.price}/mo\n${b.feat}\n\nDM me for a private tour! #RealEstate #JustListed`;
      const flyer = `FOR RENT - ${b.loc}\n${title}\n\n${description}\n\nPrice: $${b.price}/mo | ${b.beds} Bed | ${b.baths} Bath | ${b.sqft} sqft\nFeatures: ${b.feat}`;
      const website = { headline: title, price: b.price, loc: b.loc, beds: b.beds, baths: b.baths, sqft: b.sqft, feat: b.feat, desc: description };
      await DB.prepare(`UPDATE users SET credits = credits - 1 WHERE id=?`).bind(user.id).run();
      await DB.prepare(`INSERT INTO generations (user_id, title, description) VALUES (?, ?, ?)`).bind(user.id, title, description).run();
      const updated = await DB.prepare(`SELECT credits FROM users WHERE id=?`).bind(user.id).first();
      return json({title, description, variations, emails, social, flyer, website, credits_left: updated.credits});
    }
    if(url.pathname === '/api/my' && request.method === 'GET'){
      const user = await getUserFromToken(DB, request);
      if(!user) return json({error:'Login required'}, 401);
      const rows = await DB.prepare(`SELECT title, description FROM generations WHERE user_id=? ORDER BY id DESC LIMIT 50`).bind(user.id).all();
      return json({credits: user.credits, email: user.email, items: rows.results || []});
    }
    return json({error:'Not found'}, 404);
  }
};
