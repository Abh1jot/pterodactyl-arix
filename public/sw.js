const CACHE_NAME = 'pterodactyl-v2';
const OFFLINE_URL = '/offline.html';

// Assets to cache on install
const PRECACHE_ASSETS = [
    '/',
    '/offline.html',
    '/favicons/favicon.ico',
    '/favicons/android-chrome-192x192.png',
    '/favicons/android-chrome-512x512.png'
];

// Install event - cache core assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(PRECACHE_ASSETS).catch(() => {
                // Ignore individual precache failures so service worker still installs
            });
        })
    );
    self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );
    self.clients.claim();
});

// Fetch event - network first, safe fallback to cache
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    // Skip non-http schemes (chrome-extension, data, blob)
    if (!event.request.url.startsWith('http')) return;

    // Skip API, extension, and daemon requests - always fetch from network directly
    if (
        event.request.url.includes('/api/') ||
        event.request.url.includes('/extensions/') ||
        event.request.url.includes('/websocket') ||
        event.request.url.includes('/ws') ||
        event.request.url.includes('/daemon/')
    ) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // Clone and cache successful static responses
                if (response.status === 200 && event.request.method === 'GET') {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone).catch(() => {});
                    });
                }
                return response;
            })
            .catch(async () => {
                // Try to return cached version
                const cachedResponse = await caches.match(event.request);
                if (cachedResponse) {
                    return cachedResponse;
                }

                // Return offline page for navigation requests
                if (event.request.mode === 'navigate') {
                    const offlinePage = await caches.match(OFFLINE_URL);
                    if (offlinePage) {
                        return offlinePage;
                    }
                    return new Response(
                        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Offline</title></head><body style="background:#0f172a;color:#fff;font-family:sans-serif;padding:40px;text-align:center;"><h2>Connection Error</h2><p>Unable to connect to the panel. Please verify your connection.</p></body></html>',
                        {
                            status: 503,
                            statusText: 'Service Unavailable',
                            headers: { 'Content-Type': 'text/html; charset=utf-8' }
                        }
                    );
                }

                return new Response('', { status: 408, statusText: 'Request Timeout' });
            })
    );
});
