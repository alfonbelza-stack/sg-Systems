async function sendMail(to, subject, text) {
  if (process.env.LOCAL_MEMORY === '1') { console.log('MAIL', to, subject, text); return; }
  const r = await fetch(process.env.MAIL_URL, {
    method: 'POST',
    body: JSON.stringify({ secret: process.env.MAIL_SECRET, to, subject, text }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error('שליחת המייל נכשלה');
}
module.exports = { sendMail };
