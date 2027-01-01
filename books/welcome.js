/* היכרות: נושאים, קיר כריכות לסימון ספרים שכבר נקראו, ומשם ליעד ולהמלצות. הקיר זמין גם אחר כך, מהמדף הריק ומ"מה הלאה".
   וגם: המצבים הריקים, וההתקנה לפי סוג המכשיר */
'use strict';
// כריכות מוכנות לספרים הנפוצים, כדי שהקיר הראשון יהיה מלא מיד. כל השאר נטען מהחנויות בזמן הגלילה. הסדר כאן הוא גם סדר ההופעה
const WLE = 'https://images.e-vrit.co.il/cdn-cgi/image/width=400,format=auto,quality=85/Images/Products/', WLB = 'https://www.booknet.co.il/Images/Site/Products/';
const WLC = `קיצור תולדות האנושות|newcovers/kitzur_toldot_haenoshut_master.jpg
הארי פוטר ואבן החכמים|NewBO/Products/9404/HarryPotter1_Master.jpg
סיפור על אהבה וחושך|covers_2017/_master(23).jpg
הנסיך הקטן|#3200112627.jpg
שלוש קומות|newcovers/shlosh_komot_master.jpg
1984|covers_2019/1984_master.jpg
האלכימאי|YediotMasters/alchemist_master.jpg
נעלמת|Ebooks/gone_girl_master(2).jpg
מישהו לרוץ איתו|newcovers/someone_to_run_with_master.jpg
החברה הגאונה|newcovers/lamica_geniale_master.jpg
האדם מחפש משמעות|NewBO/Products/12141/mechapes_Master.jpg
ההוביט|NewBO/Products/17910/master17910.jpg
איש ושמו אובה|NewBO/Products/3020/ove_Master.jpg
צופן דה וינצ'י|covers_2017/_master(21).jpg
מאה שנים של בדידות|AmOvedMasters/100years_master.jpg
רומן רוסי|AmOvedMasters/romanrussi_master.jpg
הרגלים אטומיים|NewBO/Products/20911/ATOMIC_HABITS_Master.jpg
גאווה ודעה קדומה|ebooks2/pride_and_prehudice_master.jpg
המטופלת השקטה|covers_2019/silent_master.jpg
חוות החיות|covers_2019/havat_master.jpg
שירת סרטני הנהר|NewBO/Products/17177/shirat_Master.jpg
משחקי הרעב|covers_2020/mischakey_haraav_master.jpg
מלכת היופי של ירושלים|#2000529147.jpg
הזמיר|newcovers/hazamir_master(1).jpg
החטא ועונשו|YediotMasters/hacheteveonshoyed_master.jpg
רצח באוריינט אקספרס|covers_2017/rezach_master.jpg
לחשוב מהר, לחשוב לאט|KinneretMasters/lahsovmaher_master.jpg
אנשים כמונו|covers_2019/kamonu_master.jpg
אל תיגע בזמיר|newcovers/tokill_amockingbird_master.jpg
גנבת הספרים|ModanMasters/ganevethasfarim_master(1).jpg
התפסן בשדה השיפון|AmOvedMasters/catcher_master.jpg
הבושם|covers_2020/992191_master.jpg
נערה עם קעקוע דרקון|#2000521288.jpg
הזקן והים|ebooks2/the_old_man_and_the_sea_master.jpg
סטונר|ebooks2/stoner_master.jpg
חולית|#3200113594.jpg
כל החיים לפניו|AmOvedMasters/kolhhyimlfanav_master.jpg
הזר|AmOvedMasters/hazar_master.jpg`.split('\n').map(l => l.split('|'));
const wlPop = (() => { let m; return () => m ||= new Map(WLC.map(([t], i) => [t, i])); })(), wlUrl = c => { const p = !c.en && WLC[wlPop().get(c.title)]?.[1]; return !p ? '' : p[0] === '#' ? WLB + p.slice(1) : WLE + p; };
const WL = { pick: new Map(), tab: '', q: '', n: 0, list: [], saved: 0, half: 0, io: null }, WLN = 24;
const wlDots = i => `<div class="wldt" role="img" aria-label="שלב ${i} מתוך 3">${[1, 2, 3].map(k => `<i${k <= i ? ' class="on"' : ''}></i>`).join('')}</div>`;

/* ---------- 1. נושאים ---------- */
function wlTopics() {
  const n = (S.set.rcSeed || []).length;
  sheet('היכרות', `${wlDots(1)}<h1 class="wlh">מה מעניין אותך?</h1><p class="sub">אפשר לבחור עד שלושה. לפי זה ייבחרו הספרים במסך הבא.</p>${rcChips('wlseed')}<div class="wlf"><button class="btn p" data-act="wlwall">${n ? 'המשך' : 'המשך בלי לבחור'}</button></div>`, { full: true, key: 'wel1', again: wlTopics });
}

/* ---------- 2. קיר הכריכות ---------- */
// שני ספרים מהתחומים שנבחרו ואחד מוכר לכולם, לסירוגין, כדי שכל שורה תהיה גם אישית וגם מוכרת
function wlOrder() {
  const own = rcOwn(), P = wlPop(), all = rcYes().filter(c => !c.en && !own(c)), q = norm(WL.q), pop = c => P.has(c.title) ? 1 - P.get(c.title) / 200 : c.q * .5, by = l => l.sort((a, b) => pop(b) - pop(a));
  if (q) { const w = q.split(' '); return all.filter(c => { const t = norm(c.title + ' ' + c.author); return w.every(x => t.includes(x)); }); }
  const inK = (c, k) => c.genre === k || c.genres.includes(k) || c.tp.includes(k); if (WL.tab) return by(all.filter(c => inK(c, WL.tab)));
  const sd = S.set.rcSeed || [], kid = sd.includes('ילדים ונוער'), a = by(all.filter(c => sd.some(k => inK(c, k)))), A = new Set(a), b = by(all.filter(c => !A.has(c) && (kid || c.genre !== 'ילדים ונוער' || P.has(c.title)))), out = [];
  while (a.length || b.length) out.push(...a.splice(0, 2), ...b.splice(0, a.length ? 1 : 3)); return out;
}
const wlSay = (c, v) => `${c.title}, ${c.author}${v ? v > 1 ? ', אהבתי במיוחד' : ', קראתי' : ''}`;
const wlCell = c => { rcReg.set(c.id, c); const v = WL.pick.get(c.id) || 0; return `<button class="wlc${v ? ' v' + v : ''}" data-act="wlpick" data-v="${esc(c.id)}"${rcAt(c)} aria-pressed="${!!v}" aria-label="${esc(wlSay(c, v))}">${rcCov(c)}<i>${v > 1 ? '♥' : '✓'}</i></button>`; };
const wlGo = () => { const n = WL.pick.size; return n ? `להוסיף למדף ${count(n, 'ספר אחד', 'ספרים')}` : S.books.length ? 'סגירה' : 'לדלג'; };
function wlWall() {
  const tabs = [['', 'בשבילך'], ...['ספרות ישראלית', 'ספרות מתורגמת', 'מתח ובלש', 'מדע בדיוני ופנטזיה', 'קלאסיקה', 'היסטוריה', 'רומן היסטורי', 'ביוגרפיה וזיכרונות', 'פסיכולוגיה', 'פילוסופיה', 'כלכלה ועסקים', 'מדע וטכנולוגיה', 'פוליטיקה וחברה', 'שירה ומחזות', 'ילדים ונוער', 'הומור וסאטירה'].map(g => [g, g])];
  const el = sheet(S.books.length ? 'ספרים שכבר קראתי' : 'היכרות', `${S.books.length ? '' : wlDots(2)}<h1 class="wlh">מה כבר קראת?</h1><p class="sub">לחיצה על כריכה: קראתי. לחיצה נוספת: אהבתי במיוחד. תאריכים וציונים אפשר להוסיף אחר כך.</p>
   <input class="f" id="wlq" type="search" placeholder="חיפוש ברשימה" aria-label="חיפוש ספר או סופר ברשימה" value="${esc(WL.q)}" enterkeyhint="search" autocomplete="off">
   <div class="chips" role="group" aria-label="תחום">${tabs.map(([k, l]) => `<button data-act="wltab" data-v="${esc(k)}" aria-pressed="${WL.tab === k}">${esc(l)}</button>`).join('')}</div>
   <div class="wlg" id="wlg"></div><div id="wle"></div><div class="wlf"><button class="btn p" id="wlb" data-act="wlsave">${wlGo()}</button></div>`, { full: true, key: 'wel2', again: wlWall, close: () => WL.io?.disconnect() });
  $('#wlq').addEventListener('input', e => { WL.q = e.target.value; clearTimeout(WL.t); WL.t = setTimeout(wlFill, 160); }); dirty = WL.pick.size > 0; wlFill(); return el;
}
function wlFill() {
  const g = $('#wlg'); if (!g) return; WL.io?.disconnect(); WL.list = wlOrder(); WL.n = 0; g.innerHTML = ''; wlMore();
  // סוף הרשימה מתקרב: עוד שורות
  WL.io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) wlMore(); }, { root: $('#sheet').firstChild, rootMargin: '900px' }); WL.io.observe($('#wle'));
}
function wlMore() {
  const g = $('#wlg'); if (!g) return; const l = WL.list.slice(WL.n, WL.n += WLN); g.insertAdjacentHTML('beforeend', l.map(wlCell).join('')); rcCovers(g);
  $('#wle').innerHTML = WL.n < WL.list.length ? '' : `<div class="wlz"><p class="sub">${WL.list.length ? 'לא מצאת ספר שקראת?' : 'הספר הזה לא ברשימה הקצרה.'}</p><button class="btn" data-act="wlfind">חיפוש בכל הספרים</button></div>`;
}

/* ---------- 3. המדף מוכן ---------- */
async function wlSave() {
  const ids = [...WL.pick]; if (!ids.length) return S.books.length ? closeSheet() : wlDone();
  const b = ids.map(([id, v]) => [rcReg.get(id), v]).filter(([c]) => c && !dup(c)).map(([c, v]) => newBook({ title: c.title, author: c.author, pages: c.pages || 0, page: c.pages || 0, genre: c.genre === 'אחר' ? '' : c.genre || '', genres: c.genres || [], coverUrl: RC?.cv[c.id]?.u || wlUrl(c), status: 'done', rating: v > 1 ? 5 : 0, touched: new Date().toISOString() }));
  $('#wlb').disabled = true; await saveSet({ wins: null }); // העיטורים נרשמים בשקט, בלי חגיגה על ספרים ישנים
  await tx('books', 'readwrite', t => { const o = t.objectStore('books'); b.forEach(x => o.put(x)); }); S.books.push(...b); WL.pick.clear(); WL.q = WL.tab = ''; WL.saved = b.length; rcC = null; dirty = false; buzz([12, 50, 24]);
  await saveSet({ wlq: [...new Set([...(S.set.wlq || []), ...b.map(x => x.id)])] }); navigator.storage?.persist?.().catch(() => {}); wlDone(); wlCovers();
}
function wlDone() {
  const n = S.books.filter(b => b.status === 'done').length, l = S.books.filter(b => b.status === 'done').slice(-5).reverse(), y = today().slice(0, 4), w = 'style="width:100%;margin-top:10px"';
  sheet('היכרות', `${wlDots(3)}<div class="bkh lnh wlr">${l.length ? `<div class="ssf big" aria-hidden="true">${l.map((b, i) => `<span style="--i:${i - (l.length - 1) / 2}">${cover(b)}</span>`).join('')}</div>` : ''}<h1>${n ? count(n, 'ספר אחד על המדף', 'ספרים על המדף') : 'המדף מוכן'}</h1><p class="sub">${n ? 'הנתונים וההמלצות כבר מתבססים עליהם.' : 'אפשר להתחיל מהספר שקוראים עכשיו.'}</p></div>
   <button class="btn p" ${w} data-act="add" data-st="reading">${ic('plus')}מה קוראים עכשיו?</button><button class="btn" ${w} data-act="gpick" data-v="${y}">לבחור יעד ל-${y}</button><button class="btn" ${w} data-act="recs">מה כדאי לקרוא הלאה?</button><button class="lnk wlx" data-act="shut">למסך הבית</button>`, { full: true, key: 'wel3', again: wlDone });
}
// הכריכות נשמרות לטלפון ברקע, אחת אחת. אם האפליקציה נסגרת באמצע, זה ממשיך בפתיחה הבאה
async function wlCovers() {
  if (WL.busy || DEMO || !navigator.onLine) return; WL.busy = 1; let hit = 0;
  try { await loadRC(); for (const id of [...(S.set.wlq || [])]) { const b = book(id); if (b && !b.cover) { try { const u = b.coverUrl || await rcCoverOf({ id: rcId(b.title, b.author), title: b.title, author: b.author }), c = u && await fetchCover(u), x = book(id); if (x && !x.cover && (c || u)) { await put('books', { ...x, coverUrl: u, cover: c || null }); if (++hit % 6 === 0 && $('#sheet').hidden) render(); } } catch { if (!navigator.onLine) return; } } await saveSet({ wlq: (S.set.wlq || []).filter(x => x !== id) }); } } finally { WL.busy = 0; if (hit && $('#sheet').hidden) render(); }
}

/* ---------- מסך הבית הריק, ומצבים ריקים ---------- */
function wlHome() {
  const fan = ['שלוש קומות', 'הארי פוטר ואבן החכמים', 'קיצור תולדות האנושות', 'החברה הגאונה', '1984'].map(t => rcYes().find(c => c.title === t)).filter(Boolean), m = (fan.length - 1) / 2;
  return `<header class="hero wlo"><div class="top"><h1>המדף שלי</h1><button class="icon" data-act="settings" aria-label="הגדרות">${ic('gear')}</button></div><div class="ssf big" aria-hidden="true">${fan.map((c, i) => `<span style="--i:${i - m}">${rcCov(c)}</span>`).join('')}</div>
   <h2>כל ספר שקראת, במקום אחד</h2><p>מה קוראים עכשיו, כמה נשאר ומה כבר נקרא. הכול נשמר במכשיר שלך, בלי הרשמה.</p><button class="btn gold" data-act="wel">מתחילים</button></header>
   ${isIos() && !installed() && !DEMO ? `<div class="note wli"><p><b>באייפון כדאי להתקין לפני שמתחילים.</b> הספרים שנוספים בדפדפן לא עוברים לבד לאפליקציה המותקנת.</p><button class="btn s p" data-act="install">איך מתקינים?</button></div>` : installCard()}
   <div class="wlk"><button class="btn" data-act="add">${ic('plus')}הוספת ספר אחד</button>${DEMO ? '' : `<button class="btn" data-act="demo">${ic('shelf')}הצצה למדף לדוגמה</button><h2>כבר יש רשימת ספרים?</h2><div class="row"><button class="btn s g" data-act="import">ייבוא מקובץ</button>${BK() ? '<button class="btn s g" data-act="cloudask">שחזור מהענן</button>' : ''}</div>`}</div>`;
}
// מדף עם מקומות שמחכים, במקום עמוד לבן
const ghost = '<div class="gsh" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
function emptyLib(st) {
  const [h, t] = { done: ['כאן יעמדו הספרים שקראת', 'אפשר לסמן כמה בבת אחת מתוך קיר של כריכות, או להוסיף אחד אחד.'], later: ['הספרים שמחכים לתורם', 'המלצה של חבר, משהו מחלון ראווה, הספר הבא בסדרה.'], reading: ['אין ספר בקריאה כרגע', 'ספר שמתחילים יופיע כאן ובמסך הבית.'], dropped: ['אין ספרים שננטשו', 'לא כל ספר חייבים לסיים. מי שננטש עובר לכאן, והוא לא נספר ביעד.'] }[st] || ['עוד אין כאן ספרים', ''];
  return `<div class="empty">${ghost}<h2>${h}</h2><p class="sub">${t}</p>${st === 'dropped' ? '' : st === 'done' ? `<button class="btn p" data-act="wlwall">לסמן ספרים שקראתי</button><button class="btn" data-act="add" data-st="done">${ic('plus')}הוספת ספר</button>` : `<button class="btn p" data-act="add" data-st="${st}">${ic('plus')}הוספת ספר</button><button class="btn" data-act="recs">מה כדאי לקרוא?</button>`}</div>`;
}
const emptyStats = (h, t) => `<div class="empty"><div class="gbr2" aria-hidden="true">${[34, 58, 42, 76, 52, 90, 64].map(x => `<i style="height:${x}%"></i>`).join('')}</div><h2>${h}</h2><p class="sub">${t}</p><button class="btn p" data-act="wlwall">לסמן ספרים שקראתי</button><button class="btn" data-act="add">${ic('plus')}הוספת ספר</button></div>`;

/* ---------- התקנה לפי המכשיר ---------- */
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const IOSH = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1"/></svg>';
function installSheet() {
  const ios = isIos(), mob = ios || /Android/.test(navigator.userAgent), li = l => `<ol class="steps">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  sheet(mob ? 'התקנה בטלפון' : 'התקנה במחשב', ios ? li(['פותחים את הדף הזה ב-Safari.', `לוחצים על כפתור השיתוף ${IOSH}. אם הוא לא מופיע, הוא בתוך תפריט שלוש הנקודות.`, 'גוללים ובוחרים "הוספה למסך הבית".', 'לוחצים על "הוספה", ומשם פותחים תמיד מהאייקון החדש.']) + (S.books.length ? `<p class="note">באייפון האפליקציה המותקנת שומרת את הספרים בנפרד מהדפדפן. כדי להעביר את ${count(S.books.length, 'הספר שכבר כאן', 'הספרים שכבר כאן')}: מפעילים כאן גיבוי לענן, ובאפליקציה המותקנת בוחרים "שחזור מהענן" עם הקוד.</p>${BK() ? '<button class="btn" style="width:100%;margin-top:12px" data-act="cloud">גיבוי לענן</button>' : ''}` : '<p class="note">הספרים נשמרים בתוך האפליקציה המותקנת, ולכן כדאי להוסיף אותם רק אחרי ההתקנה. בדפדפן, אייפון עלול למחוק נתונים של אתר שלא נפתח שבוע.</p>')
    : mob ? li(['פותחים את הדף הזה ב-Chrome.', 'לוחצים על שלוש הנקודות למעלה.', 'בוחרים "הוספה למסך הבית", ואז "התקנה".']) + '<p class="note">אם יש אפשרות גם ל"קיצור דרך", חשוב לבחור "התקנה". קיצור דרך נפתח כמו דף רגיל בדפדפן.</p>'
      : li(['פותחים את הדף הזה ב-Chrome או ב-Edge.', 'לוחצים על סמל ההתקנה בקצה שורת הכתובת.', 'מאשרים "התקנה".']) + '<p class="note">הספרים נשמרים בכל מכשיר בנפרד. גיבוי לענן ושחזור עם הקוד מעבירים אותם מהטלפון למחשב.</p>');
}

const welcomeActions = {
  wel: () => wlTopics(), wlwall: () => wlWall(), wlsave: wlSave, wltab: d => { WL.tab = d.v; WL.q = ''; $('#wlq').value = ''; $$('[data-act=wltab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); wlFill(); },
  wlseed: async d => { await rcSeedSet(d.v); const s = S.set.rcSeed || []; $$('[data-act=wlseed]').forEach(b => b.setAttribute('aria-pressed', s.includes(b.dataset.v))); $('.wlf .btn').textContent = s.length ? 'המשך' : 'המשך בלי לבחור'; },
  wlpick: (d, el) => { const v = ((WL.pick.get(d.v) || 0) + 1) % 3, c = rcReg.get(d.v); if (v) WL.pick.set(d.v, v); else WL.pick.delete(d.v); el.className = 'wlc' + (v ? ' v' + v : ''); el.setAttribute('aria-pressed', !!v); el.setAttribute('aria-label', wlSay(c, v)); $('i', el).textContent = v > 1 ? '♥' : '✓'; $('#wlb').textContent = wlGo(); dirty = WL.pick.size > 0; buzz(v ? 8 : 4); },
  wlfind: () => { dirty = false; addSheet(WL.q, 'done'); }, install: async () => { if (installEv) { const e = installEv; installEv = null; e.prompt(); await e.userChoice.catch(() => {}); return render(); } installSheet(); }
};
