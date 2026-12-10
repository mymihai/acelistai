// AceListo V16 FIXED - matches REAL D1 schema:
// users(id INTEGER, email TEXT, password TEXT, credits INT, plan TEXT, created_at TEXT)
// sessions(token TEXT, user_id INTEGER, created_at TEXT)
// generations(id INTEGER, user_id INTEGER, title TEXT, description TEXT, created_at TEXT)
const PLANS = { free:{texts:3,images:0}, starter:{texts:10,images:3}, pro:{texts:50,images:10}, business:{texts:200,images:50} };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const DB = env.DB;
    const getCookie = () => {
      const c = req.headers.get("cookie") || "";
      const m = c.match(/session=([^;]+)/);
      return m ? decodeURIComponent(m[1]) : null;
    };
    const getUser = async () => {
      const tok = getCookie();
      if (!tok || !DB) return null;
      const s = await DB.prepare("SELECT u.id,u.email,u.plan,u.credits FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?").bind(tok).first();
      return s || null;
    };

    try {
      if (url.pathname === "/api/me") {
        const u = await getUser();
        if (!u) return j({ user: null });
        return j({ user: u });
      }

      if (url.pathname === "/api/register" && req.method === "POST") {
        const b = await req.json();
        if (!b.email || !b.password) return j({ error: "Please enter both email and password." }, 400);
        try {
          const ip = req.headers.get("CF-Connecting-IP") || (req.headers.get("X-Forwarded-For") || "").split(",")[0].trim() || "unknown";
          await DB.prepare("CREATE TABLE IF NOT EXISTS signup_ips(ip TEXT, email TEXT, created_at TEXT, PRIMARY KEY(ip, email))").run();
          const already = await DB.prepare("SELECT * FROM signup_ips WHERE ip=? AND email=?").bind(ip, b.email).first();
          if (!already) {
            const cnt = await DB.prepare("SELECT COUNT(*) as c FROM signup_ips WHERE ip=?").bind(ip).first();
            if (cnt && cnt.c >= 1) {
              return j({ error: "An account has already been created from this IP address. Please log in to your existing account." }, 403);
            }
            await DB.prepare("INSERT INTO signup_ips(ip,email,created_at) VALUES(?,?,datetime('now'))").bind(ip, b.email).run();
          }
        } catch (e) {}

        const hash = await sha(b.password);
        const ex = await DB.prepare("SELECT id FROM users WHERE email=?").bind(b.email).first();
        if (ex) return j({ error: "This email is already registered." }, 400);

        const ins = await DB.prepare("INSERT INTO users(email,password,plan,credits) VALUES(?,?,?,?)").bind(b.email, hash, "free", 3).run();
        const uid = ins.meta.last_row_id;
        const tok = crypto.randomUUID();
        await DB.prepare("INSERT INTO sessions(token,user_id) VALUES(?,?)").bind(tok, uid).run();
        return j({ ok: true }, { headers: { "Set-Cookie": `session=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000` } });
      }

      if (url.pathname === "/api/login" && req.method === "POST") {
        const b = await req.json();
        const hash = await sha(b.password);
        let u = await DB.prepare("SELECT * FROM users WHERE email=? AND password=?").bind(b.email, hash).first();
        if (!u) {
          const byEmail = await DB.prepare("SELECT * FROM users WHERE email=?").bind(b.email).first();
          if (byEmail && byEmail.password === b.password) {
            await DB.prepare("UPDATE users SET password=? WHERE id=?").bind(hash, byEmail.id).run();
            u = byEmail;
          }
        }
        if (!u) return j({ error: "Invalid email or password." }, 400);
        const tok = crypto.randomUUID();
        await DB.prepare("INSERT INTO sessions(token,user_id) VALUES(?,?)").bind(tok, u.id).run();
        return j({ ok: true }, { headers: { "Set-Cookie": `session=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000` } });
      }

      if (url.pathname === "/api/logout" && req.method === "POST") {
        const tok = getCookie();
        if (tok && DB) await DB.prepare("DELETE FROM sessions WHERE token=?").bind(tok).run();
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json", "Set-Cookie": "session=; Path=/; Max-Age=0" }
        });
      }

      if (url.pathname === "/api/reset" && req.method === "POST") {
        const b = await req.json();
        const hash = await sha(b.password);
        const u = await DB.prepare("SELECT * FROM users WHERE email=?").bind(b.email).first();
        if (!u) return j({ error: "Email not found." }, 400);
        await DB.prepare("UPDATE users SET password=? WHERE email=?").bind(hash, b.email).run();
        return j({ ok: true });
      }

      if (url.pathname === "/api/generate" && req.method === "POST") {
        const b = await req.json();
        let user = await getUser();
        let credits = 3;
        if (user) credits = user.credits;
        if (credits <= 0) return j({ error: "No credits left. Please upgrade your plan." }, 402);

        if (user) {
          try {
            const cnt = await DB.prepare("SELECT COUNT(*) as c FROM generations WHERE user_id=? AND created_at >= date('now')").bind(user.id).first();
            if (cnt && cnt.c >= 10) return j({ error: "Daily limit of 10 generations reached. Please come back tomorrow." }, 429);
          } catch (e) {}
        }

        const out = makeListing(b);
        if (user) {
          await DB.prepare("UPDATE users SET credits=credits-1 WHERE id=?").bind(user.id).run();
          await DB.prepare("INSERT INTO generations(user_id,title,description,created_at) VALUES(?,?,?,datetime('now'))")
            .bind(user.id, (b.address || "Beautiful Home") + " — " + (b.price || ""), out.main)
            .run();
        }
        return j({ out, creditsLeft: user ? credits - 1 : 2 });
      }

      if (url.pathname === "/api/my") {
        const user = await getUser();
        if (!user) return j({ items: [] });
        const r = await DB.prepare("SELECT * FROM generations WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(user.id).all();
        return j({ items: r.results });
      }
    } catch (e) {
      return j({ error: "Server error: " + e.message }, 500);
    }

    if (url.pathname === "/sitemap.xml") {
      const sm = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://sitemaps.org"><url><loc>${url.origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>`;
      return new Response(sm, { headers: { "Content-Type": "application/xml" } });
    }

    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\nSitemap: " + url.origin + "/sitemap.xml", {
        headers: { "Content-Type": "text/plain" }
      });
    }

    return new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
};

function j(o, s = 200, h = {}) {
  if (s && typeof s === "object") { h = s.headers || s; s = 200; }
  if (h && h.headers) h = h.headers;
  if (!s || s < 200 || s > 599) s = 200;
  return new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...h } });
}

async function sha(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function makeListing(b) {
  const addr = b.address || "Beautiful Home";
  const price = b.price || "$0";
  const beds = b.beds || 3;
  const baths = b.baths || 2;
  const sqft = b.sqft || 1400;
  const type = b.type || "House";
  const len = b.length || "Medium";
  const feat = (b.features || "bright kitchen, spacious living room, quiet neighborhood").split(",").map(s => s.trim()).filter(Boolean);

  let base = `Stunning ${beds}-bed ${type.toLowerCase()} in ${addr} — ${price}. ${sqft} sqft, ${beds} beds, ${baths} baths. ${feat.join(", ")}. Perfect for families who want space, light, and comfort. Move-in ready, close to schools, parks, and shops. Book a tour today!`;
  if (len === "Short") {
    base = `Stunning ${beds}-bed in ${addr} — ${price}. ${sqft} sqft, ${beds} beds, ${baths} baths. ${feat.slice(0, 2).join(", ")}. Move-in ready. Book a tour!`;
  }
  if (len === "Long") {
    base += ` Enjoy mornings in the bright kitchen, evenings in the spacious living room, and weekends in the quiet neighborhood. Ample storage, parking, and top-rated schools nearby. This is the home you have been waiting for — schedule your visit today before it is gone!`;
  }

  const v1 = `✨ FAMILY DREAM: ${base}`;
  const v2 = `🏡 LUXURY LIVING: Discover this elegant ${beds}-bed home in ${addr}. ${price} for ${sqft} sqft of style, comfort, and natural light. ${feat.join(", ")}. A rare opportunity — schedule your private tour.`;
  const v3 = `💰 SMART BUY: ${beds} beds, ${baths} baths, ${sqft} sqft in ${addr} for only ${price}. ${feat.join(", ")}. Prime location, great value, move-in ready. Do not wait!`;

  const emails = [
    `Just listed: ${beds}-bed in ${addr} — ${price}`,
    `New on market: ${addr} — ${beds} beds, ${sqft} sqft, must see!`,
    `Open House: ${addr} this weekend — ${price}`
  ];

  const social = `🏡 JUST LISTED in ${addr}! ${beds} beds • ${baths} baths • ${sqft} sqft • ${price}\n${feat.join(" • ")}\nDM for a private tour! #JustListed #RealEstate #${addr.split(",")[0].replace(/[^A-Za-z0-9]/g, "")}`;

  return { main: base, v1, v2, v3, emails, social, addr, price, beds, baths, sqft, type };
}

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AceListo - Create listings that sell in 10 seconds</title>
<meta name="description" content="Create real estate listings that sell in 10 seconds. AI listing studio for Zillow, Airbnb, and Etsy. Property website, PDF flyer, QR code, and social media copy. Start free with 3 listings.">
