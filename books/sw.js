// המדף שלי: עבודה בלי רשת + קבלת שיתופים מאפליקציות אחרות
// בכל גרסה חדשה מעלים את המספר כאן. זה מה שגורם לטלפון להביא את הקבצים החדשים
const V = 'books-v61', COVERS = 'books-covers', INBOX = 'books-inbox', OCR = 'books-ocr', HALL = 'books-hall-1'; // HALL: חומרי הספרייה, נשמרים בין גרסאות. הדף עצמו מנהל אותם
const CORE = ['./', './app.js', './native.js', './cloud.js', './jobs.js', './about.js', './demo.js', './insights.js', './viz.js', './shelf.js', './goals.js', './season.js', './links.js', './canon.js', './recs.js', './welcome.js', './wall.js', './topics.js', './library.js', './halls.js', './sound.js', './desk.js', './cheer.js', './film.js', './share.js', './quotes.js', './quotelong.js', './qbook.js', './ocr.js', './camera.js', './story.js', './plan.js', './style.css', './config.js', './manifest.webmanifest', './lib/xlsx.core.min.js', './icons/icon-192.png',
  './fonts/plex-he-400.woff2', './fonts/plex-la-400.woff2', './fonts/plex-he-500.woff2', './fonts/plex-la-500.woff2', './fonts/plex-he-600.woff2', './fonts/plex-la-600.woff2', './fonts/plex-he-700.woff2', './fonts/plex-la-700.woff2', './fonts/karantina-he.woff2', './fonts/karantina-la.woff2', './fonts/frank-he.woff2', './fonts/frank-la.woff2', './fonts/heebo-he.woff2', './fonts/heebo-la.woff2', './fonts/nserif-he.woff2', './fonts/nserif-la.woff2', './fonts/suez-he.woff2', './fonts/suez-la.woff2', './lib/quote/wood.webp', './lib/quote/light.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('books-') && ![V, COVERS, INBOX, OCR, HALL].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const f = await r.formData(), c = await caches.open(INBOX), img = f.get('image');
      await c.put('./inbox/meta', new Response(JSON.stringify({ title: f.get('title') || '', text: f.get('text') || '', url: f.get('url') || '', image: !!(img && img.size) })));
      if (img && img.size) await c.put('./inbox/image', new Response(img, { headers: { 'Content-Type': img.type } }));
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }
  if (r.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/lib/hall/')) return;
  if (u.origin === location.origin) {
    const nav = r.mode === 'navigate';
    // מהמטמון קודם, כדי שהאפליקציה תיפתח מיד גם ברשת איטית
    e.respondWith(caches.open(u.pathname.includes('/lib/ocr/') ? OCR : V).then(c => c.match(nav ? './' : r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(nav ? './' : r, res.clone()); return res; }))));
  } else if (r.destination === 'image') {
    e.respondWith(caches.open(COVERS).then(c => c.match(r).then(h => h || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
  }
});

// תזכורת יומית ליעדים. הדפדפן מעיר את האפליקציה בערך פעם ביום, ורק אם היא מותקנת והמשתמש אישר
const kv = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('my-shelf', 1); r.onupgradeneeded = () => { r.transaction.abort(); }; r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = () => { d.close(); no(t.error); }; }; });
const num = (n, one, many) => n === 1 ? one : n + ' ' + many;
function reminder(a, now = new Date()) {
  const p = n => String(n).padStart(2, '0'), day = d => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), t = day(now), yest = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  if (!a?.on || now.getHours() < 8 || now.getHours() > 22) return '';
  if (a.mg && a.ym === t.slice(0, 7) && a.m < a.mg && left <= 5) return `${left ? (left === 1 ? 'נשאר יום אחד' : `נשארו ${left} ימים`) + ' ל' + a.month : 'היום האחרון של ' + a.month}, וחסר לך ${num(a.mg - a.m, 'ספר אחד', 'ספרים')} ליעד החודשי.`;
  if (a.last === yest && a.streak >= 3) return `כבר ${a.streak} ימים ברצף. כמה עמודים היום ישמרו על הרצף.`;
  const n = a.day === t ? a.n : 0; return n < a.g ? `עוד ${a.g - n} ${a.unit} ליעד היומי.` : '';
}
self.addEventListener('periodicsync', e => { if (e.tag === 'goals') e.waitUntil((async () => {
  const today = new Date().toDateString(); if (await kv('readonly', s => s.get('alertDay')) === today) return; const m = reminder(await kv('readonly', s => s.get('alerts'))); if (!m) return;
  await kv('readwrite', s => s.put(today, 'alertDay')); await self.registration.showNotification('המדף שלי', { body: m, icon: 'icons/icon-192.png', badge: 'icons/mono-512.png', tag: 'goals', lang: 'he', dir: 'rtl' });
})()); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./'))); });
