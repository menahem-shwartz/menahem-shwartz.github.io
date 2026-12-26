/* המדף שלי: יומן קריאה אישי. כל הנתונים נשמרים במכשיר (IndexedDB). */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => iso(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
const fmt = s => s ? s.split('-').reverse().map(Number).join('.') : '';
const nf = n => Number(n || 0).toLocaleString('he-IL');
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0591-\u05C7]/g, '').toLowerCase().replace(/["'`׳״’‘”“]/g, '').replace(/[^0-9a-z\u05D0-\u05EA]+/g, ' ').trim();
const int = v => Math.max(0, Math.round(Number(v) || 0));
const half = v => Math.min(5, Math.max(0, Math.round((Number(v) || 0) * 2) / 2));
const safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
// בדיקת תאריכים לפני שמירה. מחזיר הודעה, או מחרוזת ריקה כשהכול תקין
const dateErr = (a, b) => (a && a > today()) || (b && b > today()) ? 'אי אפשר לבחור תאריך שעוד לא הגיע' : a && b && a > b ? 'תאריך ההתחלה מאוחר מתאריך הסיום' : '';
const count = (n, one, many) => n === 1 ? one : nf(n) + ' ' + many;

/* ---------- אחסון ---------- */
// מצב דוגמה (?demo=1): מסד נתונים נפרד, בלי גיבוי לענן, כך שהספרים האמיתיים לא נוגעים בו
const DEMO = /[?&]demo\b/.test(location.search), DB = DEMO ? 'my-shelf-demo' : 'my-shelf';
let db;
const openDB = () => new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { for (const s of ['books', 'sessions', 'quotes']) r.result.createObjectStore(s, { keyPath: 'id' }); r.result.createObjectStore('kv'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = (stores, mode, fn) => new Promise((ok, no) => { const t = db.transaction(stores, mode); if (mode === 'readwrite') t.addEventListener('complete', () => { if (stores !== 'kv') touchCloud(); nativeTouch(); }); const out = fn(t); t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined); t.onerror = t.onabort = () => no(t.error); });
const all = s => tx(s, 'readonly', t => t.objectStore(s).getAll());
const S = { books: [], sessions: [], quotes: [], set: { goalType: 'pages', goalDay: 20, goalYear: 12, theme: 'auto', gkey: '', lastBackup: '', timer: null } };
const put = async (store, o) => { const a = S[store], i = a.findIndex(x => x.id === o.id); await tx(store, 'readwrite', t => { t.objectStore(store).put(o); }); if (i < 0) a.push(o); else a[i] = o; };
const del = async (store, id) => { await tx(store, 'readwrite', t => { t.objectStore(store).delete(id); }); S[store] = S[store].filter(x => x.id !== id); };
const saveSet = p => { Object.assign(S.set, p); if ('goalYear' in p) touchCloud(); return tx('kv', 'readwrite', t => { t.objectStore('kv').put(S.set, 'settings'); }); };
const book = id => S.books.find(b => b.id === id);
const newBook = o => ({ id: uid(), title: '', author: '', pages: 0, page: 0, isbn: '', publisher: '', year: 0, status: 'later', start: '', finish: '', rating: 0, review: '', tags: '', genre: '', genres: [], coverUrl: '', cover: null, added: today(), reads: [], ...o });
const dup = o => S.books.find(b => norm(b.title) === norm(o.title) && (!norm(b.author) || !norm(o.author) || sameAuthor(b.author, o.author)));
const sameAuthor = (a, b) => { const x = norm(a).split(' '), y = norm(b).split(' '); return x.some(w => w.length > 2 && y.includes(w)); };

/* ---------- ז'אנרים ---------- */
const GENRES = ['ספרות ישראלית', 'ספרות מתורגמת', 'קלאסיקה', 'מתח ובלש', 'מדע בדיוני ופנטזיה', 'שירה ומחזות', 'ילדים ונוער', 'היסטוריה', 'שואה ונאציזם', 'ביוגרפיה וזיכרונות', 'מלחמה וביטחון', 'פוליטיקה וחברה', 'כלכלה ועסקים', 'מדע וטכנולוגיה', 'פסיכולוגיה', 'פילוסופיה', 'יהדות ודתות', 'אמנות, קולנוע ומוזיקה', 'רומן היסטורי', 'הומור וסאטירה', 'סיפורים קצרים ונובלות', 'ישראל וציונות', 'מודיעין וריגול', 'אחר'];
const GRULES = [[/ילדים|נוער|juvenile|children|young adult/i, 6], [/שואה|נאצי|holocaust/i, 8], [/מדע בדיוני|פנטזי|science fiction|fantasy/i, 4], [/מתח|ריגול|בלש|thriller|mystery|detective|crime/i, 3], [/שירה|מחזות|poetry|drama/i, 5], [/קלאסי|classic/i, 2], [/ביוגרפ|זי?כרונות|biograph|memoir/i, 9], [/מקור|ישראלית|hebrew fiction/i, 0], [/תרגום|מתורגמת|רומן|רומנטי|fiction|novel/i, 1], [/צבא|מלחמ|ביטחון|military|\bwars?\b/i, 10], [/היסטורי|history/i, 7], [/כלכל|עסקים|ניהול|business|econom/i, 12], [/פסיכולוג|עזרה עצמית|psycholog|self-help/i, 14], [/פילוסופ|philosoph/i, 15], [/יהדות|דתות|אמונה|religio|juda|bible/i, 16], [/אמנות|קולנוע|מוזיקה|מוסיקה|music|film|performing|\bart\b/i, 17], [/פוליטי|חברה|politic|social/i, 11], [/מדע|טכנולוג|רפואה|science|technolog|computers|medical/i, 13],
  [/הומור|סאטיר|humou?r|satir/i, 19], [/סיפורים קצרים|נובל(?:ה|ות)|short stories|novella/i, 20], [/ציונ|מדינת ישראל|תולדות ישראל|zionis|\bisrael\b/i, 21], [/ריגול|מודיעין|espionage|\bsp(?:y|ies)\b/i, 22]];
// הצעה לז'אנר: קודם לפי ספרים קודמים של אותו סופר, ואחר כך לפי הקטגוריה מהאינטרנט
function guessGenre(o) {
  const n = {}; if (norm(o.author)) for (const b of S.books) if (b.genre && norm(b.author) === norm(o.author)) n[b.genre] = (n[b.genre] || 0) + 1;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (best) return best[0];
  const c = o.source === 'צומת ספרים' ? (o.category || '').split(',')[0] : o.category || '', hit = c && GRULES.find(([re]) => re.test(c)); return hit ? GENRES[hit[1]] : '';
}
// לכל ספר ז'אנר ראשי אחד (genre), שלפיו הנתונים מסתכמים בלי כפילות, ועוד ז'אנרים נוספים לסינון ולחיפוש (genres)
const genresOf = b => [...new Set([b.genre, ...(b.genres || [])].filter(Boolean))];
// הצעה לכל הז'אנרים של ספר חדש: הראשי, ואחריו עד שלושה נוספים לפי ספרים של אותו סופר ולפי כל הקטגוריות מהאינטרנט
function guessGenres(o) {
  const main = guessGenre(o), au = norm(o.author) ? S.books.filter(b => b.genre && norm(b.author) === norm(o.author)) : [], n = {}, sf = /מדע בדיוני|science fiction/i, hf = /(?:רומן|רומנים|פרוזה|סיפורת) היסטורי(?:ת|ים)?|historical fiction/i;
  au.flatMap(genresOf).forEach(g => { n[g] = (n[g] || 0) + 1; });
  const out = [main, ...Object.keys(n).filter(g => n[g] >= au.length / 2).sort((a, b) => n[b] - n[a])];
  for (const c of String(o.category || '').split(',')) { const t = c.replace(/non-?fiction/gi, ' '); if (sf.test(t)) out.push(GENRES[4]); if (hf.test(t)) out.push(GENRES[18]); for (const [re, i] of GRULES) if (re.test(t.replace(sf, ' ').replace(hf, ' '))) out.push(GENRES[i]); }
  let l = [...new Set(out.filter(Boolean))]; const lit = l.find(g => g === GENRES[0] || g === GENRES[1]); // ספר הוא או ישראלי או מתורגם
  l = l.filter(g => g === lit || g !== GENRES[0] && g !== GENRES[1]);
  return { genre: l[0] || '', genres: l.slice(1, 4) };
}
const allGenres = () => [...new Set([...GENRES, ...S.books.flatMap(genresOf)])];
// מוצגים רק הז'אנרים שהוצעו או נבחרו. כל השאר מקופלים
function genreForm(b) {
  const more = genresOf(b).filter(g => g !== b.genre), chip = g => `<label><input type="checkbox" name="genres" value="${esc(g)}" ${more.includes(g) ? 'checked' : ''}><span>${esc(g)}</span></label>`, set = (t, l) => `<fieldset class="gx"><legend>${t}</legend>${l.map(chip).join('')}</fieldset>`;
  return `<label class="l">ז'אנר ראשי<select class="f" name="genre">${genreOpts(b.genre, 'לא נבחר')}</select></label><input type="hidden" name="gx" value="1">${more.length ? set("ז'אנרים נוספים", more) : ''}<details class="gd"><summary>${more.length ? "עוד ז'אנרים" : "הוספת ז'אנרים נוספים"}</summary>${set("עוד ז'אנרים", allGenres().filter(g => !more.includes(g)))}</details>`;
}
const genreOpts = (v, none) => `<option value="">${none}</option>` + allGenres().map(g => `<option ${g === v ? 'selected' : ''}>${esc(g)}</option>`).join('');

/* ---------- תצוגה: עזרים ---------- */
const I = {
  home: '<path d="M4 5.5A2.5 2.5 0 0 1 6.500 3H11v17H6.500A2.500 2.500 0 0 0 4 21zM20 5.500A2.500 2.500 0 0 0 17.500 3H13v17h4.500A2.500 2.500 0 0 1 20 21z"/>',
  shelf: '<path d="M4 4h4v14H4zM10 7h4v11h-4zM16.500 5.500l3.500 1-3 12-3-.8M3 21h18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  stats: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>', quote: '<path d="M10 7H5v6h5zm0 6c0 2.500-1.500 4-4 4M19 7h-5v6h5zm0 6c0 2.500-1.500 4-4 4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.650 1.650 0 0 0 .330 1.820l.060.060a2 2 0 1 1-2.830 2.830l-.060-.060a1.650 1.650 0 0 0-2.800 1.170V21a2 2 0 0 1-4 0v-.090a1.650 1.650 0 0 0-2.900-1.090l-.060.060a2 2 0 1 1-2.830-2.830l.060-.060a1.650 1.650 0 0 0-1.170-2.800H3a2 2 0 0 1 0-4h.090a1.650 1.650 0 0 0 1.090-2.900l-.060-.060a2 2 0 1 1 2.830-2.830l.060.060a1.650 1.650 0 0 0 2.800-1.170V3a2 2 0 0 1 4 0v.090a1.650 1.650 0 0 0 2.800 1.170l.060-.060a2 2 0 1 1 2.830 2.830l-.060.060a1.650 1.650 0 0 0 1.170 2.800H21a2 2 0 0 1 0 4h-.090a1.650 1.650 0 0 0-1.510 1z"/>',
  back: '<path d="M5 12h14M13 6l6 6-6 6"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', tune: '<path d="M4 7h16M7 12h10M10 17h4"/>', phone: '<path d="M7 3h10v18H7zM11 18h2"/>',
  cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.500-8.970 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', scan: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M12 8v8M16 8v8"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>', img: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5"/><circle cx="15.500" cy="9" r="1.200"/>',
  down: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>', up: '<path d="M12 16V5M7 9l5-5 5 5M4 20h16"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const urls = new Map();
function coverSrc(b) {
  if (b.cover) { const h = urls.get(b.id); if (h && h.blob === b.cover) return h.url; if (h) URL.revokeObjectURL(h.url); const url = URL.createObjectURL(b.cover); urls.set(b.id, { blob: b.cover, url }); return url; }
  return safeUrl(b.coverUrl);
}
const HUES = ['#4A12D6', '#8A1F6A', '#1F5C8A', '#1D6B4F', '#8A4A12', '#A3263D', '#3A3F8F'];
function cover(b, src = coverSrc(b)) {
  const c = HUES[[...(b.title || '?')].reduce((a, x) => a + x.codePointAt(0), 0) % HUES.length];
  return `<span class="cover"><span class="ph" style="background:${c}"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></span>${src ? `<img src="${esc(src)}" alt="" loading="lazy" style="position:relative" onerror="this.remove()">` : ''}</span>`;
}
let toastT;
const toast = m => { if (/^(נשמר|נוסף|עודכנו|קריאה מהנה)/.test(m)) buzz(12); const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); };

/* גיליון תחתון אחד. כפתור "חזרה" של אנדרואיד סוגר אותו */
let onClose = null, lastFocus = null;
// מסלול: גיליון עם key ו-again (דף ספר, הגדרות, חיפוש) נשמר כשפותחים מעליו גיליון אחר, ו"חזרה" מציירת אותו שוב.
// כל רמה היא רשומה אחת בהיסטוריה של הדפדפן, כך שתמיד יש trail.length + 1 רשומות של גיליונות
let trail = [], here = null;
function sheet(title, html, { full = false, close = null, key = '', again = null } = {}) {
  const el = $('#sheet'), was = !el.hidden, y = el.firstChild?.scrollTop || 0; let top = 0;
  if (was && onClose) onClose();
  if (was) {
    const at = again ? trail.findIndex(t => t.key === key) : -1;
    if (at >= 0) { top = trail[at].top; skipPop++; history.go(at - trail.length); trail.length = at; }
    else if (again && here?.key === key) top = y;
    else if (here) { trail.push({ ...here, top: y }); history.pushState({ sheet: 1 }, ''); }
  }
  here = again && { key, again };
  dirty = false;
  onClose = close;
  el.innerHTML = `<div class="sh${full ? ' full' : ''}" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title)}">${full ? `<header><button class="icon" data-act="close" aria-label="חזרה">${ic('back')}</button><h2>${esc(title)}</h2></header>` : `<header><i class="grab"></i><h2>${esc(title)}</h2><button class="icon" data-act="close" aria-label="סגירה">${ic('x')}</button></header>`}${html}</div>`;
  if (!was) { lastFocus = document.activeElement; el.hidden = false; document.body.style.overflow = 'hidden'; history.pushState({ sheet: 1 }, ''); el.firstChild.classList.add('in'); }
  el.firstChild.focus({ preventScroll: true }); el.firstChild.scrollTop = top;
  statusBar();
  return el.firstChild;
}
function hideSheet() { const el = $('#sheet'); if (el.hidden) return; dirty = false; trail = []; here = null; if (onClose) onClose(); onClose = null; leaveAnim(el); el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; render(); statusBar(); lastFocus?.isConnected && lastFocus.focus(); }
// הגיליון ממשיך לגלוש החוצה אחרי שהמסך כבר חזר לפעולה
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function leaveAnim(el) {
  const n = el.firstChild; if (!n || calm()) return; const y = n.scrollTop, g = document.createElement('div');
  g.className = 'ghost'; g.setAttribute('aria-hidden', 'true'); g.inert = true; g.append(n); $$('[id]', n).forEach(x => x.removeAttribute('id')); document.body.append(g); n.scrollTop = y; n.classList.remove('in'); n.classList.add('out'); setTimeout(() => g.remove(), 220);
}
// צבע שורת המצב של הטלפון ממשיך את מה שמתחתיה
const mix = (h, k) => '#' + [1, 3, 5].map((i, j) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + [18, 8, 48][j] * k).toString(16).padStart(2, '0')).join('');
function statusBar() {
  const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), sh = $('#sheet').firstChild, open = !$('#sheet').hidden, base = tab === 'home' ? v('--brand') : v('--bg');
  $('meta[name=theme-color]').content = open ? sh?.classList.contains('full') ? v('--bg') : mix(base, .55) : base;
  const c6 = c => c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; NA?.bars(c6($('meta[name=theme-color]').content), c6(open ? v('--bg') : v('--card')));
}
// כפתור "חזרה": סוגר גיליון, אחר כך חוזר למסך הבית, ורק משם יוצא
let skipPop = 0;
// עומק בהיסטוריה: 0 בית, 1 לשונית, 2 מדף שנפתח מהנתונים
const syncTab = () => { const want = tab === 'home' ? 0 : drill?.back ? 2 : 1; let at = history.state?.tab || 0; if (at > want) { skipPop++; history.go(want - at); } else while (at < want) history.pushState({ tab: ++at }, ''); };
const closeSheet = () => { if (!$('#sheet').hidden) { const n = trail.length + 1; hideSheet(); skipPop++; history.go(-n); } };
const reopen = () => { const t = trail.pop(); here = null; dirty = false; t.again(); $('#sheet').firstChild.scrollTop = t.top; };
const up = () => { if (!trail.length) return closeSheet(); skipPop++; history.back(); reopen(); };
// אחרי שמירה: חוזרים לדף הספר אם באנו ממנו, אחרת סוגרים הכול
const settle = () => trail.at(-1)?.key.startsWith('book:') ? up() : closeSheet();
const scrolls = {}; history.scrollRestoration = 'manual'; // המיקום בכל לשונית נשמר כאן, ולא על ידי הדפדפן
function go(t) { const out = t === 'lib' && tab === 'lib' && drill; if (t === tab && !out) return scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); if (out) endDrill(); else scrolls[tab] = scrollY; tab = t; render(); statusBar(); $('#view').className = ''; void $('#view').offsetWidth; $('#view').className = 'swap'; scrollTo(0, scrolls[t] || 0); syncTab(); }
const buzz = n => { try { navigator.vibrate?.(n); } catch { /* אין רטט */ } };
addEventListener('popstate', () => {
  if (skipPop) { skipPop--; if ($('#sheet').hidden) syncTab(); return; }
  if (!$('#sheet').hidden) { if (dirty) { history.pushState({ sheet: 1 }, ''); leave(); } else if (trail.length) reopen(); else hideSheet(); }
  else { const at = history.state?.tab || 0; if (tab !== 'home' && !at) go('home'); else if (drill?.back && at < 2) go('stats'); }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]')) leave(); });
// חלון אישור. מחזיר false בביטול, 'ok' באישור ו-'alt' בבחירה השנייה
const ask = (m, { title = 'רגע לפני', ok = 'אישור', alt = '', no = 'ביטול', bad = false } = {}) => new Promise(res => {
  const d = document.createElement('dialog'); d.setAttribute('aria-label', title);
  d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(m)}</p><button class="btn ${bad ? 'del' : 'p'}" data-r="ok">${esc(ok)}</button>${alt ? `<button class="btn" data-r="alt">${esc(alt)}</button>` : ''}<button class="btn" data-r="" autofocus>${esc(no)}</button>`;
  d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === d) d.close(b ? b.dataset.r : ''); });
  d.addEventListener('close', () => { d.remove(); res(d.returnValue || false); });
  document.body.append(d); d.showModal();
});
// שינויים שלא נשמרו בטופס פתוח: שואלים לפני סגירה
let dirty = false;
const leave = async () => { if (dirty && !await ask('השינויים שהקלדת לא נשמרו.', { title: 'לצאת בלי לשמור?', ok: 'יציאה בלי לשמור', bad: true })) return; up(); };

// משיכת גיליון כלפי מטה סוגרת אותו
let drag = null;
document.addEventListener('touchstart', e => { const h = e.target.closest('.sh:not(.full) header'); drag = h && !e.target.closest('button') ? { el: h.parentNode, y: e.touches[0].clientY, d: 0 } : null; }, { passive: true });
document.addEventListener('touchmove', e => { if (!drag) return; drag.d = Math.max(0, e.touches[0].clientY - drag.y); drag.el.style.transition = 'none'; drag.el.style.transform = `translateY(${drag.d}px)`; }, { passive: true });
for (const ev of ['touchend', 'touchcancel']) document.addEventListener(ev, () => { if (!drag) return; const { el, d } = drag; drag = null; el.style.transition = ''; if (d > 90) leave().then(() => { if (el.isConnected && !$('#sheet').hidden) el.style.transform = ''; }); else el.style.transform = ''; });

/* ---------- חישובים ---------- */
const metric = s => S.set.goalType === 'pages' ? s.pages : s.minutes;
const unit = () => S.set.goalType === 'pages' ? 'עמודים' : 'דקות';
const daySum = d => S.sessions.reduce((a, s) => a + (s.date === d ? metric(s) : 0), 0);
function streak() { const days = new Set(S.sessions.filter(s => s.pages || s.minutes).map(s => s.date)); let d = today(), n = 0; if (!days.has(d)) d = addDays(d, -1); while (days.has(d)) { n++; d = addDays(d, -1); } return n; }
const yearOf = b => (b.finish || '').slice(0, 4);
// כל קריאה שהסתיימה היא שורה נפרדת בהיסטוריה: הקודמות ב-reads, והאחרונה בשדות של הספר עצמו
const readsOf = b => { const l = (b.reads || []).map((r, i) => ({ ...b, status: 'done', start: r.start, finish: r.finish, rating: r.rating || 0, ri: i })); if (b.status === 'done') l.push({ ...b, ri: -1 }); l.sort((x, y) => (x.finish || '').localeCompare(y.finish || '')); return l.map((x, i) => ({ ...x, nth: i + 1, of: l.length })); };
const allDone = () => S.books.flatMap(readsOf);
const doneIn = y => allDone().filter(b => y === 'all' || yearOf(b) === String(y));
const pastRead = b => ({ start: b.start || '', finish: b.finish || '', rating: b.rating || 0 });
function eta(b) {
  const ss = S.sessions.filter(s => s.bookId === b.id && s.pages && (!b.reads?.length || s.date >= b.start)); if (!ss.length || !b.pages || b.page >= b.pages) return '';
  const first = ss.map(s => s.date).sort()[0], days = Math.max(1, Math.round((new Date(today()) - new Date(first)) / 864e5) + 1), rate = ss.reduce((a, s) => a + s.pages, 0) / days;
  const left = Math.ceil((b.pages - b.page) / rate); return left < 400 ? 'בקצב הזה תסיים ב-' + fmt(addDays(today(), left)) : '';
}

/* ---------- מסכים ---------- */
let tab = 'home', cur = null, lib = { st: 'done', q: '', sort: 'date', g: '', y: '', m: '', n: 60 }, range = 'week', year = null, gby = 'books', gmode = 'main', calM = '';
const TABS = [['home', 'קורא עכשיו', 'home'], ['lib', 'המדף', 'shelf'], ['add', '', 'plus'], ['stats', 'נתונים', 'stats'], ['quotes', 'ציטוטים', 'quote']];
// כניסה למדף מתוך הנתונים או ממדף השנה: סינון זמני. ביציאה מהמדף חוזר הסינון שהיה קודם,
// ובכניסה מהנתונים (back) "חזרה" מובילה אליהם ולא למסך הבית
let drill = null;
function openDrill(back, p) { endDrill(); drill = { back, lib, y: scrolls.lib || 0 }; lib = { ...lib, st: 'done', sort: 'date', q: '', g: '', gm: false, y: '', m: '', n: PAGE, ...p }; scrolls.lib = 0; go('lib'); }
function endDrill() { if (!drill) return; lib = drill.lib; scrolls.lib = drill.y; drill = null; }
function render() {
  if (tab !== 'lib') endDrill();
  $('#nav').innerHTML = TABS.map(([k, l, i]) => k === 'add' ? `<button class="plus" data-act="add" aria-label="הוספת ספר"><span>${ic(i)}</span></button>` : `<button data-act="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}><span class="ni">${ic(i)}</span>${l}</button>`).join('');
  $('#view').innerHTML = { home, lib: library, stats, quotes }[tab]();
  if (tab === 'home') carousel(); if (tab === 'lib') { showChips(); $('#flt').classList.toggle('on', lib.sort !== 'date' || !!lib.g); }
}
const topbar = (h, extra = '') => `<div class="top"><h1>${h}</h1><div class="row">${extra}<button class="icon" data-act="settings" aria-label="הגדרות">${ic('gear')}</button></div></div>`;

// המדף: כל ספר שהסתיים השנה הוא שדרה. הגובה לפי מספר העמודים, והמקום הריק הוא מה שנשאר עד היעד
const SPINE = ['#FFFFFF', '#F6B73C', '#8FC6F4', '#F27C66', '#C9B6FF'];
function shelfHero() {
  const y = today().slice(0, 4), d = doneIn(y).sort((a, b) => a.finish.localeCompare(b.finish)), goal = S.set.goalYear, left = Math.max(0, goal - d.length); let p = -1;
  const sp = d.map(b => { let c = [...b.title].reduce((a, x) => a + x.codePointAt(0), 0) % 5; if (c === p) c = (c + 1) % 5; p = c; return `<i style="height:${Math.round(50 + Math.min(1, (b.pages || 200) / 650) * 50)}%;background:${SPINE[c]}"></i>`; }).join('') + '<i class="gap"></i>'.repeat(Math.min(left, 120));
  return `<header class="hero"><div class="top"><h1>המדף שלי</h1><button class="icon" data-act="settings" aria-label="הגדרות">${ic('gear')}</button></div>
   <button class="yshelf" data-act="thisyear" ${d.length ? '' : 'disabled'}><span class="spines${d.length + left > 70 ? ' thin' : ''}" aria-hidden="true">${sp}</span><span class="plank"></span>
   <span class="cap"><b>${count(d.length, 'ספר אחד', 'ספרים')} ב-${y}</b><span>${left ? `עוד ${nf(left)} ליעד של ${nf(goal)}` : `עברת את היעד של ${nf(goal)}`}</span></span></button></header>`.replace('עברת את', d.length === goal ? 'הגעת אל' : 'עברת את').replace('אל היעד', 'ליעד');
}
// התקנה: בלי זה האפליקציה נשארת לשונית בדפדפן
let installEv = null;
const installed = () => !!NA || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches) || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (db && $('#sheet').hidden && tab === 'home') render(); });
addEventListener('appinstalled', () => { installEv = null; render(); toast('הותקנה. אפשר לפתוח ממסך הבית'); });
const installCard = () => installed() || DEMO ? '' : `<button class="inst" data-act="install"><img src="icons/icon-192.png" alt="" width="44" height="44"><span><b>להתקין בטלפון</b><span class="sub">מסך מלא, בלי שורת הכתובת של הדפדפן</span></span></button>`;
function home() {
  const now = S.books.filter(b => b.status === 'reading').sort((a, b) => (b.touched || '').localeCompare(a.touched || '')), later = S.books.filter(b => b.status === 'later');
  if (!S.books.length) return shelfHero() + `<div class="empty"><h1>המדף עוד ריק</h1><p class="sub">יומן קריאה אישי: מה קוראים עכשיו, כמה נשאר ומה כבר נקרא. הכול נשמר במכשיר שלך, בלי הרשמה.</p>
    <button class="btn p" data-act="add">${ic('plus')}הוספת הספר הראשון</button>${DEMO ? '' : `<button class="btn" data-act="demo">${ic('shelf')}הצצה למדף לדוגמה</button><h2>כבר יש לך רשימת ספרים?</h2><div class="row"><button class="btn s g" data-act="import">ייבוא מקובץ</button>${BK() ? '<button class="btn s g" data-act="cloudask">שחזור מהענן</button>' : ''}</div>`}</div>`;
  const n = daySum(today()), g = S.set.goalDay || 1, pc = Math.min(1, n / g), st = streak(), C = 2 * Math.PI * 29;
  if (!now.some(b => b.id === cur)) cur = now[0]?.id || null;
  return shelfHero() + installCard() +
    `<button class="day" data-act="settings"><svg class="ring" viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="29" class="tr"/><circle cx="34" cy="34" r="29" class="fg" stroke-linecap="round" stroke-dasharray="${pc * C} ${C}" transform="rotate(-90 34 34)" ${pc ? '' : 'opacity="0"'}/></svg>
   <span><b>${n >= g ? 'היעד היומי הושג' : `${nf(n)} מתוך ${nf(g)} ${unit()} היום`}</b><span class="sub">${n >= g ? `${nf(n)} ${unit()} היום` : `עוד ${nf(g - n)} ליעד היומי`}${st > 1 ? `, ${nf(st)} ימים ברצף` : ''}</span></span></button>` +
    (S.set.timer ? `<button class="btn p" style="width:100%;margin-top:14px" data-act="timer" data-id="${S.set.timer.bookId}">${ic('clock')}הטיימר פועל. חזרה לטיימר</button>` : '') +
    (now.length ? `<div class="car" id="car">${now.map(b => `<button class="slide" data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div><div class="now" id="now"></div>`
      : `<div class="empty"><p class="sub">אין ספר בקריאה כרגע.</p><button class="btn p" data-act="add">${ic('plus')}מה קוראים עכשיו?</button></div>`) +
    (later.length ? `<h2>הבא בתור</h2><div class="strip">${later.slice(0, 20).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div>` : '') +
    cloudNote();
}
// ספר בקריאה שהגיע לעמוד האחרון ועוד לא סומן כגמור
const atEnd = b => b.status === 'reading' && b.pages > 0 && b.page >= b.pages;
const lastDay = b => S.sessions.filter(s => s.bookId === b.id && s.date >= (b.start || '')).reduce((a, s) => s.date > a ? s.date : a, '');
function nowPanel() {
  const b = book(cur), el = $('#now'); if (!b || !el) return;
  const pc = b.pages ? Math.min(100, Math.round(b.page / b.pages * 100)) : 0, end = atEnd(b);
  el.innerHTML = `<div class="t">${esc(b.title)}</div><div class="sub">${esc(b.author)}</div>
   ${b.pages ? `<div class="bar"><i style="width:${pc}%"></i></div><div class="row between sub num"><span>עמוד ${nf(b.page)} מתוך ${nf(b.pages)}</span><span>${pc}%</span></div>
   <div class="sub" style="min-height:21px">${end ? 'הגעת לעמוד האחרון. נשאר רק לסמן שסיימת.' : eta(b)}</div>`
    : `<div class="sub num" style="margin-top:12px">${b.page ? `עמוד ${nf(b.page)}` : 'עוד לא נרשמה התקדמות'}</div><button class="btn s" style="margin-top:8px" data-act="field" data-id="${b.id}" data-f="pages">${ic('plus')}הוספת מספר העמודים בספר</button>`}
   <div class="row" style="margin-top:10px">${end ? `<button class="btn p g" data-act="finish" data-id="${b.id}">סיימתי את הספר</button><button class="btn" data-act="progress" data-id="${b.id}">תיקון עמוד</button>` : `<button class="btn p g" data-act="progress" data-id="${b.id}">עדכון התקדמות</button><button class="btn" data-act="timer" data-id="${b.id}">${ic('clock')}טיימר</button>`}<button class="btn" style="padding:10px 14px" data-act="quote" data-book="${b.id}" aria-label="ציטוט חדש">${ic('quote')}</button></div>`;
}
function carousel() {
  const c = $('#car'); if (!c) return;
  const mark = () => { const m = c.getBoundingClientRect(), x = m.left + m.width / 2; let best, bd = 1e9; for (const s of c.children) { const r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); if (d < bd) { bd = d; best = s; } } for (const s of c.children) s.classList.toggle('on', s === best); if (best.dataset.id !== cur || !$('#now').innerHTML) { cur = best.dataset.id; nowPanel(); } };
  const el = $(`[data-id="${cur}"]`, c); if (el) { const m = c.getBoundingClientRect(), r = el.getBoundingClientRect(); c.scrollLeft += r.left + r.width / 2 - m.left - m.width / 2; }
  mark(); c.addEventListener('scroll', () => requestAnimationFrame(() => c.isConnected && mark()), { passive: true });
}
const STAT = { done: 'נקראו', later: 'לקרוא', reading: 'בקריאה', dropped: 'ננטשו' };
function library() {
  return topbar('המדף') + `<div class="tabs" role="group" aria-label="מצב">${Object.entries(STAT).map(([k, l]) => `<button data-act="lib" data-v="${k}" aria-pressed="${lib.st === k}">${l}</button>`).join('')}</div>
   <div class="row"><label class="srch">${ic('find')}<input id="libq" type="search" placeholder="שם, סופר או תגית" aria-label="חיפוש במדף" enterkeyhint="search" value="${esc(lib.q)}"></label><button class="icon flt" id="flt" data-act="filter" aria-label="מיון וסינון">${ic('tune')}</button></div><div id="libl">${libList()}</div>`;
}
const PAGE = 60, NOY = 'בלי תאריך', NOG = "בלי ז'אנר";
const libCell = b => `<button data-act="book" data-id="${b.id}">${cover(b)}<div class="t">${esc(b.title)}</div><div class="sub">${lib.sort === 'rating' && b.rating ? '★ ' + b.rating : esc(b.author)}</div>${b.of > 1 ? `<span class="nth">קריאה ${b.nth} מתוך ${b.of}</span>` : ''}</button>`;
const grid = l => `<div class="grid">${l.slice(0, lib.n).map(libCell).join('')}</div>${l.length > lib.n ? `<button class="btn" style="width:100%;margin-top:18px" data-act="more">עוד ספרים (${nf(l.length - lib.n)})</button>` : ''}`;
const chip = (act, v, on, l, n) => `<button data-act="${act}" data-v="${v}" aria-pressed="${on}">${l}${n == null ? '' : ` <span class="num">${nf(n)}</span>`}</button>`;
// חיפוש סלחני: רק כשאין אף התאמה מדויקת. מתעלם מאם קריאה, מאותיות סופיות ומטעות הקלדה קטנה
const bookText = b => norm([b.title, b.author, ...genresOf(b), b.tags].join(' '));
const fold = s => s.replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]), skel = w => w[0] + w.slice(1).replace(/[וי]/g, '');
function typos(a, b, max) { // מרחק עריכה, עם עצירה מוקדמת
  if (Math.abs(a.length - b.length) > max) return false; let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (Math.min(...c) > max) return false; p = c; }
  return p[b.length] <= max;
}
function likeWord(t, w) {
  if (w.includes(t)) return true; if (t.length < 3) return false; const k = skel(t); if (k.length > 2 && skel(w).startsWith(k)) return true;
  const max = t.length < 4 ? 0 : t.length < 8 ? 1 : 2; if (!max) return false;
  for (let n = t.length - 1; n <= t.length + 1; n++) if (n <= w.length && typos(t, w.slice(0, n), max)) return true; return typos(t, w, max);
}
const likeBook = (b, q) => { const ws = fold(bookText(b)).split(' ').flatMap(w => w.length > 3 && /^[הובלמשכ]/.test(w) ? [w, w.slice(1)] : [w]); return fold(q).split(' ').every(t => ws.some(w => likeWord(t, w))); };
let loose = false;
function libList() {
  const h = libBody(), lab = lib.g || lib.q;
  return (drill?.back ? `<div class="row between wrap" style="margin-top:12px"><button class="btn s" data-act="drillback">${ic('back')}חזרה לנתונים</button>${lab ? `<button class="btn s" data-act="drilloff" aria-label="הסרת הסינון ${esc(lab)}">${esc(lab)}${ic('x')}</button>` : ''}</div>` : '') + (loose ? '<p class="note">אין התאמה מדויקת. אלה הספרים הכי קרובים:</p>' : '') + h;
}
function libBody() {
  const q = norm(lib.q), he = (a, b) => a.localeCompare(b, 'he'), dn = b => count(b, 'ספר אחד', 'ספרים');
  const pool = k => k === 'done' ? allDone() : S.books.filter(b => b.status === k), inG = b => !lib.g || (lib.g === NOG ? !(lib.gm ? b.genre : genresOf(b).length) : lib.gm ? b.genre === lib.g : genresOf(b).includes(lib.g)), toks = q.split(' '), exact = b => { const t = bookText(b); return toks.every(x => t.includes(x)); };
  const hits = q ? S.books.filter(b => inG(b) && exact(b)) : []; let like = null; if (q && !hits.length) like = new Set(S.books.filter(b => inG(b) && likeBook(b, q)).map(b => b.id)); loose = !!like?.size;
  const ok = b => inG(b) && (!q || (like ? like.has(b.id) : exact(b)));
  const by1 = { date: (a, b) => (b.finish || b.start || b.added || '').localeCompare(a.finish || a.start || a.added || ''), title: (a, b) => he(a.title, b.title), author: (a, b) => he(a.author, b.author), rating: (a, b) => b.rating - a.rating, pages: (a, b) => b.pages - a.pages }[lib.sort], l = pool(lib.st).filter(ok).sort(by1);
  const shown = a => lib.st === 'done' && lib.sort === 'date' ? byYear(a) : `<h2>${STAT[lib.st]} <span class="sub">${dn(a.length)}</span></h2>${grid(a)}`;
  const byYear = a => { const m = {}; a.forEach(b => (m[yearOf(b) || NOY] ||= []).push(b)); return `<p class="sub" style="margin-top:14px">${dn(a.length)} ב"${STAT.done}"</p>` + Object.keys(m).sort((x, y) => (x === NOY) - (y === NOY) || y.localeCompare(x)).map(k => `<h2>${k} <span class="sub">${dn(m[k].length)}</span></h2><div class="grid">${m[k].map(libCell).join('')}</div>`).join(''); };
  if (q) {
    // החיפוש עובר על כל המדפים: קודם הלשונית הפתוחה, ואחריה שאר המצבים
    const rest = Object.keys(STAT).filter(k => k !== lib.st).map(k => [k, pool(k).filter(ok).sort(by1)]).filter(x => x[1].length);
    if (rest.length) return (l.length ? shown(l) : `<p class="sub" style="margin-top:14px">אין תוצאות ב"${STAT[lib.st]}", אבל מצאתי במדפים אחרים:</p>`) + rest.map(([k, a]) => `<h2>${STAT[k]} <span class="sub">${dn(a.length)}</span></h2><div class="grid">${a.map(libCell).join('')}</div>`).join('');
    if (l.length) return shown(l);
  }
  if (!l.length) return `<div class="empty"><p class="sub">${q ? 'אין ספר שמתאים לחיפוש.' : lib.g ? "אין כאן ספרים בז'אנר הזה." : 'עוד אין כאן ספרים.'}</p>${q || lib.g ? '' : `<button class="btn p" data-act="add" data-st="${lib.st}">${ic('plus')}הוספת ספר</button>`}</div>`;
  if (lib.st !== 'done') return `<h2>${dn(l.length)}</h2>${grid(l)}`;
  const by = {}; l.forEach(b => (by[yearOf(b) || NOY] ||= []).push(b));
  const ys = Object.keys(by).filter(y => y !== NOY).sort().reverse(); if (by[NOY]) ys.push(NOY);
  const y = lib.y === 'all' || by[lib.y] ? lib.y : ys[0], bar = `<div class="chips" id="ych" role="group" aria-label="שנה">${chip('ly', 'all', y === 'all', 'כל השנים', l.length)}${ys.map(k => chip('ly', k, y === k, k, by[k].length)).join('')}</div>`;
  if (y === 'all') return bar + (lib.sort !== 'date' ? `<h2>${dn(l.length)}</h2>${grid(l)}` : ys.map(k => `<button class="card yr" data-act="ly" data-v="${k}"><span class="row between"><b>${k}</b><span class="sub">${dn(by[k].length)}</span></span><span class="yc">${by[k].slice(0, 5).map(b => cover(b)).join('')}</span></button>`).join(''));
  const bs = by[y], mo = {}; bs.forEach(b => (mo[b.finish.slice(5, 7)] ||= []).push(b));
  const ms = y === NOY ? [] : Object.keys(mo).sort().reverse(), m = mo[lib.m] && ms.length ? lib.m : '', show = m ? mo[m] : bs, nm = k => MONF[+k - 1];
  const mbar = ms.length > 1 ? `<div class="chips m" id="mch" role="group" aria-label="חודש">${chip('lm', '', !m, 'כל השנה')}${ms.map(k => chip('lm', k, m === k, nm(k), mo[k].length)).join('')}</div>` : '';
  const body = lib.sort !== 'date' || !ms.length ? `<h2>${m ? nm(m) + ' ' : ''}${y} <span class="sub">${dn(show.length)}</span></h2>${grid(show)}`
    : (m ? [m] : ms).map(k => `<h2>${nm(k)} ${y} <span class="sub">${dn(mo[k].length)}</span></h2><div class="grid">${mo[k].map(libCell).join('')}</div>`).join('');
  // מעבר לתקופה הסמוכה מתחתית הרשימה
  const seq = m ? ms : ys, at = seq.indexOf(m || y), act = m ? 'lm' : 'ly', lab = k => m ? nm(k) : k, older = seq[at + 1], newer = seq[at - 1];
  return bar + mbar + body + (older || newer ? `<div class="row" style="margin-top:26px">${newer ? `<button class="btn g" data-act="${act}" data-v="${newer}" data-top="1">› ${lab(newer)}</button>` : ''}${older ? `<button class="btn g" data-act="${act}" data-v="${older}" data-top="1">${lab(older)} ‹</button>` : ''}</div>` : '');
}
const MONF = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
// מצייר את הרשימה מחדש, ושומר על השבב הנבחר גלוי
function filterSheet() {
  const y = $('#sheet').hidden ? 0 : $('.sh').scrollTop, gs = [...new Set(S.books.flatMap(genresOf))].sort((a, b) => a.localeCompare(b, 'he')), c = (a, v, on, l) => `<button data-act="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
  sheet('מיון וסינון', `<h3>מיון</h3><div class="chips wrap">${[['date', 'תאריך'], ['title', 'שם הספר'], ['author', 'סופר'], ['rating', 'דירוג'], ['pages', 'אורך']].map(([v, l]) => c('lsort', v, lib.sort === v, l)).join('')}</div><h3>ז'אנר</h3><div class="chips wrap">${c('lgen', '', !lib.g, 'הכול')}${gs.map(g => c('lgen', g, lib.g === g, g)).join('')}</div><div class="row" style="margin-top:22px"><button class="btn p g" data-act="close">הצגה</button><button class="btn" data-act="freset">איפוס</button></div>`); $('.sh').scrollTop = y;
}
function drawLib(top) {
  $('#flt')?.classList.toggle('on', lib.sort !== 'date' || !!lib.g);
  $('#libl').innerHTML = libList(); showChips();
  if (top) scrollTo(0, 0);
}
function showChips() { for (const c of $$('.chips')) { const el = $('[aria-pressed=true]', c); if (el) { const a = c.getBoundingClientRect(), b = el.getBoundingClientRect(); c.scrollLeft += b.left + b.width / 2 - a.left - a.width / 2; } } }
const MON = ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יוני', 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'];
const barsHtml = r => { const m = Math.max(1, ...r.map(x => x[1])); return `<div class="bars" role="img" aria-label="${esc(r.map(x => x[0] + ': ' + x[1]).join(', '))}">${r.map(([l, v]) => `<div class="${v ? '' : 'z'}"><span class="num">${v ? nf(v) : ''}</span><i style="height:${v / m * 78}%"></i>${l}</div>`).join('')}</div>`; };
const STABS = [['act', 'פעילות'], ['books', 'ספרים'], ['genres', "ז'אנרים"], ['recs', 'שיאים']];
let stTab = 'act';
// הימים בחודש הנוכחי, מחולקים לשבועות: 1-7, 8-14 וכן הלאה
function monthBars(t) {
  const ym = t.slice(0, 7), last = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate(), out = [];
  for (let a = 1; a <= last; a += 7) { const z = Math.min(a + 6, last); let n = 0; for (let d = a; d <= z; d++) n += daySum(ym + '-' + p2(d)); out.push([a === z ? '' + a : a + '-' + z, n]); }
  return out;
}
function activity() {
  const t = today(), Y = t.slice(0, 4); let r, cap;
  if (range === 'week') { cap = '7 הימים האחרונים'; r = [...Array(7)].map((_, i) => { const d = addDays(t, i - 6); return ['אבגדהוש'[new Date(d + 'T12:00').getDay()], daySum(d)]; }); }
  else if (range === 'month') { cap = MONF[+t.slice(5, 7) - 1] + ' ' + Y; r = monthBars(t); }
  else { cap = 'שנת ' + Y; r = MON.map((m, i) => [m, S.sessions.reduce((a, s) => a + (s.date.startsWith(Y + '-' + p2(i + 1)) ? metric(s) : 0), 0)]); }
  return `<div class="card"><div class="seg">${[['week', 'שבוע'], ['month', 'חודש'], ['year', 'שנה']].map(([k, l]) => `<button data-act="range" data-v="${k}" aria-pressed="${range === k}">${l}</button>`).join('')}</div>
    <div class="row between"><b id="rsum">${nf(r.reduce((a, x) => a + x[1], 0))} ${unit()}</b><span class="sub">${cap}</span></div>${barsHtml(r)}</div>
   <p class="note">רצף קריאה: <b>${count(streak(), 'יום אחד', 'ימים')}</b></p>${calendar()}`;
}
function stats() {
  const Y = today().slice(0, 4), done = allDone(), years = [...new Set(done.map(yearOf).filter(Boolean))].sort(), y = year === 'all' || year && years.includes(year) ? year : years.includes(Y) ? Y : years.at(-1) || Y, dy = doneIn(y);
  const pick = h => `<div class="row between"><h2 style="margin:0">${h}</h2>${years.length ? `<select class="f" id="ysel" style="width:auto" aria-label="בחירת שנה"><option value="all" ${y === 'all' ? 'selected' : ''}>כל השנים</option>${years.slice().reverse().map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}</div>`;
  const none = t => `<div class="empty"><p class="sub">${t}</p></div>`;
  return topbar('נתונים') + `<div class="tabs" role="group" aria-label="סוג הנתונים">${STABS.map(([k, l]) => `<button data-act="sttab" data-v="${k}" aria-pressed="${stTab === k}">${l}</button>`).join('')}</div>` + {
    act: activity,
    books: () => done.length ? pick('סיכום') + bookStats(dy, y, years) : none('כשתסיים ספר, הסיכום יופיע כאן.'),
    genres: () => done.length ? pick("ז'אנרים") + genreStats(dy, years) : none("כשתסיים ספר, הז'אנרים יופיעו כאן."),
    recs: () => records(done, years) + authors(done) || none('השיאים יופיעו אחרי שתסיים 5 ספרים.')
  }[stTab]();
}
function bookStats(dy, y, years) {
  const pg = dy.reduce((a, b) => a + b.pages, 0), rated = dy.filter(b => b.rating), longest = [...dy].sort((a, b) => b.pages - a.pages)[0];
  return `<div class="tiles" style="margin-top:12px"><div class="card"><b class="num">${nf(dy.length)}</b><span class="sub">ספרים שסיימתי</span></div><div class="card"><b class="num">${nf(pg)}</b><span class="sub">עמודים</span></div>
   <div class="card"><b class="num">${dy.length ? nf(Math.round(pg / dy.length)) : '0'}</b><span class="sub">עמודים בספר בממוצע</span></div><div class="card"><b class="num">${rated.length ? (rated.reduce((a, b) => a + b.rating, 0) / rated.length).toFixed(1) : '–'}</b><span class="sub">דירוג ממוצע</span></div></div>
   ${longest?.pages ? `<p class="note">הספר הארוך ביותר: <b>${esc(longest.title)}</b>, ${nf(longest.pages)} עמודים</p>` : ''}
   ${y !== 'all' && dy.length ? `<h2>ספרים לפי חודש</h2><div class="card">${barsHtml(MON.map((m, i) => [m, dy.filter(b => b.finish.slice(5, 7) === p2(i + 1)).length]))}</div>` : ''}
   ${dy.length ? `<div class="strip" style="margin-top:10px">${dy.slice(0, 120).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div>` : ''}
   ${years.length > 1 ? `<h2>ספרים לפי שנה</h2><div class="card">${barsHtml(years.slice(-8).map(x => [x, doneIn(x).length]))}</div>` : ''}`;
}
function authors(done) {
  const au = {}; done.forEach(b => { if (b.author) au[b.author] = (au[b.author] || 0) + 1; });
  const top = Object.entries(au).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return top.length ? `<h2>הסופרים שלי</h2><div class="card list">${top.map(([a, n]) => `<button class="li between" data-act="author" data-v="${esc(a)}"><span>${esc(a)}</span><span class="sub">${count(n, 'ספר אחד', 'ספרים')}</span></button>`).join('')}</div>` : '';
}
function genreStats(dy, years) {
  if (!dy.length) return '';
  const w = b => gby === 'books' ? 1 : b.pages, of = b => gmode === 'main' ? [b.genre].filter(Boolean) : genresOf(b), m = {}; dy.forEach(b => { const g = of(b); for (const x of g.length ? g : [NOG]) m[x] = (m[x] || 0) + w(b); });
  const l = Object.entries(m).sort((a, b) => b[1] - a[1]), tot = dy.reduce((a, b) => a + w(b), 0) || 1, mx = l[0][1] || 1, ys = years.slice(-6), all = {};
  allDone().forEach(b => of(b).forEach(g => { const o = all[g] ||= { n: 0 }; o[yearOf(b)] = (o[yearOf(b)] || 0) + 1; o.n++; }));
  const peak = Math.max(1, ...Object.values(all).flatMap(o => ys.map(y => o[y] || 0)));
  return `<div class="card" style="margin-top:12px"><div class="seg">${[['books', 'לפי ספרים'], ['pages', 'לפי עמודים']].map(([k, t]) => `<button data-act="gby" data-v="${k}" aria-pressed="${gby === k}">${t}</button>`).join('')}</div><div class="seg">${[['main', "ז'אנר ראשי"], ['all', "כל הז'אנרים"]].map(([k, t]) => `<button data-act="gmode" data-v="${k}" aria-pressed="${gmode === k}">${t}</button>`).join('')}</div>
   <p class="sub" style="margin-bottom:6px">${gmode === 'main' ? "כל ספר נספר פעם אחת, והסכום הוא 100%." : "ספר נספר בכל ז'אנר שהוא שייך אליו, ולכן הסכום יכול לעבור 100%."}</p>
   ${l.map(([g, n]) => `<button class="gr" data-act="genre" data-v="${esc(g)}"><span class="row between"><span>${esc(g)}</span><span class="sub num">${nf(n)} · ${Math.round(n / tot * 100)}%</span></span><span class="gb"><i style="width:${n / mx * 100}%"></i></span></button>`).join('')}</div>
   ${ys.length > 1 ? `<h2>ז'אנרים לפי שנה</h2><div class="card scroll"><table class="gt"><tr><th>ספרים</th>${ys.map(y => `<th>${y}</th>`).join('')}</tr>${Object.entries(all).sort((a, b) => b[1].n - a[1].n).map(([g, o]) => `<tr><th>${esc(g)}</th>${ys.map(y => { const v = o[y] || 0; return `<td class="num" style="background:rgba(139,47,224,${v ? (.1 + v / peak * .45).toFixed(2) : 0})">${v || ''}</td>`; }).join('')}</tr>`).join('')}</table></div>` : ''}`;
}
function records(done, years) {
  if (done.length < 5) return ''; const top1 = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || ['', 0], bm = {}, pd = {};
  done.forEach(b => { if (b.finish) { const k = b.finish.slice(0, 7); bm[k] = (bm[k] || 0) + 1; } }); S.sessions.forEach(s => { pd[s.date] = (pd[s.date] || 0) + s.pages; });
  const by = Object.fromEntries(years.map(y => [y, doneIn(y).length])), days = [...new Set(S.sessions.map(s => s.date))].sort(); let run = 0, best = 0, prev = ''; for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const m = top1(bm), y = top1(by), p = top1(pd), rt = done.filter(b => b.rating), cell = (v, l, w) => `<div class="card"><b class="num">${v}</b><span class="sub">${l}${w ? '<br>' + w : ''}</span></div>`;
  return `<h2>השיאים שלי</h2><div class="tiles">${cell(nf(m[1]), 'ספרים בחודש', m[0] && MON[+m[0].slice(5) - 1] + ' ' + m[0].slice(0, 4))}${cell(nf(y[1]), 'ספרים בשנה', y[0])}${cell(nf(p[1]), 'עמודים ביום', fmt(p[0]))}${cell(nf(best), 'ימים ברצף', '')}</div>
   ${rt.length ? `<h2>הדירוגים שלי</h2><div class="card">${[5, 4, 3, 2, 1].map(n => { const c = rt.filter(b => Math.floor(b.rating) === n).length; return `<div class="gr"><span class="row between"><span style="color:var(--star)">${'★'.repeat(n)}</span><span class="sub num">${c}</span></span><span class="gb"><i style="width:${c / rt.length * 100}%"></i></span></div>`; }).join('')}</div>` : ''}`;
}
function calendar() {
  if (!S.sessions.length) return ''; calM ||= S.sessions.reduce((a, s) => s.date > a ? s.date : a, '').slice(0, 7);
  const [y, m] = calM.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), cells = Array(first).fill('<span></span>');
  for (let d = 1; d <= n; d++) { const k = calM + '-' + p2(d), bs = [...new Set(S.sessions.filter(s => s.date === k).map(s => s.bookId))].map(book).filter(Boolean); cells.push(bs.length ? `<button data-act="day" data-v="${k}" aria-label="${fmt(k)}, ${count(bs.length, 'ספר אחד', 'ספרים')}">${cover(bs[0])}<em>${d}${bs.length > 1 ? ` <u>+${bs.length - 1}</u>` : ''}</em></button>` : `<span class="nd">${d}</span>`); }
  return `<div class="row between" style="margin-top:24px"><h2 style="margin:0">לוח קריאה</h2><div class="row" style="gap:0"><button class="btn s" data-act="cal" data-n="-1" aria-label="החודש הקודם">›</button><b style="min-width:92px;text-align:center">${MON[m - 1]} ${y}</b><button class="btn s" data-act="cal" data-n="1" aria-label="החודש הבא">‹</button></div></div><div class="card cal" style="margin-top:10px">${[...'אבגדהוש'].map(x => `<b>${x}</b>`).join('')}${cells.join('')}</div>`;
}
function daySheet(k) {
  const l = S.sessions.filter(s => s.date === k);
  sheet(fmt(k), `<p class="sub">${nf(l.reduce((a, s) => a + s.pages, 0))} עמודים</p><div class="list">${l.map(s => { const b = book(s.bookId); return `<button class="li" data-act="book" data-id="${s.bookId}"><span style="width:44px;flex:none">${cover(b || {})}</span><span style="flex:1">${esc(b?.title || 'ספר שנמחק')}</span><span class="sub">${s.pages ? nf(s.pages) + " עמ'" : nf(s.minutes) + " דק'"}</span></button>`; }).join('')}</div>`, { key: 'day', again: () => daySheet(k) });
}
function genreSheet(id) {
  const b = book(id);
  sheet("ז'אנרים", `<form data-form="field" data-id="${id}" data-f="genre"><p><b>${esc(b.title)}</b><br><span class="sub">${b.genre ? "אלה הז'אנרים שמצאתי. אפשר לאשר או לשנות." : "לא זיהיתי ז'אנר. אפשר לבחור, או לאשר בלי."}</span></p>${genreForm(b)}<button class="btn p" style="width:100%;margin-top:18px">אישור</button></form>`);
}
function quotes() {
  const l = [...S.quotes].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return topbar('ציטוטים', `<button class="icon" data-act="quote" aria-label="ציטוט חדש">${ic('plus')}</button>`) + (l.map(quoteCard).join('') || `<div class="empty"><p class="sub">משפט שתרצה לזכור? שומרים אותו כאן.</p><button class="btn p" data-act="quote">ציטוט חדש</button></div>`);
}
// ציטוט שהספר שלו נמחק שומר את השם והסופר אצלו
const quoteOf = q => { const b = book(q.bookId); return b || { title: q.bookTitle || (q.bookId ? 'ספר שנמחק' : ''), author: q.bookAuthor || '' }; };
const quoteCard = q => { return `<div class="card q"><p>${esc(q.text)}</p><div class="row between"><span class="sub">${esc([quoteOf(q).title, q.page && "עמ' " + q.page].filter(Boolean).join(', '))}</span><span class="row" style="gap:0"><button class="icon" data-act="qshare" data-id="${q.id}" aria-label="שיתוף">${ic('share')}</button><button class="icon" data-act="quote" data-id="${q.id}" aria-label="עריכה">${ic('edit')}</button></span></div></div>`; };

/* ---------- דף ספר ---------- */
const STB = { reading: 'קורא עכשיו', later: 'לקרוא בהמשך', done: 'קראתי', dropped: 'נטשתי' };
// כל פרט בדף הספר הוא שורה שאפשר ללחוץ עליה ולתקן: [תווית, איך מציגים, מתי מציגים]
const BF = {
  title: ['שם הספר', b => b.title], author: ['סופר', b => b.author], genre: ["ז'אנר", b => genresOf(b).join(' · ')], status: ['מצב', b => STB[b.status]],
  pages: ['מספר עמודים', b => b.pages && nf(b.pages)], page: ['עמוד נוכחי', b => b.page && nf(b.page), b => b.status === 'reading' || b.status === 'dropped'],
  start: ['תאריך התחלה', b => fmt(b.start), b => b.status !== 'later'], finish: ['תאריך סיום', b => fmt(b.finish), b => b.status === 'done'], rating: ['דירוג', b => b.rating && '★ ' + b.rating],
  publisher: ['הוצאה', b => b.publisher], year: ['שנת הוצאה', b => b.year], isbn: ['ISBN', b => b.isbn], tags: ['תגיות', b => b.tags], review: ['דעתי על הספר', b => b.review]
};
const starRow = r => `<div class="stars" role="group" aria-label="דירוג" style="margin-top:14px">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="star" data-n="${n}" class="${n <= r ? 'on' : ''}" aria-pressed="${n <= r}" aria-label="${n} מתוך 5">★</button>`).join('')}</div>`;
function bookSheet(id) {
  const b = book(id); if (!b) return;
  const ss = S.sessions.filter(s => s.bookId === id).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), qs = S.quotes.filter(q => q.bookId === id);
  const rd = readsOf(b), min = ss.reduce((a, s) => a + s.minutes, 0);
  sheet('פרטי הספר', `<div class="row" style="align-items:flex-start;gap:16px"><button data-act="coverpick" data-id="${id}" style="width:124px;flex:none;padding:0" aria-label="החלפת כריכה">${cover(b)}<span class="sub">החלפת כריכה</span></button>
    <div style="min-width:0"><b class="bt">${esc(b.title)}</b><div>${esc(b.author)}</div><div class="sub" style="margin-top:8px">${[STB[b.status] + (rd.length && b.status === 'reading' ? ', קריאה חוזרת' : ''), b.pages && (b.status === 'reading' ? `עמוד ${nf(b.page)} מתוך ${nf(b.pages)}` : nf(b.pages) + ' עמודים'), min && nf(min) + ' דקות קריאה'].filter(Boolean).map(esc).join('<br>')}</div>${b.rating ? `<div style="color:var(--star);font-size:20px" role="img" aria-label="דירוג ${b.rating} מתוך 5">${'★'.repeat(b.rating)}${b.rating % 1 ? '½' : ''}</div>` : ''}</div></div>
   <div class="row wrap" style="margin:16px 0">${atEnd(b) ? `<button class="btn p g" data-act="finish" data-id="${id}">סיימתי את הספר</button><button class="btn" data-act="progress" data-id="${id}">תיקון עמוד</button>` : b.status === 'reading' ? `<button class="btn p g" data-act="progress" data-id="${id}">עדכון התקדמות</button><button class="btn" data-act="finish" data-id="${id}">סיימתי</button>` : `<button class="btn p g" data-act="startread" data-id="${id}">${b.status === 'done' ? 'קריאה חוזרת' : 'מתחיל לקרוא'}</button>${b.status === 'later' ? `<button class="btn" data-act="finish" data-id="${id}">קראתי</button>` : ''}`}${b.status === 'reading' && b.reads?.length ? `<button class="btn" data-act="unread" data-id="${id}">ביטול הקריאה החוזרת</button>` : ''}</div>
   <div class="row between"><h2 style="margin:0">פרטים</h2><button class="btn s" data-act="edit" data-id="${id}">${ic('edit')}עריכת הכול</button></div>
   <p class="sub" style="margin-top:4px">לחיצה על שורה פותחת אותה לתיקון.</p>
   <div class="card list" style="margin:10px 0 22px">${Object.entries(BF).filter(([, f]) => !f[2] || f[2](b)).map(([k, [l, show]]) => { const v = show(b); return `<button class="li fr" data-act="field" data-id="${id}" data-f="${k}"><span class="sub">${l}</span><span class="fv${v ? '' : ' no'}">${v ? esc(v) : 'הוספה'}</span></button>`; }).join('')}</div>
   <div class="row between"><h2 style="margin:0">הקריאות שלי</h2><button class="btn s" data-act="read" data-id="${id}" data-i="new">הוספת קריאה</button></div><div class="${rd.length ? 'card ' : ''}list" style="margin:12px 0 22px">${rd.map(x => `<button class="li" data-act="read" data-id="${id}" data-i="${x.ri}" aria-label="עריכת קריאה ${x.nth}"><span style="flex:1"><b>קריאה ${x.nth}</b><br><span class="sub">${x.finish ? 'הסתיימה ' + fmt(x.finish) : 'בלי תאריך סיום'}</span></span>${x.rating ? `<span style="color:var(--star)">★ ${x.rating}</span>` : ''}${ic('edit')}</button>`).join('') || '<p class="sub">עוד לא סיימת את הספר. קראת אותו פעם? אפשר להוסיף.</p>'}</div>
   <div class="row between"><h2 style="margin:0">יומן קריאה</h2><button class="btn s" data-act="sess" data-book="${id}" data-id="">הוספת רישום</button></div><div class="${ss.length ? 'card ' : ''}list" style="margin:12px 0 22px">${ss.map(s => `<button class="li between" data-act="sess" data-id="${s.id}" data-book="${id}"><span>${fmt(s.date)}</span><span class="sub" style="flex:1;text-align:end">${[s.pages && nf(s.pages) + " עמ'", s.minutes && nf(s.minutes) + " דק'"].filter(Boolean).join(' · ')}</span>${ic('edit')}</button>`).join('') || '<p class="sub">עדכוני ההתקדמות של הספר יופיעו כאן.</p>'}</div>
   <div class="row between"><h2 style="margin:0">ציטוטים</h2><button class="btn s" data-act="quote" data-book="${id}">הוספה</button></div><div style="margin-top:12px">${qs.map(quoteCard).join('') || '<p class="sub">אין ציטוטים מהספר הזה.</p>'}</div>
   <button class="btn bad" style="width:100%;margin-top:18px" data-act="delbook" data-id="${id}">מחיקת הספר</button>`, { full: true, key: 'book:' + id, again: () => bookSheet(id) });
}
// תיקון של פרט אחד מדף הספר
function fieldSheet(id, k) {
  const b = book(id), l = BF[k][0], num = 'type="number" inputmode="numeric" min="0"', date = `type="date" max="${today()}"`;
  const inp = k === 'genre' ? genreForm(b)
    : k === 'status' ? `<label class="l">${l}<select class="f" name="status">${Object.entries(STB).map(([v, t]) => `<option value="${v}" ${b.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`
    : k === 'review' ? `<label class="l">${l}<textarea class="f" name="review" style="min-height:150px">${esc(b.review)}</textarea></label>`
    : k === 'rating' ? starRow(b.rating) : fld(k, l, b[k], { title: 'required', pages: num, page: num, year: num, isbn: 'inputmode="numeric"', start: date, finish: date, tags: 'placeholder="מתח, מתורגם"' }[k] || '');
  sheet(l, `<form data-form="field" data-id="${id}" data-f="${k}" data-r="${b.rating || 0}"><p class="sub">${esc(b.title)}</p>${inp}<button class="btn p" style="width:100%;margin-top:18px">שמירה</button></form>`);
  const i = $('#sheet input.f,#sheet textarea'); if (i && i.type !== 'date') { i.focus(); if (i.tagName === 'INPUT') i.select(); }
}
// רישום אחד ביומן הקריאה
function sessSheet(id, bookId) {
  const s = S.sessions.find(x => x.id === id) || { id: '', date: today(), pages: '', minutes: '' }, num = 'type="number" inputmode="numeric" min="0"';
  sheet(s.id ? 'עריכת רישום' : 'הוספת רישום', `<form data-form="sess" data-id="${s.id}" data-book="${bookId}"><p class="sub">${esc(book(bookId).title)}</p>${fld('date', 'תאריך', s.date, `type="date" max="${today()}" required`)}<div class="two">${fld('pages', 'עמודים שנקראו', s.pages, num)}${fld('minutes', 'דקות', s.minutes, num)}</div>
   ${s.id ? '' : '<p class="sub" style="margin-top:12px">הרישום נכנס לנתונים ולא משנה את העמוד הנוכחי.</p>'}<button class="btn p" style="width:100%;margin-top:18px">שמירה</button>${s.id ? `<button type="button" class="btn bad" style="width:100%" data-act="delsess" data-id="${s.id}" data-book="${bookId}">מחיקת הרישום</button>` : ''}</form>`);
}
// הרישום שקבע את העמוד הנוכחי. שינוי שלו מזיז גם את העמוד
const setsPage = (b, s) => b?.status === 'reading' && s.to > 0 && s.to === b.page && s.to - s.from === s.pages;
// תיקון עמוד שנרשם גבוה מדי: מורידים את ההפרש מהרישומים האחרונים של הקריאה הנוכחית
async function undoPages(b, page) {
  let cut = b.page - page;
  for (const s of S.sessions.filter(s => s.bookId === b.id && s.pages && (!b.reads?.length || s.date >= b.start)).sort((x, y) => y.date.localeCompare(x.date) || y.id.localeCompare(x.id))) {
    if (cut <= 0) break; const n = Math.min(cut, s.pages); cut -= n;
    if (s.pages === n && !s.minutes) await del('sessions', s.id); else await put('sessions', { ...s, pages: s.pages - n, to: Math.max(0, (s.to || 0) - n) });
  }
}
const fld = (n, l, v, a = '') => `<label class="l">${l}<input class="f" name="${n}" value="${esc(v || '')}" ${a}></label>`;
function readSheet(id, i) {
  const b = book(id), x = i === 'new' ? { start: '', finish: '', rating: 0 } : +i < 0 ? pastRead(b) : b.reads[+i]; if (!x) return;
  sheet(i === 'new' ? 'הוספת קריאה' : 'עריכת קריאה', `<form data-form="read" data-id="${id}" data-i="${i}" data-r="${x.rating || 0}"><p><b>${esc(b.title)}</b></p>${i === 'new' ? '<p class="sub">הספר יופיע בהיסטוריה גם בשנה הזאת, בנוסף לקריאות האחרות.</p>' : ''}
   <div class="two">${fld('start', 'תאריך התחלה (לא חובה)', x.start, `type="date" max="${today()}"`)}${fld('finish', 'תאריך סיום', x.finish, `type="date" max="${today()}" required`)}</div>
   ${starRow(x.rating)}
   <button class="btn p" style="width:100%;margin-top:18px">שמירה</button>${i !== 'new' && readsOf(b).length > (b.status === 'done' ? 1 : 0) ? `<button type="button" class="btn bad" style="width:100%" data-act="delread" data-id="${id}" data-i="${i}">מחיקת הקריאה הזאת</button>` : ''}</form>`);
}
const pop = b => { const l = [...(b.reads || [])].sort((x, y) => (x.finish || '').localeCompare(y.finish || '')), last = l.pop(); return { ...b, ...last, reads: l, status: 'done', page: b.pages || b.page }; };
let draft = null; // ספר חדש שעוד לא נשמר
function editSheet(b, isNew) {
  draft = b;
  sheet(isNew ? 'ספר חדש' : 'עריכת ספר', `<form data-form="book">
   <div class="row" style="gap:16px"><span style="width:84px;flex:none" id="dcov">${cover(b)}</span><button type="button" class="btn" data-act="coverdraft">${ic('img')}תמונת כריכה</button></div>
   ${fld('title', 'שם הספר', b.title, 'required')}${fld('author', 'סופר', b.author)}
   <div class="two">${fld('pages', 'מספר עמודים', b.pages, 'type="number" inputmode="numeric" min="0"')}${fld('page', 'עמוד נוכחי', b.page, 'type="number" inputmode="numeric" min="0"')}</div>
   <label class="l">מצב<select class="f" name="status">${Object.entries(STB).map(([k, l]) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   ${genreForm(b)}
   <div class="two">${fld('start', 'תאריך התחלה', b.start, `type="date" max="${today()}"`)}${fld('finish', 'תאריך סיום', b.finish, `type="date" max="${today()}"`)}${fld('publisher', 'הוצאה', b.publisher)}${fld('isbn', 'ISBN', b.isbn, 'inputmode="numeric"')}${fld('year', 'שנת הוצאה', b.year, 'type="number" inputmode="numeric" min="0"')}</div>
   ${fld('tags', 'תגיות', b.tags, 'placeholder="מתח, מתורגם"')}<label class="l">דעתי על הספר<textarea class="f" name="review">${esc(b.review)}</textarea></label>
   <button class="btn p" style="width:100%;margin-top:18px">שמירה</button></form>`, { full: true });
}
function progressSheet(id, minutes = 0) {
  const b = book(id);
  sheet('עדכון התקדמות', `<form data-form="progress" data-id="${id}"><p style="text-align:center"><b>${esc(b.title)}</b><br><span class="sub">הפעם הקודמת: עמוד ${nf(b.page)}</span></p>
   <div class="big" style="margin:18px 0"><label><span class="sub" style="display:block">עכשיו בעמוד</span><input name="page" type="number" inputmode="numeric" min="0" ${b.pages ? `max="${b.pages}"` : ''} value="${b.page}" required></label></div>
   <div class="row wrap" style="justify-content:center">${[5, 10, 20, 50].map(n => `<button type="button" class="btn s" data-act="bump" data-n="${n}">${n}+</button>`).join('')}</div>
   <div class="two">${fld('minutes', 'דקות קריאה (לא חובה)', minutes || '', 'type="number" inputmode="numeric" min="0"')}${fld('date', 'תאריך', today(), `type="date" max="${today()}" required`)}</div>
   <div class="row" style="margin-top:18px"><button class="btn p g">שמירה</button><button type="button" class="btn" data-act="finish" data-id="${id}" data-min="${minutes}">סיימתי את הספר</button></div></form>`);
  const i = $('[name=page]', $('#sheet')); i.focus(); i.select(); // מוכן להקלדה מיד
}
function finishSheet(id, minutes = 0, date = '') {
  const b = book(id), fin = date || (b.status === 'reading' ? atEnd(b) && lastDay(b) || today() : '');
  sheet('סיימתי!', `<form data-form="finish" data-id="${id}" data-min="${minutes}" data-r="${b.rating || 0}"><div style="width:130px;margin:6px auto 12px">${cover(b)}</div><p style="text-align:center"><b>${esc(b.title)}</b></p>
   ${starRow(b.rating)}
   ${genreForm(b)}${fld('finish', 'תאריך סיום', fin, `type="date" max="${today()}"`)}${b.status === 'reading' ? '' : `<div class="row between" style="margin-top:8px"><span class="sub">לא זוכר מתי? אפשר להשאיר ריק.</span><button type="button" class="btn s" data-act="settoday">היום</button></div>`}${minutes ? `<p class="sub" style="margin-top:8px">יירשמו גם ${count(minutes, 'דקת קריאה אחת', 'דקות קריאה')}.</p>` : ''}<label class="l">דעתי על הספר<textarea class="f" name="review">${esc(b.review)}</textarea></label><button class="btn p" style="width:100%;margin-top:18px">שמירה</button></form>`);
}
async function logRead(b, page, minutes, date) {
  const pages = Math.max(0, page - (b.page || 0));
  if (pages || minutes) await put('sessions', { id: uid(), bookId: b.id, date, pages, minutes, from: b.page || 0, to: page });
  return pages;
}
let tick;
const mmss = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return (h ? h + ':' : '') + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60); };
async function timerSheet(id) {
  if (S.set.timer && S.set.timer.bookId !== id) { toast('הטיימר כבר פועל לספר אחר'); id = S.set.timer.bookId; }
  if (!book(id)) { await saveSet({ timer: null }); return render(); }
  if (!S.set.timer) await saveSet({ timer: { bookId: id, start: Date.now() } });
  sheet('זמן קריאה', `<div class="timer"><p>${esc(book(id).title)}</p><div class="c num" id="clock">00:00</div></div><p class="sub" style="text-align:center;margin-bottom:16px">הטיימר ממשיך גם אם תסגור את האפליקציה.</p><div class="row"><button class="btn p g" data-act="timerstop" data-id="${id}">סיום ועדכון עמוד</button><button class="btn bad" data-act="timercancel">ביטול</button></div>`, { close: () => clearInterval(tick) });
  const f = () => { const c = $('#clock'); if (c && S.set.timer) c.textContent = mmss(Date.now() - S.set.timer.start); }; f(); tick = setInterval(f, 1000);
}
function quoteSheet(id, bookId) {
  const q = S.quotes.find(x => x.id === id) || { id: '', text: '', page: '', bookId: bookId || cur || '' };
  const bs = [...S.books].sort((a, b) => (a.status !== 'reading') - (b.status !== 'reading') || a.title.localeCompare(b.title, 'he'));
  sheet(id ? 'עריכת ציטוט' : 'ציטוט חדש', `<form data-form="quote" data-id="${q.id}"><label class="l">הציטוט<textarea class="f" name="text" required style="min-height:150px">${esc(q.text)}</textarea></label>
   <label class="l">ספר<select class="f" name="bookId"><option value="">${esc(!book(q.bookId) && q.bookTitle || 'ללא ספר')}</option>${bs.map(b => `<option value="${b.id}" ${b.id === q.bookId ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>${fld('page', 'עמוד', q.page, 'type="number" inputmode="numeric" min="0"')}
   <button class="btn p" style="width:100%;margin-top:18px">שמירה</button>${id ? `<button type="button" class="btn bad" style="width:100%" data-act="delquote" data-id="${id}">מחיקת הציטוט</button>` : ''}</form>`);
}

/* ---------- חיפוש ספרים (בלי AI) ---------- */
const LOOK = () => window.BOOKS_CONFIG?.lookupUrl || '';
async function getJSON(u, ms = 20000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
const isbnOf = s => { const d = String(s).replace(/[\s-]/g, ''); return /^(97[89]\d{10}|\d{9}[\dXx])$/.test(d) ? d : ''; };
async function srcEvrit(q) { if (!LOOK()) return []; return (await getJSON(LOOK() + '?q=' + encodeURIComponent(q))).books || []; }
// כריכות לספר מסוים. השרת מוודא את הסופר וסולח על הבדלי כתיב
async function srcCovers(b) { if (!LOOK()) return []; try { return (await getJSON(LOOK() + '?covers=' + encodeURIComponent([b.title, b.author].map(x => String(x || '').replace(/\|/g, ' ')).join('|')), 45000)).books || []; } catch { return []; } }
async function srcGoogle(q) {
  if (!S.set.gkey) return []; const i = isbnOf(q);
  const d = await getJSON(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(i ? 'isbn:' + i : q)}&maxResults=10&country=IL&key=${encodeURIComponent(S.set.gkey)}`);
  return (d.items || []).map(x => x.volumeInfo).filter(v => v?.title).map(v => ({ title: v.title + (v.subtitle ? ': ' + v.subtitle : ''), author: (v.authors || []).join(', '), pages: v.pageCount || 0, publisher: v.publisher || '', year: +(v.publishedDate || '').slice(0, 4) || 0, isbn: v.industryIdentifiers?.find(x => x.type === 'ISBN_13')?.identifier || i, cover: (v.imageLinks?.thumbnail || '').replace('http:', 'https:').replace('&edge=curl', ''), category: (v.categories || []).join(', '), source: 'Google Books' }));
}
async function srcOpen(q) {
  const i = isbnOf(q);
  if (i) {
    const v = Object.values(await getJSON(`https://openlibrary.org/api/books?bibkeys=ISBN:${i}&jscmd=data&format=json`))[0]; if (!v) return [];
    return [{ title: v.title, author: (v.authors || []).map(a => a.name).join(', '), pages: v.number_of_pages || 0, publisher: v.publishers?.[0]?.name || '', year: +(String(v.publish_date || '').match(/\d{4}/) || [0])[0], category: (v.subjects || []).slice(0, 12).map(x => x.name).join(', '), isbn: i, cover: v.cover?.large || v.cover?.medium || '', source: 'Open Library' }];
  }
  const d = await getJSON(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8&fields=title,author_name,cover_i,number_of_pages_median,first_publish_year,subject,editions,editions.title,editions.cover_i`);
  return (d.docs || []).map(x => { const e = x.editions?.docs?.[0] || {}, c = e.cover_i || x.cover_i; return { title: e.title || x.title, author: (x.author_name || []).slice(0, 2).join(', '), pages: x.number_of_pages_median || 0, year: x.first_publish_year || 0, category: (x.subject || []).slice(0, 12).join(', '), cover: c > 0 ? `https://covers.openlibrary.org/b/id/${c}-L.jpg` : '', source: 'Open Library' }; });
}
async function lookup(q) {
  const r = await Promise.allSettled([srcEvrit(q), srcGoogle(q), srcOpen(q)]);
  const seen = new Set(), out = r.flatMap(x => x.status === 'fulfilled' ? x.value : []).filter(b => { if (!b.title) return false; const k = norm(b.title) + '|' + b.source; if (seen.has(k)) return false; seen.add(k); return true; });
  const nq = norm(q), sc = b => { const t = norm(b.title); return (t === nq ? 5 : t && (t.includes(nq) || nq.includes(t)) ? 3 : 0) + (b.cover ? 1.5 : 0) + (b.pages ? 1 : 0) + (b.source === 'עברית' ? .5 : 0); };
  out.sort((a, b) => sc(b) - sc(a));
  // down: שרת החיפוש בעברית לא ענה, גם אם המקורות האחרים החזירו משהו
  return { list: out, down: r[0].status === 'rejected', failed: !out.length && r.some(x => x.status === 'rejected') };
}
async function shrink(blob) { // כריכה עד 600 פיקסלים, כדי שהגיבוי יישאר קטן
  const im = await createImageBitmap(blob, { imageOrientation: 'from-image' }), k = Math.min(1, 600 / im.width, 900 / im.height), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('image')), 'image/jpeg', .85));
}
async function fetchCover(url) {
  url = safeUrl(url); if (!url) return null;
  const via = [url]; if (LOOK() && /^https:\/\/(images\.e-vrit\.co\.il|indiebook\.co\.il|www\.booknet\.co\.il|books\.google\.com)\//.test(url)) via.unshift(LOOK() + '?img=' + encodeURIComponent(url));
  for (const u of via) try { const r = await fetch(u); if (r.ok) { const b = await r.blob(); if (b.size > 900) return await shrink(b); } } catch { /* מנסים את הדרך הבאה */ }
  return null;
}
const fromResult = r => ({ title: r.title, author: r.author || '', pages: int(r.pages), publisher: r.publisher || '', year: int(r.year), isbn: r.isbn || '', coverUrl: safeUrl(r.cover), ...guessGenres(r), pagesOk: int(r.pages) > 0 });
function saveCoverLater(id) { const b = book(id); if (b?.coverUrl && !b.cover) fetchCover(b.coverUrl).then(async c => { const n = book(id); if (c && n && !n.cover) { await put('books', { ...n, cover: c }); if ($('#sheet').hidden) render(); } }).catch(() => {}); }

let results = [], seq = 0, deb, addSt = '', addQ = '';
function addSheet(q = '', st = '') {
  addSt = st; addQ = q;
  sheet('הוספת ספר', `<div class="row"><input class="f" id="addq" type="search" placeholder="שם הספר, סופר, ISBN או קישור" aria-label="חיפוש ספר" value="${esc(q)}" enterkeyhint="search"><button class="btn p" style="padding:10px 14px" data-act="scan" aria-label="סריקת ברקוד">${ic('scan')}</button></div><div id="addr" aria-live="polite">${addHelp()}</div>`, { full: true, key: 'add', again: () => addSheet(addQ, addSt) });
  if (q) runSearch(q); else $('#addq').focus();
}
const manualBtn = `<button class="btn" style="width:100%;margin-top:16px" data-act="manual">הוספה ידנית</button>`;
const retryBtn = `<button class="btn p" style="width:100%" data-act="retry">ניסיון חוזר</button>`;
const addHelp = () => `<p class="note">מתחילים להקליד, והכריכה, הסופר ומספר העמודים מגיעים לבד. אפשר גם לסרוק את הברקוד בגב הספר, או לשתף לכאן דף ספר מ"עברית" או מ"אינדיבוק".</p>${manualBtn}`;
async function runSearch(q) {
  q = addQ = q.trim(); const my = ++seq, el = () => $('#addr'); if (!el()) return;
  if (q.length < 2) { el().innerHTML = addHelp(); return; }
  el().innerHTML = '<p class="sub" style="padding:22px 0;text-align:center">מחפש…</p>';
  const link = (q.match(/https?:\/\/\S+/) || [])[0]; let r;
  try { r = link ? { list: (await getJSON(LOOK() + '?url=' + encodeURIComponent(link))).books || [] } : await lookup(q); } catch (e) { r = { list: [], failed: e.message !== '400', link: e.message === '400' }; }
  if (my !== seq || !el()) return; results = r.list;
  el().innerHTML = results.map((b, i) => { const have = dup(b); return `<div class="res"><div class="cv">${cover(b, safeUrl(b.cover))}</div><div class="in"><div class="t">${esc(b.title)}</div><div class="sub">${[b.author, b.pages && nf(b.pages) + ' עמודים', b.source].filter(Boolean).map(esc).join(' · ')}</div>
     ${have ? `<button class="btn s" style="margin-top:10px" data-act="book" data-id="${have.id}">כבר במדף</button>` : `<div class="row wrap" style="gap:8px;margin-top:10px"><button class="btn s p" data-act="addr" data-i="${i}" data-st="reading">קורא עכשיו</button><button class="btn s" data-act="addr" data-i="${i}" data-st="later">לקרוא</button><button class="btn s" data-act="addr" data-i="${i}" data-st="done">קראתי</button></div>`}</div></div>`; }).join('') +
    (results.length ? r.down ? `<p class="note">החיפוש בחנויות הספרים בעברית לא עובד כרגע, ולכן התוצאות חלקיות.</p>${retryBtn}` : '' : `<p class="note" id="addmsg">${r.link ? 'לא הצלחתי לקרוא את הקישור. נתמכים דפי ספר מ"עברית" ומ"אינדיבוק". אפשר לחפש לפי שם.' : r.failed ? navigator.onLine === false ? 'אין חיבור לרשת. אפשר לנסות שוב כשיחזור, או להוסיף את הספר ידנית.' : 'יש תקלה בשרת החיפוש, ולכן אי אפשר לדעת אם הספר נמצא במאגרים. אפשר לנסות שוב בעוד רגע, או להוסיף ידנית.' : isbnOf(q) ? 'הברקוד הזה לא נמצא במאגרים. חיפוש לפי שם הספר בדרך כלל עובד.' : 'לא נמצא ספר כזה. אפשר לנסות רק את שם הספר, בלי הסופר.'}</p>${r.failed ? retryBtn : ''}`) + manualBtn;
}
async function addResult(i, st) {
  const r = results[i], b = newBook({ ...fromResult(r), status: st, start: st === 'reading' ? today() : '', touched: new Date().toISOString() });
  if (st === 'done') b.page = b.pages;
  await put('books', b); saveCoverLater(b.id); navigator.storage?.persist?.();
  if (st === 'reading') { cur = b.id; tab = 'home'; }
  if (st === 'done') finishSheet(b.id); else genreSheet(b.id);
  toast('נוסף למדף: ' + b.title);
}

/* ---------- סריקת ברקוד ---------- */
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
async function scan() {
  let stop = false, stream, zx;
  sheet('סריקת ברקוד', '<video id="vid" playsinline muted></video><p class="sub" id="scanmsg" style="text-align:center;margin-top:12px">כוון את המצלמה לברקוד שבגב הספר.</p>', { full: true, close: () => { stop = true; zx?.reset(); stream?.getTracks().forEach(t => t.stop()); } });
  const v = $('#vid'), hit = c => { if (stop || !isbnOf(c)) return false; navigator.vibrate?.(60); addSheet(c); return true; };
  try {
    const cam = { video: { facingMode: 'environment', width: { ideal: 1280 } } };
    const native = 'BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('ean_13');
    if (native) {
      stream = await navigator.mediaDevices.getUserMedia(cam); if (stop) return stream.getTracks().forEach(t => t.stop());
      v.srcObject = stream; await v.play(); const d = new BarcodeDetector({ formats: ['ean_13'] });
      while (!stop) { for (const c of await d.detect(v).catch(() => [])) if (hit(c.rawValue)) return; await new Promise(r => setTimeout(r, 180)); }
    } else { if (!window.ZXing) await script('lib/zxing.min.js'); if (stop) return; zx = new ZXing.BrowserMultiFormatReader(); await zx.decodeFromConstraints(cam, v, r => r && hit(r.getText())); }
  } catch (e) { const m = $('#scanmsg'); if (m) { m.className = 'err'; m.textContent = e.name === 'NotAllowedError' ? 'אין הרשאה למצלמה. אפשר לאשר אותה בהגדרות האתר בדפדפן, או להקליד את מספר ה-ISBN.' : 'המצלמה לא נפתחה. אפשר להקליד את מספר ה-ISBN בשדה החיפוש.'; } }
}

/* ---------- כריכות ---------- */
let coverFor = null;
function pickFile(accept, cb, multi) { const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = !!multi; i.onchange = () => i.files.length && cb([...i.files]); i.click(); }
async function coverSheet(id) {
  const b = book(id); coverFor = id;
  sheet('כריכה', `<div class="row wrap"><button class="btn p g" data-act="coverfile">${ic('img')}מהגלריה או מהמצלמה</button><button class="btn" data-act="book" data-id="${id}">חזרה</button></div><div id="cvs"><p class="sub" style="padding:20px 0">מחפש כריכות ל"${esc(b.title)}"…</p></div>`, { full: true });
  const [near, r] = await Promise.all([srcCovers(b), lookup(b.title).catch(() => ({ list: [], failed: true }))]); if (coverFor !== id || !$('#cvs')) return;
  results = [...near, ...r.list].filter((x, i, a) => x.cover && a.findIndex(y => y.cover === x.cover) === i);
  $('#cvs').innerHTML = results.length ? `<h2>כריכות שמצאתי</h2><div class="picks">${results.slice(0, 12).map((x, i) => `<button data-act="usecover" data-i="${i}">${cover(x, safeUrl(x.cover))}<span class="sub">${esc(x.title)}</span></button>`).join('')}</div>` : r.failed || r.down ? '<p class="note">יש תקלה בחיפוש כרגע. אפשר לנסות שוב בעוד רגע, לצלם את הספר או לבחור תמונה.</p>' : '<p class="note">לא נמצאו כריכות. אפשר לצלם את הספר או לבחור תמונה.</p>';
}
async function setCover(id, blob) { try { const c = await shrink(blob); await put('books', { ...book(id), cover: c, coverTemp: false }); return true; } catch { toast('הקובץ הזה הוא לא תמונה שאפשר לקרוא'); return false; } }

/* ---------- השלמה אוטומטית אחרי ייבוא ---------- */
const lacks = () => S.books.filter(b => (!b.cover && !b.coverUrl) || b.coverTemp || !b.pages || !b.author);
async function fillSheet() {
  const l = lacks(); if (!l.length && !(J && !J.done)) { toast('לכל הספרים יש כריכה ומספר עמודים'); return; }
  await startJob('fill', l.map(b => b.id)); jobSheet();
}
// ספר אחד. found=false כשאף מקור לא ענה, ואז כדאי לנסות שוב
async function fillOne(x0) {
  let ok = false;
  const r = { list: [] }, t = norm(x0.title), near = await srcCovers(x0);
  if (!near.length || !x0.pages || !x0.author) r.list = (await lookup(x0.title).catch(() => r)).list;
  // ממלאים לבד רק כשהשם זהה והסופר מתאים. כל השאר נשאר לבחירה ידנית
  const same = r.list.filter(x => norm(x.title) === t && x.author), one = new Set(same.filter(x => /[\u05d0-\u05ea]/.test(x.author)).map(x => norm(x.author)));
  // בלי סופר: רק כשיש תוצאה אחת ברורה לשם של שתי מילים ומעלה
  const m = x0.author ? same.filter(x => sameAuthor(x.author, x0.author)) : one.size === 1 && t.includes(' ') ? same.filter(x => norm(x.author) === [...one][0]) : [], cvs = [...near, ...m.filter(x => x.cover)].slice(0, 5), pg = m.find(x => x.pages);
  const b = book(x0.id); if (!b) return {};
  const n = { ...b }; if (cvs.length && (b.coverTemp || !b.cover && !b.coverUrl)) { let c = null, cv; for (cv of cvs) if (c = await fetchCover(cv.cover)) break; if (c || !b.cover) { n.coverUrl = safeUrl((c ? cv : cvs[0]).cover); n.cover = c; n.coverTemp = false; } } if (!b.author && (m[0] || near[0])) n.author = (m[0] || near[0]).author; if (!b.genre && m.length) Object.assign(n, m.map(guessGenres).find(g => g.genre) || {}); if (pg && !b.pages) { n.pages = int(pg.pages); if (b.status === 'done') n.page = n.pages; }
  if (n.coverUrl !== b.coverUrl || n.pages !== b.pages || n.author !== b.author || (n.genre || '') !== (b.genre || '')) { await put('books', { ...book(b.id), author: n.author, genre: n.genre || '', genres: n.genres || [], coverUrl: n.coverUrl, cover: n.cover, coverTemp: n.coverTemp, pages: n.pages, page: n.page }); ok = true; }
  return { ok, left: n.coverTemp || !n.cover && !n.coverUrl, found: near.length + r.list.length > 0 };
}

/* ---------- מספרי עמודים מהספרייה הלאומית ----------
   בייבוא מקובץ מספר העמודים חושב מיומן הקריאה, והיומן לא תמיד מלא. pagesOk מסמן ספר שכבר נבדק או תוקן ידנית */
const logged = id => S.sessions.reduce((a, s) => a + (s.bookId === id ? s.pages : 0), 0);
const unchecked = () => S.books.filter(b => !b.pagesOk);
let pagesRun = null;
async function pagesSheet() {
  const l = unchecked(); if (J?.type === 'pages') return jobSheet(); if (!l.length) return toast('כל מספרי העמודים כבר נבדקו');
  await startJob('pages', l.map(b => b.id)); jobSheet();
}
async function pagesBatch(l) {
  const one = b => { const reads = Math.max(1, readsOf(b).length); return [b.title, b.author, b.status === 'done' || !b.pages ? Math.round(logged(b.id) / reads) : b.pages].map(x => String(x).replace(/[|\n]/g, ' ')).join('|'); };
  const res = (await getJSON(LOOK() + '?pages=' + encodeURIComponent(l.map(one).join('\n')), 60000)).results || [];
  return l.map((b, k) => { const x = res[k]; return !x || x.error ? {} : { id: b.id, was: b.pages, log: logged(b.id), now: int(x.pages), all: x.all || [], year: x.year }; });
}
function pagesReview(run) {
  const R = run.rows, n = f => R.filter(f), dif = n(x => x.now && x.now !== x.was);
  // פחות עמודים ממה שנרשם ביומן: אולי מהדורה אחרת, לכן לא מסומן מראש
  for (const x of dif) x.on ??= x.now >= x.was * .94;
  dif.sort((a, b) => a.on - b.on || Math.abs(b.now - b.was) - Math.abs(a.now - a.was)); run.dif = dif;
  const same = n(x => x.now && x.now === x.was).length, none = n(x => !x.now);
  if (!R.length) return void sheet('בדיקת מספרי עמודים', '<p class="note err">הבדיקה לא הצליחה. כדאי לבדוק את החיבור לרשת ולנסות שוב.</p><button class="btn" style="width:100%" data-act="close">סגירה</button>');
  sheet('מה מצאתי', `<div class="tiles"><div class="card"><b class="num">${nf(dif.length)}</b><span class="sub">עם מספר שונה</span></div><div class="card"><b class="num">${nf(same)}</b><span class="sub">כבר נכונים</span></div></div>
   <p class="note">אפשר להוריד סימון מספר שלא נראה נכון. ספר שהקטלוג נותן לו פחות עמודים ממה שרשמת מופיע ראשון, בלי סימון.${run.bad ? ` ${count(run.bad, 'ספר אחד לא נבדק', 'ספרים לא נבדקו')} בגלל תקלה, ואפשר להריץ שוב.` : ''}</p>
   ${dif.length ? `<button class="btn p" style="width:100%" data-act="pagesgo">עדכון <span id="pn">${dif.filter(x => x.on).length}</span> ספרים</button>` : `<button class="btn p" style="width:100%" data-act="pagesgo">סיום</button>`}
   <div class="list" style="margin-top:14px">${dif.map((x, i) => `<label class="li"><input type="checkbox" data-pg="${i}" ${x.on ? 'checked' : ''} style="width:24px;height:24px;flex:none;accent-color:var(--v2)"><span style="flex:1;min-width:0"><b>${esc(book(x.id)?.title)}</b><br><span class="sub">${esc(book(x.id)?.author)}${x.year ? ' · מהדורת ' + x.year : ''}</span></span><span class="num" style="text-align:end"><span class="sub">${x.was ? nf(x.was) : 'חסר'}</span> ← <b>${nf(x.now)}</b></span></label>`).join('')}</div>
   ${none.length ? `<h2>לא נמצאו בקטלוג (${none.length})</h2><p class="sub">המספר הקיים נשאר. אפשר לתקן אותו בעריכת הספר.</p><div class="list">${none.map(x => `<div class="row between" style="min-height:44px;border-bottom:1px solid var(--line)"><span>${esc(book(x.id)?.title)}</span><span class="sub num">${x.was ? nf(x.was) : 'חסר'}</span></div>`).join('')}</div>` : ''}`, { full: true });
}
async function pagesSave() {
  const run = pagesRun, set = new Map(run.dif.filter(x => x.on).map(x => [x.id, x.now])), ch = [];
  for (const x of run.rows) { const b = book(x.id); if (!b) continue; const p = set.get(x.id); if (p) ch.push({ ...b, pages: p, page: b.status === 'done' ? p : Math.min(b.page, p), pagesOk: true }); else if (x.now) ch.push({ ...b, pagesOk: true }); }
  await tx('books', 'readwrite', t => { ch.forEach(b => t.objectStore('books').put(b)); }); await load(); pagesRun = null; if (J?.type === 'pages') await clearJob(); closeSheet(); toast(set.size ? `עודכנו ${count(set.size, 'ספר אחד', 'ספרים')}` : 'נשמר');
  const n = S.books.filter(b => b.coverTemp || !b.cover && !b.coverUrl).length;
  if (n) setTimeout(() => { if ($('#sheet').hidden) sheet('להשלים גם כריכות?', `<p>ל-${count(n, 'ספר אחד', 'ספרים')} אין כריכה סופית. החיפוש בודק את "עברית", "אינדיבוק" ו"צומת ספרים", וסולח על הבדלי כתיב.</p><button class="btn p" style="width:100%;margin-top:16px" data-act="fill">חיפוש כריכות</button><button class="btn" style="width:100%;margin-top:10px" data-act="close">אחר כך, דרך ההגדרות</button>`); }, 600);
}

/* ---------- ייבוא ---------- */
const FIELDS = {
  title: ['שם הספר', 'title booktitle bookname book name שםהספר שם כותרת ספר'], author: ['סופר', 'author authors authorname bookauthor writer סופר מחבר שםהסופר'],
  pages: ['סה"כ עמודים', 'pages totalpages pagecount numberofpages noofpages totalpage bookpages numpages מספרעמודים עמודים'], page: ['עמוד נוכחי', 'currentpage pagesread pageread progress currentprogress readpages עמודנוכחי'],
  start: ['תאריך התחלה', 'startdate datestarted startedon started start startedat startreading תאריךהתחלה'], finish: ['תאריך סיום', 'finishdate finisheddate enddate datefinished completedon completed completiondate completeddate dateread finishedon finished finishedat end lastdateread datesread תאריךסיום'],
  status: ['מצב', 'status readstatus bookstatus shelf exclusiveshelf list readingstatus state category מצב סטטוס'], rating: ['דירוג', 'rating myrating stars starrating userrating bookrating דירוג'], review: ['ביקורת', 'review myreview notes note comment comments ביקורת הערות'],
  isbn: ['ISBN', 'isbn isbn13 isbn10'], cover: ['קישור לכריכה', 'cover coverurl image imageurl thumbnail bookcover coverimage imagelink coverlink photourl כריכה'], publisher: ['הוצאה', 'publisher הוצאה'], year: ['שנת הוצאה', 'year publishyear yearpublished originalpublicationyear publishedyear'], genre: ["ז'אנר", 'genre genres זאנר'], tags: ['תגיות', 'tags bookshelves categories תגיות'], added: ['תאריך הוספה', 'dateadded added addedon createdat created']
};
const LOGF = { title: FIELDS.title, date: ['תאריך', 'date day readingdate logdate sessiondate תאריך'], pages: ['עמודים שנקראו', 'pagesread pages pageread readpages noofpages numberofpages עמודים'], minutes: ['דקות', 'minutes time timeread duration readingtime timespent minutesread timeinminutes timemins דקות זמן'], from: ['מעמוד', 'from startpage frompage'], to: ['עד עמוד', 'to endpage topage currentpage'] };
const key = s => String(s ?? '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9\u05D0-\u05EA]/g, '');
const guess = (head, F) => { const m = {}, used = new Set(); for (const [f, [, names]] of Object.entries(F)) { for (const n of names.split(' ')) { const i = head.findIndex((h, i) => !used.has(i) && key(h) === n); if (i >= 0) { m[f] = i; used.add(i); break; } } } return m; };
function analyse(name, rows) {
  rows = rows.filter(r => r.some(c => c !== '' && c != null)); let hi = -1, best = 0;
  rows.slice(0, 12).forEach((r, i) => { const n = Math.max(Object.keys(guess(r, FIELDS)).length, Object.keys(guess(r, LOGF)).length); if (n > best) { best = n; hi = i; } });
  if (hi < 0) hi = 0;
  const head = (rows[hi] || []).map(String), body = rows.slice(hi + 1), bm = guess(head, FIELDS), lm = guess(head, LOGF);
  const isLog = lm.date != null && (lm.pages != null || lm.minutes != null || lm.to != null) && bm.author == null && bm.finish == null || /log|session|יומן/i.test(name) && lm.date != null;
  return { name, head, body, kind: !body.length ? 'skip' : isLog ? 'logs' : bm.title != null ? 'books' : 'skip', maps: { books: bm, logs: lm } };
}
const M3 = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function dateOrder(vals) { let d = 0, m = 0; for (const v of vals) { const x = String(v).match(/^\s*(\d{1,2})[./-](\d{1,2})[./-]\d{2,4}/); if (x) { if (+x[1] > 12) d++; if (+x[2] > 12) m++; } } return m > d ? 'mdy' : 'dmy'; }
function toDate(v, ord = 'dmy') {
  if (v == null || v === '') return ''; const good = (y, m, d) => { if (y < 100) y += 2000; const t = new Date(y, m - 1, d); return y > 1900 && y < 2100 && t.getMonth() === m - 1 && t.getDate() === d ? iso(t) : ''; };
  const n = typeof v === 'number' ? v : /^\d+(\.\d+)?$/.test(String(v).trim()) ? +v : NaN;
  if (!isNaN(n)) { if (n > 1e11) return iso(new Date(n)); if (n > 1e9) return iso(new Date(n * 1000)); if (n > 15000 && n < 80000) { const t = new Date(Math.floor(n - 25569) * 864e5); return good(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); } return ''; }
  const s = String(v).trim(); let x;
  if ((x = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return good(+x[1], +x[2], +x[3]);
  if ((x = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) return ord === 'mdy' ? good(+x[3], +x[1], +x[2]) : good(+x[3], +x[2], +x[1]);
  if ((x = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*\.?,?[\s-]+(\d{2,4})/i))) return good(+x[3], M3.indexOf(x[2].toLowerCase()) + 1, +x[1]);
  if ((x = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i))) return good(+x[3], M3.indexOf(x[1].toLowerCase()) + 1, +x[2]);
  return '';
}
function toMinutes(v) { if (v == null || v === '') return 0; if (typeof v === 'number') return v > 0 && v < 1 ? Math.round(v * 1440) : int(v); const s = String(v); let x = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/); if (x) return x[3] != null ? +x[1] * 60 + +x[2] : +x[1] * 60 + +x[2]; const h = +(s.match(/([\d.]+)\s*h/i) || [0, 0])[1], m = +(s.match(/([\d.]+)\s*m/i) || [0, 0])[1]; return Math.round(h * 60 + m) || int(parseFloat(s)); }
const stOf = v => { const s = key(v); if (!s) return ''; if (/didnotfinish|dnf|abandon|dropped|gaveup|ננטש/.test(s)) return 'dropped'; if (/toread|later|tbr|want|wish|unread|notstarted|לקרוא/.test(s)) return 'later'; if (/reading|current|inprogress|ongoing|בקריאה/.test(s)) return 'reading'; if (/finish|complete|done|^read$|already|נקרא|קראתי|הסתיים/.test(s)) return 'done'; return ''; };
let imp = null;
async function readImport(files) {
  try {
    if (files.length === 1 && /\.json(\.txt)?$/i.test(files[0].name)) return await restore(files[0]);
    if (!window.XLSX) await script('lib/xlsx.core.min.js'); imp = { sheets: [], def: 'done' };
    for (const f of files) {
      const buf = await f.arrayBuffer(), wb = /\.csv$/i.test(f.name) ? XLSX.read(new TextDecoder().decode(buf).replace(/^\uFEFF/, ''), { type: 'string', raw: true }) : XLSX.read(buf, { type: 'array' });
      for (const n of wb.SheetNames) imp.sheets.push(analyse((/\.csv$/i.test(f.name) ? f.name : n), XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' })));
    }
    importReview();
  } catch (e) { console.error(e); importSheet('לא הצלחתי לקרוא את הקובץ. נתמכים קובצי XLS, XLSX ו-CSV, וקובץ גיבוי של המדף שלי.'); }
}
function importSheet(err = '') {
  sheet('ייבוא ספרים', `${err ? `<p class="note err">${err}</p>` : ''}<p><b>איך מביאים את הספרים לכאן</b></p><ol style="padding-inline-start:22px;margin:8px 0 14px"><li>מייצאים את הספרים מאפליקציית הקריאה שלך לקובץ אקסל או CSV. האפשרות נמצאת בדרך כלל בהגדרות, תחת "ייצוא" או Export.</li><li>אם יש גם קובץ של יומן קריאה, מייצאים גם אותו.</li><li>חוזרים לכאן ובוחרים את כל הקבצים יחד.</li></ol>
   <button class="btn p" style="width:100%" data-act="importfile">${ic('down')}בחירת קבצים</button><p class="note">לפני השמירה תראה מה זוהה. ספר שכבר נמצא במדף לא יוכפל.</p><p class="sub">אפשר לבחור כאן גם קובץ גיבוי של המדף שלי.</p>`);
}
function importRows() {
  const books = [], logs = [];
  for (const s of imp.sheets) {
    if (s.kind === 'skip') continue; const m = s.maps[s.kind], g = (r, f) => m[f] == null ? '' : r[m[f]] ?? '', ords = {};
    for (const f of ['start', 'finish', 'added', 'date']) if (m[f] != null) ords[f] = dateOrder(s.body.map(r => r[m[f]]));
    for (const r of s.body) {
      const title = String(g(r, 'title')).trim();
      if (s.kind === 'logs') { const date = toDate(g(r, 'date'), ords.date), from = int(g(r, 'from')), to = int(g(r, 'to')), pages = int(g(r, 'pages')) || (from && to ? Math.max(0, to - from) : 0), minutes = toMinutes(g(r, 'minutes')); if (date && (pages || minutes)) logs.push({ title, date, pages, minutes, from, to }); continue; }
      if (!title) continue;
      const pages = int(g(r, 'pages')), page = int(g(r, 'page')), start = toDate(g(r, 'start'), ords.start), finish = toDate(g(r, 'finish'), ords.finish);
      const status = stOf(g(r, 'status')) || stOf(s.name) || (finish || (pages && page >= pages) ? 'done' : page || start ? 'reading' : imp.def);
      books.push(newBook({ title, author: String(g(r, 'author')).trim(), pages, page: status === 'done' ? pages : page, start, finish, status, rating: half(parseFloat(g(r, 'rating'))), review: String(g(r, 'review')), isbn: isbnOf(String(g(r, 'isbn')).replace(/[="]/g, '')), coverUrl: safeUrl(String(g(r, 'cover')).replace(/^http:/, 'https:')), publisher: String(g(r, 'publisher')), year: int(g(r, 'year')), tags: String(g(r, 'tags')), genre: String(g(r, 'genre')).trim(), added: toDate(g(r, 'added'), ords.added) || start || finish || today() }));
    }
  }
  return { books, logs };
}
function importReview() {
  const { books, logs } = importRows(), n = f => books.filter(f).length, cell = (b, f) => esc(b[f] || '');
  sheet('בדיקה לפני ייבוא', `<div class="tiles"><div class="card"><b>${nf(books.length)}</b><span class="sub">ספרים</span></div><div class="card"><b>${nf(logs.length)}</b><span class="sub">רישומי קריאה</span></div></div>
   <p class="sub" style="margin:12px 0">${[`${n(b => b.author)} עם סופר`, `${n(b => b.pages)} עם מספר עמודים`, `${n(b => b.finish)} עם תאריך סיום`, `${n(b => b.coverUrl)} עם כריכה`].join(' · ')}</p>
   ${books.length ? `<div class="scroll"><table><tr><th>שם</th><th>סופר</th><th>עמ'</th><th>סיום</th><th>מצב</th></tr>${books.slice(0, 5).map(b => `<tr><td>${cell(b, 'title')}</td><td>${cell(b, 'author')}</td><td>${b.pages || ''}</td><td>${fmt(b.finish)}</td><td>${STAT[b.status]}</td></tr>`).join('')}</table></div>` : '<p class="note err">לא זוהו ספרים. אפשר לשייך את העמודות ידנית כאן למטה.</p>'}
   <button class="btn p" style="width:100%;margin-top:16px" data-act="importgo" ${books.length || logs.length ? '' : 'disabled'}>ייבוא</button>
   <label class="l">ספר בלי מצב ובלי תאריכים הוא<select class="f" id="impdef">${[['done', 'ספר שקראתי'], ['later', 'ספר לקריאה בהמשך']].map(([v, l]) => `<option value="${v}" ${imp.def === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   <h2>שיוך עמודות</h2>${imp.sheets.map((s, i) => `<details class="card" style="margin-bottom:12px" ${s.kind === 'skip' && !books.length || s.open ? 'open' : ''}><summary style="min-height:32px">${esc(s.name)} · ${{ books: 'ספרים', logs: 'יומן קריאה', skip: 'לא מיובא' }[s.kind]} · ${nf(s.body.length)} שורות</summary><label class="l">מה יש כאן<select class="f" data-map="${i}" data-f="kind">${[['books', 'ספרים'], ['logs', 'יומן קריאה'], ['skip', 'לא לייבא']].map(([v, l]) => `<option value="${v}" ${s.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
     ${s.kind === 'skip' ? '' : `<div class="two">${Object.entries(s.kind === 'logs' ? LOGF : FIELDS).map(([f, [l]]) => `<label class="l">${f === 'pages' && s.kind === 'logs' ? 'עמודים שנקראו' : l}<select class="f" data-map="${i}" data-f="${f}"><option value="">אין</option>${s.head.map((h, c) => `<option value="${c}" ${s.maps[s.kind][f] === c ? 'selected' : ''}>${esc(h || 'עמודה ' + (c + 1))}</option>`).join('')}</select></label>`).join('')}</div>`}</details>`).join('')}`, { full: true });
}
async function importGo() {
  const { books, logs } = importRows(); let add = 0, upd = 0, nl = 0; const nb = [], ns = [], pool = [...S.books], inFile = new Set();
  for (const b of books) {
    const old = pool.find(x => norm(x.title) === norm(b.title) && (!norm(x.author) || !norm(b.author) || sameAuthor(x.author, b.author)));
    // אותו ספר פעמיים באותו קובץ, עם תאריכי סיום שונים: קריאה נוספת
    if (old && inFile.has(old) && b.status === 'done' && b.finish) { if (!readsOf(old).some(x => x.finish === b.finish)) { old.reads = [...(old.reads || []), pastRead(b)]; if (!nb.includes(old)) { nb.push(old); upd++; } } continue; }
    if (old) { inFile.add(old); let ch = false; for (const f of ['author', 'pages', 'start', 'finish', 'rating', 'review', 'isbn', 'coverUrl', 'publisher', 'year', 'tags', 'genre']) if (!old[f] && b[f]) { old[f] = b[f]; ch = true; } if (ch && !nb.includes(old)) { nb.push(old); upd++; } }
    else { pool.push(b); inFile.add(b); nb.push(b); add++; }
  }
  const byT = new Map(pool.map(b => [norm(b.title), b.id])), seen = new Map(); S.sessions.forEach(s => { const k = [s.bookId, s.date, s.pages, s.minutes].join('|'); seen.set(k, (seen.get(k) || 0) + 1); });
  for (const l of logs) { const s = { id: uid(), bookId: byT.get(norm(l.title)) || '', date: l.date, pages: l.pages, minutes: l.minutes, from: l.from, to: l.to }, k = [s.bookId, s.date, s.pages, s.minutes].join('|'); if (seen.get(k)) { seen.set(k, seen.get(k) - 1); continue; } ns.push(s); nl++; }
  await tx(['books', 'sessions'], 'readwrite', t => { nb.forEach(b => t.objectStore('books').put(b)); ns.forEach(s => t.objectStore('sessions').put(s)); });
  await load(); navigator.storage?.persist?.(); imp = null; S.books.filter(b => b.coverUrl && !b.cover).slice(0, 400).reduce((p, b) => p.then(() => fetchCover(b.coverUrl)).then(c => c && book(b.id) && put('books', { ...book(b.id), cover: c })).catch(() => {}), Promise.resolve());
  const miss = lacks().length; tab = 'lib'; lib.st = 'done'; render();
  sheet('הייבוא הסתיים', `<p>${count(add, 'ספר אחד נוסף', 'ספרים נוספו')}${upd ? `, ${count(upd, 'ספר אחד עודכן', 'ספרים עודכנו')}` : ''}, ונוספו ${nf(nl)} רישומי קריאה.</p>${miss ? `<p class="note">ל-${count(miss, 'ספר אחד', 'ספרים')} חסרים כריכה או מספר עמודים. אפשר להשלים אותם אוטומטית.</p><button class="btn p" style="width:100%" data-act="fill">השלמת כריכות ועמודים</button>` : ''}<button class="btn" style="width:100%;margin-top:10px" data-act="shut">למדף שלי</button>`);
}

/* ---------- גיבוי ---------- */
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const unb64 = s => { const m = /^data:(image\/[a-z+.-]+);base64,(.*)$/.exec(s || ''); if (!m) return null; const x = atob(m[2]), a = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) a[i] = x.charCodeAt(i); return new Blob([a], { type: m[1] }); };
let backupFile = null;
async function backup() {
  toast('מכין גיבוי…'); const books = []; for (const b of S.books) books.push({ ...b, cover: b.cover ? await b64(b.cover) : null });
  const { gkey, timer, ...set } = S.set; // מפתח אישי לא נכנס לקובץ הגיבוי
  backupFile = new File([JSON.stringify({ app: 'my-shelf', v: 1, at: new Date().toISOString(), books, sessions: S.sessions, quotes: S.quotes, set })], `my-shelf-${today()}.json`, { type: 'application/json' });
  sheet('גיבוי', `<p>הקובץ מוכן: ${count(books.length, 'ספר אחד', 'ספרים')} עם הכריכות, ${nf(S.sessions.length)} רישומי קריאה ו-${nf(S.quotes.length)} ציטוטים.</p><p class="sub" style="margin:8px 0 16px">כדאי לשמור אותו מחוץ לטלפון. הקובץ לא מוצפן, אז עדיף מקום פרטי.</p><button class="btn p" style="width:100%" data-act="backupshare">${ic('share')}שמירה ב-Google Drive</button><button class="btn" style="width:100%;margin-top:10px" data-act="backupsave">${ic('down')}הורדה לטלפון</button>`);
}
function download(f) { if (NA) { naB64(f).then(b => { if (!NA.download(f.name, f.type || 'application/octet-stream', b)) toast('השמירה לא הצליחה'); }); return; } const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
async function restore(file, cloud = false) {
  let d; try { d = JSON.parse(await file.text()); if (d.app !== 'my-shelf' || !Array.isArray(d.books)) throw 0; } catch { return importSheet('הקובץ הזה הוא לא גיבוי של המדף שלי.'); }
  if (S.books.length && !await ask(`בקובץ יש ${nf(d.books.length)} ספרים. ספרים שכבר נמצאים בטלפון יוחלפו בגרסה מהקובץ, ושינויים שעשית בהם יימחקו.`, { title: cloud ? 'לשחזר מהגיבוי?' : 'לשחזר מהקובץ?', ok: 'שחזור', bad: true })) { if (cloud) closeSheet(); return false; }
  const ok = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x.id === 'string' && /^[a-z0-9]+$/i.test(x.id));
  await tx(['books', 'sessions', 'quotes'], 'readwrite', t => {
    ok(d.books).forEach(b => t.objectStore('books').put({ ...newBook({}), ...b, title: String(b.title || ''), author: String(b.author || ''), pages: int(b.pages), page: int(b.page), rating: half(b.rating), status: STAT[b.status] ? b.status : 'later', genre: String(b.genre || ''), genres: (Array.isArray(b.genres) ? b.genres : []).map(String), tags: String(b.tags || ''), finish: String(b.finish || ''), start: String(b.start || ''), reads: (Array.isArray(b.reads) ? b.reads : []).filter(Boolean).map(r => ({ start: String(r.start || ''), finish: String(r.finish || ''), rating: half(r.rating) })), cover: unb64(b.cover) }));
    ok(d.sessions).forEach(s => t.objectStore('sessions').put({ ...s, bookId: String(s.bookId || ''), date: String(s.date || today()), pages: int(s.pages), minutes: int(s.minutes) })); ok(d.quotes).forEach(q => t.objectStore('quotes').put({ ...q, text: String(q.text || ''), page: int(q.page) || '', date: String(q.date || today()) }));
  });
  const s = d.set; if (s && !S.books.length) await saveSet({ goalType: s.goalType === 'minutes' ? 'minutes' : 'pages', goalDay: int(s.goalDay) || 20, goalYear: int(s.goalYear) || 12 }); await load(); closeSheet(); toast('הגיבוי שוחזר'); if (!cloud && d.books.some(b => b.coverTemp)) fillPrompt();
}
const fillPrompt = () => setTimeout(() => { if (!C.code) { afterImport = true; if (offerCloud()) return; afterImport = false; } showFill(); }, 400);
const showFill = () => { const n = lacks().length; if (n) sheet('הספרים יובאו', `<p>${count(n, 'ספר אחד', 'ספרים')} עם כריכה זמנית או פרט חסר. אפשר להשלים אוטומטית מ"עברית" ומ"אינדיבוק". זה לוקח כמה דקות.</p><button class="btn p" style="width:100%;margin-top:16px" data-act="fill">השלמת כריכות ופרטים</button><button class="btn" style="width:100%;margin-top:10px" data-act="close">אחר כך</button>`); };
function exportCsv() {
  const q = v => { v = Array.isArray(v) ? v.join('; ') : String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, H = { title: 'Title', author: 'Author', pages: 'Total Pages', page: 'Current Page', status: 'Status', start: 'Start Date', finish: 'Finish Date', rating: 'Rating', genre: 'Genre', genres: 'More Genres', review: 'Review', isbn: 'ISBN', publisher: 'Publisher', tags: 'Tags', coverUrl: 'Cover URL' };
  download(new File(['\uFEFF' + [Object.values(H).map(q).join(','), ...S.books.flatMap(b => b.status === 'done' ? readsOf(b) : [...readsOf(b), b]).map(b => Object.keys(H).map(k => q(b[k])).join(','))].join('\r\n')], `my-books-${today()}.csv`, { type: 'text/csv' }));
}
function settings() {
  const s = S.set;
  sheet('הגדרות', `${installed() ? '' : installCard()}<form data-form="settings"><div class="two"><label class="l">יעד יומי<input class="f" name="goalDay" type="number" inputmode="numeric" min="1" value="${s.goalDay}" required></label><label class="l">נמדד ב<select class="f" name="goalType"><option value="pages">עמודים</option><option value="minutes" ${s.goalType === 'minutes' ? 'selected' : ''}>דקות</option></select></label>
   <label class="l">יעד ספרים לשנה<input class="f" name="goalYear" type="number" inputmode="numeric" min="1" value="${s.goalYear}" required></label><label class="l">מראה<select class="f" name="theme">${[['auto', 'כמו בטלפון'], ['light', 'בהיר'], ['dark', 'כהה']].map(([v, l]) => `<option value="${v}" ${s.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
   <details><summary>חיבור ל-Google Books</summary><label class="l">מפתח Google Books (לא חובה)<input class="f" name="gkey" dir="ltr" autocomplete="off" value="${esc(s.gkey)}"></label><p class="sub">מפתח חינמי מ-Google Cloud משפר את הסריקה ומוסיף ספרים באנגלית. הוא נשמר רק בטלפון הזה.</p></details>
   <button class="btn p" style="width:100%;margin-top:16px">שמירה</button></form>
   ${DEMO ? '<h2>מצב דוגמה</h2><p class="sub">הספרים כאן הם להמחשה בלבד. השינויים שתעשה יימחקו ביציאה.</p><button class="btn" style="width:100%;margin-top:14px" data-act="demoexit">יציאה מהדוגמה</button>' : `<h2>הנתונים שלי</h2><div class="card list"><button class="li" data-act="cloud">${ic('cloud')}<span>גיבוי אוטומטי לענן<br><span class="sub" id="cst">${cloudLine()}</span></span></button><button class="li" data-act="health">${ic('phone')}<span>בדיקת אחסון<br><span class="sub">האם הדפדפן שומר על הספרים</span></span></button><button class="li" data-act="import">${ic('down')}ייבוא מקובץ או מגיבוי</button><button class="li" data-act="fill">${ic('img')}השלמת כריכות ועמודים חסרים</button><button class="li" data-act="pages">${ic('stats')}<span>בדיקת מספרי עמודים<br><span class="sub">${unchecked().length ? count(unchecked().length, 'ספר אחד עוד לא נבדק', 'ספרים עוד לא נבדקו') : 'הכול נבדק'}</span></span></button><button class="li" data-act="backup">${ic('up')}<span>גיבוי לקובץ<br><span class="sub">${s.lastBackup ? 'האחרון: ' + fmt(s.lastBackup) : 'עוד לא בוצע'}</span></span></button><button class="li" data-act="csv">${ic('stats')}ייצוא לאקסל (CSV)</button></div>`}`, { full: true, key: 'set', again: settings });
}
const theme = () => { const t = S.set.theme; setTimeout(statusBar); document.documentElement.dataset.theme = t === 'auto' ? matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light' : t; };

/* ---------- אירועים ---------- */
const A = {
  demo: () => location.replace('./?demo=1'), demoexit: () => { db.close(); const q = indexedDB.deleteDatabase(DB), go = () => location.replace('./'); q.onsuccess = q.onerror = q.onblocked = go; },
  close: leave, shut: closeSheet, tab: d => go(d.v), add: d => addSheet('', d.st), settings, scan, fill: fillSheet, thisyear: () => openDrill(false, { y: today().slice(0, 4) }), drillback: () => go('stats'), drilloff: () => { Object.assign(lib, { q: '', g: '', gm: false, n: PAGE }); render(); },
  install: async () => { if (installEv) { const e = installEv; installEv = null; e.prompt(); await e.userChoice.catch(() => {}); return render(); } sheet('התקנה בטלפון', '<ol class="steps"><li>פותחים את הדף הזה ב-Chrome.</li><li>לוחצים על שלוש הנקודות למעלה.</li><li>בוחרים "הוספה למסך הבית", ואז "התקנה".</li></ol><p class="note">אם יש אפשרות גם ל"קיצור דרך", חשוב לבחור "התקנה". קיצור דרך נפתח כמו דף רגיל בדפדפן.</p>'); },
  filter: () => filterSheet(), lsort: d => { lib.sort = d.v; lib.n = PAGE; drawLib(); filterSheet(); }, lgen: d => { lib.g = d.v; lib.gm = false; lib.n = PAGE; drawLib(); filterSheet(); }, freset: () => { lib.sort = 'date'; lib.g = ''; drawLib(); closeSheet(); }, backup, csv: exportCsv, ...cloudActions, ...jobActions, pages: pagesSheet, pagesgo: pagesSave,
  retry: () => runSearch($('#addq').value), lib: d => { lib.st = d.v; lib.n = PAGE; render(); }, ly: d => { lib.y = d.v; lib.m = ''; lib.n = PAGE; drawLib(d.top); }, lm: d => { lib.m = d.v; lib.n = PAGE; drawLib(d.top); }, more: () => { lib.n += PAGE; $('#libl').innerHTML = libList(); showChips(); }, range: d => { range = d.v; render(); }, gmode: d => { gmode = d.v; render(); }, sttab: d => { stTab = d.v; render(); scrollTo(0, 0); }, author: d => openDrill(true, { q: d.v }),
  genre: d => openDrill(true, { g: d.v, gm: gmode === 'main', y: $('#ysel')?.value || '' }), gby: d => { gby = d.v; render(); }, day: d => daySheet(d.v),
  cal: d => { const [y, m] = calM.split('-').map(Number); calM = iso(new Date(y, m - 1 + +d.n, 1)).slice(0, 7); render(); },
  book: d => { if (d.id === cur || !$('#car')?.contains(document.activeElement)) bookSheet(d.id); else { cur = d.id; $(`#car [data-id="${d.id}"]`).scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } },
  progress: d => progressSheet(d.id), finish: (d, el) => { // מה שהוקלד בטופס ההתקדמות עובר הלאה
    const f = el.closest('form[data-form=progress]'), was = dirty; finishSheet(d.id, f ? int(f.minutes.value) : int(d.min), f && f.date.value <= today() ? f.date.value : ''); dirty = was;
  }, settoday: () => { $('[name=finish]', $('#sheet')).value = today(); dirty = true; }, field: d => fieldSheet(d.id, d.f), sess: d => sessSheet(d.id, d.book), timer: d => timerSheet(d.id), quote: d => quoteSheet(d.id, d.book), import: () => importSheet(),
  edit: d => editSheet({ ...book(d.id) }, false), manual: () => { const q = $('#addq')?.value.trim() || ''; editSheet(newBook({ title: /^https?:/.test(q) || isbnOf(q) ? '' : q, isbn: isbnOf(q), status: addSt || 'reading', start: addSt && addSt !== 'reading' ? '' : today() }), true); },
  addr: d => addResult(+d.i, d.st), bump: d => { const i = $('[name=page]', $('#sheet')); i.value = Math.min(+i.max || 1e5, int(i.value) + +d.n); },
  star: (d, el) => { const f = el.closest('form'); f.dataset.r = f.dataset.r === d.n ? 0 : d.n; $$('[data-act=star]', f).forEach(s => { const on = +s.dataset.n <= +f.dataset.r; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); }); dirty = true; buzz(8); },
  startread: async d => {
    const b = book(d.id), re = b.status === 'done', n = readsOf(b).length;
    if (!await ask(re ? `"${b.title}" יעבור ל"קורא עכשיו" ויתחיל מעמוד 0. ${n > 1 ? 'הקריאות הקודמות יישארו' : 'הקריאה הקודמת תישאר'} בהיסטוריה, וכשתסיים תתווסף קריאה ${n + 1}.` : `"${b.title}" יעבור ל"קורא עכשיו".`, { title: re ? 'להתחיל קריאה חוזרת?' : 'להתחיל לקרוא?', ok: re ? 'קריאה חוזרת' : 'מתחילים' })) return;
    await put('books', { ...b, reads: re ? [...(b.reads || []), pastRead(b)] : b.reads || [], status: 'reading', page: re ? 0 : b.page, start: re || b.status === 'later' ? today() : b.start || today(), finish: '', touched: new Date().toISOString() }); cur = b.id; tab = 'home'; closeSheet(); toast('קריאה מהנה');
  },
  unread: async d => { const b = book(d.id); if (!await ask('הספר יחזור לרשימת הנקראים עם הקריאה הקודמת. ההתקדמות בקריאה החוזרת תתאפס, ויומן הקריאה יישאר.', { title: 'לבטל את הקריאה החוזרת?', ok: 'ביטול הקריאה החוזרת', no: 'להשאיר ככה', bad: true })) return; await put('books', pop(b)); bookSheet(b.id); toast('הספר חזר לרשימת הנקראים'); },
  read: d => readSheet(d.id, d.i),
  delread: async d => { const b = book(d.id), i = +d.i; if (!await ask('הקריאה תרד מההיסטוריה ומהנתונים. הספר ויומן הקריאה יישארו.', { title: 'למחוק את הקריאה הזאת?', ok: 'מחיקה', bad: true })) return; await put('books', i < 0 ? pop(b) : { ...b, reads: b.reads.filter((_, k) => k !== i) }); bookSheet(b.id); },
  fixreads: async () => { for (const [b, r] of lostReads()) await put('books', { ...b, reads: [r] }); await saveSet({ readsFixed: 1 }); closeSheet(); toast('הקריאות הוחזרו להיסטוריה'); },
  timerstop: async d => { const m = Math.max(1, Math.round((Date.now() - S.set.timer.start) / 60000)); progressSheet(d.id, m); }, timercancel: async () => { if (!await ask('הזמן שנמדד עד עכשיו לא יירשם.', { title: 'לבטל את הטיימר?', ok: 'ביטול הטיימר', no: 'להמשיך למדוד', bad: true })) return; await saveSet({ timer: null }); closeSheet(); },
  delsess: async d => { if (!await ask('הרישום יימחק מיומן הקריאה, והעמודים שלו ירדו מהנתונים. אם זה העדכון האחרון, גם העמוד הנוכחי יחזור אחורה.', { title: 'למחוק את הרישום?', ok: 'מחיקה', bad: true })) return; const s = S.sessions.find(x => x.id === d.id), b = book(d.book); await del('sessions', d.id); if (setsPage(b, s)) await put('books', { ...b, page: s.from }); bookSheet(d.book); }, delquote: async d => { if (await ask('אי אפשר לשחזר אותו אחר כך.', { title: 'למחוק את הציטוט?', ok: 'מחיקה', bad: true })) { await del('quotes', d.id); settle(); } },
  delbook: async d => { const b = book(d.id), qs = S.quotes.filter(q => q.bookId === b.id), n = qs.length;
    const c = await ask(`"${b.title}" יימחק עם כל הקריאות ויומן הקריאה שלו. אי אפשר לשחזר.${n ? ` יש לך ${count(n, 'ציטוט אחד', 'ציטוטים')} מהספר הזה.` : ''}`, { title: 'למחוק את הספר?', ok: n ? 'מחיקה עם הציטוטים' : 'מחיקת הספר', alt: n ? 'מחיקה, ולשמור את הציטוטים' : '', bad: true }); if (!c) return;
    for (const q of qs) if (c === 'alt') await put('quotes', { ...q, bookId: '', bookTitle: b.title, bookAuthor: b.author }); else await del('quotes', q.id);
    for (const s of S.sessions.filter(s => s.bookId === b.id)) await del('sessions', s.id); await del('books', b.id); if (S.set.timer?.bookId === b.id) await saveSet({ timer: null }); closeSheet(); },
  qshare: async d => { const q = S.quotes.find(x => x.id === d.id), b = quoteOf(q), t = `"${q.text}"${b.title ? `\n${b.title}${b.author ? ', ' + b.author : ''}` : ''}`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('הציטוט הועתק'); } } catch { /* השיתוף בוטל */ } },
  coverpick: d => coverSheet(d.id), coverfile: () => { const id = coverFor; pickFile('image/*', async f => { const o = book(id); if (o.cover && !o.coverTemp && !await ask('הכריכה הנוכחית תוחלף ולא תישמר.', { title: 'להחליף את הכריכה?', ok: 'החלפה' })) return; if (await setCover(id, f[0])) bookSheet(id); }); },
  usecover: async d => { const id = coverFor, r = results[+d.i], o = book(id); if (o.cover && !o.coverTemp && !await ask('הכריכה הנוכחית תוחלף ולא תישמר.', { title: 'להחליף את הכריכה?', ok: 'החלפה' })) return; toast('שומר כריכה…'); const c = await fetchCover(r.cover), b = book(id); await put('books', { ...b, cover: c, coverUrl: safeUrl(r.cover), coverTemp: false, pages: b.pages || int(r.pages) }); bookSheet(id); },
  coverdraft: () => pickFile('image/*', async f => { try { draft.cover = await shrink(f[0]); draft.coverTemp = false; dirty = true; $('#dcov').innerHTML = cover(draft); } catch { toast('הקובץ הזה הוא לא תמונה שאפשר לקרוא'); } }),
  importfile: () => pickFile('', readImport, true), importgo: async (d, el) => { el.disabled = true; try { await importGo(); } catch (e) { console.error(e); el.disabled = false; toast('השמירה נכשלה. ייתכן שאין מספיק מקום בטלפון'); } },
  backupsave: () => { download(backupFile); saveSet({ lastBackup: today() }); closeSheet(); toast('הגיבוי ירד לתיקיית ההורדות'); },
  backupshare: async () => { // אנדרואיד לא משתף JSON, ולכן הקובץ נשלח כטקסט. השחזור קורא אותו רגיל
    const f = navigator.canShare?.({ files: [backupFile] }) ? backupFile : new File([backupFile], backupFile.name + '.txt', { type: 'text/plain' });
    if (!navigator.canShare?.({ files: [f] })) return toast('הדפדפן הזה לא תומך בשיתוף קבצים. אפשר להוריד');
    try { await navigator.share({ files: [f] }); await saveSet({ lastBackup: today() }); closeSheet(); } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא הצליח. אפשר להוריד את הקובץ'); }
  },
  sharecover: async d => { const f = await inboxImage(); if (f && await setCover(d.id, f)) bookSheet(d.id); }, sharenew: async () => { const b = newBook({ status: 'reading', start: today() }); const f = await inboxImage(); if (f) b.cover = await shrink(f).catch(() => null); editSheet(b, true); }
};
document.addEventListener('click', e => { if (e.target.id === 'sheet') return leave(); const el = e.target.closest('[data-act]'); if (el && !el.disabled) Promise.resolve(A[el.dataset.act]?.(el.dataset, el)).catch(x => { console.error(x); toast('משהו השתבש. אפשר לנסות שוב'); }); });
document.addEventListener('input', e => { const t = e.target; if (t.closest('#sheet form')) dirty = true; if (t.id === 'libq') { lib.q = t.value; lib.n = PAGE; drawLib(); } if (t.id === 'addq') { clearTimeout(deb); seq++; deb = setTimeout(() => runSearch(t.value), 650); } });
document.addEventListener('keydown', e => { if (e.target.id === 'addq' && e.key === 'Enter') { clearTimeout(deb); runSearch(e.target.value); e.target.blur(); } });
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.pg != null) { pagesRun.dif[+t.dataset.pg].on = t.checked; $('#pn').textContent = pagesRun.dif.filter(x => x.on).length; } if (t.id === 'ysel') { year = t.value; render(); } if (t.id === 'impdef') { imp.def = t.value; importReview(); }
  if (t.dataset.map != null) { const s = imp.sheets[+t.dataset.map]; s.open = true; if (t.dataset.f === 'kind') s.kind = t.value; else if (t.value === '') delete s.maps[s.kind][t.dataset.f]; else s.maps[s.kind][t.dataset.f] = +t.value; const y = $('.sh').scrollTop; importReview(); $('.sh').scrollTop = y; }
});
// שמירת ספר, מהטופס המלא או מתיקון של פרט אחד. מחזיר null כשהשמירה בוטלה
async function saveBook(d, v) {
  const o = book(d.id); let keep = null; v = { ...d, ...v }; delete v.gx; v.genres = (v.genres || []).filter(g => g !== v.genre);
  const err = !o || v.start !== o.start || v.finish !== o.finish ? dateErr(v.start, v.status === 'done' ? v.finish : '') : ''; if (err) { toast(err); return null; }
  if (o?.status === 'done' && v.status !== 'done') { const c = await ask('הספר כבר לא יהיה מסומן "קראתי". מה לעשות עם הקריאה שהסתיימה?', { title: 'לשנות את המצב?', ok: 'להשאיר אותה בהיסטוריה', alt: 'להסיר אותה מההיסטוריה' }); if (!c) return null; if (c === 'ok') keep = pastRead(o); }
  const b = { ...v, title: v.title.trim(), author: v.author.trim(), pages: int(v.pages), year: int(v.year), page: int(v.page), touched: new Date().toISOString() }; if (b.pages) b.page = Math.min(b.page, b.pages); if (b.status === 'done') b.page = b.pages; else b.finish = ''; if (keep) { b.reads = [...(o.reads || []), keep]; if (v.start === o.start) b.start = v.status === 'reading' ? today() : ''; if (b.page === o.page) b.page = 0; }
  if (!o || b.pages !== o.pages) b.pagesOk = b.pages > 0;
  await put('books', b); return b;
}
const F = {
  ...cloudForms,
  async book(v) {
    const isNew = !book(draft.id), b = await saveBook(draft, v); if (!b) return false;
    draft = null; if (isNew && b.status === 'reading') { cur = b.id; tab = 'home'; } settle(); toast('נשמר');
  },
  async field(v, d) { const b = await saveBook(book(d.id), d.f === 'rating' ? { rating: +d.r } : v); if (!b) return false; settle(); toast('נשמר'); },
  async sess(v, d) {
    const o = S.sessions.find(x => x.id === d.id), b = book(d.book), pages = int(v.pages), minutes = int(v.minutes), err = dateErr(v.date) || (pages || minutes ? '' : 'צריך לרשום עמודים או דקות'); if (err) { toast(err); return false; }
    const mv = o && setsPage(b, o), from = o?.from || 0, to = mv ? Math.min(from + pages, b.pages || 1e5) : o?.to || 0;
    await put('sessions', { ...(o || { id: uid(), bookId: b.id, from, to }), date: v.date, pages: mv ? to - from : pages, minutes, to }); if (mv && to !== b.page) await put('books', { ...b, page: to });
    settle(); toast('נשמר');
  },
  async progress(v, d) {
    const b = book(d.id), pg = int(v.page), err = dateErr(v.date); let c = ''; if (err) { toast(err); return false; }
    if (pg < b.page) { c = await ask(`בפעם הקודמת נרשם עמוד ${nf(b.page)}, ועכשיו עמוד ${nf(pg)}.`, { title: 'העמוד קטן מהקודם', ok: 'המספר הקודם היה טעות', alt: 'חזרתי אחורה בקריאה' }); if (!c) return false; }
    if (S.set.timer?.bookId === b.id) await saveSet({ timer: null }); if (c === 'ok') await undoPages(b, pg);
    const n = await logRead(b, pg, int(v.minutes), v.date); await put('books', { ...b, page: pg, status: 'reading', touched: new Date().toISOString() });
    if (b.pages && pg >= b.pages) return finishSheet(b.id, 0, v.date); settle(); toast(c === 'ok' ? 'תוקן, גם בנתונים' : n ? `נרשמו ${count(n, 'עמוד אחד', 'עמודים')}` : 'נשמר');
  },
  async finish(v, d) {
    const b = book(d.id), err = dateErr(b.start, v.finish); if (err) { toast(err); return false; }
    if (S.set.timer?.bookId === b.id) await saveSet({ timer: null }); if (b.status === 'reading') await logRead(b, b.pages || b.page, int(d.min), v.finish || today());
    await put('books', { ...b, status: 'done', page: b.pages || b.page, finish: v.finish, rating: +d.r, review: v.review, genre: v.genre, genres: (v.genres || []).filter(g => g !== v.genre) }); settle(); toast('כל הכבוד! הספר עבר למדף');
  },
  async read(v, d) {
    const b = book(d.id), i = d.i, r = { start: v.start, finish: v.finish, rating: +d.r };
    const bad = dateErr(r.start, r.finish); if (bad) { toast(bad); return false; }
    if (i === 'new' && (b.status === 'later' || b.status === 'dropped') && !b.reads?.length) await put('books', { ...b, ...r, status: 'done', page: b.pages || b.page });
    else await put('books', i === 'new' ? { ...b, reads: [...(b.reads || []), r] } : +i < 0 ? { ...b, ...r } : { ...b, reads: b.reads.map((x, k) => k === +i ? r : x) });
    bookSheet(b.id); toast('נשמר');
  },
  async quote(v, d) { const o = S.quotes.find(q => q.id === d.id); await put('quotes', { id: d.id || uid(), text: v.text.trim(), bookId: v.bookId, page: int(v.page) || '', date: o?.date || today(), ...(!v.bookId && o?.bookTitle ? { bookTitle: o.bookTitle, bookAuthor: o.bookAuthor } : {}) }); settle(); toast('הציטוט נשמר'); },
  async settings(v) { await saveSet({ goalDay: int(v.goalDay) || 1, goalYear: int(v.goalYear) || 1, goalType: v.goalType, theme: v.theme, gkey: v.gkey.trim() }); theme(); closeSheet(); toast('נשמר'); }
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (f.dataset.busy) return; f.dataset.busy = 1; const was = dirty; dirty = false; const fd = new FormData(f), v = Object.fromEntries(fd); if (v.gx) v.genres = fd.getAll('genres'); F[f.dataset.form](v, f.dataset).then(x => { if (x === false) { delete f.dataset.busy; dirty = was; } }).catch(x => { console.error(x); delete f.dataset.busy; dirty = was; toast('השמירה נכשלה. אפשר לנסות שוב'); }); });

/* ---------- שיתוף מאפליקציה אחרת ---------- */
const inboxImage = async () => { const r = await (await caches.open('books-inbox')).match('./inbox/image'); return r ? r.blob() : null; };
async function inbox() {
  const c = await caches.open('books-inbox'), r = await c.match('./inbox/meta'); if (!r) return; const m = await r.json(); await c.delete('./inbox/meta');
  const link = ([m.url, m.text, m.title].join(' ').match(/https?:\/\/\S+/) || [])[0];
  if (m.image) { const l = [...S.books].sort((a, b) => (b.touched || b.added || '').localeCompare(a.touched || a.added || '')).slice(0, 30); return sheet('כריכה לאיזה ספר?', `<button class="btn p" style="width:100%;margin-bottom:16px" data-act="sharenew">${ic('plus')}ספר חדש</button><div class="grid">${l.map(b => `<button data-act="sharecover" data-id="${b.id}">${cover(b)}<div class="t">${esc(b.title)}</div></button>`).join('')}</div>`, { full: true }); }
  if (link && /e-vrit\.co\.il\/product\/|indiebook\.co\.il\/shop\//i.test(link)) return addSheet(link);
  // חנות אחרת: השם מגיע מכותרת הדף, והפרטים מהחיפוש
  addSheet((m.title || m.text).replace(/https?:\/\/\S+/g, '').split(/\s[|–-]\s|\|/)[0].trim());
}
// הגרסה הראשונה מחקה את תאריך הסיום בלחיצה על "קריאה חוזרת". משחזרים אותו מיומן הקריאה
function lostReads() {
  return S.books.filter(b => !b.reads?.length && b.start >= '2026-12-24').map(b => { const l = S.sessions.filter(s => s.bookId === b.id && s.date < b.start).sort((x, y) => x.date.localeCompare(y.date)); return b.pages && l.reduce((a, s) => a + s.pages, 0) >= b.pages * .85 && [b, { start: l[0].date, finish: l.at(-1).date, rating: b.rating || 0 }]; }).filter(x => x && !(x[0].status === 'done' && x[0].finish < '2026-12-24'));
}
function offerFix() {
  const l = lostReads(); if (S.set.readsFixed) return offerPages(); if (!l.length) { if (S.books.length) saveSet({ readsFixed: 1 }); return offerPages(); }
  sheet('להחזיר להיסטוריה?', `<p>הכפתור "קריאה חוזרת" הסיר ${l.length === 1 ? 'ספר אחד' : nf(l.length) + ' ספרים'} מההיסטוריה בטעות. אלה התאריכים לפי יומן הקריאה:</p><div class="card list" style="margin:14px 0">${l.map(([b, r]) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><span style="width:44px;flex:none">${cover(b)}</span><span><b>${esc(b.title)}</b><br><span class="sub">הסתיים ${fmt(r.finish)}</span></span></div>`).join('')}</div><button class="btn p" style="width:100%" data-act="fixreads">החזרה להיסטוריה</button><button class="btn" style="width:100%;margin-top:10px" data-act="close">אחר כך</button>`);
}
function offerPages() {
  const n = unchecked().length; if (S.set.pagesAsked || n < 20) return; saveSet({ pagesAsked: 1 });
  sheet('לתקן את מספרי העמודים?', `<p>בייבוא מקובץ מספר העמודים חושב מיומן הקריאה, ובחלק מהספרים הוא נמוך מדי. אפשר להשוות ${nf(n)} ספרים לקטלוג של הספרייה הלאומית. זה לוקח כמה דקות, ותראה את השינויים לפני שהם נשמרים.</p><button class="btn p" style="width:100%;margin-top:16px" data-act="pages">בדיקה עכשיו</button><button class="btn" style="width:100%;margin-top:10px" data-act="close">אחר כך, דרך ההגדרות</button>`);
}
async function load() { for (const s of ['books', 'sessions', 'quotes']) S[s] = await all(s); Object.assign(S.set, await tx('kv', 'readonly', t => t.objectStore('kv').get('settings')) || {}); }
(async () => {
  try { db = await openDB(); await load(); await loadC(); await loadJ(); if (DEMO) { await script('demo.js'); await demoSeed(); } else await nativeLoad(); } catch (e) { $('#view').innerHTML = '<div class="empty"><h1>אין גישה לאחסון</h1><p>הדפדפן חוסם שמירה במכשיר. בחלון גלישה בסתר האפליקציה לא תעבוד.</p></div>'; return; }
  theme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme); render();
  // הנתונים קיימים רק כאן: מבקשים מהטלפון לא לפנות אותם כשנגמר המקום
  if (!DEMO) navigator.storage?.persist?.().catch(() => {});
  if (!NA && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    const had = navigator.serviceWorker.controller, t0 = Date.now(); let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || done) return; done = true; if (Date.now() - t0 < 8000 && $('#sheet').hidden && !$('dialog[open]')) location.reload(); else toast('גרסה חדשה תופיע בפתיחה הבאה'); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const p = new URLSearchParams(location.search), hash = /^#restore=(.+)/.exec(location.hash); if (C.dirty) setTimeout(() => cloudRun(), 4000); history.replaceState(null, '', location.pathname + (DEMO ? '?demo=1' : ''));
  paintJob(); runJob(); markAlive(); NA?.ready();
  if (!DEMO && !S.books.length && !C.code && !hash && !p.has('shared')) { if (await autoRecover()) return; }
  if (hash) { const c = cleanCode(hash[1]); if (c) daysSheet(c); else askCode(hash[1]); } else if (p.has('shared')) nativeShared().then(inbox).catch(console.error); else if (p.has('add')) addSheet(); else if (p.has('progress') && cur) progressSheet(cur); else if (p.has('scan')) scan(); else if (!offerCloud(true)) offerFix();
})();
