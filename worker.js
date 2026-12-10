// Ace Listo - Cloudflare Worker (security-hardened)
// Existing D1 tables: users, sessions, generations
// Created automatically: signup_ips, password_resets, login_attempts, anon_usage
// Optional environment variables / secrets:
//   RESEND_API_KEY + MAIL_FROM  -> enables "Forgot password" emails
//   SITE_URL                    -> e.g. https://you// Ace Listo - Cloudflare Worker (security-hardened)
// Existing D1 tables: users, sessions, generations
// Created automatically: signup_ips, password_resets, login_attempts, anon_usage
// Optional environment variables / secrets:
//   RESEND_API_KEY + MAIL_FROM  -> enables "Forgot password" emails
//   SITE_URL                    -> e.g. https://yourdomain.com (used in reset links)
//   PBKDF2_ITERATIONS           -> default 100000 (maximum allowed on Workers)
const PLANS = { free:{texts:3,images:0}, starter:{texts:10,images:3}, pro:{texts:50,images:10}, business:{texts:200,images:50} };
const SESSION_DAYS = 30;
const MAX_BODY = 20000;
const WINDOW_15M = 15*60*1000;
const SEC_HEADERS = {
 "X-Content-Type-Options":"nosniff",
 "X-Frame-Options":"DENY",
 "Referrer-Policy":"strict-origin-when-cross-origin",
 "Permissions-Policy":"camera=(), microphone=(), geolocation=()",
 "Strict-Transport-Security":"max-age=31536000; includeSubDomains",
 "Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.unsplash.com https://*.qrserver.com; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

const TYPES = ["House","Apartment","Condo","Airbnb","Etsy / Product"];
const TONES = ["Warm & Family","Luxury","Modern","Cozy"];
const LENGTHS = ["Short","Medium","Long"];
let tablesReady = false;

export default {
 async fetch(req, env){
  const url = new URL(req.url);
  const DB = env.DB;
  const path = url.pathname;
  const POST = req.method === "POST";

  // ---- static pages ----
  if(!path.startsWith("/api/")){
   if(path==="/sitemap.xml"){ const sm=`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url.origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>`; return new Response(sm,{headers:{"Content-Type":"application/xml","X-Content-Type-Options":"nosniff"}}); }
   if(path==="/robots.txt"){ return new Response("User-agent: *\nAllow: /\nSitemap: "+url.origin+"/sitemap.xml",{headers:{"Content-Type":"text/plain","X-Content-Type-Options":"nosniff"}}); }
   return new Response(HTML,{headers:{...SEC_HEADERS,"Content-Type":"text/html; charset=utf-8"}});
  }

  // ---- API: CSRF protection (browsers always send Origin on cross-site POSTs) ----
  if(req.method!=="GET" && req.method!=="HEAD"){ const o=req.headers.get("Origin"); if(o && o!==url.origin) return j({error:"Forbidden"},403); }

  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const getCookie = () => { const c=req.headers.get("cookie")||""; const m=c.match(/(?:^|;\s*)session=([^;]+)/); return m?decodeURIComponent(m[1]):null; };
  const getUser = async () => { const tok=getCookie(); if(!tok) return null; const s=await DB.prepare("SELECT u.id,u.email,u.plan,u.credits FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created_at>=datetime('now','-"+SESSION_DAYS+" days')").bind(await sha(tok)).first(); return s||null; };

  try{
   await ensureTables(DB);

   if(path==="/api/me"){ const u=await getUser(); return j({user:u||null}); }

   if(path==="/api/register" && POST){
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const email=normEmail(b.email); const pw=String(b.password||"");
    if(!email||!pw) return j({error:"Email and password are required"},400);
    if(!validEmail(email)) return j({error:"Please enter a valid email address."},400);
    if(pw.length<8||pw.length>200) return j({error:"Password must be between 8 and 200 characters."},400);
    const ex=await DB.prepare("SELECT id FROM users WHERE lower(email)=?").bind(email).first(); if(ex) return j({error:"Email already in use"},400);
    const cnt=await DB.prepare("SELECT COUNT(*) as c FROM signup_ips WHERE ip=?").bind(ip).first();
    if(cnt && cnt.c>=1) return j({error:"An account has already been created from this IP / WiFi network. Please use your existing account."},403);
    const ins=await DB.prepare("INSERT INTO users(email,password,plan,credits) VALUES(?,?,?,?)").bind(email,await hashPassword(pw,env),"free",3).run();
    const uid=ins.meta.last_row_id;
    await DB.prepare("INSERT INTO signup_ips(ip,email,created_at) VALUES(?,?,datetime('now'))").bind(ip,email).run();
    const tok=await createSession(DB,uid);
    return j({ok:true},200,{"Set-Cookie":sessionCookie(tok)});
   }

   if(path==="/api/login" && POST){
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const email=normEmail(b.email); const pw=String(b.password||"");
    const k1="login|"+ip+"|"+email, k2="login|"+email, k3="loginip|"+ip;
    if(await countAttempts(DB,k1,WINDOW_15M)>=5 || await countAttempts(DB,k2,WINDOW_15M)>=20 || await countAttempts(DB,k3,WINDOW_15M)>=40) return j({error:"Too many attempts. Please try again in 15 minutes."},429);
    const u=(email && pw.length<=200) ? await DB.prepare("SELECT id,password FROM users WHERE lower(email)=?").bind(email).first() : null;
    let ok=false;
    if(u){ ok=await verifyPassword(pw,u.password,env); }
    else { await pbkdf2(pw.slice(0,200),new Uint8Array(16),iterations(env)); } // same work for unknown emails
    if(!ok){
     await DB.prepare("DELETE FROM login_attempts WHERE ts<?").bind(Date.now()-86400000).run();
     for(const k of [k1,k2,k3]) await addAttempt(DB,k);
     return j({error:"Incorrect email or password"},400);
    }
    if(!String(u.password).startsWith("pbkdf2$")) await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(pw,env),u.id).run(); // upgrade old hashes
    await DB.prepare("DELETE FROM login_attempts WHERE key=?").bind(k1).run();
    await DB.prepare("DELETE FROM sessions WHERE created_at<datetime('now','-"+SESSION_DAYS+" days')").run();
    const tok=await createSession(DB,u.id);
    return j({ok:true},200,{"Set-Cookie":sessionCookie(tok)});
   }

   if(path==="/api/logout" && POST){
    const tok=getCookie(); if(tok) await DB.prepare("DELETE FROM sessions WHERE token=?").bind(await sha(tok)).run();
    return j({ok:true},200,{"Set-Cookie":"session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"});
   }

   if(path==="/api/forgot" && POST){
    // Always answers the same way, so nobody can use it to find out which emails have accounts.
    if(!env.RESEND_API_KEY || !env.MAIL_FROM) return j({error:"Password reset by email is not set up yet. Please contact support."},503);
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    if(await countAttempts(DB,"forgot|"+ip,3600000)>=10) return j({error:"Too many requests. Please try again later."},429);
    await addAttempt(DB,"forgot|"+ip);
    const email=normEmail(b.email);
    const u=email ? await DB.prepare("SELECT id,email FROM users WHERE lower(email)=?").bind(email).first() : null;
    if(u){
     const recent=await DB.prepare("SELECT COUNT(*) as c FROM password_resets WHERE user_id=? AND created_at>?").bind(u.id,Date.now()-3600000).first();
     if(!recent || recent.c<3){
      const token=randomHex(32);
      await DB.prepare("INSERT INTO password_resets(token_hash,user_id,expires_at,used,created_at) VALUES(?,?,?,0,?)").bind(await sha(token),u.id,Date.now()+3600000,Date.now()).run();
      const base=(env.SITE_URL||url.origin).replace(/\/+$/,"");
      await sendResetEmail(env,u.email,base+"/#reset="+token);
     }
    }
    return j({ok:true});
   }

   if(path==="/api/reset" && POST){
    // Only works with the secret token that was emailed to the account owner.
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const token=String(b.token||""); const pw=String(b.password||"");
    const bad=()=>j({error:"This reset link is invalid or has expired. Please request a new one."},400);
    if(!/^[a-f0-9]{64}$/.test(token)) return bad();
    if(pw.length<8||pw.length>200) return j({error:"The new password must be between 8 and 200 characters."},400);
    const row=await DB.prepare("SELECT token_hash,user_id,expires_at,used FROM password_resets WHERE token_hash=?").bind(await sha(token)).first();
    if(!row || row.used || row.expires_at<Date.now()) return bad();
    const mark=await DB.prepare("UPDATE password_resets SET used=1 WHERE token_hash=? AND used=0").bind(row.token_hash).run();
    if(!mark.meta || mark.meta.changes!==1) return bad();
    await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(pw,env),row.user_id).run();
    await DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(row.user_id).run();
    return j({ok:true});
   }

   if(path==="/api/change-password" && POST){
    // Only a logged-in user who also knows the current password can change it.
    const user=await getUser(); if(!user) return j({error:"Please log in first."},401);
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const oldPw=String(b.oldPassword||""); const np=String(b.newPassword||"");
    if(np.length<8||np.length>200) return j({error:"The new password must be between 8 and 200 characters."},400);
    if(await countAttempts(DB,"chpw|"+user.id,WINDOW_15M)>=5) return j({error:"Too many attempts. Please try again in 15 minutes."},429);
    const row=await DB.prepare("SELECT password FROM users WHERE id=?").bind(user.id).first();
    if(!row || oldPw.length>200 || !(await verifyPassword(oldPw,row.password,env))){ await addAttempt(DB,"chpw|"+user.id); return j({error:"Your current password is incorrect."},403); }
    await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(np,env),user.id).run();
    await DB.prepare("DELETE FROM sessions WHERE user_id=? AND token<>?").bind(user.id,await sha(getCookie())).run();
    return j({ok:true});
   }

   if(path==="/api/generate" && POST){
    const raw=await readJson(req); if(!raw) return j({error:"Invalid request"},400);
    const b=cleanListingInput(raw);
    const user=await getUser();
    let creditsLeft;
    if(user){
     const cnt=await DB.prepare("SELECT COUNT(*) as c FROM generations WHERE user_id=? AND created_at >= date('now')").bind(user.id).first();
     if(cnt && cnt.c>=10) return j({error:"You have already created 10 listings today. Please come back tomorrow."},429);
     // atomic: two parallel requests can never spend the same credit
     const r=await DB.prepare("UPDATE users SET credits=credits-1 WHERE id=? AND credits>0").bind(user.id).run();
     if(!r.meta || r.meta.changes!==1) return j({error:"No credits left"},402);
     creditsLeft=user.credits-1;
    } else {
     await DB.prepare("INSERT OR IGNORE INTO anon_usage(ip,c) VALUES(?,0)").bind(ip).run();
     const r=await DB.prepare("UPDATE anon_usage SET c=c+1 WHERE ip=? AND c<3").bind(ip).run();
     if(!r.meta || r.meta.changes!==1) return j({error:"No free listings left. Please register to continue."},402);
     const a=await DB.prepare("SELECT c FROM anon_usage WHERE ip=?").bind(ip).first(); creditsLeft=3-(a?a.c:3);
    }
    const out=await makeListing(b, env);
    if(user){ await DB.prepare("INSERT INTO generations(user_id,title,description,created_at) VALUES(?,?,?,datetime('now'))").bind(user.id,(b.address||"Beautiful Home")+" — "+(b.price||""),out.main).run(); }
    return j({out, creditsLeft});
   }

   if(path==="/api/my"){ const user=await getUser(); if(!user) return j({items:[]}); const r=await DB.prepare("SELECT id,title,description,created_at FROM generations WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(user.id).all(); return j({items:r.results}); }

   return j({error:"Not found"},404);
  }catch(e){ console.error(e); return j({error:"Something went wrong. Please try again."},500); }
 }
};

// ---------- helpers ----------
function j(o,status=200,extra={}){ return new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...SEC_HEADERS,...extra}}); }
async function readJson(req){ try{ const len=Number(req.headers.get("content-length")||0); if(len>MAX_BODY) return null; const t=await req.text(); if(t.length>MAX_BODY) return null; const o=JSON.parse(t); return (o && typeof o==="object" && !Array.isArray(o)) ? o : null; }catch(e){ return null; } }
function sessionCookie(tok){ return "session="+tok+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+(SESSION_DAYS*86400); }
function randomHex(n){ return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join(""); }
async function createSession(DB,uid){ const tok=randomHex(32); await DB.prepare("INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,datetime('now'))").bind(await sha(tok),uid).run(); return tok; } // only a hash of the token is stored
async function sha(t){ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(t))); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
function normEmail(v){ return String(v||"").trim().toLowerCase().slice(0,254); }
function validEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length<=254; }
function safeEq(a,b){ a=String(a); b=String(b); let d=a.length^b.length; const n=Math.max(a.length,b.length); for(let i=0;i<n;i++) d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0); return d===0; }
function iterations(env){ return Math.min(100000,Math.max(10000,Number(env&&env.PBKDF2_ITERATIONS)||100000)); }
const b64=(u)=>btoa(String.fromCharCode(...u));
const unb64=(s)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pbkdf2(pw,salt,iter){ const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:iter},key,256)); }
async function hashPassword(pw,env){ const iter=iterations(env); const salt=crypto.getRandomValues(new Uint8Array(16)); return "pbkdf2$"+iter+"$"+b64(salt)+"$"+b64(await pbkdf2(pw,salt,iter)); }
async function verifyPassword(pw,stored,env){
 stored=String(stored||"");
 if(stored.startsWith("pbkdf2$")){ const p=stored.split("$"); const iter=Number(p[1]); if(p.length!==4 || !(iter>=1000 && iter<=1000000)) return false; try{ return safeEq(b64(await pbkdf2(pw,unb64(p[2]),iter)),p[3]); }catch(e){ return false; } }
 // legacy accounts (old SHA-256 hash or plain text): accepted once, then upgraded at login
 return safeEq(await sha(pw),stored) || safeEq(pw,stored);
}
async function ensureTables(DB){
 if(tablesReady) return;
 await DB.prepare("CREATE TABLE IF NOT EXISTS signup_ips(ip TEXT, email TEXT, created_at TEXT, PRIMARY KEY(ip, email))").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS password_resets(token_hash TEXT PRIMARY KEY, user_id INTEGER, expires_at INTEGER, used INTEGER DEFAULT 0, created_at INTEGER)").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS login_attempts(key TEXT, ts INTEGER)").run();
 await DB.prepare("CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(key, ts)").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS anon_usage(ip TEXT PRIMARY KEY, c INTEGER DEFAULT 0)").run();
 tablesReady=true;
}
async function countAttempts(DB,key,windowMs){ const r=await DB.prepare("SELECT COUNT(*) as c FROM login_attempts WHERE key=? AND ts>?").bind(key,Date.now()-windowMs).first(); return r?r.c:0; }
async function addAttempt(DB,key){ await DB.prepare("INSERT INTO login_attempts(key,ts) VALUES(?,?)").bind(key,Date.now()).run(); }
async function sendResetEmail(env,to,link){
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.MAIL_FROM,to:[to],subject:"Reset your Ace Listo password",text:"We received a request to reset your Ace Listo password.\n\nOpen this link within 1 hour to choose a new password:\n"+link+"\n\nIf you did not ask for this, you can safely ignore this email. Your password will not change."})});
  return r.ok;
 }catch(e){ return false; }
}
function cleanStr(v,max){ return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max); }
function cleanNum(v,def,min,max){ const n=parseInt(v,10); return Number.isFinite(n)?Math.min(max,Math.max(min,n)):def; }
function cleanListingInput(b){
 const type=TYPES.includes(b.type)?b.type:"House"; const tone=TONES.includes(b.tone)?b.tone:"Warm & Family"; const length=LENGTHS.includes(b.length)?b.length:"Medium";
 return { address:cleanStr(b.address,200), price:cleanStr(b.price,40), beds:cleanNum(b.beds,3,0,50), baths:cleanNum(b.baths,2,0,50), sqft:cleanNum(b.sqft,1400,1,1000000), type, tone, length, features:cleanStr(b.features,500) };
}

async function makeListing(b, env) {
  const addr = b.address || "Beautiful Home";
  const price = b.price || "$0";
  const beds = b.beds || 3;
  const baths = b.baths || 2;
  const sqft = b.sqft || 1400;
  const type = b.type || "House";
  const tone = b.tone || "Warm & Family";
  const len = b.length || "Medium";
  const features = b.features || "bright kitchen, spacious living room, quiet neighborhood";

  // 1. Generare reală prin Cloudflare Workers AI
  if (env && env.AI) {
    try {
      const prompt = `You are a top US real estate and Airbnb copywriter. Write high-converting listing copy in American English for:
- Property: ${beds}-bed, ${baths}-bath ${type} (${sqft} sq ft) at ${addr}
- Price: ${price}
- Key features: ${features}
- Tone: ${tone} | Length: ${len}

Respond ONLY with valid JSON in this exact format (no markdown, no extra text):
{
  "main": "main listing description matching the requested tone and length",
  "v1": "Family-focused variation starting with an emoji",
  "v2": "Luxury-focused variation starting with an emoji",
  "v3": "Value/Investment-focused variation starting with an emoji",
  "emails": ["email subject 1", "email subject 2", "email subject 3"],
  "social": "short engaging Instagram/Facebook caption with emojis and 3 hashtags"
}`;

      const response = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages: [
          { role: "system", content: "You output strictly valid JSON only." },
          { role: "user", content: prompt }
        ],
        max_tokens: 900
      });

      const raw = (response.response || "").trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const aiOut = JSON.parse(jsonMatch[0]);
        if (aiOut.main && aiOut.v1 && aiOut.v2 && aiOut.v3 && Array.isArray(aiOut.emails) && aiOut.social) {
          return { ...aiOut, addr, price, beds, baths, sqft, type };
        }
      }
    } catch (e) {
      // Dacă AI-ul dă eroare sau se atinge limita gratuită zilnică, trece automat la șablonul de rezervă
    }
  }

  // 2. Șablon de rezervă (Fallback garantat)
  const feat = features.split(",").map(s => s.trim()).filter(Boolean);
  let base = `Stunning ${beds}-bed ${type.toLowerCase()} in ${addr} — ${price}. ${sqft} sq ft, ${beds} beds, ${baths} baths. ${feat.join(", ")}. Perfect for buyers seeking space, natural light, and comfort. Move-in ready, close to schools, parks, and shops. Schedule a tour today!`;
  if (len === "Short") base = `Stunning ${beds}-bed in ${addr} — ${price}. ${sqft} sq ft, ${beds} beds, ${baths} baths. ${feat.slice(0, 2).join(", ")}. Move-in ready — book a tour!`;
  if (len === "Long") base += ` Enjoy mornings in the bright kitchen, evenings in the spacious living room, and weekends in a quiet, welcoming neighborhood. Ample storage, parking, and top-rated schools nearby. Schedule your private showing before it's gone!`;

  const v1 = `✨ FAMILY DREAM: ${base}`;
  const v2 = `🏡 LUXURY LIVING: Discover this elegant ${beds}-bed home in ${addr}. ${price} for ${sqft} sq ft of timeless style, comfort, and light. ${feat.join(", ")}. A rare opportunity — schedule your private tour.`;
  const v3 = `💰 SMART BUY: ${beds} beds, ${baths} baths, ${sqft} sq ft in ${addr} for ${price}. ${feat.join(", ")}. Prime location, strong value, and move-in ready.`;
  const emails = [
    `Just listed: ${beds}-bed in ${addr} — ${price}`,
    `New on market: ${addr} — ${beds} beds, ${sqft} sq ft`,
    `Open House this weekend: ${addr} — ${price}`
  ];
  const social = `🏡 JUST LISTED in ${addr}! ${beds} beds • ${baths} baths • ${sqft} sq ft • ${price}\n${feat.join(" • ")}\nDM to schedule a tour! #JustListed #RealEstate #${addr.split(",")[0].replace(/[^A-Za-z0-9]/g, "")}`;

  return { main: base, v1, v2, v3, emails, social, addr, price, beds, baths, sqft, type };
}

const HTML=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ace Listo - Create listings that sell in 10 seconds</title><meta name="description" content="Create real estate listings that sell in 10 seconds. AI listing generator for Zillow, Airbnb, Etsy. Property website, flyer PDF, social media text. Start free with 3 listings."><meta property="og:title" content="Ace Listo - Create listings that sell in 10 seconds"><meta name="robots" content="index, follow"><link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%230A1A3A'/><rect x='24' y='14' width='52' height='72' rx='8' fill='%23FFFFFF'/><text x='33' y='32' font-size='16' fill='%230A1A3A' font-family='Arial' font-weight='900'>A</text><polygon points='38,37 43,43 38,49 33,43' fill='%23FFC107'/><path d='M36 58L50 45L64 58' stroke='%230A1A3A' stroke-width='5' stroke-linecap='round' stroke-linejoin='round' fill='none'/><path d='M50 56L52.5 62.5L59 65L52.5 67.5L50 74L47.5 67.5L41 65L47.5 62.5L50 56Z' fill='%23FFC107'/></svg>"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#FFFBF0;color:#0A1A3A}header{background:#0A1A3A;color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10;transition:transform .3s ease}header.header-hidden{transform:translateY(-100%)}header a{color:#fff;text-decoration:none}.logo{font-size:24px;font-weight:900;cursor:pointer}.logo b{color:#FFC107}nav a{margin:0 10px;font-weight:700}.btn{background:#FFC107;color:#0A1A3A;border:0;padding:10px 18px;border-radius:999px;font-weight:900;cursor:pointer}.btn2{background:#fff;color:#0A1A3A;border:2px solid #0A1A3A;padding:8px 14px;border-radius:999px;font-weight:800;cursor:pointer}.hero{max-width:1100px;margin:18px auto;background:#fff;border-radius:20px;overflow:hidden;display:grid;grid-template-columns:1.1fr 1fr}.hero img{width:100%;height:auto;max-height:420px;object-fit:contain;align-self:center;background:#0A1A3A}.hero-txt{padding:32px}.hero-txt h1{font-size:44px;line-height:1.1;margin:8px 0}.card{max-width:1100px;margin:22px auto;background:#fff;border-radius:20px;padding:28px;box-shadow:0 4px 20px rgba(10,26,58,.06)}.steps{display:flex;gap:8px;flex-wrap:wrap}.step{padding:10px 14px;border-radius:999px;border:2px solid #E5E7EB;font-weight:800;cursor:pointer;background:#fff}.step.on{background:#0A1A3A;color:#fff;border-color:#0A1A3A}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}input,select,textarea{width:100%;padding:12px;border:2px solid #E5E7EB;border-radius:12px;font-size:15px}label{font-weight:800;font-size:13px}.plusminus{display:flex;gap:8px;align-items:center}.plusminus button{width:42px;height:42px;border-radius:50%;border:2px solid #0A1A3A;background:#fff;font-size:20px;font-weight:900;cursor:pointer}.plusminus b{font-size:20px;min-width:30px;text-align:center}.box{border:2px solid #FFE08A;background:#FFFBEB;border-radius:16px;padding:16px;margin-top:14px}.tplbtn{padding:8px 14px;border-radius:999px;border:2px solid #0A1A3A;background:#fff;font-weight:800;cursor:pointer}.tplbtn.on{background:#FFC107}.site{border-radius:16px;overflow:hidden;border:2px solid #E5E7EB}.site img{width:100%;height:auto;max-height:380px;object-fit:contain;display:block;background:#0A1A3A}.price{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.plan{border:2px solid #E5E7EB;border-radius:16px;padding:18px;text-align:center}.plan.pop{border-color:#FFC107;background:#FFFBEB}.badge{background:#FFC107;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:900}.cookie{position:fixed;left:12px;right:12px;bottom:12px;background:#0A1A3A;color:#fff;padding:14px;border-radius:14px;display:flex;justify-content:space-between;gap:12px;z-index:20}.thumbs{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.thumbs img{width:100px;height:80px;object-fit:cover;border-radius:10px;border:2px solid #FFC107}.note{background:#FFF3CD;border:1px solid #FFC107;padding:10px;border-radius:10px;font-size:13px}@media(max-width:800px){.hero,.grid,.price{grid-template-columns:1fr}nav{display:none}}
@media(max-width:600px){
 header{flex-wrap:nowrap!important;gap:6px;padding:8px 10px;align-items:center}
 header .logo{font-size:17px;white-space:nowrap;flex-shrink:0}
 #topUser{display:none!important}
 header .btn, header #topLoginBtn{width:auto!important;padding:6px 12px!important;font-size:12px!important;flex-shrink:0;margin:0;border-radius:999px}
 .hero{margin:10px;border-radius:14px}
 .hero-txt{padding:16px}
 .hero-txt h1{font-size:26px!important;line-height:1.2}
 .card{margin:10px;padding:14px;border-radius:14px}
 .card .btn, .hero .btn{width:100%;padding:13px}
 .card .btn2{width:100%;margin-top:6px}
 .site img{height:180px}
 .cookie{flex-direction:column;text-align:center;left:8px;right:8px;bottom:8px}
 .cookie .btn{width:auto!important;padding:9px 22px!important}
}
@media print {
  body { background: #fff !important; }
  header, .hero, .card:not(#create), .steps, #step1, #step2, #step3, #step4, .cookie, button, .tplbtn, .note, #buyerName, #buyerEmail { display: none !important; }
  #create { box-shadow: none !important; margin: 0 !important; padding: 0 !important; }
  #create > h2, #create > p { display: none !important; }
  .box { border: none !important; background: #fff !important; padding: 8px 0 !important; margin: 0 !important; page-break-inside: avoid; }
  .box:nth-of-type(1), .box:nth-of-type(2), .box:nth-of-type(3), .box:nth-of-type(4) { display: none !important; }
  .site { border: 2px solid #0A1A3A !important; }
  .site img { height: 300px !important; }
}
</style></head><body>
<header id="mainHeader"><div class="logo" onclick="window.scrollTo({top:0,behavior:'smooth'})" style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
  <svg width="32" height="40" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="1.5" y="1.5" width="33" height="41" rx="5" fill="#FFFFFF" stroke="#FFC107" stroke-width="2"/>
    <text x="5.5" y="11.5" fill="#0A1A3A" font-size="8.5" font-weight="900" font-family="Arial,sans-serif">A</text>
    <polygon points="8,13.5 10.5,16.2 8,18.9 5.5,16.2" fill="#FFC107"/>
    <path d="M11 25L18 18.5L25 25" stroke="#0A1A3A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18 23.5L19.3 26.7L22.5 28L19.3 29.3L18 32.5L16.7 29.3L13.5 28L16.7 26.7L18 23.5Z" fill="#FFC107"/>
  </svg>
  <div style="display:flex;flex-direction:column;line-height:1.05;">
    <span style="font-size:23px;font-weight:900;letter-spacing:-0.5px;color:#FFFFFF;">Ace<b style="color:#FFC107;">Listo</b></span>
    <span style="font-size:9px;font-weight:700;letter-spacing:1.2px;color:#CBD5E1;text-transform:uppercase;">AI Listing Studio</span>
  </div>
</div><nav><a href="#create">Create</a><a href="#pricing">Pricing</a><a href="#my">My Listings</a></nav><div><span id="topUser" style="font-size:13px">Not logged in</span> <button class="btn" id="topLoginBtn" onclick="topLoginClick()">Login / Register</button></div></header>
<div class="hero"><div class="hero-txt"><span class="badge">AI-POWERED LISTING GENERATOR</span><h1>Your listing.<br>Live in 2 minutes.</h1><p>Enter your property details. AI writes the copy, builds the website, generates the QR code, and creates a print-ready PDF flyer. One flat fee, no subscription.</p><p><b>Start free — 3 listings.</b> Valid for 90 days. No card required.</p><div style='background:#FFFBEB;border:1px solid #FFE08A;border-radius:12px;padding:12px;font-size:13px'><b>Example:</b><br><span style='color:#888'>Before: “Nice house, 3 beds.”</span><br><b>After AI:</b> “Stunning 3-bed family home in Brooklyn — bright kitchen, quiet street, close to schools. Book a tour!”</div><button class="btn" onclick="document.getElementById('create').scrollIntoView()">Create My Listing →</button><p style="font-size:13px">✅ Zillow • Airbnb • Etsy ready &nbsp;•&nbsp; 🇺🇸 American English</p></div><img src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80" alt="Beautiful American family home"></div>
<div class="card" id="auth"><h2>👤 Login / Register</h2><p id="authMsg" style="font-size:13px;color:#666">Log in to see your saved listings.</p><div class="grid"><div><label>Email</label><input id="email" placeholder="you@email.com"></div><div><label>Password</label><div style="display:flex;gap:6px"><input id="pass" type="password" placeholder="password" style="flex:1"><button type="button" onclick="togglePass()" style="padding:12px 14px;border-radius:12px;border:2px solid #0A1A3A;background:#fff;cursor:pointer;font-size:18px">👁</button></div><p style="font-size:12px;margin:6px 0 0"><a href="#" onclick="resetPass();return false;">Forgot your password? Reset it</a></p></div></div><br><button class="btn" id="loginBtn" onclick="doAuth('login')">Login</button> <button class="btn2" onclick="doAuth('register')">Register — Get 3 Free</button> <button class="btn2" onclick="logout()">Logout</button></div>
<div class="card" id="resetCard" style="display:none"><h2>🔑 Set a new password</h2><p style="font-size:13px;color:#666">Enter your new password (at least 8 characters).</p><input id="newPassReset" type="password" placeholder="New password"><br><br><button class="btn" onclick="submitReset()">Save new password</button></div>
<div class="card" id="create"><h2>📝 Create your listing</h2><p>Fill in, generate, copy. Done. <span id="credits">Credits left: -</span></p>
<div class="steps"><button class="step on" id="s1" onclick="showStep(1)">1 Property Details</button><button class="step" id="s2" onclick="showStep(2)">2 Listing Details</button><button class="step" id="s3" onclick="showStep(3)">3 Photos (Max 3)</button><button class="step" id="s4" onclick="showStep(4)">4 Agent Details</button></div>
<div id="step1"><br><div class="grid"><div><label>Address / Location (City, State)</label><input id="address" placeholder="123 Main St, Brooklyn, NY"></div><div><label>Price</label><input id="price" placeholder="$875,000"></div><div><label>Bedrooms</label><div class="plusminus"><button onclick="chg('beds',-1)">-</button><b id="bedsV">3</b><button onclick="chg('beds',1)">+</button></div></div><div><label>Bathrooms</label><div class="plusminus"><button onclick="chg('baths',-1)">-</button><b id="bathsV">2</b><button onclick="chg('baths',1)">+</button></div></div><div><label>Size sqft</label><input id="sqft" value="1400"></div><div><label>Type</label><select id="type"><option>House</option><option>Apartment</option><option>Condo</option><option>Airbnb</option><option>Etsy / Product</option></select></div></div><br><button class="btn" onclick="showStep(2)">Next - Listing Details →</button></div>
<div id="step2" style="display:none"><br><div class="grid"><div><label>Tone</label><select id="tone"><option>Warm & Family</option><option>Luxury</option><option>Modern</option><option>Cozy</option></select></div><div><label>Length</label><select id="length"><option>Short</option><option selected>Medium</option><option>Long</option></select></div><div style="grid-column:1/-1"><label>Features (comma separated)</label><input id="features" value="bright kitchen, spacious living room, quiet neighborhood, close to schools"></div></div><br><button class="btn" onclick="showStep(3)">Next - Photos →</button></div>
<div id="step3" style="display:none"><br><div class="note"><b>📸 Host upload — MAX 3 photos, MAX 1 MB per photo.</b><br>Photos are NOT saved to the database. They are used only for the Website + Flyer preview. If you do not add photos, the demo photo is used.<br><b>Host = the agent / owner</b> — they upload the real photos of the property.</div><br><label>Choose photos (max 3)</label><input type="file" id="photos" accept="image/*" multiple onchange="loadPhotos(this)"><div class="thumbs" id="thumbs"></div><p id="photoMsg" style="font-size:13px;color:#B45309"></p><br><button class="btn" onclick="showStep(4)">Next - Agent Details →</button></div>
<div id="step4" style="display:none"><br><div class="grid"><div><label>Agent Name</label><input id="agentName" placeholder="Mihai"></div><div><label>Agent Phone</label><input id="agentPhone" placeholder="+1 555 123 4567"></div><div><label>Agent Email</label><input id="agentEmail" placeholder="agent@email.com"></div><div><label>Agency</label><input id="agency" placeholder="Ace Listo Realty"></div></div><br><button class="btn" style="font-size:18px;padding:14px 26px" onclick="generate()">✨ Generate Description</button><p style="font-size:13px">Uses 1 credit. You have <span id="credits2">-</span> credits.</p></div>
<div class="box"><h3>Your Listing:</h3><p id="mainOut">Your description will appear here.</p><button class="btn2" onclick="copyTxt('mainOut')">Copy</button></div>
<div class="box"><h3>✨ 3 Variations - Pick your favorite</h3><div id="vars"><p>Generate to see 3 variations.</p></div></div>
<div class="box"><h3>📧 3 Email Subject Lines</h3><div id="emails"><p>Generate to see email subjects.</p></div></div>
<div class="box"><h3>📱 Social Media</h3><p id="socialOut">Social caption will appear here after you Generate.</p><button class="btn2" onclick="copyTxt('socialOut')">Copy Social</button></div>
<div class="box"><h3>🌐 Property Website - Preview</h3><div><button class="tplbtn on" onclick="setTpl('classic',this)">Classic</button> <button class="tplbtn" onclick="setTpl('luxe',this)">Luxe Editorial</button> <button class="tplbtn" onclick="setTpl('sanctuary',this)">Sanctuary</button> <button class="tplbtn" onclick="setTpl('horizon',this)">Horizon</button></div><br><div class="site" id="sitePrev"><img id="siteImg" src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80"><div style="padding:16px"><h2 id="siteTitle">Your property website will appear here.</h2><p id="siteDesc">Generate to see preview.</p><div style="display:flex;gap:14px;flex-wrap:wrap"><div style="flex:1"><b>LISTED BY</b><br><span id="siteAgent">Agent</span></div><div style="flex:1"><b>I am interested</b><br><input id="buyerName" placeholder="Your name"><input id="buyerEmail" placeholder="Your email" style="margin-top:6px"><button class="btn" style="margin-top:6px" onclick="alert('Thank you! The agent will contact you.')">Send Interest</button></div></div></div></div></div>
<div class="box" id="flyerBox"><h3>🖨 Print-Ready PDF Flyer &amp; QR Code</h3><div style="display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div style="flex:1;min-width:220px"><p id="flyerOut">Flyer text will appear here after you Generate.</p></div><div style="text-align:center;background:#fff;padding:10px;border:2px solid #0A1A3A;border-radius:12px"><img id="qrImg" alt="Property QR Code" style="width:120px;height:120px;display:block"><span style="font-size:11px;font-weight:800;color:#0A1A3A;display:block;margin-top:4px">Scan for Info</span></div></div><br><button class="btn" onclick="window.print()">Print / Save as PDF</button></div></div>
<div class="card" id="my"><h2>📂 My Generations - Saved securely on server</h2><p>See them from any phone after you log in.</p><div id="myList">Log in to see your saved generations.</div></div>
<div class="card" id="accountCard" style="display:none"><h2>🔒 Change password</h2><div class="grid"><div><label>Current password</label><input id="oldPass" type="password" placeholder="Current password"></div><div><label>New password (min. 8 characters)</label><input id="newPass" type="password" placeholder="New password"></div></div><br><button class="btn" onclick="changePass()">Change password</button></div>
<div class="card" id="pricing"><h2>💰 Pricing - USD</h2><p>Start free with 3 listings. When you run out, pick a plan.</p><div class="price"><div class="plan"><h3>Free</h3><h2>$0</h2><p>3 total, one time<br>0 images</p></div><div class="plan"><h3>Starter</h3><h2>$5 / month</h2><p>10 texts + 3 images</p></div><div class="plan pop"><span class="badge">MOST POPULAR</span><h3>Pro</h3><h2>$12 / month</h2><p>50 texts + 10 images<br>Max 10 / day</p></div><div class="plan"><h3>Business</h3><h2>$39 / month</h2><p>200 texts + 50 images</p></div></div><p style="font-size:13px;color:#666">30-day money-back if you used fewer than 10 credits.</p></div>
<div class="card" style="text-align:center;padding:18px"><h2 style="margin:6px">Your first 3 listings are on us.</h2><button class="btn" style="max-width:300px" onclick="document.getElementById('create').scrollIntoView()">Start Free →</button></div>
<div class="cookie" id="cookieBar">🍪 We use cookies to improve your experience. <button class="btn" onclick="acceptCookies()">Got it</button></div>
<script>
let beds=3,baths=2,currentTpl='classic',photos=[]; const demoImg="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80";
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function chg(k,d){ if(k=='beds'){beds=Math.max(0,beds+d);document.getElementById('bedsV').innerText=beds;} else {baths=Math.max(0,baths+d);document.getElementById('bathsV').innerText=baths;} }
function showStep(n){ [1,2,3,4].forEach(i=>{document.getElementById('step'+i).style.display=i==n?'block':'none';document.getElementById('s'+i).classList.toggle('on',i==n);}); }
function loadPhotos(inp){ photos=[]; document.getElementById('thumbs').innerHTML=''; document.getElementById('photoMsg').innerText=''; const files=[...inp.files].slice(0,3); if(inp.files.length>3) document.getElementById('photoMsg').innerText='Only the first 3 photos are used.'; files.forEach(f=>{ if(f.size>1024*1024){ document.getElementById('photoMsg').innerText+=' '+f.name+' is too large (over 1 MB).'; return; } const r=new FileReader(); r.onload=e=>{ photos.push(e.target.result); const im=document.createElement('img'); im.src=e.target.result; document.getElementById('thumbs').appendChild(im); if(photos[0]) document.getElementById('siteImg').src=photos[0]; }; r.readAsDataURL(f); }); }
function setTpl(t,el){ currentTpl=t; document.querySelectorAll('.tplbtn').forEach(b=>b.classList.remove('on')); if(el) el.classList.add('on'); const p=document.getElementById('sitePrev'); if(t=='classic') p.style.fontFamily='Arial'; if(t=='luxe') p.style.fontFamily='Georgia,serif'; if(t=='sanctuary') p.style.fontFamily='Georgia,serif'; if(t=='horizon') p.style.fontFamily='Arial'; }
function copyTxt(id){ const t=document.getElementById(id).innerText; navigator.clipboard.writeText(t); alert('Copied!'); }
async function doAuth(mode){ const msg=document.getElementById('authMsg'); const btn=document.getElementById('loginBtn'); const email=document.getElementById('email').value.trim(); const pass=document.getElementById('pass').value; if(!email||!pass){ msg.innerText='Please enter your email and password first.'; alert('Please enter your email and password first.'); return; } msg.innerText='Checking... please wait a moment...'; if(btn) btn.innerText='Checking...'; try{ const r=await fetch('/api/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})}); let d={}; try{ d=await r.json(); }catch(e){ msg.innerText='The server did not return valid JSON. Status: '+r.status; alert('The server did not respond. Status: '+r.status); if(btn) btn.innerText='Login'; return; } if(!r.ok){ msg.innerText=d.error||'Login error'; alert(d.error||'Error'); if(btn) btn.innerText='Login'; return; } msg.innerText='Welcome! You are logged in as '+email+' — taking you to Create...'; document.getElementById('auth').style.display='none'; const _tb=document.getElementById('topLoginBtn'); if(_tb) _tb.innerText='Logout'; document.getElementById('topUser').innerText='Logged in: '+email; await loadMe(); document.getElementById('create').scrollIntoView({behavior:'smooth'}); }catch(e){ msg.innerText='Connection error: '+e.message; alert('Connection error: '+e.message); } if(btn) btn.innerText='Login'; }

async function logout(){ await fetch('/api/logout',{method:'POST'}); loadMe(); }
function togglePass(){ const p=document.getElementById('pass'); p.type=p.type==='password'?'text':'password'; }
async function resetPass(){ const email=document.getElementById('email').value.trim(); if(!email){ alert('Please enter your email above first.'); return; } try{ const r=await fetch('/api/forgot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } alert('If an account exists for that email, we have sent a password reset link. Check your inbox and spam folder. The link is valid for 1 hour.'); }catch(e){ alert('Connection error: '+e.message); } }
async function submitReset(){ const np=document.getElementById('newPassReset').value; if(np.length<8){ alert('The new password must be at least 8 characters.'); return; } const token=(location.hash.match(/reset=([a-f0-9]+)/)||[])[1]; if(!token){ alert('This reset link is invalid.'); return; } try{ const r=await fetch('/api/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password:np})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } history.replaceState(null,'',location.pathname); document.getElementById('newPassReset').value=''; document.getElementById('resetCard').style.display='none'; document.getElementById('auth').style.display='block'; alert('Password changed! Please log in with your new password.'); loadMe(); }catch(e){ alert('Connection error: '+e.message); } }
async function changePass(){ const oldPassword=document.getElementById('oldPass').value; const newPassword=document.getElementById('newPass').value; if(!oldPassword||!newPassword){ alert('Please fill in both password fields.'); return; } if(newPassword.length<8){ alert('The new password must be at least 8 characters.'); return; } try{ const r=await fetch('/api/change-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oldPassword,newPassword})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } document.getElementById('oldPass').value=''; document.getElementById('newPass').value=''; alert('Password changed successfully.'); }catch(e){ alert('Connection error: '+e.message); } }
function checkResetHash(){ if(/reset=[a-f0-9]+/.test(location.hash)){ const c=document.getElementById('resetCard'); c.style.display='block'; c.scrollIntoView(); } }
function topLoginClick(){ const btn=document.getElementById('topLoginBtn'); if(btn && btn.innerText==='Logout'){ logout(); } else { const a=document.getElementById('auth'); if(a){ a.style.display='block'; a.scrollIntoView(); } } }
async function loadMe(){ const r=await fetch('/api/me'); const d=await r.json(); if(d.user){ document.getElementById('accountCard').style.display='none'; document.getElementById('auth').style.display='none'; const tb=document.getElementById('topLoginBtn'); if(tb) tb.innerText='Logout'; document.getElementById('topUser').innerText='Logged in: '+d.user.email+' • '+d.user.credits+' credits'; document.getElementById('credits').innerText='Credits left: '+d.user.credits; document.getElementById('credits2').innerText=d.user.credits; document.getElementById('authMsg').innerText='Logged in as '+d.user.email; const m=await fetch('/api/my'); const md=await m.json(); document.getElementById('myList').innerHTML=md.items.map(x=>'<div style="border:1px solid #eee;padding:10px;border-radius:10px;margin-top:8px"><b>'+esc(x.address||x.title||'')+'</b> — '+esc(String(x.listing_text||x.description||'').slice(0,120))+'</div>').join('')||'No generations yet.'; } else { document.getElementById('accountCard').style.display='none'; const tb2=document.getElementById('topLoginBtn'); if(tb2) tb2.innerText='Login / Register'; const aa=document.getElementById('auth'); if(aa) aa.style.display='block'; document.getElementById('topUser').innerText='Not logged in'; document.getElementById('credits').innerText='Credits left: -'; } }
async function generate(){
  const body={address:document.getElementById('address').value,price:document.getElementById('price').value,beds,baths,sqft:document.getElementById('sqft').value,type:document.getElementById('type').value,tone:document.getElementById('tone').value,length:document.getElementById('length').value,features:document.getElementById('features').value};
  const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();
  if(!r.ok){ alert(d.error||'Error'); return; }
  const o=d.out;
  document.getElementById('mainOut').innerText=o.main;
  document.getElementById('vars').innerHTML='<div><b>Variation 1 - Family</b><p>'+esc(o.v1)+'</p></div><div><b>Variation 2 - Luxury</b><p>'+esc(o.v2)+'</p></div><div><b>Variation 3 - Smart Buy</b><p>'+esc(o.v3)+'</p></div>';
  document.getElementById('emails').innerHTML='<div>1. '+esc(o.emails[0])+'</div><div>2. '+esc(o.emails[1])+'</div><div>3. '+esc(o.emails[2])+'</div>';
  document.getElementById('socialOut').innerText=o.social;
  document.getElementById('siteTitle').innerText=o.addr+' — '+o.price;
  document.getElementById('siteDesc').innerText=o.main;
  document.getElementById('siteAgent').innerText=(document.getElementById('agentName').value||'Agent')+' • '+(document.getElementById('agentPhone').value||'');
  document.getElementById('flyerOut').innerText=o.main+'\\n\\n'+o.addr+' • '+o.price+' • Contact: '+(document.getElementById('agentName').value||'Agent');
  const qrEl=document.getElementById('qrImg');
if(qrEl){
  const qrText=encodeURIComponent((o.addr||'Property')+' - '+(o.price||'')+' | Contact: '+(document.getElementById('agentPhone').value||'https://acelisto.com'));
  qrEl.src=qrEndpoint+qrText;
}

  if(photos[0]) document.getElementById('siteImg').src=photos[0];
  loadMe();
  window.scrollTo({top:document.getElementById('mainOut').offsetTop-100,behavior:'smooth'});
}
let lastScroll=0; window.addEventListener('scroll',()=>{ const h=document.getElementById('mainHeader'); if(!h) return; const y=window.scrollY; if(y>120 && y>lastScroll){ h.classList.add('header-hidden'); } else { h.classList.remove('header-hidden'); } lastScroll=y; },{passive:true}); function acceptCookies(){ try{localStorage.setItem('ace_cookies','yes');}catch(e){} document.getElementById('cookieBar').style.display='none'; } try{ if(localStorage.getItem('ace_cookies')==='yes'){ document.getElementById('cookieBar').style.display='none'; } }catch(e){}
const qrEndpoint = atob('aHR0cHM6Ly9hcGkucXJzZXJ2ZXIuY29tL3YxL2NyZWF0ZS1xci1jb2RlLz9zaXplPTE1MHgxNTAmZGF0YT0=');
const initQr = document.getElementById('qrImg');
if(initQr) initQr.src = qrEndpoint + encodeURIComponent('https://acelisto.com');
loadMe(); checkResetHash();
</script></body></html>`;
rdomain.com (used in reset links)
//   PBKDF2_ITERATIONS           -> default 100000 (maximum allowed on Workers)
const PLANS = { free:{texts:3,images:0}, starter:{texts:10,images:3}, pro:{texts:50,images:10}, business:{texts:200,images:50} };
const SESSION_DAYS = 30;
const MAX_BODY = 20000;
const WINDOW_15M = 15*60*1000;
const SEC_HEADERS = {
 "X-Content-Type-Options":"nosniff",
 "X-Frame-Options":"DENY",
 "Referrer-Policy":"strict-origin-when-cross-origin",
 "Permissions-Policy":"camera=(), microphone=(), geolocation=()",
 "Strict-Transport-Security":"max-age=31536000; includeSubDomains",
 "Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.unsplash.com https://*.qrserver.com; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

const TYPES = ["House","Apartment","Condo","Airbnb","Etsy / Product"];
const TONES = ["Warm & Family","Luxury","Modern","Cozy"];
const LENGTHS = ["Short","Medium","Long"];
let tablesReady = false;

export default {
 async fetch(req, env){
  const url = new URL(req.url);
  const DB = env.DB;
  const path = url.pathname;
  const POST = req.method === "POST";

  // ---- static pages ----
  if(!path.startsWith("/api/")){
   if(path==="/sitemap.xml"){ const sm=`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url.origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>`; return new Response(sm,{headers:{"Content-Type":"application/xml","X-Content-Type-Options":"nosniff"}}); }
   if(path==="/robots.txt"){ return new Response("User-agent: *\nAllow: /\nSitemap: "+url.origin+"/sitemap.xml",{headers:{"Content-Type":"text/plain","X-Content-Type-Options":"nosniff"}}); }
   return new Response(HTML,{headers:{...SEC_HEADERS,"Content-Type":"text/html; charset=utf-8"}});
  }

  // ---- API: CSRF protection (browsers always send Origin on cross-site POSTs) ----
  if(req.method!=="GET" && req.method!=="HEAD"){ const o=req.headers.get("Origin"); if(o && o!==url.origin) return j({error:"Forbidden"},403); }

  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const getCookie = () => { const c=req.headers.get("cookie")||""; const m=c.match(/(?:^|;\s*)session=([^;]+)/); return m?decodeURIComponent(m[1]):null; };
  const getUser = async () => { const tok=getCookie(); if(!tok) return null; const s=await DB.prepare("SELECT u.id,u.email,u.plan,u.credits FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created_at>=datetime('now','-"+SESSION_DAYS+" days')").bind(await sha(tok)).first(); return s||null; };

  try{
   await ensureTables(DB);

   if(path==="/api/me"){ const u=await getUser(); return j({user:u||null}); }

   if(path==="/api/register" && POST){
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const email=normEmail(b.email); const pw=String(b.password||"");
    if(!email||!pw) return j({error:"Email and password are required"},400);
    if(!validEmail(email)) return j({error:"Please enter a valid email address."},400);
    if(pw.length<8||pw.length>200) return j({error:"Password must be between 8 and 200 characters."},400);
    const ex=await DB.prepare("SELECT id FROM users WHERE lower(email)=?").bind(email).first(); if(ex) return j({error:"Email already in use"},400);
    const cnt=await DB.prepare("SELECT COUNT(*) as c FROM signup_ips WHERE ip=?").bind(ip).first();
    if(cnt && cnt.c>=1) return j({error:"An account has already been created from this IP / WiFi network. Please use your existing account."},403);
    const ins=await DB.prepare("INSERT INTO users(email,password,plan,credits) VALUES(?,?,?,?)").bind(email,await hashPassword(pw,env),"free",3).run();
    const uid=ins.meta.last_row_id;
    await DB.prepare("INSERT INTO signup_ips(ip,email,created_at) VALUES(?,?,datetime('now'))").bind(ip,email).run();
    const tok=await createSession(DB,uid);
    return j({ok:true},200,{"Set-Cookie":sessionCookie(tok)});
   }

   if(path==="/api/login" && POST){
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const email=normEmail(b.email); const pw=String(b.password||"");
    const k1="login|"+ip+"|"+email, k2="login|"+email, k3="loginip|"+ip;
    if(await countAttempts(DB,k1,WINDOW_15M)>=5 || await countAttempts(DB,k2,WINDOW_15M)>=20 || await countAttempts(DB,k3,WINDOW_15M)>=40) return j({error:"Too many attempts. Please try again in 15 minutes."},429);
    const u=(email && pw.length<=200) ? await DB.prepare("SELECT id,password FROM users WHERE lower(email)=?").bind(email).first() : null;
    let ok=false;
    if(u){ ok=await verifyPassword(pw,u.password,env); }
    else { await pbkdf2(pw.slice(0,200),new Uint8Array(16),iterations(env)); } // same work for unknown emails
    if(!ok){
     await DB.prepare("DELETE FROM login_attempts WHERE ts<?").bind(Date.now()-86400000).run();
     for(const k of [k1,k2,k3]) await addAttempt(DB,k);
     return j({error:"Incorrect email or password"},400);
    }
    if(!String(u.password).startsWith("pbkdf2$")) await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(pw,env),u.id).run(); // upgrade old hashes
    await DB.prepare("DELETE FROM login_attempts WHERE key=?").bind(k1).run();
    await DB.prepare("DELETE FROM sessions WHERE created_at<datetime('now','-"+SESSION_DAYS+" days')").run();
    const tok=await createSession(DB,u.id);
    return j({ok:true},200,{"Set-Cookie":sessionCookie(tok)});
   }

   if(path==="/api/logout" && POST){
    const tok=getCookie(); if(tok) await DB.prepare("DELETE FROM sessions WHERE token=?").bind(await sha(tok)).run();
    return j({ok:true},200,{"Set-Cookie":"session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"});
   }

   if(path==="/api/forgot" && POST){
    // Always answers the same way, so nobody can use it to find out which emails have accounts.
    if(!env.RESEND_API_KEY || !env.MAIL_FROM) return j({error:"Password reset by email is not set up yet. Please contact support."},503);
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    if(await countAttempts(DB,"forgot|"+ip,3600000)>=10) return j({error:"Too many requests. Please try again later."},429);
    await addAttempt(DB,"forgot|"+ip);
    const email=normEmail(b.email);
    const u=email ? await DB.prepare("SELECT id,email FROM users WHERE lower(email)=?").bind(email).first() : null;
    if(u){
     const recent=await DB.prepare("SELECT COUNT(*) as c FROM password_resets WHERE user_id=? AND created_at>?").bind(u.id,Date.now()-3600000).first();
     if(!recent || recent.c<3){
      const token=randomHex(32);
      await DB.prepare("INSERT INTO password_resets(token_hash,user_id,expires_at,used,created_at) VALUES(?,?,?,0,?)").bind(await sha(token),u.id,Date.now()+3600000,Date.now()).run();
      const base=(env.SITE_URL||url.origin).replace(/\/+$/,"");
      await sendResetEmail(env,u.email,base+"/#reset="+token);
     }
    }
    return j({ok:true});
   }

   if(path==="/api/reset" && POST){
    // Only works with the secret token that was emailed to the account owner.
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const token=String(b.token||""); const pw=String(b.password||"");
    const bad=()=>j({error:"This reset link is invalid or has expired. Please request a new one."},400);
    if(!/^[a-f0-9]{64}$/.test(token)) return bad();
    if(pw.length<8||pw.length>200) return j({error:"The new password must be between 8 and 200 characters."},400);
    const row=await DB.prepare("SELECT token_hash,user_id,expires_at,used FROM password_resets WHERE token_hash=?").bind(await sha(token)).first();
    if(!row || row.used || row.expires_at<Date.now()) return bad();
    const mark=await DB.prepare("UPDATE password_resets SET used=1 WHERE token_hash=? AND used=0").bind(row.token_hash).run();
    if(!mark.meta || mark.meta.changes!==1) return bad();
    await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(pw,env),row.user_id).run();
    await DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(row.user_id).run();
    return j({ok:true});
   }

   if(path==="/api/change-password" && POST){
    // Only a logged-in user who also knows the current password can change it.
    const user=await getUser(); if(!user) return j({error:"Please log in first."},401);
    const b=await readJson(req); if(!b) return j({error:"Invalid request"},400);
    const oldPw=String(b.oldPassword||""); const np=String(b.newPassword||"");
    if(np.length<8||np.length>200) return j({error:"The new password must be between 8 and 200 characters."},400);
    if(await countAttempts(DB,"chpw|"+user.id,WINDOW_15M)>=5) return j({error:"Too many attempts. Please try again in 15 minutes."},429);
    const row=await DB.prepare("SELECT password FROM users WHERE id=?").bind(user.id).first();
    if(!row || oldPw.length>200 || !(await verifyPassword(oldPw,row.password,env))){ await addAttempt(DB,"chpw|"+user.id); return j({error:"Your current password is incorrect."},403); }
    await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(await hashPassword(np,env),user.id).run();
    await DB.prepare("DELETE FROM sessions WHERE user_id=? AND token<>?").bind(user.id,await sha(getCookie())).run();
    return j({ok:true});
   }

   if(path==="/api/generate" && POST){
    const raw=await readJson(req); if(!raw) return j({error:"Invalid request"},400);
    const b=cleanListingInput(raw);
    const user=await getUser();
    let creditsLeft;
    if(user){
     const cnt=await DB.prepare("SELECT COUNT(*) as c FROM generations WHERE user_id=? AND created_at >= date('now')").bind(user.id).first();
     if(cnt && cnt.c>=10) return j({error:"You have already created 10 listings today. Please come back tomorrow."},429);
     // atomic: two parallel requests can never spend the same credit
     const r=await DB.prepare("UPDATE users SET credits=credits-1 WHERE id=? AND credits>0").bind(user.id).run();
     if(!r.meta || r.meta.changes!==1) return j({error:"No credits left"},402);
     creditsLeft=user.credits-1;
    } else {
     await DB.prepare("INSERT OR IGNORE INTO anon_usage(ip,c) VALUES(?,0)").bind(ip).run();
     const r=await DB.prepare("UPDATE anon_usage SET c=c+1 WHERE ip=? AND c<3").bind(ip).run();
     if(!r.meta || r.meta.changes!==1) return j({error:"No free listings left. Please register to continue."},402);
     const a=await DB.prepare("SELECT c FROM anon_usage WHERE ip=?").bind(ip).first(); creditsLeft=3-(a?a.c:3);
    }
    const out=await makeListing(b, env);
    if(user){ await DB.prepare("INSERT INTO generations(user_id,title,description,created_at) VALUES(?,?,?,datetime('now'))").bind(user.id,(b.address||"Beautiful Home")+" — "+(b.price||""),out.main).run(); }
    return j({out, creditsLeft});
   }

   if(path==="/api/my"){ const user=await getUser(); if(!user) return j({items:[]}); const r=await DB.prepare("SELECT id,title,description,created_at FROM generations WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(user.id).all(); return j({items:r.results}); }

   return j({error:"Not found"},404);
  }catch(e){ console.error(e); return j({error:"Something went wrong. Please try again."},500); }
 }
};

// ---------- helpers ----------
function j(o,status=200,extra={}){ return new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...SEC_HEADERS,...extra}}); }
async function readJson(req){ try{ const len=Number(req.headers.get("content-length")||0); if(len>MAX_BODY) return null; const t=await req.text(); if(t.length>MAX_BODY) return null; const o=JSON.parse(t); return (o && typeof o==="object" && !Array.isArray(o)) ? o : null; }catch(e){ return null; } }
function sessionCookie(tok){ return "session="+tok+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+(SESSION_DAYS*86400); }
function randomHex(n){ return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join(""); }
async function createSession(DB,uid){ const tok=randomHex(32); await DB.prepare("INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,datetime('now'))").bind(await sha(tok),uid).run(); return tok; } // only a hash of the token is stored
async function sha(t){ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(t))); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
function normEmail(v){ return String(v||"").trim().toLowerCase().slice(0,254); }
function validEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length<=254; }
function safeEq(a,b){ a=String(a); b=String(b); let d=a.length^b.length; const n=Math.max(a.length,b.length); for(let i=0;i<n;i++) d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0); return d===0; }
function iterations(env){ return Math.min(100000,Math.max(10000,Number(env&&env.PBKDF2_ITERATIONS)||100000)); }
const b64=(u)=>btoa(String.fromCharCode(...u));
const unb64=(s)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pbkdf2(pw,salt,iter){ const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:iter},key,256)); }
async function hashPassword(pw,env){ const iter=iterations(env); const salt=crypto.getRandomValues(new Uint8Array(16)); return "pbkdf2$"+iter+"$"+b64(salt)+"$"+b64(await pbkdf2(pw,salt,iter)); }
async function verifyPassword(pw,stored,env){
 stored=String(stored||"");
 if(stored.startsWith("pbkdf2$")){ const p=stored.split("$"); const iter=Number(p[1]); if(p.length!==4 || !(iter>=1000 && iter<=1000000)) return false; try{ return safeEq(b64(await pbkdf2(pw,unb64(p[2]),iter)),p[3]); }catch(e){ return false; } }
 // legacy accounts (old SHA-256 hash or plain text): accepted once, then upgraded at login
 return safeEq(await sha(pw),stored) || safeEq(pw,stored);
}
async function ensureTables(DB){
 if(tablesReady) return;
 await DB.prepare("CREATE TABLE IF NOT EXISTS signup_ips(ip TEXT, email TEXT, created_at TEXT, PRIMARY KEY(ip, email))").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS password_resets(token_hash TEXT PRIMARY KEY, user_id INTEGER, expires_at INTEGER, used INTEGER DEFAULT 0, created_at INTEGER)").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS login_attempts(key TEXT, ts INTEGER)").run();
 await DB.prepare("CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(key, ts)").run();
 await DB.prepare("CREATE TABLE IF NOT EXISTS anon_usage(ip TEXT PRIMARY KEY, c INTEGER DEFAULT 0)").run();
 tablesReady=true;
}
async function countAttempts(DB,key,windowMs){ const r=await DB.prepare("SELECT COUNT(*) as c FROM login_attempts WHERE key=? AND ts>?").bind(key,Date.now()-windowMs).first(); return r?r.c:0; }
async function addAttempt(DB,key){ await DB.prepare("INSERT INTO login_attempts(key,ts) VALUES(?,?)").bind(key,Date.now()).run(); }
async function sendResetEmail(env,to,link){
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.MAIL_FROM,to:[to],subject:"Reset your Ace Listo password",text:"We received a request to reset your Ace Listo password.\n\nOpen this link within 1 hour to choose a new password:\n"+link+"\n\nIf you did not ask for this, you can safely ignore this email. Your password will not change."})});
  return r.ok;
 }catch(e){ return false; }
}
function cleanStr(v,max){ return String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max); }
function cleanNum(v,def,min,max){ const n=parseInt(v,10); return Number.isFinite(n)?Math.min(max,Math.max(min,n)):def; }
function cleanListingInput(b){
 const type=TYPES.includes(b.type)?b.type:"House"; const tone=TONES.includes(b.tone)?b.tone:"Warm & Family"; const length=LENGTHS.includes(b.length)?b.length:"Medium";
 return { address:cleanStr(b.address,200), price:cleanStr(b.price,40), beds:cleanNum(b.beds,3,0,50), baths:cleanNum(b.baths,2,0,50), sqft:cleanNum(b.sqft,1400,1,1000000), type, tone, length, features:cleanStr(b.features,500) };
}

async function makeListing(b, env) {
  const addr = b.address || "Beautiful Home";
  const price = b.price || "$0";
  const beds = b.beds || 3;
  const baths = b.baths || 2;
  const sqft = b.sqft || 1400;
  const type = b.type || "House";
  const tone = b.tone || "Warm & Family";
  const len = b.length || "Medium";
  const features = b.features || "bright kitchen, spacious living room, quiet neighborhood";

  // 1. Generare reală prin Cloudflare Workers AI
  if (env && env.AI) {
    try {
      const prompt = `You are a top US real estate and Airbnb copywriter. Write high-converting listing copy in American English for:
- Property: ${beds}-bed, ${baths}-bath ${type} (${sqft} sq ft) at ${addr}
- Price: ${price}
- Key features: ${features}
- Tone: ${tone} | Length: ${len}

Respond ONLY with valid JSON in this exact format (no markdown, no extra text):
{
  "main": "main listing description matching the requested tone and length",
  "v1": "Family-focused variation starting with an emoji",
  "v2": "Luxury-focused variation starting with an emoji",
  "v3": "Value/Investment-focused variation starting with an emoji",
  "emails": ["email subject 1", "email subject 2", "email subject 3"],
  "social": "short engaging Instagram/Facebook caption with emojis and 3 hashtags"
}`;

      const response = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages: [
          { role: "system", content: "You output strictly valid JSON only." },
          { role: "user", content: prompt }
        ],
        max_tokens: 900
      });

      const raw = (response.response || "").trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const aiOut = JSON.parse(jsonMatch[0]);
        if (aiOut.main && aiOut.v1 && aiOut.v2 && aiOut.v3 && Array.isArray(aiOut.emails) && aiOut.social) {
          return { ...aiOut, addr, price, beds, baths, sqft, type };
        }
      }
    } catch (e) {
      // Dacă AI-ul dă eroare sau se atinge limita gratuită zilnică, trece automat la șablonul de rezervă
    }
  }

  // 2. Șablon de rezervă (Fallback garantat)
  const feat = features.split(",").map(s => s.trim()).filter(Boolean);
  let base = `Stunning ${beds}-bed ${type.toLowerCase()} in ${addr} — ${price}. ${sqft} sq ft, ${beds} beds, ${baths} baths. ${feat.join(", ")}. Perfect for buyers seeking space, natural light, and comfort. Move-in ready, close to schools, parks, and shops. Schedule a tour today!`;
  if (len === "Short") base = `Stunning ${beds}-bed in ${addr} — ${price}. ${sqft} sq ft, ${beds} beds, ${baths} baths. ${feat.slice(0, 2).join(", ")}. Move-in ready — book a tour!`;
  if (len === "Long") base += ` Enjoy mornings in the bright kitchen, evenings in the spacious living room, and weekends in a quiet, welcoming neighborhood. Ample storage, parking, and top-rated schools nearby. Schedule your private showing before it's gone!`;

  const v1 = `✨ FAMILY DREAM: ${base}`;
  const v2 = `🏡 LUXURY LIVING: Discover this elegant ${beds}-bed home in ${addr}. ${price} for ${sqft} sq ft of timeless style, comfort, and light. ${feat.join(", ")}. A rare opportunity — schedule your private tour.`;
  const v3 = `💰 SMART BUY: ${beds} beds, ${baths} baths, ${sqft} sq ft in ${addr} for ${price}. ${feat.join(", ")}. Prime location, strong value, and move-in ready.`;
  const emails = [
    `Just listed: ${beds}-bed in ${addr} — ${price}`,
    `New on market: ${addr} — ${beds} beds, ${sqft} sq ft`,
    `Open House this weekend: ${addr} — ${price}`
  ];
  const social = `🏡 JUST LISTED in ${addr}! ${beds} beds • ${baths} baths • ${sqft} sq ft • ${price}\n${feat.join(" • ")}\nDM to schedule a tour! #JustListed #RealEstate #${addr.split(",")[0].replace(/[^A-Za-z0-9]/g, "")}`;

  return { main: base, v1, v2, v3, emails, social, addr, price, beds, baths, sqft, type };
}

const HTML=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ace Listo - Create listings that sell in 10 seconds</title><meta name="description" content="Create real estate listings that sell in 10 seconds. AI listing generator for Zillow, Airbnb, Etsy. Property website, flyer PDF, social media text. Start free with 3 listings."><meta property="og:title" content="Ace Listo - Create listings that sell in 10 seconds"><meta name="robots" content="index, follow"><link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%230A1A3A'/><rect x='24' y='14' width='52' height='72' rx='8' fill='%23FFFFFF'/><text x='33' y='32' font-size='16' fill='%230A1A3A' font-family='Arial' font-weight='900'>A</text><polygon points='38,37 43,43 38,49 33,43' fill='%23FFC107'/><path d='M36 58L50 45L64 58' stroke='%230A1A3A' stroke-width='5' stroke-linecap='round' stroke-linejoin='round' fill='none'/><path d='M50 56L52.5 62.5L59 65L52.5 67.5L50 74L47.5 67.5L41 65L47.5 62.5L50 56Z' fill='%23FFC107'/></svg>"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#FFFBF0;color:#0A1A3A}header{background:#0A1A3A;color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10;transition:transform .3s ease}header.header-hidden{transform:translateY(-100%)}header a{color:#fff;text-decoration:none}.logo{font-size:24px;font-weight:900;cursor:pointer}.logo b{color:#FFC107}nav a{margin:0 10px;font-weight:700}.btn{background:#FFC107;color:#0A1A3A;border:0;padding:10px 18px;border-radius:999px;font-weight:900;cursor:pointer}.btn2{background:#fff;color:#0A1A3A;border:2px solid #0A1A3A;padding:8px 14px;border-radius:999px;font-weight:800;cursor:pointer}.hero{max-width:1100px;margin:18px auto;background:#fff;border-radius:20px;overflow:hidden;display:grid;grid-template-columns:1.1fr 1fr}.hero img{width:100%;height:100%;object-fit:cover;min-height:300px}.hero-txt{padding:32px}.hero-txt h1{font-size:44px;line-height:1.1;margin:8px 0}.card{max-width:1100px;margin:22px auto;background:#fff;border-radius:20px;padding:28px;box-shadow:0 4px 20px rgba(10,26,58,.06)}.steps{display:flex;gap:8px;flex-wrap:wrap}.step{padding:10px 14px;border-radius:999px;border:2px solid #E5E7EB;font-weight:800;cursor:pointer;background:#fff}.step.on{background:#0A1A3A;color:#fff;border-color:#0A1A3A}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}input,select,textarea{width:100%;padding:12px;border:2px solid #E5E7EB;border-radius:12px;font-size:15px}label{font-weight:800;font-size:13px}.plusminus{display:flex;gap:8px;align-items:center}.plusminus button{width:42px;height:42px;border-radius:50%;border:2px solid #0A1A3A;background:#fff;font-size:20px;font-weight:900;cursor:pointer}.plusminus b{font-size:20px;min-width:30px;text-align:center}.box{border:2px solid #FFE08A;background:#FFFBEB;border-radius:16px;padding:16px;margin-top:14px}.tplbtn{padding:8px 14px;border-radius:999px;border:2px solid #0A1A3A;background:#fff;font-weight:800;cursor:pointer}.tplbtn.on{background:#FFC107}.site{border-radius:16px;overflow:hidden;border:2px solid #E5E7EB}.site img{width:100%;height:280px;object-fit:cover;display:block}.price{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.plan{border:2px solid #E5E7EB;border-radius:16px;padding:18px;text-align:center}.plan.pop{border-color:#FFC107;background:#FFFBEB}.badge{background:#FFC107;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:900}.cookie{position:fixed;left:12px;right:12px;bottom:12px;background:#0A1A3A;color:#fff;padding:14px;border-radius:14px;display:flex;justify-content:space-between;gap:12px;z-index:20}.thumbs{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.thumbs img{width:100px;height:80px;object-fit:cover;border-radius:10px;border:2px solid #FFC107}.note{background:#FFF3CD;border:1px solid #FFC107;padding:10px;border-radius:10px;font-size:13px}@media(max-width:800px){.hero,.grid,.price{grid-template-columns:1fr}nav{display:none}}
@media(max-width:600px){
 header{flex-wrap:nowrap!important;gap:6px;padding:8px 10px;align-items:center}
 header .logo{font-size:17px;white-space:nowrap;flex-shrink:0}
 #topUser{display:none!important}
 header .btn, header #topLoginBtn{width:auto!important;padding:6px 12px!important;font-size:12px!important;flex-shrink:0;margin:0;border-radius:999px}
 .hero{margin:10px;border-radius:14px}
 .hero-txt{padding:16px}
 .hero-txt h1{font-size:26px!important;line-height:1.2}
 .card{margin:10px;padding:14px;border-radius:14px}
 .card .btn, .hero .btn{width:100%;padding:13px}
 .card .btn2{width:100%;margin-top:6px}
 .site img{height:180px}
 .cookie{flex-direction:column;text-align:center;left:8px;right:8px;bottom:8px}
 .cookie .btn{width:auto!important;padding:9px 22px!important}
}
@media print {
  body { background: #fff !important; }
  header, .hero, .card:not(#create), .steps, #step1, #step2, #step3, #step4, .cookie, button, .tplbtn, .note, #buyerName, #buyerEmail { display: none !important; }
  #create { box-shadow: none !important; margin: 0 !important; padding: 0 !important; }
  #create > h2, #create > p { display: none !important; }
  .box { border: none !important; background: #fff !important; padding: 8px 0 !important; margin: 0 !important; page-break-inside: avoid; }
  .box:nth-of-type(1), .box:nth-of-type(2), .box:nth-of-type(3), .box:nth-of-type(4) { display: none !important; }
  .site { border: 2px solid #0A1A3A !important; }
  .site img { height: 300px !important; }
}
</style></head><body>
<header id="mainHeader"><div class="logo" onclick="window.scrollTo({top:0,behavior:'smooth'})" style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
  <svg width="32" height="40" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="1.5" y="1.5" width="33" height="41" rx="5" fill="#FFFFFF" stroke="#FFC107" stroke-width="2"/>
    <text x="5.5" y="11.5" fill="#0A1A3A" font-size="8.5" font-weight="900" font-family="Arial,sans-serif">A</text>
    <polygon points="8,13.5 10.5,16.2 8,18.9 5.5,16.2" fill="#FFC107"/>
    <path d="M11 25L18 18.5L25 25" stroke="#0A1A3A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18 23.5L19.3 26.7L22.5 28L19.3 29.3L18 32.5L16.7 29.3L13.5 28L16.7 26.7L18 23.5Z" fill="#FFC107"/>
  </svg>
  <div style="display:flex;flex-direction:column;line-height:1.05;">
    <span style="font-size:23px;font-weight:900;letter-spacing:-0.5px;color:#FFFFFF;">Ace<b style="color:#FFC107;">Listo</b></span>
    <span style="font-size:9px;font-weight:700;letter-spacing:1.2px;color:#CBD5E1;text-transform:uppercase;">AI Listing Studio</span>
  </div>
</div><nav><a href="#create">Create</a><a href="#pricing">Pricing</a><a href="#my">My Listings</a></nav><div><span id="topUser" style="font-size:13px">Not logged in</span> <button class="btn" id="topLoginBtn" onclick="topLoginClick()">Login / Register</button></div></header>
<div class="hero"><div class="hero-txt"><span class="badge">AI-POWERED LISTING GENERATOR</span><h1>Your listing.<br>Live in 2 minutes.</h1><p>Enter your property details. AI writes the copy, builds the website, generates the QR code, and creates a print-ready PDF flyer. One flat fee, no subscription.</p><p><b>Start free — 3 listings.</b> Valid for 90 days. No card required.</p><div style='background:#FFFBEB;border:1px solid #FFE08A;border-radius:12px;padding:12px;font-size:13px'><b>Example:</b><br><span style='color:#888'>Before: “Nice house, 3 beds.”</span><br><b>After AI:</b> “Stunning 3-bed family home in Brooklyn — bright kitchen, quiet street, close to schools. Book a tour!”</div><button class="btn" onclick="document.getElementById('create').scrollIntoView()">Create My Listing →</button><p style="font-size:13px">✅ Zillow • Airbnb • Etsy ready &nbsp;•&nbsp; 🇺🇸 American English</p></div><img src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80" alt="Beautiful American family home"></div>
<div class="card" id="auth"><h2>👤 Login / Register</h2><p id="authMsg" style="font-size:13px;color:#666">Log in to see your saved listings.</p><div class="grid"><div><label>Email</label><input id="email" placeholder="you@email.com"></div><div><label>Password</label><div style="display:flex;gap:6px"><input id="pass" type="password" placeholder="password" style="flex:1"><button type="button" onclick="togglePass()" style="padding:12px 14px;border-radius:12px;border:2px solid #0A1A3A;background:#fff;cursor:pointer;font-size:18px">👁</button></div><p style="font-size:12px;margin:6px 0 0"><a href="#" onclick="resetPass();return false;">Forgot your password? Reset it</a></p></div></div><br><button class="btn" id="loginBtn" onclick="doAuth('login')">Login</button> <button class="btn2" onclick="doAuth('register')">Register — Get 3 Free</button> <button class="btn2" onclick="logout()">Logout</button></div>
<div class="card" id="resetCard" style="display:none"><h2>🔑 Set a new password</h2><p style="font-size:13px;color:#666">Enter your new password (at least 8 characters).</p><input id="newPassReset" type="password" placeholder="New password"><br><br><button class="btn" onclick="submitReset()">Save new password</button></div>
<div class="card" id="create"><h2>📝 Create your listing</h2><p>Fill in, generate, copy. Done. <span id="credits">Credits left: -</span></p>
<div class="steps"><button class="step on" id="s1" onclick="showStep(1)">1 Property Details</button><button class="step" id="s2" onclick="showStep(2)">2 Listing Details</button><button class="step" id="s3" onclick="showStep(3)">3 Photos (Max 3)</button><button class="step" id="s4" onclick="showStep(4)">4 Agent Details</button></div>
<div id="step1"><br><div class="grid"><div><label>Address / Location (City, State)</label><input id="address" placeholder="123 Main St, Brooklyn, NY"></div><div><label>Price</label><input id="price" placeholder="$875,000"></div><div><label>Bedrooms</label><div class="plusminus"><button onclick="chg('beds',-1)">-</button><b id="bedsV">3</b><button onclick="chg('beds',1)">+</button></div></div><div><label>Bathrooms</label><div class="plusminus"><button onclick="chg('baths',-1)">-</button><b id="bathsV">2</b><button onclick="chg('baths',1)">+</button></div></div><div><label>Size sqft</label><input id="sqft" value="1400"></div><div><label>Type</label><select id="type"><option>House</option><option>Apartment</option><option>Condo</option><option>Airbnb</option><option>Etsy / Product</option></select></div></div><br><button class="btn" onclick="showStep(2)">Next - Listing Details →</button></div>
<div id="step2" style="display:none"><br><div class="grid"><div><label>Tone</label><select id="tone"><option>Warm & Family</option><option>Luxury</option><option>Modern</option><option>Cozy</option></select></div><div><label>Length</label><select id="length"><option>Short</option><option selected>Medium</option><option>Long</option></select></div><div style="grid-column:1/-1"><label>Features (comma separated)</label><input id="features" value="bright kitchen, spacious living room, quiet neighborhood, close to schools"></div></div><br><button class="btn" onclick="showStep(3)">Next - Photos →</button></div>
<div id="step3" style="display:none"><br><div class="note"><b>📸 Host upload — MAX 3 photos, MAX 1 MB per photo.</b><br>Photos are NOT saved to the database. They are used only for the Website + Flyer preview. If you do not add photos, the demo photo is used.<br><b>Host = the agent / owner</b> — they upload the real photos of the property.</div><br><label>Choose photos (max 3)</label><input type="file" id="photos" accept="image/*" multiple onchange="loadPhotos(this)"><div class="thumbs" id="thumbs"></div><p id="photoMsg" style="font-size:13px;color:#B45309"></p><br><button class="btn" onclick="showStep(4)">Next - Agent Details →</button></div>
<div id="step4" style="display:none"><br><div class="grid"><div><label>Agent Name</label><input id="agentName" placeholder="Mihai"></div><div><label>Agent Phone</label><input id="agentPhone" placeholder="+1 555 123 4567"></div><div><label>Agent Email</label><input id="agentEmail" placeholder="agent@email.com"></div><div><label>Agency</label><input id="agency" placeholder="Ace Listo Realty"></div></div><br><button class="btn" style="font-size:18px;padding:14px 26px" onclick="generate()">✨ Generate Description</button><p style="font-size:13px">Uses 1 credit. You have <span id="credits2">-</span> credits.</p></div>
<div class="box"><h3>Your Listing:</h3><p id="mainOut">Your description will appear here.</p><button class="btn2" onclick="copyTxt('mainOut')">Copy</button></div>
<div class="box"><h3>✨ 3 Variations - Pick your favorite</h3><div id="vars"><p>Generate to see 3 variations.</p></div></div>
<div class="box"><h3>📧 3 Email Subject Lines</h3><div id="emails"><p>Generate to see email subjects.</p></div></div>
<div class="box"><h3>📱 Social Media</h3><p id="socialOut">Social caption will appear here after you Generate.</p><button class="btn2" onclick="copyTxt('socialOut')">Copy Social</button></div>
<div class="box"><h3>🌐 Property Website - Preview</h3><div><button class="tplbtn on" onclick="setTpl('classic',this)">Classic</button> <button class="tplbtn" onclick="setTpl('luxe',this)">Luxe Editorial</button> <button class="tplbtn" onclick="setTpl('sanctuary',this)">Sanctuary</button> <button class="tplbtn" onclick="setTpl('horizon',this)">Horizon</button></div><br><div class="site" id="sitePrev"><img id="siteImg" src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80"><div style="padding:16px"><h2 id="siteTitle">Your property website will appear here.</h2><p id="siteDesc">Generate to see preview.</p><div style="display:flex;gap:14px;flex-wrap:wrap"><div style="flex:1"><b>LISTED BY</b><br><span id="siteAgent">Agent</span></div><div style="flex:1"><b>I am interested</b><br><input id="buyerName" placeholder="Your name"><input id="buyerEmail" placeholder="Your email" style="margin-top:6px"><button class="btn" style="margin-top:6px" onclick="alert('Thank you! The agent will contact you.')">Send Interest</button></div></div></div></div></div>
<div class="box" id="flyerBox"><h3>🖨 Print-Ready PDF Flyer &amp; QR Code</h3><div style="display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div style="flex:1;min-width:220px"><p id="flyerOut">Flyer text will appear here after you Generate.</p></div><div style="text-align:center;background:#fff;padding:10px;border:2px solid #0A1A3A;border-radius:12px"><img id="qrImg" alt="Property QR Code" style="width:120px;height:120px;display:block"><span style="font-size:11px;font-weight:800;color:#0A1A3A;display:block;margin-top:4px">Scan for Info</span></div></div><br><button class="btn" onclick="window.print()">Print / Save as PDF</button></div></div>
<div class="card" id="my"><h2>📂 My Generations - Saved securely on server</h2><p>See them from any phone after you log in.</p><div id="myList">Log in to see your saved generations.</div></div>
<div class="card" id="accountCard" style="display:none"><h2>🔒 Change password</h2><div class="grid"><div><label>Current password</label><input id="oldPass" type="password" placeholder="Current password"></div><div><label>New password (min. 8 characters)</label><input id="newPass" type="password" placeholder="New password"></div></div><br><button class="btn" onclick="changePass()">Change password</button></div>
<div class="card" id="pricing"><h2>💰 Pricing - USD</h2><p>Start free with 3 listings. When you run out, pick a plan.</p><div class="price"><div class="plan"><h3>Free</h3><h2>$0</h2><p>3 total, one time<br>0 images</p></div><div class="plan"><h3>Starter</h3><h2>$5 / month</h2><p>10 texts + 3 images</p></div><div class="plan pop"><span class="badge">MOST POPULAR</span><h3>Pro</h3><h2>$12 / month</h2><p>50 texts + 10 images<br>Max 10 / day</p></div><div class="plan"><h3>Business</h3><h2>$39 / month</h2><p>200 texts + 50 images</p></div></div><p style="font-size:13px;color:#666">30-day money-back if you used fewer than 10 credits.</p></div>
<div class="card" style="text-align:center;padding:18px"><h2 style="margin:6px">Your first 3 listings are on us.</h2><button class="btn" style="max-width:300px" onclick="document.getElementById('create').scrollIntoView()">Start Free →</button></div>
<div class="cookie" id="cookieBar">🍪 We use cookies to improve your experience. <button class="btn" onclick="acceptCookies()">Got it</button></div>
<script>
let beds=3,baths=2,currentTpl='classic',photos=[]; const demoImg="https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80";
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function chg(k,d){ if(k=='beds'){beds=Math.max(0,beds+d);document.getElementById('bedsV').innerText=beds;} else {baths=Math.max(0,baths+d);document.getElementById('bathsV').innerText=baths;} }
function showStep(n){ [1,2,3,4].forEach(i=>{document.getElementById('step'+i).style.display=i==n?'block':'none';document.getElementById('s'+i).classList.toggle('on',i==n);}); }
function loadPhotos(inp){ photos=[]; document.getElementById('thumbs').innerHTML=''; document.getElementById('photoMsg').innerText=''; const files=[...inp.files].slice(0,3); if(inp.files.length>3) document.getElementById('photoMsg').innerText='Only the first 3 photos are used.'; files.forEach(f=>{ if(f.size>1024*1024){ document.getElementById('photoMsg').innerText+=' '+f.name+' is too large (over 1 MB).'; return; } const r=new FileReader(); r.onload=e=>{ photos.push(e.target.result); const im=document.createElement('img'); im.src=e.target.result; document.getElementById('thumbs').appendChild(im); if(photos[0]) document.getElementById('siteImg').src=photos[0]; }; r.readAsDataURL(f); }); }
function setTpl(t,el){ currentTpl=t; document.querySelectorAll('.tplbtn').forEach(b=>b.classList.remove('on')); if(el) el.classList.add('on'); const p=document.getElementById('sitePrev'); if(t=='classic') p.style.fontFamily='Arial'; if(t=='luxe') p.style.fontFamily='Georgia,serif'; if(t=='sanctuary') p.style.fontFamily='Georgia,serif'; if(t=='horizon') p.style.fontFamily='Arial'; }
function copyTxt(id){ const t=document.getElementById(id).innerText; navigator.clipboard.writeText(t); alert('Copied!'); }
async function doAuth(mode){ const msg=document.getElementById('authMsg'); const btn=document.getElementById('loginBtn'); const email=document.getElementById('email').value.trim(); const pass=document.getElementById('pass').value; if(!email||!pass){ msg.innerText='Please enter your email and password first.'; alert('Please enter your email and password first.'); return; } msg.innerText='Checking... please wait a moment...'; if(btn) btn.innerText='Checking...'; try{ const r=await fetch('/api/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})}); let d={}; try{ d=await r.json(); }catch(e){ msg.innerText='The server did not return valid JSON. Status: '+r.status; alert('The server did not respond. Status: '+r.status); if(btn) btn.innerText='Login'; return; } if(!r.ok){ msg.innerText=d.error||'Login error'; alert(d.error||'Error'); if(btn) btn.innerText='Login'; return; } msg.innerText='Welcome! You are logged in as '+email+' — taking you to Create...'; document.getElementById('auth').style.display='none'; const _tb=document.getElementById('topLoginBtn'); if(_tb) _tb.innerText='Logout'; document.getElementById('topUser').innerText='Logged in: '+email; await loadMe(); document.getElementById('create').scrollIntoView({behavior:'smooth'}); }catch(e){ msg.innerText='Connection error: '+e.message; alert('Connection error: '+e.message); } if(btn) btn.innerText='Login'; }

async function logout(){ await fetch('/api/logout',{method:'POST'}); loadMe(); }
function togglePass(){ const p=document.getElementById('pass'); p.type=p.type==='password'?'text':'password'; }
async function resetPass(){ const email=document.getElementById('email').value.trim(); if(!email){ alert('Please enter your email above first.'); return; } try{ const r=await fetch('/api/forgot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } alert('If an account exists for that email, we have sent a password reset link. Check your inbox and spam folder. The link is valid for 1 hour.'); }catch(e){ alert('Connection error: '+e.message); } }
async function submitReset(){ const np=document.getElementById('newPassReset').value; if(np.length<8){ alert('The new password must be at least 8 characters.'); return; } const token=(location.hash.match(/reset=([a-f0-9]+)/)||[])[1]; if(!token){ alert('This reset link is invalid.'); return; } try{ const r=await fetch('/api/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password:np})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } history.replaceState(null,'',location.pathname); document.getElementById('newPassReset').value=''; document.getElementById('resetCard').style.display='none'; document.getElementById('auth').style.display='block'; alert('Password changed! Please log in with your new password.'); loadMe(); }catch(e){ alert('Connection error: '+e.message); } }
async function changePass(){ const oldPassword=document.getElementById('oldPass').value; const newPassword=document.getElementById('newPass').value; if(!oldPassword||!newPassword){ alert('Please fill in both password fields.'); return; } if(newPassword.length<8){ alert('The new password must be at least 8 characters.'); return; } try{ const r=await fetch('/api/change-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oldPassword,newPassword})}); const d=await r.json(); if(!r.ok){ alert(d.error||'Error'); return; } document.getElementById('oldPass').value=''; document.getElementById('newPass').value=''; alert('Password changed successfully.'); }catch(e){ alert('Connection error: '+e.message); } }
function checkResetHash(){ if(/reset=[a-f0-9]+/.test(location.hash)){ const c=document.getElementById('resetCard'); c.style.display='block'; c.scrollIntoView(); } }
function topLoginClick(){ const btn=document.getElementById('topLoginBtn'); if(btn && btn.innerText==='Logout'){ logout(); } else { const a=document.getElementById('auth'); if(a){ a.style.display='block'; a.scrollIntoView(); } } }
async function loadMe(){ const r=await fetch('/api/me'); const d=await r.json(); if(d.user){ document.getElementById('accountCard').style.display='none'; document.getElementById('auth').style.display='none'; const tb=document.getElementById('topLoginBtn'); if(tb) tb.innerText='Logout'; document.getElementById('topUser').innerText='Logged in: '+d.user.email+' • '+d.user.credits+' credits'; document.getElementById('credits').innerText='Credits left: '+d.user.credits; document.getElementById('credits2').innerText=d.user.credits; document.getElementById('authMsg').innerText='Logged in as '+d.user.email; const m=await fetch('/api/my'); const md=await m.json(); document.getElementById('myList').innerHTML=md.items.map(x=>'<div style="border:1px solid #eee;padding:10px;border-radius:10px;margin-top:8px"><b>'+esc(x.address||x.title||'')+'</b> — '+esc(String(x.listing_text||x.description||'').slice(0,120))+'</div>').join('')||'No generations yet.'; } else { document.getElementById('accountCard').style.display='none'; const tb2=document.getElementById('topLoginBtn'); if(tb2) tb2.innerText='Login / Register'; const aa=document.getElementById('auth'); if(aa) aa.style.display='block'; document.getElementById('topUser').innerText='Not logged in'; document.getElementById('credits').innerText='Credits left: -'; } }
async function generate(){
  const body={address:document.getElementById('address').value,price:document.getElementById('price').value,beds,baths,sqft:document.getElementById('sqft').value,type:document.getElementById('type').value,tone:document.getElementById('tone').value,length:document.getElementById('length').value,features:document.getElementById('features').value};
  const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();
  if(!r.ok){ alert(d.error||'Error'); return; }
  const o=d.out;
  document.getElementById('mainOut').innerText=o.main;
  document.getElementById('vars').innerHTML='<div><b>Variation 1 - Family</b><p>'+esc(o.v1)+'</p></div><div><b>Variation 2 - Luxury</b><p>'+esc(o.v2)+'</p></div><div><b>Variation 3 - Smart Buy</b><p>'+esc(o.v3)+'</p></div>';
  document.getElementById('emails').innerHTML='<div>1. '+esc(o.emails[0])+'</div><div>2. '+esc(o.emails[1])+'</div><div>3. '+esc(o.emails[2])+'</div>';
  document.getElementById('socialOut').innerText=o.social;
  document.getElementById('siteTitle').innerText=o.addr+' — '+o.price;
  document.getElementById('siteDesc').innerText=o.main;
  document.getElementById('siteAgent').innerText=(document.getElementById('agentName').value||'Agent')+' • '+(document.getElementById('agentPhone').value||'');
  document.getElementById('flyerOut').innerText=o.main+'\\n\\n'+o.addr+' • '+o.price+' • Contact: '+(document.getElementById('agentName').value||'Agent');
  const qrEl=document.getElementById('qrImg');
if(qrEl){
  const qrText=encodeURIComponent((o.addr||'Property')+' - '+(o.price||'')+' | Contact: '+(document.getElementById('agentPhone').value||'https://acelisto.com'));
  qrEl.src=qrEndpoint+qrText;
}

  if(photos[0]) document.getElementById('siteImg').src=photos[0];
  loadMe();
  window.scrollTo({top:document.getElementById('mainOut').offsetTop-100,behavior:'smooth'});
}
let lastScroll=0; window.addEventListener('scroll',()=>{ const h=document.getElementById('mainHeader'); if(!h) return; const y=window.scrollY; if(y>120 && y>lastScroll){ h.classList.add('header-hidden'); } else { h.classList.remove('header-hidden'); } lastScroll=y; },{passive:true}); function acceptCookies(){ try{localStorage.setItem('ace_cookies','yes');}catch(e){} document.getElementById('cookieBar').style.display='none'; } try{ if(localStorage.getItem('ace_cookies')==='yes'){ document.getElementById('cookieBar').style.display='none'; } }catch(e){}
const qrEndpoint = atob('aHR0cHM6Ly9hcGkucXJzZXJ2ZXIuY29tL3YxL2NyZWF0ZS1xci1jb2RlLz9zaXplPTE1MHgxNTAmZGF0YT0=');
const initQr = document.getElementById('qrImg');
if(initQr) initQr.src = qrEndpoint + encodeURIComponent('https://acelisto.com');
loadMe(); checkResetHash();
</script></body></html>`;
