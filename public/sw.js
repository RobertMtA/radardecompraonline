const CACHE = 'comprarradar-affiliates-v6';
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/images/redmi-buds.svg', '/images/tapo-c200.svg', '/images/guide.svg']))); self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('comprarradar-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/__/') || url.pathname === '/firebase-config.json' || url.pathname.startsWith('/admin')) return;
  // All cached responses belong to this origin and contain public static content.
  // Vite adds Vary: Origin; module requests include Origin while install requests do not.
  // Ignore that header when matching our public resources across reloads.
  event.respondWith(fetch(event.request).then(response => { if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy))); } return response; }).catch(async () => (await caches.match(event.request, { ignoreVary: true })) || (event.request.mode === 'navigate' ? await caches.match('/index.html', { ignoreVary: true }) : Response.error())));
});
