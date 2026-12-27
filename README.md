# פורטל המערכות שלי

## התקנה
1. **שולח המייל:** ב-script.google.com פתח פרויקט חדש והדבק את `mail/Code.gs`.
   בהגדרות הפרויקט > מאפייני סקריפט הוסף `MAIL_SECRET` (מחרוזת אקראית ארוכה).
   פריסה > פריסה חדשה > אפליקציית אינטרנט. הפעלה בתור: אני. גישה: כל אחד. אשר הרשאות והעתק את כתובת ה-`/exec`.
2. **GitHub:** צור מאגר פרטי והעלה את כל הקבצים (כולל התיקיות api, lib).
3. **Vercel:** Add New > Project > בחר את המאגר > Deploy.
4. **מסד נתונים:** בפרויקט ב-Vercel > Storage (או Marketplace) > Upstash for Redis > צור וחבר לפרויקט.
5. **Settings > Environment Variables:**

| שם | ערך |
|---|---|
| ADMIN_EMAIL | המייל שלך (רק הוא מנהל) |
| SESSION_SECRET | מחרוזת אקראית, לפחות 32 תווים |
| MAIL_URL | כתובת ה-exec משלב 1 |
| MAIL_SECRET | אותו ערך משלב 1 |
| GOOGLE_CLIENT_ID | מזהה הלקוח לכניסה עם Google (ראה למטה) |

6. Deployments > Redeploy.
7. היכנס לאתר, קבל קוד למייל, ולחץ "הגדרות": העלה את הסמל, הוסף מורשים ומערכות.

## כניסה עם Google
1. ב-console.cloud.google.com צור פרויקט, ופתח את Google Auth Platform.
2. מלא את פרטי המיתוג (Branding), ובחר קהל External. פרסם את האפליקציה (Publish).
3. Clients > Create client > Web application.
4. ב-Authorized JavaScript origins הוסף את כתובת האתר, למשל `https://my-portal.vercel.app` (בלי / בסוף).
5. העתק את ה-Client ID למשתנה `GOOGLE_CLIENT_ID` ב-Vercel ובצע Redeploy.

## חשוב לדעת
- **אתרים וסקריפטים חיצוניים:** הפורטל חוסם את הכניסה דרכו בלבד. מי שמכיר את הכתובת המקורית יוכל להיכנס ישירות, לכן צריך להגן גם עליהם.
- **אתר שלא מוצג בתוך הדף:** יש אתרים שחוסמים הטמעה; לחץ "לא נטען?". ב-Apps Script שלך הוסף ב-doGet:
  `.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)`
- **דפי HTML:** נשמרים בפורטל ומוגנים במלואם, עד 3MB לקובץ. העלה רק קוד שלך או קוד שאתה סומך עליו, כי הוא רץ באותו דומיין.
- מי שהוריד קובץ יכול להעביר אותו הלאה.
- חשבון Gmail רגיל מוגבל בכמות המיילים ביום; הפורטל שולח עד 60 קודי כניסה ביממה.
