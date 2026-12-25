/* גיבוי אוטומטי לענן. הכול מוצפן בטלפון לפני השליחה, והשרת לא מקבל את קוד השחזור.
   הספרים נשלחים כקובץ אחד בלי כריכות, וכל כריכה נשלחת פעם אחת בלבד. */
'use strict';
const C = { code: '', device: '', at: '', n: 0, dirty: false, saved: false, stop: '', other: null, fail: '', later: '' };
let cloudRev = 0, cloudT = 0, cloudBusy = null, cloudHave = null, afterImport = false;
const BK = () => window.BOOKS_CONFIG?.backupUrl || '';
const saveC = p => { Object.assign(C, p); return tx('kv', 'readwrite', t => { t.objectStore('kv').put({ ...C }, 'cloud'); }); };
const loadC = async () => { Object.assign(C, await tx('kv', 'readonly', t => t.objectStore('kv').get('cloud')) || {}); };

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
  clearTimeout(cloudT); cloudT = setTimeout(() => cloudRun(), 12000);
}
const hashes = new WeakMap();
async function coverId(code, blob) { let h = hashes.get(blob); if (!h) { h = hex(await sha(enc.encode('my-shelf-cover:' + code + hex(await sha(await blob.arrayBuffer()))))); hashes.set(blob, h); } return h; }
function cloudRun(force = false, onStep) { return cloudBusy ||= cloudSync(force, onStep).finally(() => { cloudBusy = null; }); }
async function cloudSync(force, onStep, again = false) {
  clearTimeout(cloudT); if (!C.code || !BK() || !S.books.length || C.stop && !force) return false;
  // מדף שפתאום התרוקן לא דורס גיבוי טוב
  if (!force && C.n >= 10 && S.books.length < C.n / 2) { await saveC({ stop: 'drop' }); return false; }
  const rev = cloudRev, code = C.code;
  try {
    const owner = await ownerOf(code), key = await keyOf(code), books = [], need = new Map();
    cloudHave ||= new Set((await api('have', owner)).hashes);
    for (const b of S.books) { let cover = null; if (b.cover && b.cover.size < 600000) { cover = await coverId(code, b.cover); if (!cloudHave.has(cover)) need.set(cover, b.cover); } books.push({ ...b, cover }); }
    const total = need.size; let done = 0, items = [], size = 0;
    const flush = async () => { if (!items.length) return; await api('putc', owner, { items }); items.forEach(x => cloudHave.add(x.h)); done += items.length; items = []; size = 0; onStep?.(done, total); };
    for (const [h, blob] of need) {
      const type = enc.encode(blob.type + '\n'), raw = new Uint8Array(await blob.arrayBuffer()), u = new Uint8Array(type.length + raw.length); u.set(type); u.set(raw, type.length);
      const b = await seal(key, u); if (size + b.length > 1500000) await flush(); items.push({ h, b }); size += b.length;
    }
    await flush();
    const { gkey, timer, ...set } = S.set, doc = { app: 'my-shelf', v: 1, at: new Date().toISOString(), books, sessions: S.sessions, quotes: S.quotes, set };
    const body = await seal(key, await pipe(enc.encode(JSON.stringify(doc)), new CompressionStream('gzip')));
    const r = await api('put', owner, { device: C.device, books: books.length, prev: C.at || null, force, body, refs: [...new Set(books.map(b => b.cover).filter(Boolean))], partial: again });
    if (code !== C.code) return false;
    // השרת מוודא שכל הכריכות של הגיבוי באמת אצלו. אם חסרה אחת, שולחים שוב
    if (r.missing) { cloudHave = null; return await cloudSync(force, onStep, true); }
    if (r.conflict) { await saveC({ stop: 'conflict', other: { at: r.at, books: r.books } }); return false; }
    await saveC({ at: r.at, n: books.length, dirty: rev !== cloudRev, stop: '', other: null, fail: '' });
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
   <button class="btn p" ${w} data-act="cloudshare">${ic('share')}שליחת הקוד לעצמי</button><button class="btn" ${w} data-act="cloudcopy">העתקת הקוד</button>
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
    const hs = [...new Set(doc.books.map(b => b.cover).filter(Boolean))], got = new Map();
    for (let k = 0; k < hs.length; k += 24) {
      for (const it of (await api('getc', owner, { hashes: hs.slice(k, k + 24) })).items) { const u = await unseal(key, it.b), z = u.indexOf(10); got.set(it.h, await b64(new Blob([u.subarray(z + 1)], { type: new TextDecoder().decode(u.subarray(0, z)) }))); }
      if ($('#cp')) { $('#cp').textContent = `${nf(Math.min(k + 24, hs.length))} מתוך ${nf(hs.length)} כריכות`; $('#cb').style.width = (k + 24) / hs.length * 100 + '%'; }
    }
    doc.books.forEach(b => { b.cover = got.get(b.cover) || null; });
    const file = new File([JSON.stringify(doc)], 'cloud.json'), had = S.books.length;
    if (await restore(file, true) === false) return;
    // מכאן והלאה המכשיר הזה ממשיך את אותו גיבוי
    cloudHave = null; await saveC({ code, device: C.device || uid(), at: d[0].at, n: S.books.length, saved: true, stop: '', other: null, fail: '', dirty: had > 0 || i > 0 }); render(); if (C.dirty) cloudRun(true);
  } catch (e) { console.error(e); askCode(showCode(code), 'השחזור לא הושלם. כדאי לבדוק את החיבור ולנסות שוב.'); }
}
const cloudActions = {
  filelater: async () => { await saveC({ fileLater: addDays(today(), 7) }); render(); },
  cloud: () => cloudSheet(), cloudon: cloudOn, cloudask: () => askCode(), clouddays: () => daysSheet(C.code), cloudget: d => cloudGet(+d.i),
  cloudlater: () => { const f = afterImport; afterImport = false; if (C.code) saveC({ saved: true }); closeSheet(); if (f) setTimeout(showFill, 400); },
  cloudshare: async () => { if (!navigator.share) return cloudActions.cloudcopy(); try { await navigator.share({ text: shareText() }); await saveC({ saved: true }); toast('נשמר'); } catch { /* בוטל */ } },
  cloudcopy: async () => { await navigator.clipboard.writeText(shareText()); await saveC({ saved: true }); toast('הועתק. עכשיו כדאי להדביק במקום בטוח'); },
  cloudnow: async () => { toast('מגבה…'); await cloudBusy; const ok = !C.stop && await cloudRun(); if ($('#cst')) cloudSheet(); toast(ok ? 'הגיבוי עודכן' : cloudLine()); },
  cloudforce: async () => { if (!await ask('הגיבוי של היום יוחלף במה שיש במכשיר הזה.', { title: 'להחליף את הגיבוי?', ok: 'החלפה', bad: true })) return; await cloudBusy; const ok = await cloudRun(true); cloudSheet(); toast(ok ? 'הגיבוי עודכן' : 'הגיבוי נכשל'); }
};
const cloudForms = { async cloudcode(v) { const c = cleanCode(v.code); if (!c) { askCode(v.code, 'הקוד צריך להכיל 16 אותיות באנגלית וספרות.'); return; } await daysSheet(c); } };
