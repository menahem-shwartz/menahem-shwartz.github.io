// המדף שלי: עבודה בלי רשת + קבלת שיתופים מאפליקציות אחרות
// בכל גרסה חדשה מעלים את המספר כאן. זה מה שגורם לטלפון להביא את הקבצים החדשים
const V = 'books-v10', COVERS = 'books-covers', INBOX = 'books-inbox';
const CORE = ['./', './app.js', './native.js', './cloud.js', './jobs.js', './demo.js', './style.css', './config.js', './manifest.webmanifest', './lib/xlsx.core.min.js', './icons/icon-192.png',
  './fonts/rubik-hebrew-wght-normal.woff2', './fonts/rubik-latin-wght-normal.woff2', './fonts/frank-ruhl-libre-hebrew-wght-normal.woff2', './fonts/frank-ruhl-libre-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('books-') && ![V, COVERS, INBOX].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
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
  if (u.origin === location.origin) {
    const nav = r.mode === 'navigate';
    // מהמטמון קודם, כדי שהאפליקציה תיפתח מיד גם ברשת איטית
    e.respondWith(caches.open(V).then(c => c.match(nav ? './' : r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(nav ? './' : r, res.clone()); return res; }))));
  } else if (r.destination === 'image') {
    e.respondWith(caches.open(COVERS).then(c => c.match(r).then(h => h || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
  }
});
