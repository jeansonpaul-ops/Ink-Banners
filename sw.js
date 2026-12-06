/* Encre & Bannières : fonctionne hors ligne une fois installé */
const CACHE='encre-v11';
const FILES=['./assets/gold-leaf.jpg','./assets/fonts/yuji-syuku-latin-400-normal.woff2','./assets/fonts/yuji-syuku-latin-ext-400-normal.woff2',
  "./",
  "assets/brush.webp",
  "assets/fonts/shippori-mincho-b1-latin-500-normal.woff2",
  "assets/fonts/shippori-mincho-b1-latin-600-normal.woff2",
  "assets/fonts/shippori-mincho-b1-latin-ext-500-normal.woff2",
  "assets/fonts/shippori-mincho-b1-latin-ext-600-normal.woff2",
  "assets/fonts/zen-kaku-gothic-new-latin-400-normal.woff2",
  "assets/fonts/zen-kaku-gothic-new-latin-500-normal.woff2",
  "assets/fonts/zen-kaku-gothic-new-latin-ext-400-normal.woff2",
  "assets/fonts/zen-kaku-gothic-new-latin-ext-500-normal.woff2",
  "assets/three.min.js",
  "assets/washi.jpg",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "index.html",
  "manifest.webmanifest",
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const same=new URL(e.request.url).origin===location.origin;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./',cp));return res}).catch(()=>caches.match('./')));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&same){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return res})))});
