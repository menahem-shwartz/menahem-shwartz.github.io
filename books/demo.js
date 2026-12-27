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
// כריכות מקוריות לדוגמה, מצוירות במקום, כדי שהמדף ייראה כמו מדף אמיתי
const DP = [['#7A1F2B', '#E8C98A', '#F6E9D2'], ['#123B4A', '#E2A33B', '#F2EBDD'], ['#EFE3CB', '#B5402A', '#2A2030'], ['#2F5D50', '#E9D8A6', '#F7F1E1'], ['#D9A441', '#3A1F4D', '#24142F'], ['#1F2A56', '#D4654A', '#F4EBDC'], ['#C65D3B', '#F3E2C0', '#FFF6E6'], ['#5B3A6E', '#D9B65C', '#F5EAF3'], ['#DCE3E1', '#2B5876', '#1B2C3A'], ['#23231F', '#C9A24B', '#EFE8D8'], ['#8FA9A3', '#40291F', '#23160F'], ['#A33B52', '#F0B79B', '#FFF0E6']];
async function demoCover(t, a, i) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 400, H = c.height = 600, [bg, ac, tx] = DP[i % DP.length], h = hash(t), r = k => (h >>> k) % 97 / 97; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = ac; x.direction = 'rtl'; x.textAlign = 'center'; let ty = 120;
  const k = i % 6; if (k === 0) { x.beginPath(); x.arc(200, 400, 120, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(240, 370, 104, 0, 7); x.fill(); } else if (k === 1) { for (let j = 0; j < 7; j++) { x.globalAlpha = .25 + j * .1; x.beginPath(); x.moveTo(0, 360 + j * 36); for (let q = 0; q <= W; q += 20) x.lineTo(q, 360 + j * 36 + Math.sin(q / 60 + j + r(3) * 6) * 18); x.lineTo(W, H); x.lineTo(0, H); x.fill(); } x.globalAlpha = 1; }
  else if (k === 2) { x.lineWidth = 7; x.strokeRect(28, 28, W - 56, H - 56); x.lineWidth = 2; x.strokeRect(42, 42, W - 84, H - 84); x.beginPath(); x.moveTo(200, 330); x.lineTo(262, 410); x.lineTo(200, 490); x.lineTo(138, 410); x.fill(); } else if (k === 3) { for (let j = 0; j < 9; j++) x.fillRect(40 + j * 36, 540 - 60 - (h >>> j) % 180, 24, 60 + (h >>> j) % 180); } else if (k === 4) { x.fillRect(0, 330, W, 270); x.fillStyle = bg; x.beginPath(); x.moveTo(60, 600); x.lineTo(200, 390); x.lineTo(340, 600); x.fill(); } else { x.lineWidth = 5; for (let j = 1; j < 9; j++) { x.beginPath(); x.arc(200, 620, j * 34, Math.PI, 0); x.stroke(); } }
  x.fillStyle = tx; x.font = '800 58px Frank'; const ls = ['']; for (const w of t.split(' ')) { if (ls.at(-1) && x.measureText(ls.at(-1) + ' ' + w).width > 310) ls.push(w); else ls[ls.length - 1] = (ls.at(-1) + ' ' + w).trim(); } ls.slice(0, 4).forEach((q, j) => { let z = 58; do x.font = `800 ${z}px Frank`; while (x.measureText(q).width > 316 && (z -= 3) > 26); x.fillText(q, 200, ty + j * 62); }); x.font = '400 27px Rubik'; x.fillText(a, 200, ty + Math.min(4, ls.length) * 62 - 6);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .88));
}
async function demoSeed() {
  if (S.set.demoDay === today() + 'b') return; await Promise.all(['800 58px Frank', '400 27px Rubik'].map(f => document.fonts.load(f, 'אב')));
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
  for (const [i, b] of books.entries()) b.cover = await demoCover(b.title, b.author, i);
  await tx(['books', 'sessions', 'quotes', 'kv'], 'readwrite', t => { for (const [n, l] of Object.entries({ books, sessions, quotes })) { const o = t.objectStore(n); o.clear(); l.forEach(x => o.put(x)); } t.objectStore('kv').put({ ...S.set, goalDay: 20, goalYear: 20, goalsM: { [Y + '-10']: 1, [Y + '-11']: 2, [Y + '-12']: 2 }, goalsMP: {}, goalsBy: { [Y - 1]: 6, [Y]: 20 }, readsFixed: 1, pagesAsked: 1, chal: [{ id: 'demochal', type: 'genre', val: 'קלאסיקה', n: 10, from: Y + '-01-01', to: Y + '-12-31' }], timer: null, demoDay: today() + 'b' }, 'settings'); });
  await load();
}
document.body.insertAdjacentHTML('beforeend', '<div id="demo"><span>מדף לדוגמה</span><button class="btn s p" data-act="demoexit">להתחיל מדף משלי</button></div>');
