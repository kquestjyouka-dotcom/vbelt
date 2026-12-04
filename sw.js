/* Vベルト点検 PWA サービスワーカー
   ・アプリ本体(同一オリジンのGET)はネット優先→失敗時キャッシュ（オフライン動作）
   ・POST等やGAS(別オリジン)への通信はそのまま通す（同期に影響させない）
   ・新バージョンは「待機」させ、アプリからの指示(skipWaiting)で有効化→自動リロード
   ★リリースごとに CACHE の番号を上げる（更新検知のため） */
const CACHE = 'vbelt-web-2.6';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './guide.json',
                './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  // skipWaiting はしない（待機させて「更新」ボタンで切り替える）
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// アプリから「更新」指示を受けたら即有効化
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                      // POST(同期)などは介入しない
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // GAS等 外部はそのまま
  e.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
  );
});
