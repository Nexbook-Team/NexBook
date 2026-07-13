// Nexbook Ultra-Fast Cache - v8.0
const CACHE_NAME = 'nexbook-cache-v8';


const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/images/imgi_1_open%20(1).webp',
  '/images/imgi_70_nexmaplogo%20(1).png',
  '/images/imgi_186_heroimage%20(1).webp',
  '/images/imgi_2_nex%20(1).jpg',
  '/buy-books.html',
  '/nex-popup.html',
  '/privacy-policy.html',
  '/terms-and-conditions.html',
  '/course-data.js',
  '/study-material-heavy-data.js',
  '/main-app.js',
  '/auth-module.js',
  '/thinkly-app.js'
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
        // चेक करें कि रिस्पॉन्स सही है या नहीं
        if (!networkResponse || networkResponse.status !== 200 || (networkResponse.type !== 'basic' && networkResponse.type !== 'cors')) {
          return networkResponse;
        }

        // नई फाइल को कैश में क्लोन करके डाल दें
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // C. अगर नेट नहीं है और फाइल भी नहीं है, तो ऑफलाइन पेज दिखा सकते हैं (Optional)
        // return caches.match('/offline.html');
      });
    })
  );
});
