/* כשהאפליקציה רצה כאפליקציית אנדרואיד: העותק הקבוע של הספרים נשמר בתיקייה הפרטית שלה ולא בדפדפן.
   בדפדפן רגיל NA ריק, והקובץ הזה לא עושה כלום. */
'use strict';
const NA = window.ShelfNative || null;
const naB64 = async f => { const s = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); }); return s.slice(s.indexOf(',') + 1); };
let naT = 0, naBusy = false, naAgain = false, naOn = false; const naIds = new WeakMap();
const naHash = async b => { let h = naIds.get(b); if (!h) { h = hex(await sha(await b.arrayBuffer())); naIds.set(b, h); } return h; };
if (NA) {
  navigator.share = async d => { if (d.files?.length) { const f = d.files[0]; if (!NA.shareFile(f.name, f.type || 'text/plain', await naB64(f))) throw Error('share'); } else NA.shareText([d.text, d.url].filter(Boolean).join('\n')); };
  navigator.canShare = d => !(d?.files?.length > 1); // כמה קבצים יחד: נשמרים להורדות
  navigator.vibrate = n => { NA.buzz(Array.isArray(n) ? n[0] : n); return true; };
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => NA.copy(String(t)) } });
}
// נקרא אחרי כל שמירה. עד שהטעינה הראשונה הסתיימה אסור לכתוב, כדי לא לדרוס עותק טוב בריק
function nativeTouch() { if (!NA || !naOn) return; clearTimeout(naT); naT = setTimeout(nativeSave, 500); }
async function nativeSave() {
  if (!NA || !naOn) return; if (naBusy) { naAgain = true; return; }
  naBusy = true; clearTimeout(naT);
  try {
    const have = new Set(NA.coverNames().split(',')), books = [], keep = [];
    for (const b of S.books) {
      let h = '', type = ''; if (b.cover) { h = await naHash(b.cover); type = b.cover.type; keep.push(h); if (!have.has(h)) { NA.saveCover(h, await naB64(b.cover)); have.add(h); } }
      books.push({ ...b, cover: null, nc: h, nt: type, cc: b.cover ? C.code ? await coverId(C.code, b.cover) : '' : J?.map?.[b.id] || '' });
    }
    if (NA.saveState(JSON.stringify({ v: 1, at: new Date().toISOString(), books, sessions: S.sessions, quotes: S.quotes, set: S.set, cloud: { ...C }, job: J }))) NA.keepCovers(keep.join(','));
  } catch (e) { console.error('native save', e); } finally { naBusy = false; if (naAgain) { naAgain = false; nativeTouch(); } }
}
// בפתיחה: אם הזיכרון של הדף ריק, הכול חוזר מהתיקייה הפרטית, בלי רשת
async function nativeLoad() {
  if (!NA) return; let d = null;
  if (!S.books.length) try { d = JSON.parse(NA.loadState() || 'null'); } catch { d = null; }
  if (d?.books?.length) {
    const lost = {}, books = d.books.map(({ nc, nt, cc, ...b }) => { const s = nc && NA.loadCover(nc); if (s) b.cover = new Blob([from64(s)], { type: nt || 'image/jpeg' }); else if (cc) lost[b.id] = cc; return b; });
    await tx(['books', 'sessions', 'quotes', 'kv'], 'readwrite', t => { const p = (n, l) => (l || []).forEach(x => t.objectStore(n).put(x)); p('books', books); p('sessions', d.sessions); p('quotes', d.quotes); t.objectStore('kv').put(d.set || {}, 'settings'); if (d.cloud) t.objectStore('kv').put(d.cloud, 'cloud'); if (d.job) t.objectStore('kv').put(d.job, 'job'); });
    await load(); await loadC(); await loadJ();
    // אנדרואיד מגבה רק את הנתונים. כריכות שלא חזרו יורדות מהגיבוי בענן
    if (C.code && Object.keys(lost).length && (!J || J.done)) { J = { type: 'covers', ids: Object.keys(lost), i: 0, map: lost, left: [], rows: [], ok: 0, bad: 0, done: false }; await saveJ(); }
  }
  naOn = true; nativeTouch();
}
// שיתוף מאפליקציה אחרת מגיע מאנדרואיד במקום מה-service worker
async function nativeShared() {
  if (!NA) return; const s = NA.takeShared(); if (!s) return; const d = JSON.parse(s), c = await caches.open('books-inbox');
  await c.put('./inbox/meta', new Response(JSON.stringify({ title: d.title || '', text: d.text || '', url: d.url || '', image: !!d.image })));
  if (d.image) await c.put('./inbox/image', new Response(new Blob([from64(d.image)], { type: d.type || 'image/jpeg' }), { headers: { 'Content-Type': d.type || 'image/jpeg' } }));
}
