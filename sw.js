const CACHE = 'win-shen-hypnosis-v19';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './data.json', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/logo-symbol-256.webp', './icons/emblem-bg-gold-720.webp', './practices.json', './self_hypnosis.json', './music.json', './manual/', './manual/index.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(
      ks.filter(k => k !== CACHE && (k.startsWith('win-shen-hypnosis-') || k.startsWith('hypnosis-art-')))
        .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 頁面（HTML）用 network-first：有網一定攞最新版，冇網先用快取，避免舊版白屏
  const isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isDoc) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
        }
        return res;
      }).catch(() =>
        caches.match('./index.html').then(h => h || caches.match('./'))
      )
    );
    return;
  }

  // 資料檔（JSON）用 network-first：有網即攞最新章節／引導／卡片，冇網先用快取
  if (url.pathname.endsWith('.json')) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // 其他靜態資源（JS/CSS/MP3/圖）cache-first：離線照讀
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }))
  );
});
