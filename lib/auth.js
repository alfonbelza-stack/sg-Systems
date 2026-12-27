const crypto = require('crypto');

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('יש להגדיר SESSION_SECRET באורך 16 תווים לפחות');
  return s;
};
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
// אפשר כמה מנהלים, מופרדים בפסיק
const adminEmails = () => String(process.env.ADMIN_EMAIL || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);

function makeCookie(email) {
  const body = Buffer.from(JSON.stringify({ e: email, x: Date.now() + 30 * 864e5 })).toString('base64url');
  return `session=${body}.${sign(body)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${process.env.LOCAL_MEMORY ? '' : '; Secure'}`;
}

function readUser(req) {
  const m = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const [body, sig] = m[1].split('.');
  if (!body || !sig || !same(sig, sign(body))) return null;
  try {
    const d = JSON.parse(Buffer.from(body, 'base64url'));
    return d.x > Date.now() ? d.e : null;
  } catch { return null; }
}

const isAdmin = (u) => !!u && adminEmails().includes(u);
const canMain = (db, u) => isAdmin(u) || (!!u && db.settings.mainUsers.includes(u));

// access: all = מורשי הראשי + נוספים | extra = רק נוספים | admin = רק מנהל
function canItem(db, item, u) {
  if (isAdmin(u)) return true;
  if (!u || item.access === 'admin') return false;
  if (item.users.includes(u)) return true;
  return item.access === 'all' && db.settings.mainUsers.includes(u);
}

module.exports = { sign, same, adminEmails, makeCookie, readUser, isAdmin, canMain, canItem };
