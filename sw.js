// Nexbook Ultra-Fast Cache - v8.0
const CACHE_NAME = 'nexbook-cache-v144';


const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/images/appicon.png',
  '/images/app.svg',
  '/offline.html',
  '/favicon.svg',
  '/premium.css',
  '/premium-v2.css',
  '/premium-v2.js',
  '/premium-v3.css',
  '/premium-v3.js',
  '/premium-v4.css',
  '/premium-v4.js',
  '/premium-v5.css',
  '/premium-v5.js',
  '/premium-intro.css',
  '/premium-intro.js',
  '/premium-scenes.css',
  '/premium-scenes.js',
  '/premium-v6.css',
  '/premium-v6.js',
  '/premium-v7.css',
  '/premium-v7.js',
  '/images/home.avif',
  '/images/herobg.avif',
  '/images/synapse.avif',
  '/images/donate.avif',
  '/images/hiwup.avif',
  '/images/hiwbelow.avif',
  '/images/install.avif',
  '/images/login.avif',
  '/images/chat.avif',
  '/images/aboutus.avif',
  '/images/upeer.avif',
  '/images/footerdashboard.avif',
  '/404.html',
  '/images/imgi_1_open%20(1).webp',
  '/images/imgi_70_nexmaplogo%20(1).png',
  '/images/imgi_186_heroimage%20(1).webp',
  '/images/imgi_2_nex%20(1).jpg',
  '/about-us',
  '/about-us.html',
  '/nex-onboarding',
  '/nex-onboarding.html',
  '/buy-books',
  '/buy-books.html',
  '/claude.html',
  '/images/Claude%20Academy/calude%20illustration.avif',
  '/images/Claude%20Academy/1f0c01a6ca740b8ff8f7115f3c6a27fd073e9fe6fb13e5e62e25674ccf4678d1.avif',
  '/images/Claude%20Academy/0dca448548420a9b473b0a3a6f4fed630d5ac920d6b3825a7df990f815225998.avif',
  '/images/Claude%20Academy/imgi_3_default.webp',
  '/images/Claude%20Academy/imgi_4_default.webp',
  '/images/Claude%20Academy/imgi_5_default.webp',
  '/images/Claude%20Academy/imgi_6_default.webp',
  '/images/Claude%20Academy/imgi_7_default.webp',
  '/images/Claude%20Academy/imgi_9_default.webp',
  '/images/Claude%20Academy/imgi_15_default.webp',
  '/images/Claude%20Academy/imgi_16_default.webp',
  '/nex-popup.html',
  '/privacy-policy.html',
  '/terms-and-conditions.html',
  '/course-data.js',
  '/study-material-heavy-data.js',
  '/main-app.js',
  '/auth-module.js',
  '/thinkly-app.js',
  '/app-inline.css',
  '/head-init.js',
  '/study-leaderboard.js',
  '/app-core.js',
  '/chatbot-features.js',
  '/firebase-auth-module.js',
  '/ui-handlers.js',
  '/nav-menu.js',
  '/pwa-sw-system.js',
  '/thinkly-chat-ext.js',
  '/chat-persistence.js',
  '/page-utils.js',
  '/scroll-stability.js',
  '/pdf-touch-nav.js',
  '/thinkly-mobile.js',
  // External CDN libraries removed — they are cached automatically
  // by the runtime "Cache First" fetch strategy below on first visit.
  // Pre-caching them here caused slow installs and install failures.
];

// 1. Install Event: पहली बार में ही सब कुछ डाउनलोड करके सेव कर लो
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing & Caching Assets...');
  self.skipWaiting(); // तुरंत एक्टिवेट करें
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // एक-एक करके कैश करें ताकि एक फेल होने पर सब फेल न हो
      return Promise.all(
        ASSETS_TO_CACHE.map((url) => {
          return cache.add(url).catch((err) => {
            console.warn('[SW] Failed to cache:', url, err);
          });
        })
      );
    })
  );
});

// 2. Activate Event: पुराना कचरा (Old Cache) साफ़ करें
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating & Cleaning Old Cache...');
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) {
          console.log('[Service Worker] Removing old cache:', key);
          return caches.delete(key);
        }
      }));
    })
  );
  self.clients.claim();
});

// 3. Fetch Event: "Cache First" Strategy (सबसे तेज़)
self.addEventListener('fetch', (event) => {
  // केवल GET रिक्वेस्ट को हैंडल करें
  if (event.request.method !== 'GET') return;

  // External URLs (Google Drive, PDF files, etc.) को SW intercept न करे
  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isExternalMedia =
    url.hostname.includes('drive.google.com') ||
    url.hostname.includes('docs.google.com') ||
    url.pathname.endsWith('.pdf');
  if (!isSameOrigin || isExternalMedia) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // A. अगर फाइल कैश में है, तो वहीं से दिखाओ (Instant Load)
      if (cachedResponse) {
        return cachedResponse;
      }

      // B. अगर नहीं है, तो इंटरनेट से लाओ और भविष्य के लिए सेव कर लो
      return fetch(event.request).then((networkResponse) => {
        // Check if response is 404 for extensionless clean URL (e.g. /about-us)
        if (networkResponse && networkResponse.status === 404 && !url.pathname.includes('.')) {
          return fetch(url.pathname + '.html' + url.search).then((htmlResp) => {
            if (htmlResp && htmlResp.status === 200) {
              const clone = htmlResp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
              return htmlResp;
            }
            return networkResponse;
          }).catch(() => networkResponse);
        }

        if (!networkResponse || networkResponse.status !== 200 || (networkResponse.type !== 'basic' && networkResponse.type !== 'cors')) {
          return networkResponse;
        }

        // Save fresh file to cache
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // C. Offline + not cached: show the designed offline page for navigations
        if (event.request.mode === 'navigate' || (event.request.headers.get('accept') || '').includes('text/html')) {
          return caches.match('/offline.html');
        }
        return Response.error();
      });
    })
  );
});
