// Jaringan dulu (selalu versi terbaru), simpanan dipakai saat offline. Data pasien (POST) tidak di-cache.
const C='kidscare-v2',F=['./','index.html','style.css','app.js','logo.js','config.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const s=res.clone();caches.open(C).then(c=>c.put(r,s))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
