const crypto = require('crypto');
const { cmd } = require('./store');

// הטוקן נשמר מוצפן במסד הנתונים, ולא נשלח לעולם לדפדפן
const key = () => crypto.createHash('sha256').update('gh:' + process.env.SESSION_SECRET).digest();
async function setToken(token) {
  if (!token) return cmd('DEL', 'portal:ghtoken');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(token, 'utf8'), c.final()]);
  return cmd('SET', 'portal:ghtoken', Buffer.concat([iv, c.getAuthTag(), data]).toString('base64'));
}
async function getToken() {
  const saved = await cmd('GET', 'portal:ghtoken');
  if (!saved) return process.env.GITHUB_TOKEN || '';
  try {
    const b = Buffer.from(saved, 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch { return ''; }
}

async function call(path, token, accept = 'application/vnd.github+json') {
  const headers = { Accept: accept, 'User-Agent': 'systems-portal' };
  const t = token || (await getToken());
  if (t) headers.Authorization = `Bearer ${t}`;
  return fetch('https://api.github.com' + path, { headers });
}

async function repos() {
  if (!(await getToken())) return null;
  const list = [];
  for (let page = 1; page <= 5; page++) {
    const r = await call(`/user/repos?per_page=100&sort=updated&page=${page}`);
    if (!r.ok) return null;
    const chunk = await r.json();
    list.push(...chunk.map((x) => ({ name: x.full_name, private: x.private, branch: x.default_branch })));
    if (chunk.length < 100) break;
  }
  return list;
}

// כל קבצי ה-HTML במאגר, עם קישור מוכן לכל אחד
async function htmlFiles(name) {
  const [owner, repo, extra] = String(name || '').split('/');
  if (!owner || !repo || extra !== undefined || !safe([owner, repo])) return null;
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const info = await call(base);
  if (!info.ok) return null;
  const branch = (await info.json()).default_branch;
  const r = await call(`${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  if (!r.ok) return null;
  return (await r.json()).tree
    .filter((f) => f.type === 'blob' && /\.html?$/i.test(f.path))
    .map((f) => ({ path: f.path, url: `https://github.com/${owner}/${repo}/blob/${branch}/${f.path.split('/').map(encodeURIComponent).join('/')}` }))
    .sort((a, b) => (b.path.endsWith('index.html') - a.path.endsWith('index.html')) || a.path.localeCompare(b.path));
}

// הצגת אתר סטטי ישירות ממאגר GitHub, בלי צורך באתר פעיל
const TYPES = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', mp3: 'audio/mpeg', pdf: 'application/pdf',
  txt: 'text/plain; charset=utf-8',
};
const typeOf = (p) => TYPES[p.split('.').pop().toLowerCase()] || 'application/octet-stream';
const safe = (parts) => parts.every((p) => p && p !== '.' && p !== '..' && !p.includes('\\'));

function parse(link) {
  let u;
  try { u = new URL(link); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== 'github.com') return null;
  let p;
  try { p = u.pathname.split('/').filter(Boolean).map(decodeURIComponent); } catch { return null; }
  const [owner, repo, kind, ref, ...rest] = p;
  if (!owner || !repo || !safe(p) || (kind && !['tree', 'blob'].includes(kind))) return null;
  // קישור ל-blob בלי שם קובץ נחשב כתיקייה הראשית
  const entry = kind === 'blob' && rest.length ? rest.pop() : 'index.html';
  return { owner, repo: repo.replace(/\.git$/, ''), ref: ref || '', dir: rest, entry };
}

async function file(repo, parts) {
  if (!safe(parts)) return null;
  const path = [...repo.dir, ...parts].map(encodeURIComponent).join('/');
  const url = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}/contents/${path}` +
    (repo.ref ? `?ref=${encodeURIComponent(repo.ref)}` : '');
  const r = await call(url, '', 'application/vnd.github.raw+json');
  if (!r.ok) return null;
  return Buffer.from(await r.arrayBuffer());
}

module.exports = { parse, file, typeOf, setToken, call, repos, htmlFiles };
