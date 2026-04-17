const CACHE_NAME = 'daily-checkin-v2';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json'
];

// Install — 预缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())  // 立即激活新 SW
  );
});

// Activate — 清除旧版本缓存
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    }).then(() => self.clients.claim())  // 立即接管所有页面
  );
});

// Fetch — Network First 策略：优先从网络获取最新版本
self.addEventListener('fetch', event => {
  // 只处理同源的 GET 请求
  if (event.request.method !== 'GET') return;

  // Supabase API 请求不缓存
  if (event.request.url.includes('supabase.co')) return;

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        // 网络请求成功 → 更新缓存并返回
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // 网络失败 → 回退到缓存（离线支持）
        return caches.match(event.request);
      })
  );
});
