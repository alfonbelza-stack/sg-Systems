const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const CSS = `
*{box-sizing:border-box}
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;background:linear-gradient(160deg,#0f1f3d,#1d3a6b);color:#1b2433;min-height:100vh}
a{text-decoration:none;color:inherit}
.wrap{width:100%;max-width:1000px;min-height:100vh;margin:0 auto;padding:24px 16px 100px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.wrap>*{width:100%}
.head{text-align:center;color:#fff}
.logo{width:110px;height:110px;object-fit:contain;border-radius:50%;background:#fff;padding:8px;border:3px solid #d4af37}
.card{background:#fff;border-radius:16px;padding:24px;box-shadow:0 10px 30px #0004}
.wrap>.center{max-width:420px;text-align:center}
.center input,dialog input,dialog textarea,dialog select{text-align:center}
dialog{text-align:center}
.grid{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
.tile{width:170px;background:#fff;border-radius:16px;padding:18px 10px;text-align:center;box-shadow:0 6px 18px #0003;transition:.15s;display:flex;flex-direction:column;align-items:center;gap:8px}
.tile:hover{transform:translateY(-4px)}
.icon{font-size:44px;width:56px;height:56px;line-height:56px;object-fit:contain}
.dl{font-size:13px;background:#eef2fa;border-radius:20px;padding:5px 14px}
h2{color:#d4af37;border-bottom:1px solid #ffffff33;padding-bottom:6px;margin-top:32px}
input,select,textarea,button{font:inherit;width:100%;padding:10px 12px;margin:6px 0;border-radius:9px;border:1px solid #cbd3e1;background:#fff}
button,.btn{background:#1d3a6b;color:#fff;border:0;cursor:pointer}
button.gold{background:#d4af37;color:#1b2433;font-weight:600}
button.danger{background:#a32c2c}
.fab{position:fixed;left:50%;transform:translateX(-50%);width:max-content;max-width:96vw;flex-wrap:wrap;justify-content:center;bottom:16px;display:flex;gap:8px;z-index:10;direction:rtl}
.fab a,.fab button{width:auto;margin:0;padding:11px 18px;border-radius:30px;background:#d4af37;color:#1b2433;box-shadow:0 4px 14px #0006;font-weight:600}
dialog{border:0;border-radius:16px;padding:22px;width:min(520px,94vw);max-height:90vh}
dialog::backdrop{background:#0008}
.row{display:flex;gap:8px}.muted{color:#6b7589;font-size:14px}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff}
`;

const CLIENT = `
async function api(action, data) {
  const r = await fetch('/_api/' + action, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data||{}) });
  const j = await r.json().catch(()=>({error:'שגיאת שרת (ייתכן שהקובץ גדול מדי)'}));
  if (!r.ok) { alert(j.error || 'שגיאה'); throw new Error(j.error); }
  return j;
}
async function reportBug() {
  const text = prompt('תאר את התקלה:');
  if (!text) return;
  await api('bug', { text, page: decodeURI(location.pathname) });
  alert('הדיווח נשלח למנהל. תודה!');
}
async function logout() { await api('logout'); location.href = '/'; }
`;

const page = (title, body, script = '') => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head>
<body>${body}<script>${CLIENT}${script}</script></body></html>`;

const logo = (db) => db.settings.logo ? `<img class="logo" src="${esc(db.settings.logo)}" alt="">` : '';

function denied(db, user, path) {
  const login = user
    ? `<p class="muted">מחובר כ-${esc(user)}</p><button class="gold" id="ask">בקשת גישה מהאחראי</button><button onclick="logout()">כניסה עם מייל אחר</button>`
    : `<p class="muted">מורשה? היכנס עם המייל שלך</p>
       ${process.env.GOOGLE_CLIENT_ID ? '<div id="gbtn" style="display:flex;justify-content:center;min-height:44px"></div><p class="muted">או באמצעות קוד למייל</p>' : ''}
       <form id="f1"><input type="email" id="email" placeholder="כתובת מייל" required><button>שלח לי קוד</button></form>
       <form id="f2" hidden><input id="code" inputmode="numeric" placeholder="קוד בן 6 ספרות" required><button class="gold">כניסה</button></form>`;
  const body = `<div class="wrap"><div class="card center">${logo(db)}<h1>אין לך הרשאה</h1><p>לפרטים פנה לאחראי</p>${login}</div></div>`;
  const script = `
const $=(i)=>document.getElementById(i);
if($('f1')){
  $('f1').onsubmit=async(e)=>{e.preventDefault();await api('code',{email:$('email').value});$('f2').hidden=false;$('code').focus()};
  $('f2').onsubmit=async(e)=>{e.preventDefault();await api('login',{email:$('email').value,code:$('code').value});location.reload()};
}
if($('gbtn')){
  const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client';
  s.onload=()=>{
    google.accounts.id.initialize({client_id:${json(process.env.GOOGLE_CLIENT_ID || '')},callback:async(r)=>{await api('google',{credential:r.credential});location.reload()}});
    google.accounts.id.renderButton($('gbtn'),{theme:'outline',size:'large',text:'signin_with',locale:'he'});
  };
  document.body.appendChild(s);
}
if($('ask'))$('ask').onclick=async()=>{await api('request',{page:${json(path)}});alert('הבקשה נשלחה')};`;
  return page('אין הרשאה', body, script);
}

const iconHtml = (it) => /^(https?:|data:image\/)/.test(it.icon)
  ? `<img class="icon" src="${esc(it.icon)}" alt="">`
  : `<span class="icon">${esc(it.icon || { html: '📄', site: '🌐', script: '⚙️' }[it.type])}</span>`;

const GROUPS = { site: 'אתרים', script: 'סקריפטים', html: 'דפי HTML' };

function home(db, user, items, admin) {
  const sections = Object.entries(GROUPS).map(([type, label]) => {
    const list = items.filter((i) => i.type === type);
    if (!list.length) return '';
    return `<h2>${label}</h2><div class="grid">${list.map((i) => `<div class="tile">
      <a href="/${encodeURIComponent(i.slug)}">${iconHtml(i)}<div>${esc(i.name)}</div></a>
      ${i.type === 'html' ? `<a class="dl" href="/_download/${encodeURIComponent(i.slug)}">⬇ הורדה</a>` : ''}</div>`).join('')}</div>`;
  }).join('');
  const fab = `<div class="fab">${admin ? '<button onclick="openAdmin()">⚙ הגדרות</button>' : ''}<button onclick="reportBug()">🐞 דיווח תקלה</button><button onclick="logout()">יציאה</button></div>`;
  return `<div class="wrap"><div class="head">${logo(db)}<h1>${esc(db.settings.title)}</h1></div>
    ${sections || '<p class="head">עדיין אין מערכות להצגה</p>'}</div>${fab}`;
}

// חלון ההגדרות - נשלח לדפדפן רק למנהל
function adminDialog(db) {
  const options = db.items.map((i) => `<option value="${esc(i.slug)}">${esc(i.name)}</option>`).join('');
  return `
<dialog id="dlg">
  <h3>הוספה ועריכה של מערכת</h3>
  <select id="pick"><option value="">➕ מערכת חדשה</option>${options}</select>
  <form id="itemForm">
    <input id="name" placeholder="שם המערכת" required>
    <input id="slug" placeholder="סיומת ללינק (למשל: reports או דוחות)" required>
    <select id="type"><option value="site">אתר</option><option value="script">סקריפט</option><option value="html">דף HTML</option></select>
    <input id="url" placeholder="כתובת https://" dir="ltr">
    <label id="fileBox">קובץ HTML <input type="file" id="file" accept=".html,.htm"></label>
    <input id="icon" placeholder="אייקון: אימוג'י או כתובת תמונה (ריק = אוטומטי)">
    <label>או העלאת אייקון <input type="file" id="iconFile" accept="image/*"></label>
    <select id="access">
      <option value="all">כל מורשי הדף הראשי + נוספים</option>
      <option value="extra">רק הנוספים</option>
      <option value="admin">רק מנהל</option>
    </select>
    <textarea id="users" rows="3" dir="ltr" placeholder="מיילים נוספים, אחד בכל שורה"></textarea>
    <button class="gold">שמירה</button>
    <button type="button" class="danger" id="del" hidden>מחיקה</button>
  </form>
  <hr><h3>הגדרות ראשיות</h3>
  <form id="setForm">
    <input id="title" value="${esc(db.settings.title)}">
    <label>הסמל שלי <input type="file" id="logo" accept="image/*"></label>
    <textarea id="main" rows="4" dir="ltr" placeholder="מורשי הדף הראשי, אחד בכל שורה">${esc(db.settings.mainUsers.join('\n'))}</textarea>
    <button class="gold">שמירת הגדרות</button>
  </form>
  <button onclick="dlg.close()">סגירה</button>
</dialog>`;
}

const adminScript = (db, current) => `
const ITEMS=${json(db.items)}, CURRENT=${json(current)};
const $=(i)=>document.getElementById(i), dlg=$('dlg');
const lines=(s)=>s.split(/[\\s,;]+/).filter(Boolean);
const read=(f,as)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r[as](f)});
async function image(input,max){
  const f=input.files[0]; if(!f) return null;
  const img=await createImageBitmap(f), k=Math.min(1,max/Math.max(img.width,img.height));
  const c=document.createElement('canvas'); c.width=img.width*k; c.height=img.height*k;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height); return c.toDataURL('image/png');
}
function toggle(){const h=$('type').value==='html';$('url').hidden=h;$('fileBox').hidden=!h}
function load(slug){
  const it=ITEMS.find(i=>i.slug===slug)||{type:'site',access:'all',users:[]};
  $('itemForm').reset();
  for(const k of ['name','slug','type','url','icon','access']) if(it[k]!==undefined) $(k).value=it[k];
  $('users').value=it.users.join('\\n'); $('pick').value=slug; $('del').hidden=!slug; toggle();
}
function openAdmin(){load(CURRENT);dlg.showModal()}
$('pick').onchange=()=>load($('pick').value);
$('type').onchange=toggle;
$('itemForm').onsubmit=async(e)=>{
  e.preventDefault();
  const f=$('file').files[0];
  if(f&&f.size>3e6) return alert('הקובץ גדול מדי (עד 3MB)');
  const item={}; for(const k of ['name','slug','type','url','icon','access']) item[k]=$(k).value.trim();
  item.users=lines($('users').value);
  const up=await image($('iconFile'),128); if(up) item.icon=up;
  const res=await api('save',{original:$('pick').value,item,html:f?await read(f,'readAsText'):null});
  location.href=CURRENT?'/'+encodeURIComponent(res.slug):'/';
};
$('del').onclick=async()=>{if(confirm('למחוק את המערכת?')){await api('delete',{slug:$('pick').value});location.href='/'}};
$('setForm').onsubmit=async(e)=>{
  e.preventDefault();
  await api('settings',{title:$('title').value,mainUsers:lines($('main').value),logo:await image($('logo'),320)});
  location.reload();
};`;

function viewer(db, item, admin) {
  const s = encodeURIComponent(item.slug);
  const frame = item.type === 'html' ? `/_raw/${s}` : item.url;
  const extra = [
    item.type === 'html' ? `<a href="/_download/${s}">⬇ הורדה</a>` : `<a href="${esc(item.url)}" target="_blank" rel="noopener">↗ לא נטען?</a>`,
    admin ? '<button onclick="openAdmin()">⚙ הגדרות</button>' : '',
    '<button onclick="reportBug()">🐞</button>',
  ].join('');
  return `<iframe src="${esc(frame)}" title="${esc(item.name)}" allow="clipboard-read; clipboard-write; microphone; camera; fullscreen"></iframe>
    <div class="fab"><a href="/">🏠 דף הבית</a>${extra}</div>`;
}

module.exports = { page, denied, home, viewer, adminDialog, adminScript };
