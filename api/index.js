const crypto = require('crypto');
const { cmd, getDb, saveDb } = require('../lib/store');
const A = require('../lib/auth');
const V = require('../lib/views');
const { sendMail } = require('../lib/mail');
const GH = require('../lib/github');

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

// שם המערכת בעברית לפי הכתובת
function systemName(db, path) {
  const [a, b] = path.split('/').filter(Boolean).map((p) => p.toLowerCase());
  if (!a) return 'הדף הראשי';
  const cat = db.categories.find((c) => c.key === a);
  if (cat && !b) return cat.name;
  const item = db.items.find((i) => (cat ? i.category === cat.key && i.slug === b : !i.category && i.slug === a));
  return item ? item.name : 'מערכת לא מוכרת';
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
      return fail(res, 'יותר מדי ניסיונות. המתן 10 דקות, ואם עדיין חסום - שעה', 429);
    const code = String(crypto.randomInt(100000, 1000000));
    await cmd('SET', `otp:${email}`, A.sign(code), 'EX', 600);
    await cmd('DEL', `rl:try:${email}`);
    const { settings } = await getDb();
    await sendMail(email, 'קוד כניסה', { title: settings.title, heading: 'קוד הכניסה שלך', code, lines: ['הקוד בתוקף ל-10 דקות.', 'אם לא ביקשת קוד, אפשר להתעלם מההודעה.'] });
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
    const db = await getDb();
    const { settings } = db;
    const page = String(data.page || '/').slice(0, 200);
    const system = systemName(db, page);
    await sendMail(A.adminEmails().join(','), bug ? `דיווח על תקלה: ${system}` : `בקשה למערכת: ${system}`, {
      title: settings.title,
      heading: bug ? 'דיווח על תקלה' : 'בקשה למערכת',
      lines: [`מאת: ${user}`, `מערכת: ${system}`, bug ? String(data.text || '').slice(0, 3000) : 'מבקש הרשאת כניסה.'],
      button: req.headers.host ? { text: 'מעבר למערכת', url: `https://${req.headers.host}${encodeURI(page)}` } : null,
    });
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
  // שמות ללינק: אותיות, ספרות ומקף, עם אות אחת לפחות
  const WORD = /^(?=.*\p{L})[\p{L}\p{N}][\p{L}\p{N}-]{0,49}$/u;
  const word = (v) => String(v || '').trim().toLowerCase();

  if (action === 'ghConnect') {
    const token = String(data.token || '').trim();
    if (token) {
      if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) return fail(res, 'זה לא נראה כמו טוקן של GitHub');
      const r = await GH.call('/user', token);
      if (!r.ok) return fail(res, 'GitHub לא קיבל את הטוקן');
      db.settings.github = (await r.json()).login;
    } else db.settings.github = '';
    await GH.setToken(token);
    await saveDb(db);
    return ok(res);
  }
  if (action === 'ghRepos') {
    const repos = await GH.repos();
    return repos ? ok(res, { repos }) : fail(res, 'אין חיבור ל-GitHub. חבר בהגדרות הראשיות');
  }
  if (action === 'ghFiles') {
    const files = await GH.htmlFiles(data.repo);
    return files ? ok(res, { files }) : fail(res, 'לא הצלחתי לקרוא את המאגר');
  }
  if (action === 'addCategory') {
    const name = String(data.name || '').trim().slice(0, 60);
    const key = word(data.key);
    if (!name) return fail(res, 'חסר שם לקטגוריה');
    if (!WORD.test(key)) return fail(res, 'מילה ללינק לא תקינה: ללא רווחים (אפשר מקף)');
    if (db.categories.some((c) => c.key === key) || db.items.some((i) => !i.category && i.slug === key))
      return fail(res, 'המילה הזו כבר בשימוש');
    db.categories.push({ key, name });
    await saveDb(db);
    return ok(res);
  }
  if (action === 'deleteCategory') {
    if (db.items.some((i) => i.category === data.key)) return fail(res, 'יש מערכות בקטגוריה. העבר אותן קודם לקטגוריה אחרת');
    db.categories = db.categories.filter((c) => c.key !== data.key);
    await saveDb(db);
    return ok(res);
  }
  if (action === 'delete') {
    db.items = db.items.filter((i) => i.id !== data.id);
    await cmd('DEL', `portal:html:${data.id}`);
    await saveDb(db);
    return ok(res);
  }
  if (action === 'save') {
    const it = data.item || {};
    const old = data.id ? db.items.find((i) => i.id === data.id) : null;
    if (data.id && !old) return fail(res, 'המערכת לא נמצאה, רענן את הדף');
    const slug = word(it.slug);
    const category = word(it.category);
    if (!WORD.test(slug)) return fail(res, 'סיומת לא תקינה: שם אמיתי בלבד, ללא רווחים (אפשר מקף)');
    if (category && !db.categories.some((c) => c.key === category)) return fail(res, 'קטגוריה לא קיימת');
    if (db.items.some((i) => i !== old && i.category === category && i.slug === slug) ||
        (!category && db.categories.some((c) => c.key === slug))) return fail(res, 'הסיומת כבר בשימוש');
    const SOURCES = { site: ['url', 'github'], script: ['url'], html: ['file', 'github'] };
    if (!SOURCES[it.type]?.includes(it.source)) return fail(res, 'שילוב לא תקין של סוג ומקור');
    const item = {
      id: old ? old.id : crypto.randomUUID(),
      slug, category, type: it.type, source: it.source,
      name: String(it.name || slug).slice(0, 80),
      access: ['admin', 'black', 'white', 'main'].includes(it.access) ? it.access : 'admin',
      users: emails(it.users),
      url: '',
      icon: String(it.icon || ''),
    };
    if (item.source === 'file') {
      if (data.html) await cmd('SET', `portal:html:${item.id}`, data.html);
      else if (!old || old.source !== 'file') return fail(res, 'יש לבחור קובץ HTML');
    } else {
      let u;
      try { u = new URL(it.url); } catch { return fail(res, 'כתובת לא תקינה'); }
      if (u.protocol !== 'https:') return fail(res, 'הכתובת חייבת להתחיל ב-https');
      item.url = u.href;
      if (item.source === 'github') {
        const repo = GH.parse(item.url);
        if (!repo) return fail(res, 'זה לא קישור תקין ל-GitHub');
        if (!(await GH.file(repo, [repo.entry])))
          return fail(res, `לא נמצא הקובץ ${repo.entry} ב-GitHub. במאגר פרטי יש להגדיר GITHUB_TOKEN`);
      } else if (!item.icon) item.icon = `https://www.google.com/s2/favicons?sz=128&domain=${u.hostname}`;
      await cmd('DEL', `portal:html:${item.id}`);
    }
    if (old) db.items[db.items.indexOf(old)] = item; else db.items.push(item);
    await saveDb(db);
    return ok(res, { path: V.pathOf(item) });
  }
  return fail(res, 'פעולה לא מוכרת', 404);
}

module.exports = async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const raw = u.searchParams.get('__path');
    let path = raw !== null ? raw : u.pathname.slice(1);
    if (/%[0-9a-f]{2}/i.test(path)) path = decodeURIComponent(path);
    const parts = path.split('/').filter(Boolean);
    const user = A.readUser(req);

    if (parts[0] === '_api') return await handleApi(req, res, parts[1], user);

    const db = await getDb();
    const admin = A.isAdmin(user);
    const main = A.canMain(db, user);
    const deny = () => send(res, 403, V.denied(db, user, '/' + path));
    const missing = () => (main ? send(res, 404, V.notFound()) : deny());

    // קבצים: /_raw/id , /_download/id , /_gh/id/path
    if (['_raw', '_download', '_gh'].includes(parts[0])) {
      const item = db.items.find((i) => i.id === parts[1]);
      if (!item) return missing();
      if (!A.canItem(db, item, user)) return deny();
      const download = parts[0] === '_download';
      let content = null, type = 'text/html; charset=utf-8';
      if (item.source === 'file' && parts[0] !== '_gh') content = await cmd('GET', `portal:html:${item.id}`);
      else if (item.source === 'github') {
        const repo = GH.parse(item.url);
        const file = parts.length > 2 ? parts.slice(2) : [repo.entry];
        content = await GH.file(repo, file);
        type = GH.typeOf(file[file.length - 1]);
      }
      if (content === null) return send(res, 404, 'not found', 'text/plain');
      const headers = download
        ? { 'Content-Disposition': `attachment; filename="page.html"; filename*=UTF-8''${encodeURIComponent(item.slug)}.html` }
        : {};
      return send(res, 200, content, type, headers);
    }

    const lower = parts.map((p) => p.toLowerCase());
    const category = db.categories.find((c) => c.key === lower[0]);

    // דף הבית או דף קטגוריה
    if (!parts.length || (category && parts.length === 1)) {
      if (!main) return deny();
      const items = db.items.filter((i) => A.canItem(db, i, user) && (!category || i.category === category.key));
      return send(res, 200, V.home(db, items, admin, category));
    }

    const item = db.items.find((i) => (category
      ? parts.length === 2 && i.category === category.key && i.slug === lower[1]
      : parts.length === 1 && !i.category && i.slug === lower[0]));
    if (!item) return missing();
    if (!A.canItem(db, item, user)) return deny();
    return send(res, 200, V.viewer(db, item, admin, main));
  } catch (e) {
    console.error(e);
    return fail(res, 'שגיאה: ' + e.message, 500);
  }
};
