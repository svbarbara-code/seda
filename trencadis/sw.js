// Trencadís offline cache. Its own scope (/seda/trencadis/), so Seda's worker never handles these pages.
// The page is network-first (updates show on the next open with signal); icons and Google Fonts are cache-first.
// The Google map frame needs signal; the rest of the app works without it.
const CACHE = 'trencadis-v1';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trencadis-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
async function put(req, res) { if (res && (res.ok || res.type === 'opaque')) (await caches.open(CACHE)).put(req, res); }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== self.location.origin && !fonts) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}).then(r => { put('./', r.clone()); return r; })
      .catch(() => caches.match('./', {ignoreSearch: true}).then(r => r || caches.match(req))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { put(req, r.clone()); return r; })));
});
