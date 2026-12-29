const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// תבנית מעוצבת לכל המיילים
function template({ title, heading, lines = [], code, button }) {
  return `<div dir="rtl" style="background:#eef1f7;padding:32px 12px;font-family:Arial,sans-serif">
  <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden">
    <tr><td style="background:#132a52;color:#ffffff;text-align:center;padding:22px;font-size:20px;font-weight:bold;border-bottom:4px solid #d4af37">${esc(title)}</td></tr>
    <tr><td style="padding:28px 24px;text-align:center;color:#1b2433">
      <h2 style="margin:0 0 16px;font-size:22px">${esc(heading)}</h2>
      ${code ? `<div style="font-size:36px;letter-spacing:10px;font-weight:bold;background:#f6f1de;border:2px dashed #d4af37;border-radius:12px;padding:16px;margin:12px 0" dir="ltr">${esc(code)}</div>` : ''}
      ${lines.map((l) => `<p style="margin:8px 0;line-height:1.6;white-space:pre-wrap">${esc(l)}</p>`).join('')}
      ${button ? `<p style="margin-top:22px"><a href="${esc(button.url)}" style="background:#132a52;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:30px;display:inline-block">${esc(button.text)}</a></p>` : ''}
    </td></tr>
    <tr><td style="background:#f7f8fb;text-align:center;padding:12px;font-size:12px;color:#8790a3">הודעה זו נשלחה אוטומטית</td></tr>
  </table></div>`;
}

async function sendMail(to, subject, data) {
  const text = [data.heading, data.code, ...(data.lines || []), data.button?.url].filter(Boolean).join('\n');
  if (process.env.LOCAL_MEMORY === '1') { console.log('MAIL', to, subject, text); return; }
  const r = await fetch(process.env.MAIL_URL, {
    method: 'POST',
    body: JSON.stringify({ secret: process.env.MAIL_SECRET, to, subject, text, html: template(data) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error('שליחת המייל נכשלה');
}
module.exports = { sendMail, template };
