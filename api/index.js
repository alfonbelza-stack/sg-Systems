const crypto = require('crypto');
const { cmd, getDb, saveDb } = require('../lib/store');
const A = require('../lib/auth');
const V = require('../lib/views');
const { sendMail } = require('../lib/mail');

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const clean = (e) => String(e || '').trim().toLowerCase();
const emails = (list) => [...new Set((list || []).map(clean).filter((e) => EMAIL.test(e)))];

function send(res, status, body, type = 'text/html; charset=utf-8', headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(body);
}
const ok = (res, data = {}, headers) => send(res, 200, JSON.stringify({ ok: true, ...data }), 'application/json; charset=utf-8', headers);
const fail = (res, msg, status = 400) => send(res, status, JSON.stringify({ error: msg }), 'application/json; charset=utf-8');

async function limit(key, max, seconds) {
  const n = await cmd('INCR', `rl:${key}`);
  if (n === 1) await cmd('EXPIRE', `rl:${key}`, seconds);
  return n <= max;
}

async function body(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let s = '';
  for await (const c of req) s += c;
  return s ? JSON.parse(s) : {};
}

async function handleApi(req, res, action, user) {
  // הגנה מפני בקשות מאתרים אחרים
  const origin = req.headers.origin;
  if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json') ||
      (origin && new URL(origin).host !== req.headers.host)) return fail(res, 'בקשה לא תקינה', 403);
  const data = await body(req);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0];

  if (action === 'code') {
    const email = clean(data.email);
    if (!EMAIL.test(email)) return fail(res, 'מייל לא תקין');
    if (!(await limit(`code:${email}`, 3, 600)) || !(await limit(`ip:${ip}`, 10, 3600)) || !(await limit('all', 60, 86400)))
      return fail(res, 'יותר מדי ניסיונות, נסה מאוחר יותר', 429);
    const code = String(crypto.randomInt(100000, 1000000));
    await cmd('SET', `otp:${email}`, A.sign(code), 'EX', 600);
    await cmd('DEL', `rl:try:${email}`);
    await sendMail(email, 'קוד כניסה', `קוד הכניסה שלך: ${code}\nבתוקף ל-10 דקות.`);
    return ok(res);
  }
  if (action === 'login') {
    const email = clean(data.email);
    if (!(await limit(`try:${email}`, 5, 600))) return fail(res, 'יותר מדי ניסיונות, בקש קוד חדש', 429);
    const saved = await cmd('GET', `otp:${email}`);
    if (!saved || !A.same(String(saved), A.sign(String(data.code || '').trim()))) return fail(res, 'קוד שגוי או שפג תוקפו');
    await cmd('DEL', `otp:${email}`);
    return ok(res, {}, { 'Set-Cookie': A.makeCookie(email) });
  }
  if (action === 'google') {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return fail(res, 'כניסה עם Google לא הוגדרה');
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(data.credential || '')));
    const t = r.ok ? await r.json() : null;
    if (!t || t.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(t.iss) ||
        String(t.email_verified) !== 'true' || !(Number(t.exp) * 1000 > Date.now())) return fail(res, 'ההתחברות עם Google נכשלה', 401);
    return ok(res, {}, { 'Set-Cookie': A.makeCookie(clean(t.email)) });
  }
  if (!user) return fail(res, 'יש להתחבר', 401);
  if (action === 'logout') return ok(res, {}, { 'Set-Cookie': 'session=; Path=/; Max-Age=0' });
  if (action === 'bug' || action === 'request') {
    if (!(await limit(`msg:${user}`, 5, 3600))) return fail(res, 'נשלחו יותר מדי הודעות, נסה מאוחר יותר', 429);
    const bug = action === 'bug';
    await sendMail(A.adminEmails().join(','), bug ? 'דיווח על תקלה' : 'בקשת גישה',
      `מאת: ${user}\nדף: ${String(data.page || '/').slice(0, 200)}\n\n${bug ? String(data.text || '').slice(0, 3000) : 'מבקש הרשאת כניסה.'}`);
    return ok(res);
  }

  if (!A.isAdmin(user)) return fail(res, 'למנהל בלבד', 403);
  const db = await getDb();
  if (action === 'settings') {
    db.settings.title = String(data.title || 'המערכות שלי').slice(0, 80);
    db.settings.mainUsers = emails(data.mainUsers);
    if (/^data:image\/png;base64,/.test(data.logo || '')) db.settings.logo = data.logo;
    await saveDb(db);
    return ok(res);
  }
  if (action === 'delete') {
    db.items = db.items.filter((i) => i.slug !== data.slug);
    await cmd('DEL', `portal:html:${data.slug}`);
    await saveDb(db);
    return ok(res);
  }
  if (action === 'save') {
    const it = data.item || {};
    const slug = String(it.slug || '').trim().toLowerCase();
    // אותיות (עברית/אנגלית), ספרות ומקף. חייבת להיות לפחות אות אחת
    if (!/^(?=.*\p{L})[\p{L}\p{N}][\p{L}\p{N}-]{0,49}$/u.test(slug))
      return fail(res, 'סיומת לא תקינה: שם אמיתי בלבד, ללא רווחים (אפשר מקף)');
    if (db.items.some((i) => i.slug === slug && i.slug !== data.original)) return fail(res, 'הסיומת כבר בשימוש');
    if (!['site', 'script', 'html'].includes(it.type)) return fail(res, 'סוג לא תקין');
    const item = {
      slug, type: it.type,
      name: String(it.name || slug).slice(0, 80),
      access: ['all', 'extra', 'admin'].includes(it.access) ? it.access : 'admin',
      users: emails(it.users),
      url: '',
      icon: String(it.icon || ''),
    };
    if (item.type === 'html') {
      const html = data.html || (data.original ? await cmd('GET', `portal:html:${data.original}`) : null);
      if (!html) return fail(res, 'יש לבחור קובץ HTML');
      await cmd('SET', `portal:html:${slug}`, html);
    } else {
      let u;
      try { u = new URL(it.url); } catch { return fail(res, 'כתובת לא תקינה'); }
      if (u.protocol !== 'https:') return fail(res, 'הכתובת חייבת להתחיל ב-https');
      item.url = u.href;
      if (!item.icon) item.icon = `https://www.google.com/s2/favicons?sz=128&domain=${u.hostname}`;
    }
    const at = db.items.findIndex((i) => i.slug === data.original);
    if (at >= 0) db.items[at] = item; else db.items.push(item);
    await saveDb(db);
    if (data.original && (data.original !== slug || item.type !== 'html')) await cmd('DEL', `portal:html:${data.original}`);
    return ok(res, { slug });
  }
  return fail(res, 'פעולה לא מוכרת', 404);
}

module.exports = async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const raw = u.searchParams.get('__path');
    const path = raw !== null ? raw : decodeURIComponent(u.pathname.slice(1));
    const parts = path.split('/').filter(Boolean);
    const user = A.readUser(req);

    if (parts[0] === '_api') return await handleApi(req, res, parts[1], user);

    const db = await getDb();
    const admin = A.isAdmin(user);
    const special = parts[0] === '_raw' || parts[0] === '_download';
    const slug = (special ? parts[1] : parts[0])?.toLowerCase();
    const deny = () => send(res, 403, V.denied(db, user, '/' + path));

    if (!parts.length) {
      if (!A.canMain(db, user)) return deny();
      const items = db.items.filter((i) => A.canItem(db, i, user));
      let html = V.home(db, user, items, admin);
      if (admin) html += V.adminDialog(db);
      return send(res, 200, V.page(db.settings.title, html, admin ? V.adminScript(db, '') : ''));
    }

    const item = db.items.find((i) => i.slug === slug);
    // דף שלא קיים נראה למי שאינו מורשה כמו דף חסום
    if (!item) return A.canMain(db, user) ? send(res, 404, V.page('לא נמצא', '<div class="wrap"><div class="card center"><h1>הדף לא נמצא</h1><a href="/">חזרה לדף הבית</a></div></div>')) : deny();
    if (!A.canItem(db, item, user)) return deny();

    if (special) {
      if (item.type !== 'html') return send(res, 404, 'not found', 'text/plain');
      const content = await cmd('GET', `portal:html:${item.slug}`);
      const headers = parts[0] === '_download'
        ? { 'Content-Disposition': `attachment; filename="page.html"; filename*=UTF-8''${encodeURIComponent(item.slug)}.html` }
        : {};
      return send(res, 200, content || '', 'text/html; charset=utf-8', headers);
    }

    let html = V.viewer(db, item, admin);
    if (admin) html += V.adminDialog(db);
    return send(res, 200, V.page(item.name, html, admin ? V.adminScript(db, item.slug) : ''));
  } catch (e) {
    console.error(e);
    return fail(res, 'שגיאה: ' + e.message, 500);
  }
};
