const VERSION = '9698509304';
const FILES = ["./","assets/index-0YEdm9SB.js","assets/gabarito-extra-wght-normal-CnmPR7Oh.woff2","assets/gabarito-latin-ext-wght-normal-M0s4hi9V.woff2","assets/gabarito-latin-wght-normal-CvFBG7FT.woff2","assets/index-DGKkIiPt.css","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable.png","icon.svg","manifest.webmanifest"];
// The service worker: keeps the whole app on the device, so it opens without a
// connection. The build (vite.config.js) fills in VERSION and FILES.
const CACHE = `sachi-${VERSION}`;

self.addEventListener('install', event => {
    // Bypass the browser's own cache, which could still hold the previous version.
    event.waitUntil(caches.open(CACHE)
        .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith('sachi-') && key !== CACHE).map(key => caches.delete(key))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
    event.respondWith(caches.open(CACHE)
        .then(cache => cache.match(request.mode === 'navigate' ? './' : request, { ignoreVary: true }))
        .then(cached => cached ?? fetch(request)));
});
