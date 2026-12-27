// Offline support for אליפות המוחות.
// The page itself: network first (so updates arrive), cache as fallback.
// Photos, icons and fonts: cache first, saved as they are used.
const V = 'duel-v100';
const CORE = ['./', './index.html', './data.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // רק דף המשחק עצמו נשמר כ-index.html. דף הניהול עובר ישר לרשת ולא נשמר במטמון
  if (r.mode === 'navigate' && /admin\.html$/.test(u.pathname)) return;
  const page = u.origin === location.origin && (r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname)) && /\/(index\.html)?$/.test(u.pathname);
  // The page, the question bank and the config: network first, so updates arrive; cache when offline.
  const own = u.origin === location.origin && /\/(data|config)\.js$/.test(u.pathname);
  if (page || own) {
    const key = page ? './index.html' : '.' + u.pathname.slice(u.pathname.lastIndexOf('/'));
    e.respondWith(fetch(r, own ? { cache: 'no-cache' } : undefined).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key)));
    return;
  }
  const cacheable = (u.origin === location.origin && /\/(ph|icons)\//.test(u.pathname)) || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!cacheable) return;
  // תמונות: מהמטמון, ואם אין, מהרשת עם ניסיון נוסף אחד אם החיבור נפל באמצע
  const get = () => fetch(r).catch(() => new Promise(ok => setTimeout(ok, 700)).then(() => fetch(r)));
  e.respondWith(caches.match(r).then(hit => hit || get().then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
    return res;
  })));
});

// התראות למנהל: משחק שנפתח או נוסף להיסטוריה ממכשיר אחר. לחיצה פותחת את דף הניהול.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'אליפות המוחות', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, dir: 'rtl', lang: 'he',
    icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: d.url || './admin.html' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './admin.html', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => /admin\.html/.test(c.url));
    if (w) return w.focus();
    return clients.openWindow(url);
  }));
});
