// The museum's files live in a private bucket. This worker answers /museum/v/* with them, for the signed-in owner only.
const U = 'https://qnitiomemervfkgabjgd.supabase.co', K = 'sb_publishable_jD48B5LtN2kX9gF5EScDqw_RbHg_Eq7', C = 'museum-files';
const ROOT = new URL('./v/', self.registration?.scope || location.href).pathname, HOME = ROOT.replace(/v\/$/, '');
const db = () => new Promise((r, j) => { const q = indexedDB.open('museum', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const kv = async (m, ...a) => { const d = await db(); try { return await new Promise((r, j) => { const q = d.transaction('s', m == 'get' ? 'readonly' : 'readwrite').objectStore('s')[m](...a); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }); } finally { d.close(); } };
let busy;
async function token(force) {
  const s = await kv('get', 'session'); if (!s) return null;
  if (!force && s.exp * 1000 > Date.now() + 60000) return s.access;
  return busy ||= (async () => {
    try {
      const r = await fetch(U + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: K, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) });
      if (r.status >= 400 && r.status < 500 && r.status != 429) { await kv('delete', 'session'); return null; }
      if (!r.ok) throw Error('auth ' + r.status);
      const n = await r.json(); await kv('put', { access: n.access_token, refresh: n.refresh_token, exp: n.expires_at }, 'session'); return n.access_token;
    } finally { busy = null; }
  })();
}
async function load(path, nav) {
  if (!await kv('get', 'session')) return null; // signed out: nothing, not even from the cache
  const key = HOME + 'c/' + path, c = await caches.open(C), hit = await c.match(key);
  if (hit) return hit;
  let t = await token(); if (!t) return null;
  const get = () => fetch(`${U}/storage/v1/object/authenticated/museum/${path.split('/').map(encodeURIComponent).join('/')}`, { headers: { apikey: K, Authorization: 'Bearer ' + t }, cache: 'no-store' });
  let r = await get(); if (r.status == 401 || r.status == 403 || r.status == 400 && /jwt|jws|exp|unauthori|signature/i.test(await r.clone().text())) { t = await token(true); if (!t) return null; r = await get(); }
  if (!r.ok) return new Response(nav ? '<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width"><body style="font:18px system-ui;padding:40px;direction:rtl">הדף עוד לא הועלה. <a href="' + HOME + '?admin">להעלאת הקבצים</a>' : '', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  const out = new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'x-content-type-options': 'nosniff' } });
  await c.put(key, out.clone()).catch(() => {}); return out;
}
async function answer(e, path) {
  const nav = e.request.mode == 'navigate', r = await load(path || 'index.html', nav);
  if (!r) return nav ? Response.redirect(HOME, 302) : new Response('', { status: 401 });
  const m = /^bytes=(\d*)-(\d*)$/.exec(e.request.headers.get('range') || ''); if (!m || !r.ok) return r;
  const b = await r.blob(), n = b.size, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a > z) return new Response('', { status: 416, headers: { 'content-range': 'bytes */' + n } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-range': `bytes ${a}-${z}/${n}`, 'accept-ranges': 'bytes', 'content-length': String(z - a + 1) } });
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method == 'GET' && u.origin == location.origin && u.pathname.startsWith(ROOT)) e.respondWith(answer(e, decodeURIComponent(u.pathname.slice(ROOT.length))).catch(() => new Response('אין חיבור כרגע. כדאי לרענן.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } }))); });
