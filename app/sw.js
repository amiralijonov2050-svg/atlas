/* ИИ-помощник: сервис-воркер (собран автоматически). */
'use strict';
const CACHE = 'aihelper-1g8lslf';
const PRECACHE = ["./","assets/download-BPsecpjJ.js","assets/golos-text-cyrillic-ext-wght-normal-CthCu8M5.woff2","assets/golos-text-cyrillic-wght-normal-CNrp4wrh.woff2","assets/golos-text-latin-wght-normal-khihrcgy.woff2","assets/main-DiYcbk6X.js","assets/oranienbaum-cyrillic-400-normal-CYeU00_K.woff2","assets/oranienbaum-latin-400-normal-DbTknxQd.woff2","assets/styles-Ch0NftV7.js","assets/styles-cgognRKV.css","download.html","icons/apple-touch-icon.png","icons/favicon-32.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","manifest.webmanifest"];
const swDecision = function swDecision(method, url, scopeUrl, hasAuth, isNavigation, precache) {
  if (method !== "GET" || hasAuth) return "skip";
  const u = new URL(url);
  const scope = new URL(scopeUrl);
  if (u.origin !== scope.origin) return "skip";
  if (!u.pathname.startsWith(scope.pathname)) return "skip";
  if (/\/v1(beta)?(\/|$)/.test(u.pathname) || /\/health$/.test(u.pathname)) return "skip";
  if (u.search) return "skip";
  const rel = "./" + u.pathname.slice(scope.pathname.length);
  const name = rel === "./" ? "./" : rel.slice(2);
  if (precache.indexOf(name) >= 0) return name === "./" || name.endsWith(".html") ? "page" : "asset";
  if (isNavigation && (name === "./" || name === "index.html")) return "page";
  return "skip";
};
const swPageKey = function swPageKey(url, scopeUrl) {
  const name = new URL(url).pathname.slice(new URL(scopeUrl).pathname.length);
  return name === "" || name === "index.html" ? "./" : name;
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((f) => new Request(f, { cache: 'reload', credentials: 'same-origin' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('aihelper-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const kind = swDecision(req.method, req.url, self.registration.scope, req.headers.has('Authorization'), req.mode === 'navigate', PRECACHE);
  if (kind === 'skip') return;
  if (kind === 'asset') {
    event.respondWith(caches.match(req, { cacheName: CACHE }).then((hit) => hit || fetch(req)));
    return;
  }
  // Страница: сначала сеть (свежая версия), без сети — из кэша.
  const key = swPageKey(req.url, self.registration.scope);
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(key, { cacheName: CACHE }).then((hit) => hit || Response.error())),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    }),
  );
});
