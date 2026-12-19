const CACHE_NAME = 'cham-cong-sv-v8';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/styles.css',
  './assets/content.css',
  './assets/app.js',
  './assets/ads-data.js',
  './assets/ads-loader.js',
  './assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url || '';

  // Never intercept Google AdSense, DoubleClick, ads.txt, robots.txt, or sitemap.xml
  if (
    url.includes('googlesyndication.com') ||
    url.includes('doubleclick.net') ||
    url.includes('googleadservices.com') ||
    url.includes('adtrafficquality.google') ||
    url.includes('ads.txt') ||
    url.includes('robots.txt') ||
    url.includes('sitemap.xml')
  ) {
    return;
  }

  const isSameOrigin = url.startsWith(self.location.origin);
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (isSameOrigin && response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
