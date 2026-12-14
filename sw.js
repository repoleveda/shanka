/* 中观学习闪卡 · Service Worker（缓存优先，iOS 离线友好） */
const CACHE = 'zhongguan-flashcards-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e=>{
  e.waitUntil(
    caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(
      keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))
    )).then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(
    caches.match(e.request).then(hit=>{
      // 后台静默更新缓存，不阻塞页面呈现（stale-while-revalidate）
      const updating = fetch(e.request).then(res=>{
        if(res && res.status===200 && res.type==='basic'){
          const copy=res.clone();
          caches.open(CACHE).then(c=>c.put(e.request,copy));
        }
        return res;
      }).catch(()=>null);
      // 命中缓存：立即返回（离线/飞行模式下秒开，不等网络）
      if(hit) return hit;
      // 未命中：才等网络，失败则回退首页缓存
      return updating.then(r=> r || caches.match('./index.html'));
    })
  );
});
