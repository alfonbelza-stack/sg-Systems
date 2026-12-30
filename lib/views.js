const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const enc = encodeURIComponent;
const pathOf = (i) => (i.category ? `/${enc(i.category)}` : '') + `/${enc(i.slug)}`;

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  bug: svg('<path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
  exit: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  home: svg('<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>'),
  down: svg('<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>'),
  open: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
};

const CSS = `
:root{--navy:#132a52;--gold:#d4af37;--ink:#1b2433;--muted:#6f7a90;--line:#e1e6f0;--soft:#f4f6fb}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;font-family:Heebo,"Segoe UI",Arial,sans-serif;background:radial-gradient(1100px 600px at 50% -10%,#27497f,transparent),#0b1730;background-attachment:fixed;color:var(--ink);min-height:100vh}
a{text-decoration:none;color:inherit}
.bar{position:fixed;top:12px;left:12px;direction:ltr;display:flex;gap:6px;z-index:10;background:#ffffffee;padding:6px;border-radius:40px;box-shadow:0 8px 24px #0005}
.ib{position:relative;width:38px;height:38px;border-radius:50%;border:0;padding:0;margin:0;display:grid;place-items:center;background:transparent;color:var(--navy);cursor:pointer;transition:.15s}
.ib:hover,.ib:focus-visible{background:var(--navy);color:var(--gold)}
.ib[data-tip]:hover::after,.ib[data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#0b1730;color:#fff;font-size:13px;padding:5px 10px;border-radius:8px;border:1px solid #ffffff33;direction:rtl;pointer-events:none;z-index:20}
.bar .ib:first-child[data-tip]::after{left:0;transform:none}
.wrap{max-width:1040px;margin:0 auto;padding:84px 18px 60px;text-align:center}
.head{color:#fff;margin-bottom:12px}
.head h1{margin:14px 0 8px;font-size:34px;font-weight:800}
.head::after{content:"";display:block;width:90px;height:4px;border-radius:4px;background:var(--gold);margin:0 auto}
.logo{width:112px;height:112px;object-fit:contain;border-radius:50%;background:#fff;padding:8px;border:3px solid var(--gold);box-shadow:0 0 0 8px #d4af3726}
h2{display:flex;align-items:center;gap:16px;color:var(--gold);font-size:21px;margin:40px 0 20px}
h2::before,h2::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,#d4af3788,transparent)}
.grid{display:flex;flex-wrap:wrap;justify-content:center;gap:20px}
.tile{position:relative;width:180px;background:linear-gradient(180deg,#fff,#f1f4fa);border-radius:22px;box-shadow:0 10px 26px #0004;transition:.2s;border:2px solid transparent}
.tile:hover{transform:translateY(-6px);border-color:var(--gold)}
.tile>a.go{display:flex;flex-direction:column;align-items:center;gap:12px;padding:30px 12px 22px;font-weight:600}
.ico{width:72px;height:72px;border-radius:20px;background:#fff;box-shadow:inset 0 0 0 1px var(--line),0 4px 10px #132a5214;display:grid;place-items:center;font-size:38px;overflow:hidden}
.ico img{width:48px;height:48px;object-fit:contain}
.tile .ib{position:absolute;top:6px;width:32px;height:32px;color:var(--muted)}
.tile .set{left:6px}.tile .dl{right:6px}
.tile .ib svg{width:17px;height:17px}
.empty{color:#c8d2e8;margin-top:50px}
.screen{min-height:100vh;display:grid;place-items:center;padding:20px}
.card{width:100%;max-width:420px;background:#fff;border-radius:24px;padding:34px 28px;text-align:center;box-shadow:0 24px 60px #0006;border-top:6px solid var(--gold)}
.card h1{margin:12px 0 4px}
.muted{color:var(--muted);font-size:14px}
input,select,textarea{font:inherit;width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--soft);text-align:center;color:var(--ink)}
input:focus,select:focus,textarea:focus{outline:2px solid var(--gold);background:#fff}
.btn{font:inherit;font-weight:600;width:100%;padding:12px;margin:8px 0 0;border-radius:12px;border:0;cursor:pointer;background:var(--navy);color:#fff}
.btn.gold{background:var(--gold);color:var(--ink)}
.btn.plain{background:var(--soft);color:var(--ink)}
.btn.danger{background:#fdecec;color:#a32c2c}
form input{margin-top:8px}
dialog{border:0;border-radius:22px;padding:0;width:min(560px,94vw);max-height:90vh;box-shadow:0 30px 80px #0008;text-align:center;color:var(--ink)}
dialog::backdrop{background:#0b1730cc;backdrop-filter:blur(4px)}
.dh{position:sticky;top:0;z-index:2;background:var(--navy);color:#fff;padding:14px;border-bottom:4px solid var(--gold);font-size:19px;font-weight:700}
.dh .ib{position:absolute;left:10px;top:9px;color:#fff}
.db{padding:18px 22px 22px}
fieldset{border:1px solid var(--line);border-radius:16px;margin:0 0 14px;padding:8px 14px 14px}
legend{font-weight:700;color:var(--navy);padding:0 8px}
label.f{display:block;font-size:13px;color:var(--muted);margin-top:10px}
label.f input,label.f select,label.f textarea{margin-top:4px}
.chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.chips label{cursor:pointer}
.chips input{position:absolute;opacity:0;width:1px;height:1px}
.chips span{display:block;padding:8px 15px;border-radius:30px;border:1px solid var(--line);background:var(--soft);font-size:14px}
.chips input:checked+span{background:var(--navy);color:#fff;border-color:var(--navy)}
.chips input:focus-visible+span{outline:2px solid var(--gold)}
.cat{display:flex;align-items:center;justify-content:space-between;background:var(--soft);border-radius:12px;padding:4px 14px;margin-top:6px}
#toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#fff;color:var(--ink);padding:12px 22px;border-radius:30px;box-shadow:0 8px 30px #0006;border:2px solid var(--gold);z-index:100;max-width:92vw}
#toast:popover-open{margin:0;top:auto;right:auto}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff}
`;

const CLIENT = `
const $=(i)=>document.getElementById(i);
function toast(t){
  const d=document.querySelector('dialog[open]')||document.body;
  let e=$('toast'); if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status')}
  d.appendChild(e); e.textContent=t; e.hidden=false; clearTimeout(e.t); e.t=setTimeout(()=>e.hidden=true,6000);
}
async function api(action, data) {
  const r = await fetch('/_api/' + action, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data||{}) });
  const j = await r.json().catch(()=>({error:'שגיאת שרת (ייתכן שהקובץ גדול מדי)'}));
  if (!r.ok) { toast(j.error || 'שגיאה'); throw new Error(j.error); }
  return j;
}
async function logout() { await api('logout'); location.href = '/'; }
if($('bugForm')) $('bugForm').onsubmit=async(e)=>{
  e.preventDefault();
  await api('bug',{text:$('bugText').value,page:decodeURI(location.pathname)});
  $('bugDlg').close(); $('bugText').value=''; toast('הדיווח נשלח למנהל. תודה!');
};
`;

// אייקון הלשונית: תמונה או אימוג'י
const favicon = (v) => {
  if (!v) return '';
  const href = /^(https?:|data:image\/)/.test(v) ? v
    : 'data:image/svg+xml,' + enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${esc(v)}</text></svg>`);
  return `<link rel="icon" href="${esc(href)}">`;
};

const page = (title, body, script = '', icon = '') => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${favicon(icon)}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;600;800&display=swap"><style>${CSS}</style></head>
<body>${body}<script>${CLIENT}${script}</script></body></html>`;

const logo = (db) => db.settings.logo ? `<img class="logo" src="${esc(db.settings.logo)}" alt="">` : '';
const btn = (tip, icon, attrs = '') => `<button type="button" class="ib" data-tip="${tip}" aria-label="${tip}" ${attrs}>${ICON[icon]}</button>`;
const link = (tip, icon, href, attrs = '') => `<a class="ib" data-tip="${tip}" aria-label="${tip}" href="${esc(href)}" ${attrs}>${ICON[icon]}</a>`;
const dialog = (id, title, body) => `<dialog id="${id}"><div class="dh">${title}${btn('סגירה', 'x', `onclick="${id}.close()"`)}</div><div class="db">${body}</div></dialog>`;

const bugDialog = dialog('bugDlg', 'דיווח על תקלה', `<form id="bugForm"><textarea id="bugText" rows="5" placeholder="מה קרה?" required></textarea><button class="btn gold">שליחה למנהל</button></form>`);

function denied(db, user, path) {
  const login = user
    ? `<p class="muted">מחובר כ-${esc(user)}</p><button class="btn gold" id="ask">בקשת גישה מהאחראי</button><button class="btn plain" onclick="logout()">כניסה עם מייל אחר</button>`
    : `<p class="muted">מורשה? היכנס עם המייל שלך</p>
       ${process.env.GOOGLE_CLIENT_ID ? '<div id="gbtn" style="display:flex;justify-content:center;min-height:44px"></div><p class="muted">או באמצעות קוד למייל</p>' : ''}
       <form id="f1"><input type="email" id="email" placeholder="כתובת מייל" required><button class="btn">שלח לי קוד</button></form>
       <form id="f2" hidden><input id="code" inputmode="numeric" autocomplete="one-time-code" placeholder="קוד בן 6 ספרות" required><button class="btn gold">כניסה</button></form>`;
  const body = `<div class="screen"><div class="card">${logo(db)}<h1>אין לך הרשאה</h1><p>לפרטים פנה לאחראי</p>${login}</div></div>`;
  const script = `
if($('f1')){
  $('f1').onsubmit=async(e)=>{e.preventDefault();await api('code',{email:$('email').value});$('f2').hidden=false;$('code').focus();toast('הקוד נשלח למייל')};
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
if($('ask'))$('ask').onclick=async()=>{await api('request',{page:${json(path)}});toast('הבקשה נשלחה')};`;
  return page('אין הרשאה', body, script, db.settings.logo);
}

const notFound = () => page('לא נמצא', '<div class="screen"><div class="card"><h1>הדף לא נמצא</h1><a class="btn" style="display:block" href="/">חזרה לדף הבית</a></div></div>');

const iconHtml = (it) => `<span class="ico">${/^(https?:|data:image\/)/.test(it.icon)
  ? `<img src="${esc(it.icon)}" alt="" onerror="this.replaceWith('🌐')">`
  : esc(it.icon || { html: '📄', site: '🌐', script: '⚙️' }[it.type])}</span>`;

function home(db, items, admin, category) {
  const groups = category ? [category] : [...db.categories, { key: '', name: 'כללי' }];
  const sections = groups.map((g) => {
    const list = items.filter((i) => i.category === g.key);
    if (!list.length) return '';
    return `<h2>${esc(g.name)}</h2><div class="grid">${list.map((i) => `<div class="tile">
      <a class="go" href="${pathOf(i)}">${iconHtml(i)}<span>${esc(i.name)}</span></a>
      ${admin ? btn('הגדרות המערכת', 'gear', `data-edit="${esc(i.id)}"`).replace('class="ib"', 'class="ib set"') : ''}
      ${i.type === 'html' ? link('הורדה', 'down', `/_download/${enc(i.id)}`).replace('class="ib"', 'class="ib dl"') : ''}</div>`).join('')}</div>`;
  }).join('');
  const bar = `<nav class="bar">${admin ? btn('הגדרות ראשיות', 'gear', 'onclick="openMain()"') + btn('הוספת מערכת', 'plus', 'onclick="openItem()"') : ''}
    ${category ? link('דף הבית', 'home', '/') : ''}${btn('דיווח תקלה', 'bug', 'onclick="bugDlg.showModal()"')}${btn('יציאה', 'exit', 'onclick="logout()"')}</nav>`;
  const body = `${bar}<main class="wrap"><header class="head">${logo(db)}<h1>${esc(category ? category.name : db.settings.title)}</h1></header>
    ${sections || '<p class="empty">עדיין אין מערכות להצגה</p>'}</main>${bugDialog}${admin ? itemDialog(db) + mainDialog(db) : ''}`;
  return page(db.settings.title, body, admin ? adminScript(db, '') : '', db.settings.logo);
}

const chips = (name, options) => `<div class="chips">${options.map(([v, t]) => `<label data-v="${v}"><input type="radio" name="${name}" value="${v}"><span>${t}</span></label>`).join('')}</div>`;

// חלונות ההגדרות נשלחים לדפדפן רק למנהל
const itemDialog = (db) => dialog('itemDlg', '<span id="itemTitle"></span>', `<form id="itemForm">
  <fieldset><legend>פרטים</legend>
    <label class="f">שם המערכת<input id="name" required></label>
    <label class="f">קטגוריה<select id="category"><option value="">כללי (ללא קידומת)</option>${db.categories.map((c) => `<option value="${esc(c.key)}">${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f">סיומת ללינק<input id="slug" required></label>
    <div class="muted" id="preview" dir="ltr"></div>
  </fieldset>
  <fieldset><legend>סוג</legend>${chips('type', [['site', 'אתר'], ['script', 'סקריפט'], ['html', 'דף HTML']])}</fieldset>
  <fieldset><legend>מקור</legend>${chips('source', [['url', 'כתובת אתר'], ['github', 'קישור GitHub'], ['file', 'העלאת קובץ']])}
    <div id="ghBox">
      <label class="f">בחירת מאגר<select id="ghRepo"><option value="">טוען...</option></select></label>
      <label class="f">בחירת דף<select id="ghFile"><option value="">קודם בחר מאגר</option></select></label>
      <p class="muted">או הדבקת קישור ידנית:</p>
    </div>
    <label class="f" id="urlBox">כתובת<input id="url" dir="ltr" placeholder="https://"></label>
    <label class="f" id="fileBox">קובץ HTML (עד 3MB)<input type="file" id="file" accept=".html,.htm"></label>
  </fieldset>
  <fieldset><legend>מי יכול להיכנס</legend>${chips('access', [['admin', 'רק מנהל'], ['main', 'מורשי הדף הראשי'], ['white', 'מורשי ראשי + רשימה לבנה'], ['black', 'רשימה שחורה']])}
    <p class="muted" id="hint"></p><textarea id="users" rows="3" dir="ltr" placeholder="מייל בכל שורה"></textarea>
  </fieldset>
  <fieldset><legend>אייקון</legend>
    <label class="f">אימוג'י או כתובת תמונה (ריק = אוטומטי)<input id="icon"></label>
    <label class="f">או העלאת תמונה<input type="file" id="iconFile" accept="image/*"></label>
  </fieldset>
  <button class="btn gold">שמירה</button>
  <button type="button" class="btn danger" id="del">מחיקת המערכת</button>
</form>`);

const mainDialog = (db) => dialog('mainDlg', 'הגדרות ראשיות', `
  <form id="setForm"><fieldset><legend>כללי</legend>
    <label class="f">כותרת הדף<input id="title" value="${esc(db.settings.title)}"></label>
    <label class="f">הסמל שלי<input type="file" id="logo" accept="image/*"></label>
    <label class="f">מורשי הדף הראשי<textarea id="main" rows="4" dir="ltr" placeholder="מייל בכל שורה">${esc(db.settings.mainUsers.join('\n'))}</textarea></label>
    <button class="btn gold">שמירה</button></fieldset></form>
  <form id="ghForm"><fieldset><legend>חיבור GitHub</legend>
    <p class="muted">${db.settings.github ? 'מחובר כ-' + esc(db.settings.github) : 'לא מחובר. מאגרים פרטיים דורשים חיבור'}</p>
    <p class="muted"><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener"><u>יצירת טוקן</u></a> עם הרשאה Contents: Read-only</p>
    <label class="f">הטוקן<input type="password" id="ghToken" dir="ltr" autocomplete="off" placeholder="github_pat_..." required></label>
    <button class="btn">חיבור</button>
    ${db.settings.github ? '<button type="button" class="btn danger" id="ghOff">ניתוק</button>' : ''}</fieldset></form>
  <form id="catForm"><fieldset><legend>קטגוריות</legend>
    ${db.categories.map((c) => `<div class="cat"><span>${esc(c.name)} <span class="muted" dir="ltr">/${esc(c.key)}</span></span>${btn('מחיקה', 'x', `data-cat="${esc(c.key)}"`)}</div>`).join('') || '<p class="muted">אין עדיין קטגוריות</p>'}
    <label class="f">שם הקטגוריה (יוצג ככותרת)<input id="catName" placeholder="תורני" required></label>
    <label class="f">המילה ללינק<input id="catKey" dir="ltr" placeholder="turani" required></label>
    <button class="btn">הוספת קטגוריה</button></fieldset></form>`);

const adminScript = (db, current) => `
const ITEMS=${json(db.items)}, CURRENT=${json(current)};
let editing='';
const lines=(s)=>s.split(/[\\s,;]+/).filter(Boolean);
const read=(f)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsText(f)});
async function image(input,max){
  const f=input.files[0]; if(!f) return null;
  const img=await createImageBitmap(f), k=Math.min(1,max/Math.max(img.width,img.height));
  const c=document.createElement('canvas'); c.width=img.width*k; c.height=img.height*k;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height); return c.toDataURL('image/png');
}
const form=$('itemForm');
const pick=(n)=>form.querySelector('input[name='+n+']:checked')?.value;
const set=(n,v)=>form.querySelector('input[name='+n+'][value='+v+']').checked=true;
const SOURCES={site:['url','github'],script:['url'],html:['file','github']};
const HINTS={admin:'רק מנהלי המערכת',main:'רק מי שמורשה לדף הראשי',white:'מורשי הדף הראשי, ובנוסף המיילים ברשימה',black:'כל מי שיתחבר עם מייל. המיילים ברשימה חסומים, גם אם הם מורשי הדף הראשי. מנהל לא נחסם'};
function refresh(){
  const allowed=SOURCES[pick('type')];
  if(!allowed.includes(pick('source'))) set('source',allowed[0]);
  form.querySelectorAll('input[name=source]').forEach(r=>r.parentElement.hidden=!allowed.includes(r.value));
  const s=pick('source'), a=pick('access');
  $('urlBox').hidden=s==='file'; $('fileBox').hidden=s!=='file';
  $('url').placeholder=s==='github'?'https://github.com/user/repo':'https://';
  $('users').hidden=!(a==='white'||a==='black'); $('hint').textContent=HINTS[a];
  $('ghBox').hidden=s!=='github';
  if(s==='github') loadRepos();
  $('preview').textContent=location.host+($('category').value?'/'+$('category').value:'')+'/'+($('slug').value||'...');
}
let reposLoaded=false;
const option=(v,t)=>new Option(t,v);
async function loadRepos(){
  if(reposLoaded) return; reposLoaded=true;
  try{
    const {repos}=await api('ghRepos');
    $('ghRepo').replaceChildren(option('','בחר מאגר'),...repos.map(r=>option(r.name,(r.private?'🔒 ':'')+r.name)));
  }catch{ $('ghRepo').replaceChildren(option('','אין חיבור ל-GitHub')); reposLoaded=false; }
}
$('ghRepo').onchange=async()=>{
  const repo=$('ghRepo').value; if(!repo) return;
  $('ghFile').replaceChildren(option('','טוען...'));
  const {files}=await api('ghFiles',{repo});
  if($('ghRepo').value!==repo) return;
  $('ghFile').replaceChildren(...(files.length?files.map(f=>option(f.url,f.path)):[option('','אין במאגר קבצי HTML')]));
  $('url').value=files[0]?.url||'';
};
$('ghFile').onchange=()=>{ if($('ghFile').value) $('url').value=$('ghFile').value };
function openItem(id){
  const it=ITEMS.find(i=>i.id===id)||{type:'site',source:'url',access:'admin',users:[]};
  editing=it.id||''; form.reset();
  for(const k of ['name','slug','category','url','icon']) $(k).value=it[k]||'';
  set('type',it.type); set('source',it.source); set('access',it.access);
  $('users').value=it.users.join('\\n'); $('del').hidden=!editing;
  $('itemTitle').textContent=editing?'הגדרות: '+it.name:'מערכת חדשה';
  $('ghRepo').value=''; $('ghFile').replaceChildren(option('','קודם בחר מאגר'));
  refresh(); itemDlg.showModal();
}
form.oninput=refresh; form.onchange=refresh;
form.onsubmit=async(e)=>{
  e.preventDefault();
  const f=pick('source')==='file'?$('file').files[0]:null;
  if(f&&f.size>3e6) return toast('הקובץ גדול מדי (עד 3MB)');
  const item={}; for(const k of ['name','slug','category','url','icon']) item[k]=$(k).value.trim();
  for(const k of ['type','source','access']) item[k]=pick(k);
  item.users=lines($('users').value);
  const up=await image($('iconFile'),128); if(up) item.icon=up;
  const res=await api('save',{id:editing,item,html:f?await read(f):null});
  if(CURRENT) location.href=res.path; else location.reload();
};
$('del').onclick=async()=>{if(confirm('למחוק את המערכת?')){await api('delete',{id:editing});location.href='/'}};
document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openItem(b.dataset.edit));
if($('setForm')){
  window.openMain=()=>mainDlg.showModal();
  const reopen=()=>{sessionStorage.setItem('main','1');location.reload()};
  $('setForm').onsubmit=async(e)=>{e.preventDefault();await api('settings',{title:$('title').value,mainUsers:lines($('main').value),logo:await image($('logo'),320)});location.reload()};
  $('ghForm').onsubmit=async(e)=>{e.preventDefault();await api('ghConnect',{token:$('ghToken').value});reopen()};
  if($('ghOff'))$('ghOff').onclick=async()=>{await api('ghConnect',{token:''});reopen()};
  $('catForm').onsubmit=async(e)=>{e.preventDefault();await api('addCategory',{name:$('catName').value,key:$('catKey').value});reopen()};
  document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=async()=>{if(confirm('למחוק את הקטגוריה?')){await api('deleteCategory',{key:b.dataset.cat});reopen()}});
  if(sessionStorage.getItem('main')){sessionStorage.removeItem('main');mainDlg.showModal()}
}`;

function viewer(db, item, admin, main) {
  let frame = item.url;
  if (item.source === 'file') frame = `/_raw/${enc(item.id)}`;
  if (item.source === 'github') frame = `/_gh/${enc(item.id)}/${enc(require('./github').parse(item.url).entry)}`;
  const bar = `<nav class="bar">${admin ? btn('הגדרות המערכת', 'gear', `data-edit="${esc(item.id)}"`) : ''}
    ${main ? link('דף הבית', 'home', '/') : ''}
    ${item.type === 'html' ? link('הורדה', 'down', `/_download/${enc(item.id)}`) : ''}
    ${item.source === 'url' ? link('לא נטען? פתח בחלון חדש', 'open', item.url, 'target="_blank" rel="noopener"') : ''}
    ${btn('דיווח תקלה', 'bug', 'onclick="bugDlg.showModal()"')}</nav>`;
  const body = `<iframe src="${esc(frame)}" title="${esc(item.name)}" allow="clipboard-read; clipboard-write; microphone; camera; fullscreen"></iframe>
    ${bar}${bugDialog}${admin ? itemDialog(db) : ''}`;
  // רק הפריט הנוכחי נשלח לדף הצפייה
  return page(item.name, body, admin ? adminScript({ ...db, items: [item] }, item.id) : '', item.icon || db.settings.logo);
}

module.exports = { pathOf, denied, notFound, home, viewer };
