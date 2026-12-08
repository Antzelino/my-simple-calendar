// Serve the calendar from the phone's own storage so it opens without
// waiting for the network. A fresh copy is fetched in the background and
// used on the next open.
const CACHE = 'calendar-v1';

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.add('./')));
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key !== CACHE) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== location.origin) return;

    // Every page request maps to the one cached index page.
    const key = event.request.mode === 'navigate' || url.pathname.endsWith('/index.html')
        ? new URL('./', location).href
        : event.request.url;

    event.respondWith((async () => {
        const cache  = await caches.open(CACHE);
        const cached = await cache.match(key, { ignoreSearch: true });

        const refresh = fetch(key, { cache: 'no-cache' })
            .then(response => {
                if (response.ok) cache.put(key, response.clone());
                return response;
            });

        if (cached) {
            event.waitUntil(refresh.catch(() => {}));
            return cached;
        }
        return refresh;
    })());
});
