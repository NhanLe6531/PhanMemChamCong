const CACHE_NAME = 'cham-cong-sv-v18';
const ASSETS = [
  './',
  './index.html',
  './nhan-vien.html',
  './bang-cong.html',
  './tinh-luong.html',
  './thoi-tiet.html',
  './cam-nang.html',
  './video.html',
  './videoshort.html',
  './manifest.json',
  './assets/styles.css',
  './assets/content.css',
  './assets/app.js',
  './assets/weather.js',
  './assets/video.js',
  './assets/videoshort.js',
  './assets/ads-data.js',
  './assets/ads-loader.js',
  './assets/analytics-config.js',
  './assets/analytics-tracker.js',
  './assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((asset) =>
          fetch(new Request(asset, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        )
      )
    )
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

  // Never intercept AdSense, SEO files, Open-Meteo weather API, or video embeds
  if (
    url.includes('googlesyndication.com') ||
    url.includes('doubleclick.net') ||
    url.includes('googleadservices.com') ||
    url.includes('adtrafficquality.google') ||
    url.includes('firebaseio.com') ||
    url.includes('firebasedatabase.app') ||
    url.includes('gstatic.com') ||
    url.includes('googletagmanager.com') ||
    url.includes('google-analytics.com') ||
    url.includes('api.open-meteo.com') ||
    url.includes('youtube-nocookie.com') ||
    url.includes('youtube.com') ||
    url.includes('googleapis.com') ||
    url.includes('ytimg.com') ||
    url.includes('tiktok.com') ||
    url.includes('facebook.com') ||
    url.includes('vimeo.com') ||
    url.includes('dailymotion.com') ||
    url.includes('ads.txt') ||
    url.includes('robots.txt') ||
    url.includes('sitemap.xml')
  ) {
    return;
  }

  const isSameOrigin = url.startsWith(self.location.origin);
  event.respondWith(
    fetch(isSameOrigin ? new Request(event.request, { cache: 'no-cache' }) : event.request)
      .then((response) => {
        if (isSameOrigin && response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
