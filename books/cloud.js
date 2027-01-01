/* גיבוי אוטומטי לענן. הכול מוצפן בטלפון לפני השליחה, והשרת לא מקבל את קוד השחזור.
   הספרים נשלחים כקובץ אחד בלי כריכות, וכל כריכה נשלחת פעם אחת בלבד. */
'use strict';
const C = { code: '', device: '', at: '', n: 0, dirty: false, saved: false, stop: '', other: null, fail: '', later: '', kept: false, born: '' };
let cloudRev = 0, cloudT = 0, cloudBusy = null, cloudHave = null, cloudFirst = 0, afterImport = false;
const BK = () => DEMO ? '' : window.BOOKS_CONFIG?.backupUrl || '';
const saveC = p => { Object.assign(C, p); return tx('kv', 'readwrite', t => { t.objectStore('kv').put({ ...C }, 'cloud'); }); };
const loadC = async () => { Object.assign(C, await tx('kv', 'readonly', t => t.objectStore('kv').get('cloud')) || {}); if (!C.born) await saveC({ born: new Date().toISOString() }); };

/* קוד והצפנה. 16 תווים = 80 סיביות אקראיות, בלי אותיות שמתבלבלים בהן */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', enc = new TextEncoder();
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => ABC[x & 31]).join('');
const cleanCode = s => { const m = /(?:#restore=|\b)((?:[0-9A-Z][-\s]?){16})\s*$/i.exec(String(s).trim()), c = (m ? m[1] : String(s)).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === 16 && [...c].every(x => ABC.includes(x)) ? c : ''; };
const showCode = c => c.match(/.{4}/g).join('-');
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = d => crypto.subtle.digest('SHA-256', d);
const ownerOf = async code => hex(await sha(enc.encode('my-shelf-owner:' + code)));
const keyOf = async code => crypto.subtle.importKey('raw', await sha(enc.encode('my-shelf-key:' + code)), 'AES-GCM', false, ['encrypt', 'decrypt']);
const to64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function seal(key, bytes) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return to64(o); }
const unseal = async (key, s) => { const u = from64(s); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))); };
const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());

async function api(op, owner, p = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
  try {
    const r = await fetch(BK(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, owner, ...p }), signal: c.signal }), d = await r.json().catch(() => ({}));
    if (!r.ok || d.error && d.error !== 'none') throw Error(d.error || r.status); return d;
  } finally { clearTimeout(t); }
}

/* גיבוי */
function touchCloud() {
  cloudRev++; if (!C.code) return;
  if (!C.dirty) saveC({ dirty: true });
  // גם באמצע תהליך ארוך של שינויים, לא מחכים יותר מדקה
  cloudFirst ||= Date.now(); clearTimeout(cloudT); cloudT = setTimeout(() => cloudRun(), Math.max(500, Math.min(12000, cloudFirst + 60000 - Date.now())));
}
const hashes = new WeakMap();
async function coverId(code, blob) { let h = hashes.get(blob); if (!h) { h = hex(await sha(enc.encode('my-shelf-cover:' + code + hex(await sha(await blob.arrayBuffer()))))); hashes.set(blob, h); } return h; }
function cloudRun(force = false, onStep) { return cloudBusy ||= cloudSync(force, onStep).finally(() => { cloudBusy = null; }); }
async function cloudSync(force, onStep, again = false) {
  clearTimeout(cloudT); cloudFirst = 0; if (!C.code || !BK() || !S.books.length || C.stop && !force) return false;
  // מדף שפתאום התרוקן לא דורס גיבוי טוב
  if (!force && C.n >= 10 && S.books.length < C.n / 2) { await saveC({ stop: 'drop' }); return false; }
  const rev = cloudRev, code = C.code;
  try {
    const owner = await ownerOf(code), key = await keyOf(code), books = [], need = new Map();
    cloudHave ||= new Set((await api('have', owner)).hashes);
    for (const b of S.books) { let cover = null; if (b.cover && b.cover.size < 600000) { cover = await coverId(code, b.cover); if (!cloudHave.has(cover)) need.set(cover, b.cover); }
      // כריכה שעוד לא ירדה מהשחזור: שומרים את ההפניה אליה
      if (!cover && J?.type === 'covers') cover = J.map[b.id] || null; books.push({ ...b, cover }); }
    const total = need.size; let done = 0, items = [], size = 0;
    const flush = async () => { if (!items.length) return; await api('putc', owner, { items }); items.forEach(x => cloudHave.add(x.h)); done += items.length; items = []; size = 0; onStep?.(done, total); };
    for (const [h, blob] of need) {
      const type = enc.encode(blob.type + '\n'), raw = new Uint8Array(await blob.arrayBuffer()), u = new Uint8Array(type.length + raw.length); u.set(type); u.set(raw, type.length);
      const b = await seal(key, u); if (size + b.length > 1500000) await flush(); items.push({ h, b }); size += b.length;
    }
    await flush();
    const { gkey, timer, ...set } = S.set, doc = { app: 'my-shelf', v: 1, at: new Date().toISOString(), books, sessions: S.sessions, quotes: S.quotes, set, health: { env: envOf(), born: C.born, kept: await persisted() } };
    const body = await seal(key, await pipe(enc.encode(JSON.stringify(doc)), new CompressionStream('gzip')));
    const r = await api('put', owner, { device: C.device, books: books.length, prev: C.at || null, force, body, refs: [...new Set(books.map(b => b.cover).filter(Boolean))], partial: again });
    if (code !== C.code) return false;
    // השרת מוודא שכל הכריכות של הגיבוי באמת אצלו. אם חסרה אחת, שולחים שוב
    if (r.missing) { cloudHave = null; return await cloudSync(force, onStep, true); }
    if (r.conflict) { await saveC({ stop: 'conflict', other: { at: r.at, books: r.books } }); return false; }
    await saveC({ at: r.at, n: books.length, dirty: rev !== cloudRev, stop: '', other: null, fail: '' }); markAlive();
    if (rev !== cloudRev) { clearTimeout(cloudT); cloudT = setTimeout(() => cloudRun(), 12000); }
    return true;
  } catch (e) { console.warn('cloud', e); await saveC({ fail: e.message === 'full' ? 'full' : 'net', dirty: true }); return false; }
  finally { const el = $('#cst'); if (el) el.textContent = cloudLine(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && C.dirty) cloudRun(); });
addEventListener('online', () => { if (C.dirty) cloudRun(); });

/* מסכים */
const fmtAt = s => { const d = new Date(s), k = iso(d); return (k === today() ? 'היום' : k === addDays(today(), -1) ? 'אתמול' : fmt(k)) + ' ב-' + p2(d.getHours()) + ':' + p2(d.getMinutes()); };
function cloudLine() {
  if (!C.code) return 'לא פעיל';
  if (C.stop === 'conflict') return 'נעצר: יש גיבוי חדש יותר ממכשיר אחר';
  if (C.stop === 'drop') return 'נעצר: יש כאן הרבה פחות ספרים מבגיבוי';
  if (C.fail === 'full') return 'הגיבוי נכשל: אין מקום בשרת';
  if (C.fail) return 'הניסיון האחרון נכשל, ננסה שוב. ' + (C.at ? 'הגיבוי האחרון: ' + fmtAt(C.at) : '');
  return C.at ? 'הגיבוי האחרון: ' + fmtAt(C.at) + (C.dirty ? '. שינויים חדשים יישלחו מיד' : '') : 'הגיבוי הראשון עוד לא הושלם';
}
function cloudNote() {
  const n = (t, l, a = 'cloud') => `<div class="note row between"><span>${t}</span><button class="btn s p" style="flex:none" data-act="${a}">${l}</button></div>`;
  if (!BK()) return '';
  if (!C.code) return n('הספרים שמורים רק בטלפון הזה.', 'גיבוי אוטומטי');
  if (C.stop || C.fail && (!C.at || Date.now() - new Date(C.at) > 2 * 864e5)) return n(cloudLine(), 'בדיקה');
  if (!C.kept && window.PasswordCredential) return n('כדי שהספרים יחזרו לבד אם יימחקו, כדאי לשמור את הקוד במנהל הסיסמאות.', 'שמירה', 'cloudkeep');
  if (!C.saved) return n('כדאי לשמור את קוד השחזור במקום בטוח.', 'הצגת הקוד');
  // עותק חודשי מחוץ לענן, כדי לא להיות תלויים בשירות אחד
  const last = S.set.lastBackup;
  if (S.books.length < 10 || last && last >= addDays(today(), -30) || C.fileLater && C.fileLater > today()) return '';
  return `<div class="note"><p>${last ? 'עבר חודש מאז ששמרת עותק ב-Google Drive.' : 'כדאי לשמור פעם בחודש עותק נוסף ב-Google Drive.'}</p><div class="row" style="margin-top:10px"><button class="btn s p" data-act="backup">שמירת עותק</button><button class="btn s" data-act="filelater">בשבוע הבא</button></div></div>`;
}
function offerCloud(auto) {
  if (!BK() || C.code || !S.books.length || auto && C.later >= today()) return false;
  saveC({ later: today() });
  sheet('להפעיל גיבוי אוטומטי?', `<p>הספרים שמורים כרגע רק בטלפון הזה. עם גיבוי אוטומטי כל שינוי נשמר גם בענן, ואפשר לשחזר הכול בטלפון או בדפדפן אחר עם קוד אישי.</p><p class="sub" style="margin-top:10px">הנתונים מוצפנים בטלפון לפני השליחה.</p><button class="btn p" style="width:100%;margin-top:18px" data-act="cloudon">הפעלת הגיבוי</button><button class="btn" style="width:100%;margin-top:10px" data-act="cloudask">יש לי כבר קוד שחזור</button><button class="btn" style="width:100%;margin-top:10px" data-act="cloudlater">אחר כך</button>`);
  return true;
}
const shareText = () => `קוד השחזור של "המדף שלי": ${showCode(C.code)}\nלשחזור: ${location.origin + location.pathname}#restore=${C.code}`;
function cloudSheet() {
  if (!C.code) { if (!offerCloud()) askCode(); return; }
  const w = 'style="width:100%;margin-top:10px"', stop = C.stop === 'conflict' ? `<p class="note err">במכשיר אחר נשמר גיבוי חדש יותר: ${count(C.other?.books || 0, 'ספר אחד', 'ספרים')}, ${C.other ? fmtAt(C.other.at) : ''}. הגיבוי מכאן נעצר כדי לא לדרוס אותו.</p><button class="btn p" ${w} data-act="clouddays">הבאת הגיבוי מהענן לכאן</button><button class="btn bad" ${w} data-act="cloudforce">החלפת הגיבוי במה שיש כאן</button>`
    : C.stop === 'drop' ? `<p class="note err">בגיבוי יש ${nf(C.n)} ספרים, וכאן ${nf(S.books.length)}. הגיבוי נעצר כדי לא לדרוס אותו.</p><button class="btn p" ${w} data-act="clouddays">שחזור מהגיבוי</button><button class="btn bad" ${w} data-act="cloudforce">זה בסדר, לגבות את מה שיש כאן</button>` : '';
  sheet('גיבוי לענן', `<p id="cst">${cloudLine()}</p>${stop}<h2>קוד השחזור</h2><div class="card code sel" dir="ltr">${showCode(C.code)}</div><p class="sub" style="margin-top:10px">רק עם הקוד הזה אפשר לשחזר את הספרים. אם הוא יאבד יחד עם הטלפון, אי אפשר יהיה לפתוח את הגיבוי. כדאי לשלוח אותו לעצמך, למשל במייל או ב-WhatsApp.</p>
   <button class="btn p" ${w} data-act="cloudshare">${ic('share')}שליחת הקוד לעצמי</button>${window.PasswordCredential ? `<button class="btn" ${w} data-act="cloudkeep">שמירה במנהל הסיסמאות</button>` : ''}<button class="btn" ${w} data-act="cloudcopy">העתקת הקוד</button>
   ${afterImport ? `<button class="btn" ${w} data-act="cloudlater">שמרתי, להמשיך</button>` : `<button class="btn" ${w} data-act="cloudnow">גיבוי עכשיו</button><button class="btn" ${w} data-act="clouddays">שחזור מגרסה קודמת</button>`}`, { full: true });
}
async function cloudOn() {
  const st = sheet('גיבוי לענן', '<p id="cp">מכין את הגיבוי הראשון…</p><div class="bar"><i id="cb" style="width:4%"></i></div><p class="sub">זה לוקח בערך דקה. אפשר לסגור, והגיבוי ימשיך כל עוד האפליקציה פתוחה.</p>');
  cloudHave = null; await saveC({ code: newCode(), device: C.device || uid(), at: '', n: 0, dirty: true, saved: false, stop: '', fail: '' });
  await cloudBusy; const ok = await cloudRun(true, (a, b) => { if ($('#cp')) { $('#cp').textContent = `נשלחו ${nf(a)} מתוך ${nf(b)} כריכות`; $('#cb').style.width = a / b * 96 + '%'; } });
  if (st.isConnected && $('#cp')) { cloudSheet(); toast(ok ? 'הגיבוי פעיל' : 'הגיבוי ימשיך כשיהיה חיבור'); } else render();
}
const askCode = (v = '', err = '') => sheet('שחזור מהענן', `<form data-form="cloudcode">${err ? `<p class="note err">${err}</p>` : ''}<label class="l">קוד השחזור<input class="f code" name="code" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" value="${esc(v)}" required></label><button class="btn p" style="width:100%;margin-top:18px">חיפוש הגיבוי</button></form>`);
let found = null;
async function daysSheet(code) {
  sheet('שחזור מהענן', '<p>מחפש את הגיבוי…</p>'); let d;
  try { d = (await api('list', await ownerOf(code), { v: 2 })).days; } catch { return askCode(showCode(code), 'אין חיבור לשרת הגיבוי. כדאי לנסות שוב בעוד רגע.'); }
  if (!d.length) return askCode(showCode(code), 'לא נמצא גיבוי לקוד הזה. כדאי לבדוק שכל התווים נכונים.');
  found = { code, d }; const [a, ...r] = d;
  sheet('נמצא גיבוי', `<p>${count(a.books, 'ספר אחד', 'ספרים')}, ${fmtAt(a.at)}</p><button class="btn p" style="width:100%;margin-top:16px" data-act="cloudget" data-i="0">שחזור</button>${r.length ? `<h2>גרסאות קודמות</h2><div class="card list">${r.map((x, i) => `<button class="li between" data-act="cloudget" data-i="${i + 1}"><span>${fmtAt(x.at)}</span><span class="sub">${count(x.books, 'ספר אחד', 'ספרים')}</span></button>`).join('')}</div>` : ''}`);
}
async function cloudGet(i) {
  const { code, d } = found, x = d[i]; clearTimeout(cloudT);
  sheet('משחזר', '<p id="cp">מוריד את הספרים…</p><div class="bar"><i id="cb" style="width:4%"></i></div>');
  try {
    const owner = await ownerOf(code), key = await keyOf(code), g = await api('get', owner, { id: x.id }), doc = JSON.parse(new TextDecoder().decode(await pipe(await unseal(key, g.body), new DecompressionStream('gzip'))));
    // קודם הספרים עצמם, והכריכות יורדות אחריהם ברקע
    const map = Object.fromEntries(doc.books.filter(b => b.cover).map(b => [b.id, b.cover])); doc.books.forEach(b => { b.cover = null; });
    const had = S.books.length, was = J; clearTimeout(cloudT); J = { type: 'covers', ids: Object.keys(map), i: 0, map, left: [], rows: [], ok: 0, bad: 0, hold: true, done: false };
    if (await restore(new File([JSON.stringify(doc)], 'cloud.json'), true) === false) { J = was; runJob(); return; }
    delete J.hold; await saveJ(); clearTimeout(cloudT);
    // מכאן והלאה המכשיר הזה ממשיך את אותו גיבוי
    cloudHave = null; await saveC({ code, device: C.device || uid(), at: d[0].at, n: S.books.length, saved: true, stop: '', other: null, fail: '', dirty: true }); markAlive(); render(); paintJob(); runJob(); cloudRun(true);
    if (!had) setTimeout(() => whySheet(doc.health), 500);
  } catch (e) { console.error(e); askCode(showCode(code), 'השחזור לא הושלם. כדאי לבדוק את החיבור ולנסות שוב.'); }
}
async function coversBatch(ids) {
  const want = ids.filter(id => { const b = book(id); return b && !b.cover; }); if (!want.length) return;
  const key = await keyOf(C.code), got = new Map();
  for (const it of (await api('getc', await ownerOf(C.code), { hashes: [...new Set(want.map(id => J.map[id]))] })).items) { const u = await unseal(key, it.b), z = u.indexOf(10); got.set(it.h, new Blob([u.subarray(z + 1)], { type: new TextDecoder().decode(u.subarray(0, z)) })); }
  for (const id of want) { const b = book(id), c = got.get(J.map[id]); if (b && c && !b.cover) await put('books', { ...b, cover: c }); }
}

/* למה הנתונים נעלמים, ואיך הם חוזרים לבד */
const CRED = 'המדף שלי - קוד שחזור';
function envOf() {
  const u = navigator.userAgent, b = (navigator.userAgentData?.brands || []).map(x => x.brand).find(x => !/not|chromium/i.test(x));
  const browser = NA ? 'אפליקציית אנדרואיד' : navigator.brave ? 'Brave' : /; wv\)/.test(u) ? 'חלון פנימי של אפליקציה אחרת' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox/.test(u) ? 'Firefox' : /EdgA?\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : b || (/Chrome/.test(u) ? 'Chrome' : 'לא ידוע');
  return { browser, mode: installed() ? 'app' : 'tab' };
}
const persisted = async () => { if (NA) return true; try { return await navigator.storage.persisted(); } catch { return false; } };
const markOf = () => { try { return JSON.parse(localStorage.getItem('shelf-mark')) || null; } catch { return null; } };
// סימן במקום אחסון נפרד: אם הוא שורד והספרים לא, הדפדפן פינה מקום ולא נמחק הכול
function markAlive() { if (C.code && S.books.length) try { localStorage.setItem('shelf-mark', JSON.stringify({ code: C.code, n: S.books.length, at: new Date().toISOString() })); } catch { /* לא חובה */ } }
let lostHow = '';
async function savedCode() {
  const m = markOf(); if (m?.code) { lostHow = 'evicted'; return m.code; }
  if (window.PasswordCredential) try { const c = await navigator.credentials.get({ password: true, mediation: 'optional' }); if (c && c.id === CRED) { lostHow = 'wiped'; return cleanCode(c.password); } } catch { /* אין קוד שמור */ }
  return '';
}
async function autoRecover() {
  if (!BK()) return false; const code = await savedCode(); if (!code || S.books.length) return false;
  sheet('מחזיר את הספרים', '<p>הספרים לא נמצאים בטלפון. מביא אותם מהגיבוי…</p>');
  try { const d = (await api('list', await ownerOf(code), { v: 2 })).days; if (!d.length) { closeSheet(); return false; } found = { code, d }; } catch { askCode(showCode(code), 'אין חיבור לשרת הגיבוי. כשיהיה אינטרנט, אפשר ללחוץ על "חיפוש הגיבוי".'); return true; }
  await cloudGet(0); return true;
}
const keepBtn = () => window.PasswordCredential ? `<button class="btn p" style="width:100%;margin-top:14px" data-act="cloudkeep">שמירת הקוד במנהל הסיסמאות</button>` : '';
function whySheet(prev) {
  if (!$('#sheet').hidden) return; const e = envOf(), p = prev?.env, w = lostHow; lostHow = '';
  const t = w === 'evicted' ? '<p><b>הדפדפן פינה את הספרים כדי לחסוך מקום.</b> זה קורה כשהאחסון בטלפון כמעט מלא. כדאי לפנות מקום בטלפון.</p>'
    : NA && p?.browser !== e.browser ? '<p><b>הספרים עברו לאפליקציה.</b> מעכשיו הם נשמרים בתיקייה פרטית בטלפון, וניקוי של הדפדפן לא משפיע עליהם. אפשר להסיר את הקיצור הישן ממסך הבית.</p>'
    : p && p.browser !== e.browser ? `<p><b>האפליקציה נפתחה בדפדפן אחר.</b> קודם השתמשת ב-${esc(p.browser)}, ועכשיו ב-${esc(e.browser)}. לכל דפדפן יש זיכרון נפרד, אז כדאי לפתוח תמיד מאותו אייקון.</p>`
    : p ? `<p><b>כל נתוני האתר נמחקו מ-${esc(e.browser)}.</b> אם זה לא טלפון חדש ולא מחקת בעצמך, יש הגדרה או אפליקציית ניקוי שמוחקת אותם. ב"בדיקת אחסון" כתוב מה לבדוק.</p>`
    : '<p>הגיבוי הזה נשמר לפני שהאפליקציה התחילה לרשום איפה היא רצה, אז הפעם אין דרך לדעת. אם זה יקרה שוב, הסיבה תופיע כאן.</p>';
  sheet('הספרים חזרו', `${t}<p class="note">הכריכות ממשיכות לרדת ברקע.</p>${window.PasswordCredential && !C.kept ? '<p>אם הקוד יישמר במנהל הסיסמאות של הטלפון, בפעם הבאה הספרים יחזרו לבד.</p>' + keepBtn() : ''}<button class="btn" style="width:100%;margin-top:10px" data-act="health">בדיקת אחסון</button><button class="btn" style="width:100%;margin-top:10px" data-act="close">סגירה</button>`);
}
let healthText = '';
async function healthSheet() {
  const e = envOf(), ok = await persisted() || await navigator.storage?.persist?.().catch(() => false), q = await navigator.storage?.estimate?.().catch(() => null) || {}, mb = x => nf(Math.round((x || 0) / 1e6)) + 'MB';
  const rows = [['דפדפן', e.browser], ['נפתחה', e.mode === 'app' ? 'כאפליקציה מותקנת' : 'כלשונית בדפדפן'], ['מוגנת מפינוי מקום', ok ? 'כן' : 'לא'], ['הזיכרון הזה קיים מאז', fmtAt(C.born)], ['ספרים בטלפון', nf(S.books.length)], ['שימוש', `${mb(q.usage)} מתוך ${mb(q.quota)}`], ['גיבוי', cloudLine()], ['קוד במנהל הסיסמאות', C.kept ? 'נשלח לשמירה' : 'לא']];
  healthText = 'בדיקת אחסון, המדף שלי\n' + rows.map(r => r.join(': ')).join('\n') + '\n' + navigator.userAgent;
  sheet('בדיקת אחסון', `<div class="card list">${rows.map(([a, b]) => `<div class="row between" style="min-height:46px;border-bottom:1px solid var(--line)"><span>${a}</span><b style="text-align:end;font-weight:500">${esc(b)}</b></div>`).join('')}</div>
   ${NA ? '<p class="note">הספרים שמורים בתיקייה הפרטית של האפליקציה. הם יימחקו רק אם האפליקציה תוסר או אם הנתונים שלה יימחקו בהגדרות הטלפון.</p>' : `<h2>אם הספרים נמחקים</h2><ol class="steps"><li>בהגדרות הדפדפן, מחפשים "נתוני אתרים". האפשרות למחוק נתונים כשסוגרים את החלונות צריכה להיות כבויה.</li><li>בודקים אם אפליקציית ניקוי או "טיפול במכשיר" מנקה את הדפדפן.</li><li>לא פותחים את האפליקציה בגלישה בסתר.</li></ol>`}
   ${C.code && !C.kept ? keepBtn() : ''}<button class="btn" style="width:100%;margin-top:10px" data-act="healthcopy">העתקת הדוח</button>`, { full: true });
}

const cloudActions = {
  health: healthSheet, healthcopy: async () => { await navigator.clipboard.writeText(healthText); toast('הועתק'); },
  cloudkeep: async () => { try { await navigator.credentials.store(new PasswordCredential({ id: CRED, name: 'המדף שלי', password: showCode(C.code) })); await saveC({ kept: true, saved: true }); toast('אם הטלפון שואל, בוחרים "שמירה"'); } catch (e) { console.warn(e); toast('השמירה לא הצליחה. אפשר לשלוח את הקוד לעצמך'); } },
  filelater: async () => { await saveC({ fileLater: addDays(today(), 7) }); render(); },
  cloud: () => cloudSheet(), cloudon: cloudOn, cloudask: async () => { const c = await savedCode(); if (c) daysSheet(c); else askCode(); }, clouddays: () => daysSheet(C.code), cloudget: d => cloudGet(+d.i),
  cloudlater: () => { const f = afterImport; afterImport = false; if (C.code) saveC({ saved: true }); closeSheet(); if (f) setTimeout(showFill, 400); },
  cloudshare: async () => { if (!navigator.share) return cloudActions.cloudcopy(); try { await navigator.share({ text: shareText() }); await saveC({ saved: true }); toast('נשמר'); } catch { /* בוטל */ } },
  cloudcopy: async () => { await navigator.clipboard.writeText(shareText()); await saveC({ saved: true }); toast('הועתק. עכשיו כדאי להדביק במקום בטוח'); },
  cloudnow: async () => { toast('מגבה…'); await cloudBusy; const ok = !C.stop && await cloudRun(); if ($('#cst')) cloudSheet(); toast(ok ? 'הגיבוי עודכן' : cloudLine()); },
  cloudforce: async () => { if (!await ask('הגיבוי של היום יוחלף במה שיש במכשיר הזה.', { title: 'להחליף את הגיבוי?', ok: 'החלפה', bad: true })) return; await cloudBusy; const ok = await cloudRun(true); cloudSheet(); toast(ok ? 'הגיבוי עודכן' : 'הגיבוי נכשל'); }
};
const cloudForms = { async cloudcode(v) { const c = cleanCode(v.code); if (!c) { askCode(v.code, 'הקוד צריך להכיל 16 אותיות באנגלית וספרות.'); return; } await daysSheet(c); } };
