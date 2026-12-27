/* Chỉ giữ file của app để mở được khi mạng yếu. Không đụng tới YouTube. */
const KHO = 'karaoke-14';
const FILE = ['./', 'app.css', 'app.js', 'bai.js', 'khoa.js', 'noi.js', 'may.js', 'tv.html', 'tv.css', 'tv.js', 'qr.js', 'loc.js', 'thu.js', 'manifest.webmanifest', 'nen.jpg', 'dem.jpg', 'chu.png', 'huy.jpg', 'h1.jpg', 'h2.jpg', 'h3.jpg', 'h4.jpg', 'h5.jpg', 'h6.jpg', 'h7.jpg', 'h8.jpg', 'h9.jpg', 'h10.jpg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KHO).then(c => c.addAll(FILE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('karaoke-') && k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(tai|capnhat)(\/|$)/.test(u.pathname)) return; /* trang tải và bản cập nhật luôn lấy từ mạng */
  const khoa = e.request.mode === 'navigate' ? (/\/tv(\.html)?$/.test(u.pathname) ? 'tv.html' : './') : e.request;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const b = r.clone(); e.waitUntil(caches.open(KHO).then(c => c.put(khoa, b))); }
    return r;
  }).catch(() => caches.match(khoa).then(r => r || Response.error())));
});
