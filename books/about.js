/* על הספר: תקציר ודירוג קוראים בדף הספר, מנוע הז'אנרים, וחיפוש בקטלוג הספרייה הלאומית. הכול בקוד, בלי AI.
   התקציר והנושאים נשמרים במכשיר (AB, ב-topics.js), והדירוג מ-Open Library (W, ב-insights.js) */
'use strict';

/* ---------- מנוע הז'אנרים ----------
   כל מקור מוסיף נקודות: נושאי הקטלוג של הספרייה הלאומית, הקטגוריה בחנות, וספרים קודמים של אותו סופר.
   [ביטוי, מספר הז'אנר ב-GENRES, משקל]. קודם מחליטים אם זו סיפורת, כדי שרומן על מלחמה לא יהפוך לספר היסטוריה */
const GFIC = /\bfiction\b|\bnovels?\b|short stories|סיפורת|פרוזה|רומן|רומנים|מתח|בלש|פנטזי|מדע בדיוני|ספרות מקור|ספרות מתורגמת/i, GNON = /non-?fiction|history and criticism|תולדות וביקורת|עיון/i;
const GFI = [[/science fiction|fantasy|dystopia|מדע בדיוני|פנטזי|דיסטופי/i, 4, 5], [/detective|mystery|suspense|thriller|crime|murder|מתח|בלש/i, 3, 4.5], [/juvenile|children|young adult|ילדים|נוער/i, 6, 5], [/historical fiction|(?:רומן|סיפורת|פרוזה) היסטורי/i, 18, 4.5], [/history -- .*fiction|-- history -- \d.*fiction/i, 18, 3], [/holocaust|שואה/i, 8, 3.5], [/espionage|\bsp(?:y|ies)\b|intelligence (?:service|officers)|ריגול/i, 22, 4], [/short stories|novellas?|סיפורים קצרים|נובל(?:ה|ות)/i, 20, 3.5], [/humou?r|satir|הומור|סאטיר/i, 19, 3], [/classic|קלאסי/i, 2, 3.5],
  [/hebrew fiction|israeli fiction|פרוזה מקור|(?:ספרות|סיפורת) (?:מקור|ישראלית|עברית)|סיפורת עברית/i, 0, 2.6], [/translations into hebrew|(?:american|english|french|german|russian|italian|spanish|japanese|chinese|swedish|norwegian|polish|hungarian|turkish|korean|portuguese|irish|australian|canadian) fiction|(?:פרוזה|ספרות|סיפורת) (?:תרגום|מתורגמת)|תרגום/i, 1, 2.6]];
const GNF = [[/holocaust|concentration camps?|nazi|national socialis|jews -- persecutions|שואה|נאצי|גטו/i, 8, 7], [/juvenile|children's|ילדים|נוער/i, 6, 4], [/poetry|drama\b|poems|שירה|מחזות/i, 5, 4.5], [/biograph|memoir|diar(?:y|ies)|personal narratives|correspondence|ביוגרפי|זי?כרונות|יומנים/i, 9, 4], [/intelligence service|espionage|\bsp(?:y|ies)\b|secret service|mossad|ריגול|מודיעין|מוסד \(ישראל/i, 22, 4.5], [/\bwars?\b|armed forces|military|battle|campaigns|soldiers|terroris|מלחמ|צבא|קרבות|ביטחון|טרור/i, 10, 3.9], [/zionis|arab-israeli|israel -- (?:history|politics)|palestin|ציונ|מדינת ישראל|ארץ ישראל/i, 21, 3], [/-- history\b|^history\b|civilization|היסטורי|תולדות/i, 7, 3], [/politics|political|foreign relations|government|sociolog|social (?:conditions|life|problems)|democracy|communis|פוליטי|חברה|ממשל|יחסי חוץ/i, 11, 2.6],
  [/econom|business|finance|management|money|invest|capitalism|entrepreneur|כלכל|עסקים|ניהול|השקעות/i, 12, 3], [/psycholog|self-help|happiness|emotions|psychoanaly|behavior|פסיכולוג|עזרה עצמית/i, 14, 3.4], [/philosoph|ethics|stoic|פילוסופ|אתיקה/i, 15, 3.4], [/judaism|jewish (?:law|ethics|philosophy|theology)|talmud|bible|habad|hasidi|rabbis|kabbal|religio|buddhis|islam|christian|taois|god\b|יהדות|חסידות|תנ״?ך|תלמוד|דתות|אמונה/i, 16, 3.4], [/\bart\b|artists|painting|music|motion pictures|theater|architecture|photograph|אמנות|קולנוע|מוזיקה|מוסיקה|תיאטרון/i, 17, 3.4], [/\bscience\b|physic|biolog|evolution|genetic|astronom|universe|technolog|computer|artificial intelligence|medicine|mathemat|brain|neuro|disease|מדע(?! המדינה)|טכנולוג|רפוא|פיזיקה|אבולוציה/i, 13, 3.2], [/humou?r|satir|הומור|סאטיר/i, 19, 3]];
function genreScore(o, heads = [], text = '') {
  const cats = [...heads, ...String(o.category || '').split(',')].map(t => String(t).trim()).filter(Boolean), sc = {}, add = (g, n) => { if (g) sc[g] = (sc[g] || 0) + n; };
  const fic = cats.filter(t => GFIC.test(t.replace(GNON, ''))).length, non = cats.filter(t => GNON.test(t) || /-- (?:history|biography|politics|foreign relations)\b(?!.*fiction)/i.test(t) || /ביוגרפי|זי?כרונות/.test(t)).length, isF = fic > 0 && fic >= non;
  for (const [re, i, w] of isF ? GFI : GNF) { const n = cats.filter(t => re.test(isF ? t : t.replace(/science fiction/ig, ''))).length; if (n) add(GENRES[i], w * (1 + Math.min(3, n - 1) * .35)); }
  // מילים בתקציר רק מחזקות, כי הן פחות אמינות מהקטלוג
  if (text) for (const [re, i, w] of isF ? GFI : GNF) if (sc[GENRES[i]] && re.test(text)) add(GENRES[i], w * .2);
  if (norm(o.author)) { const au = S.books.filter(b => b.id !== o.id && b.genre && norm(b.author) === norm(o.author)); if (au.length) { const n = {}; au.forEach(b => { n[b.genre] = (n[b.genre] || 0) + 1; }); for (const [g, c] of Object.entries(n)) add(g, (au.length > 1 ? 4 : 2.6) * c / au.length); au.flatMap(b => b.genres || []).forEach(g => add(g, 1 / au.length)); } }
  // ספר הוא או ישראלי או מתורגם, וז'אנר מדויק קודם ל"ספרות"
  const a = GENRES[0], t = GENRES[1]; if (sc[a] && sc[t]) delete sc[sc[a] >= sc[t] ? t : a];
  return { isF, l: Object.entries(sc).sort((p, q) => q[1] - p[1]) };
}
function genresFrom(o, heads, text) { const { l } = genreScore(o, heads, text), top = l[0]?.[1] || 0, out = l.filter(([, n]) => n >= Math.max(2, top * .38)).map(([g]) => g).slice(0, 4); return { genre: out[0] || '', genres: out.slice(1), sure: top >= 3 }; }
const abOf = b => { const a = AB[b.id]; return a && a.k === abKey(b) ? a : null; };
const bookGenres = b => { const a = abOf(b); return a && a.s.length ? genresFrom({ ...b, category: '' }, a.s, a.n) : null; };
// אחרי שספר נוסף: שואלים את הקטלוג, ואם המשתמש עוד לא נגע בטופס מעדכנים את ההצעה
async function genreAsk(id) {
  const say = t => { const e = $('#gsay'); if (e) e.textContent = t; }; if (DEMO || !navigator.onLine) return; const b0 = book(id); if (!b0) return; if (!abOf(b0)) { say("בודק בקטלוג של הספרייה הלאומית…"); await aboutFetch([b0]).catch(() => {}); }
  const b = book(id), g = b && bookGenres(b), f = $('#sheet form[data-f="genre"]'), live = f && f.dataset.id === id && !f.dataset.t; if (!b) return;
  if (!g?.genre) return say(b.genre ? "אלה הז'אנרים שמצאתי. אפשר לאשר או לשנות." : "לא זיהיתי ז'אנר. אפשר לבחור, או לאשר בלי.");
  if (!live) { if (!b.genre && !f) await put('books', { ...b, genre: g.genre, genres: g.genres }); return say(''); }
  const n = { ...b, genre: g.genre, genres: g.genres }; await put('books', n); if (!f.isConnected || f.dataset.t) return; f.querySelector('.gfm').innerHTML = genreForm(n); say("לפי הקטלוג של הספרייה הלאומית. אפשר לאשר או לשנות.");
}

/* ---------- בדיקת הז'אנרים של כל המדף ---------- */
let gRun = null;
const genreNeed = () => S.books.filter(b => b.title && !abOf(b));
async function genresCheck() {
  const n = genreNeed(); if (n.length && !DEMO) { await startJob('genres', n.map(b => b.id)); return jobSheet(); } genresReview();
}
function genresReview() {
  const same = (a, b) => a === b; gRun = S.books.flatMap(b => { const g = bookGenres(b); if (!g?.genre || !g.sure && b.genre || same(g.genre, b.genre) || (b.genres || []).includes(g.genre) && b.genre) return []; return [{ id: b.id, was: b.genre, now: g.genre, more: g.genres, on: !b.genre || b.genre === 'אחר' }]; }).sort((a, b) => b.on - a.on);
  const none = S.books.filter(b => !b.genre && !gRun.some(x => x.id === b.id)).length;
  sheet("בדיקת ז'אנרים", gRun.length ? `<p class="note">לספרים בלי ז'אנר כבר סימנתי את ההצעה. ספרים שהקטלוג חושב עליהם אחרת ממך מופיעים בלי סימון, וישתנו רק אם תסמן.${none ? ` ל-${count(none, 'ספר אחד', 'ספרים')} לא נמצאה הצעה.` : ''}</p><button class="btn p" style="width:100%" data-act="genresgo">עדכון <span id="gn">${gRun.filter(x => x.on).length}</span> ספרים</button><div class="list" style="margin-top:14px">${gRun.map((x, i) => `<label class="li"><input type="checkbox" data-gn="${i}" ${x.on ? 'checked' : ''} style="width:24px;height:24px;flex:none;accent-color:var(--v2)"><span style="flex:1;min-width:0"><b>${esc(book(x.id).title)}</b><br><span class="sub">${esc(x.was || "בלי ז'אנר")} ← <b>${esc(x.now)}</b>${x.more.length ? ' · ' + x.more.map(esc).join(' · ') : ''}</span></span></label>`).join('')}</div>` : `<p class="note">כל הז'אנרים מתאימים לקטלוג.${none ? ` ל-${count(none, 'ספר אחד', 'ספרים')} בלי ז'אנר לא נמצאה הצעה.` : ''}</p><button class="btn p" style="width:100%" data-act="genresgo">סיום</button>`, { full: true });
}
async function genresSave() {
  const ch = (gRun || []).filter(x => x.on).flatMap(x => { const b = book(x.id); return b ? [{ ...b, genre: x.now, genres: [...new Set([...(b.genre && b.genre !== 'אחר' ? [b.genre] : []), ...x.more, ...(b.genres || [])])].filter(g => g !== x.now).slice(0, 4) }] : []; });
  if (ch.length) { await tx('books', 'readwrite', t => { ch.forEach(b => t.objectStore('books').put(b)); }); await load(); } gRun = null; if (J?.type === 'genres') await clearJob(); closeSheet(); render(); toast(ch.length ? `עודכנו ${count(ch.length, 'ספר אחד', 'ספרים')}` : 'נשמר');
}
document.addEventListener('change', e => { const i = e.target?.dataset?.gn; if (i != null && gRun?.[i]) { gRun[i].on = e.target.checked; const n = $('#gn'); if (n) n.textContent = gRun.filter(x => x.on).length; } const f = e.target?.closest?.('form[data-f="genre"]'); if (f) f.dataset.t = 1; });

/* ---------- תקציר ודירוג בדף הספר ---------- */
// הטקסט של גב הספר מהספרייה הלאומית, ואם אין, הפתיחה של הערך בוויקיפדיה. טקסט שנקטע באמצע נגמר בשלוש נקודות
const blurbTidy = t => { t = String(t || '').replace(/\s*-{1,2}\s*(?:מ?(?:ה)?מעטפת|מ?עטיפת|גב) ?(?:ה)?(?:אחורית|ספר|כריכה)?[^.]{0,30}\.?\s*$/, '').replace(/^["״“”'\s]+/, '').replace(/["״“”]+\s*\.?\s*$/, '').replace(/\s+/g, ' ').trim(); return t && !/[.!?…]["״”)]?$/.test(t) ? (t.length > 700 ? t.replace(/[\s,;:–-]+\S*$/, '') + '…' : t + '.') : t; };
const blurbOf = b => { const a = blurbTidy(abOf(b)?.n), w = blurbTidy(W?.books[b.id]?.w); return a.length >= 60 ? [a, 'מהקטלוג של הספרייה הלאומית'] : w.length >= 60 ? [w, 'מוויקיפדיה'] : ['', '']; };
const siteLinks = b => { const t = mainTitle(b.title), en = W?.books[b.id]?.en || '', a = (n, u) => `<a class="btn s" target="_blank" rel="noopener" href="${esc(u)}">${n}</a>`; return a('סימניה', 'https://simania.co.il/searchBooks.php?query=' + encodeURIComponent(t)) + a('Goodreads', 'https://www.goodreads.com/search?q=' + encodeURIComponent(en || t)); };
function aboutIn(b, wait) {
  const [t, src] = blurbOf(b), w = W?.books[b.id], rate = w && w.rc >= 3 ? `<p class="abr"><b class="num">★ ${w.r.toFixed(1)}</b><span>${nf(w.rc)} דירוגים ב-Open Library${b.rating ? ` · שלך ${b.rating}` : ''}</span></p>` : '';
  return `<h2>על הספר</h2>${rate}${t ? `<div class="abt${t.length > 260 ? ' cl' : ''}"><p>${esc(t)}</p></div>${t.length > 260 ? '<button class="btn s abm" data-act="abmore">להמשך התקציר</button>' : ''}<p class="sub abs">${src}</p>` : wait ? '<p class="sub">מחפש תקציר ודירוג…</p>' : `<p class="sub">לא נמצא תקציר במקורות הפתוחים.${rate ? '' : ' אפשר לבדוק באתרים:'}</p>`}<div class="row abl"><span class="sub">${rate || t ? 'מה אומרים קוראים' : ''}</span>${siteLinks(b)}</div>`;
}
const aboutBox = b => `<section class="abx" id="abx" data-id="${b.id}">${aboutIn(b, true)}</section>`;
async function aboutLoad(id) {
  const b = book(id), draw = wait => { const e = $('#abx'), x = book(id); if (e && x && e.dataset.id === id) { const open = e.querySelector('.abt.op'); e.innerHTML = aboutIn(x, wait); if (open) e.querySelector('.abt')?.classList.add('op'); } }; if (!b) return;
  if (!W) await loadW().catch(() => { W = { books: {}, authors: {} }; }); if (DEMO || !navigator.onLine) return draw(false); const w = W.books[id], needW = !w || (w.v || 0) < 3 || stale(w), needA = !abOf(b) && abNeed([b]).length; draw(needA || needW);
  await Promise.allSettled([needA ? aboutFetch([b]).then(() => draw(needW && !W.books[id]?.v)) : 0, needW ? worldBook(b).then(async x => { W.books[id] = x; await saveW(); }) : 0]); draw(false);
}

/* ---------- הקטלוג של הספרייה הלאומית בחיפוש ----------
   השרת החדש מחפש חופשי (?lib=). כל עוד הוא לא עלה, משתמשים בבדיקת המהדורות: שם מדויק, או שם ואחריו שם הסופר */
let libOld = false;
async function srcLib(q) {
  if (!LOOK() || isbnOf(q) || q.length < 3) return []; const pack = l => l.filter(b => b.title).map(b => ({ title: b.title, author: b.author || '', pages: b.pages || 0, year: b.year || 0, publisher: b.publisher || '', isbn: b.isbn || '', category: b.category || '', cover: '', source: 'הספרייה הלאומית' }));
  if (!libOld) try { return pack((await getJSON(LOOK() + '?lib=' + encodeURIComponent(q), 25000)).books || []); } catch (e) { if (e.message !== '400') throw e; libOld = true; }
  const w = q.replace(/[|\n]/g, ' ').split(/\s+/), rows = [[q, '']]; if (w.length > 2) rows.push([w.slice(0, -1).join(' '), w.at(-1)], [w.slice(0, -2).join(' '), w.slice(-2).join(' ')]); else if (w.length === 2) rows.push([w[0], w[1]]);
  const d = await getJSON(LOOK() + '?pages=' + encodeURIComponent(rows.map(r => r.join('|') + '|0').join('\n')), 30000); return pack(d.results || []).filter((b, i, a) => a.findIndex(x => norm(x.title) === norm(b.title) && norm(x.author) === norm(b.author)) === i);
}
const aboutActions = { genrescheck: genresCheck, genresgo: genresSave, abmore: () => { const e = $('.abt'); e?.classList.toggle('op'); const m = $('.abm'); if (m) m.textContent = e.classList.contains('op') ? 'לסגור' : 'להמשך התקציר'; } };
