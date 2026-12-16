/* SaveGrow Lab service worker — offline shell + fresh-first pages */
const CACHE = 'sgl-v24';
const CORE = [
  '/', '/tools/', '/guides/', '/blog/', '/editorial-standards.html', '/updates.html',
  '/autopilot/', '/invest/', '/challenges/', '/savemoney/', '/budget/', '/emergency-fund/',
  '/compound-interest/', '/trip-budget/', '/quickmaths/', '/debt-payoff/', '/savings-pace/',
  '/subscriptions/', '/money-health-check/',
  '/tools/energy-cost/', '/tools/mortgage-overpayment/', '/tools/inflation/', '/tools/take-home-pay/',
  '/guides/cash-isa-vs-stocks-and-shares-isa.html', '/guides/student-loan-repayment-uk.html',
  '/post/buy-now-pay-later-true-cost.html', '/post/tax-year-end-money-checklist.html',
  '/assets/site.css', '/assets/site.js', '/assets/tax-figures.js', '/assets/ads.js', '/assets/SGLOGO.png',
  '/assets/icons/icon-192.png', '/assets/icons/icon-512.png', '/assets/qr-home.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(CORE.map((url) =>
      cache.add(url).catch(() => {})
    ))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === '/sw.js') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request).then((hit) => hit || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
