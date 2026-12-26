/* מצב דוגמה (?demo=1): מדף מלא להמחשה, במסד נתונים נפרד. נבנה מחדש פעם ביום, כדי שהתאריכים יישארו עדכניים. */
'use strict';
// [שם, סופר, עמודים, ז'אנר ראשי, ז'אנר נוסף]. כל הספרים הם יצירות מוכרות, והתאריכים והדירוגים מומצאים
const DEMO_BOOKS = [
  ['החטא ועונשו', 'פיודור דוסטויבסקי', 607, 2, 1], ['גאווה ודעה קדומה', "ג'יין אוסטן", 416, 2, 1], ['אלטנוילנד', 'בנימין זאב הרצל', 240, 21, 2], ['דרקולה', 'ברם סטוקר', 448, 4, 2], ['הרוזן ממונטה כריסטו', 'אלכסנדר דיומא', 1120, 2, 18],
  ['שרלוק הולמס: כלבם של בני בסקרוויל', 'ארתור קונן דויל', 224, 3, 2], ['המלט', 'ויליאם שייקספיר', 208, 5, 2], ['מלחמת העולמות', "ה' ג' ולס", 232, 4, 2], ["ג'יין אייר", 'שרלוט ברונטה', 560, 2, 1], ['מובי דיק', 'הרמן מלוויל', 688, 2, 1],
  ['פרנקנשטיין', 'מרי שלי', 280, 4, 2], ['עלובי החיים', 'ויקטור הוגו', 1232, 2, 18], ['אליס בארץ הפלאות', 'לואיס קרול', 160, 6, 2], ['אוליבר טוויסט', "צ'ארלס דיקנס", 512, 2, 1], ['מכונת הזמן', "ה' ג' ולס", 144, 4, 20],
  ['שכול וכישלון', 'יוסף חיים ברנר', 320, 0, 2], ['כה אמר זרתוסטרא', 'פרידריך ניטשה', 384, 15, 2], ['אי המטמון', 'רוברט לואיס סטיבנסון', 264, 6, 2], ['האחים קרמזוב', 'פיודור דוסטויבסקי', 960, 2, 1], ['מסביב לעולם בשמונים יום', "ז'ול ורן", 256, 6, 2],
  ['תמונתו של דוריאן גריי', 'אוסקר ויילד', 272, 2, 1], ['מוצא המינים', "צ'ארלס דרווין", 576, 13, 2], ['הנסיך', 'ניקולו מקיאוולי', 144, 11, 15], ['פינוקיו', 'קרלו קולודי', 192, 6, 2], ['המפקח הכללי', 'ניקולאי גוגול', 128, 5, 19],
  ['אותלו', 'ויליאם שייקספיר', 192, 5, 2], ['שלושת המוסקטרים', 'אלכסנדר דיומא', 704, 18, 2]
];
async function demoSeed() {
  if (S.set.demoDay === today()) return;
  const Y = +today().slice(0, 4), yday = Math.round((new Date(today()) - new Date(Y + '-01-01')) / 864e5) + 1, now = Math.min(16, 6 + Math.floor(yday / 25)), books = [], sessions = [], quotes = [];
  const add = (x, o) => { const b = newBook({ title: x[0], author: x[1], pages: x[2], pagesOk: true, genre: GENRES[x[3]], genres: [GENRES[x[4]]], ...o }); books.push(b); return b; };
  DEMO_BOOKS.forEach((x, i) => {
    // הראשונים נגמרו השנה, והשאר בשתי השנים שלפניה
    const finish = i < now ? addDays(today(), -Math.floor((yday - 1) * (i + .5) / now)) : addDays(`${Y - 1 - (i - now) % 2}-12-20`, -(i * 47) % 340);
    add(x, { status: 'done', page: x[2], finish, start: addDays(finish, -Math.ceil(x[2] / 30)), rating: [5, 4, 4.5, 3, 5, 4, 3.5][i % 7], added: finish });
  });
  const a = add(['אנה קרנינה', 'לב טולסטוי', 860, 2, 1], { status: 'reading', page: 412, start: addDays(today(), -20), touched: '2' }), b = add(['סידהרתא', 'הרמן הסה', 152, 15, 1], { status: 'reading', page: 60, start: addDays(today(), -5), touched: '1' });
  [['עשרים שנה אחרי', 'אלכסנדר דיומא', 880, 2, 18], ['האיש הבלתי נראה', "ה' ג' ולס", 192, 4, 2]].forEach(x => add(x, { status: 'later', added: addDays(today(), -240) }));
  [['שלושת המוסקטרים', 1], ['עשרים שנה אחרי', 2]].forEach(([t, v]) => Object.assign(books.find(x => x.title === t), { series: 'המוסקטרים', vol: v }));
  [['דון קיחוטה', 'מיגל דה סרוונטס', 1072, 2, 19], ['הגלגול', 'פרנץ קפקא', 96, 20, 2], ['מלחמה ושלום', 'לב טולסטוי', 1424, 2, 18]].forEach(x => add(x, { status: 'later' }));
  for (let d = 0, at = 412; d < 19; d++) { const n = [14, 22, 31, 18, 25, 12, 27][d % 7]; sessions.push({ id: uid(), bookId: a.id, date: addDays(today(), -d), pages: n, minutes: n * 2, from: at - n, to: at }); at -= n; }
  [[1, 24, 36], [3, 36, 0]].forEach(([d, n, f]) => sessions.push({ id: uid(), bookId: b.id, date: addDays(today(), -d), pages: n, minutes: n * 2, from: f, to: f + n }));
  quotes.push({ id: uid(), text: 'כל המשפחות המאושרות דומות זו לזו. כל משפחה אומללה, אומללה בדרכה שלה.', bookId: a.id, page: 1, date: today() }, { id: uid(), text: 'להיות או לא להיות, זאת השאלה.', bookId: books.find(x => x.title === 'המלט').id, page: 88, date: addDays(today(), -9) });
  await tx(['books', 'sessions', 'quotes', 'kv'], 'readwrite', t => { for (const [n, l] of Object.entries({ books, sessions, quotes })) { const o = t.objectStore(n); o.clear(); l.forEach(x => o.put(x)); } t.objectStore('kv').put({ ...S.set, goalDay: 20, goalYear: 20, goalsM: { [Y + '-10']: 1, [Y + '-11']: 2, [Y + '-12']: 2 }, goalsMP: {}, goalsBy: { [Y - 1]: 6, [Y]: 20 }, readsFixed: 1, pagesAsked: 1, chal: [{ id: 'demochal', type: 'genre', val: 'קלאסיקה', n: 10, from: Y + '-01-01', to: Y + '-12-31' }], timer: null, demoDay: today() }, 'settings'); });
  await load();
}
document.body.insertAdjacentHTML('beforeend', '<div id="demo"><span>מדף לדוגמה</span><button class="btn s p" data-act="demoexit">להתחיל מדף משלי</button></div>');
