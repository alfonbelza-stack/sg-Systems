// Google Apps Script - שולח את קודי הכניסה ואת דיווחי הבאגים מהמייל שלך
// הגדרות הפרויקט > מאפייני סקריפט: MAIL_SECRET = אותו ערך כמו ב-Vercel
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var secret = PropertiesService.getScriptProperties().getProperty('MAIL_SECRET');
  if (!secret || data.secret !== secret) return reply_({ ok: false });
  MailApp.sendEmail(data.to, data.subject, data.text, { htmlBody: data.html });
  return reply_({ ok: true });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
