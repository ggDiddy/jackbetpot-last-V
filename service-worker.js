const CACHE = 'jackbetpot-v3';
self.addEventListener('activate', e => e.waitUntil(caches.delete('jackbetpot-v2')));
const ASSETS = ['/', '/predictions', '/css/styles.css', '/js/main.js', '/images/brand.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));