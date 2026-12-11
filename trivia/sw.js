// Offline support for קרב מוחות.
// The page itself: network first (so updates arrive), cache as fallback.
// Photos, icons and fonts: cache first, saved as they are used.
const V = 'duel-v46';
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
