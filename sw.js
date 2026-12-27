// Service worker: caches the app shell so it opens offline. Videos (videos folder) are not cached.
const CACHE = 'fi-en-v1-c12';
const SHELL = ['./', 'index.html', 'videos.js', 'home.js', 'bots.js', 'bot_comments.js', 'yt-player.js', 'community.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// On your own computer nothing is saved or served from a copy, so file changes show up right away.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
if (LOCAL) self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))))));
if (!LOCAL) self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.includes('/videos/')) return;
  e.respondWith(
    fetch(r, {cache: 'no-cache'}).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('index.html')))
  );
});
