// Upstash Redis דרך REST. LOCAL_MEMORY=1 מיועד לבדיקה מקומית בלבד.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const mem = new Map();

async function cmd(...args) {
  if (process.env.LOCAL_MEMORY === '1') {
    const [c, k, v] = args;
    const e = mem.get(k);
    const live = e && (!e.exp || e.exp > Date.now()) ? e : null;
    if (c === 'GET') return live ? live.v : null;
    if (c === 'DEL') { mem.delete(k); return 1; }
    if (c === 'INCR') { const n = Number(live?.v || 0) + 1; mem.set(k, { v: String(n), exp: live?.exp }); return n; }
    if (c === 'EXPIRE') { if (live) live.exp = Date.now() + v * 1000; return 1; }
    if (c === 'SET') {
      if (args.includes('NX') && live) return null;
      const i = args.indexOf('EX');
      mem.set(k, { v, exp: i > 0 ? Date.now() + args[i + 1] * 1000 : 0 });
      return 'OK';
    }
  }
  if (!URL_ || !TOKEN) throw new Error('חסר חיבור למסד הנתונים (Upstash Redis)');
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const EMPTY = { settings: { title: 'המערכות שלי', logo: '', mainUsers: [] }, categories: [], items: [] };

// התאמת נתונים שנשמרו בגרסה הקודמת
function upgrade(db) {
  db.categories = db.categories || [];
  for (const i of db.items) {
    i.id = i.id || i.slug;
    i.category = i.category || '';
    i.source = i.source || (i.type === 'html' ? 'file' : 'url');
    if (i.access === 'all') i.access = 'main';
    if (i.access === 'extra') i.access = 'white';
  }
  return db;
}

module.exports = {
  cmd,
  async getDb() { const s = await cmd('GET', 'portal:db'); return upgrade(s ? JSON.parse(s) : structuredClone(EMPTY)); },
  saveDb: (db) => cmd('SET', 'portal:db', JSON.stringify(db)),
};
