/* 오프라인 지원: 인터넷이 되면 항상 최신 파일을, 안 되면 저장해 둔 파일을 보여줘요.
   그래서 파일을 고쳐 올려도 버전 번호를 바꿀 필요가 없어요. */
const CACHE = 'mallang-pro-v1';
const FILES = ['./', 'css/base.css', 'css/pro.css', 'js/core.js', 'js/friends.js', 'js/progress.js', 'js/toys-click.js', 'js/maker.js', 'js/toys-soft.js', 'js/games.js', 'js/app.js', 'ads.js', 'privacy.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  // 같은 주소에 있는 다른 사이트의 저장소는 건드리지 않아요
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mallang-pro-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return; // 광고 같은 외부 요청은 그대로
  const net = () => fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
    return res;
  });
  e.respondWith(font ? caches.match(r).then(m => m || net()) : net().catch(async () => (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});
