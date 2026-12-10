// קרב מוחות · הגדרות שרת
// כדי להפעיל חדרים משותפים, טבלת שיאים ודיווחים דרך בסיס נתונים פרטי:
// צרו פרויקט חינמי ב-Supabase, הריצו את supabase-setup.sql, והדביקו כאן את הכתובת ואת המפתח הציבורי (anon / publishable).
// המפתח הציבורי מיועד להיות גלוי בדפדפן. ההרשאות נאכפות בבסיס הנתונים עצמו (RLS).
// כל עוד השדות ריקים, המשחק עובד כמו קודם: חדרים דרך שרת ציבורי, וטבלת שיאים מקומית בלבד.
window.TRIVIA_CONFIG = {
  supabaseUrl: '',   // לדוגמה: 'https://abcdefgh.supabase.co'
  supabaseKey: '',   // המפתח הציבורי (anon public key)
  issuesUrl: 'https://github.com/menahem-shwartz/menahem-shwartz.github.io/issues/new'  // גיבוי לדיווח על שאלה כשאין שרת
};
