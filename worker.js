// AceListAI - Real Worker + D1
// Binding name in Cloudflare: DB -> D1 database acelistai-db
// How to use: In Cloudflare > Workers > acelistai-demo > Edit Code > paste this whole file > Deploy
// Then Settings > Bindings > Add D1 > Variable name: DB > Database: acelistai-db > Save > Deploy again

const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AceListAI - Listings that win</title><style>body{font-family:Arial,sans-serif;margin:0;background:#f8fafc;color:#0f172a}header{background:#fff;box-shadow:0 2px 20px rgba(0,0,0,.06);padding:14px 24px;display:flex;justify-content:space-between;align-items:center} .logo{font-size:26px;font-weight:900} .logo span{color:#2563eb} .btn{background:linear-gradient(135deg,#2563eb,#06b6d4);color:#fff;border:0;padding:13px 22px;border-radius:999px;font-size:15px;font-weight:700;cursor:pointer} .btn2{background:#0f172a} .wrap{max-width:1080px;margin:0 auto;padding:0 20px 40px} .hero{background:linear-gradient(135deg,#0f172a,#1e40af,#06b6d4);color:#fff;border-radius:28px;padding:44px 32px;text-align:center;margin-top:22px} .hero h1{font-size:42px;line-height:1.05;margin:14px 0} .card{background:#fff;border-radius:24px;padding:28px;margin-top:22px;box-shadow:0 10px 30px rgba(0,0,0,.06)} input,select,textarea{width:100%;padding:13px;margin:6px 0 10px;border:1.5px solid #e2e8f0;border-radius:12px;font-size:15px} label{font-weight:700;font-size:13px} .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px} .out{background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:16px;padding:20px;white-space:pre-wrap;line-height:1.6} .price{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:14px} .price div{border:2px solid #e2e8f0;border-radius:20px;padding:18px;text-align:center} .price .hot{border-color:#2563eb;background:#eff6ff} @media(max-width:750px){.grid,.price{grid-template-columns:1fr}}</style></head><body><header><div class="logo">AceListAI <span>• LISTINGS THAT WIN</span></div><div id="authArea"><button class="btn" onclick="showAuth()">Autentificare / Înregistrare</button></div></header><div class="wrap"><div class="hero"><div style="background:rgba(255,255,255,.2);display:inline-block;padding:6px 14px;border-radius:999px;font-size:13px">REAL VERSION • Connected to D1 Database • Free: 3 total, one time</div><h1>Listings that sell<br>in 10 seconds.</h1><p>Real product. Users, credits and generations are saved on the server in Cloudflare D1, not in your browser.</p><button class="btn" style="background:#fff;color:#0f172a" onclick="document.getElementById('gen').scrollIntoView()">Start Free - Get 3 Free</button><p style="font-size:13px;opacity:.9" id="serverStatus">Checking server connection...</p></div><div class="card" id="gen"><h2>Create your listing</h2><p>Logged in as: <b id="who">Not logged in - please Register</b> | Credits left: <b id="credits">-</b></p><div class="grid"><div><label>Listing Type</label><select id="type"><option>House</option><option>Apartment</option><option>Condo</option><option>Airbnb</option><option>Etsy Product</option><option>Commercial</option></select></div><div><label>Location (City, State)</label><input id="loc" value="Austin, TX"></div><div><label>Price</label><input id="price" value="1800"></div><div><label>Bedrooms</label><input id="beds" value="2"></div><div><label>Bathrooms</label><input id="baths" value="2"></div><div><label>Size sqft</label><input id="sqft" value="950"></div></div><label>Tone</label><select id="tone"><option>Premium</option><option>Friendly</option><option>Luxury</option><option>Short</option><option>Professional</option></select><label>Key Features</label><textarea id="feat">Big kitchen, nice garden, near school, quiet street, large balcony, parking</textarea><button class="btn" style="width:100%;padding:16px" onclick="generate()">Generate Description - 1 credit (from D1)</button><h3>Your Listing:</h3><div class="out" id="out">Your description will appear here.</div><button class="btn btn2" onclick="copyOut()">Copy</button></div><div class="card" id="my"><h2>My Generations - From Server (D1)</h2><div id="list">Login to see your saved generations from the server.</div><button class="btn" onclick="loadMy()">Refresh My Generations</button></div><div class="card" id="pricing"><h2>Pricing - USD</h2><div class="price"><div><h3>Free</h3><p><b>$0</b></p><p>3 total, one time<br>0 images</p></div><div><h3>Starter</h3><p><b>$5 / month</b></p><p>10 texts + 3 images</p></div><div class="hot"><h3>Pro MOST POPULAR</h3><p><b>$12 / month</b></p><p>50 texts + 10 images<br>Max 10 / day</p></div><div><h3>Business</h3><p><b>$39 / month</b></p><p>200 texts + 50 images</p></div></div><p style="color:#64748b;font-size:13px">30-day money-back if you used less than 10 credits. If you used all credits, no refund, because you had 3 free to test.</p></div></div><div id="authModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.5);align-items:center;justify-content:center"><div style="background:#fff;padding:26px;border-radius:20px;max-width:360px;width:92%"><h2>Register / Login</h2><input id="email" placeholder="Email"><input id="pass" type="password" placeholder="Password"><button class="btn" style="width:100%" onclick="doAuth()">Create account - Get 3 Free in D1</button><button class="btn btn2" style="width:100%;margin-top:8px" onclick="closeAuth()">Close</button><p style="font-size:12px;color:#64748b">Account is saved in D1 on the server. You can login from any phone.</p></div></div><script>
let token = localStorage.getItem('acelist_token') || '';
let userEmail = localStorage.getItem('acelist_email') || '';
function showAuth(){document.getElementById('authModal').style.display='flex'}
function closeAuth(){document.getElementById('authModal').style.display='none'}
function renderAuthArea(){ var a=document.getElementById('authArea'); if(!a) return; if(userEmail){ a.innerHTML = '<span style="font-weight:700;font-size:14px;margin-right:10px">✅ Conectat: '+userEmail+'</span><button class="btn" style="background:#dc2626" onclick="doLogout()">Ie\u0219ire</button>'; } else { a.innerHTML = '<button class="btn" onclick="showAuth()">Autentificare / \u00cenregistrare</button>'; } }
function doLogout(){ token=''; userEmail=''; localStorage.removeItem('acelist_token'); localStorage.removeItem('acelist_email'); renderAuthArea(); updateWho(); document.getElementById('credits').innerText='-'; document.getElementById('list').innerHTML='Login to see your saved generations from the server.'; }
function updateWho(){document.getElementById('who').innerText = userEmail ? userEmail : 'Not logged in'; renderAuthArea();}
async function checkServer(){ try{ let r = await fetch('/api/health'); let j = await r.json(); document.getElementById('serverStatus').innerText = 'Server: ' + j.status + ' | DB: ' + j.db + ' | Tables ready: ' + j.tables; }catch(e){ document.getElementById('serverStatus').innerText = 'Server: cannot connect - did you Deploy and add D1 Binding DB?'; } if(userEmail){ updateWho(); loadMy(); } }
async function doAuth(){ let email=document.getElementById('email').value.trim(); let pass=document.getElementById('pass').value; if(!email||!pass){alert('Enter email + password');return} let r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})}); let j=await r.json(); if(j.error){alert(j.error);return} token=j.token; userEmail=email; localStorage.setItem('acelist_token',token); localStorage.setItem('acelist_email',email); updateWho(); renderAuthArea(); closeAuth(); alert('Welcome! You have '+j.credits+' free credits in D1.'); loadMy(); }
async function generate(){ if(!token){alert('Please Register / Login first - credits are on the server.'); showAuth(); return} let body={type:document.getElementById('type').value,loc:document.getElementById('loc').value,price:document.getElementById('price').value,beds:document.getElementById('beds').value,baths:document.getElementById('baths').value,sqft:document.getElementById('sqft').value,tone:document.getElementById('tone').value,feat:document.getElementById('feat').value}; let r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body)}); let j=await r.json(); if(j.error){alert(j.error);return} document.getElementById('out').innerText=j.title+'\\n\\n'+j.description; document.getElementById('credits').innerText=j.credits_left; loadMy(); }
async function loadMy(){ if(!token) return; let r=await fetch('/api/my',{headers:{'Authorization':'Bearer '+token}}); let j=await r.json(); if(j.credits!==undefined) document.getElementById('credits').innerText=j.credits; if(j.items) document.getElementById('list').innerHTML = j.items.length? j.items.map(s=>'<div style="background:#f8fafc;padding:12px;border-radius:12px;margin:8px 0;white-space:pre-wrap">'+s.title+'\\n\\n'+s.description+'</div>').join('') : 'No generations yet.'; }
function copyOut(){ navigator.clipboard.writeText(document.getElementById('out').innerText); alert('Copied!'); }
renderAuthArea(); checkServer();
</script></body></html>`;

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
      const title = `${b.tone} ${b.type} in ${b.loc} - ${b.beds} Bed / ${b.baths} Bath, ${b.sqft} sqft`;
      const description = `Welcome to modern living in ${b.loc}. This stunning ${b.beds}-bed, ${b.baths}-bath ${String(b.type).toLowerCase()} offers ${b.sqft} sqft of bright, open space, featuring ${b.feat}. Perfect for families and professionals. Price: $${b.price}. Schedule your private tour today - homes in ${b.loc} go fast!`;
      await DB.prepare(`UPDATE users SET credits = credits - 1 WHERE id=?`).bind(user.id).run();
      await DB.prepare(`INSERT INTO generations (user_id, title, description) VALUES (?, ?, ?)`).bind(user.id, title, description).run();
      const updated = await DB.prepare(`SELECT credits FROM users WHERE id=?`).bind(user.id).first();
      return json({title, description, credits_left: updated.credits});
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
