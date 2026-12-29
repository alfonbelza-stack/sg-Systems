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
  const url = `https://api.github.com/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}/contents/${path}` +
    (repo.ref ? `?ref=${encodeURIComponent(repo.ref)}` : '');
  const headers = { Accept: 'application/vnd.github.raw+json', 'User-Agent': 'systems-portal' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(url, { headers });
  if (!r.ok) return null;
  return Buffer.from(await r.arrayBuffer());
}

module.exports = { parse, file, typeOf };
