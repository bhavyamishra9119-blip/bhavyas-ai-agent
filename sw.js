// Bhavya AI Ecosystem - PWA Service Worker
const CACHE_NAME = 'bhavya-ai-pwa-v1';
const ASSETS = [
  '/',
  '/manifest.json',
  '/omni-palette.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(async () => {
      const match = await caches.match(e.request);
      return match || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    })
  );
});
