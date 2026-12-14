// S LEAGUE 앱용 서비스워커: 우리 사이트 파일만 다루고, Firebase·날씨 등 외부 요청은 손대지 않음.
// 항상 인터넷에서 최신 화면을 먼저 받고, 인터넷이 끊겼을 때만 저장해 둔 화면을 보여줌.
const CACHE = 'sleague-v1';
const CORE = ['/', '/manifest.webmanifest', '/icon-any-192.png', '/icon-any-512.png', '/favicon.svg', '/icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;        // 외부(파이어베이스 등)는 그대로 통과
  if (url.pathname === '/version.json') return;       // 새 버전 확인은 항상 인터넷으로
  if (url.pathname === '/sw.js') return;
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        const key = req.mode === 'navigate' ? '/' : url.pathname;
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      return res;
    }).catch(() => caches.match(req.mode === 'navigate' ? '/' : url.pathname, { ignoreSearch: true })
      .then(r => r || caches.match('/')))
  );
});
