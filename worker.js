const HTML = `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AceListAI - Anunțuri care vând</title>
<style>
*{box-sizing:border-box} body{font-family:Inter,system-ui,Arial,sans-serif;margin:0;background:#f6f7fb;color:#111827}
header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-bottom:1px solid #e5e7eb;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.logo{font-size:24px;font-weight:900;letter-spacing:-.5px} .logo span{background:linear-gradient(90deg,#4f46e5,#06b6d4);-webkit-background-clip:text;background-clip:text;color:transparent}
.btn{background:linear-gradient(135deg,#4f46e5,#06b6d4);color:#fff;border:0;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(79,70,229,.25)}
.btn:hover{transform:translateY(-1px)} .btn2{background:#111827;box-shadow:none} .btn-white{background:#fff;color:#111827;box-shadow:0 8px 20px rgba(0,0,0,.15)}
.wrap{max-width:1100px;margin:0 auto;padding:0 20px 50px}
.hero{background:linear-gradient(135deg,#111827,#4f46e5 55%,#06b6d4);color:#fff;border-radius:28px;padding:48px 32px;text-align:center;margin-top:22px;box-shadow:0 20px 50px rgba(79,70,229,.25)}
.hero h1{font-size:46px;line-height:1.02;margin:16px 0;letter-spacing:-1px} .hero p{opacity:.92;font-size:17px;max-width:640px;margin:0 auto 22px}
.badge{background:rgba(255,255,255,.18);display:inline-block;padding:7px 14px;border-radius:999px;font-size:13px;font-weight:700}
.card{background:#fff;border-radius:24px;padding:28px;margin-top:22px;box-shadow:0 12px 30px rgba(0,0,0,.06);border:1px solid #eef2ff}
input,select,textarea{width:100%;padding:13px;margin:6px 0 12px;border:1.5px solid #e5e7eb;border-radius:14px;font-size:15px;background:#f9fafb} input:focus,select:focus,textarea:focus{outline:none;border-color:#4f46e5;background:#fff}
label{font-weight:700;font-size:13px;color:#374151} .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.status{display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:#eef2ff;border:1px solid #c7d2fe;border-radius:14px;padding:12px 14px;font-size:14px}
.out{background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:16px;padding:20px;white-space:pre-wrap;line-height:1.65;font-size:15px}
.price{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:14px} .price div{border:2px solid #e5e7eb;border-radius:20px;padding:20px;text-align:center;background:#fff} .price .hot{border-color:#4f46e5;background:#eef2ff;transform:scale(1.02)}
.pill{display:inline-block;background:#dcfce7;color:#166534;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:800}
@media(max-width:750px){.grid,.price{grid-template-columns:1fr}.hero h1{font-size:34px}header{justify-content:center;text-align:center}}
</style></head><body>
<header><div class="logo">AceListAI <span>• ANUNȚURI CARE VÂND</span></div><div id="authArea"><button class="btn" onclick="showAuth()">Autentificare / Înregistrare</button></div></header>
<div class="wrap">
<div class="hero"><div class="badge">✨ VERSIUNE REALĂ • Conectat la baza de date D1 • 3 gratuite</div><h1>Anunțuri care vând<br>în 10 secunde.</h1><p>Scrie detaliile, apasă Generează, copiezi și postezi. Contul, creditele și anunțurile tale sunt salvate pe server, nu în telefon.</p><button class="btn btn-white" onclick="document.getElementById('gen').scrollIntoView({behavior:'smooth'})">Începe Gratis - Ai 3 Credite →</button><p style="font-size:13px;opacity:.9;margin-top:14px" id="serverStatus">Se verifică serverul...</p></div>
<div class="card" id="gen"><h2 style="margin:0">📝 Creează-ți anunțul</h2><p style="color:#6b7280">Completezi, generezi, copiezi. Gata.</p><div class="status">👤 Conectat ca: <b id="who">Neautentificat</b> &nbsp;|&nbsp; 💳 Credite rămase: <b id="credits">-</b> &nbsp; <span class="pill">3 GRATUITE</span></div><br>
<div class="grid"><div><label>Tip anunț</label><select id="type"><option>Casă</option><option>Apartament</option><option>Condo</option><option>Airbnb</option><option>Produs Etsy</option><option>Comercial</option></select></div><div><label>Locație (Oraș, Stat)</label><input id="loc" value="Austin, TX"></div><div><label>Preț ($ / lună)</label><input id="price" value="1800"></div><div><label>Dormitoare</label><input id="beds" value="2"></div><div><label>Băi</label><input id="baths" value="2"></div><div><label>Suprafață sqft</label><input id="sqft" value="950"></div></div>
<label>Ton</label><select id="tone"><option>Premium</option><option>Friendly</option><option>Luxury</option><option>Short</option><option>Professional</option></select>
<label>Caracteristici cheie</label><textarea id="feat">Bucătărie mare, grădină frumoasă, aproape de școală, stradă liniștită, balcon mare, parcare</textarea>
<button class="btn" style="width:100%;padding:16px;font-size:16px" onclick="generate()">✨ Generează Anunțul - 1 credit</button>
<h3>Anunțul tău:</h3><div class="out" id="out">Anunțul tău va apărea aici.</div><br><button class="btn btn2" onclick="copyOut()">📋 Copiază</button></div>
<div class="card" id="my"><h2 style="margin:0">📂 Anunțurile mele - Salvate pe server</h2><p style="color:#6b7280">Le vezi de pe orice telefon, după ce te loghezi.</p><div id="list">Loghează-te ca să vezi anunțurile tale salvate.</div><br><button class="btn" onclick="loadMy()">🔄 Reîmprospătează</button></div>
<div class="card" id="pricing"><h2 style="margin:0">💰 Prețuri - USD</h2><p style="color:#6b7280">Începi gratis cu 3. Când se termină, alegi un plan.</p><div class="price"><div><h3>Gratuit</h3><p><b style="font-size:26px">$0</b></p><p>3 în total, o dată<br>0 poze</p></div><div><h3>Starter</h3><p><b style="font-size:26px">$5 / lună</b></p><p>10 texte + 3 poze</p></div><div class="hot"><h3>Pro ⭐ CEL MAI POPULAR</h3><p><b style="font-size:26px">$12 / lună</b></p><p>50 texte + 10 poze<br>Max 10 / zi</p></div><div><h3>Business</h3><p><b style="font-size:26px">$39 / lună</b></p><p>200 texte + 50 poze</p></div></div><p style="color:#6b7280;font-size:13px">Garanție 30 de zile dacă ai folosit mai puțin de 10 credite. Dacă ai folosit toate creditele, nu se returnează, pentru că ai avut 3 gratis ca să testezi.</p></div>
</div>
<div id="authModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);align-items:center;justify-content:center;z-index:50"><div style="background:#fff;padding:28px;border-radius:22px;max-width:380px;width:92%;box-shadow:0 30px 60px rgba(0,0,0,.3)"><h2 style="margin:0">Bun venit 👋</h2><p style="color:#6b7280">Fă-ți cont și primești 3 credite gratis.</p><input id="email" placeholder="Email"><input id="pass" type="password" placeholder="Parolă"><button class="btn" style="width:100%" onclick="doAuth()">Creează cont - Primești 3 Gratis</button><button class="btn btn2" style="width:100%;margin-top:8px" onclick="closeAuth()">Închide</button><p style="font-size:12px;color:#6b7280">Contul e salvat pe server. Te poți loga de pe orice telefon.</p></div></div>
<script>
let token = localStorage.getItem('acelist_token') || '';
let userEmail = localStorage.getItem('acelist_email') || '';
function showAuth(){document.getElementById('authModal').style.display='flex'}
function closeAuth(){document.getElementById('authModal').style.display='none'}
function renderAuthArea(){ var a=document.getElementById('authArea'); if(!a) return; if(userEmail){ a.innerHTML = '<span style="font-weight:700;font-size:14px;margin-right:10px">✅ Conectat: '+userEmail+'</span><button class="btn" style="background:#dc2626" onclick="doLogout()">Ieșire</button>'; } else { a.innerHTML = '<button class="btn" onclick="showAuth()">Autentificare / Înregistrare</button>'; } }
function doLogout(){ token=''; userEmail=''; localStorage.removeItem('acelist_token'); localStorage.removeItem('acelist_email'); renderAuthArea(); updateWho(); document.getElementById('credits').innerText='-'; document.getElementById('list').innerHTML='Loghează-te ca să vezi anunțurile tale salvate.'; }
function updateWho(){document.getElementById('who').innerText = userEmail ? userEmail : 'Neautentificat'; renderAuthArea();}
async function checkServer(){ try{ let r = await fetch('/api/health'); let j = await r.json(); document.getElementById('serverStatus').innerText = 'Server: ' + j.status + ' | DB: ' + j.db + ' | Tabele gata: ' + j.tables; }catch(e){ document.getElementById('serverStatus').innerText = 'Server: nu se conectează'; } if(userEmail){ updateWho(); loadMy(); } }
async function doAuth(){ let email=document.getElementById('email').value.trim(); let pass=document.getElementById('pass').value; if(!email||!pass){alert('Scrie email + parolă');return} let r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})}); let j=await r.json(); if(j.error){alert(j.error);return} token=j.token; userEmail=email; localStorage.setItem('acelist_token',token); localStorage.setItem('acelist_email',email); updateWho(); renderAuthArea(); closeAuth(); alert('Bun venit! Ai '+j.credits+' credite gratis în D1.'); loadMy(); }
async function generate(){ if(!token){alert('Te rog, loghează-te mai întâi - creditele sunt pe server.'); showAuth(); return} let body={type:document.getElementById('type').value,loc:document.getElementById('loc').value,price:document.getElementById('price').value,beds:document.getElementById('beds').value,baths:document.getElementById('baths').value,sqft:document.getElementById('sqft').value,tone:document.getElementById('tone').value,feat:document.getElementById('feat').value}; let r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body)}); let j=await r.json(); if(j.error){alert(j.error);return} document.getElementById('out').innerText=j.title+'\\n\\n'+j.description; document.getElementById('credits').innerText=j.credits_left; loadMy(); }
async function loadMy(){ if(!token) return; let r=await fetch('/api/my',{headers:{'Authorization':'Bearer '+token}}); let j=await r.json(); if(j.credits!==undefined) document.getElementById('credits').innerText=j.credits; if(j.items) document.getElementById('list').innerHTML = j.items.length? j.items.map(s=>'<div style="background:#f8fafc;padding:14px;border-radius:14px;margin:8px 0;white-space:pre-wrap;border:1px solid #e5e7eb">'+s.title+'\\n\\n'+s.description+'</div>').join('') : 'Nu ai niciun anunț încă.'; }
function copyOut(){ navigator.clipboard.writeText(document.getElementById('out').innerText); alert('Copiat!'); }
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
